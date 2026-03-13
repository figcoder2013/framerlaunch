import { useState } from "react";

const faqs = [
  {
    question: "What kind of AI custom tools do you build?",
    answer:
      "I focus on practical digital solutions such as AI micro SaaS ideas, internal tools, chat-based flows, lead-generation experiences, and other focused products built around a real business need.",
  },
  {
    question: "Can I reach out if I only have an idea?",
    answer:
      "Yes. You do not need a fully defined product before reaching out. A clear problem, rough concept, or early-stage idea is enough to start the conversation.",
  },
  {
    question: "Do I need to know the exact solution before we start?",
    answer:
      "No. Part of the process is helping define the right direction before moving into implementation.",
  },
  {
    question: "Is this for internal tools or customer-facing products?",
    answer:
      "Both. Depending on the need, the right solution could support your internal workflow, your user journey, or both.",
  },
  {
    question: "Can this start as a simple MVP?",
    answer:
      "Yes. In many cases, starting with a focused MVP is the best way to shape the right solution before expanding it further.",
  },
  {
    question: "How do I know if I need a custom AI tool or a website instead?",
    answer:
      "If your main need is a stronger online presence, clearer messaging, or a better public-facing site, that usually points toward a website. If the problem is tied to workflow logic, interaction, qualification, internal operations, or a more specific digital utility, a custom AI tool may be the better fit.",
  },
];

const AIToolsFAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section className="py-20 md:py-32" style={{ background: "var(--wiz-surface)" }}>
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Header */}
        <div className="text-center mb-14 md:mb-16">
          <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">FAQ</h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p
            className="text-[16px] md:text-[17px] leading-[26px] max-w-xl mx-auto"
            style={{ color: "var(--wiz-muted)" }}
          >
            Everything you need to know before reaching out.
          </p>
        </div>

        {/* Accordion */}
        <div className="max-w-[760px] mx-auto space-y-3">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;

            return (
              <div
                key={index}
                className="rounded-[16px] overflow-hidden transition-all duration-200"
                style={{
                  background: "var(--wiz-surface-2)",
                  border: isOpen ? "1px solid rgba(0,122,255,0.28)" : "1px solid var(--wiz-divider)",
                }}
              >
                {/* Trigger */}
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  className="w-full text-left px-6 py-5 flex items-center justify-between gap-4 transition-colors duration-150"
                  style={{
                    background: isOpen ? "var(--wiz-hover)" : "transparent",
                  }}
                  onMouseEnter={(e) => {
                    if (!isOpen) e.currentTarget.style.background = "var(--wiz-hover)";
                  }}
                  onMouseLeave={(e) => {
                    if (!isOpen) e.currentTarget.style.background = isOpen ? "var(--wiz-hover)" : "transparent";
                  }}
                >
                  <span
                    className="text-[15px] md:text-[16px] leading-[24px] font-medium"
                    style={{ color: "var(--wiz-text)" }}
                  >
                    {faq.question}
                  </span>

                  {/* Icon */}
                  <span
                    className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-transform duration-200"
                    style={{
                      background: isOpen ? "hsl(var(--primary))" : "var(--wiz-divider)",
                      transform: isOpen ? "rotate(45deg)" : "rotate(0deg)",
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path
                        d="M6 2V10M2 6H10"
                        stroke={isOpen ? "#ffffff" : "var(--wiz-muted)"}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </button>

                {/* Content */}
                {isOpen && (
                  <div className="px-6 pb-5" style={{ borderTop: "1px solid var(--wiz-divider)" }}>
                    <p className="pt-4 text-[15px] leading-[24px]" style={{ color: "var(--wiz-muted)" }}>
                      {faq.answer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AIToolsFAQ;
