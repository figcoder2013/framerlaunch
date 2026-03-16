const AIToolsUseCases = () => {
  return (
    <section className="py-20 md:py-32" style={{ background: "var(--wiz-surface)" }}>
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            Use Cases
          </h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p
            className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px]"
            style={{ color: "var(--wiz-muted)" }}
          >
            A concrete example of what this offer can create.
          </p>
        </div>

        {/* Card */}
        <div
          className="group relative overflow-hidden rounded-[24px] transition-all duration-200"
          style={{
            background: "var(--wiz-surface)",
            border: "1px solid var(--wiz-divider)",
            boxShadow: "var(--wiz-shadow)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "rgba(0,122,255,0.22)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "var(--wiz-divider)";
          }}
        >
          {/* Top highlight line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
            }}
          />

          {/* Desktop: two columns */}
          <div className="relative z-10 hidden md:grid md:grid-cols-2" style={{ minHeight: 380 }}>
            {/* Left — text */}
            <div
              className="flex flex-col justify-center p-10"
              style={{ borderRight: "1px solid var(--wiz-divider)" }}
            >
              <span
                className="mb-5 inline-flex w-fit items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                style={{
                  background: "var(--wiz-selected-tint)",
                  color: "hsl(var(--primary))",
                  border: "1px solid rgba(0,122,255,0.16)",
                }}
              >
                Example Project
              </span>

              <h3
                className="text-[26px] font-semibold leading-[34px] tracking-[-0.02em]"
                style={{ color: "var(--wiz-text)" }}
              >
                WeddiSnap
              </h3>

              <p
                className="mt-4 text-[15px] leading-[26px]"
                style={{ color: "var(--wiz-muted)" }}
              >
                A focused event-sharing product built around one clear need:
                making it easier for guests to submit photos and videos, while
                giving hosts a simpler and more organized way to collect
                everything in one place.
              </p>

              <a
                href="#"
                className="mt-7 inline-flex w-fit items-center gap-2 text-[14px] font-medium transition-opacity hover:opacity-75"
                style={{ color: "hsl(var(--primary))" }}
              >
                View case study
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M5.25 3.5L8.75 7L5.25 10.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>

            {/* Right — image */}
            <div className="overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1606800052052-a08af7148866?w=800&q=80"
                alt="WeddiSnap event"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                }}
              />
            </div>
          </div>

          {/* Mobile: stacked */}
          <div className="relative z-10 flex flex-col md:hidden">
            {/* Image first */}
            <div className="h-[220px] w-full overflow-hidden flex-shrink-0">
              <img
                src="https://images.unsplash.com/photo-1606800052052-a08af7148866?w=800&q=80"
                alt="WeddiSnap event"
                className="h-full w-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                }}
              />
            </div>

            {/* Text below */}
            <div
              className="flex flex-col p-6"
              style={{ borderTop: "1px solid var(--wiz-divider)" }}
            >
              <span
                className="mb-4 inline-flex w-fit items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                style={{
                  background: "var(--wiz-selected-tint)",
                  color: "hsl(var(--primary))",
                  border: "1px solid rgba(0,122,255,0.16)",
                }}
              >
                Example Project
              </span>

              <h3
                className="text-[22px] font-semibold leading-[30px] tracking-[-0.02em]"
                style={{ color: "var(--wiz-text)" }}
              >
                WeddiSnap
              </h3>

              <p
                className="mt-3 text-[14px] leading-[24px]"
                style={{ color: "var(--wiz-muted)" }}
              >
                A focused event-sharing product built around one clear need:
                making it easier for guests to submit photos and videos, while
                giving hosts a simpler and more organized way to collect
                everything in one place.
              </p>

              <a
                href="#"
                className="mt-6 inline-flex w-fit items-center gap-2 text-[14px] font-medium transition-opacity hover:opacity-75"
                style={{ color: "hsl(var(--primary))" }}
              >
                View case study
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M5.25 3.5L8.75 7L5.25 10.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AIToolsUseCases;
