import { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUp, Check, Loader2, Mail, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type SubmissionState = "idle" | "loading" | "success" | "error" | "verification_pending";

interface ErrorData {
  ok?: boolean;
  request_id?: string;
  code?: string;
  step?: string;
  error?: string;
  details?: {
    provider_status?: number;
    provider_error?: string;
    existing_lead_id?: string;
    existing_verified?: boolean;
    existing_deleted?: boolean;
    retry_after?: number;
  };
}

type PreviewDebug = {
  fe_build_tag: string;
  fe_build_version: string;
  endpoint: string;
  ts: string;
  lead_id: string | null;
  force: boolean;
  be_build_tag?: string;
  be_request_id?: string;
  http_status?: number;
  ok?: boolean;
  cached?: boolean;
  preview_len?: number;
  error?: string | null;
};

const FALLBACK_SUPABASE_URL = "https://pwhtcwhzoptcyipszbej.supabase.co";

// Frontend build identifiers (cache-busting, kept in code but not shown in UI)
const FE_BUILD_TAG = "FL-PREVIEW-CANONICAL-2026-02-15-02";
const FE_BUILD_VERSION = FE_BUILD_TAG;

const extractErrorData = async (error: unknown): Promise<ErrorData | null> => {
  if (!error) return null;
  try {
    if (typeof error === "object" && error && "context" in error) {
      const ctx = (error as { context: unknown }).context;
      if (ctx instanceof Response) {
        const cloned = ctx.clone();
        try {
          return await cloned.json();
        } catch {
          const text = await ctx.text();
          if (text.startsWith("{")) return JSON.parse(text);
        }
      }
      if (ctx && typeof ctx === "object" && "json" in ctx && typeof (ctx as { json: unknown }).json === "function") {
        try {
          return await (ctx as { json: () => Promise<ErrorData> }).json();
        } catch {}
      }
      if (ctx && typeof ctx === "object" && "text" in ctx && typeof (ctx as { text: unknown }).text === "function") {
        try {
          const text = await (ctx as { text: () => Promise<string> }).text();
          if (text.startsWith("{")) return JSON.parse(text);
        } catch {}
      }
      if (ctx && typeof ctx === "object" && "response" in ctx) {
        const resp = (ctx as { response: unknown }).response;
        if (resp && typeof resp === "object") {
          if ("json" in resp && typeof (resp as { json: unknown }).json === "function") {
            try {
              return await (resp as { json: () => Promise<ErrorData> }).json();
            } catch {}
          }
          if ("text" in resp && typeof (resp as { text: unknown }).text === "function") {
            try {
              const text = await (resp as { text: () => Promise<string> }).text();
              if (text.startsWith("{")) return JSON.parse(text);
            } catch {}
          }
        }
      }
      if (ctx && typeof ctx === "object" && "body" in ctx) {
        const body = (ctx as { body: unknown }).body;
        if (typeof body === "string" && body.startsWith("{")) {
          try {
            return JSON.parse(body);
          } catch {}
        }
      }
    }
    if (typeof error === "object" && error && ("code" in error || "step" in error)) {
      return error as ErrorData;
    }
    if (typeof error === "object" && error && "message" in error) {
      const msg = (error as { message: string }).message;
      if (msg.startsWith("{")) return JSON.parse(msg);
      const jsonMatch = msg.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[0]);
        } catch {}
      }
    }
  } catch {}
  return null;
};

const looksGenericPreview = (text: string): boolean => {
  const t = (text || "").toLowerCase().replace(/\s+/g, " ").trim();
  if (!t) return true;
  const genericPhrases = [
    "your website should clearly communicate",
    "it will serve as a central platform",
    "build credibility",
    "engage your ideal customers",
    "future growth opportunities",
    "meaningful actions",
    "showcase offerings",
    "immediate customer engagement",
    "usability and clarity",
    "guide visitors to take",
    "project context & primary goal",
  ];
  let hits = 0;
  for (const p of genericPhrases) {
    if (t.includes(p)) hits += 1;
  }
  return hits >= 2;
};

