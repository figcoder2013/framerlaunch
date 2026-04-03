import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroBackground from "@/components/HeroBackground";

const FigmaIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 346 512.36" fill="none" aria-hidden="true" className={className}>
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

const LovableIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none" aria-hidden="true" className={className}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M151.083 0c83.413 0 151.061 67.819 151.061 151.467v57.6h50.283c83.413 0 151.082 67.797 151.082 151.466 0 83.691-67.626 151.467-151.082 151.467H0V151.467C0 67.84 67.627 0 151.083 0z"
      fill="currentColor"
    />
  </svg>
);

const processSteps = [
  {
    num: "01",
    subtitle: "Mapping the funnel",
    body: "Identified where guest content gets lost after every event and defined what a frictionless sharing experience would actually need to include.",
  },
  {
    num: "02",
    subtitle: "Information architecture",
    body: "Structured the gallery flow, QR entry experience, and the passive lead capture mechanism that works without interrupting a single guest.",
  },
  {
    num: "03",
    subtitle: "UI/UX in Figma",
    body: "Designed a calm, mobile-first interface built for a loud, dark, one-hand environment where every tap needs to work on the first try.",
  },
  {
    num: "04",
    subtitle: "Build PWA in Lovable",
    body: "Took the Figma design directly into Lovable.dev and shipped the full PWA, from QR entry to live gallery, without a separate developer.",
  },
];

const screens = [
  {
    img: "https://i.postimg.cc/Y9F9nGM5/Weddisnap-Home-opt.jpg",
  },
  {
    img: "https://i.postimg.cc/zXhT4vXk/Weddinsap-Audio.jpg",
  },
];

const outcomes = [
  {
    title: "A live lead pipeline",
    body: "Every event automatically builds a list of warm contacts who have already engaged with the agency's work, without any manual follow-up.",
  },
  {
    title: "No account. No install.",
    body: "Guests upload directly through a QR link. No app download, no registration, no friction at any point in the flow.",
  },
  {
    title: "Built for any celebration",
    body: "WeddiSnap is not just a wedding product. Birthdays, corporate events, graduations. Any gathering becomes a lead source.",
  },
];

