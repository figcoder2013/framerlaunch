import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

type SubmitContactBody = {
  lead_id?: string;
  name?: string;
  email?: string;
  message?: string;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const headers = { ...corsHeaders, "Content-Type": "application/json" };

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), { status: 405, headers });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as SubmitContactBody;

    const leadId = (body.lead_id || "").trim();
    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const message = (body.message || "").trim();

    if (!leadId || !UUID_REGEX.test(leadId)) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid lead_id" }), { status: 400, headers });
    }

    if (!name || name.length > 100) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid name" }), { status: 400, headers });
    }

    if (!email || email.length > 255) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid email" }), { status: 400, headers });
    }

    if (!message || message.length > 5000) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid message" }), { status: 400, headers });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    // Ensure lead exists (and is not deleted)
    const { data: lead, error: leadErr } = await admin
      .from("leads")
      .select("id, deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (leadErr) {
      return new Response(JSON.stringify({ ok: false, error: "Failed to validate lead" }), { status: 500, headers });
    }

    if (!lead || lead.deleted_at) {
      return new Response(JSON.stringify({ ok: false, error: "Lead not found" }), { status: 404, headers });
    }

    // Insert contact (NO UPSERT)
    const { data: inserted, error: insertErr } = await admin
      .from("contacts")
      .insert({
        lead_id: leadId,
        name,
        email,
        message,
      })
      .select("id")
      .single();

    if (insertErr) {
      return new Response(JSON.stringify({ ok: false, error: "Failed to save contact" }), { status: 500, headers });
    }

    return new Response(JSON.stringify({ ok: true, contact_id: inserted.id }), { status: 200, headers });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: "Internal server error" }), { status: 500, headers });
  }
});