// ─── Fallback recovery: read wizard_data from localStorage ───────────────────
// If generate-preview was called from MultiStepForm but the plan was never
// saved (e.g. OpenAI timeout, network error), PlanPreview can recover by
// re-sending wizard_data so the Edge Function can create the plan from scratch.
// In the happy path (plan already in DB), wizard_data is silently ignored.
const getStoredWizardData = (): object | undefined => {
  try {
    const raw = localStorage.getItem("wizard_data");
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
};
// ─────────────────────────────────────────────────────────────────────────────

const PlanPreview = () => {
  const [searchParams] = useSearchParams();

  const leadIdFromUrl = searchParams.get("lead");
  const verifyError = searchParams.get("verify");

  const forceFromUrl = useMemo(() => {
    const v = (searchParams.get("force") || "").toLowerCase();
    return v === "1" || v === "true" || v === "yes";
  }, [searchParams]);

  const debugFromUrl = useMemo(() => {
    const v = (searchParams.get("debug") || "").toLowerCase();
    return v === "1" || v === "true" || v === "yes";
  }, [searchParams]);

  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const [email, setEmail] = useState("");
  const [submissionState, setSubmissionState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [debugError, setDebugError] = useState<ErrorData | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState<number>(0);
  const [containerFocused, setContainerFocused] = useState(false);

  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [previewDebug, setPreviewDebug] = useState<PreviewDebug>({
    fe_build_tag: FE_BUILD_TAG,
    fe_build_version: FE_BUILD_VERSION,
    endpoint: "generate-preview",
    ts: new Date().toISOString(),
    lead_id: leadIdFromUrl,
    force: forceFromUrl,
    error: null,
  });

  const autoRegenAttemptedRef = useRef(false);

  const supabaseBaseUrl = useMemo(() => {
    return (import.meta.env.VITE_SUPABASE_URL as string | undefined) || FALLBACK_SUPABASE_URL;
  }, []);

  useEffect(() => {
    if (verifyError === "invalid") {
      setErrorMessage("Your verification link is invalid or has already been used. Please request a new one.");
      setSubmissionState("error");
    } else if (verifyError === "expired") {
      setErrorMessage("Your verification link has expired. Please request a new one.");
      setSubmissionState("error");
    }
  }, [verifyError]);

  type GeneratePreviewResult =
    | { ok: true; output: string; cached: boolean; outLen: number }
    | { ok: false; output: string; cached: boolean; outLen: number; errorMessage: string };

  const runGeneratePreview = async (leadId: string, force: boolean): Promise<GeneratePreviewResult> => {
    setPreviewLoading(true);
    setPreviewError(null);
    setPreviewContent(null);

    const endpoint = "generate-preview";
    const url = `${supabaseBaseUrl}/functions/v1/${endpoint}?v=${encodeURIComponent(FE_BUILD_VERSION)}&_ts=${Date.now()}&force=${
      force ? "1" : "0"
    }`;

    const dbgBase: PreviewDebug = {
      fe_build_tag: FE_BUILD_TAG,
      fe_build_version: FE_BUILD_VERSION,
      endpoint,
      ts: new Date().toISOString(),
      lead_id: leadId,
      force,
      error: null,
    };

    // ─── Fallback recovery ────────────────────────────────────────────────────
    // Read wizard_data from localStorage. Sent as fallback so the Edge Function
    // can create the plan if it was never saved (e.g. prior network error).
    // Ignored by the function when a cached plan already exists in the DB.
    const storedWizardData = getStoredWizardData();
    // ─────────────────────────────────────────────────────────────────────────

    try {
      const res = await fetch(url, {
        method: "POST",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
        body: JSON.stringify({
          lead_id: leadId,
          force,
          ...(storedWizardData ? { wizard_data: storedWizardData } : {}),
        }),
      });

      const beBuildTag = res.headers.get("x-build-tag") || undefined;
      const beRequestId = res.headers.get("x-request-id") || undefined;
      const text = await res.text();

      if (!res.ok) {
        setPreviewDebug({
          ...dbgBase,
          be_build_tag: beBuildTag,
          be_request_id: beRequestId,
          http_status: res.status,
          ok: false,
          cached: false,
          preview_len: 0,
          error: `HTTP ${res.status}`,
        });
        const msg =
          res.status === 410
            ? "A deprecated preview endpoint was called (stale bundle). Please hard refresh (Ctrl+F5)."
            : "Failed to generate preview.";
        setPreviewError(msg);
        setPreviewLoading(false);
        return { ok: false, output: "", cached: false, outLen: 0, errorMessage: msg };
      }

      let data: any = null;
      try {
        data = JSON.parse(text);
      } catch {
        setPreviewDebug({
          ...dbgBase,
          be_build_tag: beBuildTag,
          be_request_id: beRequestId,
          http_status: res.status,
          ok: false,
          cached: false,
          preview_len: 0,
          error: "Invalid JSON",
        });
        setPreviewError("Invalid server response.");
        setPreviewLoading(false);
        return { ok: false, output: "", cached: false, outLen: 0, errorMessage: "Invalid server response." };
      }

      const output = typeof data?.preview_output === "string" ? data.preview_output : "";
      const outLen = output.length;
      const cached = data?.cached === true;

      if (!output || outLen < 50) {
        setPreviewDebug({
          ...dbgBase,
          be_build_tag: beBuildTag,
          be_request_id: beRequestId,
          http_status: res.status,
          ok: true,
          cached,
          preview_len: outLen,
          error: "Missing preview_output",
        });
        setPreviewError("Preview content missing.");
        setPreviewLoading(false);
        return { ok: false, output: "", cached, outLen, errorMessage: "Preview content missing." };
      }

      setPreviewDebug({
        ...dbgBase,
        be_build_tag: beBuildTag || data?.build,
        be_request_id: beRequestId || data?.request_id,
        http_status: res.status,
        ok: true,
        cached,
        preview_len: outLen,
        error: null,
      });
      setPreviewContent(output);
      setPreviewLoading(false);
      return { ok: true, output, cached, outLen };
    } catch {
      setPreviewDebug({
        ...dbgBase,
        ok: false,
        cached: false,
        error: "Network/Runtime error",
      });
      setPreviewError("Unexpected error during preview generation.");
      setPreviewLoading(false);
      return {
        ok: false,
        output: "",
        cached: false,
        outLen: 0,
        errorMessage: "Unexpected error during preview generation.",
      };
    }
  };

  const generatePreviewWithAutoHeal = async (leadId: string) => {
    autoRegenAttemptedRef.current = false;
    const first = await runGeneratePreview(leadId, forceFromUrl);
    if (!first.ok) return;
    if (forceFromUrl) return;
    const suspiciousCached = first.cached === true && (looksGenericPreview(first.output) || first.outLen < 3200);
    if (suspiciousCached && !autoRegenAttemptedRef.current) {
      autoRegenAttemptedRef.current = true;
      await runGeneratePreview(leadId, true);
    }
  };

  useEffect(() => {
    const leadId = leadIdFromUrl;
    if (!leadId) {
      setPreviewLoading(false);
      setPreviewError("Missing lead ID.");
      setPreviewDebug((d) => ({ ...d, lead_id: null, error: "Missing lead ID" }));
      return;
    }
    generatePreviewWithAutoHeal(leadId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadIdFromUrl, supabaseBaseUrl, forceFromUrl]);

  useEffect(() => {
    if (retryAfterSeconds <= 0) return;
    const timer = setInterval(() => {
      setRetryAfterSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [retryAfterSeconds]);

  const isValidEmail = (value: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value.trim());
  };

  const handleSubmit = async () => {
    if (!isValidEmail(email)) {
      setErrorMessage("Please enter a valid email address.");
      setSubmissionState("error");
      return;
    }
    if (!leadIdFromUrl) {
      setErrorMessage("Session expired. Please complete the wizard again.");
      setSubmissionState("error");
      return;
    }
    const leadId = leadIdFromUrl;
    setSubmissionState("loading");
    setErrorMessage("");
    setDebugError(null);
    try {
      const { data, error } = await supabase.functions.invoke("request-verification", {
        body: {
          lead_id: leadId,
          email: email.trim().toLowerCase(),
          source: "preview_page",
          referrer: document.referrer || "",
        },
      });
      if (error) {
        const errorData = await extractErrorData(error);
        if (errorData) setDebugError(errorData);
        if (errorData?.code === "VERIFICATION_ALREADY_SENT") {
          const retryAfter = errorData.details?.retry_after || 60;
          setRetryAfterSeconds(retryAfter);
          setSubmissionState("verification_pending");
          return;
        }
        if (errorData?.code === "EMAIL_EXISTS") {
          setErrorMessage(
            "That email was already used in earlier testing. Please use a different email for now (temporary), while we finalize the backend fix.",
          );
          setSubmissionState("error");
          return;
        }
        if (errorData?.code && errorData?.step) {
          setErrorMessage(
            `Email failed at: ${errorData.step} (${errorData.code}) — ${errorData.error || "Unknown error"}`,
          );
          setSubmissionState("error");
          return;
        }
        setErrorMessage(`Email verification failed: ${String(error)}`);
        setSubmissionState("error");
        return;
      }
      if (data?.ok) setSubmissionState("success");
      else {
        setErrorMessage(data?.error || "Something went wrong. Please try again.");
        setSubmissionState("error");
      }
    } catch {
      setErrorMessage("An unexpected error occurred. Please try again.");
      setSubmissionState("error");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const logoFilter = isDark ? "brightness(0) invert(1)" : "brightness(0) opacity(0.82)";

  const gradientStyle = isDark
    ? { background: "linear-gradient(to bottom, rgba(17,27,38,0) 0%, #111b26 52%, #111b26 100%)" }
    : { background: "linear-gradient(to bottom, rgba(242,247,255,0) 0%, #f2f7ff 52%, #f2f7ff 100%)" };

  const isInputActive = email.trim().length > 0 && submissionState !== "loading";

  const containerBoxShadow = containerFocused
    ? "inset 0 0 0 1.5px rgba(0,122,255,0.42)"
    : "inset 0 0 0 1px var(--wiz-divider)";

  const renderPreviewContent = (content: string) => {
    const lines = content.split("\n");
    const elements: React.ReactNode[] = [];
    let listItems: string[] = [];
    let inList = false;

    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <ul
            key={`list-${elements.length}`}
            className="space-y-1 mb-3"
            style={{ listStyleType: "disc", listStylePosition: "inside", marginLeft: "8px" }}
          >
            {listItems.map((item, i) => (
              <li key={i} style={{ fontSize: "15px", lineHeight: "26px", color: "var(--wiz-muted)" }}>
                {item}
              </li>
            ))}
          </ul>,
        );
        listItems = [];
      }
      inList = false;
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("## ")) {
        flushList();
        elements.push(
          <h3
            key={index}
            style={{
              fontSize: "16px",
              fontWeight: 600,
              color: "var(--wiz-text)",
              marginBottom: "10px",
              marginTop: index === 0 ? "0" : "22px",
              lineHeight: "1.4",
            }}
          >
            {trimmed.replace("## ", "")}
          </h3>,
        );
      } else if (trimmed.startsWith("- ")) {
        inList = true;
        listItems.push(trimmed.replace("- ", ""));
      } else if (trimmed.length > 0) {
        flushList();
        elements.push(
          <p
            key={index}
            style={{ fontSize: "15px", lineHeight: "26px", color: "var(--wiz-muted)", marginBottom: "10px" }}
          >
            {trimmed}
          </p>,
        );
      } else if (inList) {
        flushList();
      }
    });
    flushList();
    return elements;
  };

  const contentReady = !!previewContent;

  const renderEmailGate = () => {
    // Success state
    if (submissionState === "success") {
      return (
        <div className="flex flex-col items-center text-center py-3">
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center mb-3"
            style={{ background: "rgba(0,122,255,0.1)" }}
          >
            <Mail className="w-5 h-5" style={{ color: "hsl(var(--primary))" }} />
          </div>
          <p className="text-[16px] font-semibold mb-[5px]" style={{ color: "var(--wiz-text)" }}>
            Check your inbox
          </p>
          <p className="text-[13px] leading-[1.6] max-w-[300px]" style={{ color: "var(--wiz-muted)" }}>
            We've sent a secure link to <strong style={{ color: "var(--wiz-text)", fontWeight: 500 }}>{email}</strong>.{" "}
            Click it to unlock your full website plan.
          </p>
          <div className="w-full mt-4 mb-[10px]" style={{ height: "1px", background: "var(--wiz-divider)" }} />
          <p className="text-[11px]" style={{ color: "var(--wiz-muted)", opacity: 0.65 }}>
            FigCoder — AI-generated plan
          </p>
        </div>
      );
    }

    // Verification pending state
    if (submissionState === "verification_pending") {
      return (
        <div className="flex flex-col items-center text-center py-3">
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center mb-3"
            style={{ background: "rgba(0,122,255,0.1)" }}
          >
            <Mail className="w-5 h-5" style={{ color: "hsl(var(--primary))" }} />
          </div>
          <p className="text-[16px] font-semibold mb-[5px]" style={{ color: "var(--wiz-text)" }}>
            Please wait
          </p>
          <p className="text-[13px] leading-[1.6]" style={{ color: "var(--wiz-muted)" }}>
            A verification email was already sent recently. You can request a new one in{" "}
            <strong style={{ color: "var(--wiz-text)" }}>{retryAfterSeconds}s</strong>.
          </p>
        </div>
      );
    }

    // Idle / Error state
    return (
      <>
        {/* Error bar — above container */}
        {submissionState === "error" && errorMessage && (
          <div
            className="mb-3 px-4 py-[10px] rounded-[10px]"
            style={{
              background: "rgba(255,59,48,0.08)",
              border: "1px solid rgba(255,59,48,0.2)",
            }}
          >
            <p className="text-[13px]" style={{ color: "#ff3b30", lineHeight: 1.5 }}>
              {errorMessage}
            </p>
          </div>
        )}

        {/* Kicker — above shared container */}
        <div className="fl-wiz-kicker text-[12px] font-medium leading-[1.5]" style={{ marginBottom: "10px" }}>
          ✦ Your AI-generated plan is ready — enter your email to unlock the full version
        </div>

        {/* Shared container — loading state */}
        {submissionState === "loading" ? (
          <div
            className="flex items-center gap-[10px] rounded-[18px] px-4 py-[14px]"
            style={{
              background: "var(--wiz-input-bg)",
              boxShadow: "inset 0 0 0 1px var(--wiz-divider)",
            }}
          >
            <Loader2
              className="w-[18px] h-[18px] animate-spin flex-shrink-0"
              style={{ color: "hsl(var(--primary))" }}
            />
            <span className="text-[14px]" style={{ color: "var(--wiz-muted)" }}>
              Sending your link…
            </span>
          </div>
        ) : (
          /* Shared container — idle / error */
          <div
            className="rounded-[18px] overflow-hidden"
            style={{
              background: "var(--wiz-input-bg)",
              boxShadow: containerBoxShadow,
              transition: "box-shadow 200ms ease",
            }}
            onFocus={() => setContainerFocused(true)}
            onBlur={() => setContainerFocused(false)}
          >
            <div className="flex items-center gap-2 px-4 pt-[10px] pb-[10px]">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (submissionState === "error") {
                    setSubmissionState("idle");
                    setErrorMessage("");
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Enter your email"
                disabled={submissionState !== "idle"}
                className="flex-1 bg-transparent border-none outline-none min-w-0 text-[15px]"
                style={{
                  color: "var(--wiz-text)",
                  fontFamily: "inherit",
                  caretColor: "hsl(var(--primary))",
                }}
              />
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!isInputActive}
                className="flex-shrink-0 w-9 h-9 rounded-[10px] flex items-center justify-center"
                style={{
                  background: "hsl(var(--primary))",
                  color: "#fff",
                  border: "none",
                  opacity: isInputActive ? 1 : 0.28,
                  cursor: isInputActive ? "pointer" : "not-allowed",
                  transition: "opacity 200ms ease, transform 120ms ease",
                }}
                onMouseEnter={(e) => {
                  if (isInputActive) e.currentTarget.style.opacity = "0.88";
                }}
                onMouseLeave={(e) => {
                  if (isInputActive) e.currentTarget.style.opacity = "1";
                }}
                onMouseDown={(e) => {
                  if (isInputActive) e.currentTarget.style.transform = "scale(0.95)";
                }}
                onMouseUp={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                }}
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <p className="text-center text-[12px] mt-[10px]" style={{ color: "var(--wiz-muted)" }}>
          We'll send a secure link — no password needed.
        </p>
        <div className="my-[11px]" style={{ height: "1px", background: "var(--wiz-divider)" }} />
        <p className="text-center text-[11px]" style={{ color: "var(--wiz-muted)", opacity: 0.65 }}>
          FigCoder — AI-generated plan
        </p>

        {debugError?.request_id && (
          <p className="mt-3 text-[10px] text-center font-mono" style={{ color: "var(--wiz-muted)" }}>
            request_id: {debugError.request_id}
          </p>
        )}
      </>
    );
  };

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: "100dvh", background: "var(--wiz-surface)" }}>
      {/* Minimal Navbar */}
      <nav
        className="flex-shrink-0 flex items-center justify-center h-16"
        style={{
          background: "var(--wiz-surface)",
          borderBottom: "1px solid var(--wiz-divider)",
        }}
      >
        <img
          src="/logo.svg"
          alt="FigCoder"
          className="h-7 w-auto"
          style={{ filter: logoFilter, transition: "filter 200ms ease" }}
        />
      </nav>

      {/* Output zone */}
      <div className="flex-1 overflow-hidden relative" style={{ background: "var(--wiz-surface-2)" }}>
        {/* Debug overlay */}
        {debugFromUrl && (
          <div className="absolute top-3 left-0 right-0 mx-auto max-w-[760px] px-6 z-10">
            <div
              className="rounded-lg px-3 py-2"
              style={{ border: "1px solid var(--wiz-divider)", background: "var(--wiz-surface)" }}
            >
              <div className="text-[10px] font-mono leading-relaxed" style={{ color: "var(--wiz-muted)" }}>
                <div>fe_build_version: {previewDebug.fe_build_version}</div>
                <div>endpoint: {previewDebug.endpoint}</div>
                <div>lead: {previewDebug.lead_id || "—"}</div>
                <div>force: {previewDebug.force ? "true" : "false"}</div>
                <div>cached: {typeof previewDebug.cached === "boolean" ? String(previewDebug.cached) : "—"}</div>
                <div>be_build: {previewDebug.be_build_tag || "—"}</div>
                <div>request_id: {previewDebug.be_request_id || "—"}</div>
                <div>http: {typeof previewDebug.http_status === "number" ? previewDebug.http_status : "—"}</div>
                <div>preview_len: {typeof previewDebug.preview_len === "number" ? previewDebug.preview_len : "—"}</div>
                <div>ts: {previewDebug.ts}</div>
                {previewDebug.error ? <div style={{ color: "#ff3b30" }}>error: {previewDebug.error}</div> : null}
              </div>
            </div>
          </div>
        )}

        {/* AI output content */}
        <div className="max-w-[760px] mx-auto" style={{ padding: "36px 24px 28px" }}>
          {previewLoading ? (
            <div className="flex items-center gap-2" style={{ color: "var(--wiz-muted)" }}>
              <Loader2 className="h-4 w-4 animate-spin" style={{ color: "hsl(var(--primary))" }} />
              <span style={{ fontSize: "15px" }}>Generating your preview…</span>
            </div>
          ) : previewError ? (
            <div>
              <p className="mb-3" style={{ fontSize: "15px", color: "var(--wiz-muted)" }}>
                {previewError}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!leadIdFromUrl) return;
                    generatePreviewWithAutoHeal(leadIdFromUrl);
                  }}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-full text-[14px] font-medium transition-opacity hover:opacity-80"
                  style={{
                    background: "var(--wiz-surface)",
                    border: "1px solid var(--wiz-divider)",
                    color: "var(--wiz-text)",
                  }}
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-2 h-9 px-4 rounded-full text-[14px] font-medium transition-opacity hover:opacity-80"
                  style={{ color: "var(--wiz-muted)" }}
                >
                  Hard refresh
                </button>
              </div>
            </div>
          ) : contentReady ? (
            renderPreviewContent(previewContent!)
          ) : (
            <p style={{ fontSize: "15px", color: "var(--wiz-muted)" }}>No preview available.</p>
          )}
        </div>

        {/* Gradient overlay — subtle fade */}
        <div className="absolute inset-x-0 bottom-0 pointer-events-none" style={{ height: "20%", ...gradientStyle }} />
      </div>

      {/* Email gate */}
      <div
        className="flex-shrink-0"
        style={{
          background: "var(--wiz-surface)",
          borderTop: "1px solid var(--wiz-divider)",
          padding: "18px 24px 22px",
        }}
      >
        <div className="max-w-[760px] mx-auto">{renderEmailGate()}</div>
      </div>
    </div>
  );
};

export default PlanPreview;
