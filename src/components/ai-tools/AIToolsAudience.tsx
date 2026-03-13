const entries = [
  {
    title: "Founders with a focused idea",
    description:
      "You have a clear concept, niche workflow, or product direction in mind and need help shaping it into something practical and buildable.",
  },
  {
    title: "Businesses with repetitive manual work",
    description:
      "Your team spends too much time on admin, coordination, or scattered tasks that could be improved through a more structured internal tool.",
  },
  {
    title: "Service businesses that need smarter user flows",
    description:
      "You want a better way to guide, qualify, or capture demand through a more interactive experience than a standard form or static landing page.",
  },
  {
    title: "Teams that need a niche solution, not a bloated platform",
    description:
      "You do not need a huge system. You need the right tool for a specific problem, built with clarity and realistic scope.",
  },
];

const AIToolsAudience = () => {
  return (
    <section className="py-20 md:py-32" style={{ background: "var(--wiz-surface)" }}>
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            Who This Is For
          </h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p className="mx-auto max-w-2xl text-[16px] leading-[26px] md:text-[17px]" style={{ color: "var(--wiz-muted)" }}>
            This offer is designed for businesses, founders, and teams that need a more useful digital solution than
            another generic website page or a disconnected software stack.
          </p>
        </div>

        {/* Stacked rows */}
        <div className="mx-auto max-w-[760px]">
          {entries.map((entry, i) => (
            <div
              key={entry.title}
              className="py-7 md:py-8"
              style={{
                borderBottom: i < entries.length - 1 ? "1px solid var(--wiz-divider)" : "none",
              }}
            >
              <h3
                className="text-[18px] font-semibold leading-[26px] tracking-[-0.01em] md:text-[20px]"
                style={{ color: "var(--wiz-text)" }}
              >
                {entry.title}
              </h3>
              <p className="mt-3 text-[15px] leading-[24px]" style={{ color: "var(--wiz-muted)" }}>
                {entry.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AIToolsAudience;
