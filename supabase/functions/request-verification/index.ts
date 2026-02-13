import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const BUILD_TAG = "FL-REQUEST-VERIFICATION-2026-02-13-02";

const ALLOWED_ORIGINS = [
  "https://www.framerlaunch.com",
  "https://framerlaunch.com",
  "https://framerlaunch.lovable.app",
  Deno.env.get("FRONTEND_URL"),
].filter(Boolean) as string[];

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || "*";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    Vary: "Origin",
    // ✅ include cache-control + pragma to avoid preflight mismatch regressions
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "x-request-id, x-build-tag",
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Body = {
  lead_id?: string;
  email?: string;
  source?: string;
  referrer?: string;
};

function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  return crypto.subtle.digest("SHA-256", enc).then((buf) => {
    const bytes = new Uint8Array(buf);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  });
}

async function sendVerificationEmail(params: {
  to: string;
  verifyLink: string;
  requestId: string;
}): Promise<{ ok: true } | { ok: false; status?: number; error: string; raw?: string }> {
  const apiKey = Deno.env.get("RESEND_API_KEY") || "";
  const from = Deno.env.get("RESEND_FROM_EMAIL") || "";

  if (!apiKey) return { ok: false, error: "Missing RESEND_API_KEY" };
  if (!from) return { ok: false, error: "Missing RESEND_FROM_EMAIL" };

  const subject = "Your FramerLaunch access link";
  const html = `
  <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; line-height: 1.5;">
    <h2 style="margin: 0 0 12px;">Unlock your full website plan</h2>
    <p style="margin: 0 0 16px;">
      Click the button below to open your plan. This link can be used once and expires in 24 hours.
    </p>
    <p style="margin: 0 0 20px;">
      <a href="${params.verifyLink}" style="display: inline-block; padding: 12px 16px; background: #111827; color: #ffffff; text-decoration: none; border-radius: 10px;">
        Open my plan
      </a>
    </p>
    <p style="margin: 0 0 6px; color: #6b7280; font-size: 12px;">
      If the button doesn’t work, copy and paste this link:
    </p>
    <p style="margin: 0; color: #111827; font-size: 12px; word-break: break-all;">
      ${params.verifyLink}
    </p>
    <p style="margin: 18px 0 0; color: #6b7280; font-size: 12px;">
      Request ID: ${params.requestId}
    </p>
  </div>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: params.to,
      subject,
      html,
    }),
  });

  const raw = await res.text();

  if (!res.ok) {
    return { ok: false, status: res.status, error: "Resend API error", raw };
  }

  return { ok: true };
}

Deno.serve(async (req) => {
  const requestId = crypto.randomUUID();
  const corsHeaders = getCorsHeaders(req);
  const headers = {
    ...corsHeaders,
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed", build: BUILD_TAG }), {
      status: 405,
      headers,
    });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Body;

    const leadId = (body.lead_id || "").trim();
    const email = (body.email || "").trim().toLowerCase();

    if (!leadId || !UUID_REGEX.test(leadId)) {
      return new Response(JSON.stringify({ ok: false, code: "INVALID_LEAD_ID", error: "Invalid lead_id" }), {
        status: 400,
        headers,
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email) || email.length > 255) {
      return new Response(JSON.stringify({ ok: false, code: "INVALID_EMAIL", error: "Invalid email" }), {
        status: 400,
        headers,
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey);

    // 1) Load target lead by ID
    const { data: lead, error: leadErr } = await admin.from("leads").select("*").eq("id", leadId).maybeSingle();

    if (leadErr) {
      return new Response(JSON.stringify({ ok: false, code: "LEAD_FETCH_FAILED", error: "Failed to fetch lead" }), {
        status: 500,
        headers,
      });
    }
    if (!lead || lead.deleted_at) {
      return new Response(JSON.stringify({ ok: false, code: "LEAD_NOT_FOUND", error: "Lead not found" }), {
        status: 404,
        headers,
      });
    }

    // 2) If some OTHER lead already has this email, return EMAIL_EXISTS
    const { data: existing, error: existingErr } = await admin
      .from("leads")
      .select("id, verified, deleted_at")
      .eq("email", email)
      .neq("id", leadId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (existingErr) {
      return new Response(JSON.stringify({ ok: false, code: "EMAIL_LOOKUP_FAILED", error: "Failed to lookup email" }), {
        status: 500,
        headers,
      });
    }

    if (existing && existing.length > 0) {
      const x = existing[0];
      return new Response(
        JSON.stringify({
          ok: false,
          request_id: requestId,
          code: "EMAIL_EXISTS",
          error: "Email already exists",
          details: {
            existing_lead_id: x.id,
            existing_verified: x.verified === true,
            existing_deleted: !!x.deleted_at,
          },
        }),
        { status: 409, headers },
      );
    }

    // 3) Email immutability: if lead already has email and it's different => lock
    if (lead.email && lead.email !== email) {
      return new Response(
        JSON.stringify({
          ok: false,
          request_id: requestId,
          code: "LEAD_EMAIL_LOCKED",
          error: "This lead already has a different email assigned",
          details: {
            existing_lead_id: lead.id,
            existing_verified: lead.verified === true,
            existing_deleted: !!lead.deleted_at,
          },
        }),
        { status: 409, headers },
      );
    }

    // 4) Create new token + hash
    const rawToken = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24h

    // 5) Update lead BY ID ONLY
    const { error: updateErr } = await admin
      .from("leads")
      .update({
        email,
        verification_token_hash: tokenHash,
        token_expires_at: expiresAt.toISOString(),
        stage: "verification_sent",
        source: body.source ?? lead.source ?? null,
        referrer: body.referrer ?? lead.referrer ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", leadId)
      .is("deleted_at", null);

    if (updateErr) {
      return new Response(JSON.stringify({ ok: false, code: "LEAD_UPDATE_FAILED", error: "Failed to update lead" }), {
        status: 500,
        headers,
      });
    }

    // ✅ 6) Send the verification email
    const appUrl = (Deno.env.get("APP_URL") || Deno.env.get("FRONTEND_URL") || "https://framerlaunch.com").replace(
      /\/$/,
      "",
    );

    // Flow: link goes directly to /plan
    const verifyLink = `${appUrl}/plan?lead=${encodeURIComponent(leadId)}&token=${encodeURIComponent(rawToken)}`;

    const sendResult = await sendVerificationEmail({ to: email, verifyLink, requestId });

    if (!sendResult.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          request_id: requestId,
          code: "EMAIL_SEND_FAILED",
          error: "Verification email could not be sent",
          details: {
            provider_status: sendResult.status ?? 0,
            provider_error: sendResult.raw ? sendResult.raw.slice(0, 500) : sendResult.error,
          },
        }),
        { status: 502, headers },
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        request_id: requestId,
        lead_id: leadId,
      }),
      { status: 200, headers },
    );
  } catch (_e) {
    return new Response(JSON.stringify({ ok: false, code: "UNHANDLED", error: "Internal server error" }), {
      status: 500,
      headers,
    });
  }
});
