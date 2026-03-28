import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const BUILD_TAG = "FIGCODER-SUBMIT-CONTACT-2026-03-04-02";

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

type SubmitContactBody = {
  lead_id?: string; // optional for landing contact
  name?: string;
  email?: string;
  message?: string;
  source?: string;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const headers = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-build-tag": BUILD_TAG,
  };

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed", build: BUILD_TAG }), {
      status: 405,
      headers,
    });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as SubmitContactBody;

    const incomingLeadId = (body.lead_id || "").trim();
    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const message = (body.message || "").trim();
    const source = (body.source || "unknown").trim().slice(0, 50);

    if (!name || name.length > 100) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid name", build: BUILD_TAG }), {
        status: 400,
        headers,
      });
    }

    if (!email || email.length > 255 || !EMAIL_REGEX.test(email)) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid email", build: BUILD_TAG }), {
        status: 400,
        headers,
      });
    }

    if (!message || message.length > 5000) {
      return new Response(JSON.stringify({ ok: false, error: "Invalid message", build: BUILD_TAG }), {
        status: 400,
        headers,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    // ✅ MODE A: Plan contact (lead_id provided)
    // ✅ MODE B: Landing contact (lead_id missing) -> create "contact-only" lead
    let leadIdToUse = incomingLeadId;

    if (leadIdToUse) {
      if (!UUID_REGEX.test(leadIdToUse)) {
        return new Response(JSON.stringify({ ok: false, error: "Invalid lead_id", build: BUILD_TAG }), {
          status: 400,
          headers,
        });
      }

      const { data: lead, error: leadErr } = await admin
        .from("leads")
        .select("id, deleted_at")
        .eq("id", leadIdToUse)
        .maybeSingle();

      if (leadErr) {
        return new Response(JSON.stringify({ ok: false, error: "Failed to validate lead", build: BUILD_TAG }), {
          status: 500,
          headers,
        });
      }

      if (!lead || lead.deleted_at) {
        return new Response(JSON.stringify({ ok: false, error: "Lead not found", build: BUILD_TAG }), {
          status: 404,
          headers,
        });
      }
    } else {
      // Landing contact -> create lightweight lead so contacts.lead_id stays valid
      leadIdToUse = crypto.randomUUID();

      const { error: leadInsertErr } = await admin.from("leads").insert({
        id: leadIdToUse,
        email: null,
        verified: false,
        stage: "contact_only",
        source: "landing_contact",
        referrer: null,
        updated_at: new Date().toISOString(),
      });

      if (leadInsertErr) {
        return new Response(JSON.stringify({ ok: false, error: "Failed to create lead", build: BUILD_TAG }), {
          status: 500,
          headers,
        });
      }
    }

    const { data: inserted, error: insertErr } = await admin
      .from("contacts")
      .insert({
        lead_id: leadIdToUse,
        name,
        email,
        message,
        source,
      })
      .select("id")
      .single();

    if (insertErr) {
      return new Response(JSON.stringify({ ok: false, error: "Failed to save contact", build: BUILD_TAG }), {
        status: 500,
        headers,
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        build: BUILD_TAG,
        contact_id: inserted.id,
        lead_id: leadIdToUse,
      }),
      { status: 200, headers },
    );
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Internal server error", build: BUILD_TAG }), {
      status: 500,
      headers,
    });
  }
});
