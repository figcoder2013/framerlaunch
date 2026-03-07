const tools = [
  {
    name: "Figma",
    description:
      "Used to design interface systems by defining layout structure, typography scales, color systems, and reusable UI patterns before development begins.",
    logo: (
      <svg viewBox="0 0 38 57" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem]">
        <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0Z" fill="currentColor" />
        <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0Z" fill="currentColor" opacity={0.86} />
        <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19Z" fill="currentColor" opacity={0.9} />
        <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" fill="currentColor" opacity={0.68} />
        <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" fill="currentColor" opacity={0.78} />
      </svg>
    ),
  },
  {
    name: "Framer",
    description:
      "Used to build polished CMS websites with smooth animations and a live preview that makes the project instantly visible.",
    logo: (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem]">
        <path d="M12 12h40v13.333H38.667L25.333 12H12Z" fill="currentColor" />
        <path d="M25.333 25.333h13.334L52 38.667H38.667L25.333 25.333Z" fill="currentColor" opacity={0.86} />
        <path d="M25.333 38.667H12L25.333 52V38.667Z" fill="currentColor" opacity={0.72} />
      </svg>
    ),
  },
  {
    name: "Bolt.new",
    description:
      "Used to generate a first website structure from prompts, then refine and polish the result into a fully structured page.",
    logo: (
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem]">
        <path d="M27.5 4.5 11 26.5h10.75L19.5 43.5 36.5 21.5H25.75L27.5 4.5Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: "Lovable.dev",
    description:
      "Used to build AI tools, SaaS products, and PWA applications where functional workflows and rapid iteration shape the product.",
    logo: (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem]">
        <path
          d="M32 52c-.9 0-1.8-.25-2.55-.76C21.03 46.1 11 38.35 11 26.92 11 18.4 17.55 12 25.4 12c4.4 0 8.04 1.84 10.1 5.1 2.07-3.26 5.7-5.1 10.1-5.1C53.45 12 60 18.4 60 26.92c0 11.43-10.03 19.18-18.45 24.32A4.7 4.7 0 0 1 39 52h-7Z"
          fill="currentColor"
        />
        <path
          d="M23.5 25.5c2.9-2.8 5.77-1.93 8.5.6 2.73-2.53 5.6-3.4 8.5-.6"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          opacity={0.18}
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
            Each project moves through the tools that best support the result — whether that means clearer interface
            structure, faster iteration, or a more flexible final build.
          </p>
        </div>

        <div className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:mt-20 lg:grid-cols-4 lg:gap-8">
          {tools.map((tool) => (
            <div
              key={tool.name}
              className="group relative overflow-hidden rounded-[28px] border border-border/70 bg-card/92 p-8 transition-colors duration-200 hover:border-primary/15 lg:min-h-[336px] lg:p-9"
            >
              <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-foreground/10 to-transparent" />

              <div className="relative z-10 flex h-full flex-col">
                <div className="flex min-h-[104px] items-start">
                  <div className="flex h-[4.9rem] w-[4.9rem] items-center justify-start text-foreground/82">
                    {tool.logo}
                  </div>
                </div>

                <div className="pt-1">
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
