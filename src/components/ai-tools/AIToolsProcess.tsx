import { Search, Layers, Compass, Hammer } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "Understand the Problem",
    description:
      "We start with the real problem — the workflow gap, the friction point, or the product idea that needs a clearer digital form.",
  },
  {
    icon: Layers,
    title: "Define the Approach",
    description:
      "We look at what type of solution fits best before committing to a direction. The right tool category matters more than speed.",
  },
  {
    icon: Compass,
    title: "Scope the Solution",
    description:
      "The concept gets structured into a realistic scope — focused, buildable, and matched to where your business actually is right now.",
  },
  {
    icon: Hammer,
    title: "Build and Launch",
    description:
      "With a clear direction defined, the project moves into implementation. A working product built around your specific use case.",
  },
];

const AIToolsProcess = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">How It Works</h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p
            className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px]"
            style={{ color: "var(--wiz-muted)" }}
          >
            A four-step path from understanding the problem to a working solution.
          </p>
        </div>

        {/* Desktop: 4-col grid | Mobile: stacked */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className="group rounded-[24px] p-6 transition-all duration-200 md:p-7"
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
              {/* Icon */}
              <div
                className="mb-5 flex h-10 w-10 items-center justify-center rounded-[12px]"
                style={{
                  background: "var(--wiz-selected-tint)",
                  border: "1px solid rgba(0,122,255,0.12)",
                }}
              >
                <step.icon className="h-[18px] w-[18px]" style={{ color: "hsl(var(--primary))" }} />
              </div>

              {/* Step number */}
              <span className="text-[12px] font-medium tracking-wide uppercase" style={{ color: "var(--wiz-muted)" }}>
                Step {i + 1}
              </span>

              {/* Title */}
              <h3
                className="mt-1.5 text-[18px] font-semibold leading-[26px] tracking-[-0.01em]"
                style={{ color: "var(--wiz-text)" }}
              >
                {step.title}
              </h3>

              {/* Description */}
              <p className="mt-3 text-[14px] leading-[22px]" style={{ color: "var(--wiz-muted)" }}>
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AIToolsProcess;
