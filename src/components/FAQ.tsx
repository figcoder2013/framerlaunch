import { useState } from "react";

const faqs = [
  {
    question: "Do I need to pay for my AI Website Plan?",
    answer:
      "No. Your AI Website Plan is created free of charge and without any obligation to pay. You will only be charged if you decide to work on a project together, whether it's a new website, UI UX design, or a complete project.",
  },
  {
    question: "What if I already have a website?",
    answer:
      "If you already have a website, simply describe what exists now and what you would like to change. The AI will analyze the current structure, identify what should stay, what needs improvement, and suggest a clear direction for the redesign.",
  },
  {
    question: "Can I give feedback after I see the result?",
    answer:
      "Yes. After you review the result, you can leave a comment or provide additional direction. The AI will take your feedback into account and generate a refined version before we move to the next step.",
  },
  {
    question: "What happens to the information I share?",
    answer:
      "The information you submit is used only to generate your plan and validate the submission. Your email is used only to confirm that a real person submitted the request and that the email address belongs to you.",
  },
  {
    question: "Can you build an AI custom tool for my business?",
    answer:
      "Yes. If your business has a specific workflow, we can build an AI custom tool tailored to your operations. This can include tools for content generation, sales support, scheduling, client communication, or other processes that help your business operate more efficiently.",
  },
  {
    question: "Who builds the final website?",
    answer:
      "The AI generates the initial plan and direction, which allows me to quickly understand your project before direct collaboration begins. The plan provides the core structure and project insight, while the final details and implementation are defined together to achieve the best possible result.",
  },
  {
    question: "Can I request changes after the first version?",
    answer:
      "Yes. The first version is a starting point, not a final limitation. If you want adjustments, we can refine the structure, direction, and content so the final result better fits your brand, goals, and audience.",
  },
];

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section id="faq" className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Header */}
        <div className="text-center mb-14 md:mb-16">
          <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">FAQ</h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p
            className="text-[16px] md:text-[17px] leading-[26px] max-w-xl mx-auto"
            style={{ color: "var(--wiz-muted)" }}
          >
            Everything you need to know before you start.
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
                    if (!isOpen) e.currentTarget.style.background = "transparent";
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

export default FAQ;
