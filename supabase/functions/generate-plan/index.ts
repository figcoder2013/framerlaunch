import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Vary": "Origin",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
};

interface LogEntry {
  fn: string;
  ts: string;
  request_id: string;
  lead_id?: string;
  plan_id?: string;
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
  duration_ms?: number;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenRegex = /^[0-9a-f]{64}$/i;

async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Rate limit helper
interface RateLimitConfig {
  action: string;
  leadId: string;
  windowMinutes: number;
  maxAttempts: number;
}

async function checkRateLimit(
  supabase: SupabaseClient,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number }> {
  const windowStart = new Date(
    Date.now() - config.windowMinutes * 60 * 1000
  ).toISOString();

  // Count recent attempts
  const { data: existing } = await supabase
    .from("rate_limits")
    .select("id, count")
    .eq("lead_id", config.leadId)
    .eq("action", config.action)
    .gte("window_start", windowStart)
    .order("window_start", { ascending: false })
    .limit(1)
    .single();

  const currentCount = existing?.count || 0;

  if (currentCount >= config.maxAttempts) {
    return { allowed: false, remaining: 0 };
  }

  // Upsert counter
  if (existing) {
    await supabase
      .from("rate_limits")
      .update({ count: currentCount + 1 })
      .eq("id", existing.id);
  } else {
    await supabase.from("rate_limits").insert({
      lead_id: config.leadId,
      action: config.action,
      window_start: new Date().toISOString(),
      count: 1,
    });
  }

  return { allowed: true, remaining: config.maxAttempts - currentCount - 1 };
}

interface WizardData {
  name?: string;
  projectType?: string;
  websiteUrl?: string;
  businessDescription?: string;
  websiteStructure?: string;
  features?: string[];
  otherFeatures?: string;
  contentAvailability?: string;
  idealCustomer?: string;
  referenceUrl?: string;
  additionalNotes?: string;
}

function formatWizardData(data: WizardData): string {
  const lines: string[] = [];
  
  if (data.name) lines.push(`Business Name: ${data.name}`);
  if (data.projectType) lines.push(`Project Type: ${data.projectType === "new" ? "New website" : "Website redesign"}`);
  if (data.websiteUrl) lines.push(`Current Website: ${data.websiteUrl}`);
  if (data.businessDescription) lines.push(`Business Description: ${data.businessDescription}`);
  if (data.websiteStructure) lines.push(`Website Structure: ${data.websiteStructure === "landing" ? "Landing page" : "Multi-page website"}`);
  if (data.features && data.features.length > 0) lines.push(`Selected Features: ${data.features.join(", ")}`);
  if (data.otherFeatures) lines.push(`Additional Features: ${data.otherFeatures}`);
  if (data.contentAvailability) lines.push(`Content Availability: ${data.contentAvailability}`);
  if (data.idealCustomer) lines.push(`Ideal Customer: ${data.idealCustomer}`);
  if (data.referenceUrl) lines.push(`Reference Website: ${data.referenceUrl}`);
  if (data.additionalNotes) lines.push(`Additional Notes: ${data.additionalNotes}`);
  
  return lines.join("\n");
}

const SYSTEM_PROMPT = `You are an expert website strategist and copywriter. You create detailed, actionable website plans based on business information provided by users.

Your outputs should be in Markdown format with clear headings and sections.
Use bold text for emphasis and bullet points for lists.
Be specific and actionable, not generic.`;

const PREVIEW_PROMPT_TEMPLATE = `Based on the following business information, create a PREVIEW of a website plan.
This preview should show approximately 30-50% of the full plan content.

Include these sections:
1. **Summary** - Brief overview of the recommended approach
2. **Recommended Structure** - Website type and key sections
3. **Primary Goal & CTA** - Main conversion objective

End with: "Unlock the full plan to see complete copy suggestions, SEO recommendations, and implementation roadmap."

Business Information:
{wizard_data}`;

const FULL_PROMPT_TEMPLATE = `Based on the following business information, create a COMPLETE website plan.

Include ALL of these sections with detailed, actionable content:

## Summary
Brief overview of the recommended approach and why it fits this business.

## Website Type & Structure
- Recommended type (landing page vs multi-page)
- Detailed page/section breakdown
- Navigation recommendations

## Page Content Outline
For each recommended section: purpose, key elements, messaging approach.

## Copy Suggestions
- Hero headline and subheadline examples
- Primary CTA text options
- Key value propositions to highlight

## Conversion Optimization
- Trust signals to include
- Objection-handling strategies
- Social proof recommendations

## Recommended Features
Based on their selections, explain how to implement each feature effectively.

## SEO Quick Wins
- Title tag and meta description suggestions
- Key content themes to emphasize

## Next Steps & Implementation
Explain the two implementation paths:
1. **Framer Template Customization** ($299) - Fast implementation using a template
2. **Custom Framer Website** ($899) - Fully custom build from scratch

Business Information:
{wizard_data}`;

async function generateWithOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
  
