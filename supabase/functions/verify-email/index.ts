import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const BUILD_TAG = "FIGCODER-VERIFY-EMAIL-2026-03-04-01";

const ALLOWED_ORIGINS = [
  // Legacy
  "https://www.framerlaunch.com",
  "https://framerlaunch.com",
  "https://framerlaunch.lovable.app",

  // New primary
  "https://www.figcoder.com",
  "https://figcoder.com",

  Deno.env.get("FRONTEND_URL"),
  Deno.env.get("APP_URL"),
].filter(Boolean) as string[];

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;

  try {
    const u = new URL(origin);
    if (u.hostname.endsWith(".lovable.app")) return true;
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return true;
  } catch {
    // ignore
  }

  if (origin.startsWith("http://localhost") || origin.startsWith("http://127.0.0.1")) return true;

  return false;
}

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0] || "*";

  const requestedHeaders = req.headers.get("access-control-request-headers");
  const allowHeaders =
    requestedHeaders && requestedHeaders.trim().length > 0
      ? requestedHeaders
      : "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Headers": allowHeaders,
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Max-Age": "86400",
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

function generateToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function errorRedirect(frontendUrl: string, reason: "invalid" | "expired"): Response {
  const redirectUrl = `${frontendUrl}/preview?verify=${reason}`;
  return new Response(null, {
    status: 302,
    headers: { Location: redirectUrl, "Cache-Control": "no-store" },
  });
}

const FALLBACK_URL = "https://www.figcoder.com";

serve(async (req: Request): Promise<Response> => {
  const startTime = Date.now();
  const requestId = crypto.randomUUID();
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }), {
      status: 405,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "x-build-tag": BUILD_TAG,
        "x-request-id": requestId,
      },
    });
  }

  const frontendUrl = normalizeBaseUrl(
    (Deno.env.get("FRONTEND_URL") || Deno.env.get("APP_URL") || FALLBACK_URL).trim(),
  );

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    if (!token || !tokenRegex.test(token)) {
      log({
        fn: "verify-email",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "token_format",
        status: "error",
        message: "Invalid token format",
        code: 400,
        duration_ms: Date.now() - startTime,
      });
      return errorRedirect(frontendUrl, "invalid");
    }

    const tokenHash = await hashToken(token);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id, token_expires_at, verified, deleted_at")
      .eq("verification_token_hash", tokenHash)
      .maybeSingle();

    if (leadError || !lead) {
      log({
        fn: "verify-email",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "lead_lookup",
        status: "error",
        message: "Lead not found for token hash",
        code: 400,
        duration_ms: Date.now() - startTime,
      });
      return errorRedirect(frontendUrl, "invalid");
    }

    if (!uuidRegex.test(lead.id)) {
      log({
        fn: "verify-email",
        ts: new Date().toISOString(),
        request_id: requestId,
        step: "uuid_validation",
        status: "error",
        message: "Invalid lead UUID",
        code: 400,
        duration_ms: Date.now() - startTime,
      });
      return errorRedirect(frontendUrl, "invalid");
    }

    if (lead.token_expires_at) {
      const now = new Date();
      const expiresAt = new Date(lead.token_expires_at);
      if (now > expiresAt) {
        log({
          fn: "verify-email",
          ts: new Date().toISOString(),
          request_id: requestId,
          lead_id: lead.id,
          step: "token_expiry",
          status: "error",
          message: "Token expired",
          code: 400,
          duration_ms: Date.now() - startTime,
        });
        return errorRedirect(frontendUrl, "expired");
      }
    }

    const leadPatch: Record<string, unknown> = {
      verified: true,
      verified_at: new Date().toISOString(),
      stage: "verified",
      verification_token_hash: null,
      token_expires_at: null,
    };

    if (lead.deleted_at) leadPatch.deleted_at = null;

    const { error: updateError } = await supabase.from("leads").update(leadPatch).eq("id", lead.id);
    if (updateError) {
      log({
        fn: "verify-email",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: lead.id,
        step: "lead_update",
        status: "error",
        message: `Lead update failed: ${updateError.message}`,
        code: 500,
        duration_ms: Date.now() - startTime,
      });
      return errorRedirect(frontendUrl, "invalid");
    }

    // Latest plan selection
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .select("id")
      .eq("lead_id", lead.id)
      .order("updated_at", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planError || !plan) {
      log({
        fn: "verify-email",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: lead.id,
        step: "no_plan",
        status: "info",
        message: "No plan found; redirecting without token",
        duration_ms: Date.now() - startTime,
      });
      return new Response(null, {
        status: 302,
        headers: { Location: `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`, "Cache-Control": "no-store" },
      });
    }

    const planAccessToken = generateToken();
    const planAccessTokenHash = await hashToken(planAccessToken);

    const { data: updatedPlan, error: planUpdateError } = await supabase
      .from("plans")
      .update({ plan_access_token_hash: planAccessTokenHash })
      .eq("id", plan.id)
      .select("id, plan_access_token_hash")
      .maybeSingle();

    if (planUpdateError || !updatedPlan) {
      log({
        fn: "verify-email",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: lead.id,
        plan_id: plan.id,
        step: "plan_token_update",
        status: "error",
        message: `Failed to store plan access token: ${planUpdateError?.message || "No row returned"}`,
        code: 500,
        duration_ms: Date.now() - startTime,
      });
      return new Response(null, {
        status: 302,
        headers: { Location: `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`, "Cache-Control": "no-store" },
      });
    }

    if (updatedPlan.plan_access_token_hash !== planAccessTokenHash) {
      log({
        fn: "verify-email",
        ts: new Date().toISOString(),
        request_id: requestId,
        lead_id: lead.id,
        plan_id: plan.id,
        step: "plan_token_mismatch",
        status: "error",
        message: "Token hash mismatch after update",
        code: 500,
        duration_ms: Date.now() - startTime,
      });
      return new Response(null, {
        status: 302,
        headers: { Location: `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}`, "Cache-Control": "no-store" },
      });
    }

    const redirectUrl = `${frontendUrl}/plan?lead=${encodeURIComponent(lead.id)}&plan=${encodeURIComponent(plan.id)}&token=${planAccessToken}`;

    log({
      fn: "verify-email",
      ts: new Date().toISOString(),
      request_id: requestId,
      lead_id: lead.id,
      plan_id: plan.id,
      step: "complete",
      status: "info",
      message: "Verified and minted plan token; redirecting",
      duration_ms: Date.now() - startTime,
    });

    return new Response(null, { status: 302, headers: { Location: redirectUrl, "Cache-Control": "no-store" } });
  } catch (error) {
    log({
      fn: "verify-email",
      ts: new Date().toISOString(),
      request_id: requestId,
      step: "unhandled",
      status: "error",
      message: String(error),
      code: 500,
      duration_ms: Date.now() - startTime,
    });
    return errorRedirect(frontendUrl, "invalid");
  }
});
