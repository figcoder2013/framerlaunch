const categories = [
  {
    title: "AI Micro SaaS",
    tagline: "Turn a focused idea into a working product",
    audience:
      "For founders with a specific niche, a workflow gap, or an early-stage concept that needs a clear and buildable digital form. A focused scope makes the difference between an idea that stays stuck and one that ships.",
    outcome: "A lightweight, usable product built around one clear problem.",
  },
  {
    title: "AI Chatbot",
    tagline: "Replace static forms with a guided experience",
    audience:
      "For businesses that need a smarter first contact layer. Something that answers, qualifies, and routes users without any manual effort on your side. Better than a form. More useful than a FAQ page.",
    outcome: "Fewer missed inquiries and a more useful first impression.",
  },
  {
    title: "AI Internal Tools",
    tagline: "Build the tool your team actually needs",
    audience:
      "For teams with repetitive manual work, scattered operations, or slow internal processes that need a more structured system. Not a bloated platform. The right tool for a specific problem, built with the right scope.",
    outcome: "Less overhead and more time on the work that matters.",
  },
  {
    title: "AI Lead Generators",
    tagline: "Qualify interest before it reaches you",
    audience:
      "For businesses that want better inquiry quality. An interactive, AI-led experience that filters noise and prepares a cleaner path to a real conversation. More useful than a contact form. More deliberate than a landing page.",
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
            className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px] text-left md:text-center"
            style={{ color: "var(--wiz-muted)" }}
          >
            Four distinct solutions under one offer. Each built for a specific problem and a specific type of client.
          </p>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          {categories.map((cat) => (
            <div
              key={cat.title}
              className="flex flex-col overflow-hidden rounded-[20px] transition-all duration-200"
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
              {/* Top — name + tagline */}
              <div className="flex flex-col gap-1.5 px-7 py-6" style={{ borderBottom: "1px solid var(--wiz-divider)" }}>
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

              {/* Bottom — audience + outcome */}
              <div className="flex flex-1 flex-col px-7 py-6">
                <p className="flex-1 text-[14px] leading-[24px]" style={{ color: "var(--wiz-muted)" }}>
                  {cat.audience}
                </p>
                <p
                  className="mt-4 pt-4 text-[14px] font-medium leading-[22px]"
                  style={{
                    color: "var(--wiz-text)",
                    borderTop: "1px solid var(--wiz-divider)",
                  }}
                >
                  {cat.outcome}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AIToolsCategories;
