import { ArrowRight } from "lucide-react";

const AIToolsUseCases = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            Use Cases
          </h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px]" style={{ color: "var(--wiz-muted)" }}>
            A concrete example of what this offer can create.
          </p>
        </div>

        {/* Single large card */}
        <div
          className="group relative overflow-hidden rounded-[24px] transition-all duration-200"
          style={{
            background: "var(--wiz-surface)",
            border: "1px solid var(--wiz-divider)",
            boxShadow: "var(--wiz-shadow)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "rgba(0,122,255,0.22)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "var(--wiz-divider)";
          }}
        >
          {/* Top highlight line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px"
            style={{
              background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
            }}
          />

          <div className="relative z-10 p-6 sm:p-8 md:p-10">
            {/* Label */}
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
              style={{
                background: "var(--wiz-selected-tint)",
                color: "hsl(var(--primary))",
                border: "1px solid rgba(0,122,255,0.16)",
              }}
            >
              Example Use Case
            </span>

            {/* Title */}
            <h3
              className="mt-5 text-[24px] font-semibold leading-[32px] tracking-[-0.02em] md:text-[28px] md:leading-[36px]"
              style={{ color: "var(--wiz-text)" }}
            >
              WeddiSnap
            </h3>

            {/* Description */}
            <p
              className="mt-4 max-w-2xl text-[15px] leading-[24px] md:text-[16px] md:leading-[26px]"
              style={{ color: "var(--wiz-muted)" }}
            >
              WeddiSnap is a focused event-sharing product concept built around one clear need: making it easier for
              guests to submit photos and videos, while giving hosts a simpler and more organized way to collect
              everything in one place.
            </p>

            {/* CTA */}
            <div className="mt-7">
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                className="inline-flex items-center gap-2 text-[15px] font-medium transition-opacity hover:opacity-80"
                style={{ color: "hsl(var(--primary))" }}
              >
                View use case
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AIToolsUseCases;
