import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Check } from "lucide-react";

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

const featureOptions = [
  "Booking",
  "Product or service showcase",
  "Google Maps",
  "Blog or educational content",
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

  const updateField = <K extends keyof FormData>(field: K, value: FormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const toggleFeature = (feature: string) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter((f) => f !== feature)
        : [...prev.features, feature],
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
    
    // Reuse existing lead_id or generate new one
    let leadId = localStorage.getItem("preview_lead_id");
    if (!leadId) {
      leadId = crypto.randomUUID();
      localStorage.setItem("preview_lead_id", leadId);
    }
    
    // Store wizard data for fallback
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
      // Continue anyway - graceful degradation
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

  return (
    <div id="hero-form" className="w-full max-w-2xl mx-auto bg-form-surface rounded-2xl shadow-2xl p-6 md:p-10">
      {/* Progress Indicator */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm font-medium text-form-foreground">
            Step {step} of {TOTAL_STEPS}
          </span>
          <span className="text-sm text-form-muted">{Math.round(progressValue)}% complete</span>
        </div>
        <Progress value={progressValue} className="h-2 bg-form-border [&>div]:bg-primary" />
      </div>

      {/* Step Content */}
      <div className="min-h-[320px] md:min-h-[360px]">
        {step === 1 && <Step1 formData={formData} updateField={updateField} />}
        {step === 2 && <Step2 formData={formData} updateField={updateField} />}
        {step === 3 && <Step3 formData={formData} updateField={updateField} toggleFeature={toggleFeature} />}
        {step === 4 && <Step4 formData={formData} updateField={updateField} />}
        {step === 5 && <Step5 formData={formData} updateField={updateField} />}
      </div>

      {/* Navigation */}
      <div className="mt-8 flex items-center justify-between">
        {step > 1 ? (
          <button
            onClick={prevStep}
            className="text-sm text-form-muted hover:text-form-foreground transition-colors"
          >
            ← Previous step
          </button>
        ) : (
          <div />
        )}

        {step < TOTAL_STEPS ? (
          <Button
            onClick={nextStep}
            disabled={!canProceed()}
            className={`bg-primary text-primary-foreground hover:bg-primary/90 ${step === 1 ? "mx-auto" : ""}`}
          >
            Next step
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              "Generate my website plan"
            )}
          </Button>
        )}
      </div>
    </div>
  );
};
// Step Components
type StepProps = {
  formData: FormData;
  updateField: <K extends keyof FormData>(field: K, value: FormData[K]) => void;
  toggleFeature?: (feature: string) => void;
};

const Step1 = ({ formData, updateField }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    {/* Name Field */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Name</h3>
      <p className="text-sm text-form-muted">
        Enter your business name or your full name if you're building a personal brand.
      </p>
      <Input
        value={formData.name}
        onChange={(e) => updateField("name", e.target.value)}
        placeholder="Your business or personal name"
        className="bg-white border-form-border text-form-foreground placeholder:text-form-muted focus:ring-primary"
      />
    </div>

    {/* Project Type Toggle */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">What are we working on?</h3>
      <p className="text-sm text-form-muted">
        This helps us understand whether we're improving an existing website or starting from scratch.
      </p>
      <div className="flex gap-2 p-1 bg-form-border/30 rounded-lg">
        <button
          onClick={() => updateField("projectType", "new")}
          className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
            formData.projectType === "new"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-form-muted hover:text-form-foreground"
          }`}
        >
          New website
        </button>
        <button
          onClick={() => updateField("projectType", "redesign")}
          className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
            formData.projectType === "redesign"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-form-muted hover:text-form-foreground"
          }`}
        >
          Redesign my website
        </button>
      </div>
    </div>

    {/* Conditional URL Field */}
    {formData.projectType === "redesign" && (
      <div className="space-y-2 animate-fade-in">
        <h3 className="text-lg font-semibold text-form-foreground">Website URL</h3>
        <Input
          type="url"
          value={formData.websiteUrl}
          onChange={(e) => updateField("websiteUrl", e.target.value)}
          placeholder="https://yourwebsite.com"
          className="bg-white border-form-border text-form-foreground placeholder:text-form-muted focus:ring-primary"
        />
      </div>
    )}
  </div>
);

