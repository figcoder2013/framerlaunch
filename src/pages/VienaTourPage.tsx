import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroBackground from "@/components/HeroBackground";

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

// ── Data ───────────────────────────────────────────────────────────────────

const processSteps = [
  {
    num: "01",
    subtitle: "Mapping the service",
    body: "Defined the full rent-a-bus offer, the 10-minibus fleet, the destinations served and the traveller making the booking decision, establishing what information needed to lead on every page.",
  },
  {
    num: "02",
    subtitle: "Structure and schedule",
    body: "Organised route information into a responsive table showing departure and arrival times for every destination. Built the full content hierarchy around the fleet, the schedule and the contact form.",
  },
  {
    num: "03",
    subtitle: "AI-optimised copy",
    body: "Wrote and structured every page to surface the rent-a-bus service in AI-powered searches on ChatGPT, Claude and Gemini, alongside traditional search engines. Copy produced in Serbian, English and German.",
  },
  {
    num: "04",
    subtitle: "Build in Bolt.new",
    body: "Delivered the complete multilingual website in Bolt.new, fast to deploy and built for easy updates. A responsive layout across all screen sizes with three languages running from a single codebase.",
  },
];

const screens = [
  {
    img: "https://i.postimg.cc/KvXKVgvK/Viena-tour-Rent-a-bus.jpg",
    alt: "Viena Tour rent-a-bus page",
  },
  {
    img: "https://i.postimg.cc/L6zqM6nm/Viena-Tour-Destinations.jpg",
    alt: "Viena Tour destinations and schedule page",
  },
];

const outcomes = [
  {
    title: "A fleet with a website to match",
    body: "The rent-a-bus service takes the lead across every page. The 10-minibus fleet, the destinations and the contact form are front and centre, giving visitors a clear picture of the service and a direct way to reach the team.",
  },
  {
    title: "Visible where search decisions happen",
    body: "AI-optimised copy built to surface the service in ChatGPT, Claude and Gemini searches, alongside traditional engines. Three languages, one consistent offer, accessible to every market the fleet serves.",
  },
  {
    title: "A schedule that sells the service",
    body: "A responsive table showing departure and arrival times for every route, readable on any device and available in Serbian, English and German. Clear timetable information that gives travellers everything they need before they reach out.",
  },
];

// ── Component ──────────────────────────────────────────────────────────────

const VienaTourPage = () => {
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
        <BoltIcon className="h-[13px] w-[13px] text-[var(--wiz-muted)]" />
        <span className="text-[14px] font-semibold leading-[20px]">Bolt.new</span>
      </span>
    </div>
  );

  const metaCells: { label: string; value?: string; node?: React.ReactNode }[] = [
    { label: "Client", value: "Viena Tour" },
    { label: "Type", value: "Website Redesign" },
    { label: "Built with", node: builtWithNode },
    { label: "Domain", value: "www.vienatour.net" },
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
            <p className="fl-wiz-kicker mb-4 text-[14px] font-medium leading-[20px]">Website Redesign</p>
            <h1 className="fl-hero-title pb-[2px] font-semibold tracking-[-0.025em] text-[32px] leading-[1.15] md:text-[44px]">
              Viena Tour
            </h1>
            <p className="fl-hero-subtext mt-4 mx-auto max-w-[580px] text-[16px] md:text-[17px] leading-[28px] text-left md:text-center">
              Viena Tour expanded their fleet to 10 brand-new minibuses and needed a website that matched the scale of
              the service. A full redesign built around the rent-a-bus offer, multilingual across Serbian, English and
              German, with a responsive schedule table covering every route and a contact form as the single path to an
              enquiry.
            </p>
          </section>
        </div>
      </div>

      {/* ── Featured image + Meta ── */}
      <section className="bg-[#F6F9FF] dark:bg-[#050117] py-12 md:py-16">
        <div className="mx-auto max-w-[1100px] px-4">
          {/* Bolt.new dashboard screenshot */}
          <div
            className="overflow-hidden rounded-[20px]"
            style={{ border: "1px solid var(--wiz-divider)", boxShadow: "var(--wiz-shadow)" }}
          >
            <div className="relative w-full" style={{ aspectRatio: "16/9" }}>
              <img
                src="https://i.postimg.cc/TYcjGcsy/Viena-Tour-Bolt.jpg"
                alt="Viena Tour website built in Bolt.new"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Meta strip — 4 cells */}
          <div
            className="mt-6 grid grid-cols-1 sm:grid-cols-4 rounded-[16px] overflow-hidden"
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
            A growing fleet needed a website to match it.
          </h2>
          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                label: "Problem",
                title: "A website the service had already outgrown.",
                body: "The existing website lacked the content structure and copy depth to represent a 10-minibus rent-a-bus operation. Thin, unstructured content meant the service was difficult to surface in traditional search and invisible to AI-powered platforms like ChatGPT, Claude and Gemini.",
              },
              {
                label: "Solution",
                title: "A redesign built for visibility, reach and direct enquiry.",
                body: "Full website redesign with AI-optimised copy structured to appear across ChatGPT, Claude and Gemini alongside traditional search engines. Delivered in Serbian, English and German, with a responsive schedule table covering departure and arrival times for every route and a contact form as the single path to an enquiry.",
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
            From brief to a website that works for the fleet.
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
            Built around the fleet and every destination it serves.
          </h2>
          <p
            className="mx-auto mt-4 max-w-[560px] text-left md:text-center text-[16px] md:text-[17px] leading-[28px]"
            style={{ color: "var(--wiz-muted)" }}
          >
            Two core views that carry the rent-a-bus service, the schedule and the path to an enquiry.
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
                  <img src={s.img} alt={s.alt} className="absolute inset-0 h-full w-full object-cover" />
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

export default VienaTourPage;
