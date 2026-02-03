import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Circle, Loader2 } from "lucide-react";

type ItemState = "next" | "processing" | "done";

const processingItems = [
  "Understanding your business & goals",
  "Mapping the ideal page structure",
  "Selecting features and content needs",
  "Drafting your personalized website plan",
];

const Analysis = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= processingItems.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 2500);

    // Redirect after exactly 10 seconds, include lead_id in URL
    const redirectTimeout = setTimeout(() => {
      const leadId = localStorage.getItem("preview_lead_id");
      navigate(leadId ? `/preview?lead=${leadId}` : "/preview");
    }, 10000);

    return () => {
      clearInterval(interval);
      clearTimeout(redirectTimeout);
    };
  }, [navigate]);

  const getItemState = (index: number): ItemState => {
    if (index < currentStep) return "done";
    if (index === currentStep) return "processing";
    return "next";
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-background flex items-center justify-center">
      <div className="flex flex-col items-center text-center px-6 max-w-md">
        {/* Brand */}
        <span className="text-primary font-semibold text-lg mb-8">
          FramerLaunch
        </span>

        {/* Title */}
        <h2 className="text-2xl md:text-3xl font-semibold text-foreground mb-10">
          Generating your website plan…
        </h2>

        {/* Processing List */}
        <div className="space-y-4 w-full mb-10">
          {processingItems.map((item, index) => {
            const state = getItemState(index);
            return (
              <div
                key={index}
                className={`flex items-center gap-3 transition-all duration-500 ${
                  state === "next" ? "opacity-40" : "opacity-100"
                }`}
              >
                <div className="w-6 h-6 flex items-center justify-center">
                  {state === "done" && (
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center animate-fade-in">
                      <Check className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                  {state === "processing" && (
                    <Loader2 className="w-6 h-6 text-primary animate-spin" />
                  )}
                  {state === "next" && (
                    <Circle className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <span
                  className={`text-left text-sm md:text-base transition-colors duration-300 ${
                    state === "done"
                      ? "text-foreground"
                      : state === "processing"
                      ? "text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  {item}
                </span>
              </div>
            );
          })}
        </div>

        {/* Reassurance Text */}
        <p className="text-sm text-muted-foreground">
          This usually takes a few seconds.
        </p>
      </div>
    </div>
  );
};

export default Analysis;
