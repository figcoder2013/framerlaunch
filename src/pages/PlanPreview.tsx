import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type SubmissionState = "idle" | "loading" | "success" | "error" | "email_exists" | "verification_pending";

// Type for structured error data from edge function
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

// Extract structured error from various sources (robust FunctionsHttpError parsing)
const extractErrorData = async (error: unknown): Promise<ErrorData | null> => {
  if (!error) return null;

  try {
    // Strategy 1: error.context is Response object (FunctionsHttpError)
    if (typeof error === "object" && "context" in error) {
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

      // Strategy 2: context has json method
      if (ctx && typeof ctx === "object" && "json" in ctx && typeof (ctx as { json: unknown }).json === "function") {
        try {
          return await (ctx as { json: () => Promise<ErrorData> }).json();
        } catch {}
      }

      // Strategy 3: context has text method
      if (ctx && typeof ctx === "object" && "text" in ctx && typeof (ctx as { text: unknown }).text === "function") {
        try {
          const text = await (ctx as { text: () => Promise<string> }).text();
          if (text.startsWith("{")) return JSON.parse(text);
        } catch {}
      }

      // Strategy 4: context has response property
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

      // Strategy 5: context has body as string
      if (ctx && typeof ctx === "object" && "body" in ctx) {
        const body = (ctx as { body: unknown }).body;
        if (typeof body === "string" && body.startsWith("{")) {
          try {
            return JSON.parse(body);
          } catch {}
        }
      }
    }

    // Strategy 6: error is already an object with code/step/error
    if (typeof error === "object" && error && ("code" in error || "step" in error)) {
      return error as ErrorData;
    }

    // Strategy 7: error has message that might be JSON
    if (typeof error === "object" && error && "message" in error) {
      const msg = (error as { message: string }).message;
      if (msg.startsWith("{")) return JSON.parse(msg);

      // Strategy 8: message contains JSON substring
      const jsonMatch = msg.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[0]);
        } catch {}
      }
    }
  } catch {
    // Parsing failed, return null
  }

  return null;
};

// Clear ALL session-related localStorage keys
const resetSession = () => {
  localStorage.removeItem("preview_lead_id");
  localStorage.removeItem("wizard_data");
  localStorage.removeItem("preview_submission_id");
  localStorage.removeItem("preview_lead_email");
  localStorage.removeItem("preview_email");
  localStorage.removeItem("preview_plan_id");
  localStorage.removeItem("verification_sent_at");
  localStorage.removeItem("last_verify_request_id");
  localStorage.removeItem("plan_generation_started"); // NEW: reset kickoff lock

  // Clear any plan_* keys
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("plan_")) keysToRemove.push(key);
  }
  keysToRemove.forEach((key) => localStorage.removeItem(key));
};

// Placeholder preview content for fallback
const PLACEHOLDER_PREVIEW = `## Summary

Based on your input, your business focuses on helping small businesses establish a strong online presence through modern, conversion-optimized websites. Your ideal visitors are entrepreneurs and business owners looking for a professional digital foundation that communicates trust and drives action.

## Recommended Structure

Your website should follow a single-page landing page structure to keep visitors focused and reduce friction in the conversion path. The recommended sections include:

- Hero section with clear value proposition
- Trust indicators and social proof
- Services or offerings overview
- About section with personal credibility
- FAQ to address common objections
- Contact or booking section

## Primary Goal & CTA

Your website's main purpose is to convert visitors into leads by clearly communicating your value proposition and guiding them toward booking a consultation or requesting a quote. Every section should support this primary conversion goal.

Unlock the full plan to see complete copy suggestions, SEO recommendations, and implementation roadmap.`;

