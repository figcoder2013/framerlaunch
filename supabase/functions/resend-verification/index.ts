import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://esm.sh/zod@3.22.4";

const BUILD_TAG = "FL-RESEND-VERIFICATION-2026-02-15-MULTILEAD-01";

interface ErrorDetails {
  provider_status?: number;
  provider_error?: string;
  retry_after?: number;
  [key: string]: unknown;
}

interface ErrorResponseBody {
  ok: false;
  request_id: string;
  code: string;
  step: string;
  error: string;
  details?: ErrorDetails;
}

interface SuccessResponseBody {
  ok: true;
  request_id: string;
  lead_id: string;
}

const ALLOWED_ORIGINS = [
  "https://www.framerlaunch.com",
  "https://framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || "*";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "x-request-id, x-build-tag",
  };
}

function noStoreHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-store, max-age=0",
    Pragma: "no-cache",
    Expires: "0",
  };
}

interface LogEntry {
  fn: string;
  ts: string;
  request_id?: string;
  lead_id?: string;
  normalized_email?: string;
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
  provider_message_id?: string;
  provider_status?: number;
  provider_error?: string;
  token_hash_prefix?: string;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
}

function createResponseHeaders(corsHeaders: Record<string, string>, requestId: string): Record<string, string> {
  return {
    ...corsHeaders,
    ...noStoreHeaders(),
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };
}

function jsonError(
  requestId: string,
  status: number,
  { code, step, error, details }: { code: string; step: string; error: string; details?: ErrorDetails },
  headers: Record<string, string>,
): Response {
  const body: ErrorResponseBody = { ok: false, request_id: requestId, code, step, error };
  if (details) body.details = details;
  return new Response(JSON.stringify(body), { status, headers });
}

function jsonOk(requestId: string, { lead_id }: { lead_id: string }, headers: Record<string, string>): Response {
  const body: SuccessResponseBody = { ok: true, request_id: requestId, lead_id };
  return new Response(JSON.stringify(body), { status: 200, headers });
}

interface RateLimitConfig {
  action: string;
  leadId: string;
  windowMinutes: number;
  maxAttempts: number;
}

