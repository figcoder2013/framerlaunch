import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const BUILD_TAG = "FL-PREVIEW-V3-FINAL-2026-02-14-01";

type SubmissionState = "idle" | "loading" | "success" | "error" | "email_exists" | "verification_pending";

const PlanPreview = () => {
  const [searchParams] = useSearchParams();
  const leadId = searchParams.get("lead");

  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [submissionState, setSubmissionState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const supabaseBaseUrl = useMemo(() => {
    return import.meta.env.VITE_SUPABASE_URL as string;
  }, []);

  // 🔥 SINGLE GENERATION CALL (NO POLLING)
  useEffect(() => {
    if (!leadId) {
      setPreviewError("Missing lead ID.");
      setPreviewLoading(false);
      return;
    }

    const generatePreview = async () => {
      try {
        console.log("[Preview V3] BUILD:", BUILD_TAG);
        console.log("[Preview V3] Calling generate-preview-v3 for:", leadId);

        const res = await fetch(`${supabaseBaseUrl}/functions/v1/generate-preview-v3`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ lead_id: leadId }),
        });

        if (!res.ok) {
          const text = await res.text();
          console.error("Preview generation failed:", text);
          setPreviewError("Failed to generate preview.");
          setPreviewLoading(false);
          return;
        }

        const data = await res.json();
        console.log("[Preview V3] Success:", data);

        // Nakon generacije odmah dohvatimo latest preview iz DB
        const getRes = await fetch(
          `${supabaseBaseUrl}/functions/v1/get-preview-v2?lead=${encodeURIComponent(leadId)}&_ts=${Date.now()}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
          },
        );

        if (!getRes.ok) {
          setPreviewError("Failed to load preview.");
          setPreviewLoading(false);
          return;
        }

        const previewData = await getRes.json();

        if (previewData?.preview_output) {
          setPreviewContent(previewData.preview_output);
        } else {
          setPreviewError("Preview content missing.");
        }

        setPreviewLoading(false);
      } catch (err) {
        console.error(err);
        setPreviewError("Unexpected error during preview generation.");
        setPreviewLoading(false);
      }
    };

    generatePreview();
  }, [leadId, supabaseBaseUrl]);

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

    if (!leadId) {
      setErrorMessage("Session expired. Please complete the wizard again.");
      setSubmissionState("error");
      return;
    }

    setSubmissionState("loading");
    setErrorMessage("");

    const { data, error } = await supabase.functions.invoke("request-verification", {
      body: {
        lead_id: leadId,
        email: email.trim().toLowerCase(),
        source: "preview_page",
      },
    });

    if (error || !data?.ok) {
      setErrorMessage("Email verification failed.");
      setSubmissionState("error");
      return;
    }

    setSubmissionState("success");
  };

  const renderPreview = (content: string) => {
    return content.split("\n").map((line, i) => (
      <p key={i} className="text-form-muted mb-2">
        {line}
      </p>
    ));
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-form-surface relative">
      <div className="h-full w-full max-w-3xl mx-auto px-6 pt-12 md:pt-16">
        <p className="text-xs uppercase tracking-wider text-form-muted mb-2">Website plan preview</p>

        <p className="text-[10px] text-form-muted mb-6 font-mono">{BUILD_TAG}</p>

        <div className="prose prose-sm max-w-none">
          {previewLoading ? (
            <div className="flex items-center gap-2 text-form-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating your preview...
            </div>
          ) : previewError ? (
            <div className="text-destructive">{previewError}</div>
          ) : previewContent ? (
            renderPreview(previewContent)
          ) : (
            <div className="text-form-muted">No preview available.</div>
          )}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-form-surface px-6 pb-8 pt-4">
        <div className="max-w-md mx-auto">
          {submissionState === "success" ? (
            <div className="text-center py-4">
              <Mail className="w-6 h-6 text-primary mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Check your inbox</h3>
              <p className="text-sm">
                We've sent a secure link to <strong>{email}</strong>.
              </p>
            </div>
          ) : (
            <>
              {submissionState === "error" && (
                <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm text-destructive">{errorMessage}</p>
                </div>
              )}

              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                disabled={submissionState === "loading"}
                className="mb-3"
              />

              <Button onClick={handleSubmit} disabled={submissionState === "loading"} className="w-full">
                {submissionState === "loading" ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  "Unlock full plan"
                )}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlanPreview;
