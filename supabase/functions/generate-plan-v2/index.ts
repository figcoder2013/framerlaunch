import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ✅ Build tag (da odmah vidiš da je live)
const BUILD_TAG = "FL-GENERATE-PLAN-V2-2026-02-14-01";

// Allowed origins for CORS
const ALLOWED_ORIGINS = [
  "https://www.framerlaunch.com",
  "https://framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || "*";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
  };
}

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
  mode?: "preview" | "full";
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
  config: RateLimitConfig,
): Promise<{ allowed: boolean; remaining: number }> {
  const windowStart = new Date(Date.now() - config.windowMinutes * 60 * 1000).toISOString();

  const { data: existing } = await supabase
    .from("rate_limits")
    .select("id, count")
    .eq("lead_id", config.leadId)
    .eq("action", config.action)
    .gte("window_start", windowStart)
    .order("window_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  const currentCount = existing?.count || 0;

  if (currentCount >= config.maxAttempts) return { allowed: false, remaining: 0 };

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
  referenceUrl?: string; // IMPORTANT: NOT included in AI input
  additionalNotes?: string;
}

// ✅ Reference URL is NOT sent to AI (locked rule)
function formatWizardDataForAI(data: WizardData): string {
  const lines: string[] = [];

  if (data.name) lines.push(`Business Name: ${data.name}`);
  if (data.projectType) lines.push(`Project Type: ${data.projectType === "new" ? "New website" : "Website redesign"}`);
  if (data.websiteUrl) lines.push(`Current Website: ${data.websiteUrl}`);
  if (data.businessDescription) lines.push(`Business Description: ${data.businessDescription}`);
  if (data.websiteStructure)
    lines.push(`Website Structure: ${data.websiteStructure === "landing" ? "Landing page" : "Multi-page website"}`);
  if (data.features && data.features.length > 0) lines.push(`Selected Features: ${data.features.join(", ")}`);
  if (data.otherFeatures) lines.push(`Additional Features: ${data.otherFeatures}`);
  if (data.contentAvailability) lines.push(`Content Availability: ${data.contentAvailability}`);
  if (data.idealCustomer) lines.push(`Ideal Customer: ${data.idealCustomer}`);
  if (data.additionalNotes) lines.push(`Additional Notes: ${data.additionalNotes}`);

  return lines.join("\n");
}

// -------------------- PROMPTS --------------------

const FALLBACK_SYSTEM_PROMPT = `You are an expert Framer website strategist and conversion copywriter.
You create specific, actionable website plans based on user-provided business info.
Output MUST be Markdown. Be concrete, avoid generic filler.`;

const FALLBACK_PREVIEW_PROMPT_TEMPLATE = `Create a PREVIEW version of a website plan.
Return ONLY the following sections in Markdown:

## Executive Summary
2–4 sentences describing what the website should achieve for this business.

## Recommended Structure
A concise outline (pages/sections) appropriate for Framer.

## Key Conversion Notes
3–6 bullet points with concrete conversion recommendations.

## Reflection Question
Ask ONE short question that helps choose the primary CTA direction.

Business Information:
{wizard_data}`;

const FALLBACK_FULL_PROMPT_TEMPLATE = `Based on the following business information, create a COMPLETE website plan.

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

function getSystemPrompt(): string {
  const envPrompt = Deno.env.get("AI_SYSTEM_PROMPT");
  return envPrompt && envPrompt.trim().length > 0 ? envPrompt : FALLBACK_SYSTEM_PROMPT;
}

function getPreviewPromptTemplate(): string {
  const envPrompt = Deno.env.get("AI_PROMPT_OUTPUT_1");
  return envPrompt && envPrompt.trim().length > 0 ? envPrompt : FALLBACK_PREVIEW_PROMPT_TEMPLATE;
}

function getFullPromptTemplate(): string {
  const envPrompt = Deno.env.get("AI_PROMPT_OUTPUT_2");
  return envPrompt && envPrompt.trim().length > 0 ? envPrompt : FALLBACK_FULL_PROMPT_TEMPLATE;
}

async function generateWithOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
  if (!OPENAI_API_KEY) throw new Error("OpenAI API key not configured");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    }),
  });

  const raw = await response.text();
  if (!response.ok) throw new Error(`OpenAI API error: ${response.status} - ${raw}`);

  const data = JSON.parse(raw);
  return data.choices?.[0]?.message?.content || "";
}

type Body = {
  lead_id?: string;
  token?: string; // required only for full mode
  mode?: "preview" | "full"; // optional but recommended
  source?: string;
};

serve(async (req: Request): Promise<Response> => {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();

  const corsHeaders = getCorsHeaders(req);
  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Body;

    const leadId = (body.lead_id || "").trim();
    const token = (body.token || "").trim();
    const requestedMode = body.mode;

    if (!leadId || !uuidRegex.test(leadId)) {
      log({
        fn: "generate-plan-v2",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "validate_lead",
        status: "error",
        message: "Invalid lead ID format",
        code: 400,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Invalid lead ID format" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    // ✅ Mode selection rules:
    // - If mode is explicitly provided: respect it
    // - Else: token present => full, no token => preview
    const mode: "preview" | "full" = requestedMode ? requestedMode : token ? "full" : "preview";
    const isFullMode = mode === "full";

    // ✅ IMPORTANT FIX:
    // Token format validation happens ONLY in FULL mode.
    if (isFullMode) {
      if (!token || !tokenRegex.test(token)) {
        log({
          fn: "generate-plan-v2",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: leadId,
          step: "validate_token",
          status: "error",
          message: "Invalid or missing access token",
          code: 403,
          duration_ms: Date.now() - startTime,
          mode,
        });
        return new Response(
          JSON.stringify({ error: "Access denied. Please use the link from your verification email." }),
          {
            status: 403,
            headers: responseHeaders,
          },
        );
      }
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const rateLimit = await checkRateLimit(supabase, {
      action: isFullMode ? "generate_full_v2" : "generate_preview_v2",
      leadId,
      windowMinutes: 10,
      maxAttempts: isFullMode ? 3 : 6,
    });

    if (!rateLimit.allowed) {
      return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
        status: 429,
        headers: responseHeaders,
      });
    }

    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, verified, deleted_at")
      .eq("id", leadId)
      .single();

    if (leadError || !lead)
      return new Response(JSON.stringify({ error: "Lead not found" }), { status: 404, headers: responseHeaders });
    if (lead.deleted_at)
      return new Response(JSON.stringify({ error: "Lead deleted" }), { status: 404, headers: responseHeaders });

    // Full mode requires verified
    if (isFullMode && !lead.verified) {
      return new Response(
        JSON.stringify({ error: "Access denied. Please use the link from your verification email." }),
        {
          status: 403,
          headers: responseHeaders,
        },
      );
    }

    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, preview_output, full_output, plan_access_token_hash, submission_id, updated_at, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (planError || !plan)
      return new Response(JSON.stringify({ error: "Plan not found" }), { status: 404, headers: responseHeaders });

    // Full mode: validate token hash matches
    if (isFullMode) {
      const tokenHash = await hashToken(token);
      if (!plan.plan_access_token_hash || plan.plan_access_token_hash !== tokenHash) {
        return new Response(
          JSON.stringify({ error: "Access denied. Please use the link from your verification email." }),
          {
            status: 403,
            headers: responseHeaders,
          },
        );
      }
    }

    const { data: submission, error: submissionError } = await supabase
      .from("submissions")
      .select("wizard_data")
      .eq("id", plan.submission_id)
      .single();

    if (submissionError || !submission) {
      return new Response(JSON.stringify({ error: "No submission data found" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    const wizardData = submission.wizard_data as WizardData;
    const formattedWizardData = formatWizardDataForAI(wizardData);
    const systemPrompt = getSystemPrompt();

    // -------------------- PREVIEW MODE --------------------
    if (!isFullMode) {
      log({
        fn: "generate-plan-v2",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        plan_id: plan.id,
        step: "generate_preview",
        status: "info",
        message: `Generating preview_output (source=${body.source || "unknown"})`,
        mode,
      });

      const previewTemplate = getPreviewPromptTemplate();
      const previewPrompt = previewTemplate.replace("{wizard_data}", formattedWizardData);
      const previewOutput = await generateWithOpenAI(systemPrompt, previewPrompt);

      const { error: updatePreviewErr } = await supabase
        .from("plans")
        .update({ preview_output: previewOutput, updated_at: new Date().toISOString() })
        .eq("id", plan.id);

      if (updatePreviewErr) {
        return new Response(JSON.stringify({ error: "Failed to save preview" }), {
          status: 500,
          headers: responseHeaders,
        });
      }

      return new Response(
        JSON.stringify({
          success: true,
          mode: "preview",
          build: BUILD_TAG,
          plan: { id: plan.id, preview_output: previewOutput },
        }),
        { status: 200, headers: responseHeaders },
      );
    }

    // -------------------- FULL MODE --------------------
    // idempotency: if already generated, return existing
    const fullOutputGenerated = !!(plan.full_output && plan.full_output.length > 100);
    if (fullOutputGenerated) {
      return new Response(
        JSON.stringify({
          success: true,
          mode: "full",
          build: BUILD_TAG,
          plan: { id: plan.id },
        }),
        { status: 200, headers: responseHeaders },
      );
    }

    log({
      fn: "generate-plan-v2",
      ts: new Date().toISOString(),
      request_id: requestId,
      lead_id: leadId,
      plan_id: plan.id,
      step: "generate_full",
      status: "info",
      message: "Generating full_output",
      mode,
    });

    const fullTemplate = getFullPromptTemplate();
    const fullPrompt = fullTemplate.replace("{wizard_data}", formattedWizardData);
    const fullOutput = await generateWithOpenAI(systemPrompt, fullPrompt);

    const { error: updateFullErr } = await supabase
      .from("plans")
      .update({ full_output: fullOutput, updated_at: new Date().toISOString() })
      .eq("id", plan.id);

    if (updateFullErr) {
      return new Response(JSON.stringify({ error: "Failed to save generated plan" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    await supabase.from("leads").update({ stage: "plan_generated" }).eq("id", leadId);

    return new Response(
      JSON.stringify({
        success: true,
        mode: "full",
        build: BUILD_TAG,
        plan: { id: plan.id },
      }),
      { status: 200, headers: responseHeaders },
    );
  } catch (error) {
    log({
      fn: "generate-plan-v2",
      ts: new Date().toISOString(),
      request_id: requestId,
      step: "unhandled",
      status: "error",
      message: String(error),
      code: 500,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
