import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient, SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const BUILD_TAG = "FL-GENERATE-PLAN-V2-2026-02-13-01";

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
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, cache-control, pragma, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    "Access-Control-Expose-Headers": "x-build-tag, x-request-id",
  };
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const planTokenRegex = /^[0-9a-f]{64}$/i;

async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", enc);
  const bytes = new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

interface WizardData {
  name?: string;
  projectType?: string;
  websiteUrl?: string;
  businessDescription?: string;
  websiteStructure?: string;
  features?: string[];
  otherFeatures?: string;
  contentAvailability?: string;
  idealCustomer?: string;
  referenceUrl?: string; // NOT included in AI
  additionalNotes?: string;
}

function formatWizardDataForAI(data: WizardData): string {
  const lines: string[] = [];

  if (data.name) lines.push(`Business Name: ${data.name}`);
  if (data.projectType) lines.push(`Project Type: ${data.projectType === "new" ? "New website" : "Website redesign"}`);
  if (data.websiteUrl) lines.push(`Current Website: ${data.websiteUrl}`);
  if (data.businessDescription) lines.push(`Business Description: ${data.businessDescription}`);
  if (data.websiteStructure)
    lines.push(`Website Structure: ${data.websiteStructure === "landing" ? "Landing page" : "Multi-page website"}`);
  if (data.features && data.features.length > 0) lines.push(`Selected Features: ${data.features.join(", ")}`);
  if (data.otherFeatures) lines.push(`Additional Features: ${data.otherFeatures}`);
  if (data.contentAvailability) lines.push(`Content Availability: ${data.contentAvailability}`);
  if (data.idealCustomer) lines.push(`Ideal Customer: ${data.idealCustomer}`);
  if (data.additionalNotes) lines.push(`Additional Notes: ${data.additionalNotes}`);

  return lines.join("\n");
}

const FALLBACK_SYSTEM_PROMPT = `You are an expert Framer website strategist and conversion copywriter.
You create specific, actionable website plans based on user-provided business info.
Output MUST be Markdown. Be concrete, avoid generic filler.`;

const FALLBACK_PREVIEW_PROMPT_TEMPLATE = `Create a PREVIEW version of a website plan.
Return ONLY the following sections in Markdown:

## Executive Summary
2–4 sentences describing what the website should achieve for this business.

## Recommended Structure
A concise outline (pages/sections) appropriate for Framer.

## Key Conversion Notes
3–6 bullet points with concrete conversion recommendations.

## Reflection Question
Ask ONE short question that helps choose the primary CTA direction.

Business Information:
{wizard_data}`;

const FALLBACK_FULL_PROMPT_TEMPLATE = `Based on the following business information, create a COMPLETE website plan.

Include ALL of these sections with detailed, actionable content:

## Summary
Brief overview of the recommended approach and why it fits this business.

## Website Type & Structure
- Recommended type (landing page vs multi-page)
- Detailed page/section breakdown
- Navigation recommendations

## Page Content Outline
For each recommended section: purpose, key elements, messaging approach.

## Copy Suggestions
- Hero headline and subheadline examples
- Primary CTA text options
- Key value propositions to highlight

## Conversion Optimization
- Trust signals to include
- Objection-handling strategies
- Social proof recommendations

## Recommended Features
Based on their selections, explain how to implement each feature effectively.

## SEO Quick Wins
- Title tag and meta description suggestions
- Key content themes to emphasize

## Next Steps & Implementation
Explain the two implementation paths:
1. **Framer Template Customization** ($299) - Fast implementation using a template
2. **Custom Framer Website** ($899) - Fully custom build from scratch

Business Information:
{wizard_data}`;

function getSystemPrompt(): string {
  const env = Deno.env.get("AI_SYSTEM_PROMPT");
  return env && env.trim().length > 0 ? env : FALLBACK_SYSTEM_PROMPT;
}

function getPreviewTemplate(): string {
  const env = Deno.env.get("AI_PROMPT_OUTPUT_1");
  return env && env.trim().length > 0 ? env : FALLBACK_PREVIEW_PROMPT_TEMPLATE;
}

function getFullTemplate(): string {
  const env = Deno.env.get("AI_PROMPT_OUTPUT_2");
  return env && env.trim().length > 0 ? env : FALLBACK_FULL_PROMPT_TEMPLATE;
}

async function generateWithOpenAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OpenAI API key not configured");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    }),
  });

  const raw = await res.text();
  if (!res.ok) throw new Error(`OpenAI API error: ${res.status} - ${raw}`);

  const data = JSON.parse(raw);
  return data.choices?.[0]?.message?.content || "";
}

type Body = {
  lead_id?: string;
  token?: string; // PLAN token for full mode only
  mode?: "preview" | "full";
  source?: string;
};

