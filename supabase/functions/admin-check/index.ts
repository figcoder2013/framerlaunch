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
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
  duration_ms?: number;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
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

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  log({ fn: "admin-check", ts: new Date().toISOString(), request_id: requestId, step: "start", status: "info", message: "Request received" });

  try {
    // 1. Extract token from Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      log({ fn: "admin-check", ts: new Date().toISOString(), request_id: requestId, step: "auth", status: "error", message: "Missing or invalid Authorization header", code: 401, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: responseHeaders }
      );
    }

    // 2. Validate token and get user
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      log({ fn: "admin-check", ts: new Date().toISOString(), request_id: requestId, step: "auth_user", status: "error", message: authError?.message || "No user", code: 401, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: responseHeaders }
      );
    }

    log({ fn: "admin-check", ts: new Date().toISOString(), request_id: requestId, step: "auth_user", status: "info", message: `User authenticated: ${user.id}` });

    // 3. Check if user is admin (using service role to bypass RLS)
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminRecord, error: adminError } = await supabaseAdmin
      .from("admin_users")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (adminError && adminError.code !== "PGRST116") {
      // PGRST116 = no rows returned, which is expected for non-admins
      log({ fn: "admin-check", ts: new Date().toISOString(), request_id: requestId, step: "admin_check", status: "error", message: adminError.message, duration_ms: Date.now() - startTime });
    }

    const isAdmin = !!adminRecord;
    log({ fn: "admin-check", ts: new Date().toISOString(), request_id: requestId, step: "complete", status: "info", message: `Admin status: ${isAdmin}`, duration_ms: Date.now() - startTime });

    return new Response(
      JSON.stringify({ is_admin: isAdmin }),
      { status: 200, headers: responseHeaders }
    );
  } catch (error) {
    log({ fn: "admin-check", ts: new Date().toISOString(), request_id: requestId, step: "unhandled", status: "error", message: String(error), code: 500, duration_ms: Date.now() - startTime });
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: responseHeaders }
    );
  }
});
