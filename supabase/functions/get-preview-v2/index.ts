import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ✅ Build tag (visual proof in JSON + header)
const BUILD_TAG = "FL-GET-PREVIEW-V2-CORS-FINAL-2026-02-13-01";

function corsHeaders(req: Request): Record<string, string> {
  // Echo the caller origin (most robust for browsers)
  const origin = req.headers.get("origin") || "*";

  // If origin exists, echo it back; otherwise allow all.
  const allowOrigin = origin && origin !== "null" ? origin : "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, expires, accept, accept-language, if-none-match, x-requested-with, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req: Request): Promise<Response> => {
  const requestId = crypto.randomUUID();

  // Preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }

  const headers = {
    ...corsHeaders(req),
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }), {
      status: 405,
      headers,
    });
  }

  try {
    const url = new URL(req.url);
    const leadId = url.searchParams.get("lead");

    if (!leadId || !uuidRegex.test(leadId)) {
      return new Response(JSON.stringify({ error: "Invalid lead ID format", build: BUILD_TAG }), {
        status: 400,
        headers,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: "Server misconfigured", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (leadError || !lead) {
      return new Response(JSON.stringify({ error: "Lead not found", build: BUILD_TAG }), {
        status: 404,
        headers,
      });
    }

    if (lead.deleted_at) {
      return new Response(JSON.stringify({ error: "Plan not available", build: BUILD_TAG }), {
        status: 403,
        headers,
      });
    }

    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("preview_output, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planError) {
      return new Response(JSON.stringify({ error: "Failed to fetch plan", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    const preview = plan?.preview_output && plan.preview_output.length > 100 ? plan.preview_output : null;

    return new Response(JSON.stringify({ preview_output: preview, build: BUILD_TAG }), {
      status: 200,
      headers,
    });
  } catch (_err) {
    return new Response(JSON.stringify({ error: "Internal server error", build: BUILD_TAG }), {
      status: 500,
      headers,
    });
  }
});