async function checkRateLimit(
  supabase: SupabaseClient,
  config: RateLimitConfig,
): Promise<{ allowed: boolean; remaining: number }> {
  const windowStart = new Date(Date.now() - config.windowMinutes * 60 * 1000).toISOString();

  const { data: existing } = await supabase
    .from("rate_limits")
    .select("id, count")
    .eq("lead_id", config.leadId)
    .eq("action", config.action)
    .gte("window_start", windowStart)
    .order("window_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  const currentCount = existing?.count || 0;
  if (currentCount >= config.maxAttempts) return { allowed: false, remaining: 0 };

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

const requestSchema = z
  .object({
    lead_id: z.string().uuid().optional(),
    email: z.string().email().max(255).optional(),
  })
  .refine((v) => !!v.lead_id || !!v.email, { message: "Either lead_id or email is required" });

function generateToken(): string {
  const tokenBytes = new Uint8Array(32);
  crypto.getRandomValues(tokenBytes);
  return Array.from(tokenBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { ...corsHeaders, ...noStoreHeaders() } });

  const request_id = crypto.randomUUID();
  const responseHeaders = createResponseHeaders(corsHeaders, request_id);

  // Optional GET health
  if (req.method === "GET") {
    return new Response(JSON.stringify({ ok: true, fn: "resend-verification", build: BUILD_TAG }), {
      status: 200,
      headers: responseHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonError(
      request_id,
      405,
      { code: "METHOD_NOT_ALLOWED", step: "request", error: "Method not allowed" },
      responseHeaders,
    );
  }

  try {
    const rawBody = await req.json().catch(() => ({}));
    const parsed = requestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonError(
        request_id,
        400,
        { code: "VALIDATION_FAILED", step: "validation", error: "Invalid request data" },
        responseHeaders,
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const rawAppUrl = (Deno.env.get("APP_URL") || Deno.env.get("FRONTEND_URL") || "https://framerlaunch.com").replace(
      /\/$/,
      "",
    );
    const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");

    if (!resendApiKey || resendApiKey.trim() === "") {
      return jsonError(
        request_id,
        500,
        { code: "MISSING_RESEND_KEY", step: "init_resend", error: "Email service not configured" },
        responseHeaders,
      );
    }

    const fromEmail = rawFromEmail?.trim() || "";
    const isValidFromEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
    if (!isValidFromEmail) {
      return jsonError(
        request_id,
        500,
        { code: "MISSING_FROM_EMAIL", step: "init_from_email", error: "Sender email not configured" },
        responseHeaders,
      );
    }

    const resend = new Resend(resendApiKey);

    let leadId: string | null = parsed.data.lead_id ?? null;
    let normalizedEmail: string | null = parsed.data.email ? parsed.data.email.trim().toLowerCase() : null;

    // Preferred: resend for the specific lead
    if (leadId) {
      const { data: leadRow, error } = await supabase
        .from("leads")
        .select("id, email, deleted_at")
        .eq("id", leadId)
        .maybeSingle();

      if (error || !leadRow) {
        return jsonError(
          request_id,
          404,
          { code: "LEAD_NOT_FOUND", step: "lookup", error: "Lead not found" },
          responseHeaders,
        );
      }
      if (leadRow.deleted_at) {
        return jsonError(
          request_id,
          410,
          { code: "LEAD_DELETED", step: "lookup", error: "Lead deleted" },
          responseHeaders,
        );
      }

      if (!normalizedEmail) normalizedEmail = (leadRow.email || "").trim().toLowerCase();
      if (!normalizedEmail) {
        return jsonError(
          request_id,
          400,
          { code: "EMAIL_REQUIRED", step: "lookup", error: "Lead has no email; provide email" },
          responseHeaders,
        );
      }
    } else {
      // Legacy fallback: choose the newest non-deleted lead for that email
      const email = normalizedEmail!;
      const { data: lead, error: lookupError } = await supabase
        .from("leads")
        .select("id, deleted_at")
        .eq("email", email)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lookupError) {
        return jsonError(
          request_id,
          500,
          { code: "LOOKUP_FAILED", step: "lookup", error: "Failed to look up email" },
          responseHeaders,
        );
      }
      if (!lead) {
        return jsonError(
          request_id,
          404,
          { code: "LEAD_NOT_FOUND", step: "lookup", error: "No active lead found for this email" },
          responseHeaders,
        );
      }

      leadId = lead.id;
    }

    // Rate limit (3 per 60 min per lead)
    const rateLimit = await checkRateLimit(supabase, {
      action: "resend_verification",
      leadId: leadId!,
      windowMinutes: 60,
      maxAttempts: 3,
    });

    if (!rateLimit.allowed) {
      return jsonError(
        request_id,
        429,
        {
          code: "RATE_LIMIT_EXCEEDED",
          step: "rate_limit",
          error: "Too many resend requests. Please try again later.",
          details: { retry_after: 3600 },
        },
        responseHeaders,
      );
    }

    const rawToken = generateToken();
    const tokenHash = await hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { error: updateError } = await supabase
      .from("leads")
      .update({
        verification_token_hash: tokenHash,
        token_expires_at: expiresAt,
        stage: "verification_sent",
        updated_at: new Date().toISOString(),
      })
      .eq("id", leadId!)
      .is("deleted_at", null);

    if (updateError) {
      return jsonError(
        request_id,
        500,
        { code: "TOKEN_STORE_FAILED", step: "token_store", error: "Failed to store verification token" },
        responseHeaders,
      );
    }

    // ✅ IMPORTANT: Use SAME link pattern as request-verification
    const verificationLink = `${rawAppUrl}/plan?lead=${encodeURIComponent(leadId!)}&token=${encodeURIComponent(rawToken)}`;

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 40px 20px; background-color: #f5f5f5;">
          <div style="max-width: 480px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
            <h1 style="font-size: 24px; font-weight: 600; color: #1a1a1a; margin: 0 0 16px 0;">
              Your website plan is ready
            </h1>
            <p style="font-size: 16px; color: #4a4a4a; line-height: 1.6; margin: 0 0 24px 0;">
              Click the button below to unlock your full personalized website plan.
            </p>
            <a href="${verificationLink}"
               style="display: inline-block; padding: 14px 28px; background-color: #000000; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 500; font-size: 16px;">
              View My Plan
            </a>
            <p style="font-size: 14px; color: #888888; line-height: 1.5; margin: 24px 0 0 0;">
              This link expires in 24 hours.
            </p>
            <p style="font-size: 12px; color: #9ca3af; line-height: 1.5; margin: 16px 0 0 0;">
              Request ID: ${request_id}
            </p>
          </div>
        </body>
      </html>
    `;

    const { data: emailData, error: emailError } = await resend.emails.send({
      from: `FramerLaunch <${fromEmail}>`,
      to: [normalizedEmail!],
      subject: "Your FramerLaunch plan is ready",
      html: emailHtml,
    });

    if (emailError) {
      const errorDetails = emailError as { message?: string; statusCode?: number; name?: string };
      return jsonError(
        request_id,
        500,
        {
          code: "EMAIL_SEND_FAILED",
          step: "send_email",
          error: "Failed to send verification email",
          details: {
            provider_status: errorDetails.statusCode,
            provider_error: errorDetails.message || "Unknown error",
          },
        },
        responseHeaders,
      );
    }

    const providerMessageId = (emailData as { id?: string })?.id;

    log({
      fn: "resend-verification",
      ts: new Date().toISOString(),
      request_id,
      lead_id: leadId!,
      normalized_email: normalizedEmail!,
      step: "success",
      status: "info",
      message: "Resent verification email",
      provider_message_id: providerMessageId,
    });

    return jsonOk(request_id, { lead_id: leadId! }, responseHeaders);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    log({
      fn: "resend-verification",
      ts: new Date().toISOString(),
      request_id,
      step: "unhandled",
      status: "error",
      message: `Unhandled error: ${errorMessage}`,
      code: 500,
    });

    return jsonError(
      request_id,
      500,
      { code: "UNHANDLED_ERROR", step: "unhandled", error: "An unexpected error occurred" },
      responseHeaders,
    );
  }
});
