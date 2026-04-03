import { useEffect, useState } from "react";

const blocks = [
  {
    title: "Guided discovery",
    copy: "The wizard form asks predefined questions designed to extract exactly what you need from a website. Each answer shapes the AI Website Plan so the output reflects what your business actually needs to communicate.",
  },
  {
    title: "Refine the plan together",
    copy: "Once your AI Website Plan is generated, you can add a comment, a direction, or a specific priority. The platform regenerates a refined plan based on your input so what you arrive with already reflects your thinking.",
  },
  {
    title: "Every project is built individually",
    copy: "The AI Website Plan is a working foundation, not a locked deliverable. Specific requirements, priorities, and individual goals are defined together in direct communication before any build begins.",
  },
];

const CreatorBusinessModel = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const containerStyle = isDark
    ? {
        background: "#060A12",
        border: "1px solid rgba(0,122,255,0.18)",
        boxShadow: "0 34px 110px rgba(0,0,0,0.5)",
      }
    : {
        background: "#EEF4FF",
        border: "1px solid rgba(0,122,255,0.22)",
        boxShadow: "0 20px 60px rgba(0,122,255,0.14)",
      };

  const glowStyle = isDark
    ? {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 0%, rgba(0,122,255,0.18) 0%, rgba(0,122,255,0.08) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.14) 0%, rgba(0,122,255,0.06) 46%, rgba(0,122,255,0.00) 84%)",
      }
    : {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 0%, rgba(0,122,255,0.08) 0%, rgba(0,122,255,0.04) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.06) 0%, rgba(0,122,255,0.02) 46%, rgba(0,122,255,0.00) 84%)",
      };

  const kickerStyle = isDark
    ? {
        backgroundImage:
          "linear-gradient(90deg, rgba(210,222,240,0.72) 0%, rgba(245,247,251,0.92) 50%, rgba(210,222,240,0.72) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      }
    : {
        backgroundImage:
          "linear-gradient(90deg, var(--fl-wiz-kicker-edge) 0%, var(--fl-wiz-kicker-center) 50%, var(--fl-wiz-kicker-edge) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      };

  const h2Style = isDark
    ? {
        backgroundImage:
          "linear-gradient(90deg, rgba(245,247,251,0.64) 0%, rgba(255,255,255,0.995) 50%, rgba(245,247,251,0.64) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      }
    : {
        backgroundImage:
          "linear-gradient(90deg, var(--fl-section-title-edge) 0%, var(--fl-section-title-center) 50%, var(--fl-section-title-edge) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      };

  const pColor = isDark ? "rgba(220,232,248,0.82)" : "var(--wiz-muted)";
  const blockTitleColor = isDark ? "rgba(245,247,251,0.92)" : "var(--wiz-text)";
  const blockCopyColor = isDark ? "rgba(220,232,248,0.72)" : "var(--wiz-muted)";
  const dividerColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,122,255,0.12)";
  const badgeBg = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,122,255,0.08)";
  const badgeBorder = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,122,255,0.18)";
  const badgeColor = isDark ? "rgba(220,232,248,0.72)" : "var(--wiz-muted)";
  const screenshotBg = isDark ? "#111b26" : "#dbe6f7";
  const screenshotBorder = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,20,60,0.1)";

  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div className="relative overflow-hidden rounded-[28px] px-8 py-16 md:px-16 md:py-20" style={containerStyle}>
          {/* Glow */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none" style={glowStyle} />

          <div className="relative z-10">
            {/* Badge */}
            <div className="flex justify-center mb-6">
              <span
                className="inline-flex items-center px-4 py-1.5 rounded-full text-[12px] font-medium tracking-[0.04em]"
                style={{ background: badgeBg, border: `1px solid ${badgeBorder}`, color: badgeColor }}
              >
                AI-powered planning · Real-time delivery
              </span>
            </div>

            {/* Kicker */}
            <div className="text-center">
              <span className="text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em]" style={kickerStyle}>
                FigCoder
              </span>
            </div>

            {/* H2 */}
            <h2
              className="mt-3 text-center text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1"
              style={h2Style}
            >
              From a structured plan to a finished product
            </h2>

            {/* Intro */}
            <p
              className="mt-4 mx-auto text-left md:text-center text-[16px] md:text-[17px] leading-[28px] max-w-[620px]"
              style={{ color: pColor }}
            >
              The AI generated plan gives you a structured starting point with clear direction and scope. From there,
              the process continues through direct collaboration where your specific requirements shape the final
              product. Interface preferences such as dark or light mode can also be defined, allowing the experience to
              match the way your users prefer to interact.
            </p>

            {/* Screenshot 16:9 */}
            <div
              className="mt-10 w-full overflow-hidden rounded-[16px]"
              style={{
                aspectRatio: "16/9",
                background: screenshotBg,
                border: `1px solid ${screenshotBorder}`,
              }}
            >
              <img
                src="https://i.postimg.cc/5NXqMs07/Fig-Coder-Creator-page.jpg"
                alt="FigCoder platform — Lovable.dev dashboard"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                }}
              />
            </div>

            {/* 3 blocks */}
            <div
              className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-0"
              style={{ borderTop: `1px solid ${dividerColor}` }}
            >
              {blocks.map((block, i) => (
                <div
                  key={block.title}
                  className={`py-6 md:py-0 ${i > 0 ? "border-t md:border-t-0 md:border-l" : ""}`}
                  style={{ borderColor: dividerColor }}
                >
                  <div className={`${i > 0 ? "md:pl-8" : ""} ${i === 0 ? "md:pr-8" : ""} pt-6`}>
                    <h3 className="text-[16px] font-semibold leading-[24px]" style={{ color: blockTitleColor }}>
                      {block.title}
                    </h3>
                    <p className="mt-3 text-[14px] leading-[26px]" style={{ color: blockCopyColor }}>
                      {block.copy}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CreatorBusinessModel;
