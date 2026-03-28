const CreatorAboutMe = () => {
  const facts = [
    { value: "7+", label: "Years of experience" },
    { value: "30+", label: "Projects delivered" },
    { value: "3", label: "Custom tools built" },
    { value: "100%", label: "Remote work" },
  ];

  return (
    <section className="py-16 md:py-24 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Kicker + H2 — centred */}
        <div className="text-center">
          <span className="text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
            ✦ About me
          </span>
          <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1 fl-section-title">
            Željko Đurđević
          </h2>
        </div>

        {/* 2 paragraphs — left aligned, max-width for readability */}
        <div className="mt-8 mx-auto max-w-[720px]">
          <p
            className="text-[16px] md:text-[17px] leading-[28px] mb-5"
            style={{ color: "var(--wiz-muted)" }}
          >
            I'm a designer and builder with 7+ years of experience working across websites, interfaces, and digital products. My work spans UI/UX design, frontend development, and product thinking — and it is all done remotely, for clients in the Balkan region and international markets.
          </p>
          <p
            className="text-[16px] md:text-[17px] leading-[28px]"
            style={{ color: "var(--wiz-muted)" }}
          >
            FigCoder started as a personal tool for structuring client discovery. It grew into a platform because the problem it solved was real — most projects fail not in the build, but in the planning. I built FigCoder to fix that, and I use it on every project I take on.
          </p>
        </div>

        {/* 4 fact blocks — single row, full width */}
        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="rounded-[16px] px-5 py-6"
              style={{
                background: "var(--wiz-surface)",
                border: "1px solid var(--wiz-divider)",
              }}
            >
              <div
                className="text-[32px] font-semibold leading-none tracking-[-0.02em]"
                style={{ color: "var(--wiz-text)" }}
              >
                {fact.value}
              </div>
              <div
                className="mt-2 text-[13px] leading-[20px]"
                style={{ color: "var(--wiz-muted)" }}
              >
                {fact.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CreatorAboutMe;
