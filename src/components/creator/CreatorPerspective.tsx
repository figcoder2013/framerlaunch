const CreatorPerspective = () => {
  return (
    <section className="py-16 md:py-24 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Top — full width, centered */}
        <span className="block text-center text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
          ✦ Perspective
        </span>
        <h2 className="mt-3 text-center text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1 fl-section-title">
          Good work starts before the build
        </h2>
        <p
          className="mt-4 mx-auto text-center text-[16px] md:text-[17px] leading-[28px] max-w-[640px]"
          style={{ color: "var(--wiz-muted)" }}
        >
          Every problem opens up different directions. The real value comes from choosing the one that fits the
          business, the user, and the outcome it needs to create.
        </p>

        {/* Bottom — 2 columns */}
        <div
          className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-0"
          style={{ borderTop: "1px solid var(--wiz-divider)" }}
        >
          <div className="pt-8 md:pr-12">
            <h3 className="text-[17px] font-semibold leading-[24px]" style={{ color: "var(--wiz-text)" }}>
              FigCoder
            </h3>
            <p className="mt-3 text-[15px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
              FigCoder started as an AI LeadFunnel platform and grew into something broader. It is the framework I use
              to turn clear thinking into structured work that solves real problems and creates real value.
            </p>
          </div>

          <div
            className="pt-8 md:pl-12 border-t md:border-t-0 md:border-l"
            style={{ borderColor: "var(--wiz-divider)" }}
          >
            <h3 className="text-[17px] font-semibold leading-[24px]" style={{ color: "var(--wiz-text)" }}>
              The approach
            </h3>
            <p className="mt-3 text-[15px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
              The tools change depending on what the work needs. The approach does not. Clarity first, then execution
              built around what actually matters for the business behind the project.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CreatorPerspective;
