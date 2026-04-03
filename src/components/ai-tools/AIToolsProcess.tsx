const steps = [
  {
    title: "Understand the Problem",
    description:
      "We start with the real problem — the workflow gap, the friction point, or the product idea that needs a clearer digital form.",
    icon: (
      <svg width="52" height="52" viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="23" cy="23" r="12" stroke="currentColor" strokeWidth="1.6" />
        <line x1="32" y1="32" x2="43" y2="43" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="19" y1="23" x2="27" y2="23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="23" y1="19" x2="23" y2="27" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: "Define the Approach",
    description:
      "We look at what type of solution fits best before committing to a direction. The right tool category matters more than speed.",
    icon: (
      <svg width="52" height="52" viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="26" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="12" cy="40" r="3.5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="40" cy="40" r="3.5" stroke="currentColor" strokeWidth="1.6" />
        <line x1="26" y1="15.5" x2="26" y2="24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M26 24 L13 36.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M26 24 L39 36.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="26" cy="24" r="2.5" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: "Scope the Solution",
    description:
      "The concept gets structured into a realistic scope — focused, buildable, and matched to where your business actually is right now.",
    icon: (
      <svg width="52" height="52" viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="11" y="8" width="30" height="36" rx="3" stroke="currentColor" strokeWidth="1.6" />
        <line x1="19" y1="19" x2="33" y2="19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="19" y1="26" x2="33" y2="26" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path
          d="M19 33 L22 36 L28 30"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: "Build and Launch",
    description:
      "With a clear direction defined, the project moves into implementation. A working product built around your specific use case.",
    icon: (
      <svg width="52" height="52" viewBox="0 0 52 52" fill="none" xmlns="http://www.w3.org/2000/svg">
        <line x1="8" y1="44" x2="44" y2="44" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="14" y1="44" x2="14" y2="32" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="24" y1="44" x2="24" y2="22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="34" y1="44" x2="34" y2="12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="34" cy="12" r="3" fill="currentColor" />
        <circle cx="24" cy="22" r="3" fill="currentColor" />
        <circle cx="14" cy="32" r="3" fill="currentColor" />
      </svg>
    ),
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
            className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px] text-left md:text-center"
            style={{ color: "var(--wiz-muted)" }}
          >
            A four-step path from understanding the problem to a working solution.
          </p>
        </div>

        {/* 4-col grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map((step, i) => (
            <div
              key={step.title}
              className="group relative overflow-hidden rounded-[24px] flex flex-col transition-all duration-200"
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

              {/* Icon area */}
              <div
                className="relative z-10 flex items-center justify-center"
                style={{
                  minHeight: 120,
                  borderBottom: "1px solid var(--wiz-divider)",
                  padding: "2rem",
                }}
              >
                <div style={{ color: "var(--wiz-text)", opacity: 0.82 }}>{step.icon}</div>
              </div>

              {/* Text area */}
              <div className="relative z-10 flex flex-col gap-2 p-6 md:p-7">
                <span className="text-[12px] font-medium tracking-wide uppercase" style={{ color: "var(--wiz-muted)" }}>
                  Step {i + 1}
                </span>
                <h3
                  className="text-[17px] font-semibold leading-[26px] tracking-[-0.01em]"
                  style={{ color: "var(--wiz-text)" }}
                >
                  {step.title}
                </h3>
                <p className="text-[14px] leading-[22px]" style={{ color: "var(--wiz-muted)" }}>
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AIToolsProcess;
