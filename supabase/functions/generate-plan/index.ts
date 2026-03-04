import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ✅ Build tag (da odmah vidiš da je live)
const BUILD_TAG = "FL-GENERATE-PLAN-2026-02-13-04-serviceTypes-compatible";

// Base allow-list (exact)
const ALLOWED_ORIGINS = [
  // FramerLaunch (legacy)
  "https://www.framerlaunch.com",
  "https://framerlaunch.com",
  "https://framerlaunch.lovable.app",

  // FigCoder (new primary)
  "https://www.figcoder.com",
  "https://figcoder.com",

  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

// ✅ Allow patterns (Lovable preview + localhost)
function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;

  // allow any *.lovable.app (Lovable preview domains)
  try {
    const u = new URL(origin);
    if (u.hostname.endsWith(".lovable.app")) return true;
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return true;
  } catch {
    // ignore
  }

  // allow localhost with port even if origin isn't parsed by URL (rare)
  if (origin.startsWith("http://localhost") || origin.startsWith("http://127.0.0.1")) return true;

  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0] || "*";

  // ✅ Bulletproof: echo requested headers back (prevents mismatch CORS failures)
  const requestedHeaders = req.headers.get("access-control-request-headers");
  const allowHeaders =
    requestedHeaders && requestedHeaders.trim().length > 0
      ? requestedHeaders
      : "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Headers": allowHeaders,
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    // optional but helpful
    "Access-Control-Max-Age": "86400",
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
    .single();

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

  // ✅ New optional business signal
  serviceTypes?: string[];

  businessDescription?: string;
  websiteStructure?: string;
  features?: string[];
  otherFeatures?: string;
  contentAvailability?: string;
  idealCustomer?: string;
  referenceUrl?: string; // IMPORTANT: not AI input
  additionalNotes?: string;
}

function formatServiceTypes(serviceTypes?: string[]): string | null {
  if (!serviceTypes || serviceTypes.length === 0) return null;

  const normalized = Array.from(
    new Set(serviceTypes.map((s) => (s || "").toLowerCase().trim()).filter((s) => s === "website" || s === "design")),
  );

  if (normalized.length === 0) return null;

  const labels = normalized.map((s) => (s === "website" ? "Website" : "Design"));
  return labels.join(" + ");
}

// ✅ Reference URL is NOT sent to AI (locked rule)
function formatWizardDataForAI(data: WizardData): string {
  const lines: string[] = [];

  if (data.name) lines.push(`Business Name: ${data.name}`);

  // ✅ New: include service types if present
  const st = formatServiceTypes(data.serviceTypes);
  if (st) lines.push(`Service Types: ${st}`);

  if (data.projectType) lines.push(`Project Type: ${data.projectType === "new" ? "New website" : "Website redesign"}`);
  if (data.websiteUrl) lines.push(`Current Website: ${data.websiteUrl}`);
  if (data.businessDescription) lines.push(`Business Description: ${data.businessDescription}`);
  if (data.websiteStructure) {
    lines.push(`Website Structure: ${data.websiteStructure === "landing" ? "Landing page" : "Multi-page website"}`);
  }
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
  if (envPrompt && envPrompt.trim().length > 0) return envPrompt;

  console.log(
    JSON.stringify({
      fn: "generate-plan",
      ts: new Date().toISOString(),
      step: "prompt_fallback",
      status: "info",
      message: "AI_SYSTEM_PROMPT not set, using fallback",
    }),
  );
  return FALLBACK_SYSTEM_PROMPT;
}

function getPreviewPromptTemplate(): string {
  const envPrompt = Deno.env.get("AI_PROMPT_OUTPUT_1");
  if (envPrompt && envPrompt.trim().length > 0) return envPrompt;

  console.log(
    JSON.stringify({
      fn: "generate-plan",
      ts: new Date().toISOString(),
      step: "prompt_fallback",
      status: "info",
      message: "AI_PROMPT_OUTPUT_1 not set, using fallback",
    }),
  );
  return FALLBACK_PREVIEW_PROMPT_TEMPLATE;
}

