import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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
const FALLBACK_URL = "https://framerlaunch.lovable.app";

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "GET") {
    return new Response("Method not allowed", { status: 405 });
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

    // Redirect to /plan?lead=<lead_id> with URL-encoded lead ID
    const redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`;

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
