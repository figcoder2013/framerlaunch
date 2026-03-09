import { ArrowRight } from "lucide-react";

const CREATOR_URL = "/creator";
const features = ["AI Tools", "Micro SaaS", "Custom Products"];

const CustomTools = () => {
  return (
    <section id="custom-tools" className="py-20 md:py-32">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div
          className="relative overflow-hidden rounded-[28px] px-8 py-16 md:px-16 md:py-20 text-center"
          style={{
            background: "#060A12",
            border: "1px solid rgba(0,122,255,0.18)",
            boxShadow: "0 34px 110px rgba(0,0,0,0.5)",
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none select-none"
            style={{
              backgroundImage: `
                radial-gradient(900px 600px at 50% 20%,
                  rgba(0,122,255,0.22) 0%,
                  rgba(0,122,255,0.10) 40%,
                  rgba(0,122,255,0.00) 78%
                ),
                radial-gradient(700px 500px at 50% 100%,
                  rgba(0,122,255,0.16) 0%,
                  rgba(0,122,255,0.07) 46%,
                  rgba(0,122,255,0.00) 84%
                )
              `,
            }}
          />
          <div className="relative z-10 flex flex-col items-center">

            {/* Kicker — forced dark mode values regardless of theme */}
            <div
              className="text-[14px] leading-[20px] font-medium mb-6"
              style={{
                backgroundImage: "linear-gradient(90deg, rgba(210,222,240,0.72) 0%, rgba(245,247,251,0.92) 50%, rgba(210,222,240,0.72) 100%)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              ✦ Your idea. Built with AI.
            </div>

            {/* H2 — forced dark mode values regardless of theme */}
            <h2
              className="text-4xl md:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.1]"
              style={{
                backgroundImage: "linear-gradient(90deg, rgba(245,247,251,0.64) 0%, rgba(255,255,255,0.995) 50%, rgba(245,247,251,0.64) 100%)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              AI Custom Tools
            </h2>

            <p
              className="mt-6 text-[16px] md:text-[17px] leading-[28px] max-w-[580px]"
              style={{ color: "rgba(220,232,248,0.82)" }}
            >
              If you have an idea for an AI tool, a micro SaaS product, or a custom solution built around a specific problem, the gap between concept and a working product is smaller than it looks. The right approach makes the difference.
            </p>

            {/* Features — flex-nowrap, reduced gap for single row on mobile */}
            <div className="mt-8 flex flex-nowrap items-center justify-center gap-x-2 md:gap-x-4">
              {features.map((feature, index) => (
                <div key={feature} className="flex items-center gap-2 md:gap-4">
                  <span
                    className="text-[13px] md:text-[15px] leading-[24px] font-medium whitespace-nowrap"
                    style={{ color: "rgba(220,232,248,0.72)" }}
                  >
                    {feature}
                  </span>
                  {index < features.length - 1 && (
                    <span style={{ color: "hsl(var(--primary))", opacity: 0.7 }}>·</span>
                  )}
                </div>
              ))}
            </div>

            
              href={CREATOR_URL}
              className="mt-10 inline-flex items-center justify-center gap-2 h-[52px] px-8 rounded-full text-[16px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
              style={{ background: "hsl(var(--primary))" }}
            >
              Meet the creator
              <ArrowRight className="w-4 h-4" />
            </a>

          </div>
        </div>
      </div>
    </section>
  );
};

export default CustomTools;