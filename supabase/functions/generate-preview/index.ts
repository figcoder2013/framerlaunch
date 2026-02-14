import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "https://esm.sh/zod@3.22.4";

const FN = "generate-preview";
const BUILD_TAG = "generate-preview@2.0.0";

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
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
  };
}

function noStoreHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-store, max-age=0",
    Pragma: "no-cache",
    Expires: "0",
  };
}

interface LogEntry {
  fn: string;
  request_id: string;
  ts: string;
  lead_id?: string;
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
  duration_ms?: number;
  prompt_length?: number;
  response_length?: number;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Wizard schema (optional now)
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
  // IMPORTANT: wizard_data is now OPTIONAL to support lead_id-only mode
  wizard_data: wizardDataSchema.optional(),
  source: z.string().max(100).optional(),
  utm_source: z.string().max(100).optional(),
  utm_medium: z.string().max(100).optional(),
  utm_campaign: z.string().max(100).optional(),
  referrer: z
    .string()
    .max(500)
    .optional()
    .nullable()
    .transform((val) => val ?? undefined),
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
  if (data.websiteStructure)
    lines.push(`Website Structure: ${data.websiteStructure === "landing" ? "Landing page" : "Multi-page website"}`);
  if (data.features && data.features.length > 0) lines.push(`Selected Features: ${data.features.join(", ")}`);
  if (data.otherFeatures) lines.push(`Additional Features: ${data.otherFeatures}`);
  if (data.contentAvailability) lines.push(`Content Availability: ${data.contentAvailability}`);
  if (data.idealCustomer) lines.push(`Ideal Customer: ${data.idealCustomer}`);
  // referenceUrl intentionally excluded from AI in your locked spec (keep excluded)
  if (data.additionalNotes) lines.push(`Additional Notes: ${data.additionalNotes}`);

  return lines.join("\n");
}

// Fallback prompts
const FALLBACK_SYSTEM_PROMPT = `You are an expert Framer website strategist and conversion copywriter.
You create specific, actionable website plans based on user-provided business info.
Output MUST be Markdown. Be concrete, avoid generic filler.`;

