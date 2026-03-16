const categories = [
  {
    title: "AI Micro SaaS",
    tagline: "Turn a focused idea into a working product",
    audience:
      "For founders with a specific niche, a workflow gap, or an early-stage concept that needs a clear and buildable digital form.",
    outcome: "A lightweight, usable product built around one clear problem.",
  },
  {
    title: "AI Chatbot",
    tagline: "Replace static forms with a guided experience",
    audience:
      "For businesses that need a smarter first contact layer. Something that answers, qualifies, and routes users without any manual effort on your side.",
    outcome: "Fewer missed inquiries and a more useful first impression.",
  },
  {
    title: "AI Internal Tools",
    tagline: "Build the tool your team actually needs",
    audience:
      "For teams with repetitive manual work, scattered operations, or slow internal processes that need a more structured and useful system behind the scenes.",
    outcome: "Less overhead and more time on the work that matters.",
  },
  {
    title: "AI Lead Generators",
    tagline: "Qualify interest before it reaches you",
    audience:
      "For businesses that want better inquiry quality. An interactive, AI-led experience that filters noise and delivers a cleaner path to a real conversation.",
    outcome: "Higher-value leads and a more deliberate contact flow.",
  },
];

const AIToolsCategories = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">What I Build</h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p
            className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px]"
            style={{ color: "var(--wiz-muted)" }}
          >
            Four distinct solutions under one offer. Each built for a specific problem and a specific type of client.
          </p>
        </div>

        {/* Stacked cards */}
        <div className="flex flex-col gap-3 max-w-[760px] mx-auto">
          {categories.map((cat) => (
            <div
              key={cat.title}
              className="overflow-hidden rounded-[20px] transition-all duration-200"
              style={{
                background: "var(--wiz-surface)",
                border: "1px solid var(--wiz-divider)",
                boxShadow: "var(--wiz-shadow)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "rgba(0,122,255,0.28)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--wiz-divider)";
              }}
            >
              {/* Desktop: two-column layout */}
              <div className="hidden md:grid md:grid-cols-[1fr_1.4fr]">
                {/* Left */}
                <div
                  className="flex flex-col justify-center gap-2 p-8"
                  style={{ borderRight: "1px solid var(--wiz-divider)" }}
                >
                  <h3
                    className="text-[20px] font-semibold leading-[28px] tracking-[-0.01em]"
                    style={{ color: "var(--wiz-text)" }}
                  >
                    {cat.title}
                  </h3>
                  <p className="text-[14px] font-medium leading-[22px]" style={{ color: "hsl(var(--primary))" }}>
                    {cat.tagline}
                  </p>
                </div>

                {/* Right */}
                <div className="flex flex-col justify-center gap-3 p-8">
                  <p className="text-[14px] leading-[24px]" style={{ color: "var(--wiz-muted)" }}>
                    {cat.audience}
                  </p>
                  <p
                    className="text-[14px] font-medium leading-[22px] pt-3"
                    style={{
                      color: "var(--wiz-text)",
                      borderTop: "1px solid var(--wiz-divider)",
                    }}
                  >
                    {cat.outcome}
                  </p>
                </div>
              </div>

              {/* Mobile: stacked layout */}
              <div className="flex flex-col md:hidden">
                {/* Top */}
                <div className="flex flex-col gap-1 px-6 py-5" style={{ borderBottom: "1px solid var(--wiz-divider)" }}>
                  <h3
                    className="text-[18px] font-semibold leading-[26px] tracking-[-0.01em]"
                    style={{ color: "var(--wiz-text)" }}
                  >
                    {cat.title}
                  </h3>
                  <p className="text-[13px] font-medium leading-[20px]" style={{ color: "hsl(var(--primary))" }}>
                    {cat.tagline}
                  </p>
                </div>

                {/* Bottom */}
                <div className="flex flex-col gap-3 px-6 py-5">
                  <p className="text-[14px] leading-[24px]" style={{ color: "var(--wiz-muted)" }}>
                    {cat.audience}
                  </p>
                  <p
                    className="text-[14px] font-medium leading-[22px] pt-3"
                    style={{
                      color: "var(--wiz-text)",
                      borderTop: "1px solid var(--wiz-divider)",
                    }}
                  >
                    {cat.outcome}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AIToolsCategories;
