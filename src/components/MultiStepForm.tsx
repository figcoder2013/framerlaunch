import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { buildWizardPayload, type ServiceType } from "@/lib/wizardPayloadMapper";

const TOTAL_STEPS = 5;

type FormData = {
  name: string;

  /**
   * Compatibility fields (hidden from UI).
   * Keep for backend stability.
   */
  projectType: "new" | "redesign";
  websiteUrl: string;

  /**
   * New business-intent signal (user-facing).
   */
  serviceTypes: ServiceType[];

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
 * UI labels are short, but values MUST stay the same.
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

    // Compatibility defaults (hidden in UI)
    projectType: "new",
    websiteUrl: "",

    // New user-facing intent (no default selection)
    serviceTypes: [],

    businessDescription: "",
    websiteStructure: "landing",
    features: [],
    otherFeatures: "",
    contentAvailability: "",
    idealCustomer: "",
    referenceUrl: "",
    additionalNotes: "",
  });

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

  const toggleServiceType = (type: ServiceType) => {
    setFormData((prev) => ({
      ...prev,
      serviceTypes: prev.serviceTypes.includes(type)
        ? prev.serviceTypes.filter((t) => t !== type)
        : [...prev.serviceTypes, type],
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

    // Build backend-safe payload (compatibility + new signal)
    const wizardPayload = buildWizardPayload(formData);

    // Persist wizard_data that backend expects (including serviceTypes)
    localStorage.setItem("wizard_data", JSON.stringify(wizardPayload));

    try {
      await supabase.functions.invoke("generate-preview", {
        body: {
          lead_id: leadId,
          wizard_data: wizardPayload,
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
        if (!formData.serviceTypes || formData.serviceTypes.length < 1) return false;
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
        className="rounded-[20px] overflow-hidden"
        style={{
          background: "var(--wiz-surface)",
          border: "1px solid var(--wiz-border)",
          boxShadow: "var(--wiz-shadow)",
        }}
      >
        <div className="flex flex-col h-[clamp(520px,70svh,700px)] md:h-[clamp(520px,72svh,740px)]">
          {/* Header */}
          <div className="flex-shrink-0" style={{ background: "var(--wiz-surface)" }}>
            <div className="px-5 md:px-10 pt-5 md:pt-8">
              <div className="fl-wiz-kicker text-center text-[14px] leading-[20px] font-medium">
                ✦ AI-generated • Free • No commitment
              </div>

              <div className="mt-3 md:mt-4 flex items-center justify-between">
                <span className="text-[14px] leading-[20px] font-medium" style={{ color: "var(--wiz-text)" }}>
                  Step {step} of {TOTAL_STEPS}
                </span>
                <span className="text-[14px] leading-[20px] font-normal" style={{ color: "var(--wiz-muted)" }}>
                  {progressLabel}
                </span>
              </div>

              <div className="mt-3">
                <div className="h-1 rounded-full overflow-hidden" style={{ background: "var(--wiz-track)" }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${progressValue}%`,
                      background: "hsl(var(--primary))",
                      transition: "width 240ms cubic-bezier(0.4,0,0.2,1)",
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 md:mt-6 mx-5 md:mx-10" style={{ borderBottom: "1px solid var(--wiz-divider)" }} />
          </div>

          {/* Body */}
          <div
            className="flex-1 overflow-y-auto px-5 md:px-10 py-5 md:py-8 wiz-scroll"
            style={{ background: "var(--wiz-surface-2)" }}
          >
            {step === 1 && (
              <Step1 formData={formData} updateField={updateField} toggleServiceType={toggleServiceType} />
            )}
            {step === 2 && <Step2 formData={formData} updateField={updateField} />}
            {step === 3 && <Step3 formData={formData} updateField={updateField} toggleFeature={toggleFeature} />}
            {step === 4 && <Step4 formData={formData} updateField={updateField} />}
            {step === 5 && <Step5 formData={formData} updateField={updateField} />}
          </div>

          {/* Footer */}
          <div className="flex-shrink-0" style={{ background: "var(--wiz-surface)" }}>
            <div className="mx-5 md:mx-10" style={{ borderTop: "1px solid var(--wiz-divider)" }} />

            <div className="px-5 md:px-10 py-3 md:py-4 flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={prevStep}
                  className="text-[14px] font-medium transition-colors"
                  style={{ color: "var(--wiz-muted)" }}
                  onMouseEnter={(e) => ((e.currentTarget.style.color as any) = "var(--wiz-text)")}
                  onMouseLeave={(e) => ((e.currentTarget.style.color as any) = "var(--wiz-muted)")}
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
                    wiz-primary-btn
                    inline-flex items-center justify-center
                    h-12 px-6
                    rounded-full
                    text-[16px] font-medium
                    disabled:opacity-40 disabled:cursor-not-allowed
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
                    wiz-primary-btn
                    inline-flex items-center justify-center
                    h-12 px-6
                    rounded-full
                    text-[16px] font-medium
                    disabled:opacity-60 disabled:cursor-not-allowed
                  "
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating…
                    </>
                  ) : (
                    "Generate my plan"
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
};

const Label = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[14px] leading-[20px] font-medium" style={{ color: "var(--wiz-text)" }}>
    {children}
  </div>
);

const Helper = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[14px] leading-[20px] font-normal" style={{ color: "var(--wiz-muted)" }}>
    {children}
  </div>
);

const StepTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[18px] leading-[24px] font-semibold" style={{ color: "var(--wiz-text)" }}>
    {children}
  </div>
);

/**
 * Single-source focus style:
 * - No ring
 * - No double border
 * - Apple-like 1px outline
 */
const focusOutline =
  "outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#007AFF] focus-visible:outline-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0";

/**
 * Inputs/Textareas:
 * - No border class
 * - Add subtle 1px hairline via inset shadow (blue-led)
 * - Keep existing radius
 */
const inputHairline = "inset 0 0 0 1px var(--wiz-divider)";

const WizInput = (props: React.ComponentProps<typeof Input>) => (
  <Input
    {...props}
    className={[
      "h-[52px] border-0 shadow-none",
      "text-[14px] font-normal",
      "placeholder:opacity-100",
      "ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0",
      focusOutline,
      props.className || "",
    ].join(" ")}
    style={{
      backgroundColor: "var(--wiz-input-bg)",
      color: "var(--wiz-text)",
      boxShadow: inputHairline,
      ...(props.style || {}),
    }}
  />
);

const WizTextarea = (props: React.ComponentProps<typeof Textarea>) => (
  <Textarea
    {...props}
    className={[
      "border-0 shadow-none resize-none",
      "text-[14px] font-normal",
      "placeholder:opacity-100",
      "ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0",
      focusOutline,
      props.className || "",
    ].join(" ")}
    style={{
      backgroundColor: "var(--wiz-input-bg)",
      color: "var(--wiz-text)",
      boxShadow: inputHairline,
      ...(props.style || {}),
    }}
  />
);

const MultiChoicePills = ({
  selected,
  onToggle,
  options,
}: {
  selected: string[];
  onToggle: (v: string) => void;
  options: Array<{ label: string; value: string }>;
}) => {
  return (
    <div
      className="p-2 rounded-full"
      style={{
        background: "var(--wiz-input-bg)",
        border: "1px solid var(--wiz-divider)",
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        {options.map((opt) => {
          const active = selected.includes(opt.value);

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onToggle(opt.value)}
              aria-pressed={active}
              className={`wiz-interactive h-12 rounded-full text-[14px] font-medium ${focusOutline}`}
              style={{
                background: active ? "hsl(var(--primary))" : "var(--wiz-unselected-soft)",
                color: active ? "hsl(var(--primary-foreground))" : "var(--wiz-text)",
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.background = "var(--wiz-hover)";
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.background = "var(--wiz-unselected-soft)";
              }}
              onMouseDown={(e) => {
                if (!active) e.currentTarget.style.background = "var(--wiz-pressed)";
              }}
              onMouseUp={(e) => {
                if (!active) e.currentTarget.style.background = "var(--wiz-hover)";
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Segmented = ({
  value,
  options,
  onChange,
  softUnselected = false,
  stackOnMobile = false,
  fixedHeight48 = false,
}: {
  value: string;
  options: Array<{ label: string; value: string }>;
  onChange: (v: string) => void;
  softUnselected?: boolean;
  stackOnMobile?: boolean;
  fixedHeight48?: boolean;
}) => {
  const isThree = options.length === 3;

  const gridClass = (() => {
    if (!isThree) return "grid-cols-2";
    if (stackOnMobile) return "grid-cols-1 sm:grid-cols-3";
    return "grid-cols-3";
  })();

  const baseUnselectedBg = softUnselected ? "var(--wiz-unselected-soft)" : "var(--wiz-surface)";

  const trackClass = fixedHeight48 ? "h-12" : "h-auto";
  const gridExtra = fixedHeight48 ? "h-full" : "";
  const btnHeightClass = fixedHeight48 ? "h-full" : "h-11 sm:h-8";

  // ✅ FIX: On mobile (stacked vertical), rounded-full makes a huge “oval container”.
  // We keep rounded-full on sm+ (horizontal), but use rounded-2xl on mobile.
  const radiusClass = stackOnMobile ? "rounded-2xl sm:rounded-full" : "rounded-full";

  return (
    <div
      className={`${trackClass} p-2 ${radiusClass}`}
      style={{
        background: "var(--wiz-input-bg)",
        border: "1px solid var(--wiz-divider)",
      }}
    >
      <div className={`grid gap-3 ${gridClass} ${gridExtra}`}>
        {options.map((opt) => {
          const active = value === opt.value;

          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`wiz-interactive ${btnHeightClass} rounded-full text-[14px] font-medium ${focusOutline}`}
              style={{
                background: active ? "hsl(var(--primary))" : baseUnselectedBg,
                color: active ? "hsl(var(--primary-foreground))" : "var(--wiz-text)",
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.background = "var(--wiz-hover)";
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.background = baseUnselectedBg;
              }}
              onMouseDown={(e) => {
                if (!active) e.currentTarget.style.background = "var(--wiz-pressed)";
              }}
              onMouseUp={(e) => {
                if (!active) e.currentTarget.style.background = "var(--wiz-hover)";
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

const Step1 = ({
  formData,
  updateField,
  toggleServiceType,
}: StepProps & {
  toggleServiceType: (type: ServiceType) => void;
}) => (
  <div className="space-y-6 fl-step-in">
    <div className="space-y-3">
      <StepTitle>Your name or brand name</StepTitle>
      <Helper>Enter your business name, or your full name if this is a personal brand.</Helper>
      <WizInput
        value={formData.name}
        onChange={(e) => updateField("name", e.target.value)}
        placeholder="Business name or your full name"
      />
    </div>

    <div className="space-y-3">
      <Label>What would you like to create?</Label>
      <Helper>Choose what you need for a new project or an existing website.</Helper>

      <MultiChoicePills
        selected={formData.serviceTypes}
        onToggle={(v) => toggleServiceType(v as ServiceType)}
        options={[
          { label: "New Website", value: "website" },
          { label: "UI/UX Design", value: "design" },
        ]}
      />

      {!formData.serviceTypes.length ? (
        <div className="text-[13px] leading-[18px] font-normal" style={{ color: "var(--wiz-muted)" }}>
          Select at least one service to continue.
        </div>
      ) : null}
    </div>
  </div>
);

const Step2 = ({ formData, updateField }: StepProps) => (
  <div className="space-y-6 fl-step-in">
    <div className="space-y-3">
      <StepTitle>What should your website or design present?</StepTitle>
      <Helper>Describe what should be presented clearly and the main value it should highlight.</Helper>
      <WizTextarea
        value={formData.businessDescription}
        onChange={(e) => updateField("businessDescription", e.target.value)}
        placeholder="Main offer, key message, and what should feel clear at first glance."
        className="min-h-[140px] md:min-h-[160px]"
      />
    </div>

    <div className="space-y-3">
      <Label>Website structure (optional)</Label>
      <Helper>Choose the structure that fits your project best.</Helper>
      <Segmented
        value={formData.websiteStructure}
        onChange={(v) => updateField("websiteStructure", v as FormData["websiteStructure"])}
        softUnselected
        fixedHeight48
        options={[
          { label: "Landing Page", value: "landing" },
          { label: "Multi-page", value: "multipage" },
        ]}
      />
    </div>
  </div>
);

const Step3 = ({
  formData,
  updateField,
  toggleFeature,
}: StepProps & {
  toggleFeature: (featureValue: string) => void;
}) => (
  <div className="space-y-6 fl-step-in">
    <div className="space-y-3">
      <StepTitle>What should be included?</StepTitle>
      <Helper>Select the features or sections your website should include.</Helper>

      <div className="grid grid-cols-2 gap-3">
        {featureOptions.map((opt) => {
          const active = formData.features.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggleFeature(opt.value)}
              aria-pressed={active}
              className={`wiz-interactive h-11 rounded-xl border text-[14px] font-medium ${focusOutline}`}
              style={{
                borderColor: active ? "#007AFF" : "var(--wiz-divider)",
                background: active ? "var(--wiz-selected-tint)" : "var(--wiz-surface)",
                color: "var(--wiz-text)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = active ? "var(--wiz-selected-tint-hover)" : "var(--wiz-hover)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = active ? "var(--wiz-selected-tint)" : "var(--wiz-surface)";
              }}
              onMouseDown={(e) => {
                e.currentTarget.style.background = active ? "var(--wiz-selected-tint-pressed)" : "var(--wiz-pressed)";
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.background = active ? "var(--wiz-selected-tint-hover)" : "var(--wiz-hover)";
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
      <Helper>Add any feature, section, or integration not already listed above.</Helper>
      <WizTextarea
        value={formData.otherFeatures}
        onChange={(e) => updateField("otherFeatures", e.target.value)}
        placeholder="Anything else you want to include"
        className="min-h-[100px] md:min-h-[120px]"
      />
    </div>

    <div className="space-y-3">
      <Label>Content availability</Label>
      <Helper>This helps us understand whether your content is ready, partial, or still needs to be created.</Helper>
      <Segmented
        value={formData.contentAvailability}
        onChange={(v) => updateField("contentAvailability", v)}
        softUnselected
        stackOnMobile
        options={CONTENT_AVAILABILITY_OPTIONS}
      />
    </div>
  </div>
);

const Step4 = ({ formData, updateField }: StepProps) => (
  <div className="space-y-6 fl-step-in">
    <div className="space-y-3">
      <StepTitle>Who is this for?</StepTitle>
      <Helper>Describe the people this should speak to and what matters most to them.</Helper>
      <WizTextarea
        value={formData.idealCustomer}
        onChange={(e) => updateField("idealCustomer", e.target.value)}
        placeholder="Who they are, what they care about, and what they should immediately recognize."
        className="min-h-[160px] md:min-h-[180px]"
      />
    </div>

    <div className="space-y-3">
      <Label>Reference website (optional)</Label>
      <Helper>Share a reference that reflects the style or direction you have in mind.</Helper>
      <WizInput
        type="url"
        value={formData.referenceUrl}
        onChange={(e) => updateField("referenceUrl", e.target.value)}
        placeholder="https://example.com"
      />
    </div>
  </div>
);

const Step5 = ({ formData, updateField }: StepProps) => (
  <div className="space-y-6 fl-step-in">
    <div className="space-y-3">
      <StepTitle>Anything else we should know?</StepTitle>
      <Helper>Share any final context, priorities, constraints, or ideas that should be considered.</Helper>

      <WizTextarea
        value={formData.additionalNotes}
        onChange={(e) => updateField("additionalNotes", e.target.value)}
        placeholder="Anything important we should keep in mind before generating your plan."
        className="min-h-[200px] md:min-h-[240px]"
      />

      <Helper>Everything looks good. Your AI-generated plan is ready when you are.</Helper>
    </div>
  </div>
);

export default MultiStepForm;
