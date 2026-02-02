import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// UUID v4 regex pattern
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Only allow GET
  if (req.method !== "GET") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    // Get Authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      console.log("Missing or invalid Authorization header");
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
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
      console.log("Invalid user token:", userError?.message);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userId = userData.user.id;
    console.log("User authenticated:", userId);

    // Create admin client for privileged operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check admin status
    const { data: adminData, error: adminError } = await supabaseAdmin
      .from("admin_users")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (adminError) {
      console.error("Admin check error:", adminError);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!adminData) {
      console.log("User is not an admin:", userId);
      return new Response(
        JSON.stringify({ error: "Forbidden" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Admin verified:", userId);

    // Parse query params
    const url = new URL(req.url);
    const leadId = url.searchParams.get("lead");

    // Validate lead ID
    if (!leadId) {
      return new Response(
        JSON.stringify({ error: "Missing lead parameter" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!UUID_REGEX.test(leadId)) {
      console.log("Invalid UUID format:", leadId);
      return new Response(
        JSON.stringify({ error: "Invalid lead ID format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Fetching lead detail for:", leadId);

    // 1. Fetch lead
    const { data: lead, error: leadError } = await supabaseAdmin
      .from("leads")
      .select("*")
      .eq("id", leadId)
      .single();

    if (leadError) {
      if (leadError.code === "PGRST116") {
        console.log("Lead not found:", leadId);
        return new Response(
          JSON.stringify({ error: "Lead not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      console.error("Lead fetch error:", leadError);
      return new Response(
        JSON.stringify({ error: "Internal server error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Fetch latest submission
    const { data: submissions, error: submissionError } = await supabaseAdmin
      .from("submissions")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (submissionError) {
      console.error("Submission fetch error:", submissionError);
    }

    const submission = submissions?.[0] || null;

    // 3. Fetch latest plan
    const { data: plans, error: planError } = await supabaseAdmin
      .from("plans")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (planError) {
      console.error("Plan fetch error:", planError);
    }

    const plan = plans?.[0] || null;

    // 4. Fetch refinements for that plan (if exists)
    let refinements: unknown[] = [];
    if (plan) {
      const { data: refinementsData, error: refinementsError } = await supabaseAdmin
        .from("refinements")
        .select("*")
        .eq("plan_id", plan.id)
        .order("created_at", { ascending: true });

      if (refinementsError) {
        console.error("Refinements fetch error:", refinementsError);
      } else {
        refinements = refinementsData || [];
      }
    }

    // 5. Fetch contacts for this lead
    const { data: contacts, error: contactsError } = await supabaseAdmin
      .from("contacts")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false });

    if (contactsError) {
      console.error("Contacts fetch error:", contactsError);
    }

    console.log("Lead detail fetched successfully:", {
      leadId,
      hasSubmission: !!submission,
      hasPlan: !!plan,
      refinementsCount: refinements.length,
      contactsCount: contacts?.length || 0,
    });

    // Return response
    return new Response(
      JSON.stringify({
        lead,
        submission,
        plan,
        refinements,
        contacts: contacts || [],
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