const Step2 = ({ formData, updateField }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    {/* Business Description */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">What does your business do?</h3>
      <p className="text-sm text-form-muted">
        Describe your business in detail so we can generate a more accurate and relevant website plan.
      </p>
      <Textarea
        value={formData.businessDescription}
        onChange={(e) => updateField("businessDescription", e.target.value)}
        placeholder="Briefly explain who you help, what you offer, and what your website should clearly communicate to visitors."
        className="min-h-[120px] bg-white border-form-border text-form-foreground placeholder:text-form-muted focus:ring-primary resize-none"
      />
    </div>

    {/* Website Structure Toggle */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Website structure</h3>
      <div className="flex gap-2 p-1 bg-form-border/30 rounded-lg">
        <button
          onClick={() => updateField("websiteStructure", "landing")}
          className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
            formData.websiteStructure === "landing"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-form-muted hover:text-form-foreground"
          }`}
        >
          Landing page
        </button>
        <button
          onClick={() => updateField("websiteStructure", "multipage")}
          className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all ${
            formData.websiteStructure === "multipage"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-form-muted hover:text-form-foreground"
          }`}
        >
          Multi-page website
        </button>
      </div>
    </div>
  </div>
);

const Step3 = ({ formData, updateField, toggleFeature }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    {/* Feature Tiles */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Website features</h3>
      <div className="grid grid-cols-2 gap-3">
        {featureOptions.map((feature) => (
          <button
            key={feature}
            onClick={() => toggleFeature?.(feature)}
            className={`p-4 rounded-lg border-2 text-left text-sm font-medium transition-all ${
              formData.features.includes(feature)
                ? "border-primary bg-primary/10 text-form-foreground"
                : "border-form-border bg-white text-form-muted hover:border-form-muted"
            }`}
          >
            <span className="flex items-center gap-2">
              {formData.features.includes(feature) && (
                <Check className="w-4 h-4 text-primary" />
              )}
              {feature}
            </span>
          </button>
        ))}
      </div>
    </div>

    {/* Other Features */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Other (optional)</h3>
      <Textarea
        value={formData.otherFeatures}
        onChange={(e) => updateField("otherFeatures", e.target.value)}
        placeholder="Any other features you need?"
        className="min-h-[60px] bg-white border-form-border text-form-foreground placeholder:text-form-muted focus:ring-primary resize-none"
      />
    </div>

    {/* Content Availability */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Content availability</h3>
      <p className="text-sm text-form-muted">
        This helps us understand how ready your project is and adjust the plan accordingly.
      </p>
      <RadioGroup
        value={formData.contentAvailability}
        onValueChange={(value) => updateField("contentAvailability", value)}
        className="space-y-2"
      >
        {[
          "Yes, I have text and visuals",
          "I have some content, but it needs improvement",
          "No, I'll need help with content",
        ].map((option) => (
          <label
            key={option}
            className="flex items-center gap-3 p-3 rounded-lg border border-form-border bg-white cursor-pointer hover:border-form-muted transition-colors"
          >
            <RadioGroupItem value={option} className="border-form-border text-primary" />
            <span className="text-sm text-form-foreground">{option}</span>
          </label>
        ))}
      </RadioGroup>
    </div>
  </div>
);

const Step4 = ({ formData, updateField }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    {/* Ideal Customer */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Ideal customer</h3>
      <p className="text-sm text-form-muted">
        Describe who your ideal visitor is and what motivates them to choose you.
      </p>
      <Textarea
        value={formData.idealCustomer}
        onChange={(e) => updateField("idealCustomer", e.target.value)}
        placeholder="Briefly describe your ideal customer and the main reason they would choose your business."
        className="min-h-[100px] bg-white border-form-border text-form-foreground placeholder:text-form-muted focus:ring-primary resize-none"
      />
    </div>

    {/* Reference URL */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Reference website (optional)</h3>
      <p className="text-sm text-form-muted">
        This link helps us understand your style and preferences.
      </p>
      <Input
        type="url"
        value={formData.referenceUrl}
        onChange={(e) => updateField("referenceUrl", e.target.value)}
        placeholder="https://example.com"
        className="bg-white border-form-border text-form-foreground placeholder:text-form-muted focus:ring-primary"
      />
    </div>
  </div>
);

const Step5 = ({ formData, updateField }: StepProps) => (
  <div className="space-y-6 animate-fade-in">
    {/* Additional Notes */}
    <div className="space-y-2">
      <h3 className="text-lg font-semibold text-form-foreground">Additional notes (optional)</h3>
      <p className="text-sm text-form-muted">
        Share any specific ideas, constraints, or details that weren't covered in the previous steps.
      </p>
      <Textarea
        value={formData.additionalNotes}
        onChange={(e) => updateField("additionalNotes", e.target.value)}
        placeholder="Any additional information you'd like to share..."
        className="min-h-[160px] bg-white border-form-border text-form-foreground placeholder:text-form-muted focus:ring-primary resize-none"
      />
    </div>

    <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
      <p className="text-sm text-form-foreground">
        Ready to generate your website plan! Click the button below to start the AI analysis.
      </p>
    </div>
  </div>
);

export default MultiStepForm;
