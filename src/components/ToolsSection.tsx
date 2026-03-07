const tools = [
  {
    name: "Figma",
    description:
      "Design systems, prototypes, and visual direction — all structured for handoff.",
    logo: (
      <svg viewBox="0 0 38 57" fill="none" className="w-16 h-16 text-foreground/80">
        <path
          d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0Z"
          fill="currentColor"
        />
        <path
          d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0Z"
          fill="currentColor"
          opacity={0.7}
        />
        <path
          d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19Z"
          fill="currentColor"
          opacity={0.7}
        />
        <path
          d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5Z"
          fill="currentColor"
          opacity={0.5}
        />
        <path
          d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5Z"
          fill="currentColor"
          opacity={0.6}
        />
      </svg>
    ),
  },
  {
    name: "Framer",
    description:
      "Publish fast, responsive websites with built-in CMS and interactions.",
    logo: (
      <svg viewBox="0 0 48 48" fill="none" className="w-16 h-16 text-foreground/80">
        <path d="M8 8h32v16H24L8 8Z" fill="currentColor" />
        <path d="M8 24h16l16 16H8V24Z" fill="currentColor" opacity={0.7} />
        <path d="M8 24h16v16L8 24Z" fill="currentColor" opacity={0.5} />
      </svg>
    ),
  },
  {
    name: "Bolt.new",
    description:
      "Scaffold full-stack apps with AI — from idea to working prototype in minutes.",
    logo: (
      <svg viewBox="0 0 48 48" fill="none" className="w-16 h-16 text-foreground/80">
        <path
          d="M28 4L10 28h12l-2 16L38 20H26l2-16Z"
          fill="currentColor"
          opacity={0.85}
        />
      </svg>
    ),
  },
  {
    name: "Lovable.dev",
    description:
      "Build and iterate on production apps with an AI-native development workflow.",
    logo: (
      <svg viewBox="0 0 48 48" fill="none" className="w-16 h-16 text-foreground/80">
        <path
          d="M24 42s-16-9.2-16-20.4C8 14.1 13.4 8 20 8c3.2 0 6.2 1.6 8 4a9.8 9.8 0 0 1 8-4c6.6 0 12 6.1 12 13.6C44 32.8 28 42 24 42Z"
          fill="currentColor"
          opacity={0.8}
        />
      </svg>
    ),
  },
];

const ToolsSection = () => {
  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-[-0.02em] text-foreground">
            Tools we work with
          </h2>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto text-[16px] leading-relaxed">
            We use the best modern tools to design, build, and ship — so your
            project moves fast without cutting corners.
          </p>
        </div>

        {/* Card grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 max-w-6xl mx-auto">
          {tools.map((tool) => (
            <div
              key={tool.name}
              className="rounded-2xl border border-border/60 bg-card p-8 lg:p-10 hover:border-primary/15 transition-colors duration-200"
            >
              <div className="mb-5">{tool.logo}</div>
              <h3 className="text-lg font-semibold text-foreground">
                {tool.name}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                {tool.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ToolsSection;