const PlanPreview = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [submissionState, setSubmissionState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [wizardData, setWizardData] = useState<Record<string, unknown> | null>(null);
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [debugError, setDebugError] = useState<ErrorData | null>(null);
  const [existingLeadVerified, setExistingLeadVerified] = useState<boolean>(false);
  const [existingLeadId, setExistingLeadId] = useState<string | null>(null);
  const [retryAfterSeconds, setRetryAfterSeconds] = useState<number>(0);

  // Base URL (fix for missing VITE_SUPABASE_URL)
  const supabaseBaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || FALLBACK_SUPABASE_URL;

  // Check for verify query param (redirected from failed email verification)
  const verifyError = searchParams.get("verify");
  const leadIdFromUrl = searchParams.get("lead");

  // Handle verify error from redirect
  useEffect(() => {
    if (verifyError === "invalid") {
      setErrorMessage("Your verification link is invalid or has already been used. Please request a new one.");
      setSubmissionState("error");
    } else if (verifyError === "expired") {
      setErrorMessage("Your verification link has expired. Please request a new one.");
      setSubmissionState("error");
    }
  }, [verifyError]);

  // Load wizard data from localStorage on mount
  useEffect(() => {
    const storedData = localStorage.getItem("wizard_data");
    if (storedData) {
      try {
        setWizardData(JSON.parse(storedData));
      } catch (e) {
        console.error("Failed to parse wizard_data from localStorage:", e);
      }
    }
  }, []);

  // CRITICAL: URL lead is source of truth - sync to localStorage on mount
  useEffect(() => {
    if (!leadIdFromUrl) return;

    const storedLeadId = localStorage.getItem("preview_lead_id");

    if (storedLeadId && storedLeadId !== leadIdFromUrl) {
      console.warn(`Lead mismatch: URL=${leadIdFromUrl}, localStorage=${storedLeadId}. Resetting session.`);
      resetSession();
    }

    localStorage.setItem("preview_lead_id", leadIdFromUrl);
  }, [leadIdFromUrl]);

  // ✅ NEW: Kickoff generate-plan ONCE when preview loads (Option A)
  useEffect(() => {
    const leadId = leadIdFromUrl;
    if (!leadId) return;

    const alreadyStarted = localStorage.getItem("plan_generation_started");
    if (alreadyStarted === leadId) return;

    const startGeneration = async () => {
      try {
        console.log("[Preview] Starting generate-plan for lead:", leadId);
        localStorage.setItem("plan_generation_started", leadId);

        // We do NOT block UI here; we just trigger backend work.
        const { data, error } = await supabase.functions.invoke("generate-plan", {
          body: {
            lead_id: leadId,
            wizard_data: wizardData,
            source: "preview_page",
          },
        });

        if (error) {
          console.error("[Preview] generate-plan error:", error);
          const errorData = await extractErrorData(error);
          console.error("[Preview] generate-plan errorData:", errorData);
        } else {
          console.log("[Preview] generate-plan triggered OK:", data);
        }
      } catch (err) {
        console.error("[Preview] Failed to trigger generate-plan:", err);
      }
    };

    startGeneration();
  }, [leadIdFromUrl, wizardData]);

  // Fetch preview content - poll until ready
  useEffect(() => {
    const leadId = leadIdFromUrl;
    if (!leadId) return;

    let pollCount = 0;
    const maxPolls = 15; // 30 seconds max
    let cancelled = false;

    const poll = async () => {
      if (cancelled) return;

      try {
        const response = await fetch(`${supabaseBaseUrl}/functions/v1/get-preview?lead=${leadId}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.preview_output) {
            setPreviewContent(data.preview_output);
            setPreviewLoading(false);
            return;
          }
        }

        if (pollCount < maxPolls) {
          pollCount++;
          setTimeout(poll, 2000);
        } else {
          setPreviewLoading(false);
        }
      } catch (err) {
        console.error("Failed to fetch preview:", err);
        if (pollCount < maxPolls) {
          pollCount++;
          setTimeout(poll, 2000);
        } else {
          setPreviewLoading(false);
        }
      }
    };

    setPreviewLoading(true);
    poll();

    return () => {
      cancelled = true;
    };
  }, [leadIdFromUrl, supabaseBaseUrl]);

  // Countdown timer for VERIFICATION_ALREADY_SENT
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

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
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
        console.error("Edge function error:", error);
        console.error("Full error object:", JSON.stringify(error, null, 2));

        const errorData = await extractErrorData(error);
        console.log("Extracted error data:", errorData);

        if (errorData) setDebugError(errorData);

        if (errorData?.code === "VERIFICATION_ALREADY_SENT") {
          const retryAfter = errorData.details?.retry_after || 60;
          setRetryAfterSeconds(retryAfter);
          setSubmissionState("verification_pending");
          return;
        }

        if (errorData?.code === "EMAIL_EXISTS") {
          if (errorData.details?.existing_lead_id) {
            setExistingLeadId(errorData.details.existing_lead_id);
          }
          setExistingLeadVerified(errorData.details?.existing_verified === true);
          setSubmissionState("email_exists");
          return;
        }

        if (errorData?.code && errorData?.step) {
          const detailMessage = errorData.error || "Unknown error";
          setErrorMessage(`Email failed at: ${errorData.step} (${errorData.code}) — ${detailMessage}`);
          setSubmissionState("error");
          return;
        }

        const fallbackMessage = String(error);
        setErrorMessage(`Email verification failed: ${fallbackMessage}`);
        setSubmissionState("error");
        return;
      }

      if (data?.ok) {
        setSubmissionState("success");
        localStorage.removeItem("wizard_data");
        if (data.lead_id) localStorage.setItem("preview_lead_id", data.lead_id);
      } else {
        setErrorMessage(data?.error || "Something went wrong. Please try again.");
        setSubmissionState("error");
      }
    } catch (err) {
      console.error("Unexpected error:", err);
      setErrorMessage("An unexpected error occurred. Please try again.");
      setSubmissionState("error");
    }
  };

  const handleResendVerification = async () => {
    console.log("handleResendVerification START", { existingLeadId, email });

    if (!existingLeadId) {
      console.log("handleResendVerification ABORT - missing existingLeadId");
      setErrorMessage("Unable to resend: missing lead reference. Please try a different email or refresh the page.");
      setSubmissionState("error");
      return;
    }

    setSubmissionState("loading");
    setErrorMessage("");
    setDebugError(null);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      console.log("Invoking resend-verification", { lead_id: existingLeadId, email: normalizedEmail });

      const { data, error } = await supabase.functions.invoke("resend-verification", {
        body: {
          lead_id: existingLeadId,
          email: normalizedEmail,
          source: "preview_page",
          referrer: document.referrer || "",
        },
      });

      if (error) {
        console.error("Resend error:", error);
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

      if (data?.ok) {
        setSubmissionState("success");
      } else {
        setErrorMessage(data?.error || "Something went wrong. Please try again.");
        setSubmissionState("error");
      }
    } catch (err) {
      console.error("Unexpected resend error:", err);
      setErrorMessage("An unexpected error occurred. Please try again.");
      setSubmissionState("error");
    }
  };

  // Use real preview content or fallback to placeholder
  const displayContent = previewContent || PLACEHOLDER_PREVIEW;

  // Simple markdown-like rendering for preview content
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

  return (
    <div className="h-screen w-screen overflow-hidden bg-form-surface relative">
      {/* Main Content Container */}
      <div className="h-full w-full max-w-3xl mx-auto px-6 pt-12 md:pt-16">
        {/* Context Label */}
        <p className="text-xs uppercase tracking-wider text-form-muted mb-6">Website plan preview</p>

        {/* Preview Content */}
        <div className="prose prose-sm max-w-none">
          {previewLoading ? (
            <div className="flex items-center gap-2 text-form-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading preview...
            </div>
          ) : (
            renderPreviewContent(displayContent)
          )}
        </div>
      </div>

      {/* Gradient Overlay */}
      <div
        className="absolute inset-x-0 bottom-0 pointer-events-none"
        style={{
          height: "60%",
          background:
            "linear-gradient(to bottom, transparent 0%, hsl(var(--form-surface)) 40%, hsl(var(--form-surface)) 100%)",
        }}
      />

      {/* Email Unlock Section */}
      <div className="absolute inset-x-0 bottom-0 bg-form-surface px-6 pb-8 pt-4">
        <div className="max-w-md mx-auto">
          {submissionState === "success" ? (
            // Success State
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-form-foreground mb-2">Check your inbox</h3>
              <p className="text-sm text-form-muted">
                We've sent a secure link to <strong>{email}</strong>. Click it to unlock your full website plan.
              </p>
            </div>
          ) : submissionState === "verification_pending" ? (
            // Verification Already Sent State
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-form-foreground mb-2">Verification link already sent</h3>
              <p className="text-sm text-form-muted mb-6">
                We already sent a verification link to your inbox. Please check your email (including spam folder).
              </p>

              {retryAfterSeconds > 0 ? (
                <div className="space-y-3">
                  <Button disabled className="w-full bg-muted text-muted-foreground cursor-not-allowed">
                    Resend available in {Math.floor(retryAfterSeconds / 60)}:
                    {String(retryAfterSeconds % 60).padStart(2, "0")}
                  </Button>
                  <p className="text-xs text-form-muted">
                    Didn't receive it? Wait for the timer or check your spam folder.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <Button
                    onClick={() => {
                      setSubmissionState("idle");
                      setRetryAfterSeconds(0);
                    }}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Request new link
                  </Button>
                </div>
              )}

              <Button
                variant="ghost"
                onClick={() => {
                  setSubmissionState("idle");
                  setEmail("");
                  setRetryAfterSeconds(0);
                }}
                className="w-full mt-3 text-form-muted hover:text-form-foreground"
              >
                Use a different email
              </Button>
            </div>
          ) : submissionState === "email_exists" ? (
            // Email Exists State - Resend Options
            <div className="text-center py-4">
              <div className="w-12 h-12 bg-warning/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Mail className="w-6 h-6 text-warning" />
              </div>

              {existingLeadVerified ? (
                <>
                  <h3 className="text-lg font-semibold text-form-foreground mb-2">This email already has a plan</h3>
                  <p className="text-sm text-form-muted mb-6">
                    We'll send you a link to access your existing website plan.
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-lg font-semibold text-form-foreground mb-2">
                    We found an existing plan for this email
                  </h3>
                  <p className="text-sm text-form-muted mb-6">
                    This email is linked to an existing website plan. Click below to receive an access link.
                  </p>
                </>
              )}

              {/* DEV-only debug panel - always show state info for debugging */}
              {import.meta.env.DEV && (
                <div className="mb-4 p-3 bg-muted/50 border border-muted rounded-lg text-xs font-mono text-left">
                  <p className="font-semibold text-muted-foreground mb-2">Debug State:</p>
                  <div className="space-y-1 text-muted-foreground">
                    <p>
                      <span className="font-medium">submissionState:</span> {submissionState}
                    </p>
                    <p>
                      <span className="font-medium">existingLeadId:</span> {existingLeadId || "(null)"}
                    </p>
                    <p>
                      <span className="font-medium">existingLeadVerified:</span> {String(existingLeadVerified)}
                    </p>
                    <p>
                      <span className="font-medium">email:</span> {email || "(empty)"}
                    </p>
                  </div>
                  {debugError && (
                    <div className="mt-2 pt-2 border-t border-muted space-y-1 text-muted-foreground">
                      <p className="font-semibold">Error Details:</p>
                      {debugError.request_id && (
                        <p>
                          <span className="font-medium">request_id:</span> {debugError.request_id}
                        </p>
                      )}
                      {debugError.code && (
                        <p>
                          <span className="font-medium">code:</span> {debugError.code}
                        </p>
                      )}
                      {debugError.step && (
                        <p>
                          <span className="font-medium">step:</span> {debugError.step}
                        </p>
                      )}
                      {debugError.error && (
                        <p>
                          <span className="font-medium">error:</span> {debugError.error}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3">
                <Button
                  type="button"
                  onClick={() => {
                    console.log("EMAIL_EXISTS CTA clicked");
                    handleResendVerification();
                  }}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {existingLeadVerified ? "Send access link" : "Resend verification link"}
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
          ) : (
            // Default / Loading / Error State
            <>
              {/* Value Tease */}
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

              {/* Error Message */}
              {submissionState === "error" && errorMessage && (
                <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{errorMessage}</p>
                </div>
              )}

              {/* DEV-only debug panel */}
              {import.meta.env.DEV && debugError && (
                <div className="mb-4 p-3 bg-muted/50 border border-muted rounded-lg text-xs font-mono">
                  <p className="font-semibold text-muted-foreground mb-2">Debug Info:</p>
                  <div className="space-y-1 text-muted-foreground">
                    {debugError.request_id && (
                      <p>
                        <span className="font-medium">request_id:</span> {debugError.request_id}
                      </p>
                    )}
                    {debugError.code && (
                      <p>
                        <span className="font-medium">code:</span> {debugError.code}
                      </p>
                    )}
                    {debugError.step && (
                      <p>
                        <span className="font-medium">step:</span> {debugError.step}
                      </p>
                    )}
                    {debugError.error && (
                      <p>
                        <span className="font-medium">error:</span> {debugError.error}
                      </p>
                    )}
                    {debugError.details?.provider_status && (
                      <p>
                        <span className="font-medium">provider_status:</span> {debugError.details.provider_status}
                      </p>
                    )}
                    {debugError.details?.provider_error && (
                      <p>
                        <span className="font-medium">provider_error:</span> {debugError.details.provider_error}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Email Input */}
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
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlanPreview;
