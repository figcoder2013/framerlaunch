import { useEffect, useRef, useState, useCallback } from "react";
import { Check } from "lucide-react";

const steps = [
  {
    title: "Choose your goal",
    subtext: "Select Website, UI/UX, or both. We'll tailor the plan to your exact scope.",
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

// ── Tunables ──
const CARD_RADIUS = 24;
const LAYER_OFFSET = 14;       // px between stacked card tops
const SLOT_VH = 80;            // vh per card scroll slot
const RELEASE_SLOTS = 1;       // extra slot so sticky releases before CTA
const HEADER_BAND_H = 100;     // px – header band height (pt 20 + content + pb 16)

const HowItWorks = () => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [cardProgress, setCardProgress] = useState<number[]>(() => steps.map((_, i) => (i === 0 ? 1 : 0)));

  const tick = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const rect = wrapper.getBoundingClientRect();
    const scrolled = Math.max(0, -rect.top);
    const slotPx = (SLOT_VH / 100) * window.innerHeight;

    const next: number[] = steps.map((_, i) => {
      if (i === 0) return 1; // Card 0 always visible
      const raw = (scrolled - i * slotPx) / slotPx;
      return Math.min(1, Math.max(0, raw));
    });

    setCardProgress((prev) => {
      // Only update if something actually changed (avoid re-renders)
      for (let i = 0; i < next.length; i++) {
        if (Math.abs(next[i] - prev[i]) > 0.002) return next;
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    let raf: number;
    const loop = () => {
      tick();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [tick]);

  const stageHeight = `${(steps.length + RELEASE_SLOTS) * SLOT_VH}vh`;

  return (
    <section
      id="how-it-works"
      className="py-20 md:py-32 bg-[hsl(var(--section-alt-bg,220_60%_98%))] dark:bg-[#050117]"
      style={{ scrollMarginTop: 80 }}
    >
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* ═══════════════════════════
            MOBILE / SMALL SCREENS
            ═══════════════════════════ */}
        <div className="md:hidden">
          <div className="text-center mb-16">
            <h2 className="fl-section-title text-3xl font-semibold tracking-[-0.02em]">How it works</h2>
            <div aria-hidden="true" className="h-6" />
          </div>

          <div className="space-y-6">
            {steps.map((step, index) => (
              <MobileCard key={index} step={step} />
            ))}
          </div>
        </div>

        {/* ═══════════════════════════
            DESKTOP / TABLET
            ═══════════════════════════ */}
        <div className="hidden md:block">
          <div ref={wrapperRef} className="relative" style={{ height: stageHeight }}>
            {/* Sticky stage – pins to viewport top */}
            <div className="sticky top-0" style={{ height: "100vh", zIndex: 50 }}>
              {/* Header band – always above cards */}
              <div
                className="relative bg-[hsl(var(--section-alt-bg,220_60%_98%))] dark:bg-[#050117]"
                style={{
                  zIndex: 60,
                  paddingTop: 20,
                  paddingBottom: 16,
                  height: HEADER_BAND_H,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em] text-center">
                  How it works
                </h2>
              </div>

              {/* Stack container – bounded, overflow hidden */}
              <div
                className="relative"
                style={{
                  height: `calc(100vh - ${HEADER_BAND_H}px)`,
                  overflow: "hidden",
                }}
              >
                {steps.map((step, index) => {
                  const p = cardProgress[index];
                  const isVisible = p > 0;
                  const translateY = isVisible
                    ? (1 - p) * 40 + LAYER_OFFSET * index
                    : 40 + LAYER_OFFSET * index;

                  return (
                    <div
                      key={index}
                      className="absolute left-0 right-0"
                      style={{
                        top: 0,
                        zIndex: 10 + index,
                        transform: `translate3d(0, ${translateY}px, 0)`,
                        opacity: p,
                        pointerEvents: isVisible ? "auto" : "none",
                        willChange: "transform, opacity",
                      }}
                    >
                      <DesktopCard step={step} isActive={p >= 0.95} />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* CTA – outside wrapper, never covered */}
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              className="
                inline-flex items-center justify-center
                h-12 px-7
                rounded-full
                text-[16px] font-medium
                text-primary-foreground
                bg-primary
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

/* ── Sub-components ── */

interface StepData {
  title: string;
  subtext: string;
  bullets: string[];
  image: string;
}

const MobileCard = ({ step }: { step: StepData }) => (
  <div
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
        {step.bullets.map((bullet, i) => (
          <li key={i} className="flex items-start gap-3">
            <Check className="w-4 h-4 mt-[3px] text-primary" />
            <span className="text-[15px] leading-[22px] text-foreground">{bullet}</span>
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const DesktopCard = ({ step, isActive }: { step: StepData; isActive: boolean }) => (
  <div
    className="w-full overflow-hidden"
    style={{
      borderRadius: CARD_RADIUS,
      background: "var(--wiz-surface)",
      border: isActive ? "1px solid hsl(var(--primary) / 0.3)" : "1px solid var(--wiz-divider)",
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
            {step.bullets.map((bullet, i) => (
              <li key={i} className="flex items-start gap-3">
                <Check className="w-4 h-4 mt-[3px] text-primary" />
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
);

export default HowItWorks;
