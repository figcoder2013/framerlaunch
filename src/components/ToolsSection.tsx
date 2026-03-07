const tools = [
  {
    name: "Figma",
    description:
      "Used to design interface systems by defining layout structure, typography scales, color systems, and reusable UI patterns before development begins.",
    logo: (
      <svg viewBox="0 0 38 57" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem] text-foreground/80">
        <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0Z" fill="currentColor" />
        <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0Z" fill="currentColor" opacity={0.84} />
        <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19Z" fill="currentColor" opacity={0.88} />
        <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" fill="currentColor" opacity={0.68} />
        <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" fill="currentColor" opacity={0.76} />
      </svg>
    ),
  },
  {
    name: "Framer",
    description:
      "Used to build polished CMS websites with smooth animations and a live preview that makes the project instantly visible.",
    logo: (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem] text-foreground/80">
        <path d="M14 14h36v14H32L14 14Z" fill="currentColor" />
        <path d="M14 28h18l18 18H32L14 28Z" fill="currentColor" opacity={0.86} />
        <path d="M32 46V28h18L32 46Z" fill="currentColor" opacity={0.72} />
      </svg>
    ),
  },
  {
    name: "Bolt.new",
    description:
      "Used to generate a first website structure from prompts, then refine and polish the result into a fully structured page.",
    logo: (
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem] text-foreground/80">
        <path d="M28 4L10 28h12l-2 16L38 20H26l2-16Z" fill="currentColor" opacity={0.9} />
      </svg>
    ),
  },
  {
    name: "Lovable.dev",
    description:
      "Used to build AI tools, SaaS products, and PWA applications where functional workflows and rapid iteration shape the product.",
    logo: (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem] text-foreground/80">
        <path
          d="M32 51.5c-.7 0-1.4-.2-2-.6C22.1 46 12 38.4 12 26.8 12 18.6 18.4 13 25.6 13c4.1 0 7.5 1.7 9.8 4.9 2.3-3.2 5.8-4.9 9.8-4.9C52.6 13 59 18.6 59 26.8c0 11.6-10.1 19.2-18 24.1-.6.4-1.3.6-2 .6H32Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
];

const ToolsSection = () => {
  return (
    <section className="bg-[#F6F9FF] py-20 dark:bg-[#050117] md:py-32">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="fl-section-title text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            Built with the right tools
          </h2>
          <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">
            Each project moves through the tools that best support the result whether that means clearer interface
            structure, faster iteration, or a more flexible final build.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:mt-20 lg:grid-cols-4 lg:gap-8">
          {tools.map((tool) => (
            <div
              key={tool.name}
              className="group relative overflow-hidden rounded-[28px] border border-border/70 bg-card/90 p-8 transition-colors duration-200 hover:border-primary/15 lg:min-h-[320px] lg:p-9"
            >
              <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-foreground/10 to-transparent" />

              <div className="relative z-10 flex h-full flex-col">
                <div className="flex min-h-[92px] items-start">
                  <div className="flex h-[4.75rem] w-[4.75rem] items-center justify-start text-foreground/80">
                    {tool.logo}
                  </div>
                </div>

                <div className="pt-2">
                  <h3 className="text-[1.05rem] font-semibold tracking-[-0.02em] text-foreground">{tool.name}</h3>
                  <p className="mt-3 text-[15px] leading-7 text-muted-foreground">{tool.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ToolsSection;
