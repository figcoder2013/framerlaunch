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

// UUID v4 regex pattern
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface LogEntry {
  fn: string;
  ts: string;
  request_id: string;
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

Deno.serve(async (req) => {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();

  const corsHeaders = getCorsHeaders(req);
  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-request-id": requestId,
  };

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // Only allow GET
  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    // Get Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "auth",
        status: "error",
        message: "Missing or invalid Authorization header",
        code: 401,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: responseHeaders,
      });
    }

    const token = authHeader.replace("Bearer ", "");

    // Create Supabase client with user's token
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });

    // Validate user
    const { data: userData, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !userData.user) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "auth_user",
        status: "error",
        message: userError?.message || "No user",
        code: 401,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: responseHeaders,
      });
    }

    const userId = userData.user.id;
    log({
      fn: "admin-lead-detail",
      ts: new Date().toISOString(),
      request_id: requestId,
      step: "auth_user",
      status: "info",
      message: `User authenticated: ${userId}`,
    });

    // Create admin client for privileged operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check admin status
    const { data: adminData, error: adminError } = await supabaseAdmin
      .from("admin_users")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (adminError) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "admin_check",
        status: "error",
        message: adminError.message,
        code: 500,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Internal server error" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    if (!adminData) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "admin_check",
        status: "error",
        message: "User is not an admin",
        code: 403,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    log({
      fn: "admin-lead-detail",
      ts: new Date().toISOString(),
      request_id: requestId,
      step: "admin_check",
      status: "info",
      message: "Admin verified",
    });

    // Parse query params
    const url = new URL(req.url);
    const leadId = url.searchParams.get("lead");

    // Validate lead ID
    if (!leadId) {
      return new Response(JSON.stringify({ error: "Missing lead parameter" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    if (!UUID_REGEX.test(leadId)) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "validate_lead",
        status: "error",
        message: "Invalid UUID format",
        code: 400,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Invalid lead ID format" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    log({
      fn: "admin-lead-detail",
      ts: new Date().toISOString(),
      request_id: requestId,
      lead_id: leadId,
      step: "fetch_lead",
      status: "info",
      message: "Fetching lead detail",
    });

    // 1) Fetch lead (keep as * because UI uses deleted_* fields)
    const { data: lead, error: leadError } = await supabaseAdmin.from("leads").select("*").eq("id", leadId).single();

    if (leadError) {
      if (leadError.code === "PGRST116") {
        log({
          fn: "admin-lead-detail",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: leadId,
          step: "fetch_lead",
          status: "error",
          message: "Lead not found",
          code: 404,
          duration_ms: Date.now() - startTime,
        });
        return new Response(JSON.stringify({ error: "Lead not found" }), {
          status: 404,
          headers: responseHeaders,
        });
      }
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_lead",
        status: "error",
        message: leadError.message,
        code: 500,
        duration_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error: "Internal server error" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    // ✅ NEW: email_cases (all other leads with same email)
    // We deliberately return a safe subset (no token hashes).
    let email_cases: Array<Record<string, unknown>> = [];
    const leadEmail = (lead?.email || "").trim();

    if (leadEmail) {
      const { data: casesData, error: casesError } = await supabaseAdmin
        .from("leads")
        .select(
          [
            "id",
            "email",
            "verified",
            "stage",
            "created_at",
            "updated_at",
            "deleted_at",
            "source",
            "referrer",
            "utm_source",
            "utm_medium",
            "utm_campaign",
          ].join(","),
        )
        .eq("email", leadEmail)
        .neq("id", leadId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (casesError) {
        log({
          fn: "admin-lead-detail",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: leadId,
          step: "fetch_email_cases",
          status: "error",
          message: casesError.message,
        });
      } else {
        email_cases = casesData || [];
      }
    }

    // 2) Fetch latest submission
    const { data: submissions, error: submissionError } = await supabaseAdmin
      .from("submissions")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (submissionError) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_submission",
        status: "error",
        message: submissionError.message,
      });
    }

    const submission = submissions?.[0] || null;

    // 3) Fetch latest plan
    const { data: plans, error: planError } = await supabaseAdmin
      .from("plans")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (planError) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_plan",
        status: "error",
        message: planError.message,
      });
    }

    const plan = plans?.[0] || null;

    // 4) Fetch refinements for that plan (if exists)
    let refinements: unknown[] = [];
    if (plan) {
      const { data: refinementsData, error: refinementsError } = await supabaseAdmin
        .from("refinements")
        .select("*")
        .eq("plan_id", (plan as { id: string }).id)
        .order("created_at", { ascending: true });

      if (refinementsError) {
        log({
          fn: "admin-lead-detail",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: leadId,
          step: "fetch_refinements",
          status: "error",
          message: refinementsError.message,
        });
      } else {
        refinements = refinementsData || [];
      }
    }

    // 5) Fetch contacts for this lead
    const { data: contacts, error: contactsError } = await supabaseAdmin
      .from("contacts")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false });

    if (contactsError) {
      log({
        fn: "admin-lead-detail",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: leadId,
        step: "fetch_contacts",
        status: "error",
        message: contactsError.message,
      });
    }

    // 6) Log audit entry for view action
    await supabaseAdmin.from("admin_audit_logs").insert({
      admin_user_id: userId,
      action: "view_lead",
      lead_id: leadId,
      meta: { request_id: requestId },
    });

    log({
      fn: "admin-lead-detail",
      ts: new Date().toISOString(),
      request_id: requestId,
      lead_id: leadId,
      step: "complete",
      status: "info",
      message: `Lead detail fetched: cases=${email_cases.length}, hasSubmission=${!!submission}, hasPlan=${!!plan}, refinements=${refinements.length}, contacts=${contacts?.length || 0}`,
      duration_ms: Date.now() - startTime,
    });

    // Return response
    return new Response(
      JSON.stringify({
        lead,
        email_cases, // ✅ NEW FIELD for "Cases" tab
        submission,
        plan,
        refinements,
        contacts: contacts || [],
      }),
      { status: 200, headers: responseHeaders },
    );
  } catch (error) {
    log({
      fn: "admin-lead-detail",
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
