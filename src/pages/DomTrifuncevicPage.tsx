import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroBackground from "@/components/HeroBackground";

const FramerIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 341 511.492"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      fill="currentColor"
      fillRule="nonzero"
      clipRule="evenodd"
      d="M170.5 340.995v170.497L0 340.992V170.5h170.5L0 0h341v170.5H170.5L341 340.999z"
    />
  </svg>
);

const BoltIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className}>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M8.64368 11.7731C7.91976 11.7731 7.20901 11.5147 6.80099 10.9591L6.65707 11.6143L4 13L4.28684 11.6143L6.22186 3H8.59103L7.9066 6.03634C8.45941 5.44199 8.97273 5.22234 9.63083 5.22234C11.0523 5.22234 12 6.1397 12 7.81938C12 9.55074 10.9076 11.7731 8.64368 11.7731ZM9.55186 8.31036C9.55186 9.11144 8.97273 9.71871 8.22249 9.71871C7.8013 9.71871 7.4196 9.56366 7.16952 9.29233L7.53806 7.70309C7.81447 7.43176 8.13036 7.27671 8.49889 7.27671C9.06486 7.27671 9.55186 7.69017 9.55186 8.31036Z"
      fill="currentColor"
    />
  </svg>
);

const processSteps = [
  {
    num: "01",
    subtitle: "Understanding the audience",
    body: "Mapped the decision-making process families go through and what information removes hesitation.",
  },
  {
    num: "02",
    subtitle: "Content structure",
    body: "Organised rooms, services and trust signals into a clear hierarchy that answers questions before they are asked.",
  },
  {
    num: "03",
    subtitle: "Design in Figma",
    body: "Built a calm, warm interface that reflects the home's values: safety, dignity and family.",
  },
  {
    num: "04",
    subtitle: "Build in Bolt.new",
    body: "Delivered a production-ready website with Framer for motion and Bolt.new for the full build.",
  },
];

const screens = [
  {
    label: "Homepage hero",
    img: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&auto=format&fit=crop&q=70",
  },
  {
    label: "Room types",
    img: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&auto=format&fit=crop&q=70",
  },
  {
    label: "About the home",
    img: "https://images.unsplash.com/photo-1576765608535-5f04d1e3f289?w=800&auto=format&fit=crop&q=70",
  },
  {
    label: "Schedule a visit",
    img: "https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=70",
  },
];

const outcomes = [
  {
    title: "A trust-first structure",
    body: "Rooms, care details and staff information are presented in the order families actually need them, not the order that is easiest to write.",
  },
  {
    title: "One clear next step",
    body: "Every page leads toward a single action: scheduling a visit. No dead ends, no confusion about what to do next.",
  },
  {
    title: "Built for the family, not the operator",
    body: "The copy and layout speak directly to the person making the decision, not to industry insiders or procurement teams.",
  },
];

