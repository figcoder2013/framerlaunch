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
      "You need a more interactive way to guide, qualify, and capture demand. Something more useful than a standard form and more deliberate than a static landing page.",
  },
  {
    title: "Teams that need a niche solution, not a bloated platform",
    description:
      "You do not need a large system. You need the right tool for a specific problem — built with a realistic scope and without features you will never use.",
  },
];

const AIToolsAudience = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            Who This Is For
          </h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p
            className="mx-auto max-w-2xl text-[16px] leading-[26px] md:text-[17px] text-left md:text-center"
            style={{ color: "var(--wiz-muted)" }}
          >
            This is for businesses and founders that need a specific digital solution — not another generic website or a
            tool that does too much and solves too little.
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
              <p className="mt-3 text-[15px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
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
