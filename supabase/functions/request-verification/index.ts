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
    Vary: "Origin",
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
  target_lead_id?: string;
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
  headers: Record<string, string>,
): Response {
  const body: ErrorResponseBody = {
    ok: false,
    request_id: requestId,
    code,
    step,
    error,
  };
  if (details) body.details = details;
  return new Response(JSON.stringify(body), { status, headers });
}

function jsonOk(requestId: string, { lead_id }: { lead_id: string }, headers: Record<string, string>): Response {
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
    .single();

  const currentCount = existing?.count || 0;

  if (currentCount >= config.maxAttempts) {
    return { allowed: false, remaining: 0 };
  }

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
  referrer: z
    .string()
    .max(500)
    .optional()
    .nullable()
    .transform((val) => val ?? undefined),
});

// Schema for legacy wizard_data flow (backward compatibility)
const wizardDataRequestSchema = z.object({
  email: z.string().email().max(255),
  wizard_data: wizardDataSchema,
  source: z.string().max(100).optional(),
  utm_source: z.string().max(100).optional(),
  utm_medium: z.string().max(100).optional(),
  utm_campaign: z.string().max(100).optional(),
  referrer: z
    .string()
    .max(500)
    .optional()
    .nullable()
    .transform((val) => val ?? undefined),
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

function isUniqueViolation(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return err.code === "23505" || (err.message?.toLowerCase().includes("duplicate key value") ?? false);
}

/**
 * Move "case" data (submissions/plans) from one lead to another lead.
 * This enables: same email can create multiple website cases even if leads.email is UNIQUE.
 */
async function mergeCaseIntoLead(
  supabase: SupabaseClient,
  { fromLeadId, toLeadId }: { fromLeadId: string; toLeadId: string },
): Promise<{ ok: boolean; movedSubmissions: number; movedPlans: number; error?: string }> {
  if (fromLeadId === toLeadId) {
    return { ok: true, movedSubmissions: 0, movedPlans: 0 };
  }

  // Move submissions first
  const { data: movedSubs, error: subErr } = await supabase
    .from("submissions")
    .update({ lead_id: toLeadId })
    .eq("lead_id", fromLeadId)
    .select("id");

  if (subErr) {
    return { ok: false, movedSubmissions: 0, movedPlans: 0, error: `SUBMISSIONS_MOVE_FAILED: ${subErr.message}` };
  }

  // Move plans (and bump updated_at so "latest plan" logic is more stable)
  const { data: movedPls, error: planErr } = await supabase
    .from("plans")
    .update({ lead_id: toLeadId, updated_at: new Date().toISOString() })
    .eq("lead_id", fromLeadId)
    .select("id");

  if (planErr) {
    return {
      ok: false,
      movedSubmissions: movedSubs?.length || 0,
      movedPlans: 0,
      error: `PLANS_MOVE_FAILED: ${planErr.message}`,
    };
  }

  return {
    ok: true,
    movedSubmissions: movedSubs?.length || 0,
    movedPlans: movedPls?.length || 0,
  };
}

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const request_id = crypto.randomUUID();
  const responseHeaders = createResponseHeaders(corsHeaders, request_id);

  if (req.method !== "POST") {
    log({
      fn: "request-verification",
      ts: new Date().toISOString(),
      request_id,
      step: "request",
      status: "error",
      message: "Method not allowed",
      code: 405,
    });
    return jsonError(
      request_id,
      405,
      { code: "METHOD_NOT_ALLOWED", step: "request", error: "Method not allowed" },
      responseHeaders,
    );
  }

  try {
    const rawBody = await req.json();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const appUrl = Deno.env.get("APP_URL");
    const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");

    if (!resendApiKey || resendApiKey.trim() === "") {
      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        request_id,
        step: "init_resend",
        status: "error",
        message: "Missing RESEND_API_KEY",
        code: 500,
      });
      return jsonError(
        request_id,
        500,
        { code: "MISSING_RESEND_KEY", step: "init_resend", error: "Email service not configured" },
        responseHeaders,
      );
    }

    if (!appUrl || appUrl.trim() === "") {
      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        request_id,
        step: "init_config",
        status: "error",
        message: "Missing APP_URL",
        code: 500,
      });
      return jsonError(
        request_id,
        500,
        { code: "MISSING_APP_URL", step: "init_config", error: "Application URL not configured" },
        responseHeaders,
      );
    }

    const fromEmail = rawFromEmail?.trim() || "";
    const isValidFromEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
    if (!isValidFromEmail) {
      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        request_id,
        step: "init_from_email",
        status: "error",
        message: "Missing or invalid RESEND_FROM_EMAIL",
        code: 500,
      });
      return jsonError(
        request_id,
        500,
        { code: "MISSING_FROM_EMAIL", step: "init_from_email", error: "Sender email not configured" },
        responseHeaders,
      );
    }

    const resend = new Resend(resendApiKey);

    let currentLeadId: string | undefined;
    let targetLeadId: string | undefined;
    let email: string;
    let normalizedEmail: string;

    const leadIdParseResult = leadIdRequestSchema.safeParse(rawBody);
    const wizardDataParseResult = wizardDataRequestSchema.safeParse(rawBody);

    if (leadIdParseResult.success && rawBody.lead_id) {
      // NEW FLOW: lead already exists from wizard CTA
      const body = leadIdParseResult.data;
      currentLeadId = body.lead_id;
      email = body.email.trim().toLowerCase();
      normalizedEmail = email;

      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        request_id,
        lead_id: currentLeadId,
        normalized_email: normalizedEmail,
        step: "flow_detection",
        status: "info",
        message: "Using lead_id flow (new)",
      });

      // Ensure current lead exists and is not deleted
      const { data: currentLead, error: currentLeadErr } = await supabase
        .from("leads")
        .select("id, deleted_at")
        .eq("id", currentLeadId)
        .maybeSingle();

      if (currentLeadErr || !currentLead) {
        log({
          fn: "request-verification",
          ts: new Date().toISOString(),
          request_id,
          lead_id: currentLeadId,
          normalized_email: normalizedEmail,
          step: "lead_lookup",
          status: "error",
          message: `Lead not found: ${currentLeadErr?.message || "no row"}`,
          code: 404,
        });
        return jsonError(
          request_id,
          404,
          { code: "LEAD_NOT_FOUND", step: "lead_lookup", error: "Lead not found" },
          responseHeaders,
        );
      }

      if (currentLead.deleted_at) {
        log({
          fn: "request-verification",
          ts: new Date().toISOString(),
          request_id,
          lead_id: currentLeadId,
          normalized_email: normalizedEmail,
          step: "lead_deleted",
          status: "error",
          message: "Lead is deleted",
          code: 410,
        });
        return jsonError(
          request_id,
          410,
          { code: "LEAD_DELETED", step: "lead_deleted", error: "This plan has been removed" },
          responseHeaders,
        );
      }

      // Try to attach email to THIS lead.
      // If email is UNIQUE in DB, this might fail for existing users — that's OK; we will merge the case into the existing email lead.
      const { error: updateLeadError } = await supabase
        .from("leads")
        .update({
          email: normalizedEmail,
          updated_at: new Date().toISOString(),
        })
        .eq("id", currentLeadId);

      if (updateLeadError && isUniqueViolation(updateLeadError)) {
        // Email already belongs to another lead (the user identity lead).
        log({
          fn: "request-verification",
          ts: new Date().toISOString(),
          request_id,
          lead_id: currentLeadId,
          normalized_email: normalizedEmail,
          step: "email_unique_violation",
          status: "info",
          message: "Email already exists on another lead; will merge case into existing lead",
        });

        // Find the existing (target) lead for this email; prefer non-deleted
        const { data: existingLead, error: existingErr } = await supabase
          .from("leads")
          .select("id, deleted_at")
          .eq("email", normalizedEmail)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existingErr || !existingLead) {
          log({
            fn: "request-verification",
            ts: new Date().toISOString(),
            request_id,
            lead_id: currentLeadId,
            normalized_email: normalizedEmail,
            step: "existing_lead_lookup",
            status: "error",
            message: `Existing lead lookup failed: ${existingErr?.message || "no row"}`,
            code: 500,
          });
          return jsonError(
            request_id,
            500,
            {
              code: "LEAD_LOOKUP_FAILED",
              step: "existing_lead_lookup",
              error: "Failed to find existing lead for email",
            },
            responseHeaders,
          );
        }

        targetLeadId = existingLead.id;

        // If existing lead is deleted, restore it (otherwise verify-email/get-plan may block)
        if (existingLead.deleted_at) {
          await supabase
            .from("leads")
            .update({ deleted_at: null, updated_at: new Date().toISOString() })
            .eq("id", targetLeadId);
        }

        // Move this case (submissions+plans) from current lead into target lead
        const merge = await mergeCaseIntoLead(supabase, { fromLeadId: currentLeadId, toLeadId: targetLeadId });
        if (!merge.ok) {
          log({
            fn: "request-verification",
            ts: new Date().toISOString(),
            request_id,
            lead_id: currentLeadId,
            target_lead_id: targetLeadId,
            normalized_email: normalizedEmail,
            step: "merge_case",
            status: "error",
            message: merge.error || "Merge failed",
            code: 500,
          });
          return jsonError(
            request_id,
            500,
            { code: "MERGE_FAILED", step: "merge_case", error: "Failed to attach this website case to your email" },
            responseHeaders,
          );
        }

        // Optional: soft-delete the anonymous lead so Admin doesn't show confusing duplicates without email
        await supabase
          .from("leads")
          .update({
            deleted_at: new Date().toISOString(),
            stage: "merged",
            updated_at: new Date().toISOString(),
            email: null,
          })
          .eq("id", currentLeadId);

        log({
          fn: "request-verification",
          ts: new Date().toISOString(),
          request_id,
          lead_id: currentLeadId,
          target_lead_id: targetLeadId,
          normalized_email: normalizedEmail,
          step: "merge_case",
          status: "info",
          message: `Merged case into existing lead. moved_submissions=${merge.movedSubmissions} moved_plans=${merge.movedPlans}`,
        });
      } else if (updateLeadError) {
        log({
          fn: "request-verification",
          ts: new Date().toISOString(),
          request_id,
          lead_id: currentLeadId,
          normalized_email: normalizedEmail,
          step: "lead_update",
          status: "error",
          message: `Lead update failed: ${updateLeadError.message}`,
          code: 500,
        });
        return jsonError(
          request_id,
          500,
          { code: "LEAD_UPDATE_FAILED", step: "lead_update", error: "Failed to update lead record" },
          responseHeaders,
        );
      } else {
        // Email attached successfully to current lead; this lead becomes target
        targetLeadId = currentLeadId;
      }
    } else if (wizardDataParseResult.success) {
      // LEGACY FLOW: treat email as user identity lead (find-or-create), but ALWAYS create a new submission+plan (new case)
      const body = wizardDataParseResult.data;
      email = body.email.trim().toLowerCase();
      normalizedEmail = email;

      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        request_id,
        normalized_email: normalizedEmail,
        step: "flow_detection",
        status: "info",
        message: "Using wizard_data flow (legacy)",
      });

      // Find existing lead by email, else create
      const { data: existing, error: exErr } = await supabase
        .from("leads")
        .select("id, deleted_at")
        .eq("email", normalizedEmail)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (exErr) {
        return jsonError(
          request_id,
          500,
          { code: "LEAD_LOOKUP_FAILED", step: "lead_lookup", error: "Failed to look up lead" },
          responseHeaders,
        );
      }

      if (existing?.id) {
        targetLeadId = existing.id;
        if (existing.deleted_at) {
          await supabase
            .from("leads")
            .update({ deleted_at: null, updated_at: new Date().toISOString() })
            .eq("id", targetLeadId);
        }
      } else {
        const { data: created, error: createErr } = await supabase
          .from("leads")
          .insert({
            email: normalizedEmail,
            source: body.source || null,
            utm_source: body.utm_source || null,
            utm_medium: body.utm_medium || null,
            utm_campaign: body.utm_campaign || null,
            referrer: body.referrer || null,
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (createErr || !created) {
          return jsonError(
            request_id,
            500,
            { code: "LEAD_CREATE_FAILED", step: "lead_create", error: "Failed to create lead" },
            responseHeaders,
          );
        }
        targetLeadId = created.id;
      }

      // Insert submission (new case)
      const { data: submissionData, error: submissionError } = await supabase
        .from("submissions")
        .insert({
          lead_id: targetLeadId,
          wizard_data: body.wizard_data,
        })
        .select("id")
        .single();

      if (submissionError || !submissionData) {
        return jsonError(
          request_id,
          500,
          { code: "SUBMISSION_FAILED", step: "submission_insert", error: "Failed to save submission data" },
          responseHeaders,
        );
      }

      // Insert plan (placeholder)
      const { error: planError } = await supabase.from("plans").insert({
        lead_id: targetLeadId,
        submission_id: submissionData.id,
        preview_output: "AI output content - preview",
        full_output: "AI output content - full",
        prompt_version: "v1",
      });

      if (planError) {
        return jsonError(
          request_id,
          500,
          { code: "PLAN_FAILED", step: "plan_insert", error: "Failed to create plan record" },
          responseHeaders,
        );
      }
    } else {
      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        request_id,
        step: "validation",
        status: "error",
        message: "Invalid request data",
        code: 400,
      });
      return jsonError(
        request_id,
        400,
        { code: "VALIDATION_FAILED", step: "validation", error: "Invalid request data" },
        responseHeaders,
      );
    }

    if (!targetLeadId) {
      return jsonError(
        request_id,
        500,
        { code: "STATE_ERROR", step: "state", error: "Missing target lead" },
        responseHeaders,
      );
    }

    // Rate limit per USER lead (target lead)
    log({
      fn: "request-verification",
      ts: new Date().toISOString(),
      request_id,
      lead_id: targetLeadId,
      normalized_email: normalizedEmail,
      step: "rate_limit_check",
      status: "info",
      message: "Checking rate limit",
    });
    const rateLimit = await checkRateLimit(supabase, {
      action: "request_verification",
      leadId: targetLeadId,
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
          error: "Too many verification requests. Please try again later.",
          details: { retry_after: 3600 },
        },
        responseHeaders,
      );
    }

    // Ensure lead not deleted before storing token
    const { data: leadWithToken, error: tokenCheckError } = await supabase
      .from("leads")
      .select("id, email, verification_token_hash, token_expires_at, deleted_at")
      .eq("id", targetLeadId)
      .maybeSingle();

    if (tokenCheckError || !leadWithToken) {
      return jsonError(
        request_id,
        404,
        { code: "LEAD_NOT_FOUND", step: "check_active_token", error: "Plan not found" },
        responseHeaders,
      );
    }

    if (leadWithToken.deleted_at) {
      // Restore automatically here to avoid 403 later
      await supabase
        .from("leads")
        .update({ deleted_at: null, updated_at: new Date().toISOString() })
        .eq("id", targetLeadId);
    }

    // Active token check
    if (leadWithToken.verification_token_hash && leadWithToken.token_expires_at) {
      const tokenExpiresAt = new Date(leadWithToken.token_expires_at);
      const now = new Date();
      if (tokenExpiresAt > now) {
        const secondsUntilExpiry = Math.ceil((tokenExpiresAt.getTime() - now.getTime()) / 1000);
        return jsonError(
          request_id,
          429,
          {
            code: "VERIFICATION_ALREADY_SENT",
            step: "active_token",
            error: "A verification link was already sent. Please check your inbox.",
            details: { retry_after: secondsUntilExpiry },
          },
          responseHeaders,
        );
      }
    }

    // Generate new token
    const rawToken = generateToken();
    const tokenHash = await hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const { data: tokenUpdateResult, error: updateError } = await supabase
      .from("leads")
      .update({
        verification_token_hash: tokenHash,
        token_expires_at: expiresAt,
        stage: "verification_sent",
        updated_at: new Date().toISOString(),
      })
      .eq("id", targetLeadId)
      .select("id")
      .maybeSingle();

    if (updateError || !tokenUpdateResult) {
      return jsonError(
        request_id,
        500,
        { code: "TOKEN_STORE_FAILED", step: "token_store", error: "Failed to store verification token" },
        responseHeaders,
      );
    }

    const verificationLink = `${supabaseUrl}/functions/v1/verify-email?token=${encodeURIComponent(rawToken)}`;

    log({
      fn: "request-verification",
      ts: new Date().toISOString(),
      request_id,
      lead_id: targetLeadId,
      normalized_email: normalizedEmail,
      step: "send_email",
      status: "info",
      message: "Sending verification email via Resend",
      token_hash_prefix: tokenHash.substring(0, 8),
    });

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 40px 20px; background-color: #f5f5f5;">
          <div style="max-width: 480px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
            <h1 style="font-size: 24px; font-weight: 600; color: #1a1a1a; margin: 0 0 16px 0;">Your website plan is ready</h1>
            <p style="font-size: 16px; color: #4a4a4a; line-height: 1.6; margin: 0 0 24px 0;">
              Click the button below to unlock your full personalized website plan.
            </p>
            <a href="${verificationLink}" style="display: inline-block; padding: 14px 28px; background-color: #000000; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 500; font-size: 16px;">
              View My Plan
            </a>
            <p style="font-size: 14px; color: #888888; line-height: 1.5; margin: 24px 0 0 0;">This link expires in 24 hours.</p>
          </div>
        </body>
      </html>
    `;

    const { data: emailData, error: emailError } = await resend.emails.send({
      from: `FramerLaunch <${fromEmail}>`,
      to: [normalizedEmail],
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
      fn: "request-verification",
      ts: new Date().toISOString(),
      request_id,
      lead_id: targetLeadId,
      normalized_email: normalizedEmail,
      step: "success",
      status: "info",
      message: "Verification email sent successfully",
      provider_message_id: providerMessageId,
    });

    return jsonOk(request_id, { lead_id: targetLeadId }, responseHeaders);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    log({
      fn: "request-verification",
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
