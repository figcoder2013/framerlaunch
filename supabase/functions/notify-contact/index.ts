import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://esm.sh/zod@3.22.4";

// HTML escape utility to prevent XSS in email templates
function escapeHtml(text: string): string {
  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
  };
  return text.replace(/[&<>"']/g, (char) => htmlEntities[char] || char);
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

serve(async (req: Request): Promise<Response> => {
   const corsHeaders = getCorsHeaders(req);
  const responseHeaders = {
    ...corsHeaders,
    "Content-Type": "application/json",
  };

  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: responseHeaders,
    });
  }

  try {
    const rawBody = await req.json();
    const parseResult = inputSchema.safeParse(rawBody);

    if (!parseResult.success) {
      log({ fn: "notify-contact", ts: new Date().toISOString(), step: "validation", status: "error", message: "Invalid input", code: 400 });
      return new Response(JSON.stringify({ error: "Invalid contact_id" }), {
        status: 400,
        headers: responseHeaders,
      });
    }

    const { contact_id } = parseResult.data;

    // Initialize clients
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const rawFromEmail = Deno.env.get("RESEND_FROM_EMAIL");
    const fromEmail = rawFromEmail?.trim() || "hello@framerlaunch.com";
    const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail);
    const sanitizedFromEmail = isValidEmail ? fromEmail : "hello@framerlaunch.com";

    if (!resendApiKey) {
      log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "config", status: "error", message: "Missing RESEND_API_KEY", code: 500 });
      return new Response(JSON.stringify({ error: "Server configuration error" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    // Fetch contact row
    const { data: contact, error: fetchError } = await supabase
      .from("contacts")
      .select("id, lead_id, name, email, message, created_at")
      .eq("id", contact_id)
      .single();

    if (fetchError || !contact) {
      log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "fetch", status: "error", message: "Contact not found", code: 404 });
      return new Response(JSON.stringify({ error: "Contact not found" }), {
        status: 404,
        headers: responseHeaders,
      });
    }

    log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "fetch", status: "info", message: `Fetched contact from ${contact.email}` });

    // Build plan link
    const planLink = `https://www.framerlaunch.com/plan?lead=${contact.lead_id}`;

    // Sanitize user-provided content to prevent XSS
    const safeName = escapeHtml(contact.name);
    const safeEmail = escapeHtml(contact.email);
    const safeMessage = escapeHtml(contact.message).replace(/\n/g, "<br>");

    // Send notification email
    const resend = new Resend(resendApiKey);
    const { error: emailError } = await resend.emails.send({
      from: `FramerLaunch <${sanitizedFromEmail}>`,
      to: ["hello@framerlaunch.com"],
      subject: "New FramerLaunch inquiry",
      html: `
        <h2>New Contact Form Submission</h2>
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
      log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "email_send", status: "error", message: `Resend error: ${err.message || "Unknown"}`, code: err.statusCode || 500 });
      return new Response(JSON.stringify({ error: "Email delivery failed" }), {
        status: 500,
        headers: responseHeaders,
      });
    }

    log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "email_send", status: "info", message: "Notification sent to hello@framerlaunch.com" });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: responseHeaders,
    });

  } catch (error) {
    log({ fn: "notify-contact", ts: new Date().toISOString(), step: "unhandled", status: "error", message: "Unexpected error", code: 500 });
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: responseHeaders,
    });
  }
});