const WeddiSnapPage = () => {
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const ctaContainerStyle = isDark
    ? { background: "#060A12", border: "1px solid rgba(0,122,255,0.18)", boxShadow: "0 34px 110px rgba(0,0,0,0.5)" }
    : {
        background: "#EEF4FF",
        border: "1px solid rgba(0,122,255,0.22)",
        boxShadow: "0 20px 60px rgba(0,122,255,0.14)",
      };

  const ctaGlowStyle = isDark
    ? {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 0%, rgba(0,122,255,0.18) 0%, rgba(0,122,255,0.08) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.14) 0%, rgba(0,122,255,0.06) 46%, rgba(0,122,255,0.00) 84%)",
      }
    : {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 0%, rgba(0,122,255,0.08) 0%, rgba(0,122,255,0.04) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.06) 0%, rgba(0,122,255,0.02) 46%, rgba(0,122,255,0.00) 84%)",
      };

  const ctaKickerStyle = isDark
    ? {
        backgroundImage:
          "linear-gradient(90deg, rgba(210,222,240,0.72) 0%, rgba(245,247,251,0.92) 50%, rgba(210,222,240,0.72) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      }
    : {
        backgroundImage:
          "linear-gradient(90deg, var(--fl-wiz-kicker-edge) 0%, var(--fl-wiz-kicker-center) 50%, var(--fl-wiz-kicker-edge) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      };

  const ctaH2Style = isDark
    ? {
        backgroundImage:
          "linear-gradient(90deg, rgba(245,247,251,0.64) 0%, rgba(255,255,255,0.995) 50%, rgba(245,247,251,0.64) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      }
    : {
        backgroundImage:
          "linear-gradient(90deg, var(--fl-section-title-edge) 0%, var(--fl-section-title-center) 50%, var(--fl-section-title-edge) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      };

  const ctaPColor = isDark ? "rgba(220,232,248,0.82)" : "var(--wiz-muted)";

  const builtWithNode = (
    <div className="mt-1.5 flex items-center gap-2 md:flex-col md:items-start md:gap-1.5 lg:flex-row lg:items-center lg:gap-2">
      <span className="inline-flex items-center gap-1.5" style={{ color: "var(--wiz-text)" }}>
        <FigmaIcon className="h-[13px] w-[13px] text-[var(--wiz-muted)]" />
        <span className="text-[14px] font-semibold leading-[20px]">Figma</span>
      </span>
      <span
        className="inline-block w-px h-3 flex-shrink-0 md:hidden lg:inline-block"
        style={{ background: "var(--wiz-divider)" }}
      />
      <span className="inline-flex items-center gap-1.5" style={{ color: "var(--wiz-text)" }}>
        <LovableIcon className="h-[13px] w-[13px] text-[var(--wiz-muted)]" />
        <span className="text-[14px] font-semibold leading-[20px]">Lovable.dev</span>
      </span>
    </div>
  );

  const typeNode = (
    <div className="mt-1.5 flex items-center gap-2">
      <span className="text-[14px] font-semibold leading-[20px]" style={{ color: "var(--wiz-text)" }}>
        UI/UX Design
      </span>
      <span className="inline-block w-px h-3 flex-shrink-0" style={{ background: "var(--wiz-divider)" }} />
      <span className="text-[14px] font-semibold leading-[20px]" style={{ color: "var(--wiz-text)" }}>
        Lead Generator
      </span>
    </div>
  );

  const metaCells: { label: string; value?: string; node?: React.ReactNode }[] = [
    { label: "Client", value: "Best Media" },
    { label: "Type", node: typeNode },
    { label: "Built with", node: builtWithNode },
    { label: "Domain", value: "www.weddisnap.com" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F9FF] dark:bg-[#050117]">
      {/* ── Hero ── */}
      <div className="relative">
        <HeroBackground />
        <div className="relative z-10">
          <Navbar />
          <section
            className="flex flex-col items-center justify-center text-center px-4 pt-12 pb-16"
            style={{ minHeight: 360 }}
          >
            <p className="fl-wiz-kicker mb-4 text-[14px] font-medium leading-[20px]">
              UI/UX Design · AI Lead Generator
            </p>
            <h1 className="fl-hero-title pb-[2px] font-semibold tracking-[-0.025em] text-[32px] leading-[1.15] md:text-[44px]">
              WeddiSnap
            </h1>
            <p className="fl-hero-subtext mt-4 mx-auto max-w-[560px] text-[16px] md:text-[17px] leading-[28px] text-left md:text-center">
              A private video gallery app for celebrations. Built for a photography agency in Slovenia as a tool that
              brings in new clients through every event it powers.
            </p>
          </section>
        </div>
      </div>

      {/* ── Featured image + Meta ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-12 md:py-16">
        <div className="mx-auto max-w-[1100px] px-4">
          <div
            className="overflow-hidden rounded-[20px]"
            style={{ border: "1px solid var(--wiz-divider)", boxShadow: "var(--wiz-shadow)" }}
          >
            <div className="relative w-full" style={{ aspectRatio: "16/9" }}>
              <img
                src="https://i.postimg.cc/G2D278dZ/Weddi-Snap-opt.jpg"
                alt="WeddiSnap project"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Bottom image — Lovable.dev dashboard */}
          <div
            className="mt-4 overflow-hidden rounded-[20px]"
            style={{ border: "1px solid var(--wiz-divider)", boxShadow: "var(--wiz-shadow)" }}
          >
            <div className="relative w-full" style={{ aspectRatio: "16/9" }}>
              <img
                src="https://i.postimg.cc/DzWhh3GC/Weddi-Snap-Lovable.jpg"
                alt="WeddiSnap created to Lovable.dev"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Meta strip */}
          <div
            className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 rounded-[16px] overflow-hidden"
            style={{
              background: "var(--wiz-surface)",
              border: "1px solid var(--wiz-divider)",
              boxShadow: "var(--wiz-shadow)",
            }}
          >
            {metaCells.map((m, i) => (
              <div
                key={m.label}
                className="px-5 py-4"
                style={{
                  borderRight: i < 3 ? "1px solid var(--wiz-divider)" : undefined,
                  borderBottom: "1px solid var(--wiz-divider)",
                }}
              >
                <p
                  className="text-[11px] font-medium uppercase tracking-[0.08em]"
                  style={{ color: "var(--wiz-muted)" }}
                >
                  {m.label}
                </p>
                {m.node ? (
                  m.node
                ) : (
                  <p className="mt-1.5 text-[14px] font-semibold leading-[20px]" style={{ color: "var(--wiz-text)" }}>
                    {m.value}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Problem / Solution ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">The brief</p>
          <h2 className="fl-section-title pb-[2px] text-center text-[28px] md:text-[36px] font-semibold tracking-[-0.02em] leading-[1.15]">
            One problem. One clear solution.
          </h2>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                label: "Problem",
                title: "Memories stay on guests' phones. The celebrants never see them.",
                body: "After every event, guests capture hundreds of photos and videos from their own perspective. That content stays on their phones forever. The photography agency had no way to collect it, share it with celebrants, or turn every attendee into a potential new client.",
              },
              {
                label: "Solution",
                title: "A private gallery that works as a lead funnel.",
                body: "WeddiSnap gives every guest a QR-accessible space to upload and share what they captured directly from their phone. No app, no account. Just a direct channel between the celebrants, their guests, and the agency behind the camera.",
              },
            ].map((card) => (
              <div
                key={card.label}
                className="relative overflow-hidden rounded-[20px] p-6 md:p-8"
                style={{
                  background: "var(--wiz-surface)",
                  border: "1px solid var(--wiz-divider)",
                  boxShadow: "var(--wiz-shadow)",
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 top-0 h-px"
                  style={{
                    background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
                  }}
                />
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium mb-5"
                  style={{
                    background: "var(--wiz-selected-tint)",
                    color: "hsl(var(--primary))",
                    border: "1px solid rgba(0,122,255,0.16)",
                  }}
                >
                  {card.label}
                </span>
                <h3 className="text-[18px] font-semibold leading-[26px] mb-3" style={{ color: "var(--wiz-text)" }}>
                  {card.title}
                </h3>
                <p className="text-[15px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
                  {card.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Process ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">Process</p>
          <h2 className="fl-section-title pb-[2px] text-center text-[28px] md:text-[36px] font-semibold tracking-[-0.02em] leading-[1.15]">
            From brief to shipped product.
          </h2>
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {processSteps.map((s) => (
              <div
                key={s.num}
                className="relative overflow-hidden rounded-[20px] p-6"
                style={{
                  background: "var(--wiz-surface)",
                  border: "1px solid var(--wiz-divider)",
                  boxShadow: "var(--wiz-shadow)",
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-0 h-px"
                  style={{
                    background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
                  }}
                />
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: "hsl(var(--primary))" }}
                >
                  {s.num}
                </span>
                <h3 className="mt-3 text-[16px] font-semibold leading-[22px]" style={{ color: "var(--wiz-text)" }}>
                  {s.subtitle}
                </h3>
                <p className="mt-2 text-[14px] leading-[22px]" style={{ color: "var(--wiz-muted)" }}>
                  {s.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Interface Screens ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">Interface</p>
          <h2 className="fl-section-title pb-[2px] text-center text-[28px] md:text-[36px] font-semibold tracking-[-0.02em] leading-[1.15]">
            Designed for events. Built for phones.
          </h2>
          <p
            className="mx-auto mt-4 max-w-[560px] text-center text-[16px] md:text-[17px] leading-[28px] text-left md:text-center"
            style={{ color: "var(--wiz-muted)" }}
          >
            Every screen built around one question: what would a guest do at 11 PM, at a wedding, with one hand free?
          </p>
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
            {screens.map((s, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-[20px]"
                style={{
                  background: "var(--wiz-surface)",
                  border: "1px solid var(--wiz-divider)",
                  boxShadow: "var(--wiz-shadow)",
                }}
              >
                <div className="relative w-full overflow-hidden" style={{ aspectRatio: "16/9" }}>
                  <img src={s.img} alt="" className="absolute inset-0 h-full w-full object-cover" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Outcome ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">Outcome</p>
          <h2 className="fl-section-title pb-[2px] text-center text-[28px] md:text-[36px] font-semibold tracking-[-0.02em] leading-[1.15]">
            What the project delivered.
          </h2>
          <div
            className="relative overflow-hidden mt-12 rounded-[20px] p-6 md:p-10"
            style={{
              background: "var(--wiz-surface)",
              border: "1px solid var(--wiz-divider)",
              boxShadow: "var(--wiz-shadow)",
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px"
              style={{
                background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
              }}
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-0">
              {outcomes.map((o, i) => (
                <div
                  key={o.title}
                  className={`py-6 md:py-0 ${i > 0 ? "border-t md:border-t-0 md:border-l md:pl-8" : "md:pr-8"}`}
                  style={{ borderColor: "var(--wiz-divider)" }}
                >
                  <h3 className="text-[17px] font-semibold mb-3 leading-[24px]" style={{ color: "var(--wiz-text)" }}>
                    {o.title}
                  </h3>
                  <p className="text-[14px] leading-[22px]" style={{ color: "var(--wiz-muted)" }}>
                    {o.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-16 md:py-24">
        <div className="mx-auto max-w-[760px] px-4">
          <div
            className="relative overflow-hidden rounded-[28px] px-8 py-14 md:px-16 md:py-16"
            style={ctaContainerStyle}
          >
            <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none" style={ctaGlowStyle} />
            <div className="relative z-10 text-center">
              <span className="text-[13px] font-medium leading-[20px]" style={ctaKickerStyle}>
                Ready to start your project?
              </span>
              <h2
                className="mt-3 text-[24px] md:text-[30px] font-semibold tracking-[-0.025em] leading-[1.15] pb-[2px]"
                style={ctaH2Style}
              >
                Let's build something that works for your business.
              </h2>
              <p className="mt-4 text-[15px] leading-[26px] text-left md:text-center" style={{ color: ctaPColor }}>
                Start with an AI-generated plan, or reach out directly.
              </p>
              <button
                onClick={() => navigate("/")}
                className="mt-8 inline-flex items-center justify-center h-[52px] px-10 rounded-full text-[16px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
                style={{ background: "hsl(var(--primary))" }}
              >
                Get my plan
              </button>
            </div>
          </div>
          <div className="mt-8 flex justify-center">
            <Link
              to="/use-cases"
              className="text-[13px] font-medium transition-opacity hover:opacity-75"
              style={{ color: "var(--wiz-muted)" }}
            >
              ← All case studies
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default WeddiSnapPage;
