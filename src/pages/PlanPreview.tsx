import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Loader2, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type SubmissionState = "idle" | "loading" | "success" | "error";

const PlanPreview = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [submissionState, setSubmissionState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [wizardData, setWizardData] = useState<Record<string, unknown> | null>(null);

  // Check for verify query param (redirected from failed email verification)
  const verifyError = searchParams.get("verify");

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

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  };

  const handleSubmit = async () => {
    // Validate email
    if (!isValidEmail(email)) {
      setErrorMessage("Please enter a valid email address.");
      setSubmissionState("error");
      return;
    }

    // Check for wizard data
    if (!wizardData) {
      setErrorMessage("No form data found. Please complete the wizard first.");
      setSubmissionState("error");
      return;
    }

    setSubmissionState("loading");
    setErrorMessage("");

    try {
      const { data, error } = await supabase.functions.invoke("request-verification", {
        body: {
          email: email.trim().toLowerCase(),
          wizard_data: wizardData,
          source: "preview_page",
          referrer: document.referrer || "",
        },
      });

      if (error) {
        console.error("Edge function error:", error);
        setErrorMessage("Failed to send verification email. Please try again.");
        setSubmissionState("error");
        return;
      }

      if (data?.ok) {
        setSubmissionState("success");
        // Clear wizard data from localStorage after successful submission
        localStorage.removeItem("wizard_data");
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

  return (
    <div className="h-screen w-screen overflow-hidden bg-form-surface relative">
      {/* Main Content Container */}
      <div className="h-full w-full max-w-3xl mx-auto px-6 pt-12 md:pt-16">
        {/* Context Label */}
        <p className="text-xs uppercase tracking-wider text-form-muted mb-6">
          Website plan preview
        </p>

        {/* Intro Paragraph */}
        <p className="text-form-foreground text-base md:text-lg leading-relaxed mb-8">
          Based on your input, your business focuses on helping small businesses
          establish a strong online presence through modern, conversion-optimized
          websites. Your ideal visitors are entrepreneurs and business owners
          looking for a professional digital foundation that communicates trust
          and drives action.
        </p>

        {/* Plan Headline */}
        <h2 className="text-xl md:text-2xl font-semibold text-form-foreground mb-6">
          Your website plan includes
        </h2>

        {/* Section 1: Primary Website Goal */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-form-foreground mb-3">
            1. Primary website goal
          </h3>
          <p className="text-form-muted leading-relaxed">
            Your website's main purpose is to convert visitors into leads by
            clearly communicating your value proposition and guiding them toward
            booking a consultation or requesting a quote. Every section should
            support this primary conversion goal.
          </p>
        </div>

        {/* Section 2: Recommended Website Structure */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-form-foreground mb-3">
            2. Recommended website structure
          </h3>
          <p className="text-form-muted leading-relaxed mb-3">
            Based on your business type and goals, a single-page landing page
            structure is recommended. This keeps visitors focused and reduces
            friction in the conversion path. The recommended sections include:
          </p>
          <ul className="list-disc list-inside text-form-muted space-y-1 ml-2">
            <li>Hero section with clear value proposition</li>
            <li>Trust indicators and social proof</li>
            <li>Services or offerings overview</li>
            <li>About section with personal credibility</li>
            <li>FAQ to address common objections</li>
            <li>Contact or booking section</li>
          </ul>
        </div>

        {/* Section 3: Key Calls to Action (Partially Visible) */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-form-foreground mb-3">
            3. Key calls to action
          </h3>
          <p className="text-form-muted leading-relaxed mb-3">
            Your website should feature strategically placed CTAs that guide
            visitors toward your primary goal. Recommended CTAs include:
          </p>
          <ul className="list-disc list-inside text-form-muted space-y-1 ml-2">
            <li>Primary CTA: "Book a free consultation" or "Get started"</li>
            <li>Secondary CTA: "Learn more about our process"</li>
          </ul>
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
              <h3 className="text-lg font-semibold text-form-foreground mb-2">
                Check your inbox
              </h3>
              <p className="text-sm text-form-muted">
                We've sent a secure link to <strong>{email}</strong>. Click it to unlock your full website plan.
              </p>
            </div>
          ) : (
            // Default / Loading / Error State
            <>
              {/* Value Tease */}
              <div className="mb-6">
                <p className="text-sm font-medium text-form-foreground mb-3">
                  Unlock the full plan to see:
                </p>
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
                <p className="text-xs text-center text-form-muted">
                  We'll send a secure link to your email.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PlanPreview;
