const tools = [
  {
    name: "Figma",
    description:
      "Used to design interface systems by defining layout structure, typography scales, color systems, and reusable UI patterns before build begins.",
    logo: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 346 512.36"
        fill="none"
        aria-hidden="true"
        className="h-[4.25rem] w-[4.25rem]"
      >
        <g fillRule="nonzero">
          <path
            fill="currentColor"
            d="M172.53 246.9c0-42.04 34.09-76.11 76.12-76.11h11.01c.3.01.63-.01.94-.01 47.16 0 85.4 38.25 85.4 85.4 0 47.15-38.24 85.39-85.4 85.39-.31 0-.64-.01-.95-.01l-11 .01c-42.03 0-76.12-34.09-76.12-76.12V246.9z"
          />
          <path
            fill="currentColor"
            d="M0 426.98c0-47.16 38.24-85.41 85.4-85.41l87.13.01v84.52c0 47.65-39.06 86.26-86.71 86.26C38.67 512.36 0 474.13 0 426.98z"
          />
          <path
            fill="currentColor"
            d="M172.53.01v170.78h87.13c.3-.01.63.01.94.01 47.16 0 85.4-38.25 85.4-85.4C346 38.24 307.76 0 260.6 0c-.31 0-.64.01-.95.01h-87.12z"
          />
          <path
            fill="currentColor"
            d="M0 85.39c0 47.16 38.24 85.4 85.4 85.4h87.13V.01H85.39C38.24.01 0 38.24 0 85.39z"
          />
          <path
            fill="currentColor"
            d="M0 256.18c0 47.16 38.24 85.4 85.4 85.4h87.13V170.8H85.39C38.24 170.8 0 209.03 0 256.18z"
          />
        </g>
      </svg>
    ),
  },
  {
    name: "Framer",
    description:
      "Used to build polished CMS websites with smooth animations and a live preview that makes the project instantly visible.",
    logo: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 341 511.492"
        fill="none"
        aria-hidden="true"
        className="h-[4.25rem] w-[4.25rem]"
      >
        <path
          fill="currentColor"
          fillRule="nonzero"
          clipRule="evenodd"
          d="M170.5 340.995v170.497L0 340.992V170.5h170.5L0 0h341v170.5H170.5L341 340.999z"
        />
      </svg>
    ),
  },
  {
    name: "Bolt.new",
    description:
      "Used to generate a first website structure from prompts, then refine and polish the result into a fully structured page.",
    logo: (
      <svg
        viewBox="0 0 512 512"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        aria-hidden="true"
        className="h-[4.55rem] w-[4.55rem]"
      >
        <path
          d="M505.998 130.999v250c0 69-56 124.999-125 124.999h-250C62 505.998 6 449.998 6 380.998v-250C6 62 62 6 131 6h250c69 0 124.999 56 124.999 125z"
          fill="currentColor"
          opacity={0.12}
        />
        <path
          d="M276.124 373.905c-22.625 0-44.844-8.063-57.594-25.438l-4.5 20.469-83.031 43.312 8.969-43.312 60.468-269.187h74.031l-21.375 94.875c17.25-18.563 33.313-25.438 53.875-25.438 44.406 0 74.031 28.688 74.031 81.156 0 54.125-34.125 123.563-104.874 123.563zm28.374-108.219c0 25.031-18.093 44.031-41.562 44.031-13.156 0-25.062-4.844-32.875-13.344l11.5-49.656c8.625-8.468 18.5-13.312 30.031-13.312 17.688 0 32.906 12.906 32.906 32.281z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    name: "Lovable.dev",
    description:
      "Used to build AI tools, SaaS products, and PWAs where workflows and rapid iteration shape the product.",
    logo: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        fill="none"
        aria-hidden="true"
        className="h-[4.25rem] w-[4.25rem]"
      >
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M151.083 0c83.413 0 151.061 67.819 151.061 151.467v57.6h50.283c83.413 0 151.082 67.797 151.082 151.466 0 83.691-67.626 151.467-151.082 151.467H0V151.467C0 67.84 67.627 0 151.083 0z"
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
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            Built with the right tools
          </h2>
          <p className="mt-5 text-[16px] leading-relaxed text-muted-foreground">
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
