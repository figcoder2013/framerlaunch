import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ✅ Build tag
const BUILD_TAG = "FL-GET-PREVIEW-V2-2026-02-14-01";
const FN = "get-preview-v2";

const ALLOWED_ORIGINS = [
  "https://framerlaunch.com",
  "https://www.framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, accept, accept-language, if-none-match, x-requested-with, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
    "Access-Control-Max-Age": "86400",
  };
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function log(entry: Record<string, unknown>) {
  console.log(JSON.stringify({ fn: FN, ts: new Date().toISOString(), ...entry }));
}

serve(async (req: Request): Promise<Response> => {
  const requestId = crypto.randomUUID();
  const cors = corsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  const headers = {
    ...cors,
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  // ✅ Accept GET or POST (robust)
  if (req.method !== "GET" && req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }), { status: 405, headers });
  }

  try {
    let leadId: string | null = null;

    if (req.method === "GET") {
      const url = new URL(req.url);
      leadId = url.searchParams.get("lead");
    } else {
      const body = await req.json().catch(() => ({}));
      leadId = (body?.lead_id ?? body?.lead ?? null) as string | null;
    }

    if (!leadId || !uuidRegex.test(leadId)) {
      log({ request_id: requestId, step: "validate_lead", status: "error", lead_id: leadId, code: 400 });
      return new Response(JSON.stringify({ error: "Invalid lead ID format", build: BUILD_TAG }), {
        status: 400,
        headers,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceKey) {
      log({ request_id: requestId, step: "env", status: "error", lead_id: leadId, code: 500 });
      return new Response(JSON.stringify({ error: "Server misconfigured", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: lead, error: leadError } = await admin
      .from("leads")
      .select("id, deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (leadError || !lead || lead.deleted_at) {
      log({ request_id: requestId, step: "lead", status: "error", lead_id: leadId, code: 404 });
      return new Response(JSON.stringify({ error: "Lead not found", build: BUILD_TAG }), { status: 404, headers });
    }

    const { data: plan, error: planError } = await admin
      .from("plans")
      .select("preview_output, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planError) {
      log({ request_id: requestId, step: "plan_fetch", status: "error", lead_id: leadId, code: 500 });
      return new Response(JSON.stringify({ error: "Failed to fetch plan", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    const preview = plan?.preview_output && plan.preview_output.length > 100 ? plan.preview_output : null;

    return new Response(JSON.stringify({ preview_output: preview, build: BUILD_TAG }), { status: 200, headers });
  } catch (e) {
    log({ request_id: requestId, step: "unhandled", status: "error", message: String(e), code: 500 });
    return new Response(JSON.stringify({ error: "Internal server error", build: BUILD_TAG }), { status: 500, headers });
  }
});
