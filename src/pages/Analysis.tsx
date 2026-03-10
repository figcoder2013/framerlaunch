import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Circle, Loader2 } from "lucide-react";

type ItemState = "next" | "processing" | "done";

const processingItems = [
  "Understanding your business & goals",
  "Mapping the ideal page structure",
  "Identifying the right features and tools",
  "Analyzing your target audience",
  "Structuring your content approach",
  "Drafting your personalized plan",
];

const Analysis = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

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

    const redirectTimeout = setTimeout(() => {
      const leadId = localStorage.getItem("preview_lead_id");
      navigate(leadId ? `/preview?lead=${leadId}` : "/preview");
    }, 15000);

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

  const logoFilter = isDark ? "brightness(0) invert(1)" : "brightness(0) opacity(0.82)";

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

      {/* Content */}
      <div className="flex-1 flex items-center justify-center" style={{ background: "var(--wiz-surface-2)" }}>
        <div className="flex flex-col items-center text-center px-6 max-w-md w-full">
          {/* H2 */}
          <h2 className="text-2xl md:text-3xl font-semibold mb-10" style={{ color: "var(--wiz-text)" }}>
            Generating your plan…
          </h2>

          {/* Processing List */}
          <div className="space-y-6 w-full mb-10">
            {processingItems.map((item, index) => {
              const state = getItemState(index);
              return (
                <div
                  key={index}
                  className="flex items-center gap-3 transition-all duration-500"
                  style={{ opacity: state === "next" ? 0.35 : 1 }}
                >
                  <div className="w-6 h-6 flex-shrink-0 flex items-center justify-center">
                    {state === "done" && (
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center"
                        style={{ background: "hsl(var(--primary))" }}
                      >
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}
                    {state === "processing" && (
                      <Loader2 className="w-6 h-6 animate-spin" style={{ color: "hsl(var(--primary))" }} />
                    )}
                    {state === "next" && <Circle className="w-6 h-6" style={{ color: "var(--wiz-muted)" }} />}
                  </div>
                  <span
                    className="text-left text-[15px] md:text-[16px] leading-[24px] transition-colors duration-300"
                    style={{
                      color: state === "next" ? "var(--wiz-muted)" : "var(--wiz-text)",
                    }}
                  >
                    {item}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Reassurance */}
          <p className="text-[14px]" style={{ color: "var(--wiz-muted)" }}>
            This usually takes a few seconds.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Analysis;
