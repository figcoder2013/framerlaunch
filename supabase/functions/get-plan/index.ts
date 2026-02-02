import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Vary": "Origin",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
};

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

serve(async (req: Request): Promise<Response> => {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();

  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-request-id": requestId,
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
    const token = url.searchParams.get("token");

    // Validate lead UUID format
    if (!leadId || !uuidRegex.test(leadId)) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, step: "validate_lead", status: "error", message: "Invalid lead ID format", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Invalid lead ID format" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    // Validate token format
    if (!token || !tokenRegex.test(token)) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "validate_token", status: "error", message: "Invalid or missing access token", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Access denied. Please use the link from your verification email." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch lead with deleted_at
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, email, verified, stage, deleted_at")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "fetch_lead", status: "error", message: "Lead not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    // Block access for deleted leads
    if (lead.deleted_at) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "deleted_check", status: "error", message: "Lead is deleted", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Plan not available" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Check if lead is verified
    if (!lead.verified) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "verify_check", status: "error", message: "Lead not verified", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Please verify your email first" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Hash the provided token
    const tokenHash = await hashToken(token);

    // Fetch latest plan for lead with matching token hash
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, preview_output, full_output, plan_access_token_hash, created_at, updated_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (planError || !plan) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "fetch_plan", status: "error", message: "Plan not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Plan not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    // Validate token hash matches
    if (plan.plan_access_token_hash !== tokenHash) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "token_match", status: "error", message: "Invalid access token", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Access denied. Invalid access token." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Determine if plan is generated (safer check: not null, not empty, length > 100)
    const isGenerated = !!(
      plan.preview_output &&
      plan.preview_output.length > 100 &&
      plan.full_output &&
      plan.full_output.length > 100
    );

    // Fetch latest refinement for this plan (if any)
    const { data: refinement } = await supabase
      .from("refinements")
      .select("user_input, ai_output, created_at")
      .eq("plan_id", plan.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "complete", status: "info", message: `Plan retrieved, is_generated: ${isGenerated}, has_refinement: ${!!refinement}`, duration_ms: Date.now() - startTime });

    return new Response(
      JSON.stringify({
        lead: {
          id: lead.id,
          email: lead.email,
          verified: lead.verified,
          stage: lead.stage,
        },
        plan: {
          id: plan.id,
          preview_output: plan.preview_output,
          full_output: plan.full_output,
          is_generated: isGenerated,
          created_at: plan.created_at,
          updated_at: plan.updated_at,
        },
        refinement: refinement
          ? {
              user_input: refinement.user_input,
              ai_output: refinement.ai_output,
            }
          : null,
      }),
      {
        status: 200,
        headers: responseHeaders,
      }
    );
  } catch (error) {
    log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, step: "unhandled", status: "error", message: String(error), code: 500, duration_ms: Date.now() - startTime });
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
