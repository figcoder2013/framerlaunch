import { Search, Layers, Compass, Hammer } from "lucide-react";

const steps = [
  {
    icon: Search,
    title: "Identify Needs",
    description:
      "We begin by understanding the workflow, friction point, or idea that needs a clearer and more useful digital solution.",
  },
  {
    icon: Layers,
    title: "Frame Options",
    description:
      "Instead of forcing one path too early, we look at the most realistic ways your problem could be solved through the right type of AI tool.",
  },
  {
    icon: Compass,
    title: "Shape Direction",
    description:
      "Once the strongest path is clear, the concept gets structured into a practical scope with the right level of complexity for where you are now.",
  },
  {
    icon: Hammer,
    title: "Start Building",
    description:
      "With the direction defined, the project moves into implementation with a solution designed around your real use case, not a generic template.",
  },
];

const AIToolsProcess = () => {
  return (
    <section className="py-20 md:py-32" style={{ background: "var(--wiz-surface)" }}>
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            How the Process Works
          </h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px]" style={{ color: "var(--wiz-muted)" }}>
            A structured path from understanding the problem to building the right solution.
          </p>
        </div>

        {/* Desktop: 4-col grid | Mobile: stacked */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className="group rounded-[24px] p-6 transition-all duration-200 md:p-7"
              style={{
                background: "var(--wiz-surface-2)",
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
              <span
                className="text-[12px] font-medium tracking-wide uppercase"
                style={{ color: "var(--wiz-muted)" }}
              >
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
