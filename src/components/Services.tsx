// Services.tsx — FigCoder
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const primaryServices = [
  {
    title: "New Website",
    description:
      "For businesses without a strong web presence, or with a site that no longer reflects what they actually offer. Built from the ground up around your goals, your audience, and one clear outcome for every visitor.",
    bullets: [
      "Website strategy shaped around your actual business goals",
      "Clear page structure and user flow designed for conversion",
      "Visual direction and content shaped with real intent",
      "A stronger foundation for trust, credibility, and leads",
      "A polished, launch-ready result that represents you properly",
    ],
    cta: "Contact Us",
    recommended: false,
    limitedAvailability: false,
  },
  {
    title: "UI/UX Design",
    description:
      "For teams that need a stronger interface before development starts. Clearer structure, sharper visual hierarchy, and a more deliberate user experience designed before a single line of code is written.",
    bullets: [
      "Interface architecture built for clarity and usability",
      "Stronger layout, spacing, and visual hierarchy throughout",
      "Smarter decisions made before development begins",
      "A cleaner experience shaped around how real users think",
      "A design direction that feels premium, and built to last",
    ],
    cta: "Contact Us",
    recommended: true,
    limitedAvailability: false,
  },
  {
    title: "Website & Design",
    description:
      "For projects where design thinking and website execution need to move as one system. No handoff friction and no misalignment between what was planned, designed, and what ultimately gets built.",
    bullets: [
      "Design and development shaped as one connected system",
      "A more consistent result from first concept to final launch",
      "Stronger alignment between visual intent and built output",
      "Less friction across planning, design, and implementation",
      "A complete solution for businesses that want both done properly",
    ],
    cta: "Contact Us",
    recommended: false,
    limitedAvailability: true,
  },
];

const customAiTools = {
  title: "AI Custom Tools",
  description:
    "For businesses with a specific idea, niche workflow, or lead generation problem that needs more than a website. A custom AI tool, micro-SaaS product, or AI-powered experience scoped around your real use case and built to generate results.",
  bullets: [
    "Custom product direction shaped around your specific idea or workflow",
    "AI lead generator, micro-SaaS, or internal tool built for real business needs",
    "A working, launched product built to generate leads and grow with your business",
  ],
  kicker: "For product builders and founders",
  cta: "Get Started",
};

