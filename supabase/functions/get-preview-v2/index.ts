import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// Allowed origins for CORS
const ALLOWED_ORIGINS = [
  "https://www.framerlaunch.com",
  "https://framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";

  // If request has an Origin and it's explicitly allowed, echo it back.
  // Otherwise, fallback to the first allowed origin (safe default).
  const allowedOrigin = (origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]) || "*";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    Vary: "Origin",
    // ✅ IMPORTANT: include cache-related headers because browsers may send them (and preflight will fail otherwise)
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, expires, accept, accept-language, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Max-Age": "86400",
  };
}

interface LogEntry {
  fn: string;
  ts: string;
  request_id?: string;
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

serve(async (req: Request): Promise<Response> => {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();

  const corsHeaders = getCorsHeaders(req);
  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    const url = new URL(req.url);
    const leadId = url.searchParams.get("lead");

    // Validate lead UUID format
    if (!leadId || !uuidRegex.test(leadId)) {
      log({
        fn: "get-preview-v2",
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

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      log({
        fn: "get-preview-v2",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "env",
        status: "error",
        message: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
        code: 500,
        duration_ms: Date.now() - startTime,
      });

      return new Response(JSON.stringify({ error: "Server misconfigured" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch lead (exists + deleted check)
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, deleted_at, verified")
      .eq("id", leadId)
      .maybeSingle();

    if (leadError || !lead) {
      log({
        fn: "get-preview-v2",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_lead",
        status: "error",
        message: `Lead not found${leadError?.message ? `: ${leadError.message}` : ""}`,
        code: 404,
        duration_ms: Date.now() - startTime,
      });

      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    if (lead.deleted_at) {
      log({
        fn: "get-preview-v2",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "deleted_check",
        status: "error",
        message: "Lead is deleted",
        code: 403,
        duration_ms: Date.now() - startTime,
      });

      return new Response(JSON.stringify({ error: "Plan not available" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Fetch latest plan (preview only)
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, preview_output, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planError) {
      log({
        fn: "get-preview-v2",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_plan",
        status: "error",
        message: `Plan fetch error: ${planError.message}`,
        code: 500,
        duration_ms: Date.now() - startTime,
      });

      return new Response(JSON.stringify({ error: "Failed to fetch plan" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    if (!plan) {
      log({
        fn: "get-preview-v2",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_plan",
        status: "info",
        message: "No plan found",
        duration_ms: Date.now() - startTime,
      });

      return new Response(JSON.stringify({ preview_output: null }), {
        status: 200,
        headers: responseHeaders,
      });
    }

    const hasPreview = !!(plan.preview_output && plan.preview_output.length > 100);

    log({
      fn: "get-preview-v2",
      ts: new Date().toISOString(),
      request_id: requestId,
      lead_id: leadId,
      step: "complete",
      status: "info",
      message: `Preview retrieved, has_preview: ${hasPreview}`,
      duration_ms: Date.now() - startTime,
    });

    return new Response(JSON.stringify({ preview_output: hasPreview ? plan.preview_output : null }), {
      status: 200,
      headers: responseHeaders,
    });
  } catch (error) {
    log({
      fn: "get-preview-v2",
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