  if (!OPENAI_API_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

serve(async (req: Request): Promise<Response> => {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();

  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-request-id": requestId,
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    const body = await req.json();
    const { lead_id: leadId, token } = body;

    // Validate lead UUID format
    if (!leadId || !uuidRegex.test(leadId)) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, step: "validate_lead", status: "error", message: "Invalid lead ID format", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Invalid lead ID format" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    // Validate token format
    if (!token || !tokenRegex.test(token)) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "validate_token", status: "error", message: "Invalid or missing access token", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Access denied. Please use the link from your verification email." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check rate limit BEFORE any expensive operations
    const rateLimit = await checkRateLimit(supabase, {
      action: "generate_plan",
      leadId: leadId,
      windowMinutes: 10,
      maxAttempts: 3,
    });

    if (!rateLimit.allowed) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "rate_limit", status: "error", message: "Rate limit exceeded", code: 429, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
        { status: 429, headers: responseHeaders }
      );
    }

    // Fetch lead
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, verified")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "fetch_lead", status: "error", message: "Lead not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    if (!lead.verified) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "verify_check", status: "error", message: "Lead not verified", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Please verify your email first" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Hash the provided token
    const tokenHash = await hashToken(token);

    // Fetch latest plan for lead
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, preview_output, full_output, plan_access_token_hash, submission_id")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (planError || !plan) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "fetch_plan", status: "error", message: "Plan not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Plan not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    // Validate token hash matches
    if (plan.plan_access_token_hash !== tokenHash) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "token_match", status: "error", message: "Invalid access token", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Access denied. Invalid access token." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Check if already generated (idempotency)
    const isGenerated = !!(
      plan.preview_output &&
      plan.preview_output.length > 100 &&
      plan.full_output &&
      plan.full_output.length > 100
    );

    if (isGenerated) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "already_generated", status: "info", message: "Plan already generated, returning existing", duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({
          success: true,
          plan: {
            id: plan.id,
            preview_output: plan.preview_output,
            full_output: plan.full_output,
          },
        }),
        {
          status: 200,
          headers: responseHeaders,
        }
      );
    }

    // Fetch submission for wizard data
    const { data: submission, error: submissionError } = await supabase
      .from("submissions")
      .select("wizard_data")
      .eq("id", plan.submission_id)
      .single();

    if (submissionError || !submission) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "fetch_submission", status: "error", message: "Submission not found", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "No submission data found" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    const wizardData = submission.wizard_data as WizardData;
    const formattedWizardData = formatWizardData(wizardData);

    log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "generating", status: "info", message: "Starting OpenAI generation" });

    // Generate preview output
    const previewPrompt = PREVIEW_PROMPT_TEMPLATE.replace("{wizard_data}", formattedWizardData);
    const previewOutput = await generateWithOpenAI(SYSTEM_PROMPT, previewPrompt);

    // Generate full output
    const fullPrompt = FULL_PROMPT_TEMPLATE.replace("{wizard_data}", formattedWizardData);
    const fullOutput = await generateWithOpenAI(SYSTEM_PROMPT, fullPrompt);

    // Update plan with generated outputs
    const { error: updateError } = await supabase
      .from("plans")
      .update({
        preview_output: previewOutput,
        full_output: fullOutput,
        updated_at: new Date().toISOString(),
      })
      .eq("id", plan.id);

    if (updateError) {
      log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "update_plan", status: "error", message: "Failed to update plan", code: 500, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Failed to save generated plan" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    // Update lead stage
    await supabase
      .from("leads")
      .update({ stage: "plan_generated" })
      .eq("id", leadId);

    log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "complete", status: "info", message: "Plan generated successfully", duration_ms: Date.now() - startTime });

    return new Response(
      JSON.stringify({
        success: true,
        plan: {
          id: plan.id,
          preview_output: previewOutput,
          full_output: fullOutput,
        },
      }),
      {
        status: 200,
        headers: responseHeaders,
      }
    );
  } catch (error) {
    log({ fn: "generate-plan", ts: new Date().toISOString(), request_id: requestId, step: "unhandled", status: "error", message: String(error), code: 500, duration_ms: Date.now() - startTime });
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
