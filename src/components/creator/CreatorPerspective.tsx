const CreatorPerspective = () => {
  return (
    <section className="py-16 md:py-24 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div className="text-center">
          <span className="block text-center text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
            ✦ Two roles, one process
          </span>
          <h2 className="mt-3 text-center text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1 fl-section-title">
            Where the platform ends,
            <br />
            the work begins
          </h2>
        </div>

        <div
          className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-0"
          style={{ borderTop: "1px solid var(--wiz-divider)" }}
        >
          <div className="pt-8 md:pr-12">
            <h3 className="text-[17px] font-semibold leading-[24px]" style={{ color: "var(--wiz-text)" }}>
              FigCoder
            </h3>
            <p className="mt-3 text-[15px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
              FigCoder is an AI-powered planning platform. Free, no commitment, ready in minutes. It guides you through
              a structured discovery process and generates a detailed website plan before any conversation begins.
            </p>
          </div>
          <div
            className="pt-8 md:pl-12 border-t md:border-t-0 md:border-l"
            style={{ borderColor: "var(--wiz-divider)" }}
          >
            <h3 className="text-[17px] font-semibold leading-[24px]" style={{ color: "var(--wiz-text)" }}>
              Realization
            </h3>
            <p className="mt-3 text-[15px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
              Every service listed on FigCoder is something I personally build and deliver. New websites, UI/UX design,
              combined projects, and AI custom tools. Once the plan is ready, I take it from there.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CreatorPerspective;
