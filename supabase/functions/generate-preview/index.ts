import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "https://esm.sh/zod@3.22.4";

 // Allowed origins for CORS
 const ALLOWED_ORIGINS = [
   "https://www.framerlaunch.com",
   "https://framerlaunch.com",
   "https://framerlaunch.lovable.app",
   Deno.env.get("FRONTEND_URL"),
 ].filter(Boolean) as string[];
 
 function getCorsHeaders(req: Request): Record<string, string> {
   const origin = req.headers.get("origin") || "";
   const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
   return {
     "Access-Control-Allow-Origin": allowedOrigin,
     "Vary": "Origin",
     "Access-Control-Allow-Headers":
       "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
     "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
   };
 }

interface LogEntry {
  fn: string;
  ts: string;
  lead_id?: string;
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

// Zod schema for wizard_data validation
const wizardDataSchema = z.object({
  name: z.string().min(1).max(200),
  projectType: z.enum(["new", "redesign"]),
  websiteUrl: z.string().max(500).optional().default(""),
  businessDescription: z.string().min(1).max(5000),
  websiteStructure: z.enum(["landing", "multipage"]),
  features: z.array(z.string().max(100)).max(20),
  otherFeatures: z.string().max(1000).optional().default(""),
  contentAvailability: z.string().max(200),
  idealCustomer: z.string().min(1).max(5000),
  referenceUrl: z.string().max(500).optional().default(""),
  additionalNotes: z.string().max(5000).optional().default(""),
});

const requestBodySchema = z.object({
  lead_id: z.string().regex(uuidRegex, "Invalid UUID format"),
  wizard_data: wizardDataSchema,
  source: z.string().max(100).optional(),
  utm_source: z.string().max(100).optional(),
  utm_medium: z.string().max(100).optional(),
  utm_campaign: z.string().max(100).optional(),
  referrer: z.string().max(500).optional().nullable().transform(val => val ?? undefined),
});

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

// Fallback prompts (used when secrets are not set)
const FALLBACK_SYSTEM_PROMPT = `You are an expert website strategist and copywriter. You create detailed, actionable website plans based on business information provided by users.

Your outputs should be in Markdown format with clear headings and sections.
Use bold text for emphasis and bullet points for lists.
Be specific and actionable, not generic.`;

const FALLBACK_PREVIEW_PROMPT_TEMPLATE = `Based on the following business information, create a PREVIEW of a website plan.
This preview should show approximately 30-50% of the full plan content.

Include these sections:
1. **Summary** - Brief overview of the recommended approach
2. **Recommended Structure** - Website type and key sections
3. **Primary Goal & CTA** - Main conversion objective

End with: "Unlock the full plan to see complete copy suggestions, SEO recommendations, and implementation roadmap."

Business Information:
{wizard_data}`;

// Helper functions to get prompts with fallback + logging
function getSystemPrompt(): string {
  const envPrompt = Deno.env.get("AI_SYSTEM_PROMPT");
  if (envPrompt && envPrompt.trim().length > 0) {
    return envPrompt;
  }
  console.log(JSON.stringify({ 
    fn: "generate-preview", 
    ts: new Date().toISOString(), 
    step: "prompt_fallback", 
    status: "info", 
    message: "AI_SYSTEM_PROMPT not set, using fallback" 
  }));
  return FALLBACK_SYSTEM_PROMPT;
}

function getPreviewPromptTemplate(): string {
  const envPrompt = Deno.env.get("AI_PROMPT_OUTPUT_1");
  if (envPrompt && envPrompt.trim().length > 0) {
    return envPrompt;
  }
  console.log(JSON.stringify({ 
    fn: "generate-preview", 
    ts: new Date().toISOString(), 
    step: "prompt_fallback", 
    status: "info", 
    message: "AI_PROMPT_OUTPUT_1 not set, using fallback" 
  }));
  return FALLBACK_PREVIEW_PROMPT_TEMPLATE;
}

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
      max_tokens: 2000,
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

   const corsHeaders = getCorsHeaders(req);
  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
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
    const rawBody = await req.json();
    
    // Validate request body with Zod
    const parseResult = requestBodySchema.safeParse(rawBody);
    
