import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
    Vary: "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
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
  const corsHeaders = getCorsHeaders(req);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-request-id": requestId,
  };

  // Only allow GET
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    const url = new URL(req.url);
    const leadId = url.searchParams.get("lead");
    const token = url.searchParams.get("token");
    const planId = url.searchParams.get("plan"); // optional but supported

    if (!leadId || !UUID_REGEX.test(leadId)) {
      return new Response(JSON.stringify({ error: "Invalid lead" }), { status: 400, headers: responseHeaders });
    }

    if (!token || token.length < 20) {
      return new Response(JSON.stringify({ error: "Missing token" }), { status: 403, headers: responseHeaders });
    }

    if (planId && !UUID_REGEX.test(planId)) {
      return new Response(JSON.stringify({ error: "Invalid plan" }), { status: 400, headers: responseHeaders });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // 1) Fetch lead
    const { data: lead, error: leadErr } = await supabase
      .from("leads")
      .select("id,email,verified,stage,deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (leadErr) {
      return new Response(JSON.stringify({ error: "Internal error" }), { status: 500, headers: responseHeaders });
    }

    if (!lead) {
      return new Response(JSON.stringify({ error: "Lead not found" }), { status: 404, headers: responseHeaders });
    }

    if (lead.deleted_at) {
      // admin može vidjeti u admin panelu, ali public access blokiran
      return new Response(JSON.stringify({ error: "Lead deleted" }), { status: 404, headers: responseHeaders });
    }

    if (!lead.verified) {
      return new Response(JSON.stringify({ error: "Not verified" }), { status: 403, headers: responseHeaders });
    }

    // 2) Fetch plan (specific plan if provided, else latest)
    let planQuery = supabase.from("plans").select("*").eq("lead_id", leadId);

    if (planId) planQuery = planQuery.eq("id", planId);
    else planQuery = planQuery.order("created_at", { ascending: false }).limit(1);

    const { data: plans, error: planErr } = await planQuery;

    if (planErr) {
      return new Response(JSON.stringify({ error: "Internal error" }), { status: 500, headers: responseHeaders });
    }

    const plan = Array.isArray(plans) ? plans[0] : plans;
    if (!plan) {
      return new Response(JSON.stringify({ error: "Plan not found" }), { status: 404, headers: responseHeaders });
    }

    // 3) Token check (token matches plan_access_token_hash)
    const tokenHash = await sha256Hex(token);
    if (!plan.plan_access_token_hash || plan.plan_access_token_hash !== tokenHash) {
      return new Response(JSON.stringify({ error: "Access denied" }), { status: 403, headers: responseHeaders });
    }

    // 4) Fetch latest refinement for that plan (optional)
    const { data: refinement } = await supabase
      .from("refinements")
      .select("*")
      .eq("plan_id", plan.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return new Response(
      JSON.stringify({
        lead: {
          id: lead.id,
          email: lead.email,
          verified: lead.verified,
          stage: lead.stage,
        },
        plan,
        refinement: refinement || null,
      }),
      { status: 200, headers: responseHeaders },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
