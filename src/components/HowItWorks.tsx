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
  const sentinelRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the most “central” intersecting sentinel to avoid jitter.
        const visible = entries.filter((e) => e.isIntersecting);
        if (!visible.length) return;

        // Choose the entry closest to viewport center (simple heuristic).
        let bestIndex = activeStep;
        let bestDist = Number.POSITIVE_INFINITY;

        for (const entry of visible) {
          const idx = sentinelRefs.current.findIndex((r) => r === entry.target);
          if (idx === -1) continue;

          const rect = (entry.target as HTMLElement).getBoundingClientRect();
          const mid = rect.top + rect.height / 2;
          const dist = Math.abs(mid - window.innerHeight / 2);

          if (dist < bestDist) {
            bestDist = dist;
            bestIndex = idx;
          }
        }

        setActiveStep(bestIndex);
      },
      {
        root: null,
        // Activate a step as its sentinel crosses the central band.
        rootMargin: "-40% 0px -40% 0px",
        threshold: 0,
      },
    );

    sentinelRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =========================
  // Tunables (v1 defaults)
  // =========================
  const CARD_RADIUS = 24;
  const LAYER_OFFSET = 16; // px (visual step between stacked cards)

  // One scroll “slot” per step (desktop). Extra release slot ensures the CTA isn't covered.
  const SLOT_VH = 74; // feel free to tune after live
  const RELEASE_SLOTS = 1; // critical: lets sticky stage end before CTA

  // Sticky stage layout
  const STAGE_TOP = 0; // pin to true top of viewport
  const HEADER_PT = 18; // breathing space from top
  const HEADER_PB = 18; // space under H2 before cards
  const CARD_GAP_FROM_HEADER = 14;

  // Used to keep anchor landing clean if you later add scroll-margin-top in CSS.
  // For now: the pinned header itself creates the “top of section” feel.
  const HEADER_BLOCK_MIN_H = 72;

  const stageHeight = `calc((${steps.length} + ${RELEASE_SLOTS}) * ${SLOT_VH}vh)`;

  const cardBaseTop = HEADER_PT + HEADER_BLOCK_MIN_H + HEADER_PB + CARD_GAP_FROM_HEADER;

  return (
    <section id="how-it-works" className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* =========================
            MOBILE / SMALL SCREENS
            (no sticky stacking)
            ========================= */}
        <div className="md:hidden">
          <div className="text-center mb-16">
            <h2 className="fl-section-title text-3xl font-semibold tracking-[-0.02em]">How it works</h2>
            {/* Spacer keeps previous landing/height without adding copy */}
            <div aria-hidden="true" className="h-6" />
          </div>

          <div className="space-y-6">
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
        </div>

        {/* =========================
            DESKTOP / TABLET
            Single pinned stage + progressive reveal stack
            ========================= */}
        <div className="hidden md:block">
          <div className="relative" style={{ height: stageHeight }}>
            {/* Sentinels (drive which card is “arriving”) */}
            <div className="absolute inset-0 pointer-events-none">
              {steps.map((_, index) => (
                <div key={index} ref={(el) => (sentinelRefs.current[index] = el)} style={{ height: `${SLOT_VH}vh` }} />
              ))}
              {/* release spacer so the sticky stage ends before CTA */}
              <div style={{ height: `${SLOT_VH * RELEASE_SLOTS}vh` }} />
            </div>

            {/* Sticky stage */}
            <div
              className="sticky"
              style={{
                top: STAGE_TOP,
                zIndex: 50,
                background: "inherit",
              }}
            >
              {/* Header pinned inside the stage so it always stays visible */}
              <div
                className="text-center"
                style={{
                  paddingTop: HEADER_PT,
                  paddingBottom: HEADER_PB,
                }}
              >
                <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">How it works</h2>
                {/* Keep the same “header height feel” without intro paragraph */}
                <div aria-hidden="true" className="h-6 md:h-7" />
              </div>

              {/* Stack container */}
              <div className="relative" style={{ paddingTop: CARD_GAP_FROM_HEADER }}>
                <div className="relative">
                  {steps.map((step, index) => {
                    const isVisible = index <= activeStep;
                    const isActive = index === activeStep;

                    // Each card has its own layer position inside the stack
                    const layerY = index * LAYER_OFFSET;

                    return (
                      <div
                        key={index}
                        className="absolute left-0 right-0"
                        style={{
                          top: layerY,
                          zIndex: 10 + index,
                          // Cards never push each other because they're absolute in the same stack
                          transform: isVisible ? "translate3d(0,0,0)" : "translate3d(0,18px,0)",
                          opacity: isVisible ? 1 : 0,
                          transition: "opacity 240ms ease, transform 260ms cubic-bezier(0.22,1,0.36,1)",
                          pointerEvents: isVisible ? "auto" : "none",
                        }}
                      >
                        <div
                          className="w-full overflow-hidden"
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

                  {/* This invisible block gives the stack a stable height so the sticky stage layout is predictable */}
                  <div aria-hidden="true" style={{ height: `calc(560px + ${LAYER_OFFSET * (steps.length - 1)}px)` }} />
                </div>
              </div>

              {/* Ensure cards sit below header consistently */}
              <div aria-hidden="true" style={{ height: cardBaseTop - (HEADER_PT + HEADER_BLOCK_MIN_H + HEADER_PB) }} />
            </div>
          </div>

          {/* CTA (sits AFTER the sticky stage height, so it won't be covered) */}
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