const FALLBACK_PREVIEW_PROMPT = `Create a PREVIEW version of a website plan.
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

function getSystemPrompt(requestId: string): string {
  const env = Deno.env.get("AI_SYSTEM_PROMPT");
  if (env && env.trim().length > 0) return env;
  log({
    fn: FN,
    request_id: requestId,
    ts: new Date().toISOString(),
    step: "fallback_system_prompt",
    status: "info",
    message: "Using fallback system prompt",
  });
  return FALLBACK_SYSTEM_PROMPT;
}

function getPreviewTemplate(requestId: string): string {
  const env = Deno.env.get("AI_PROMPT_OUTPUT_1");
  if (env && env.trim().length > 0) return env;
  log({
    fn: FN,
    request_id: requestId,
    ts: new Date().toISOString(),
    step: "fallback_preview_prompt",
    status: "info",
    message: "Using fallback preview prompt",
  });
  return FALLBACK_PREVIEW_PROMPT;
}

async function generateWithOpenAI(
  requestId: string,
  leadId: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<string> {
  const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

  if (!OPENAI_API_KEY) {
    throw new Error("Missing OPENAI_API_KEY");
  }

  log({
    fn: FN,
    request_id: requestId,
    ts: new Date().toISOString(),
    lead_id: leadId,
    step: "openai_request",
    status: "info",
    message: "Calling OpenAI",
    prompt_length: userPrompt.length,
  });

  const openaiStart = Date.now();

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

  if (!response.ok) {
    log({
      fn: FN,
      request_id: requestId,
      ts: new Date().toISOString(),
      lead_id: leadId,
      step: "openai_error",
      status: "error",
      message: `OpenAI ${response.status}: ${raw.slice(0, 200)}`,
      code: 500,
      duration_ms: Date.now() - openaiStart,
    });
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  let content = "";
  try {
    content = JSON.parse(raw).choices?.[0]?.message?.content || "";
  } catch (e) {
    log({
      fn: FN,
      request_id: requestId,
      ts: new Date().toISOString(),
      lead_id: leadId,
      step: "openai_parse",
      status: "error",
      message: String(e),
      code: 500,
    });
    throw new Error("OpenAI parse failed");
  }

  log({
    fn: FN,
    request_id: requestId,
    ts: new Date().toISOString(),
    lead_id: leadId,
    step: "openai_response",
    status: "info",
    message: "OpenAI success",
    response_length: content.length,
    duration_ms: Date.now() - openaiStart,
  });

  return content;
}

Deno.serve(async (req: Request): Promise<Response> => {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();

  const cors = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { ...cors, ...noStoreHeaders() } });
  }

  const headers: Record<string, string> = {
    ...cors,
    ...noStoreHeaders(),
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  // Debug GET (safe)
  if (req.method === "GET") {
    return new Response(JSON.stringify({ ok: true, fn: FN, build: BUILD_TAG }), { status: 200, headers });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG, request_id: requestId }), {
      status: 405,
      headers,
    });
  }

  try {
    const rawBody = await req.json().catch(() => ({}));
    const parseResult = requestBodySchema.safeParse(rawBody);

    if (!parseResult.success) {
      log({
        fn: FN,
        request_id: requestId,
        ts: new Date().toISOString(),
        step: "validation",
        status: "error",
        message: "Invalid request data",
        code: 400,
        duration_ms: Date.now() - startTime,
      });

      return new Response(
        JSON.stringify({
          error: "Invalid request data",
          details: parseResult.error.flatten(),
          build: BUILD_TAG,
          request_id: requestId,
        }),
        { status: 400, headers },
      );
    }

    const body = parseResult.data;
    const leadId = body.lead_id;

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      log({
        fn: FN,
        request_id: requestId,
        ts: new Date().toISOString(),
        lead_id: leadId,
        step: "env",
        status: "error",
        message: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
        code: 500,
      });
      return new Response(JSON.stringify({ error: "Server misconfigured", build: BUILD_TAG, request_id: requestId }), {
        status: 500,
        headers,
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // MODE decision
    const hasWizardData = !!body.wizard_data;

    // If wizard_data is NOT provided, we do pure read-from-DB mode (canonical)
    let wizardData: WizardData | null = null;
    let planId: string | null = null;

    if (!hasWizardData) {
      // lead must exist and not be deleted
      const { data: lead, error: leadErr } = await admin
        .from("leads")
        .select("id, deleted_at")
        .eq("id", leadId)
        .maybeSingle();

      if (leadErr || !lead || lead.deleted_at) {
        log({
          fn: FN,
          request_id: requestId,
          ts: new Date().toISOString(),
          lead_id: leadId,
          step: "fetch_lead",
          status: "error",
          message: "Lead not found/deleted",
          code: 404,
        });
        return new Response(JSON.stringify({ error: "Lead not found", build: BUILD_TAG, request_id: requestId }), {
          status: 404,
          headers,
        });
      }

      // latest plan for lead
      const { data: plan, error: planErr } = await admin
        .from("plans")
        .select("id, submission_id, preview_output")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (planErr || !plan) {
        log({
          fn: FN,
          request_id: requestId,
          ts: new Date().toISOString(),
          lead_id: leadId,
          step: "fetch_plan",
          status: "error",
          message: "Plan not found",
          code: 404,
        });
        return new Response(JSON.stringify({ error: "Plan not found", build: BUILD_TAG, request_id: requestId }), {
          status: 404,
          headers,
        });
      }

      planId = plan.id;

      // Cached return MUST include preview_output
      if (typeof plan.preview_output === "string" && plan.preview_output.length > 100) {
        log({
          fn: FN,
          request_id: requestId,
          ts: new Date().toISOString(),
          lead_id: leadId,
          step: "cached_return",
          status: "info",
          message: "Returning cached preview_output",
          duration_ms: Date.now() - startTime,
        });

        return new Response(
          JSON.stringify({
            success: true,
            cached: true,
            build: BUILD_TAG,
            request_id: requestId,
            mode: "preview",
            plan_id: planId,
            preview_output: plan.preview_output,
          }),
          { status: 200, headers },
        );
      }

      // fetch submission wizard_data
      const { data: submission, error: subErr } = await admin
        .from("submissions")
        .select("wizard_data")
        .eq("id", plan.submission_id)
        .maybeSingle();

      if (subErr || !submission) {
        log({
          fn: FN,
          request_id: requestId,
          ts: new Date().toISOString(),
          lead_id: leadId,
          step: "fetch_submission",
          status: "error",
          message: "Submission not found",
          code: 404,
        });
        return new Response(
          JSON.stringify({ error: "Submission not found", build: BUILD_TAG, request_id: requestId }),
          { status: 404, headers },
        );
      }

      wizardData = submission.wizard_data as WizardData;
    } else {
      // Legacy mode: accept wizard_data, keep your old behaviour but RETURN preview_output
      wizardData = body.wizard_data as WizardData;

      // Ensure lead row exists (safe upsert)
      const { error: leadError } = await admin.from("leads").upsert(
        {
          id: leadId,
          email: null,
          source: body.source || null,
          utm_source: body.utm_source || null,
          utm_medium: body.utm_medium || null,
          utm_campaign: body.utm_campaign || null,
          referrer: body.referrer || null,
          stage: "wizard_submitted",
          verified: false,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );

      if (leadError) {
        log({
          fn: FN,
          request_id: requestId,
          ts: new Date().toISOString(),
          lead_id: leadId,
          step: "lead_upsert",
          status: "error",
          message: `Lead upsert failed: ${leadError.message}`,
          code: 500,
        });
        return new Response(
          JSON.stringify({ error: "Failed to process request", build: BUILD_TAG, request_id: requestId }),
          {
            status: 500,
            headers,
          },
        );
      }

      // Submission: latest by lead, update or insert
      const { data: existingSubmission } = await admin
        .from("submissions")
        .select("id")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      let submissionId: string;

      if (existingSubmission?.id) {
        const { error: updateSubError } = await admin
          .from("submissions")
          .update({ wizard_data: wizardData })
          .eq("id", existingSubmission.id);

        if (updateSubError) {
          log({
            fn: FN,
            request_id: requestId,
            ts: new Date().toISOString(),
            lead_id: leadId,
            step: "submission_update",
            status: "error",
            message: `Submission update failed: ${updateSubError.message}`,
            code: 500,
          });
          return new Response(
            JSON.stringify({ error: "Failed to process request", build: BUILD_TAG, request_id: requestId }),
            {
              status: 500,
              headers,
            },
          );
        }
        submissionId = existingSubmission.id;
      } else {
        const { data: newSubmission, error: insertSubError } = await admin
          .from("submissions")
          .insert({ lead_id: leadId, wizard_data: wizardData })
          .select("id")
          .single();

        if (insertSubError || !newSubmission) {
          log({
            fn: FN,
            request_id: requestId,
            ts: new Date().toISOString(),
            lead_id: leadId,
            step: "submission_insert",
            status: "error",
            message: `Submission insert failed: ${insertSubError?.message}`,
            code: 500,
          });
          return new Response(
            JSON.stringify({ error: "Failed to process request", build: BUILD_TAG, request_id: requestId }),
            {
              status: 500,
              headers,
            },
          );
        }
        submissionId = newSubmission.id;
      }

      // Plan: latest by lead, update or insert
      const { data: existingPlan } = await admin
        .from("plans")
        .select("id, preview_output")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingPlan?.id) {
        planId = existingPlan.id;
        // cached return must include preview_output
        if (typeof existingPlan.preview_output === "string" && existingPlan.preview_output.length > 100) {
          return new Response(
            JSON.stringify({
              success: true,
              cached: true,
              build: BUILD_TAG,
              request_id: requestId,
              mode: "preview",
              plan_id: planId,
              preview_output: existingPlan.preview_output,
            }),
            { status: 200, headers },
          );
        }

        const { error: updatePlanError } = await admin
          .from("plans")
          .update({ submission_id: submissionId, updated_at: new Date().toISOString() })
          .eq("id", planId);

        if (updatePlanError) {
          log({
            fn: FN,
            request_id: requestId,
            ts: new Date().toISOString(),
            lead_id: leadId,
            step: "plan_update",
            status: "error",
            message: `Plan update failed: ${updatePlanError.message}`,
            code: 500,
          });
          return new Response(
            JSON.stringify({ error: "Failed to process request", build: BUILD_TAG, request_id: requestId }),
            {
              status: 500,
              headers,
            },
          );
        }
      } else {
        const { data: newPlan, error: insertPlanError } = await admin
          .from("plans")
          .insert({ lead_id: leadId, submission_id: submissionId, prompt_version: "v1" })
          .select("id")
          .single();

        if (insertPlanError || !newPlan) {
          log({
            fn: FN,
            request_id: requestId,
            ts: new Date().toISOString(),
            lead_id: leadId,
            step: "plan_insert",
            status: "error",
            message: `Plan insert failed: ${insertPlanError?.message}`,
            code: 500,
          });
          return new Response(
            JSON.stringify({ error: "Failed to process request", build: BUILD_TAG, request_id: requestId }),
            {
              status: 500,
              headers,
            },
          );
        }
        planId = newPlan.id;
      }
    }

    // Generate preview
    const formatted = formatWizardData(wizardData || {});
    const systemPrompt = getSystemPrompt(requestId);
    const userPrompt = getPreviewTemplate(requestId).replace("{wizard_data}", formatted);

    const previewOutput = await generateWithOpenAI(requestId, leadId, systemPrompt, userPrompt);

    // Save to DB if we have planId
    if (planId) {
      const { error: saveErr } = await admin
        .from("plans")
        .update({ preview_output: previewOutput, model: "gpt-4.1-mini", updated_at: new Date().toISOString() })
        .eq("id", planId);

      if (saveErr) {
        log({
          fn: FN,
          request_id: requestId,
          ts: new Date().toISOString(),
          lead_id: leadId,
          step: "save_preview",
          status: "error",
          message: `Failed to save preview: ${saveErr.message}`,
          code: 500,
        });
        return new Response(
          JSON.stringify({ error: "Failed to save preview", build: BUILD_TAG, request_id: requestId }),
          {
            status: 500,
            headers,
          },
        );
      }
    }

    log({
      fn: FN,
      request_id: requestId,
      ts: new Date().toISOString(),
      lead_id: leadId,
      step: "complete",
      status: "info",
      message: "Preview generated successfully",
      duration_ms: Date.now() - startTime,
      response_length: previewOutput.length,
    });

    return new Response(
      JSON.stringify({
        success: true,
        cached: false,
        build: BUILD_TAG,
        request_id: requestId,
        mode: "preview",
        plan_id: planId,
        preview_output: previewOutput,
      }),
      { status: 200, headers },
    );
  } catch (error) {
    log({
      fn: FN,
      request_id: requestId,
      ts: new Date().toISOString(),
      step: "unhandled",
      status: "error",
      message: String(error),
      code: 500,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ error: "Internal server error", build: BUILD_TAG, request_id: requestId }), {
      status: 500,
      headers,
    });
  }
});
