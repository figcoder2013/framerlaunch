import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const BUILD_TAG = "generate-preview-v3@1.0.1"; // bumped because response shape changed
const FN = "generate-preview-v3";

const ALLOWED_ORIGINS = [
  "https://framerlaunch.com",
  "https://www.framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || "*";
  return {
    "Access-Control-Allow-Origin": allowed,
    Vary: "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
  };
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface LogEntry {
  fn: string;
  request_id: string;
  lead_id?: string;
  step: string;
  status?: "info" | "error";
  message?: string;
  code?: number;
  duration_ms?: number;
  prompt_length?: number;
  response_length?: number;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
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
  if (data.projectType) {
    lines.push(`Project Type: ${data.projectType === "new" ? "New website" : "Website redesign"}`);
  }
  if (data.websiteUrl) lines.push(`Current Website: ${data.websiteUrl}`);
  if (data.businessDescription) lines.push(`Business Description: ${data.businessDescription}`);
  if (data.websiteStructure) {
    lines.push(`Website Structure: ${data.websiteStructure === "landing" ? "Landing page" : "Multi-page website"}`);
  }
  if (data.features && data.features.length > 0) lines.push(`Selected Features: ${data.features.join(", ")}`);
  if (data.otherFeatures) lines.push(`Additional Features: ${data.otherFeatures}`);
  if (data.contentAvailability) lines.push(`Content Availability: ${data.contentAvailability}`);
  if (data.idealCustomer) lines.push(`Ideal Customer: ${data.idealCustomer}`);
  // referenceUrl intentionally excluded
  if (data.additionalNotes) lines.push(`Additional Notes: ${data.additionalNotes}`);
  return lines.join("\n");
}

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
    step: "fallback_preview_prompt",
    status: "info",
    message: "Using fallback preview prompt",
  });
  return FALLBACK_PREVIEW_PROMPT;
}

Deno.serve(async (req: Request): Promise<Response> => {
  const requestId = crypto.randomUUID();
  const startTime = Date.now();
  const cors = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const headers = {
    ...cors,
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }), { status: 405, headers });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const leadId = (body.lead_id || "").trim();

    if (!leadId || !uuidRegex.test(leadId)) {
      log({ fn: FN, request_id: requestId, step: "validate", status: "error", message: "Invalid lead_id", code: 400 });
      return new Response(JSON.stringify({ error: "Invalid lead ID format", build: BUILD_TAG }), {
        status: 400,
        headers,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      log({ fn: FN, request_id: requestId, lead_id: leadId, step: "env", status: "error", message: "Missing env" });
      return new Response(JSON.stringify({ error: "Server misconfigured", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Step 2: Fetch lead
    const { data: lead, error: leadErr } = await admin
      .from("leads")
      .select("id, deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (leadErr || !lead) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_lead",
        status: "error",
        message: "Lead not found",
        code: 404,
      });
      return new Response(JSON.stringify({ error: "Lead not found", build: BUILD_TAG }), { status: 404, headers });
    }
    if (lead.deleted_at) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_lead",
        status: "error",
        message: "Lead deleted",
        code: 404,
      });
      return new Response(JSON.stringify({ error: "Lead not found", build: BUILD_TAG }), { status: 404, headers });
    }

    // Step 3: Fetch latest plan
    const { data: plan, error: planErr } = await admin
      .from("plans")
      .select("id, submission_id")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planErr || !plan) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_plan",
        status: "error",
        message: "Plan not found",
        code: 404,
      });
      return new Response(JSON.stringify({ error: "Plan not found", build: BUILD_TAG }), { status: 404, headers });
    }

    // Step 4: Fetch wizard_data
    const { data: submission, error: subErr } = await admin
      .from("submissions")
      .select("wizard_data")
      .eq("id", plan.submission_id)
      .maybeSingle();

    if (subErr || !submission) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_submission",
        status: "error",
        message: "Submission not found",
        code: 404,
      });
      return new Response(JSON.stringify({ error: "Submission not found", build: BUILD_TAG }), {
        status: 404,
        headers,
      });
    }

    // Step 5-6: Format + call OpenAI
    const formatted = formatWizardData(submission.wizard_data as WizardData);
    const systemPrompt = getSystemPrompt(requestId);
    const userPrompt = getPreviewTemplate(requestId).replace("{wizard_data}", formatted);

    log({ fn: FN, request_id: requestId, lead_id: leadId, step: "openai_request", prompt_length: userPrompt.length });

    const openaiStart = Date.now();
    const key = Deno.env.get("OPENAI_API_KEY");
    if (!key) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "openai_key",
        status: "error",
        message: "Missing OPENAI_API_KEY",
      });
      return new Response(JSON.stringify({ error: "AI service not configured", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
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

    const raw = await aiRes.text();
    if (!aiRes.ok) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "openai_error",
        status: "error",
        message: `OpenAI ${aiRes.status}`,
        code: 500,
        duration_ms: Date.now() - openaiStart,
      });
      return new Response(JSON.stringify({ error: "AI generation failed", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    let content = "";
    try {
      content = JSON.parse(raw).choices?.[0]?.message?.content || "";
    } catch (e) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "openai_parse",
        status: "error",
        message: `Failed to parse OpenAI JSON: ${String(e)}`,
        code: 500,
      });
      return new Response(JSON.stringify({ error: "AI response parse failed", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    log({
      fn: FN,
      request_id: requestId,
      lead_id: leadId,
      step: "openai_response",
      response_length: content.length,
      duration_ms: Date.now() - openaiStart,
    });

    if (!content || content.trim().length < 20) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "openai_empty",
        status: "error",
        message: "OpenAI returned empty content",
        code: 500,
      });
      return new Response(JSON.stringify({ error: "AI returned empty content", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    // Step 7: Always overwrite preview_output
    const { error: updErr } = await admin
      .from("plans")
      .update({ preview_output: content, updated_at: new Date().toISOString() })
      .eq("id", plan.id);

    if (updErr) {
      log({
        fn: FN,
        request_id: requestId,
        lead_id: leadId,
        step: "update_plan",
        status: "error",
        message: "Failed to save preview",
        code: 500,
      });
      return new Response(JSON.stringify({ error: "Failed to save preview", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    log({
      fn: FN,
      request_id: requestId,
      lead_id: leadId,
      step: "complete",
      status: "info",
      message: "Preview generated",
      duration_ms: Date.now() - startTime,
    });

    // ✅ IMPORTANT: return preview_output so UI can render immediately (no polling needed)
    return new Response(
      JSON.stringify({
        success: true,
        build: BUILD_TAG,
        mode: "preview",
        plan_id: plan.id,
        preview_output: content,
      }),
      { status: 200, headers },
    );
  } catch (e) {
    log({ fn: FN, request_id: requestId, step: "unhandled", status: "error", message: String(e), code: 500 });
    return new Response(JSON.stringify({ error: "Internal server error", build: BUILD_TAG }), { status: 500, headers });
  }
});