serve(async (req: Request): Promise<Response> => {
  const requestId = crypto.randomUUID();
  const cors = getCorsHeaders(req);

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  const headers = {
    ...cors,
    "Content-Type": "application/json",
    "x-request-id": requestId,
    "x-build-tag": BUILD_TAG,
  };

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed", build: BUILD_TAG }), { status: 405, headers });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Body;

    const leadId = (body.lead_id || "").trim();
    if (!leadId || !uuidRegex.test(leadId)) {
      return new Response(JSON.stringify({ error: "Invalid lead ID format", build: BUILD_TAG }), {
        status: 400,
        headers,
      });
    }

    // ✅ Mode is EXPLICIT; fallback: token => full, no token => preview
    const mode: "preview" | "full" = body.mode ? body.mode : body.token ? "full" : "preview";

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin: SupabaseClient = createClient(supabaseUrl, serviceKey);

    const { data: lead, error: leadErr } = await admin
      .from("leads")
      .select("id, verified, deleted_at")
      .eq("id", leadId)
      .maybeSingle();

    if (leadErr || !lead)
      return new Response(JSON.stringify({ error: "Lead not found", build: BUILD_TAG }), { status: 404, headers });
    if (lead.deleted_at)
      return new Response(JSON.stringify({ error: "Lead deleted", build: BUILD_TAG }), { status: 404, headers });

    // Load latest plan
    const { data: plan, error: planErr } = await admin
      .from("plans")
      .select("id, lead_id, submission_id, preview_output, full_output, plan_access_token_hash, created_at")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planErr || !plan)
      return new Response(JSON.stringify({ error: "Plan not found", build: BUILD_TAG }), { status: 404, headers });

    // Fetch wizard data
    const { data: submission, error: subErr } = await admin
      .from("submissions")
      .select("wizard_data")
      .eq("id", plan.submission_id)
      .maybeSingle();

    if (subErr || !submission)
      return new Response(JSON.stringify({ error: "No submission data found", build: BUILD_TAG }), {
        status: 400,
        headers,
      });

    const wizardData = submission.wizard_data as WizardData;
    const formatted = formatWizardDataForAI(wizardData);
    const systemPrompt = getSystemPrompt();

    // ---------------- PREVIEW MODE ----------------
    if (mode === "preview") {
      const tpl = getPreviewTemplate();
      const prompt = tpl.replace("{wizard_data}", formatted);

      const previewOutput = await generateWithOpenAI(systemPrompt, prompt);

      const { error: updErr } = await admin
        .from("plans")
        .update({ preview_output: previewOutput, updated_at: new Date().toISOString() })
        .eq("id", plan.id);

      if (updErr)
        return new Response(JSON.stringify({ error: "Failed to save preview", build: BUILD_TAG }), {
          status: 500,
          headers,
        });

      return new Response(JSON.stringify({ success: true, mode: "preview", build: BUILD_TAG, plan_id: plan.id }), {
        status: 200,
        headers,
      });
    }

    // ---------------- FULL MODE ----------------
    // Full requires verified + valid PLAN token
    if (!lead.verified) {
      return new Response(
        JSON.stringify({ error: "Access denied. Please use the link from your verification email.", build: BUILD_TAG }),
        {
          status: 403,
          headers,
        },
      );
    }

    const token = (body.token || "").trim();
    if (!token || !planTokenRegex.test(token)) {
      return new Response(
        JSON.stringify({ error: "Access denied. Please use the link from your verification email.", build: BUILD_TAG }),
        {
          status: 403,
          headers,
        },
      );
    }

    const tokenHash = await sha256Hex(token);
    if (!plan.plan_access_token_hash || plan.plan_access_token_hash !== tokenHash) {
      return new Response(
        JSON.stringify({ error: "Access denied. Please use the link from your verification email.", build: BUILD_TAG }),
        {
          status: 403,
          headers,
        },
      );
    }

    // idempotent
    if (plan.full_output && plan.full_output.length > 100) {
      return new Response(JSON.stringify({ success: true, mode: "full", build: BUILD_TAG, plan_id: plan.id }), {
        status: 200,
        headers,
      });
    }

    const tpl = getFullTemplate();
    const prompt = tpl.replace("{wizard_data}", formatted);

    const fullOutput = await generateWithOpenAI(systemPrompt, prompt);

    const { error: updErr } = await admin
      .from("plans")
      .update({ full_output: fullOutput, updated_at: new Date().toISOString() })
      .eq("id", plan.id);

    if (updErr)
      return new Response(JSON.stringify({ error: "Failed to save full plan", build: BUILD_TAG }), {
        status: 500,
        headers,
      });

    await admin.from("leads").update({ stage: "plan_generated" }).eq("id", leadId);

    return new Response(JSON.stringify({ success: true, mode: "full", build: BUILD_TAG, plan_id: plan.id }), {
      status: 200,
      headers,
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Internal server error", details: String(e), build: BUILD_TAG }), {
      status: 500,
      headers,
    });
  }
});
