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
    // 1. Extract and validate auth token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, step: "auth", status: "error", message: "Missing authorization", code: 401, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: responseHeaders,
      });
    }

    // 2. Parse body and get lead_id
    const body = await req.json();
    const leadId = body.lead_id;

    if (!leadId || !uuidRegex.test(leadId)) {
      log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, step: "validate_lead", status: "error", message: "Invalid lead ID format", code: 400, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Invalid lead ID format" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    // 3. Validate user and check admin status
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "auth_user", status: "error", message: "Invalid token", code: 401, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: responseHeaders,
      });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminRecord } = await supabaseAdmin
      .from("admin_users")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (!adminRecord) {
      log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "admin_check", status: "error", message: "Not an admin", code: 403, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: responseHeaders,
      });
    }

    // 4. Check lead exists and get current status
    const { data: lead, error: leadError } = await supabaseAdmin
      .from("leads")
      .select("id, email, deleted_at")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "fetch_lead", status: "error", message: "Lead not found", code: 404, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Lead not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    // 5. Idempotent check - if not deleted, return success
    if (!lead.deleted_at) {
      log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "already_restored", status: "info", message: "Lead is not deleted", duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({
          success: true,
          lead_id: leadId,
          already_restored: true,
        }),
        { status: 200, headers: responseHeaders }
      );
    }

    // 6. Restore - clear deletion fields
    const { error: updateError } = await supabaseAdmin
      .from("leads")
      .update({
        deleted_at: null,
        deleted_by: null,
        delete_reason: null,
      })
      .eq("id", leadId);

    if (updateError) {
      log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "restore", status: "error", message: "Restore failed", code: 500, duration_ms: Date.now() - startTime });
      return new Response(JSON.stringify({ error: "Failed to restore lead" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    // 7. Log audit entry
    await supabaseAdmin.from("admin_audit_logs").insert({
      admin_user_id: user.id,
      action: "restore_lead",
      lead_id: leadId,
      meta: {
        email: lead.email,
        request_id: requestId,
        previous_deleted_at: lead.deleted_at,
      },
    });

    log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, lead_id: leadId, step: "complete", status: "info", message: `Lead restored: ${lead.email}`, duration_ms: Date.now() - startTime });

    return new Response(
      JSON.stringify({
        success: true,
        lead_id: leadId,
      }),
      { status: 200, headers: responseHeaders }
    );

  } catch (error) {
    log({ fn: "admin-restore-lead", ts: new Date().toISOString(), request_id: requestId, step: "unhandled", status: "error", message: String(error), code: 500, duration_ms: Date.now() - startTime });
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