    if (!parseResult.success) {
      log({ fn: "generate-preview", ts: new Date().toISOString(), step: "validation", status: "error", message: "Invalid request data", code: 400, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Invalid request data", details: parseResult.error.flatten() }),
        { status: 400, headers: responseHeaders }
      );
    }

    const body = parseResult.data;
    const leadId = body.lead_id;

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "start", status: "info", message: "Processing generate-preview request" });

    // 1. Upsert lead by lead_id (email = NULL initially, no verification)
    const { error: leadError } = await supabase
      .from("leads")
      .upsert(
        {
          id: leadId,
          email: null, // Email will be set when user submits it on /preview page
          source: body.source || null,
          utm_source: body.utm_source || null,
          utm_medium: body.utm_medium || null,
          utm_campaign: body.utm_campaign || null,
          referrer: body.referrer || null,
          stage: "wizard_submitted",
          verified: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      );

    if (leadError) {
      log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "lead_upsert", status: "error", message: `Lead upsert failed: ${leadError.message}`, code: 500, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Failed to process request" }),
        { status: 500, headers: responseHeaders }
      );
    }

    log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "lead_upserted", status: "info", message: "Lead upserted successfully" });

    // 2. Upsert submission with wizard_data
    // First check if submission exists for this lead
    const { data: existingSubmission } = await supabase
      .from("submissions")
      .select("id")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    let submissionId: string;

    if (existingSubmission) {
      // Update existing submission
      const { error: updateSubError } = await supabase
        .from("submissions")
        .update({ wizard_data: body.wizard_data })
        .eq("id", existingSubmission.id);

      if (updateSubError) {
        log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "submission_update", status: "error", message: `Submission update failed: ${updateSubError.message}`, code: 500, duration_ms: Date.now() - startTime });
        return new Response(
          JSON.stringify({ error: "Failed to process request" }),
          { status: 500, headers: responseHeaders }
        );
      }
      submissionId = existingSubmission.id;
    } else {
      // Create new submission
      const { data: newSubmission, error: insertSubError } = await supabase
        .from("submissions")
        .insert({
          lead_id: leadId,
          wizard_data: body.wizard_data,
        })
        .select("id")
        .single();

      if (insertSubError || !newSubmission) {
        log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "submission_insert", status: "error", message: `Submission insert failed: ${insertSubError?.message}`, code: 500, duration_ms: Date.now() - startTime });
        return new Response(
          JSON.stringify({ error: "Failed to process request" }),
          { status: 500, headers: responseHeaders }
        );
      }
      submissionId = newSubmission.id;
    }

    log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "submission_ready", status: "info", message: `Submission ID: ${submissionId}` });

    // 3. Check if plan already exists and has preview_output (idempotency check)
    const { data: existingPlan } = await supabase
      .from("plans")
      .select("id, preview_output")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    // IDEMPOTENCY CHECK: If preview_output already has content (> 100 chars), return cached
    if (existingPlan?.preview_output && existingPlan.preview_output.length > 100) {
      log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "cached", status: "info", message: "Preview already exists, returning cached result", duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ ok: true, lead_id: leadId, cached: true }),
        { status: 200, headers: responseHeaders }
      );
    }

    let planId: string;

    if (existingPlan) {
      // Update existing plan's submission_id
      const { error: updatePlanError } = await supabase
        .from("plans")
        .update({ submission_id: submissionId, updated_at: new Date().toISOString() })
        .eq("id", existingPlan.id);

      if (updatePlanError) {
        log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "plan_update", status: "error", message: `Plan update failed: ${updatePlanError.message}`, code: 500, duration_ms: Date.now() - startTime });
        return new Response(
          JSON.stringify({ error: "Failed to process request" }),
          { status: 500, headers: responseHeaders }
        );
      }
      planId = existingPlan.id;
    } else {
      // Create new plan
      const { data: newPlan, error: insertPlanError } = await supabase
        .from("plans")
        .insert({
          lead_id: leadId,
          submission_id: submissionId,
          prompt_version: "v1",
        })
        .select("id")
        .single();

      if (insertPlanError || !newPlan) {
        log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "plan_insert", status: "error", message: `Plan insert failed: ${insertPlanError?.message}`, code: 500, duration_ms: Date.now() - startTime });
        return new Response(
          JSON.stringify({ error: "Failed to process request" }),
          { status: 500, headers: responseHeaders }
        );
      }
      planId = newPlan.id;
    }

    log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "plan_ready", status: "info", message: `Plan ID: ${planId}, generating preview with AI` });

    // 4. Generate preview output with OpenAI
    const wizardData = body.wizard_data as WizardData;
    const formattedWizardData = formatWizardData(wizardData);
    
    const systemPrompt = getSystemPrompt();
    const previewPromptTemplate = getPreviewPromptTemplate();
    const previewPrompt = previewPromptTemplate.replace("{wizard_data}", formattedWizardData);
    const previewOutput = await generateWithOpenAI(systemPrompt, previewPrompt);

    // 5. Update plan with generated preview_output
    const { error: finalUpdateError } = await supabase
      .from("plans")
      .update({
        preview_output: previewOutput,
        model: "gpt-4.1-mini",
        updated_at: new Date().toISOString(),
      })
      .eq("id", planId);

    if (finalUpdateError) {
      log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "plan_output_update", status: "error", message: `Failed to save preview output: ${finalUpdateError.message}`, code: 500, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Failed to save generated preview" }),
        { status: 500, headers: responseHeaders }
      );
    }

    log({ fn: "generate-preview", ts: new Date().toISOString(), lead_id: leadId, step: "complete", status: "info", message: "Preview generated successfully", duration_ms: Date.now() - startTime });

    return new Response(
      JSON.stringify({ ok: true, lead_id: leadId, cached: false }),
      { status: 200, headers: responseHeaders }
    );

  } catch (error) {
    log({ fn: "generate-preview", ts: new Date().toISOString(), step: "unhandled", status: "error", message: String(error), code: 500, duration_ms: Date.now() - startTime });
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: responseHeaders }
    );
  }
});
