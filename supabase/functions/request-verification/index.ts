import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://esm.sh/zod@3.22.4";

// Response type definitions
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

// Response helpers to guarantee consistent JSON shape
function createResponseHeaders(corsHeaders: Record<string, string>, requestId: string): Record<string, string> {
  return {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-request-id": requestId,
  };
}

function jsonError(
  requestId: string,
  status: number,
  { code, step, error, details }: { code: string; step: string; error: string; details?: ErrorDetails },
  headers: Record<string, string>
): Response {
  const body: ErrorResponseBody = {
    ok: false,
    request_id: requestId,
    code,
    step,
    error,
  };
  if (details) {
    body.details = details;
  }
  return new Response(JSON.stringify(body), { status, headers });
}

function jsonOk(
  requestId: string,
  { lead_id }: { lead_id: string },
  headers: Record<string, string>
): Response {
  const body: SuccessResponseBody = {
    ok: true,
    request_id: requestId,
    lead_id,
  };
  return new Response(JSON.stringify(body), { status: 200, headers });
}

// Rate limiting configuration
interface RateLimitConfig {
  action: string;
  leadId: string;
  windowMinutes: number;
  maxAttempts: number;
}

// Check rate limit for a given action
async function checkRateLimit(
  supabase: SupabaseClient,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number }> {
  const windowStart = new Date(
    Date.now() - config.windowMinutes * 60 * 1000
  ).toISOString();

  // Count recent attempts
  const { data: existing } = await supabase
    .from("rate_limits")
    .select("id, count")
    .eq("lead_id", config.leadId)
    .eq("action", config.action)
    .gte("window_start", windowStart)
    .order("window_start", { ascending: false })
    .limit(1)
    .single();

  const currentCount = existing?.count || 0;

  if (currentCount >= config.maxAttempts) {
    return { allowed: false, remaining: 0 };
  }

  // Upsert counter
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

// Zod schema for wizard_data validation
const wizardDataSchema = z.object({
  name: z.string().min(1).max(200),
  projectType: z.enum(["new", "redesign"]),
  websiteUrl: z.string().max(500).optional().default(""),
  businessDescription: z.string().min(1).max(5000),
  websiteStructure: z.enum(["landing", "multipage"]),
  features: z.array(z.string().max(100)).max(20),
  otherFeatures: z.string().max(1000).optional().default(""),
  contentAvailability: z.string().max(200),
  idealCustomer: z.string().min(1).max(5000),
  referenceUrl: z.string().max(500).optional().default(""),
  additionalNotes: z.string().max(5000).optional().default(""),
});

// Schema for new lead_id-based flow (lead already exists from wizard CTA)
const leadIdRequestSchema = z.object({
  lead_id: z.string().uuid(),
  email: z.string().email().max(255),
  source: z.string().max(100).optional(),
  utm_source: z.string().max(100).optional(),
  utm_medium: z.string().max(100).optional(),
  utm_campaign: z.string().max(100).optional(),
  referrer: z.string().max(500).optional().nullable().transform(val => val ?? undefined),
});

// Schema for legacy wizard_data flow (backward compatibility)
const wizardDataRequestSchema = z.object({
  email: z.string().email().max(255),
  wizard_data: wizardDataSchema,
  source: z.string().max(100).optional(),
  utm_source: z.string().max(100).optional(),
  utm_medium: z.string().max(100).optional(),
  utm_campaign: z.string().max(100).optional(),
  referrer: z.string().max(500).optional().nullable().transform(val => val ?? undefined),
});

// Generate 32-byte cryptographically secure token
function generateToken(): string {
  const tokenBytes = new Uint8Array(32);
  crypto.getRandomValues(tokenBytes);
  return Array.from(tokenBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Hash token with SHA-256
async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // Generate request_id for tracing
  const request_id = crypto.randomUUID();
  const responseHeaders = createResponseHeaders(corsHeaders, request_id);

  if (req.method !== "POST") {
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, step: "request", status: "error", message: "Method not allowed", code: 405 });
    return jsonError(
      request_id,
      405,
      { code: "METHOD_NOT_ALLOWED", step: "request", error: "Method not allowed" },
      responseHeaders
    );
  }

  try {
    const rawBody = await req.json();

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Validate required secrets
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const appUrl = Deno.env.get("APP_URL");
    const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");

    // Validate RESEND_API_KEY
    if (!resendApiKey || resendApiKey.trim() === "") {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, step: "init_resend", status: "error", message: "Missing RESEND_API_KEY", code: 500 });
      return jsonError(
        request_id,
        500,
        { code: "MISSING_RESEND_KEY", step: "init_resend", error: "Email service not configured" },
        responseHeaders
      );
    }

    // Validate APP_URL
    if (!appUrl || appUrl.trim() === "") {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, step: "init_config", status: "error", message: "Missing APP_URL", code: 500 });
      return jsonError(
        request_id,
        500,
        { code: "MISSING_APP_URL", step: "init_config", error: "Application URL not configured" },
        responseHeaders
      );
    }

    // Validate RESEND_FROM_EMAIL - required, no fallback
    const fromEmail = rawFromEmail?.trim() || "";
    const isValidFromEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
    if (!isValidFromEmail) {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, step: "init_from_email", status: "error", message: "Missing or invalid RESEND_FROM_EMAIL", code: 500 });
      return jsonError(
        request_id,
        500,
        { code: "MISSING_FROM_EMAIL", step: "init_from_email", error: "Sender email not configured" },
        responseHeaders
      );
    }

    const resend = new Resend(resendApiKey);

    let leadId: string;
    let email: string;
    let normalizedEmail: string;

    // Check which flow: lead_id-based (new) or wizard_data-based (legacy)
    const leadIdParseResult = leadIdRequestSchema.safeParse(rawBody);
    const wizardDataParseResult = wizardDataRequestSchema.safeParse(rawBody);

    if (leadIdParseResult.success && rawBody.lead_id) {
      // NEW FLOW: Lead already exists from wizard CTA
      // Just update email and send verification
      const body = leadIdParseResult.data;
      email = body.email.trim().toLowerCase();
      normalizedEmail = email;
      leadId = body.lead_id;

      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "flow_detection", status: "info", message: "Using lead_id flow (new)" });

      // NOTE: Intentionally NOT checking for email conflicts.
      // Each lead owns its own email. Same email can exist on multiple leads.
      // Verification is always generated for the provided lead_id.
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "email_conflict_check", status: "info", message: "Skipping email conflict check - lead owns its email" });

      // Update existing lead with email (use normalizedEmail for consistency)
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "update_email", status: "info", message: "Updating lead with email" });
      const { error: updateLeadError } = await supabase
        .from("leads")
        .update({
          email: normalizedEmail,
          updated_at: new Date().toISOString(),
        })
        .eq("id", leadId);

      if (updateLeadError) {
        // Check if this is a unique constraint violation (email already exists)
        const isUniqueViolation = updateLeadError.message?.includes("duplicate key value") || 
                                  updateLeadError.code === "23505";
        
        if (isUniqueViolation) {
          log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "email_unique_violation", status: "info", message: "Email already exists on another lead, looking up existing lead" });
          
          // Lookup existing lead by email (no deleted_at filter for robustness)
          const { data: existingLead, error: lookupError } = await supabase
            .from("leads")
            .select("id, verified, verified_at")
            .eq("email", normalizedEmail)
            .maybeSingle();
          
          if (lookupError || !existingLead) {
            log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "existing_lead_lookup", status: "error", message: `Lookup failed: ${lookupError?.message || "No existing lead found"}`, code: 500 });
            return jsonError(
              request_id,
              500,
              { code: "LEAD_LOOKUP_FAILED", step: "existing_lead_lookup", error: "Failed to find existing lead" },
              responseHeaders
            );
          }
          
          const isVerified = existingLead.verified === true || existingLead.verified_at !== null;
          
          log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "email_exists", status: "info", message: `Email exists on lead ${existingLead.id}, verified: ${isVerified}`, code: 409 });
          
          return jsonError(
            request_id,
            409,
            { 
              code: "EMAIL_EXISTS", 
              step: "email_unique_check", 
              error: "This email is already associated with another plan",
              details: {
                existing_lead_id: existingLead.id,
                existing_verified: isVerified,
              }
            },
            responseHeaders
          );
        }
        
        // Non-unique-constraint error - return generic failure
        log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "lead_update", status: "error", message: `Lead update failed: ${updateLeadError.message}`, code: 500 });
        return jsonError(
          request_id,
          500,
          { code: "LEAD_UPDATE_FAILED", step: "lead_update", error: "Failed to update lead record" },
          responseHeaders
        );
      }

    } else if (wizardDataParseResult.success) {
      // LEGACY FLOW: Create lead, submission, plan from wizard_data
      const body = wizardDataParseResult.data;
      email = body.email.trim().toLowerCase();
      normalizedEmail = email;

      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "flow_detection", status: "info", message: "Using wizard_data flow (legacy)" });

      // 1. Upsert lead by email
      const { data: leadData, error: leadError } = await supabase
        .from("leads")
        .upsert(
          {
            email: normalizedEmail,
            source: body.source || null,
            utm_source: body.utm_source || null,
            utm_medium: body.utm_medium || null,
            utm_campaign: body.utm_campaign || null,
            referrer: body.referrer || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "email" }
        )
        .select("id")
        .single();

      if (leadError) {
        log({ fn: "request-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "lead_upsert", status: "error", message: `Database operation failed: ${leadError.message}`, code: 500 });
        return jsonError(
          request_id,
          500,
          { code: "LEAD_UPSERT_FAILED", step: "lead_upsert", error: "Failed to create or update lead" },
          responseHeaders
        );
      }

      leadId = leadData.id;

      // 2. Insert submission with validated wizard_data
      const { data: submissionData, error: submissionError } = await supabase
        .from("submissions")
        .insert({
          lead_id: leadId,
          wizard_data: body.wizard_data,
        })
        .select("id")
        .single();

      if (submissionError) {
        log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "submission_insert", status: "error", message: `Submission creation failed: ${submissionError.message}`, code: 500 });
        return jsonError(
          request_id,
          500,
          { code: "SUBMISSION_FAILED", step: "submission_insert", error: "Failed to save submission data" },
          responseHeaders
        );
      }

      const submissionId = submissionData.id;

      // 3. Insert plan with placeholder outputs
      const { error: planError } = await supabase
        .from("plans")
        .insert({
          lead_id: leadId,
          submission_id: submissionId,
          preview_output: "AI output content - preview",
          full_output: "AI output content - full",
          prompt_version: "v1",
        });

      if (planError) {
        log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "plan_insert", status: "error", message: `Plan creation failed: ${planError.message}`, code: 500 });
        return jsonError(
          request_id,
          500,
          { code: "PLAN_FAILED", step: "plan_insert", error: "Failed to create plan record" },
          responseHeaders
        );
      }

    } else {
      // Neither schema matched
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, step: "validation", status: "error", message: "Invalid request data - neither lead_id nor wizard_data schema matched", code: 400 });
      return jsonError(
        request_id,
        400,
        { code: "VALIDATION_FAILED", step: "validation", error: "Invalid request data" },
        responseHeaders
      );
    }

    // Common flow: Generate token, update lead, send email
    // Check rate limit before sending email (3 emails per 60 minutes per lead)
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "rate_limit_check", status: "info", message: "Checking rate limit" });
    const rateLimit = await checkRateLimit(supabase, {
      action: "request_verification",
      leadId: leadId,
      windowMinutes: 60,
      maxAttempts: 3,
    });

    if (!rateLimit.allowed) {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "rate_limit", status: "error", message: "Rate limit exceeded for verification emails", code: 429 });
      return jsonError(
        request_id,
        429,
        { code: "RATE_LIMIT_EXCEEDED", step: "rate_limit", error: "Too many verification requests. Please try again later.", details: { retry_after: 3600 } },
        responseHeaders
      );
    }

    // Check for existing active token BEFORE generating a new one
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "info", message: "Checking for existing active token" });

    const { data: leadWithToken, error: tokenCheckError } = await supabase
      .from("leads")
      .select("id, email, verification_token_hash, token_expires_at, deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (tokenCheckError) {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "error", message: `Token check failed: ${tokenCheckError.message}`, code: 500 });
      return jsonError(request_id, 500, { code: "TOKEN_CHECK_FAILED", step: "check_active_token", error: "Failed to check verification status" }, responseHeaders);
    }

    if (!leadWithToken) {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "error", message: "Lead not found", code: 404 });
      return jsonError(request_id, 404, { code: "LEAD_NOT_FOUND", step: "check_active_token", error: "Plan not found" }, responseHeaders);
    }

    if (leadWithToken.deleted_at) {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "check_active_token", status: "error", message: "Lead is deleted", code: 410 });
      return jsonError(request_id, 410, { code: "LEAD_DELETED", step: "check_active_token", error: "This plan has been removed" }, responseHeaders);
    }

    // Check if token exists and is not expired
    if (leadWithToken.verification_token_hash && leadWithToken.token_expires_at) {
      const tokenExpiresAt = new Date(leadWithToken.token_expires_at);
      const now = new Date();
      
      if (tokenExpiresAt > now) {
        // Active token exists - do NOT generate new one
        const secondsUntilExpiry = Math.ceil((tokenExpiresAt.getTime() - now.getTime()) / 1000);
        
        log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "active_token", status: "error", message: `Active token exists, expires in ${secondsUntilExpiry}s`, code: 429 });
        
        return jsonError(
          request_id,
          429,
          { 
            code: "VERIFICATION_ALREADY_SENT", 
            step: "active_token", 
            error: "A verification link was already sent. Please check your inbox.",
            details: { retry_after: secondsUntilExpiry }
          },
          responseHeaders
        );
      }
      // Token is expired - continue to generate new one
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "active_token", status: "info", message: "Previous token expired, generating new one" });
    }

    // Generate new token
    const rawToken = generateToken();
    const tokenHash = await hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours

    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "save_token", status: "info", message: "Storing verification token (atomic)" });
    const { data: tokenUpdateResult, error: updateError } = await supabase
      .from("leads")
      .update({
        verification_token_hash: tokenHash,
        token_expires_at: expiresAt,
        stage: "verification_sent",
      })
      .eq("id", leadId)
      .is("deleted_at", null)
      .select("id")
      .maybeSingle();

    if (updateError || !tokenUpdateResult) {
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "token_store", status: "error", message: `Token storage failed: ${updateError?.message || "No row returned"}`, code: 500 });
      return jsonError(
        request_id,
        500,
        { code: "TOKEN_STORE_FAILED", step: "token_store", error: "Failed to store verification token" },
        responseHeaders
      );
    }

    // Send verification email via Resend
    const verificationLink = `${supabaseUrl}/functions/v1/verify-email?token=${encodeURIComponent(rawToken)}`;

    // Log token generation safely (no raw token or link)
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "link_generated", status: "info", message: "Verification link generated", token_hash_prefix: tokenHash.substring(0, 8) });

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
          </div>
        </body>
      </html>
    `;

    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "send_email", status: "info", message: "Sending verification email via Resend" });
    const { data: emailData, error: emailError } = await resend.emails.send({
      from: `FramerLaunch <${fromEmail}>`,
      to: [normalizedEmail],
      subject: "Your FramerLaunch plan is ready",
      html: emailHtml,
    });

    if (emailError) {
      const errorDetails = emailError as { message?: string; statusCode?: number; name?: string };
      log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "send_email", status: "error", message: `Resend error: ${errorDetails.message || "Unknown error"}`, code: errorDetails.statusCode || 500, provider_status: errorDetails.statusCode, provider_error: errorDetails.message });
      return jsonError(
        request_id,
        500,
        { code: "EMAIL_SEND_FAILED", step: "send_email", error: "Failed to send verification email", details: { provider_status: errorDetails.statusCode, provider_error: errorDetails.message || "Unknown error" } },
        responseHeaders
      );
    }

    // Log success with provider message ID
    const providerMessageId = (emailData as { id?: string })?.id;
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "success", status: "info", message: "Verification email sent successfully", provider_message_id: providerMessageId });

    // Return success
    return jsonOk(request_id, { lead_id: leadId }, responseHeaders);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    log({ fn: "request-verification", ts: new Date().toISOString(), request_id, step: "unhandled", status: "error", message: `Unhandled error: ${errorMessage}`, code: 500 });
    return jsonError(
      request_id,
      500,
      { code: "UNHANDLED_ERROR", step: "unhandled", error: "An unexpected error occurred" },
      responseHeaders
    );
  }
});
