import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const BUILD_TAG = "FIGCODER-REQUEST-VERIFICATION-2026-03-04-01";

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
      : "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version";

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Headers": allowHeaders,
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "x-request-id, x-build-tag",
    "Access-Control-Max-Age": "86400",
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

async function sendResendEmail(args: {
  to: string;
  from: string;
  apiKey: string;
  subject: string;
  html: string;
}): Promise<{ ok: true; provider_message_id?: string } | { ok: false; status?: number; raw?: string }> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${args.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: args.from,
      to: args.to,
      subject: args.subject,
      html: args.html,
    }),
  });

  const raw = await res.text();
  if (!res.ok) return { ok: false, status: res.status, raw };

  try {
    const parsed = JSON.parse(raw);
    const id = parsed?.id || parsed?.data?.id;
    return { ok: true, provider_message_id: typeof id === "string" ? id : undefined };
  } catch {
    return { ok: true };
  }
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

  // Safe debug GET
  if (req.method === "GET") {
    return new Response(JSON.stringify({ ok: true, fn: "request-verification", build: BUILD_TAG }), {
      status: 200,
      headers,
    });
  }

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

    // ✅ Multi-lead rule: same email can be used for multiple projects
    // BUT lead email is immutable once set (protect against cross-binding)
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

    const rawToken = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);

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

    const apiKey = Deno.env.get("RESEND_API_KEY") || "";
    const fromEmail = (Deno.env.get("RESEND_FROM_EMAIL") || "").trim();

    if (!apiKey) {
      return new Response(
        JSON.stringify({ ok: false, code: "MISSING_RESEND_API_KEY", error: "Missing RESEND_API_KEY" }),
        { status: 500, headers },
      );
    }
    if (!fromEmail) {
      return new Response(
        JSON.stringify({ ok: false, code: "MISSING_RESEND_FROM_EMAIL", error: "Missing RESEND_FROM_EMAIL" }),
        { status: 500, headers },
      );
    }

    // ✅ Send user to verify-email (which mints plan token + redirects to /plan)
    const verifyLink = `${supabaseUrl}/functions/v1/verify-email?token=${encodeURIComponent(rawToken)}`;

    const subject = "Your FigCoder access link";
    const html = `
      <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; line-height: 1.5;">
        <h2 style="margin:0 0 12px;">Unlock your full website plan</h2>
        <p style="margin:0 0 16px;">Click the button below to open your plan. This link can be used once and expires in 24 hours.</p>
        <p style="margin:0 0 20px;">
          <a href="${verifyLink}" style="display:inline-block;padding:12px 16px;background:#111827;color:#ffffff;text-decoration:none;border-radius:10px;">
            Open my plan
          </a>
        </p>
        <p style="margin:0 0 6px;color:#6b7280;font-size:12px;">If the button doesn’t work, copy and paste this link:</p>
        <p style="margin:0;color:#111827;font-size:12px;word-break:break-all;">${verifyLink}</p>
        <p style="margin:18px 0 0;color:#6b7280;font-size:12px;">Request ID: ${requestId}</p>
      </div>
    `;

    const from = `FigCoder <${fromEmail}>`;

    const sent = await sendResendEmail({ to: email, from, apiKey, subject, html });

    if (!sent.ok) {
      return new Response(
        JSON.stringify({
          ok: false,
          request_id: requestId,
          code: "EMAIL_SEND_FAILED",
          error: "Verification email could not be sent",
          details: {
            provider_status: sent.status ?? 0,
            provider_error: sent.raw ? sent.raw.slice(0, 500) : "Unknown provider error",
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
        provider_message_id: sent.provider_message_id || null,
      }),
      { status: 200, headers },
    );
  } catch {
    return new Response(JSON.stringify({ ok: false, code: "UNHANDLED", error: "Internal server error" }), {
      status: 500,
      headers,
    });
  }
});
