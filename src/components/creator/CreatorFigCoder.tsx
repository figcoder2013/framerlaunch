const CreatorFigCoder = () => {
  return (
    <section className="py-14 md:py-20">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16">
          {/* Left */}
          <div>
            <span className="text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
              FigCoder
            </span>
            <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] fl-section-title">
              FigCoder is where that thinking takes form
            </h2>
          </div>

          {/* Right */}
          <div className="flex items-end">
            <p
              className="text-[16px] md:text-[17px] leading-[28px]"
              style={{ color: "var(--wiz-muted)" }}
            >
              What started as an AI LeadFunnel platform became something broader. FigCoder is the framework I use to turn clear thinking into structured work that solves real problems and creates real value.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CreatorFigCoder;
