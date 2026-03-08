import { useState } from "react";

const faqs = [
  {
    question: "What can I request?",
    answer:
      "You can request a new website, a UI/UX design, or both. Each path produces a result tailored to your exact scope.",
  },
  {
    question: "What if I already have a website?",
    answer:
      "That works too. If you have an existing website and want it redesigned, you can still choose a new website direction, updated design, or both. Just describe what exists and what should change.",
  },
  {
    question: "What do I actually get?",
    answer:
      "A clear, structured plan built around what you described. It covers what your website should communicate, how it should be organised, and what it should lead visitors to do next.",
  },
  {
    question: "Can I give feedback after I see the result?",
    answer:
      "Yes. Once you review what AI prepared, you can leave a comment or a direction. AI will take that into account and give you a refined version before we move to the next step together.",
  },
  {
    question: "Is there any commitment before I see results?",
    answer:
      "None. AI prepares your plan for free, with no payment or commitment required. If you'd like to move forward, that's when we discuss next steps together.",
  },
  {
    question: "Can I choose the language for my content?",
    answer:
      "Yes. In the notes field at the end of the form, you can specify which language you'd like AI to use when preparing your plan and content.",
  },
  {
    question: "What happens to the information I share?",
    answer: "Your input is used only to prepare your plan. It is not shared, sold, or used for anything else.",
  },
];

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section id="faq" className="py-20 md:py-32" style={{ background: "var(--wiz-surface)" }}>
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Header */}
        <div className="text-center mb-14 md:mb-16">
          <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">Common questions</h2>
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
