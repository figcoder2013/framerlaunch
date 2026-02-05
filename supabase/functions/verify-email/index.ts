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

// Structured logging helper
interface LogEntry {
  fn: string;
  ts: string;
  lead_id?: string;
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
}

// UUID validation regex
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Hash token with SHA-256
async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Generate a new random token (32 bytes = 64 hex chars)
function generateToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Helper for error redirects - always redirect to frontend instead of showing HTML
function errorRedirect(frontendUrl: string, reason: "invalid" | "expired"): Response {
  const redirectUrl = `${frontendUrl}/preview?verify=${reason}`;
  log({ fn: "verify-email", ts: new Date().toISOString(), step: "error_redirect", status: "info", message: `Redirecting to ${redirectUrl}` });
  return new Response(null, {
    status: 302,
    headers: {
      Location: redirectUrl,
      "Cache-Control": "no-store",
    },
  });
}

// Fallback URL if FRONTEND_URL is not configured
const FALLBACK_URL = "https://www.framerlaunch.com";

serve(async (req: Request): Promise<Response> => {
   const corsHeaders = getCorsHeaders(req);
   
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Resolve frontend URL for redirects (FRONTEND_URL takes priority, then APP_URL, then fallback)
  const frontendUrl = (Deno.env.get("FRONTEND_URL") || Deno.env.get("APP_URL") || FALLBACK_URL).trim();

  log({ fn: "verify-email", ts: new Date().toISOString(), step: "config", status: "info", message: `FRONTEND_URL resolved to: ${frontendUrl}` });

  try {
    // Extract token from query params
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    if (!token || token.length !== 64) {
      log({ fn: "verify-email", ts: new Date().toISOString(), step: "token_format", status: "error", message: "Invalid token format", code: 400 });
      return errorRedirect(frontendUrl, "invalid");
    }

    // Hash the provided token
    const tokenHash = await hashToken(token);

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find lead with matching hash and valid expiry
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, token_expires_at")
      .eq("verification_token_hash", tokenHash)
      .single();

    if (leadError || !lead) {
      log({ fn: "verify-email", ts: new Date().toISOString(), step: "lead_lookup", status: "error", message: "Lead not found", code: 400 });
      return errorRedirect(frontendUrl, "invalid");
    }

    // Check if token has expired
    const now = new Date();
    const expiresAt = new Date(lead.token_expires_at);

    if (now > expiresAt) {
      log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "token_expiry", status: "error", message: "Token expired", code: 400 });
      return errorRedirect(frontendUrl, "expired");
    }

    // Update lead: verified=true, verified_at=now(), stage='verified', clear token hash
    const { error: updateError } = await supabase
      .from("leads")
      .update({
        verified: true,
        verified_at: new Date().toISOString(),
        stage: "verified",
        verification_token_hash: null, // Clear token for security
      })
      .eq("id", lead.id);

    if (updateError) {
      log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "lead_update", status: "error", message: "Verification update failed", code: 500 });
      return errorRedirect(frontendUrl, "invalid");
    }

    // Validate lead.id is a valid UUID before redirect
    if (!uuidRegex.test(lead.id)) {
      log({ fn: "verify-email", ts: new Date().toISOString(), step: "uuid_validation", status: "error", message: "Invalid lead ID format", code: 400 });
      return errorRedirect(frontendUrl, "invalid");
    }

    // Fetch latest plan for this lead to mint a plan access token
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id")
      .eq("lead_id", lead.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    let redirectUrl: string;

    if (planError || !plan) {
      // No plan exists yet - redirect without token (edge case)
      log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "no_plan", status: "info", message: "No plan found for lead, redirecting without token" });
      redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`;
    } else {
      // Generate plan access token
      const planAccessToken = generateToken();
      const planAccessTokenHash = await hashToken(planAccessToken);

      // Store the hash in the plan (atomic update with verification)
      const { data: updatedPlan, error: planUpdateError } = await supabase
        .from("plans")
        .update({ plan_access_token_hash: planAccessTokenHash })
        .eq("id", plan.id)
        .select("id, plan_access_token_hash")
        .maybeSingle();

      if (planUpdateError || !updatedPlan) {
        log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "plan_token_update", status: "error", message: `Failed to store plan access token: ${planUpdateError?.message || "No row returned"}`, code: 500 });
        // Redirect without token - user will see access denied
        redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`;
      } else if (updatedPlan.plan_access_token_hash !== planAccessTokenHash) {
        log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "plan_token_update", status: "error", message: "Plan access token hash mismatch after update", code: 500 });
        redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`;
      } else {
        log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "plan_token_minted", status: "info", message: `Plan access token minted for plan ${plan.id}` });
        // Include plan ID in redirect URL for exact plan matching
        redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}&plan=${encodeURIComponent(plan.id)}&token=${planAccessToken}`;
      }
    }

    log({ fn: "verify-email", ts: new Date().toISOString(), lead_id: lead.id, step: "complete", status: "info", message: `Email verified successfully. Redirecting to: ${redirectUrl}` });

    return new Response(null, {
      status: 302,
      headers: {
        Location: redirectUrl,
        "Cache-Control": "no-store",
      },
    });

  } catch (error) {
    log({ fn: "verify-email", ts: new Date().toISOString(), step: "unhandled", status: "error", message: "Verification failed", code: 500 });
    return errorRedirect(frontendUrl, "invalid");
  }
});
