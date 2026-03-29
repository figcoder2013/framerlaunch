import { useNavigate } from "react-router-dom";

const services = [
  {
    tag: "New Website",
    title: "Structure that sells from the first section",
    copy: "Built with a clear sales structure and deliberate content hierarchy. Every section has a defined role — designed to guide visitors toward a clear next action and communicate the right message without ambiguity.",
  },
  {
    tag: "UI/UX Design",
    title: "Design systems built to scale",
    copy: "Interface design built on proper design systems and reusable component libraries. Consistent across every screen, and structured so that a change in one place reflects everywhere it should — without breaking anything.",
  },
  {
    tag: "Website & Design",
    title: "One direction, from concept to launch",
    copy: "Design thinking and website execution aligned from the start. The component system, the structure, and the build follow a single direction — less friction, stronger consistency, and a more complete result.",
  },
];

const CreatorFocus = () => {
  return (
    <section className="py-16 md:py-24 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Header */}
        <div className="text-center">
          <span className="block text-center text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
            Services
          </span>
          <h2 className="mt-3 text-center text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1 fl-section-title">
            What I build
          </h2>
          <p
            className="mt-4 mx-auto text-[16px] md:text-[17px] leading-[28px] max-w-[580px] text-left"
            style={{ color: "var(--wiz-muted)" }}
          >
            Every project starts with a clear plan and is built around the structure, systems, and components that make
            it work from day one and stay manageable long-term.
          </p>
        </div>

        {/* 3 service blocks */}
        <div
          className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-0"
          style={{ borderTop: "1px solid var(--wiz-divider)" }}
        >
          {services.map((service, i) => (
            <div
              key={service.tag}
              className={`py-8 md:py-0 ${i > 0 ? "border-t md:border-t-0 md:border-l" : ""}`}
              style={{ borderColor: "var(--wiz-divider)" }}
            >
              <div className={`${i > 0 ? "md:pl-10" : ""} ${i === 0 ? "md:pr-10" : ""} pt-8 pb-8`}>
                <div
                  className="text-[11px] font-semibold tracking-[0.06em] uppercase mb-3"
                  style={{ color: "hsl(var(--primary))" }}
                >
                  {service.tag}
                </div>
                <h3 className="text-[17px] font-semibold leading-[1.3] mb-3" style={{ color: "var(--wiz-text)" }}>
                  {service.title}
                </h3>
                <p className="text-[14px] leading-[26px]" style={{ color: "var(--wiz-muted)" }}>
                  {service.copy}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Divider between 3 services and AI Custom Tools */}
        <div style={{ borderTop: "1px solid var(--wiz-divider)" }} />

        {/* AI Custom Tools — full width, centred */}
        <div className="py-10 text-center">
          <div
            className="text-[11px] font-semibold tracking-[0.06em] uppercase mb-3 text-left"
            style={{ color: "hsl(var(--primary))" }}
          >
            AI Custom Tools
          </div>
          <h3
            className="text-[17px] font-semibold leading-[1.3] mb-4 mx-auto max-w-[560px] text-left"
            style={{ color: "var(--wiz-text)" }}
          >
            Custom products built around a specific problem
          </h3>
          <p className="text-[14px] leading-[26px] mx-auto max-w-[620px] text-left" style={{ color: "var(--wiz-muted)" }}>
            For businesses with a specific product idea or workflow problem that needs a custom AI tool or SaaS-style
            solution. Scoped, functional, and shaped around the audience that will actually use it — not a prototype,
            but a working product.
          </p>
        </div>

        {/* Divider below AI Custom Tools */}
        <div style={{ borderTop: "1px solid var(--wiz-divider)" }} />
      </div>
    </section>
  );
};

export default CreatorFocus;
