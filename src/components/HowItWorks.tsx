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

  // We observe “sentinel” rows (not the cards) so sticky stacking stays stable.
  const sentinelRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = sentinelRefs.current.findIndex((ref) => ref === entry.target);
          if (index !== -1) setActiveStep(index);
        });
      },
      {
        root: null,
        // Activate a step as its sentinel crosses the middle band of the viewport.
        rootMargin: "-45% 0px -45% 0px",
        threshold: 0,
      },
    );

    sentinelRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  // Layer feel (v1 defaults; easy to tweak)
  const STICKY_BASE_TOP = 96; // px, stage “pin” offset
  const LAYER_OFFSET = 16; // px, per-card vertical “step”
  const CARD_RADIUS = 24; // px

  // Stage sizing:
  // We create enough scroll space so each card can “arrive” and stack.
  // Desktop only; on mobile we fall back to normal flow.
  const CARD_VIEWPORT = 0.78; // ~78vh per step
  const STAGE_HEIGHT = `calc(${steps.length} * ${CARD_VIEWPORT} * 100vh)`;

  return (
    <section id="how-it-works" className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">How it works</h2>
          {/* Spacer to preserve original landing/height without adding copy */}
          <div aria-hidden="true" className="h-6 md:h-7" />
        </div>

        {/* =========================
            MOBILE / SMALL SCREENS
            ========================= */}
        <div className="md:hidden space-y-6">
          {steps.map((step, index) => (
            <div
              key={index}
              className="w-full overflow-hidden"
              style={{
                borderRadius: CARD_RADIUS,
                background: "var(--wiz-surface)",
                border: "1px solid var(--wiz-divider)",
                boxShadow: "var(--wiz-shadow)",
              }}
            >
              <div className="p-5">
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

                <h3 className="mt-5 text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-foreground">
                  {step.title}
                </h3>

                <p className="mt-2 text-[15px] leading-[24px] text-muted-foreground">{step.subtext}</p>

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
          ))}
        </div>

        {/* =========================
            DESKTOP / TABLET STAGE
            ========================= */}
        <div className="hidden md:block">
          <div className="relative" style={{ height: STAGE_HEIGHT }}>
            {/* Sticky “stage” where cards stack */}
            <div className="sticky" style={{ top: STICKY_BASE_TOP }}>
              <div className="relative">
                {steps.map((step, index) => {
                  const isActive = activeStep === index;
                  const z = 10 + index;

                  return (
                    <div
                      key={index}
                      className="absolute left-0 right-0"
                      style={{
                        top: index * LAYER_OFFSET,
                        zIndex: z,
                      }}
                    >
                      <div
                        className="w-full overflow-hidden transition-[border-color,box-shadow] duration-300"
                        style={{
                          borderRadius: CARD_RADIUS,
                          background: "var(--wiz-surface)",
                          border: isActive ? "1px solid rgba(0,122,255,0.30)" : "1px solid var(--wiz-divider)",
                          boxShadow: isActive ? "0 30px 90px rgba(0,0,0,0.35)" : "var(--wiz-shadow)",
                        }}
                      >
                        <div className="p-8">
                          <div className="grid grid-cols-2 gap-10 items-start">
                            {/* Text (left) */}
                            <div>
                              <h3 className="text-[24px] leading-[30px] font-semibold tracking-[-0.01em] text-foreground">
                                {step.title}
                              </h3>

                              <p className="mt-2 text-[16px] leading-[26px] text-muted-foreground">{step.subtext}</p>

                              <ul className="mt-6 space-y-3">
                                {step.bullets.map((bullet, bulletIndex) => (
                                  <li key={bulletIndex} className="flex items-start gap-3">
                                    <Check className="w-4 h-4 mt-[3px]" style={{ color: "hsl(var(--primary))" }} />
                                    <span className="text-[15px] leading-[22px] text-foreground">{bullet}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Image (right) */}
                            <div>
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
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sentinels drive which step is “active” while scrolling */}
            <div className="absolute inset-0 pointer-events-none">
              {steps.map((_, index) => (
                <div
                  key={index}
                  ref={(el) => (sentinelRefs.current[index] = el)}
                  className="w-full"
                  style={{
                    height: `calc(${CARD_VIEWPORT} * 100vh)`,
                  }}
                />
              ))}
            </div>
          </div>

          {/* CTA (UI only; scroll-to-top is acceptable for now) */}
          <div className="mt-10 flex justify-center">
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
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Get my plan
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
