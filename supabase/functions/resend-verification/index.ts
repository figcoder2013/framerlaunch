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
 
 // Response helpers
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
 
 // Input schema
 const requestSchema = z.object({
   email: z.string().email().max(255),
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
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, step: "request", status: "error", message: "Method not allowed", code: 405 });
     return jsonError(
       request_id,
       405,
       { code: "METHOD_NOT_ALLOWED", step: "request", error: "Method not allowed" },
       responseHeaders
     );
   }
 
   try {
     const rawBody = await req.json();
 
     // Validate input
     const parseResult = requestSchema.safeParse(rawBody);
     if (!parseResult.success) {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, step: "validation", status: "error", message: "Invalid request data", code: 400 });
       return jsonError(
         request_id,
         400,
         { code: "VALIDATION_FAILED", step: "validation", error: "Invalid email address" },
         responseHeaders
       );
     }
 
     const normalizedEmail = parseResult.data.email.trim().toLowerCase();
 
     // Initialize Supabase client
     const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
     const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
     const supabase = createClient(supabaseUrl, supabaseServiceKey);
 
     // Validate required secrets
     const resendApiKey = Deno.env.get("RESEND_API_KEY");
     const appUrl = Deno.env.get("APP_URL");
     const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");
 
     if (!resendApiKey || resendApiKey.trim() === "") {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "init_resend", status: "error", message: "Missing RESEND_API_KEY", code: 500 });
       return jsonError(
         request_id,
         500,
         { code: "MISSING_RESEND_KEY", step: "init_resend", error: "Email service not configured" },
         responseHeaders
       );
     }
 
     if (!appUrl || appUrl.trim() === "") {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "init_config", status: "error", message: "Missing APP_URL", code: 500 });
       return jsonError(
         request_id,
         500,
         { code: "MISSING_APP_URL", step: "init_config", error: "Application URL not configured" },
         responseHeaders
       );
     }
 
     const fromEmail = rawFromEmail?.trim() || "";
     const isValidFromEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
     if (!isValidFromEmail) {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "init_from_email", status: "error", message: "Missing or invalid RESEND_FROM_EMAIL", code: 500 });
       return jsonError(
         request_id,
         500,
         { code: "MISSING_FROM_EMAIL", step: "init_from_email", error: "Sender email not configured" },
         responseHeaders
       );
     }
 
     const resend = new Resend(resendApiKey);
 
     // Look up existing lead by email
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "lookup", status: "info", message: "Looking up lead by email" });
     const { data: lead, error: lookupError } = await supabase
       .from("leads")
       .select("id")
       .eq("email", normalizedEmail)
       .maybeSingle();
 
     if (lookupError) {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "lookup", status: "error", message: `Lookup error: ${lookupError.message}`, code: 500 });
       return jsonError(
         request_id,
         500,
         { code: "LOOKUP_FAILED", step: "lookup", error: "Failed to look up email" },
         responseHeaders
       );
     }
 
     if (!lead) {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, normalized_email: normalizedEmail, step: "lookup", status: "error", message: "No lead found for email", code: 404 });
       return jsonError(
         request_id,
         404,
         { code: "LEAD_NOT_FOUND", step: "lookup", error: "No lead found for this email" },
         responseHeaders
       );
     }
 
     const leadId = lead.id;
 
     // Check rate limit (3 per 60 minutes per lead)
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "rate_limit_check", status: "info", message: "Checking rate limit" });
     const rateLimit = await checkRateLimit(supabase, {
       action: "resend_verification",
       leadId: leadId,
       windowMinutes: 60,
       maxAttempts: 3,
     });
 
     if (!rateLimit.allowed) {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "rate_limit", status: "error", message: "Rate limit exceeded", code: 429 });
       return jsonError(
         request_id,
         429,
         { code: "RATE_LIMIT_EXCEEDED", step: "rate_limit", error: "Too many resend requests. Please try again later.", details: { retry_after: 3600 } },
         responseHeaders
       );
     }
 
     // Generate fresh token
     const rawToken = generateToken();
     const tokenHash = await hashToken(rawToken);
     const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
 
     // Update lead with new token
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "save_token", status: "info", message: "Storing new verification token" });
     const { error: updateError } = await supabase
       .from("leads")
       .update({
         verification_token_hash: tokenHash,
         token_expires_at: expiresAt,
         stage: "verification_sent",
         updated_at: new Date().toISOString(),
       })
       .eq("id", leadId);
 
     if (updateError) {
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "token_store", status: "error", message: `Token storage failed: ${updateError.message}`, code: 500 });
       return jsonError(
         request_id,
         500,
         { code: "TOKEN_STORE_FAILED", step: "token_store", error: "Failed to store verification token" },
         responseHeaders
       );
     }
 
     // Build verification link (no logging of full URL)
     const verificationLink = `${supabaseUrl}/functions/v1/verify-email?token=${encodeURIComponent(rawToken)}`;
 
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "link_generated", status: "info", message: "Verification link generated", token_hash_prefix: tokenHash.substring(0, 8) });
 
     // Email HTML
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
 
     // Send email
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "send_email", status: "info", message: "Sending verification email via Resend" });
     const { data: emailData, error: emailError } = await resend.emails.send({
       from: `FramerLaunch <${fromEmail}>`,
       to: [normalizedEmail],
       subject: "Your FramerLaunch plan is ready",
       html: emailHtml,
     });
 
     if (emailError) {
       const errorDetails = emailError as { message?: string; statusCode?: number; name?: string };
       log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "send_email", status: "error", message: `Resend error: ${errorDetails.message || "Unknown error"}`, code: errorDetails.statusCode || 500, provider_status: errorDetails.statusCode, provider_error: errorDetails.message });
       return jsonError(
         request_id,
         500,
         { code: "EMAIL_SEND_FAILED", step: "send_email", error: "Failed to send verification email", details: { provider_status: errorDetails.statusCode, provider_error: errorDetails.message || "Unknown error" } },
         responseHeaders
       );
     }
 
     const providerMessageId = (emailData as { id?: string })?.id;
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, lead_id: leadId, normalized_email: normalizedEmail, step: "success", status: "info", message: "Verification email sent successfully", provider_message_id: providerMessageId });
 
     return jsonOk(request_id, { lead_id: leadId }, responseHeaders);
 
   } catch (error) {
     const errorMessage = error instanceof Error ? error.message : "Unknown error";
     log({ fn: "resend-verification", ts: new Date().toISOString(), request_id, step: "unhandled", status: "error", message: `Unhandled error: ${errorMessage}`, code: 500 });
     return jsonError(
       request_id,
       500,
       { code: "UNHANDLED_ERROR", step: "unhandled", error: "An unexpected error occurred" },
       responseHeaders
     );
   }
 });