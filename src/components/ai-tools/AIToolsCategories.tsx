import { Check } from "lucide-react";

const categories = [
  {
    title: "AI Micro SaaS",
    description:
      "For focused product ideas that solve one clear problem well, AI Micro SaaS can turn a niche workflow or business concept into a lightweight digital product with real utility.",
    bullets: [
      "Single-purpose product ideas",
      "Niche audience solutions",
      "Lightweight MVP direction",
      "Focused user journeys",
      "AI-assisted interactions",
      "Product-first thinking",
    ],
    link: "Explore this category",
  },
  {
    title: "AI Chatbot",
    description:
      "For businesses that need a smarter way to guide users, answer recurring questions, or improve the first layer of communication without relying on a static contact flow.",
    bullets: [
      "Lead qualification support",
      "Customer guidance flows",
      "FAQ interaction layers",
      "Service inquiry handling",
      "AI-assisted support journeys",
      "Better response structure",
    ],
    link: "Explore this category",
  },
  {
    title: "AI Internal Tools",
    description:
      "For teams and businesses dealing with repetitive internal work, slow processes, or scattered operations that need a more structured and useful system behind the scenes.",
    bullets: [
      "Repetitive task reduction",
      "Internal workflow support",
      "Smarter admin processes",
      "Team-facing utility tools",
      "Organized operational flows",
      "Practical AI assistance",
    ],
    link: "Explore this category",
  },
  {
    title: "AI Lead Generators",
    description:
      "For businesses that want a more interactive and useful way to attract, qualify, and convert interest into better inquiries through a custom AI-led experience.",
    bullets: [
      "Better inquiry quality",
      "Interactive lead capture",
      "Guided input flows",
      "Pre-qualified contact intent",
      "AI-assisted conversion paths",
      "Higher-value lead entry",
    ],
    link: "Explore this category",
  },
];

const AIToolsCategories = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto max-w-[1100px] px-4">
        {/* Header */}
        <div className="mb-14 text-center md:mb-16">
          <h2 className="fl-section-title text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            AI Custom Tool Categories
          </h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px]" style={{ color: "var(--wiz-muted)" }}>
            Each category represents a different type of solution — find the one that matches your need.
          </p>
        </div>

        {/* 2x2 grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {categories.map((cat) => (
            <div
              key={cat.title}
              className="group relative overflow-hidden rounded-[24px] transition-all duration-200"
              style={{
                background: "var(--wiz-surface)",
                border: "1px solid var(--wiz-divider)",
                boxShadow: "var(--wiz-shadow)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "rgba(0,122,255,0.22)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--wiz-divider)";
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
                {/* Title */}
                <h3
                  className="text-[22px] font-semibold leading-[30px] tracking-[-0.01em]"
                  style={{ color: "var(--wiz-text)" }}
                >
                  {cat.title}
                </h3>

                {/* Description */}
                <p className="mt-3 text-[15px] leading-[24px]" style={{ color: "var(--wiz-muted)" }}>
                  {cat.description}
                </p>

                {/* Inner panel — bullets */}
                <div
                  className="mt-6 rounded-[16px] p-4"
                  style={{
                    background: "var(--wiz-surface-2)",
                    border: "1px solid var(--wiz-divider)",
                  }}
                >
                  <ul className="space-y-3">
                    {cat.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-3">
                        <Check className="mt-[3px] h-4 w-4 shrink-0" style={{ color: "hsl(var(--primary))" }} />
                        <span className="text-[14px] leading-[21px]" style={{ color: "var(--wiz-text)" }}>
                          {bullet}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Text link */}
                <div className="mt-auto pt-6">
                  <a
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="inline-flex items-center gap-1.5 text-[14px] font-medium transition-opacity hover:opacity-80"
                    style={{ color: "hsl(var(--primary))" }}
                  >
                    {cat.link}
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-px">
                      <path
                        d="M5.25 3.5L8.75 7L5.25 10.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AIToolsCategories;
