import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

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

// Rate limit helper
interface RateLimitConfig {
  action: string;
  leadId: string;
  windowMinutes: number;
  maxAttempts: number;
}

async function checkRateLimit(
  supabase: SupabaseClient,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number }> {
  const windowStart = new Date(
    Date.now() - config.windowMinutes * 60 * 1000
  ).toISOString();

  // Count recent attempts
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

  if (currentCount >= config.maxAttempts) {
    return { allowed: false, remaining: 0 };
  }

  // Upsert counter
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

const REFINEMENT_SYSTEM_PROMPT = `You are an expert website strategist and copywriter. You are refining a website plan based on user feedback.

Your outputs should be in Markdown format with clear headings and sections.
Be specific and actionable, not generic.
Acknowledge the user's request and explain the changes you've made.`;

const REFINEMENT_PROMPT_TEMPLATE = `You previously created this website plan:

{full_output}

The user has requested the following refinement:

"{user_message}"

Please provide an updated response that:
1. Acknowledges their specific request
2. Explains what changes you've made
3. Provides any additional recommendations based on their input

Keep your response focused and actionable. Format in Markdown.`;

async function generateWithOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
  
  if (!OPENAI_API_KEY) {
    throw new Error("OpenAI API key not configured");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 3000,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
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

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    const body = await req.json();
    const { lead_id: leadId, token, message } = body;

    // Validate lead UUID format
    if (!leadId || !uuidRegex.test(leadId)) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, step: "validate_lead", status: "error", message: "Invalid lead ID format", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Invalid lead ID format" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    // Validate token format
    if (!token || !tokenRegex.test(token)) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "validate_token", status: "error", message: "Invalid or missing access token", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Access denied. Please use the link from your verification email." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Validate message
    if (!message || typeof message !== "string" || message.trim().length === 0) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "validate_message", status: "error", message: "Message is required", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    if (message.length > 2000) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "validate_message", status: "error", message: "Message too long", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Message is too long (max 2000 characters)" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    // Initialize Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check rate limit BEFORE any expensive operations
    const rateLimit = await checkRateLimit(supabase, {
      action: "submit_refinement",
      leadId: leadId,
      windowMinutes: 10,
      maxAttempts: 3,
    });

    if (!rateLimit.allowed) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "rate_limit", status: "error", message: "Rate limit exceeded", code: 429, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
        { status: 429, headers: responseHeaders }
      );
    }

    // Fetch lead
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, verified")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "fetch_lead", status: "error", message: "Lead not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    if (!lead.verified) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "verify_check", status: "error", message: "Lead not verified", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Please verify your email first" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Hash the provided token
    const tokenHash = await hashToken(token);

    // Fetch latest plan for lead
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id, full_output, plan_access_token_hash")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    if (planError || !plan) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "fetch_plan", status: "error", message: "Plan not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Plan not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    // Validate token hash matches
    if (plan.plan_access_token_hash !== tokenHash) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "token_match", status: "error", message: "Invalid access token", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Access denied. Invalid access token." }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // Check if refinement already exists for this plan (limit: 1 per plan)
    const { data: existingRefinement } = await supabase
      .from("refinements")
      .select("id")
      .eq("plan_id", plan.id)
      .limit(1)
      .single();

    if (existingRefinement) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "check_existing", status: "error", message: "Refinement already submitted", code: 409, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Refinement already submitted. You can only submit one refinement request." }), {
        status: 409,
        headers: responseHeaders,
      });
    }

    log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "generating", status: "info", message: "Starting refinement generation" });

    // Generate refined output with OpenAI
    const refinementPrompt = REFINEMENT_PROMPT_TEMPLATE
      .replace("{full_output}", plan.full_output || "")
      .replace("{user_message}", message.trim());

    const aiOutput = await generateWithOpenAI(REFINEMENT_SYSTEM_PROMPT, refinementPrompt);

    // Insert refinement
    const { error: insertError } = await supabase
      .from("refinements")
      .insert({
        plan_id: plan.id,
        user_input: message.trim(),
        ai_output: aiOutput,
      });

    if (insertError) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "insert_refinement", status: "error", message: "Failed to save refinement", code: 500, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Failed to save refinement" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    // Update plan's full_output with refined content
    const { error: updateError } = await supabase
      .from("plans")
      .update({
        full_output: aiOutput,
        updated_at: new Date().toISOString(),
      })
      .eq("id", plan.id);

    if (updateError) {
      log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "update_plan", status: "error", message: "Failed to update plan", code: 500, duration_ms: Date.now() - startTime });
      // Don't fail the request - refinement was saved
    }

    // Update lead stage
    await supabase
      .from("leads")
      .update({ stage: "refined" })
      .eq("id", leadId);

    log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, plan_id: plan.id, step: "complete", status: "info", message: "Refinement submitted successfully", duration_ms: Date.now() - startTime });

    return new Response(
      JSON.stringify({
        ai_output: aiOutput,
      }),
      {
        status: 200,
        headers: responseHeaders,
      }
    );
  } catch (error) {
    log({ fn: "submit-refinement", ts: new Date().toISOString(), request_id: requestId, step: "unhandled", status: "error", message: String(error), code: 500, duration_ms: Date.now() - startTime });
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
