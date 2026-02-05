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

  log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "start", status: "info", message: "Request received" });

  try {
    // 1. Extract token from Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "auth", status: "error", message: "Missing or invalid Authorization header", code: 401, duration_ms: Date.now() - startTime });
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
      log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "auth_user", status: "error", message: authError?.message || "No user", code: 401, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: responseHeaders }
      );
    }

    log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "auth_user", status: "info", message: `User authenticated: ${user.id}` });

    // 3. Check if user is admin (using service role to bypass RLS)
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminRecord, error: adminError } = await supabaseAdmin
      .from("admin_users")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (adminError && adminError.code !== "PGRST116") {
      log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "admin_check", status: "error", message: adminError.message, duration_ms: Date.now() - startTime });
    }

    const isAdmin = !!adminRecord;
    if (!isAdmin) {
      log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "admin_check", status: "error", message: "User is not admin", code: 403, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Forbidden" }),
        { status: 403, headers: responseHeaders }
      );
    }

    log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "admin_check", status: "info", message: "Admin verified" });

    // 4. Parse query params from URL
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const pageSize = parseInt(url.searchParams.get("page_size") || "20");
    const search = url.searchParams.get("search") || "";
    const verified = url.searchParams.get("verified"); // "true" | "false" | null
    const stage = url.searchParams.get("stage") || "";
    const sort = url.searchParams.get("sort") || "created_at";
    const order = url.searchParams.get("order") || "desc";
    const includeDeleted = url.searchParams.get("include_deleted") === "true";

    log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "parse_params", status: "info", message: `Query params: page=${page}, pageSize=${pageSize}, search=${search}, verified=${verified}, stage=${stage}, include_deleted=${includeDeleted}` });

    // 5. Build leads query
    let query = supabaseAdmin.from("leads").select("*", { count: "exact" });

    // Filter out deleted leads unless include_deleted is true
    if (!includeDeleted) {
      query = query.is("deleted_at", null);
    }

    if (search) {
      query = query.ilike("email", `%${search}%`);
    }
    if (verified === "true") {
      query = query.eq("verified", true);
    } else if (verified === "false") {
      query = query.eq("verified", false);
    }
    if (stage && stage !== "all") {
      query = query.eq("stage", stage);
    }

    // 6. Apply sorting and pagination
    const validSortColumns = ["created_at", "updated_at", "email"];
    const sortColumn = validSortColumns.includes(sort) ? sort : "created_at";
    query = query.order(sortColumn, { ascending: order === "asc" });
    
    const offset = (page - 1) * pageSize;
    query = query.range(offset, offset + pageSize - 1);

    const { data: leads, count: total, error: leadsError } = await query;

    if (leadsError) {
      log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "fetch_leads", status: "error", message: leadsError.message, code: 500, duration_ms: Date.now() - startTime });
      return new Response(
        JSON.stringify({ error: "Failed to fetch leads" }),
        { status: 500, headers: responseHeaders }
      );
    }

    log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "fetch_leads", status: "info", message: `Fetched ${leads?.length || 0} leads, total: ${total}` });

    // Handle empty results
    if (!leads || leads.length === 0) {
      return new Response(
        JSON.stringify({
          page,
          page_size: pageSize,
          total: total || 0,
          leads: [],
        }),
        { status: 200, headers: responseHeaders }
      );
    }

    // 7. Get counts for each lead (batch approach)
    const leadIds = leads.map(l => l.id);

    // Submissions count
    const { data: submissions } = await supabaseAdmin
      .from("submissions")
      .select("id, lead_id")
      .in("lead_id", leadIds);

    // Contacts count
    const { data: contacts } = await supabaseAdmin
      .from("contacts")
      .select("id, lead_id")
      .in("lead_id", leadIds);

    // Plans (for has_plan AND refinements join)
    const { data: plans } = await supabaseAdmin
      .from("plans")
      .select("id, lead_id")
      .in("lead_id", leadIds);

    // Refinements count (via plan_id)
    const planIds = plans?.map(p => p.id) || [];
    const { data: refinements } = planIds.length > 0
      ? await supabaseAdmin
          .from("refinements")
          .select("id, plan_id")
          .in("plan_id", planIds)
      : { data: [] };

    log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "fetch_counts", status: "info", message: `Counts - submissions: ${submissions?.length || 0}, contacts: ${contacts?.length || 0}, plans: ${plans?.length || 0}, refinements: ${refinements?.length || 0}` });

    // 8. Map counts to leads
    const leadsWithCounts = leads.map(lead => {
      const leadPlans = plans?.filter(p => p.lead_id === lead.id) || [];
      const leadPlanIds = leadPlans.map(p => p.id);

      return {
        id: lead.id,
        email: lead.email,
        verified: lead.verified,
        stage: lead.stage,
        source: lead.source,
        referrer: lead.referrer,
        utm_source: lead.utm_source,
        utm_medium: lead.utm_medium,
        utm_campaign: lead.utm_campaign,
        created_at: lead.created_at,
        updated_at: lead.updated_at,
        deleted_at: lead.deleted_at,
        deleted_by: lead.deleted_by,
        delete_reason: lead.delete_reason,
        submissions_count: submissions?.filter(s => s.lead_id === lead.id).length || 0,
        contacts_count: contacts?.filter(c => c.lead_id === lead.id).length || 0,
        has_plan: leadPlans.length > 0,
        refinements_count: refinements?.filter(r => leadPlanIds.includes(r.plan_id)).length || 0,
      };
    });

    log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "complete", status: "info", message: "Request completed", duration_ms: Date.now() - startTime });

    // 9. Return response
    return new Response(
      JSON.stringify({
        page,
        page_size: pageSize,
        total: total || 0,
        leads: leadsWithCounts,
      }),
      { status: 200, headers: responseHeaders }
    );
  } catch (error) {
    log({ fn: "admin-leads", ts: new Date().toISOString(), request_id: requestId, step: "unhandled", status: "error", message: String(error), code: 500, duration_ms: Date.now() - startTime });
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: responseHeaders }
    );
  }
});
