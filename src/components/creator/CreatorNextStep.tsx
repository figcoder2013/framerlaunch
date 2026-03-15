import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const trustPoints = [
  {
    number: "01",
    title: "Clarity first",
    copy: "The work starts by understanding what actually needs to be solved, not by jumping to a solution.",
  },
  {
    number: "02",
    title: "Built with purpose",
    copy: "Every decision should support a real role, need, or outcome for the business behind it.",
  },
  {
    number: "03",
    title: "Value in practice",
    copy: "The goal is work that holds up beyond the first impression and creates lasting value.",
  },
];

const CreatorNextStep = () => {
  return (
    <section className="py-16 md:py-24 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div
          className="rounded-[24px] px-8 py-14 md:px-16 md:py-20 text-center"
          style={{
            background: "var(--wiz-surface)",
            border: "1px solid var(--wiz-divider)",
          }}
        >
          <span className="block text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
            ✦ Next Step
          </span>
          <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1 fl-section-title">
            The right work starts with a clear conversation
          </h2>
          <p
            className="mt-5 text-[16px] md:text-[17px] leading-[28px] max-w-[560px] mx-auto"
            style={{ color: "var(--wiz-muted)" }}
          >
            If you are looking for work shaped by clarity, structure, and practical value, the best place to start is a
            simple conversation about what actually needs to be solved.
          </p>

          {/* Trust points */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-0 text-left max-w-[780px] mx-auto">
            {trustPoints.map((point, i) => (
              <div
                key={point.title}
                className={`py-5 md:py-0 ${i > 0 ? "border-t md:border-t-0 md:border-l" : ""}`}
                style={{ borderColor: "var(--wiz-divider)" }}
              >
                <div className={`${i > 0 ? "md:pl-8" : ""} ${i === 0 ? "md:pr-8" : ""}`}>
                  <span className="text-[12px] font-medium tracking-[0.06em]" style={{ color: "var(--wiz-muted)" }}>
                    {point.number}
                  </span>
                  <h3 className="mt-2 text-[15px] font-semibold leading-[22px]" style={{ color: "var(--wiz-text)" }}>
                    {point.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[22px]" style={{ color: "var(--wiz-muted)" }}>
                    {point.copy}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <Link
            to="/#contact"
            className="mt-12 inline-flex items-center justify-center gap-2 h-[52px] px-8 rounded-full text-[16px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
            style={{ background: "hsl(var(--primary))" }}
          >
            Get in touch
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CreatorNextStep;
