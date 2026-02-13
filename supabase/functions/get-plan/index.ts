import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const BUILD_TAG = "FL-GET-PLAN-CORS-FINAL-2026-02-13-01";

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "*";
  const allowOrigin = origin && origin !== "null" ? origin : "*";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Methods": "GET,OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, expires, accept, accept-language, if-none-match, x-requested-with, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
    "Access-Control-Max-Age": "86400",
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID();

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
    const token = url.searchParams.get("token");
    const planId = url.searchParams.get("plan"); // optional

    if (!leadId || !UUID_REGEX.test(leadId)) {
      return new Response(JSON.stringify({ error: "Invalid lead", build: BUILD_TAG }), { status: 400, headers });
    }

    if (!token || token.length < 20) {
      return new Response(JSON.stringify({ error: "Missing token", build: BUILD_TAG }), { status: 403, headers });
    }

    if (planId && !UUID_REGEX.test(planId)) {
      return new Response(JSON.stringify({ error: "Invalid plan", build: BUILD_TAG }), { status: 400, headers });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // 1) lead
    const { data: lead, error: leadErr } = await supabase
      .from("leads")
      .select("id,email,verified,stage,deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (leadErr) {
      return new Response(JSON.stringify({ error: "Internal error", build: BUILD_TAG }), { status: 500, headers });
    }
    if (!lead || lead.deleted_at) {
      return new Response(JSON.stringify({ error: "Lead not found", build: BUILD_TAG }), { status: 404, headers });
    }
    if (!lead.verified) {
      return new Response(JSON.stringify({ error: "Not verified", build: BUILD_TAG }), { status: 403, headers });
    }

    // 2) plan
    let planQuery = supabase.from("plans").select("*").eq("lead_id", leadId);

    if (planId) {
      planQuery = planQuery.eq("id", planId);
    } else {
      planQuery = planQuery.order("created_at", { ascending: false }).limit(1);
    }

    const { data: plans, error: planErr } = await planQuery;
    if (planErr) {
      return new Response(JSON.stringify({ error: "Internal error", build: BUILD_TAG }), { status: 500, headers });
    }

    const plan = Array.isArray(plans) ? plans[0] : plans;
    if (!plan) {
      return new Response(JSON.stringify({ error: "Plan not found", build: BUILD_TAG }), { status: 404, headers });
    }

    // 3) token check
    const tokenHash = await sha256Hex(token);
    if (!plan.plan_access_token_hash || plan.plan_access_token_hash !== tokenHash) {
      return new Response(JSON.stringify({ error: "Access denied", build: BUILD_TAG }), { status: 403, headers });
    }

    // 4) latest refinement (optional)
    const { data: refinement } = await supabase
      .from("refinements")
      .select("*")
      .eq("plan_id", plan.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return new Response(
      JSON.stringify({
        ok: true,
        build: BUILD_TAG,
        lead: { id: lead.id, email: lead.email, verified: lead.verified, stage: lead.stage },
        plan,
        refinement: refinement || null,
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
