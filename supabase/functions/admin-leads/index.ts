import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  console.log("[admin-leads] Request received");

  try {
    // 1. Extract token from Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.log("[admin-leads] Missing or invalid Authorization header");
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");

    // 2. Validate token and get user
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();

    if (authError || !user) {
      console.log("[admin-leads] Auth error or no user:", authError?.message);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[admin-leads] User authenticated:", user.id);

    // 3. Check if user is admin (using service role to bypass RLS)
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: adminRecord, error: adminError } = await supabaseAdmin
      .from("admin_users")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (adminError && adminError.code !== "PGRST116") {
      console.error("[admin-leads] Database error:", adminError.message);
    }

    const isAdmin = !!adminRecord;
    if (!isAdmin) {
      console.log("[admin-leads] User is not admin");
      return new Response(
        JSON.stringify({ error: "Forbidden" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[admin-leads] Admin verified, fetching leads");

    // 4. Parse query params from URL
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const pageSize = parseInt(url.searchParams.get("page_size") || "20");
    const search = url.searchParams.get("search") || "";
    const verified = url.searchParams.get("verified"); // "true" | "false" | null
    const stage = url.searchParams.get("stage") || "";
    const sort = url.searchParams.get("sort") || "created_at";
    const order = url.searchParams.get("order") || "desc";

    console.log("[admin-leads] Query params:", { page, pageSize, search, verified, stage, sort, order });

    // 5. Build leads query
    let query = supabaseAdmin.from("leads").select("*", { count: "exact" });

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
      console.error("[admin-leads] Leads query error:", leadsError.message);
      return new Response(
        JSON.stringify({ error: "Failed to fetch leads" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("[admin-leads] Fetched", leads?.length, "leads, total:", total);

    // Handle empty results
    if (!leads || leads.length === 0) {
      return new Response(
        JSON.stringify({
          page,
          page_size: pageSize,
          total: total || 0,
          leads: [],
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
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

    console.log("[admin-leads] Batch counts - submissions:", submissions?.length, 
                "contacts:", contacts?.length, "plans:", plans?.length, 
                "refinements:", refinements?.length);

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
        submissions_count: submissions?.filter(s => s.lead_id === lead.id).length || 0,
        contacts_count: contacts?.filter(c => c.lead_id === lead.id).length || 0,
        has_plan: leadPlans.length > 0,
        refinements_count: refinements?.filter(r => leadPlanIds.includes(r.plan_id)).length || 0,
      };
    });

    // 9. Return response
    return new Response(
      JSON.stringify({
        page,
        page_size: pageSize,
        total: total || 0,
        leads: leadsWithCounts,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("[admin-leads] Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
