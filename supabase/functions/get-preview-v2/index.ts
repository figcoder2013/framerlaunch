import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

// ✅ Build tag (visual proof in JSON + header)
const BUILD_TAG = "FL-GET-PREVIEW-V2-2026-02-13-02";

// Base allow-list (exact)
const ALLOWED_ORIGINS = [
  "https://www.framerlaunch.com",
  "https://framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

// ✅ Allow patterns (Lovable preview domains + localhost)
function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;

  try {
    const u = new URL(origin);
    if (u.hostname.endsWith(".lovable.app")) return true;
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return true;
  } catch {
    // ignore
  }

  if (origin.startsWith("http://localhost") || origin.startsWith("http://127.0.0.1")) return true;

  return false;
}

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowOrigin = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0] || "*";

  // ✅ Bulletproof: echo requested headers back (prevents mismatch CORS failures)
  const requestedHeaders = req.headers.get("access-control-request-headers");
  const allowHeaders =
    requestedHeaders && requestedHeaders.trim().length > 0
      ? requestedHeaders
      : "authorization, x-client-info, apikey, content-type, cache-control, pragma, expires, accept, accept-language, if-none-match, x-requested-with, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers": allowHeaders,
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
    // ✅ Prevent caching anywhere (browser/CDN)
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    Pragma: "no-cache",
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
      .select("id, preview_output, created_at, updated_at")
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

    // ✅ Return debug-safe metadata (helps prove “freshness” without SQL)
    return new Response(
      JSON.stringify({
        preview_output: preview,
        plan_id: plan?.id || null,
        plan_created_at: plan?.created_at || null,
        plan_updated_at: (plan as any)?.updated_at || null,
        build: BUILD_TAG,
      }),
      { status: 200, headers },
    );
  } catch (_err) {
    return new Response(JSON.stringify({ error: "Internal server error", build: BUILD_TAG }), {
      status: 500,
      headers,
    });
  }
});