const DomTrifuncevicPage = () => {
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
    <div className="mt-1.5 flex items-center gap-2">
      <span className="inline-flex items-center gap-1.5" style={{ color: "var(--wiz-text)" }}>
        <FramerIcon className="h-[13px] w-[13px]" style={{ color: "var(--wiz-muted)" }} />
        <span className="text-[14px] font-semibold leading-[20px]">Framer</span>
      </span>
      <span className="inline-block w-px h-3 flex-shrink-0" style={{ background: "var(--wiz-divider)" }} />
      <span className="inline-flex items-center gap-1.5" style={{ color: "var(--wiz-text)" }}>
        <BoltIcon className="h-[13px] w-[13px]" style={{ color: "var(--wiz-muted)" }} />
        <span className="text-[14px] font-semibold leading-[20px]">Bolt.new</span>
      </span>
    </div>
  );

  const metaCells: { label: string; value?: string; node?: React.ReactNode }[] = [
    { label: "Client", value: "Dom Trifunčević" },
    { label: "Type", value: "Website & Design" },
    { label: "Built with", node: builtWithNode },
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
            <p className="fl-wiz-kicker mb-4 text-[14px] font-medium leading-[20px]">✦ Website &amp; Design</p>
            <h1 className="fl-hero-title pb-[2px] font-semibold tracking-[-0.025em] text-[32px] leading-[1.15] md:text-[44px]">
              Dom Trifunčević
            </h1>
            <p className="fl-hero-subtext mt-4 mx-auto max-w-[560px] text-[16px] md:text-[17px] leading-[28px]">
              A care home website built for a family that needed trust before a decision. Clear room options, 24/7
              medical care highlighted upfront, and a structure designed to turn a first visit into a scheduled tour.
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
                src="https://images.unsplash.com/photo-1586105251261-72a756497a31?w=1200&auto=format&fit=crop&q=80"
                alt="Dom Trifunčević project"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Meta strip */}
          <div
            className="mt-6 grid grid-cols-1 sm:grid-cols-3 rounded-[16px] overflow-hidden"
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
                  borderRight: i < 2 ? "1px solid var(--wiz-divider)" : undefined,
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
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">✦ The brief</p>
          <h2 className="fl-section-title pb-[2px] text-center text-[28px] md:text-[36px] font-semibold tracking-[-0.02em] leading-[1.15]">
            One decision. One website to support it.
          </h2>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                label: "Problem",
                title: "Families need trust before they can make this decision.",
                body: "Choosing a care home for a loved one is not a quick decision. The existing presence gave families no clear picture of the space, the care, or the people behind it.",
              },
              {
                label: "Solution",
                title: "A website built around confidence, not just information.",
                body: "Clear room categories, 24/7 medical care presented upfront, and a structure that guides first-time visitors toward booking a tour rather than leaving with questions.",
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

      {/* ── Design Process ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">✦ Design process</p>
          <h2 className="fl-section-title pb-[2px] text-center text-[28px] md:text-[36px] font-semibold tracking-[-0.02em] leading-[1.15]">
            From brief to delivered website.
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
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">✦ Interface</p>
          <h2 className="fl-section-title pb-[2px] text-center text-[28px] md:text-[36px] font-semibold tracking-[-0.02em] leading-[1.15]">
            Built around the moment of decision.
          </h2>
          <p
            className="mx-auto mt-4 max-w-[560px] text-center text-[16px] md:text-[17px] leading-[28px]"
            style={{ color: "var(--wiz-muted)" }}
          >
            Every section designed to answer one question: can I trust this place with someone I love?
          </p>
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {screens.map((s) => (
              <div
                key={s.label}
                className="overflow-hidden rounded-[20px]"
                style={{
                  background: "var(--wiz-surface)",
                  border: "1px solid var(--wiz-divider)",
                  boxShadow: "var(--wiz-shadow)",
                }}
              >
                <div className="relative w-full overflow-hidden" style={{ aspectRatio: "16/9" }}>
                  <img src={s.img} alt={s.label} className="absolute inset-0 h-full w-full object-cover" />
                </div>
                <div className="px-4 py-3" style={{ borderTop: "1px solid var(--wiz-divider)" }}>
                  <p className="text-[13px] font-medium text-center" style={{ color: "var(--wiz-text)" }}>
                    {s.label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Outcome ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-4">
          <p className="fl-wiz-kicker mb-4 text-center text-[14px] font-medium leading-[20px]">✦ Outcome</p>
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
                ✦ Ready to start your project?
              </span>
              <h2
                className="mt-3 text-[24px] md:text-[30px] font-semibold tracking-[-0.025em] leading-[1.15] pb-[2px]"
                style={ctaH2Style}
              >
                Let's build something that works for your business.
              </h2>
              <p className="mt-4 text-[15px] leading-[26px]" style={{ color: ctaPColor }}>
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

export default DomTrifuncevicPage;
