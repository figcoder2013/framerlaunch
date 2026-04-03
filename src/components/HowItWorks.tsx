import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

const steps = [
  {
    title: "Start with what you know",
    subtext:
      "Answer guided questions about your project. No technical knowledge required. The wizard walks you through every step.",
    bullets: ["Choose your service type", "Share your project details", "Let AI do the heavy lifting"],
    image: "https://i.postimg.cc/YS3mXbJf/How-it-works-Home.jpg",
  },
  {
    title: "Verify once, unlock your plan",
    subtext:
      "A quick email verification gives you full access to your complete plan. One step between you and the result.",
    bullets: [
      "Your plan is secured to your email",
      "No account, no subscription required",
      "One verification, instant access",
    ],
    image: "https://i.postimg.cc/s2cZnwtJ/How-it-works-Verifications-mail.jpg",
  },
  {
    title: "Refine until it clicks",
    subtext: "Review your plan and share what needs adjusting. AI rebuilds it to better match your vision.",
    bullets: ["See your complete plan", "Request focused changes", "Get a version that fits"],
    image: "https://i.postimg.cc/JnzHSjLD/How-It-Works-Chat-Zone.jpg",
  },
  {
    title: "Ready to build? Let's talk",
    subtext: "Your plan is complete. If you want it built, submit the contact form and we'll take it from there.",
    bullets: ["From plan to implementation", "Direct collaboration from day one", "Clear scope before any work begins"],
    image: "https://i.postimg.cc/fbK0HB6f/How-it-works-Contact.jpg",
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

  const STICKY_BASE_TOP = 96;
  const LAYER_OFFSET = 16;
  const CARD_RADIUS = 24;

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
          <div aria-hidden="true" className="h-6 md:h-7" />
        </div>

        {/* Video Card */}
        <div className="mb-16 md:mb-20">
          <div
            className="w-full overflow-hidden text-center"
            style={{
              borderRadius: CARD_RADIUS,
              background: "linear-gradient(135deg, var(--wiz-surface) 0%, rgba(0,122,255,0.04) 100%)",
              border: "1px solid rgba(0,122,255,0.28)",
              padding: "3.5rem 2rem",
            }}
          >
            {/* Kicker */}
            <div className="fl-wiz-kicker text-[14px] font-medium leading-[20px] mb-6">Video Explainer</div>

            {/* Large Title */}
            <h3
              className="fl-hero-title font-semibold tracking-[-0.025em] leading-[1.1] mb-6 mx-auto"
              style={{
                fontSize: "clamp(36px, 5vw, 52px)",
                maxWidth: "900px",
              }}
            >
              From idea to structured plan in under 60 seconds
            </h3>

            {/* Description */}
            <p
              className="fl-hero-subtext leading-[28px] mb-12 mx-auto"
              style={{
                fontSize: "clamp(16px, 2vw, 17px)",
                maxWidth: "620px",
              }}
            >
              Watch the full process. See how FigCoder turns your answers into a clear, actionable website plan ready
              for implementation.
            </p>

            {/* CTA (Outline Button) */}
            <a
              href="https://www.youtube.com/watch?v=rb61BebRxs4"
              target="_blank"
              rel="noopener noreferrer"
              className="
                inline-flex items-center gap-2
                h-11 px-5 rounded-full
                text-[15px] font-medium
                transition-colors
              "
              style={{
                color: "var(--wiz-text)",
                background: "transparent",
                border: "1px solid hsl(var(--primary))",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--wiz-hover)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
            >
              Watch on YouTube
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ marginTop: "1px" }}
              >
                <path d="M7 17L17 7M17 7H7M17 7V17" />
              </svg>
            </a>
          </div>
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
                    className="w-full overflow-hidden"
                    style={{
                      borderRadius: CARD_RADIUS,
                      background: "var(--wiz-surface)",
                      border: isActive ? "1px solid rgba(0,122,255,0.28)" : "1px solid var(--wiz-divider)",
                      boxShadow: isActive ? "0 26px 80px rgba(0,0,0,0.30)" : "var(--wiz-shadow)",
                      transform: isActive ? "translate3d(0,0,0)" : "translate3d(0,0,0)",
                    }}
                  >
                    <div className="p-5 sm:p-6 md:p-7">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-start">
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
                              style={{ aspectRatio: "16 / 9" }}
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

        {/* CTA */}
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