const Services = () => {
  const navigate = useNavigate();

  const scrollToContact = () => {
    const element = document.getElementById("contact");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="services" className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* ── Header ───────────────────────────────────────────────────── */}
        <div className="mb-16 text-center md:mb-18">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">Services</h2>
          <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-[26px] text-muted-foreground">
            Whether you need a website, a stronger interface, or both — each path is shaped around a clear outcome and
            built for implementation.
          </p>
        </div>

        {/* ── Primary 3-card grid ──────────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
          {primaryServices.map((service) => (
            <div
              key={service.title}
              className="group relative overflow-hidden rounded-[24px]"
              style={{
                background: service.recommended ? "var(--wiz-surface-2)" : "var(--wiz-surface)",
                border: service.recommended ? "1px solid rgba(0,122,255,0.24)" : "1px solid var(--wiz-divider)",
                boxShadow: "var(--wiz-shadow)",
                transition: "border-color 300ms ease, background-color 300ms ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = service.recommended
                  ? "rgba(0,122,255,0.34)"
                  : "rgba(0,122,255,0.22)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = service.recommended ? "rgba(0,122,255,0.24)" : "var(--wiz-divider)";
              }}
            >
              {/* Top highlight line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px"
                style={{
                  background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
                }}
              />

              <div className="relative z-10 flex h-full flex-col p-6 sm:p-7 md:p-8">
                {/* Badge row */}
                <div className="flex min-h-[34px] items-start justify-between gap-3">
                  <div />
                  {service.limitedAvailability && (
                    <span
                      className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                      style={{
                        background: "var(--wiz-selected-tint)",
                        color: "hsl(var(--primary))",
                        border: "1px solid rgba(0,122,255,0.16)",
                      }}
                    >
                      Limited Availability
                    </span>
                  )}
                </div>

                {/* Title + description */}
                <div className="pt-3">
                  <h3 className="text-[22px] leading-[30px] font-semibold tracking-[-0.01em] text-foreground">
                    {service.title}
                  </h3>
                  <p className="mt-3 text-[15px] leading-[24px] text-muted-foreground">{service.description}</p>
                </div>

                {/* Inner panel — bullets */}
                <div
                  className="mt-6 rounded-[16px] p-4"
                  style={{
                    background: service.recommended ? "var(--wiz-surface)" : "var(--wiz-surface-2)",
                    border: "1px solid var(--wiz-divider)",
                  }}
                >
                  <ul className="space-y-3">
                    {service.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-3">
                        <Check className="mt-[3px] h-4 w-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                        <span className="text-[14px] leading-[21px] text-foreground">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA — centered, natural width */}
                <div className="mt-auto pt-7 flex justify-center">
                  <Button
                    onClick={scrollToContact}
                    className="h-11 rounded-full px-5 text-[15px] font-medium"
                    style={{
                      background: service.recommended ? "hsl(var(--primary))" : "var(--wiz-surface-2)",
                      color: service.recommended ? "hsl(var(--primary-foreground))" : "var(--wiz-text)",
                      border: service.recommended ? "1px solid transparent" : "1px solid var(--wiz-divider)",
                      boxShadow: "none",
                    }}
                  >
                    {service.cta}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── AI Custom Tools — wide card ──────────────────────────────── */}
        <div className="mt-6 lg:mt-8">
          <div
            className="group relative overflow-hidden rounded-[24px]"
            style={{
              background: "var(--wiz-surface)",
              border: "1px solid rgba(0,122,255,0.16)",
              boxShadow: "var(--wiz-shadow)",
              transition: "border-color 300ms ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(0,122,255,0.28)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "rgba(0,122,255,0.16)";
            }}
          >
            {/* Top highlight line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px"
              style={{
                background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
              }}
            />

            <div className="relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-7 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:items-start md:p-8">
              {/* Left — title + description */}
              <div>
                <h3 className="text-[22px] leading-[30px] font-semibold tracking-[-0.01em] text-foreground">
                  {customAiTools.title}
                </h3>
                <p className="mt-3 max-w-2xl text-[15px] leading-[24px] text-muted-foreground">
                  {customAiTools.description}
                </p>
              </div>

              {/* Right — inner panel bullets + kicker + CTA */}
              <div className="flex h-full flex-col">
                {/* Inner panel — bullets */}
                <div
                  className="rounded-[16px] p-4"
                  style={{
                    background: "var(--wiz-surface-2)",
                    border: "1px solid var(--wiz-divider)",
                  }}
                >
                  <ul className="space-y-3">
                    {customAiTools.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-3">
                        <Check className="mt-[3px] h-4 w-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                        <span className="text-[14px] leading-[21px] text-foreground">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Kicker + CTA */}
                <div className="pt-7 md:mt-auto flex flex-col items-center md:items-start gap-2">
                  <span
                    className="text-[13px] leading-[18px] font-medium tracking-[-0.01em]"
                    style={{ color: "var(--wiz-muted)" }}
                  >
                    {customAiTools.kicker}
                  </span>
                  <Button
                    onClick={() => navigate("/ai-custom-tools")}
                    className="h-11 rounded-full px-5 text-[15px] font-medium w-full md:w-auto"
                    style={{
                      background: "transparent",
                      color: "hsl(var(--primary))",
                      border: "1px solid hsl(var(--primary))",
                      boxShadow: "none",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "var(--wiz-hover)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "transparent";
                    }}
                  >
                    {customAiTools.cta}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Services;
