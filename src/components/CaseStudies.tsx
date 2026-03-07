import { Button } from "@/components/ui/button";

const caseStudies = [
  {
    type: "Website",
    title: "Clarifying a service website before the build begins",
    description:
      "A structured website direction focused on clearer messaging, stronger page hierarchy, and a more conversion-ready foundation before implementation starts.",
    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&auto=format&fit=crop&q=80",
    cta: "View case study →",
  },
  {
    type: "UI/UX Design",
    title: "Turning scattered ideas into a cleaner interface system",
    description:
      "A UI/UX direction built to improve layout clarity, visual consistency, and the way users understand the product from the first screen onward.",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
    cta: "View case study →",
  },
  {
    type: "Website + UI/UX",
    title: "Combining strategy, design, and build into one delivery path",
    description:
      "A complete project direction where website structure, interface design, and implementation planning work together as one aligned outcome.",
    image: "https://images.unsplash.com/photo-1559028012-481c04fa702d?w=800&auto=format&fit=crop&q=80",
    cta: "View case study →",
  },
];

const CaseStudies = () => {
  return (
    <section className="bg-[#F6F9FF] py-20 dark:bg-[#050117] md:py-32" id="case-studies">
      <div className="container mx-auto max-w-[1100px] px-4">
        <div className="mb-16 text-center md:mb-18">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">Case Studies</h2>

          <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-[26px] text-muted-foreground">
            A closer look at how different projects can move through website strategy, UI/UX direction, or a combined
            delivery path with clearer structure and implementation confidence.
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
          {caseStudies.map((study) => (
            <article
              key={study.title}
              className="group relative overflow-hidden rounded-[24px] transition-[border-color,background-color] duration-300"
              style={{
                background: "var(--wiz-surface)",
                border: "1px solid var(--wiz-divider)",
                boxShadow: "var(--wiz-shadow)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "rgba(0,122,255,0.24)";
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

              <div className="relative z-10 flex h-full flex-col">
                <div className="overflow-hidden">
                  <div className="aspect-[16/10] overflow-hidden">
                    <img
                      src={study.image}
                      alt={study.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6 sm:p-7 md:p-8">
                  <div
                    className="mb-6 flex items-center justify-between pb-5"
                    style={{ borderBottom: "1px solid var(--wiz-divider)" }}
                  >
                    <span
                      className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                      style={{
                        background: "var(--wiz-selected-tint)",
                        color: "var(--wiz-text)",
                      }}
                    >
                      {study.type}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col">
                    <h3 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-foreground">
                      {study.title}
                    </h3>

                    <p className="mt-3 text-[15px] leading-[24px] text-muted-foreground">{study.description}</p>

                    <div className="mt-6 pt-1">
                      <a
                        href="#"
                        className="text-[14px] font-medium transition-colors"
                        style={{ color: "hsl(var(--primary))" }}
                      >
                        {study.cta}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Button variant="outline" className="h-11 rounded-full border-border px-5 text-foreground hover:bg-secondary">
            All CaseStudies
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CaseStudies;
