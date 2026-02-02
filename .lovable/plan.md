

## Contact Notification Email Implementation

This plan adds email notifications to the business inbox whenever a contact form is submitted on the /plan page.

---

## Architecture Overview

```text
User submits form on /plan
         |
         v
FinalPlan.tsx calls submit-contact (existing)
         |
         v
submit-contact returns { ok: true, contact_id } <-- minor change
         |
         v
FinalPlan.tsx calls notify-contact (new)
         |
         v
notify-contact fetches contact row, sends email to hello@framerlaunch.com
         |
         v
Show success or partial-failure message
```

---

## File Changes

| File | Change Type | Description |
|------|-------------|-------------|
| `supabase/functions/notify-contact/index.ts` | Create | New edge function for email notification |
| `supabase/config.toml` | Update | Register notify-contact function |
| `supabase/functions/submit-contact/index.ts` | Update | Return contact_id in response |
| `src/pages/FinalPlan.tsx` | Update | Call notify-contact after successful submit |

---

## 1. Create notify-contact Edge Function

**File:** `supabase/functions/notify-contact/index.ts`

```typescript
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { z } from "https://esm.sh/zod@3.22.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, ...",
};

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
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const rawBody = await req.json();
    const parseResult = inputSchema.safeParse(rawBody);

    if (!parseResult.success) {
      log({ fn: "notify-contact", ts: new Date().toISOString(), step: "validation", status: "error", message: "Invalid input", code: 400 });
      return new Response(JSON.stringify({ error: "Invalid contact_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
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
        headers: { ...corsHeaders, "Content-Type": "application/json" },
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
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "fetch", status: "info", message: `Fetched contact from ${contact.email}` });

    // Build plan link
    const planLink = `https://framerlaunch.lovable.app/plan?lead=${contact.lead_id}`;

    // Send notification email
    const resend = new Resend(resendApiKey);
    const { error: emailError } = await resend.emails.send({
      from: `FramerLaunch <${sanitizedFromEmail}>`,
      to: ["hello@framerlaunch.com"],
      subject: "New FramerLaunch inquiry",
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${contact.name}</p>
        <p><strong>Email:</strong> ${contact.email}</p>
        <p><strong>Lead ID:</strong> ${contact.lead_id}</p>
        <p><strong>Submitted:</strong> ${contact.created_at}</p>
        <p><strong>Message:</strong></p>
        <p>${contact.message.replace(/\n/g, "<br>")}</p>
        <hr>
        <p><a href="${planLink}">View Plan</a></p>
      `,
    });

    if (emailError) {
      const err = emailError as { message?: string; statusCode?: number };
      log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "email_send", status: "error", message: `Resend error: ${err.message || "Unknown"}`, code: err.statusCode || 500 });
      return new Response(JSON.stringify({ error: "Email delivery failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    log({ fn: "notify-contact", ts: new Date().toISOString(), contact_id, step: "email_send", status: "info", message: "Notification sent to hello@framerlaunch.com" });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    log({ fn: "notify-contact", ts: new Date().toISOString(), step: "unhandled", status: "error", message: "Unexpected error", code: 500 });
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
```

---

## 2. Update supabase/config.toml

Add the new function registration:

```toml
project_id = "pwhtcwhzoptcyipszbej"

[functions.request-verification]
verify_jwt = false

[functions.verify-email]
verify_jwt = false

[functions.submit-contact]
verify_jwt = false

[functions.notify-contact]
verify_jwt = false
```

---

## 3. Update submit-contact to Return contact_id

**File:** `supabase/functions/submit-contact/index.ts`

Change the insert to return the new contact's ID:

```typescript
// Current (line 90-97)
const { error: contactError } = await supabase
  .from("contacts")
  .insert({ ... });

// Updated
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
```

And update the success response (line 131-133):

```typescript
// Current
return new Response(JSON.stringify({ ok: true }), ...);

// Updated
return new Response(JSON.stringify({ ok: true, contact_id: contactData.id }), ...);
```

---

## 4. Update FinalPlan.tsx Contact Form Handler

**File:** `src/pages/FinalPlan.tsx`

Update `handleFormSubmit` (lines 98-122):

```typescript
const handleFormSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsSubmittingContact(true);

  try {
    // Step 1: Submit contact
    const { data: submitData, error: submitError } = await supabase.functions.invoke("submit-contact", {
      body: {
        ...formData,
        lead_id: leadId || undefined,
      },
    });

    if (submitError) throw submitError;

    const contactId = submitData?.contact_id;

    // Step 2: Send notification email
    if (contactId) {
      const { data: notifyData, error: notifyError } = await supabase.functions.invoke("notify-contact", {
        body: { contact_id: contactId },
      });

      if (notifyError || !notifyData?.ok) {
        // Contact saved but notification failed
        toast({
          title: "Message saved",
          description: "We couldn't send the notification email. Please try again.",
          variant: "destructive",
        });
        setFormSubmitted(true);
        return;
      }
    }

    // Full success
    setFormSubmitted(true);
  } catch (error) {
    toast({
      title: "Failed to send message",
      description: "Please try again later.",
      variant: "destructive",
    });
  } finally {
    setIsSubmittingContact(false);
  }
};
```

---

## Logging Summary

| Step | Log Message |
|------|-------------|
| validation | Invalid input (400) |
| config | Missing RESEND_API_KEY (500) |
| fetch | Contact not found (404) |
| fetch | Fetched contact from {email} |
| email_send | Resend error: {message} (500) |
| email_send | Notification sent to hello@framerlaunch.com |

---

## No Changes Required

- Database schema (contacts table unchanged)
- Token logic (not affected)
- Validation rules (existing Zod schemas preserved)
- Overall submit-contact flow (insert behavior unchanged)

