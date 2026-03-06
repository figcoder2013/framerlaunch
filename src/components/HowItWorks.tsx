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
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = slotRefs.current.findIndex((ref) => ref === entry.target);
          if (index !== -1) setActiveStep(index);
        });
      },
      {
        root: null,
        rootMargin: "-45% 0px -45% 0px",
        threshold: 0,
      },
    );

    slotRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  // =========================
  // Tunables (v1)
  // =========================
  const CARD_RADIUS = 24;
  const LAYER_OFFSET = 16; // px (visual “step” between stacked cards)

  // Keep card height stable so overlap is predictable (4:3 image + copy fits well here)
  const CARD_H = "clamp(560px, 78vh, 720px)";

  // Each slot provides additional scroll time while the card is stuck
  const SLOT_EXTRA_SCROLL = "44vh";
  const SLOT_H = `calc(${CARD_H} + ${SLOT_EXTRA_SCROLL})`;

  // Overlap amount so next slot starts before previous ends (prevents “pushing”)
  const OVERLAP = `calc(${CARD_H} - ${LAYER_OFFSET}px)`;

  // Sticky “stage” position: header stays visible, cards sit right under it
  const HEADER_STICKY_TOP = 0; // pin to top of viewport
  const HEADER_BLOCK_H = 92; // px: header block height used to place cards below (H2 + spacer + breathing room)
  const CARD_BASE_TOP = HEADER_BLOCK_H + 18; // px: where the first card sticks (below header)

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
            {/* Spacer to preserve original landing/height without adding copy */}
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
            Sticky header + overlapped sticky slots
            ========================= */}
        <div className="hidden md:block">
          {/* Sticky header that stays visible during the whole stacked scroll */}
          <div
            className="sticky z-50 text-center"
            style={{
              top: HEADER_STICKY_TOP,
              paddingTop: 8,
              paddingBottom: 10,
              background: "inherit",
            }}
          >
            <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">How it works</h2>
            {/* Spacer to keep the same visual height / anchor landing */}
            <div aria-hidden="true" className="h-6 md:h-7" />
          </div>

          <div className="relative">
            {steps.map((step, index) => {
              const isActive = activeStep === index;
              const z = 10 + index;
              const stickyTop = CARD_BASE_TOP + index * LAYER_OFFSET;

              return (
                <div
                  key={index}
                  ref={(el) => (slotRefs.current[index] = el)}
                  className="relative"
                  style={{
                    height: SLOT_H,
                    marginTop: index === 0 ? 0 : `calc(-1 * (${OVERLAP}))`,
                  }}
                >
                  <div className="sticky" style={{ top: stickyTop, zIndex: z }}>
                    <div
                      className="w-full overflow-hidden transition-[border-color,box-shadow] duration-300"
                      style={{
                        borderRadius: CARD_RADIUS,
                        background: "var(--wiz-surface)",
                        border: isActive ? "1px solid rgba(0,122,255,0.30)" : "1px solid var(--wiz-divider)",
                        boxShadow: isActive ? "0 30px 90px rgba(0,0,0,0.35)" : "var(--wiz-shadow)",
                        minHeight: CARD_H,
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

                    {/* tiny spacer */}
                    <div aria-hidden="true" style={{ height: 1 }} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* CTA */}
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
