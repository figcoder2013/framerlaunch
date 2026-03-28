import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://esm.sh/zod@3.22.4";

// HTML escape utility to prevent XSS in email templates
function escapeHtml(text: string): string {
  const htmlEntities: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#x27;",
  };
  return text.replace(/[&<>"']/g, (char) => htmlEntities[char] || char);
}

const BUILD_TAG = "FIGCODER-NOTIFY-CONTACT-2026-03-04-01";

// Allowed origins for CORS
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
    "Access-Control-Expose-Headers": "x-build-tag",
    "Access-Control-Max-Age": "86400",
  };
}

// Structured logging
interface LogEntry {
  fn: string;
  ts: string;
  contact_id?: string;
  step: string;
  status: "info" | "error";
  message: string;
  code?: number;
}

function log(entry: LogEntry): void {
  console.log(JSON.stringify(entry));
}

// Input validation
const inputSchema = z.object({
  contact_id: z.string().uuid("Invalid contact_id format"),
});

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);
  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-build-tag": BUILD_TAG,
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    const rawBody = await req.json();
    const parseResult = inputSchema.safeParse(rawBody);

    if (!parseResult.success) {
      log({
        fn: "notify-contact",
        ts: new Date().toISOString(),
        step: "validation",
        status: "error",
        message: "Invalid input",
        code: 400,
      });
      return new Response(JSON.stringify({ error: "Invalid contact_id", build: BUILD_TAG }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    const { contact_id } = parseResult.data;

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");
    const rawNotifyTo = Deno.env.get("CONTACT_NOTIFY_TO_EMAIL");

    const fromEmail = rawFromEmail?.trim() || "hello@figcoder.com";
    const notifyToEmail = rawNotifyTo?.trim() || "hello@figcoder.com";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const sanitizedFromEmail = emailRegex.test(fromEmail) ? fromEmail : "hello@figcoder.com";
    const sanitizedNotifyToEmail = emailRegex.test(notifyToEmail) ? notifyToEmail : "hello@figcoder.com";

    if (!resendApiKey) {
      log({
        fn: "notify-contact",
        ts: new Date().toISOString(),
        contact_id,
        step: "config",
        status: "error",
        message: "Missing RESEND_API_KEY",
        code: 500,
      });
      return new Response(JSON.stringify({ error: "Server configuration error", build: BUILD_TAG }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    const { data: contact, error: fetchError } = await supabase
      .from("contacts")
      .select("id, lead_id, name, email, message, created_at, source")
      .eq("id", contact_id)
      .maybeSingle();

    if (fetchError || !contact) {
      log({
        fn: "notify-contact",
        ts: new Date().toISOString(),
        contact_id,
        step: "fetch",
        status: "error",
        message: "Contact not found",
        code: 404,
      });
      return new Response(JSON.stringify({ error: "Contact not found", build: BUILD_TAG }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    log({
      fn: "notify-contact",
      ts: new Date().toISOString(),
      contact_id,
      step: "fetch",
      status: "info",
      message: `Fetched contact from ${contact.email}`,
    });

    const appBaseUrl = normalizeBaseUrl(
      (Deno.env.get("FRONTEND_URL") || Deno.env.get("APP_URL") || "https://www.figcoder.com").trim(),
    );

    const planLink = `${appBaseUrl}/plan?lead=${encodeURIComponent(contact.lead_id)}`;

    const safeName = escapeHtml(contact.name);
    const safeEmail = escapeHtml(contact.email);
    const safeMessage = escapeHtml(contact.message).replace(/\n/g, "<br>");

    const sourceDisplayNames: Record<string, string> = {
      homepage: "Home Page",
      "ai-custom-tools": "AI Custom Tools",
      "final-plan": "Final Plan",
    };
    const rawSource = contact.source || "unknown";
    const displaySource = sourceDisplayNames[rawSource] || rawSource;

    const resend = new Resend(resendApiKey);
    const { error: emailError } = await resend.emails.send({
      from: `FigCoder <${sanitizedFromEmail}>`,
      to: [sanitizedNotifyToEmail],
      subject: "New FigCoder inquiry",
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Source:</strong> ${escapeHtml(displaySource)}</p>
        <p><strong>Name:</strong> ${safeName}</p>
        <p><strong>Email:</strong> ${safeEmail}</p>
        <p><strong>Lead ID:</strong> ${contact.lead_id}</p>
        <p><strong>Submitted:</strong> ${contact.created_at}</p>
        <p><strong>Message:</strong></p>
        <p>${safeMessage}</p>
        <hr>
        <p><a href="${planLink}">View Plan</a></p>
      `,
    });

    if (emailError) {
      const err = emailError as { message?: string; statusCode?: number };
      log({
        fn: "notify-contact",
        ts: new Date().toISOString(),
        contact_id,
        step: "email_send",
        status: "error",
        message: `Resend error: ${err.message || "Unknown"}`,
        code: err.statusCode || 500,
      });
      return new Response(JSON.stringify({ error: "Email delivery failed", build: BUILD_TAG }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    log({
      fn: "notify-contact",
      ts: new Date().toISOString(),
      contact_id,
      step: "email_send",
      status: "info",
      message: `Notification sent to ${sanitizedNotifyToEmail}`,
    });

    return new Response(JSON.stringify({ ok: true, build: BUILD_TAG }), {
      status: 200,
      headers: responseHeaders,
    });
  } catch {
    log({
      fn: "notify-contact",
      ts: new Date().toISOString(),
      step: "unhandled",
      status: "error",
      message: "Unexpected error",
      code: 500,
    });
    return new Response(JSON.stringify({ error: "Internal server error", build: BUILD_TAG }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
