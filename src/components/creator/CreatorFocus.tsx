const blocks = [
  {
    title: "Websites",
    copy: "I build websites that do more than present a business well. They need to create clarity, build trust, and support the role they are meant to play.",
  },
  {
    title: "UI/UX",
    copy: "UI/UX is where clarity becomes visible. I focus on structure, hierarchy, and flow, so the experience feels intuitive for the user and useful for the business.",
  },
  {
    title: "Business Logic",
    copy: "Some problems need more than a page or interface. I also work on systems, logic, and models that help a business operate more clearly and create value more effectively.",
  },
];

const CreatorFocus = () => {
  return (
    <section className="py-16 md:py-24 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Top — full width, centered */}
        <span className="block text-center text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
          ✦ Focus
        </span>
        <h2 className="mt-3 text-center text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1 fl-section-title">
          Where my work takes shape
        </h2>
        <p
          className="mt-4 mx-auto text-center text-[16px] md:text-[17px] leading-[28px] max-w-[640px]"
          style={{ color: "var(--wiz-muted)" }}
        >
          The work takes different forms depending on what the problem needs. It usually comes back to a few core areas
          where clear thinking leads to something that actually works.
        </p>

        {/* Blocks */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-0">
          {blocks.map((block, i) => (
            <div
              key={block.title}
              className={`py-6 md:py-0 ${i > 0 ? "border-t md:border-t-0 md:border-l" : ""}`}
              style={{ borderColor: "var(--wiz-divider)" }}
            >
              <div className={`${i > 0 ? "md:pl-8" : ""}`}>
                <h3 className="text-[17px] font-semibold leading-[24px]" style={{ color: "var(--wiz-text)" }}>
                  {block.title}
                </h3>
                <p className="mt-3 text-[15px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
                  {block.copy}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CreatorFocus;
