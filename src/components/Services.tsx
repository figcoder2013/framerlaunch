import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const primaryServices = [
  {
    title: "New Website",
    description:
      "For businesses that need a clear, modern website built from the ground up with the right structure, message, and visual direction.",
    bullets: [
      "A new website planned around your business goals",
      "Clear page structure and user flow",
      "Content and visual direction shaped with intent",
      "A stronger foundation for trust and conversion",
      "A polished final result built for launch",
    ],
    cta: "Contact Us",
    recommended: false,
  },
  {
    title: "UI/UX Design",
    description:
      "For teams that need a stronger interface before development begins, with clearer structure, better hierarchy, and a more refined user experience.",
    bullets: [
      "Interface structure designed with clarity first",
      "Stronger layout, spacing, and visual hierarchy",
      "Better decision-making before development starts",
      "A cleaner experience shaped around real use",
      "A design direction that feels more premium and intentional",
    ],
    cta: "Contact Us",
    recommended: true,
  },
  {
    title: "Website & Design",
    description:
      "For projects that need both the design thinking and the final website execution aligned from the start as one complete direction.",
    bullets: [
      "Design and website work shaped as one system",
      "A more consistent result from concept to launch",
      "Stronger alignment between visuals and structure",
      "Less friction between planning, design, and build",
      "A complete path for businesses that want both done properly",
    ],
    cta: "Contact Us",
    recommended: false,
  },
];

const customAiTools = {
  title: "Custom AI Tools",
  description:
    "For businesses with a specific product idea, workflow problem, or AI opportunity that needs a custom app, AI tool, or SaaS-style solution.",
  bullets: [
    "Custom product direction based on your idea or use case",
    "AI tool, SaaS, or workflow concept shaped around real business needs",
    "A focused starting point for a dedicated custom build",
  ],
  cta: "Get Started",
};

const Services = () => {
  const scrollToForm = () => {
    const element = document.getElementById("hero-form");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="services" className="py-20 md:py-32">
      <div className="container mx-auto max-w-[1100px] px-4">
        <div className="mb-16 text-center md:mb-18">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">Our Services</h2>

          <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-[26px] text-muted-foreground">
            Choose the path that fits your project best, whether you need a new website, stronger interface design, a
            complete design-to-build direction, or a custom AI product.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
          {primaryServices.map((service) => (
            <div
              key={service.title}
              className="group relative overflow-hidden rounded-[24px]"
              style={{
                background: service.recommended ? "var(--wiz-surface-2)" : "var(--wiz-surface)",
                border: service.recommended ? "1px solid rgba(0,122,255,0.24)" : "1px solid var(--wiz-divider)",
                boxShadow: "var(--wiz-shadow)",
                transition: "border-color 300ms ease, background-color 300ms ease, transform 300ms ease",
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
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px"
                style={{
                  background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
                }}
              />

              <div className="relative z-10 flex h-full flex-col p-6 sm:p-7 md:p-8">
                <div className="flex min-h-[34px] items-start justify-between gap-3">
                  <div />
                  {service.recommended ? (
                    <span
                      className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                      style={{
                        background: "var(--wiz-selected-tint)",
                        color: "hsl(var(--primary))",
                        border: "1px solid rgba(0,122,255,0.16)",
                      }}
                    >
                      Recommended
                    </span>
                  ) : null}
                </div>

                <div className="pt-3">
                  <h3 className="text-[22px] leading-[30px] font-semibold tracking-[-0.01em] text-foreground">
                    {service.title}
                  </h3>

                  <p className="mt-3 text-[15px] leading-[24px] text-muted-foreground">{service.description}</p>
                </div>

                <ul className="mt-6 space-y-3">
                  {service.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-3">
                      <Check className="mt-[3px] h-4 w-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                      <span className="text-[15px] leading-[22px] text-foreground">{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-7">
                  <Button
                    onClick={scrollToForm}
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

        <div className="mt-6 lg:mt-8">
          <div
            className="group relative overflow-hidden rounded-[24px]"
            style={{
              background: "var(--wiz-surface)",
              border: "1px solid var(--wiz-divider)",
              boxShadow: "var(--wiz-shadow)",
              transition: "border-color 300ms ease, background-color 300ms ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(0,122,255,0.22)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--wiz-divider)";
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px"
              style={{
                background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
              }}
            />

            <div className="relative z-10 grid grid-cols-1 gap-8 p-6 sm:p-7 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] md:items-start md:p-8">
              <div>
                <h3 className="text-[22px] leading-[30px] font-semibold tracking-[-0.01em] text-foreground">
                  {customAiTools.title}
                </h3>

                <p className="mt-3 max-w-2xl text-[15px] leading-[24px] text-muted-foreground">
                  {customAiTools.description}
                </p>
              </div>

              <div className="flex h-full flex-col">
                <ul className="space-y-3">
                  {customAiTools.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-3">
                      <Check className="mt-[3px] h-4 w-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                      <span className="text-[15px] leading-[22px] text-foreground">{bullet}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-7 md:mt-auto">
                  <Button
                    onClick={scrollToForm}
                    className="h-11 rounded-full px-5 text-[15px] font-medium"
                    style={{
                      background: "hsl(var(--primary))",
                      color: "hsl(var(--primary-foreground))",
                      border: "1px solid transparent",
                      boxShadow: "none",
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
