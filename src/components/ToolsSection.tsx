const tools = [
  {
    name: "Figma",
    description:
      "Used to design interface systems with clear layout structure, typography, color systems, and reusable UI patterns before development begins.",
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
      "Used to build polished CMS websites with smooth animations and a live preview that makes projects instantly visible online.",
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
      "Used to generate a first website structure from prompts, then refine and polish the result into a fully structured final page.",
    logo: (
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="h-[5.2rem] w-[5.2rem]">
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
      "Used to build AI tools, SaaS products, and PWAs where strong workflows and rapid iteration shape the final product.",
    logo: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        fill="none"
        aria-hidden="true"
        className="h-[4.05rem] w-[4.05rem]"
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
      <div className="container mx-auto max-w-[1100px] px-4">
        <div className="mb-16 text-center md:mb-18">
          <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
            Built with the right tools
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-[16px] leading-[26px] text-muted-foreground">
            Each project moves through the tools that best support the result whether that means clearer interface
            structure, faster iteration, or a more flexible final build.
          </p>
        </div>

        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
          {tools.map((tool) => (
            <div
              key={tool.name}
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

              <div className="relative z-10 flex h-full flex-col p-6 sm:p-7 md:p-8">
                <div
                  className="flex min-h-[112px] items-start justify-center"
                  style={{ borderBottom: "1px solid var(--wiz-divider)" }}
                >
                  <div className="flex h-[5.25rem] w-[5.25rem] items-start justify-center text-foreground/82">
                    {tool.logo}
                  </div>
                </div>

                <div className="pt-6">
                  <h3 className="text-[20px] leading-[28px] font-semibold tracking-[-0.01em] text-foreground">
                    {tool.name}
                  </h3>

                  <p className="mt-3 text-[15px] leading-[24px] text-muted-foreground">{tool.description}</p>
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
