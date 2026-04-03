import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const CREATOR_URL = "/creator";
const features = ["UI/UX Designer and AI developer", "Product thinking", "Individual execution"];

const CustomTools = () => {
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
    ? { background: "#060A12", border: "1px solid rgba(0,122,255,0.18)", boxShadow: "0 34px 110px rgba(0,0,0,0.5)" }
    : {
        background: "#EEF4FF",
        border: "1px solid rgba(0,122,255,0.22)",
        boxShadow: "0 20px 60px rgba(0,122,255,0.14)",
      };

  const glowStyle = isDark
    ? {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 20%, rgba(0,122,255,0.22) 0%, rgba(0,122,255,0.10) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.16) 0%, rgba(0,122,255,0.07) 46%, rgba(0,122,255,0.00) 84%)",
      }
    : {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 20%, rgba(0,122,255,0.10) 0%, rgba(0,122,255,0.05) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.08) 0%, rgba(0,122,255,0.03) 46%, rgba(0,122,255,0.00) 84%)",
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
  const featureColor = isDark ? "rgba(220,232,248,0.72)" : "var(--wiz-muted)";

  return (
    <section id="custom-tools" className="py-20 md:py-32">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div
          className="relative overflow-hidden rounded-[28px] px-8 py-16 md:px-16 md:py-20 text-center"
          style={containerStyle}
        >
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none" style={glowStyle} />
          <div className="relative z-10 flex flex-col items-center">
            <div className="text-[14px] leading-[20px] font-medium mb-6" style={kickerStyle}>
              Creator of FigCoder
            </div>
            <h2
              className="text-left md:text-center text-4xl md:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.1]"
              style={h2Style}
            >
              From clear direction to a finished product
            </h2>
            <p className="mt-6 text-left md:text-center text-[16px] md:text-[17px] leading-[28px] max-w-[580px]" style={{ color: pColor }}>
              FigCoder was created to remove confusion at the beginning of a project. The platform uses AI to structure
              ideas and generate a clear direction before any work begins. Once that direction is defined, I personally
              take over the process and turn the plan into a polished website, UI UX design, or custom product. Every
              project moves forward through direct collaboration, careful execution, and a focus on results that are
              ready to launch.
            </p>
            <div className="mt-8 flex flex-col items-start gap-y-1 md:flex-row md:flex-nowrap md:items-center md:justify-center md:gap-x-4 w-full md:w-auto">
              {features.map((feature, index) => (
                <div key={feature} className="flex items-center gap-2 md:gap-4">
                  <span
                    className="text-[13px] md:text-[15px] leading-[24px] font-medium whitespace-nowrap"
                    style={kickerStyle}
                  >
                    {feature}
                  </span>
                  {index < features.length - 1 && <span className="hidden md:inline" style={{ color: "hsl(var(--primary))", opacity: 0.7 }}>·</span>}
                </div>
              ))}
            </div>
            <Link
              to={CREATOR_URL}
              className="mt-10 inline-flex items-center justify-center gap-2 h-[52px] px-8 rounded-full text-[16px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
              style={{ background: "hsl(var(--primary))" }}
            >
              Meet the creator
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CustomTools;