function getFullPromptTemplate(): string {
  const envPrompt = Deno.env.get("AI_PROMPT_OUTPUT_2");
  if (envPrompt && envPrompt.trim().length > 0) return envPrompt;

  console.log(
    JSON.stringify({
      fn: "generate-plan",
      ts: new Date().toISOString(),
      step: "prompt_fallback",
      status: "info",
      message: "AI_PROMPT_OUTPUT_2 not set, using fallback",
    }),
  );
  return FALLBACK_FULL_PROMPT_TEMPLATE;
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

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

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

    const leadId: string | undefined = body?.lead_id;
    const token: string | undefined = body?.token;
    const source: string | undefined = body?.source;
    const force: boolean = body?.force === true;

    if (!leadId || !uuidRegex.test(leadId)) {
      log({
        fn: "generate-plan",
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

    const isFullMode = !!token;

    if (token && !tokenRegex.test(token)) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "validate_token",
        status: "error",
        message: "Invalid access token format",
        code: 403,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Access denied. Invalid access token." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const rateLimit = await checkRateLimit(supabase, {
      action: isFullMode ? "generate_full" : "generate_preview",
      leadId,
      windowMinutes: 10,
      maxAttempts: isFullMode ? 3 : 6,
    });

    if (!rateLimit.allowed) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "rate_limit",
        status: "error",
        message: "Rate limit exceeded",
        code: 429,
        duration_ms: Date.now() - startTime,
      });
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

    if (leadError || !lead) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_lead",
        status: "error",
        message: "Lead not found",
        code: 404,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Lead not found" }), { status: 404, headers: responseHeaders });
    }

    if (lead.deleted_at) {
      return new Response(JSON.stringify({ error: "Lead deleted" }), { status: 404, headers: responseHeaders });
    }

    if (isFullMode && !lead.verified) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "verify_check",
        status: "error",
        message: "Lead not verified (full mode)",
        code: 403,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Please verify your email first" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, preview_output, full_output, plan_access_token_hash, submission_id, updated_at, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (planError || !plan) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_plan",
        status: "error",
        message: "Plan not found",
        code: 404,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Plan not found" }), { status: 404, headers: responseHeaders });
    }

    if (isFullMode) {
      const tokenHash = await hashToken(token!);
      if (!plan.plan_access_token_hash || plan.plan_access_token_hash !== tokenHash) {
        log({
          fn: "generate-plan",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: leadId,
          plan_id: plan.id,
          step: "token_match",
          status: "error",
          message: "Invalid access token",
          code: 403,
          duration_ms: Date.now() - startTime,
        });
        return new Response(JSON.stringify({ error: "Access denied. Invalid access token." }), {
          status: 403,
          headers: responseHeaders,
        });
      }
    }

    const { data: submission, error: submissionError } = await supabase
      .from("submissions")
      .select("wizard_data")
      .eq("id", plan.submission_id)
      .single();

    if (submissionError || !submission) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        plan_id: plan.id,
        step: "fetch_submission",
        status: "error",
        message: "Submission not found",
        code: 400,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "No submission data found" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    const wizardData = submission.wizard_data as WizardData;
    const formattedWizardData = formatWizardDataForAI(wizardData);
    const systemPrompt = getSystemPrompt();

    // -------------------- PREVIEW MODE (Output 1) --------------------
    if (!isFullMode) {
      const previewAlreadyGenerated = !!(plan.preview_output && plan.preview_output.length > 300);

      if (previewAlreadyGenerated && !force) {
        log({
          fn: "generate-plan",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: leadId,
          plan_id: plan.id,
          step: "preview_already_generated",
          status: "info",
          message: `Preview already exists, returning existing (source=${source || "unknown"})`,
          duration_ms: Date.now() - startTime,
        });

        return new Response(
          JSON.stringify({
            success: true,
            mode: "preview",
            build: BUILD_TAG,
            regenerated: false,
            plan: { id: plan.id, preview_output: plan.preview_output },
          }),
          { status: 200, headers: responseHeaders },
        );
      }

      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        plan_id: plan.id,
        step: "generate_preview",
        status: "info",
        message: `Generating preview_output (force=${force ? "true" : "false"}, source=${source || "unknown"})`,
      });

      const previewTemplate = getPreviewPromptTemplate();
      const previewPrompt = previewTemplate.replace("{wizard_data}", formattedWizardData);

      const previewOutput = await generateWithOpenAI(systemPrompt, previewPrompt);

      const { error: updatePreviewErr } = await supabase
        .from("plans")
        .update({
          preview_output: previewOutput,
          updated_at: new Date().toISOString(),
        })
        .eq("id", plan.id);

      if (updatePreviewErr) {
        log({
          fn: "generate-plan",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: leadId,
          plan_id: plan.id,
          step: "update_preview",
          status: "error",
          message: "Failed to update preview_output",
          code: 500,
          duration_ms: Date.now() - startTime,
        });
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
          regenerated: true,
          plan: { id: plan.id, preview_output: previewOutput },
        }),
        { status: 200, headers: responseHeaders },
      );
    }

    // -------------------- FULL MODE (Output 2) --------------------

    const fullOutputGenerated = !!(plan.full_output && plan.full_output.length > 800);
    if (fullOutputGenerated) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        plan_id: plan.id,
        step: "already_generated",
        status: "info",
        message: "Full plan already generated, returning existing",
        duration_ms: Date.now() - startTime,
      });

      return new Response(
        JSON.stringify({
          success: true,
          mode: "full",
          build: BUILD_TAG,
          plan: { id: plan.id, preview_output: plan.preview_output, full_output: plan.full_output },
        }),
        { status: 200, headers: responseHeaders },
      );
    }

    log({
      fn: "generate-plan",
      ts: new Date().toISOString(),
      request_id: requestId,
      lead_id: leadId,
      plan_id: plan.id,
      step: "generating_full",
      status: "info",
      message: "Starting OpenAI generation for full_output",
    });

    const fullTemplate = getFullPromptTemplate();
    const fullPrompt = fullTemplate.replace("{wizard_data}", formattedWizardData);

    const fullOutput = await generateWithOpenAI(systemPrompt, fullPrompt);

    const { error: updateFullErr } = await supabase
      .from("plans")
      .update({
        full_output: fullOutput,
        updated_at: new Date().toISOString(),
      })
      .eq("id", plan.id);

    if (updateFullErr) {
      log({
        fn: "generate-plan",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        plan_id: plan.id,
        step: "update_full",
        status: "error",
        message: "Failed to update full_output",
        code: 500,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Failed to save generated plan" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    await supabase.from("leads").update({ stage: "plan_generated" }).eq("id", leadId);

    log({
      fn: "generate-plan",
      ts: new Date().toISOString(),
      request_id: requestId,
      lead_id: leadId,
      plan_id: plan.id,
      step: "complete",
      status: "info",
      message: "Full output generated successfully",
      duration_ms: Date.now() - startTime,
    });

    return new Response(
      JSON.stringify({
        success: true,
        mode: "full",
        build: BUILD_TAG,
        plan: { id: plan.id, preview_output: plan.preview_output, full_output: fullOutput },
      }),
      { status: 200, headers: responseHeaders },
    );
  } catch (error) {
    log({
      fn: "generate-plan",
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
