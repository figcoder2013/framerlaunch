import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

const steps = [
  {
    title: "Choose your goal",
    subtext: "Select Website, UI/UX, or both. We’ll tailor the plan to your exact scope.",
    bullets: ["Website only, design only, or both", "A plan matched to your scope", "Clear focus from the start"],
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "Tell us what matters",
    subtext: "Short answers are enough. The questions are designed to extract what matters.",
    bullets: ["Guided questions, no guesswork", "Detail where it counts", "Clarity in, clarity out"],
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "Get clarity in under a minute",
    subtext: "A clear plan, key priorities, and practical guidance on what to avoid when building.",
    bullets: ["Clear priorities and next steps", "Practical guidance you can use", "Common pitfalls called out"],
    image: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "A website with a clear path",
    subtext: "We turn your message into a clear flow, so visitors know what to do next.",
    bullets: ["A structure that guides visitors", "The right message in the right order", "Built to drive action"],
    image: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "Move from plan to launch",
    subtext: "If you want it done end-to-end, you can contact me to build it from this plan.",
    bullets: ["Use the plan as-is", "Or hand it off for implementation", "Built with speed and quality in mind"],
    image: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
  },
];

const HowItWorks = () => {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = stepRefs.current.findIndex((ref) => ref === entry.target);
          if (index !== -1) setActiveStep(index);
        });
      },
      {
        root: null,
        rootMargin: "-40% 0px -40% 0px",
        threshold: 0,
      },
    );

    stepRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  // Layer feel (v1 defaults; easy to tweak after you see it live)
  const STICKY_BASE_TOP = 96; // px
  const LAYER_OFFSET = 16; // px
  const CARD_RADIUS = 24; // px

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="
        py-20 md:py-32
        bg-[#F6F9FF] dark:bg-[#050117]
      "
    >
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Header */}
        <div className="text-center mb-16 md:mb-16">
          <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">How it works</h2>

          {/* Spacer to preserve the original section height/landing position without adding copy */}
          <div aria-hidden="true" className="h-6 md:h-7" />
        </div>

        {/* Sticky stage */}
        <div className="relative">
          {steps.map((step, index) => {
            const isActive = activeStep === index;

            return (
              <div key={index} ref={(el) => (stepRefs.current[index] = el)} className="mb-16 md:mb-20">
                <div
                  className="
                    md:sticky
                    transition-[transform,box-shadow,border-color,background-color]
                    duration-300
                  "
                  style={{
                    top: `${STICKY_BASE_TOP + index * LAYER_OFFSET}px`,
                  }}
                >
                  <div
                    className="
                      w-full
                      overflow-hidden
                    "
                    style={{
                      borderRadius: CARD_RADIUS,
                      background: "var(--wiz-surface)",
                      border: isActive ? "1px solid rgba(0,122,255,0.28)" : "1px solid var(--wiz-divider)",
                      boxShadow: isActive ? "0 26px 80px rgba(0,0,0,0.30)" : "var(--wiz-shadow)",
                      transform: isActive ? "translate3d(0,0,0)" : "translate3d(0,0,0)",
                    }}
                  >
                    <div className="p-5 sm:p-6 md:p-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 items-start">
                        {/* Image */}
                        <div className="md:order-2">
                          <div
                            className="overflow-hidden"
                            style={{
                              borderRadius: 18,
                              background: "var(--wiz-surface-2)",
                              border: "1px solid var(--wiz-divider)",
                            }}
                          >
                            <img
                              src={step.image}
                              alt={step.title}
                              className="w-full object-cover"
                              style={{ aspectRatio: "4 / 3" }}
                              loading="lazy"
                            />
                          </div>
                        </div>

                        {/* Text */}
                        <div className="md:order-1">
                          <h3 className="text-[20px] sm:text-[22px] md:text-[24px] leading-[28px] font-semibold tracking-[-0.01em] text-foreground">
                            {step.title}
                          </h3>

                          <p className="mt-2 text-[15px] sm:text-[16px] leading-[24px] text-muted-foreground">
                            {step.subtext}
                          </p>

                          <ul className="mt-5 space-y-3">
                            {step.bullets.map((bullet, bulletIndex) => (
                              <li key={bulletIndex} className="flex items-start gap-3">
                                <Check className="w-4 h-4 mt-[3px]" style={{ color: "hsl(var(--primary))" }} />
                                <span className="text-[15px] leading-[22px] text-foreground">{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* subtle “layer” hint */}
                  <div
                    aria-hidden="true"
                    className="hidden md:block"
                    style={{
                      height: 14,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* CTA (UI only; behavior kept minimal) */}
        <div className="mt-6 md:mt-10 flex justify-center">
          <button
            type="button"
            className="
              inline-flex items-center justify-center
              h-12 px-7
              rounded-full
              text-[16px] font-medium
              text-white
              bg-[hsl(var(--primary))]
              hover:opacity-90 active:opacity-80
              transition-opacity
            "
            onClick={() => {
              // Task for later: if you want, we can scroll to a specific wizard anchor.
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            Get my plan
          </button>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
