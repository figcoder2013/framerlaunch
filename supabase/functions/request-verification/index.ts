import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://esm.sh/zod@3.22.4";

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
  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
  };

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED", step: "request" }),
      { status: 405, headers: responseHeaders }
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
      log({ fn: "request-verification", ts: new Date().toISOString(), step: "init_resend", status: "error", message: "Missing RESEND_API_KEY", code: 500 });
      return new Response(
        JSON.stringify({
          error: "Email service not configured",
          code: "MISSING_RESEND_KEY",
          step: "init_resend"
        }),
        { status: 500, headers: responseHeaders }
      );
    }

    // Validate APP_URL
    if (!appUrl || appUrl.trim() === "") {
      log({ fn: "request-verification", ts: new Date().toISOString(), step: "init_config", status: "error", message: "Missing APP_URL", code: 500 });
      return new Response(
        JSON.stringify({
          error: "Application URL not configured",
          code: "MISSING_APP_URL",
          step: "init_config"
        }),
        { status: 500, headers: responseHeaders }
      );
    }

    // Validate RESEND_FROM_EMAIL - required, no fallback
    const fromEmail = rawFromEmail?.trim() || "";
    const isValidFromEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
    if (!isValidFromEmail) {
      log({ fn: "request-verification", ts: new Date().toISOString(), step: "init_from_email", status: "error", message: "Missing or invalid RESEND_FROM_EMAIL", code: 500 });
      return new Response(
        JSON.stringify({
          error: "Sender email not configured",
          code: "MISSING_FROM_EMAIL",
          step: "init_from_email"
        }),
        { status: 500, headers: responseHeaders }
      );
    }

    const resend = new Resend(resendApiKey);

    let leadId: string;
    let email: string;

    // Check which flow: lead_id-based (new) or wizard_data-based (legacy)
    const leadIdParseResult = leadIdRequestSchema.safeParse(rawBody);
    const wizardDataParseResult = wizardDataRequestSchema.safeParse(rawBody);

    if (leadIdParseResult.success && rawBody.lead_id) {
      // NEW FLOW: Lead already exists from wizard CTA
      // Just update email and send verification
      const body = leadIdParseResult.data;
      email = body.email.trim().toLowerCase();
      leadId = body.lead_id;

      log({ fn: "request-verification", ts: new Date().toISOString(), lead_id: leadId, step: "flow_detection", status: "info", message: "Using lead_id flow (new)" });

      // Check if email already exists in another lead
      const { data: existingLead } = await supabase
        .from("leads")
        .select("id")
        .eq("email", email)
        .neq("id", leadId)
        .maybeSingle();

      if (existingLead) {
        log({
          fn: "request-verification",
          ts: new Date().toISOString(),
          lead_id: leadId,
          step: "email_conflict",
          status: "error",
          message: `Email already exists in lead ${existingLead.id}`,
          code: 409
        });
        return new Response(
          JSON.stringify({
            error: "Email already exists",
            code: "EMAIL_EXISTS"
          }),
          { status: 409, headers: responseHeaders }
        );
      }

      // Update existing lead with email
      const { error: updateLeadError } = await supabase
        .from("leads")
        .update({
          email,
          updated_at: new Date().toISOString(),
        })
        .eq("id", leadId);

      if (updateLeadError) {
        log({ fn: "request-verification", ts: new Date().toISOString(), lead_id: leadId, step: "lead_update", status: "error", message: `Lead update failed: ${updateLeadError.message}`, code: 500 });
        return new Response(
          JSON.stringify({ error: "Failed to process request", code: "LEAD_UPDATE_FAILED", step: "lead_update" }),
          { status: 500, headers: responseHeaders }
        );
      }

    } else if (wizardDataParseResult.success) {
      // LEGACY FLOW: Create lead, submission, plan from wizard_data
      const body = wizardDataParseResult.data;
      email = body.email.trim().toLowerCase();

      log({ fn: "request-verification", ts: new Date().toISOString(), step: "flow_detection", status: "info", message: "Using wizard_data flow (legacy)" });

      // 1. Upsert lead by email
      const { data: leadData, error: leadError } = await supabase
        .from("leads")
        .upsert(
          {
            email,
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
        log({ fn: "request-verification", ts: new Date().toISOString(), step: "lead_upsert", status: "error", message: "Database operation failed", code: 500 });
        return new Response(
          JSON.stringify({ error: "Failed to process request", code: "LEAD_UPSERT_FAILED", step: "lead_upsert" }),
          { status: 500, headers: responseHeaders }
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
        log({ fn: "request-verification", ts: new Date().toISOString(), lead_id: leadId, step: "submission_insert", status: "error", message: "Submission creation failed", code: 500 });
        return new Response(
          JSON.stringify({ error: "Failed to process request", code: "SUBMISSION_FAILED", step: "submission_insert" }),
          { status: 500, headers: responseHeaders }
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
        log({ fn: "request-verification", ts: new Date().toISOString(), lead_id: leadId, step: "plan_insert", status: "error", message: "Plan creation failed", code: 500 });
        return new Response(
          JSON.stringify({ error: "Failed to process request", code: "PLAN_FAILED", step: "plan_insert" }),
          { status: 500, headers: responseHeaders }
        );
      }

    } else {
      // Neither schema matched
      log({ fn: "request-verification", ts: new Date().toISOString(), step: "validation", status: "error", message: "Invalid request data", code: 400 });
      return new Response(
        JSON.stringify({ error: "Invalid request data", code: "VALIDATION_FAILED", step: "validation" }),
        { status: 400, headers: responseHeaders }
      );
    }

    // Common flow: Generate token, update lead, send email
    // Check rate limit before sending email (3 emails per 60 minutes per lead)
    const rateLimit = await checkRateLimit(supabase, {
      action: "request_verification",
      leadId: leadId,
      windowMinutes: 60,
      maxAttempts: 3,
    });

    if (!rateLimit.allowed) {
      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        lead_id: leadId,
        step: "rate_limit",
        status: "error",
        message: "Rate limit exceeded for verification emails",
        code: 429
      });
      return new Response(
        JSON.stringify({
          error: "Rate limit exceeded. Please try again later.",
          code: "RATE_LIMIT_EXCEEDED",
          step: "rate_limit",
          retry_after: 3600
        }),
        { status: 429, headers: responseHeaders }
      );
    }

    const rawToken = generateToken();
    const tokenHash = await hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24 hours

    const { error: updateError } = await supabase
      .from("leads")
      .update({
        verification_token_hash: tokenHash,
        token_expires_at: expiresAt,
        stage: "verification_sent",
      })
      .eq("id", leadId);

    if (updateError) {
      log({ fn: "request-verification", ts: new Date().toISOString(), lead_id: leadId, step: "token_store", status: "error", message: "Token storage failed", code: 500 });
      return new Response(
        JSON.stringify({ error: "Failed to process request", code: "TOKEN_STORE_FAILED", step: "token_store" }),
        { status: 500, headers: responseHeaders }
      );
    }

    // Send verification email via Resend
    const verificationLink = `${supabaseUrl}/functions/v1/verify-email?token=${encodeURIComponent(rawToken)}`;

    log({
      fn: "request-verification",
      ts: new Date().toISOString(),
      lead_id: leadId,
      step: "link_generated",
      status: "info",
      message: `Verification link: ${verificationLink}`
    });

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

    const { error: emailError } = await resend.emails.send({
      from: `FramerLaunch <${fromEmail}>`,
      to: [email],
      subject: "Your FramerLaunch plan is ready",
      html: emailHtml,
    });

    if (emailError) {
      const errorDetails = emailError as { message?: string; statusCode?: number; name?: string };
      log({
        fn: "request-verification",
        ts: new Date().toISOString(),
        lead_id: leadId,
        step: "email_send",
        status: "error",
        message: `Resend error: ${errorDetails.message || "Unknown error"}`,
        code: errorDetails.statusCode || 500
      });
      return new Response(
        JSON.stringify({
          error: "Failed to send verification email",
          code: "EMAIL_SEND_FAILED",
          step: "send_email",
          details: {
            provider_status: errorDetails.statusCode,
            provider_error: errorDetails.message || "Unknown error"
          }
        }),
        { status: 500, headers: responseHeaders }
      );
    }

    log({ fn: "request-verification", ts: new Date().toISOString(), lead_id: leadId, step: "email_send", status: "info", message: `Email sent successfully to ${email}` });

    // Return success
    return new Response(
      JSON.stringify({ ok: true, lead_id: leadId }),
      { status: 200, headers: responseHeaders }
    );

  } catch (error) {
    log({ fn: "request-verification", ts: new Date().toISOString(), step: "unhandled", status: "error", message: "Request processing failed", code: 500 });
    return new Response(
      JSON.stringify({ error: "Internal server error", code: "UNHANDLED_ERROR", step: "unhandled" }),
      { status: 500, headers: responseHeaders }
    );
  }
});
