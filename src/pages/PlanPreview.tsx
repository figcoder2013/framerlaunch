import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type SubmissionState = "idle" | "loading" | "success" | "error" | "email_exists" | "verification_pending";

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

const FALLBACK_SUPABASE_URL = "https://pwhtcwhzoptcyipszbej.supabase.co";

// 👇 Build tag: mora se pojaviti na stranici ako je deploy stvarno live
const BUILD_TAG = "FL-PREVIEW-V3-DIRECT-2026-02-14-01";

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

const PlanPreview = () => {
  const [searchParams] = useSearchParams();

  const leadIdFromUrl = searchParams.get("lead");
  const verifyError = searchParams.get("verify");

  const [email, setEmail] = useState("");
  const [submissionState, setSubmissionState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [debugError, setDebugError] = useState<ErrorData | null>(null);

  const [existingLeadVerified, setExistingLeadVerified] = useState<boolean>(false);
  const [existingLeadId, setExistingLeadId] = useState<string | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState<number>(0);

  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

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

  // ✅ Generate preview ONCE per lead, and render DIRECTLY from response
  useEffect(() => {
    const leadId = leadIdFromUrl;
    if (!leadId) {
      setPreviewLoading(false);
      setPreviewError("Missing lead ID.");
      return;
    }

    const alreadyStarted = localStorage.getItem("preview_generation_started");
    if (alreadyStarted === leadId) return;

    const run = async () => {
      setPreviewLoading(true);
      setPreviewError(null);
      setPreviewContent(null);

      try {
        console.log("[Preview] BUILD:", BUILD_TAG);
        console.log("[Preview] Calling generate-preview-v3 for lead:", leadId);

        localStorage.setItem("preview_generation_started", leadId);

        const res = await fetch(`${supabaseBaseUrl}/functions/v1/generate-preview-v3`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ lead_id: leadId }),
        });

        const text = await res.text();
        if (!res.ok) {
          console.error("[Preview] generate-preview-v3 failed:", res.status, text);
          setPreviewError("Failed to generate preview.");
          setPreviewLoading(false);
          return;
        }

        let data: any = null;
        try {
          data = JSON.parse(text);
        } catch {
          console.error("[Preview] Could not parse JSON response:", text);
          setPreviewError("Invalid server response.");
          setPreviewLoading(false);
          return;
        }

        const output = typeof data?.preview_output === "string" ? data.preview_output : "";
        if (!output || output.length < 50) {
          console.error("[Preview] Missing preview_output in response:", data);
          setPreviewError("Preview content missing.");
          setPreviewLoading(false);
          return;
        }

        setPreviewContent(output);
        setPreviewLoading(false);
      } catch (err) {
        console.error("[Preview] Unexpected error:", err);
        setPreviewError("Unexpected error during preview generation.");
        setPreviewLoading(false);
      }
    };

    run();
  }, [leadIdFromUrl, supabaseBaseUrl]);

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
          if (errorData.details?.existing_lead_id) setExistingLeadId(errorData.details.existing_lead_id);
          setExistingLeadVerified(errorData.details?.existing_verified === true);
          setSubmissionState("email_exists");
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

      if (data?.ok) {
        setSubmissionState("success");
      } else {
        setErrorMessage(data?.error || "Something went wrong. Please try again.");
        setSubmissionState("error");
      }
    } catch {
      setErrorMessage("An unexpected error occurred. Please try again.");
      setSubmissionState("error");
    }
  };

  const handleResendVerification = async () => {
    if (!existingLeadId) {
      setErrorMessage("Unable to resend: missing lead reference. Please refresh the page.");
      setSubmissionState("error");
      return;
    }

    setSubmissionState("loading");
    setErrorMessage("");
    setDebugError(null);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      const { data, error } = await supabase.functions.invoke("resend-verification", {
        body: {
          lead_id: existingLeadId,
          email: normalizedEmail,
          source: "preview_page",
          referrer: document.referrer || "",
        },
      });

      if (error) {
        const errorData = await extractErrorData(error);
        if (errorData) setDebugError(errorData);

        if (errorData?.code === "RATE_LIMIT_EXCEEDED") {
          setErrorMessage("Too many resend attempts. Please try again in an hour.");
        } else if (errorData?.code === "LEAD_NOT_FOUND") {
          setErrorMessage("No plan found for this email. Please try a different email.");
        } else if (errorData?.code && errorData?.step) {
          setErrorMessage(`Resend failed at: ${errorData.step} (${errorData.code}) — ${errorData.error}`);
        } else {
          setErrorMessage("Failed to resend access link. Please try again.");
        }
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

  const renderPreviewContent = (content: string) => {
    const lines = content.split("\n");
    const elements: React.ReactNode[] = [];
    let listItems: string[] = [];
    let inList = false;

    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${elements.length}`} className="list-disc list-inside text-form-muted space-y-1 ml-2 mb-4">
            {listItems.map((item, i) => (
              <li key={i}>{item}</li>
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
          <h3 key={index} className="text-lg font-medium text-form-foreground mb-3 mt-6 first:mt-0">
            {trimmed.replace("## ", "")}
          </h3>,
        );
      } else if (trimmed.startsWith("- ")) {
        inList = true;
        listItems.push(trimmed.replace("- ", ""));
      } else if (trimmed.length > 0) {
        flushList();
        elements.push(
          <p key={index} className="text-form-muted leading-relaxed mb-3">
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

  return (
    <div className="h-screen w-screen overflow-hidden bg-form-surface relative">
      <div className="h-full w-full max-w-3xl mx-auto px-6 pt-12 md:pt-16">
        <p className="text-xs uppercase tracking-wider text-form-muted mb-2">Website plan preview</p>

        {/* ✅ BUILD TAG */}
        <p className="text-[10px] text-form-muted mb-6 font-mono">{BUILD_TAG}</p>

        <div className="prose prose-sm max-w-none">
          {previewLoading ? (
            <div className="flex items-center gap-2 text-form-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating your preview...
            </div>
          ) : previewError ? (
            <div className="text-form-muted">
              <p className="mb-2">{previewError}</p>
              <p className="text-sm">Please refresh this page.</p>
            </div>
          ) : contentReady ? (
            renderPreviewContent(previewContent!)
          ) : (
            <div className="text-form-muted">No preview available.</div>
          )}
        </div>
      </div>

      <div
        className="absolute inset-x-0 bottom-0 pointer-events-none"
        style={{
          height: "60%",
          background:
            "linear-gradient(to bottom, transparent 0%, hsl(var(--form-surface)) 40%, hsl(var(--form-surface)) 100%)",
        }}
      />

      <div className="absolute inset-x-0 bottom-0 bg-form-surface px-6 pb-8 pt-4">
        <div className="max-w-md mx-auto">
          {submissionState === "success" ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-form-foreground mb-2">Check your inbox</h3>
              <p className="text-sm text-form-muted">
                We've sent a secure link to <strong>{email}</strong>. Click it to unlock your full website plan.
              </p>
            </div>
          ) : submissionState === "email_exists" ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-warning/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-warning" />
              </div>

              <h3 className="text-lg font-semibold text-form-foreground mb-2">
                {existingLeadVerified ? "This email already has a plan" : "We found an existing plan for this email"}
              </h3>
              <p className="text-sm text-form-muted mb-6">Click below to receive an access link.</p>

              <div className="space-y-3">
                <Button
                  type="button"
                  onClick={handleResendVerification}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Send access link
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setSubmissionState("idle");
                    setEmail("");
                    setErrorMessage("");
                    setDebugError(null);
                    setExistingLeadVerified(false);
                    setExistingLeadId(null);
                  }}
                  className="w-full text-form-muted hover:text-form-foreground"
                >
                  Use a different email
                </Button>
              </div>
            </div>
          ) : submissionState === "verification_pending" ? (
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-form-foreground mb-2">Please wait</h3>
              <p className="text-sm text-form-muted">
                A verification email was already sent recently. You can request a new one in{" "}
                <strong>{retryAfterSeconds}s</strong>.
              </p>
            </div>
          ) : (
            <>
              {submissionState === "error" && errorMessage && (
                <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{errorMessage}</p>
                </div>
              )}

              <div className="mb-6">
                <p className="text-sm font-medium text-form-foreground mb-3">Unlock the full plan to see:</p>
                <ul className="space-y-2">
                  {[
                    "Full page-by-page structure",
                    "Conversion-focused copy examples",
                    "CTA and booking optimization",
                    "Common mistakes to avoid",
                  ].map((item, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm text-form-muted">
                      <Check className="w-4 h-4 text-primary flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (submissionState === "error") {
                      setSubmissionState("idle");
                      setErrorMessage("");
                    }
                  }}
                  placeholder="Enter your email"
                  disabled={submissionState === "loading"}
                  className="bg-white border-form-border text-form-foreground placeholder:text-form-muted"
                />
                <Button
                  onClick={handleSubmit}
                  disabled={submissionState === "loading" || !email.trim()}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {submissionState === "loading" ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Unlock full plan"
                  )}
                </Button>
                <p className="text-xs text-center text-form-muted">We'll send a secure link to your email.</p>
              </div>

              {debugError?.request_id && (
                <p className="mt-3 text-[10px] text-form-muted text-center font-mono">
                  request_id: {debugError.request_id}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlanPreview;
