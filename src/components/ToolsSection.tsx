const tools = [
  {
    name: "Figma",
    description:
      "Used to design interface systems by defining layout structure, typography scales, color systems, and reusable UI patterns before development begins.",
    logo: (
      <svg viewBox="0 0 38 57" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem]">
        <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0Z" fill="currentColor" />
        <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0Z" fill="currentColor" />
        <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19Z" fill="currentColor" />
        <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z" fill="currentColor" />
        <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: "Framer",
    description:
      "Used to build polished CMS websites with smooth animations and a live preview that makes the project instantly visible.",
    logo: (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem]">
        <path d="M5 3h14v6h-7L5 3Z" fill="currentColor" />
        <path d="M5 9h7l7 7H12L5 9Z" fill="currentColor" />
        <path d="M5 9h7v7L5 9Z" fill="currentColor" />
        <path d="M12 16h7l-7 5v-5Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: "Bolt.new",
    description:
      "Used to generate a first website structure from prompts, then refine and polish the result into a fully structured page.",
    logo: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-[4.1rem] w-[4.1rem]">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M8.64368 11.7731C7.91976 11.7731 7.20901 11.5147 6.80099 10.9591L6.65707 11.6143L4 13L4.28684 11.6143L6.22186 3H8.59103L7.9066 6.03634C8.45941 5.44199 8.97273 5.22234 9.63083 5.22234C11.0523 5.22234 12 6.1397 12 7.81938C12 9.55074 10.9076 11.7731 8.64368 11.7731ZM9.55186 8.31036C9.55186 9.11144 8.97273 9.71871 8.22249 9.71871C7.8013 9.71871 7.4196 9.56366 7.16952 9.29233L7.53806 7.70309C7.81447 7.43176 8.13036 7.27671 8.49889 7.27671C9.06486 7.27671 9.55186 7.69017 9.55186 8.31036Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    name: "Lovable.dev",
    description:
      "Used to build AI tools, SaaS products, and PWA applications where functional workflows and rapid iteration shape the product.",
    logo: (
      <svg viewBox="0 0 256 256" fill="none" aria-hidden="true" className="h-[4.25rem] w-[4.25rem]">
        <path
          d="M128 216s-72-40.8-72-90.4C56 92.1 80.3 64 110 64c14.4 0 27.8 7.2 36 18 8.2-10.8 21.6-18 36-18 29.7 0 54 28.1 54 61.6C236 175.2 164 216 128 216Z"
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
