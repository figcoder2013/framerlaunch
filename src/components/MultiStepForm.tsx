import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const TOTAL_STEPS = 5;

type FormData = {
  name: string;
  projectType: "new" | "redesign";
  websiteUrl: string;
  businessDescription: string;
  websiteStructure: "landing" | "multipage";
  features: string[];
  otherFeatures: string;
  contentAvailability: string;
  idealCustomer: string;
  referenceUrl: string;
  additionalNotes: string;
};

/**
 * IMPORTANT: Values sent to backend remain ORIGINAL strings (functional stability).
 * UI labels can be short, but values MUST stay the same.
 */
const featureOptions: Array<{ label: string; value: string }> = [
  { label: "Blog", value: "Blog or educational content" },
  { label: "Maps", value: "Google Maps" },
  { label: "Showcase", value: "Product or service showcase" },
  { label: "Booking", value: "Booking" },
];

const CONTENT_AVAILABILITY_OPTIONS: Array<{ label: string; value: string }> = [
  { label: "I have content", value: "Yes, I have text and visuals" },
  { label: "Some content", value: "I have some content, but it needs improvement" },
  { label: "Need content", value: "No, I'll need help with content" },
];

const MultiStepForm = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    name: "",
    projectType: "new",
    websiteUrl: "",
    businessDescription: "",
    websiteStructure: "landing",
    features: [],
    otherFeatures: "",
    contentAvailability: "",
    idealCustomer: "",
    referenceUrl: "",
    additionalNotes: "",
  });

  // Theme detection (UI only)
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;

    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();

    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    return () => obs.disconnect();
  }, []);

  // Subtle selected tint (LOCKED)
  const selectedTint = useMemo(() => (isDark ? "rgba(0,122,255,0.14)" : "rgba(0,122,255,0.08)"), [isDark]);

  // Stronger shadow for contrast against background
  const sheetShadow = useMemo(
    () => (isDark ? "0 24px 70px rgba(0,0,0,0.62)" : "0 24px 70px rgba(0,0,0,0.10)"),
    [isDark],
  );

  // Field surfaces need contrast vs sheet
  const fieldBg = useMemo(() => (isDark ? "rgba(255,255,255,0.06)" : "rgba(29,29,31,0.04)"), [isDark]);

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleFeature = (featureValue: string) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.includes(featureValue)
        ? prev.features.filter((f) => f !== featureValue)
        : [...prev.features, featureValue],
    }));
  };

  const nextStep = () => {
    if (step < TOTAL_STEPS) setStep((s) => s + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);

    let leadId = localStorage.getItem("preview_lead_id");
    if (!leadId) {
      leadId = crypto.randomUUID();
      localStorage.setItem("preview_lead_id", leadId);
    }

    localStorage.setItem("wizard_data", JSON.stringify(formData));

    try {
      await supabase.functions.invoke("generate-preview", {
        body: {
          lead_id: leadId,
          wizard_data: formData,
          source: "wizard",
          referrer: document.referrer || "",
        },
      });
    } catch (error) {
      console.error("Generate preview error:", error);
    }

    navigate("/analysis");
    setIsSubmitting(false);
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        if (!formData.name.trim()) return false;
        if (formData.projectType === "redesign" && !formData.websiteUrl.trim()) return false;
        return true;
      case 2:
        return formData.businessDescription.trim().length > 0;
      case 3:
        return formData.contentAvailability.length > 0;
      case 4:
        return formData.idealCustomer.trim().length > 0;
      case 5:
        return true;
      default:
        return true;
    }
  };

  const progressValue = (step / TOTAL_STEPS) * 100;
  const progressLabel = `${Math.round(progressValue)}% complete`;

  return (
    <div className="w-full max-w-[760px] mx-auto">
      <div
        className="form-surface rounded-[20px] overflow-hidden ring-1 ring-[hsl(var(--border))]"
        style={{ boxShadow: sheetShadow }}
      >
        <div className="flex flex-col h-[clamp(520px,72dvh,740px)]">
          {/* Header (sticky inside sheet) */}
          <div className="flex-shrink-0 bg-[hsl(var(--form-surface))]">
            <div className="px-6 md:px-10 pt-6 md:pt-8">
              {/* Microcopy (CENTERED as requested) */}
              <div className="text-center text-[14px] leading-[20px] font-medium text-muted-foreground">
                ✦ AI-generated • Free • No commitment
              </div>

              {/* Step / percent row */}
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[14px] leading-[20px] font-medium text-foreground">
                  Step {step} of {TOTAL_STEPS}
                </span>
                <span className="text-[14px] leading-[20px] font-normal text-muted-foreground">{progressLabel}</span>
              </div>

              {/* Progress bar (inset) */}
              <div className="mt-3">
                <div className="h-1 rounded-full bg-[hsl(var(--border))] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[hsl(var(--primary))]"
                    style={{
                      width: `${progressValue}%`,
                      transition: "width 240ms cubic-bezier(0.4,0,0.2,1)",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Divider under header block */}
            <div className="mt-6 border-b border-[hsl(var(--border))]" />
          </div>

          {/* Body (only scroll area) */}
          <div className="flex-1 overflow-y-auto px-6 md:px-10 py-6 md:py-8">
            {step === 1 && <Step1 formData={formData} updateField={updateField} fieldBg={fieldBg} />}
            {step === 2 && <Step2 formData={formData} updateField={updateField} fieldBg={fieldBg} />}
            {step === 3 && (
              <Step3
                formData={formData}
                updateField={updateField}
                toggleFeature={toggleFeature}
                selectedTint={selectedTint}
                fieldBg={fieldBg}
              />
            )}
            {step === 4 && <Step4 formData={formData} updateField={updateField} fieldBg={fieldBg} />}
            {step === 5 && <Step5 formData={formData} updateField={updateField} fieldBg={fieldBg} />}
          </div>

          {/* Footer (sticky inside sheet) */}
          <div className="flex-shrink-0 bg-[hsl(var(--form-surface))] border-t border-[hsl(var(--border))]">
            <div className="px-6 md:px-10 py-4 flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={prevStep}
                  className="text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  Previous step
                </button>
              ) : (
                <div />
              )}

              {step < TOTAL_STEPS ? (
                <button
                  type="button"
                  onClick={nextStep}
                  disabled={!canProceed()}
                  className="
                    inline-flex items-center justify-center
                    h-12 px-5
                    rounded-xl
                    bg-[hsl(var(--primary))]
                    text-white
                    text-[16px] font-medium
                    hover:opacity-90 active:opacity-80
                    disabled:opacity-40 disabled:cursor-not-allowed
                    transition-opacity
                  "
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="
                    inline-flex items-center justify-center
                    h-12 px-5
                    rounded-xl
                    bg-[hsl(var(--primary))]
                    text-white
                    text-[16px] font-medium
                    hover:opacity-90 active:opacity-80
                    disabled:opacity-60 disabled:cursor-not-allowed
                    transition-opacity
                  "
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating…
                    </>
                  ) : (
                    "Generate my website plan"
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Step Components
type StepProps = {
  formData: FormData;
  updateField: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
  fieldBg: string;
  toggleFeature?: (featureValue: string) => void;
  selectedTint?: string;
};

const Label = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[14px] leading-[20px] font-medium text-foreground">{children}</div>
);

const Helper = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[14px] leading-[20px] font-normal text-muted-foreground">{children}</div>
);

const StepTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[18px] leading-[24px] font-semibold text-foreground">{children}</div>
);

/**
 * Segmented:
 * - 2 options => 2 columns always
 * - 3 options => stacked on mobile, single row on desktop (fix #6)
 */
const Segmented = ({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (v: string) => void;
}) => {
  const isThree = options.length === 3;

  return (
    <div className="p-1 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--secondary))]">
      <div className={`grid gap-1 ${isThree ? "grid-cols-1 md:grid-cols-3" : "grid-cols-2"}`}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={[
                "h-11 rounded-lg text-[14px] font-medium transition-colors",
                active
                  ? "bg-[hsl(var(--background))] text-foreground border border-[hsl(var(--border))]"
                  : "text-muted-foreground hover:text-foreground",
              ].join(" ")}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Step1 = ({ formData, updateField, fieldBg }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    <div className="space-y-3">
      <StepTitle>Name</StepTitle>
      <Helper>Enter your business name or your full name if you're building a personal brand.</Helper>
      <Input
        value={formData.name}
        onChange={(e) => updateField("name", e.target.value)}
        placeholder="Your business or personal name"
        className="
          h-[52px]
          border-[hsl(var(--border))]
          text-foreground
          placeholder:text-muted-foreground
          focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-0
        "
        style={{ backgroundColor: fieldBg }}
      />
    </div>

    <div className="space-y-3">
      <Label>Project type</Label>
      <Segmented
        value={formData.projectType}
        onChange={(v) => updateField("projectType", v as FormData["projectType"])}
        options={[
          { label: "New website", value: "new" },
          { label: "Redesign", value: "redesign" },
        ]}
      />
    </div>

    {formData.projectType === "redesign" && (
      <div className="space-y-3 animate-fade-in">
        <Label>Website URL</Label>
        <Input
          type="url"
          value={formData.websiteUrl}
          onChange={(e) => updateField("websiteUrl", e.target.value)}
          placeholder="https://yourwebsite.com"
          className="
            h-[52px]
            border-[hsl(var(--border))]
            text-foreground
            placeholder:text-muted-foreground
            focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-0
          "
          style={{ backgroundColor: fieldBg }}
        />
      </div>
    )}
  </div>
);

const Step2 = ({ formData, updateField, fieldBg }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    <div className="space-y-3">
      <StepTitle>What does your business do?</StepTitle>
      <Helper>Describe what you offer, who it’s for, and what your website should clearly communicate.</Helper>
      <Textarea
        value={formData.businessDescription}
        onChange={(e) => updateField("businessDescription", e.target.value)}
        placeholder="Explain who you help, what you offer, and the main outcome customers get."
        className="
          resize-none
          min-h-[140px] md:min-h-[160px]
          border-[hsl(var(--border))]
          text-foreground
          placeholder:text-muted-foreground
          focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-0
        "
        style={{ backgroundColor: fieldBg }}
      />
    </div>

    <div className="space-y-3">
      <Label>Website structure (optional)</Label>
      <Segmented
        value={formData.websiteStructure}
        onChange={(v) => updateField("websiteStructure", v as FormData["websiteStructure"])}
        options={[
          { label: "Landing Page", value: "landing" },
          { label: "Multi-page website", value: "multipage" },
        ]}
      />
    </div>
  </div>
);

const Step3 = ({ formData, updateField, toggleFeature, selectedTint, fieldBg }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    <div className="space-y-3">
      <StepTitle>Website features</StepTitle>

      {/* Features chips as 2x2 grid (LOCKED #7) */}
      <div className="grid grid-cols-2 gap-3">
        {featureOptions.map((opt) => {
          const active = formData.features.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleFeature?.(opt.value)}
              aria-pressed={active}
              className="h-11 rounded-xl border text-[14px] font-medium transition-colors hover:bg-[hsl(var(--secondary))]"
              style={{
                borderColor: active ? "rgb(0,122,255)" : "hsl(var(--border))",
                backgroundColor: active ? selectedTint : fieldBg,
                color: "hsl(var(--foreground))",
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>

    <div className="space-y-3">
      <Label>Other (optional)</Label>
      <Helper>Add anything not listed (gallery, embedded video, custom sections, integrations, etc.).</Helper>
      <Textarea
        value={formData.otherFeatures}
        onChange={(e) => updateField("otherFeatures", e.target.value)}
        placeholder="Type any specific feature you need…"
        className="
          resize-none
          min-h-[100px] md:min-h-[120px]
          border-[hsl(var(--border))]
          text-foreground
          placeholder:text-muted-foreground
          focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-0
        "
        style={{ backgroundColor: fieldBg }}
      />
    </div>

    <div className="space-y-3">
      <Label>Content availability</Label>
      <Segmented
        value={formData.contentAvailability}
        onChange={(v) => updateField("contentAvailability", v)}
        options={CONTENT_AVAILABILITY_OPTIONS}
      />
    </div>
  </div>
);

const Step4 = ({ formData, updateField, fieldBg }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    <div className="space-y-3">
      <StepTitle>Target audience</StepTitle>
      <Helper>Who is this website for, and what matters most to them?</Helper>
      <Textarea
        value={formData.idealCustomer}
        onChange={(e) => updateField("idealCustomer", e.target.value)}
        placeholder="Describe your ideal visitor, their context, and what would convince them."
        className="
          resize-none
          min-h-[160px] md:min-h-[180px]
          border-[hsl(var(--border))]
          text-foreground
          placeholder:text-muted-foreground
          focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-0
        "
        style={{ backgroundColor: fieldBg }}
      />
    </div>

    <div className="space-y-3">
      <Label>Reference website (optional)</Label>
      <Helper>Share a link you like. This is for style direction only.</Helper>
      <Input
        type="url"
        value={formData.referenceUrl}
        onChange={(e) => updateField("referenceUrl", e.target.value)}
        placeholder="https://example.com"
        className="
          h-[52px]
          border-[hsl(var(--border))]
          text-foreground
          placeholder:text-muted-foreground
          focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-0
        "
        style={{ backgroundColor: fieldBg }}
      />
    </div>
  </div>
);

const Step5 = ({ formData, updateField, fieldBg }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    <div className="space-y-3">
      <StepTitle>Additional notes (optional)</StepTitle>
      <Textarea
        value={formData.additionalNotes}
        onChange={(e) => updateField("additionalNotes", e.target.value)}
        placeholder="Any extra context, constraints, or ideas…"
        className="
          resize-none
          min-h-[200px] md:min-h-[240px]
          border-[hsl(var(--border))]
          text-foreground
          placeholder:text-muted-foreground
          focus-visible:ring-2 focus-visible:ring-[hsl(var(--primary))] focus-visible:ring-offset-0
        "
        style={{ backgroundColor: fieldBg }}
      />
      <Helper>Ready to generate your website plan! Click the button below to start the AI analysis.</Helper>
    </div>
  </div>
);

export default MultiStepForm;
