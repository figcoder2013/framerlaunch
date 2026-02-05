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
   const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
   return {
     "Access-Control-Allow-Origin": allowedOrigin,
     "Vary": "Origin",
     "Access-Control-Allow-Headers":
       "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
     "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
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

serve(async (req: Request): Promise<Response> => {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();

   const corsHeaders = getCorsHeaders(req);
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
    const planId = url.searchParams.get("plan");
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

    // Validate plan ID format if provided
    if (planId && !uuidRegex.test(planId)) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "validate_plan", status: "error", message: "Invalid plan ID format", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Invalid plan ID format" }), {
        status: 400,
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

    // Fetch plan - by ID if provided, else latest for lead
    let plan;
    let planError;

    if (planId) {
      // Fetch specific plan by ID (ensures we get the exact plan the token was minted for)
      const result = await supabase
        .from("plans")
        .select("id, preview_output, full_output, plan_access_token_hash, created_at, updated_at, lead_id")
        .eq("id", planId)
        .maybeSingle();
      
      plan = result.data;
      planError = result.error;
      
      // Verify the plan belongs to the lead
      if (plan && plan.lead_id !== leadId) {
        log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: planId, step: "plan_ownership", status: "error", message: "Plan does not belong to lead", code: 403, duration_ms: Date.now() - startTime });
        return new Response(JSON.stringify({ error: "Access denied. Plan does not belong to this lead." }), {
          status: 403,
          headers: responseHeaders,
        });
      }
    } else {
      // Fallback: fetch latest plan for lead (backwards compatibility)
      const result = await supabase
        .from("plans")
        .select("id, preview_output, full_output, plan_access_token_hash, created_at, updated_at")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      plan = result.data;
      planError = result.error;
    }

    if (planError) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: planId || "latest", step: "fetch_plan", status: "error", message: `Plan fetch error: ${planError.message}`, code: 500, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Failed to fetch plan" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    if (!plan) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: planId || "latest", step: "fetch_plan", status: "error", message: "Plan not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Plan not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    // Debug: Log token validation details (safe - only hash prefixes, never raw token)
    const storedHashExists = !!plan.plan_access_token_hash;
    const storedHashPrefix = plan.plan_access_token_hash?.substring(0, 8) || "null";
    const providedHashPrefix = tokenHash.substring(0, 8);

    log({ 
      fn: "get-plan", 
      ts: new Date().toISOString(), 
      request_id: requestId, 
      lead_id: leadId, 
      plan_id: plan.id, 
      step: "token_debug", 
      status: "info", 
      message: `Token check: stored_exists=${storedHashExists}, stored_prefix=${storedHashPrefix}, provided_prefix=${providedHashPrefix}, match=${plan.plan_access_token_hash === tokenHash}` 
    });

    // Validate token hash matches
    if (plan.plan_access_token_hash !== tokenHash) {
      log({ fn: "get-plan", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "token_match", status: "error", message: `Token mismatch: stored_prefix=${storedHashPrefix}, provided_prefix=${providedHashPrefix}`, code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Access denied. Invalid access token." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Plan is considered "generated" for /plan page when full_output exists
    // (preview_output is generated separately during wizard CTA)
    const isGenerated = !!(
      plan.full_output && plan.full_output.length > 100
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
