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

// Zod schema for contact form validation
const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name too long"),
  email: z.string().trim().email("Invalid email").max(255, "Email too long"),
  message: z.string().trim().min(1, "Message is required").max(5000, "Message too long"),
  lead_id: z.string().uuid().optional(),
});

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
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: responseHeaders }
    );
  }

  try {
    const rawBody = await req.json();
    
    // Validate with Zod
    const parseResult = contactSchema.safeParse(rawBody);
    
    if (!parseResult.success) {
      return new Response(
        JSON.stringify({ error: "Invalid input", details: parseResult.error.flatten() }),
        { status: 400, headers: responseHeaders }
      );
    }

    const { name, email, message, lead_id } = parseResult.data;

    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // If lead_id provided, verify it exists
    let validLeadId: string | null = null;
    if (lead_id) {
      const { data: leadExists } = await supabase
        .from("leads")
        .select("id")
        .eq("id", lead_id)
        .single();
      
      if (leadExists) {
        validLeadId = lead_id;
      }
    }

    // If no valid lead_id, create a new lead from the email
    if (!validLeadId) {
      const { data: leadData } = await supabase
        .from("leads")
        .upsert(
          { email: email.toLowerCase(), source: "contact_form" },
          { onConflict: "email" }
        )
        .select("id")
        .single();
      
      validLeadId = leadData?.id || null;
    }

    if (!validLeadId) {
      console.error("Failed to create/find lead for contact");
      return new Response(
        JSON.stringify({ error: "Failed to process contact" }),
        { status: 500, headers: responseHeaders }
      );
    }

    // Store contact in database
    const { data: contactData, error: contactError } = await supabase
      .from("contacts")
      .insert({
        lead_id: validLeadId,
        name,
        email: email.toLowerCase(),
        message,
      })
      .select("id")
      .single();

    if (contactError) {
      console.error("Contact storage failed");
      return new Response(
        JSON.stringify({ error: "Failed to save message" }),
        { status: 500, headers: responseHeaders }
      );
    }

    // Send notification email to admin (optional - only if ADMIN_EMAIL is set)
    const adminEmail = Deno.env.get("ADMIN_EMAIL");
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("RESEND_FROM_EMAIL");

    if (adminEmail && resendApiKey && fromEmail) {
      const resend = new Resend(resendApiKey);
      
      // Sanitize user-provided content to prevent XSS
      const safeName = escapeHtml(name);
      const safeEmail = escapeHtml(email);
      const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");
      
      await resend.emails.send({
        from: `FramerLaunch <${fromEmail}>`,
        to: [adminEmail],
        subject: `New Contact: ${safeName}`,
        html: `
          <h2>New Contact Form Submission</h2>
          <p><strong>Name:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>Message:</strong></p>
          <p>${safeMessage}</p>
        `,
      });
    }

    console.log("Contact submitted successfully");

    return new Response(
      JSON.stringify({ ok: true, contact_id: contactData?.id }),
      { status: 200, headers: responseHeaders }
    );

  } catch (error) {
    console.error("Contact submission failed");
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: responseHeaders }
    );
  }
});
