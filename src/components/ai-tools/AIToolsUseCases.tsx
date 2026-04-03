import { Link } from "react-router-dom";

/* Icons */

const FigmaIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 346 512.36" fill="none" className="h-[14px] w-[14px]">
    <g fillRule="nonzero">
      <path
        fill="currentColor"
        d="M172.53 246.9c0-42.04 34.09-76.11 76.12-76.11h11.01c.3.01.63-.01.94-.01 47.16 0 85.4 38.25 85.4 85.4 0 47.15-38.24 85.39-85.4 85.39-.31 0-.64-.01-.95-.01l-11 .01c-42.03 0-76.12-34.09-76.12-76.12V246.9z"
      />
      <path
        fill="currentColor"
        d="M0 426.98c0-47.16 38.24-85.41 85.4-85.41l87.13.01v84.52c0 47.65-39.06 86.26-86.71 86.26C38.67 512.36 0 474.13 0 426.98z"
      />
      <path
        fill="currentColor"
        d="M172.53.01v170.78h87.13c.3-.01.63.01.94.01 47.16 0 85.4-38.25 85.4-85.4C346 38.24 307.76 0 260.6 0c-.31 0-.64.01-.95.01h-87.12z"
      />
      <path fill="currentColor" d="M0 85.39c0 47.16 38.24 85.4 85.4 85.4h87.13V.01H85.39C38.24.01 0 38.24 0 85.39z" />
      <path
        fill="currentColor"
        d="M0 256.18c0 47.16 38.24 85.4 85.4 85.4h87.13V170.8H85.39C38.24 170.8 0 209.03 0 256.18z"
      />
    </g>
  </svg>
);

const LovableIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none" className="h-[14px] w-[14px]">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M151.083 0c83.413 0 151.061 67.819 151.061 151.467v57.6h50.283c83.413 0 151.082 67.797 151.082 151.466 0 83.691-67.626 151.467-151.082 151.467H0V151.467C0 67.84 67.627 0 151.083 0z"
      fill="currentColor"
    />
  </svg>
);

const AIToolsUseCases = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">Use Cases</h2>

          <div aria-hidden="true" className="h-4 md:h-5" />

          <p
            className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px] text-left md:text-center"
            style={{ color: "var(--wiz-muted)" }}
          >
            A concrete example of what this offer can create.
          </p>
        </div>

        {/* Centered card */}
        <div className="mx-auto max-w-[760px]">
          <article
            className="group relative flex flex-col overflow-hidden rounded-[20px] transition-[border-color] duration-200"
            style={{
              background: "var(--wiz-surface)",
              border: "1px solid var(--wiz-divider)",
              boxShadow: "var(--wiz-shadow)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(0,122,255,0.24)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--wiz-divider)";
            }}
          >
            {/* Top highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px"
              style={{
                background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
              }}
            />

            {/* Thumbnail 16:9 */}
            <div className="aspect-[16/9] overflow-hidden">
              <img
                src="https://i.postimg.cc/mr8t85KY/Weddi-SNap-Thumbnail.jpg"
                alt="WeddiSnap"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            {/* Body */}
            <div className="flex flex-col p-6">
              {/* Pills */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                  style={{
                    background: "var(--wiz-selected-tint)",
                    color: "hsl(var(--primary))",
                    border: "1px solid rgba(0,122,255,0.16)",
                  }}
                >
                  UI/UX Design
                </span>

                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                  style={{
                    background: "transparent",
                    color: "hsl(var(--primary))",
                    border: "1px solid hsl(var(--primary))",
                  }}
                >
                  AI Lead Generator
                </span>
              </div>

              {/* Separator */}
              <div className="mt-3 mb-3 h-px w-full" style={{ background: "var(--wiz-divider)" }} />

              {/* Title */}
              <h3
                className="text-[18px] font-medium leading-[26px] tracking-[-0.01em]"
                style={{ color: "var(--wiz-text)" }}
              >
                WeddiSnap
              </h3>

              {/* Description */}
              <p
                className="mt-2.5 text-[14px] leading-[22px] text-left md:text-center"
                style={{ color: "var(--wiz-muted)" }}
              >
                A private video gallery app for celebrations. Guests scan a QR code and upload their own videos
                directly. Built for a photography agency in Slovenia as a tool that brings in new clients through every
                event it powers.
              </p>

              {/* Bottom separator */}
              <div className="mt-4 h-px w-full" style={{ background: "var(--wiz-divider)" }} />

              {/* BUILT WITH + CTA (same row) */}
              <div className="mt-3 flex items-end justify-between">
                {/* Left side */}
                <div>
                  <span className="text-[11px] font-medium" style={{ color: "var(--wiz-muted)" }}>
                    built with
                  </span>

                  <div className="mt-2 flex items-center gap-3">
                    <span className="flex items-center gap-1.5" style={{ color: "var(--wiz-muted)" }}>
                      <FigmaIcon />
                      <span className="text-[12px] font-medium">Figma</span>
                    </span>

                    <span className="inline-block h-3 w-px" style={{ background: "var(--wiz-divider)" }} />

                    <span className="flex items-center gap-1.5" style={{ color: "var(--wiz-muted)" }}>
                      <LovableIcon />
                      <span className="text-[12px] font-medium">Lovable.dev</span>
                    </span>
                  </div>
                </div>

                {/* Right side CTA */}
                <Link
                  to="/use-cases/weddisnap"
                  className="text-[13px] font-medium transition-opacity hover:opacity-75"
                  style={{ color: "hsl(var(--primary))" }}
                >
                  View case study →
                </Link>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

export default AIToolsUseCases;
