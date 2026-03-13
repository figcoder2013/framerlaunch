const logicBlocks = [
  {
    title: "Existing Setup",
    copy: "The business already had a working short-stay rental model, built around a space with a more distinctive and niche guest experience.",
  },
  {
    title: "Missed Capacity",
    copy: "The opportunity was in the unused hours between standard bookings, where the space still had value but the model was not yet designed to capture it.",
  },
  {
    title: "Model Introduced",
    copy: "The solution was to introduce a time-based booking model with a minimum stay, turning those gaps into a more intentional and monetizable part of the business.",
  },
];

const CreatorBusinessModel = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <span className="text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
          Business Model
        </span>
        <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] fl-section-title">
          Sometimes the real value is in the model
        </h2>
        <p
          className="mt-4 text-[16px] md:text-[17px] leading-[28px] max-w-[560px]"
          style={{ color: "var(--wiz-muted)" }}
        >
          Sometimes the real shift comes from rethinking how an existing offer, space, or system can create more value.
        </p>

        {/* Example label */}
        <p
          className="mt-10 text-[13px] font-medium uppercase tracking-[0.06em]"
          style={{ color: "var(--wiz-muted)" }}
        >
          Nirvana Spa, Belgrade
        </p>

        {/* Framed image */}
        <div
          className="mt-4 w-full max-w-[720px] aspect-square rounded-[16px] overflow-hidden"
          style={{ border: "1px solid var(--wiz-divider)" }}
        >
          <img
            src="/business-model-collage.jpg"
            alt="Nirvana Spa business model example"
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "/placeholder.svg";
            }}
          />
        </div>

        {/* Logic blocks */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-0">
          {logicBlocks.map((block, i) => (
            <div
              key={block.title}
              className={`py-6 md:py-0 ${i > 0 ? "border-t md:border-t-0 md:border-l" : ""}`}
              style={{ borderColor: "var(--wiz-divider)" }}
            >
              <div className={`${i > 0 ? "md:pl-8" : ""}`}>
                <h3
                  className="text-[17px] font-semibold leading-[24px]"
                  style={{ color: "var(--wiz-text)" }}
                >
                  {block.title}
                </h3>
                <p
                  className="mt-3 text-[15px] leading-[26px]"
                  style={{ color: "var(--wiz-muted)" }}
                >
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

export default CreatorBusinessModel;
