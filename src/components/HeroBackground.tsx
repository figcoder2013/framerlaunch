import { useEffect, useState } from "react";

const HeroBackground = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;

    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();

    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    return () => obs.disconnect();
  }, []);

  /**
   * HERO BACKGROUND (contrast-safe):
   * - Keep blue as AMBIENCE (not fighting the wizard sheet edges)
   * - Calm center zone behind the form (stable separation)
   * - Softer ring + moved focal point so glow doesn't "hit" the sheet
   * - Keep vignette to frame content
   */

  const style = isDark
    ? {
        backgroundColor: "#000000",
        backgroundImage: `
          /* 0) Calm center zone (reduces blue collision with sheet edges) */
          radial-gradient(980px 720px at 50% 62%,
            rgba(0,0,0,0.62) 0%,
            rgba(0,0,0,0.34) 40%,
            rgba(0,0,0,0.00) 74%
          ),

          /* 1) Soft spotlight ABOVE the wizard (ambience, not directly on sheet) */
          radial-gradient(1200px 860px at 50% 44%,
            rgba(0,122,255,0.14) 0%,
            rgba(0,122,255,0.08) 36%,
            rgba(0,122,255,0.00) 72%
          ),

          /* 2) Ring halo: softened so it doesn't outline the sheet too harshly */
          radial-gradient(900px 720px at 50% 62%,
            rgba(0,122,255,0.00) 0%,
            rgba(0,122,255,0.00) 52%,
            rgba(0,122,255,0.18) 62%,
            rgba(0,122,255,0.10) 68%,
            rgba(0,122,255,0.00) 80%
          ),

          /* 3) Very subtle base lift (keeps it premium, not flat) */
          radial-gradient(1000px 560px at 50% 100%,
            rgba(0,122,255,0.08) 0%,
            rgba(0,122,255,0.00) 72%
          ),

          /* 4) Vignette: corners darker => sheet pops */
          radial-gradient(1500px 1100px at 50% 55%,
            rgba(0,0,0,0.00) 34%,
            rgba(0,0,0,0.58) 78%,
            rgba(0,0,0,0.90) 100%
          )
        `,
      }
    : {
        backgroundColor: "#F5F5F7",
        backgroundImage: `
          /* 0) Calm center zone (keeps background from competing with sheet) */
          radial-gradient(980px 720px at 50% 62%,
            rgba(245,245,247,0.95) 0%,
            rgba(245,245,247,0.72) 42%,
            rgba(245,245,247,0.00) 76%
          ),

          /* 1) Soft spotlight ABOVE the wizard */
          radial-gradient(1200px 860px at 50% 44%,
            rgba(0,122,255,0.10) 0%,
            rgba(0,122,255,0.05) 38%,
            rgba(0,122,255,0.00) 76%
          ),

          /* 2) Ring halo (lighter than dark mode) */
          radial-gradient(900px 720px at 50% 62%,
            rgba(0,122,255,0.00) 0%,
            rgba(0,122,255,0.00) 54%,
            rgba(0,122,255,0.12) 64%,
            rgba(0,122,255,0.06) 70%,
            rgba(0,122,255,0.00) 82%
          ),

          /* 3) Gentle neutral diffusion */
          radial-gradient(1200px 900px at 50% 55%,
            rgba(255,255,255,0.70) 0%,
            rgba(255,255,255,0.00) 72%
          ),

          /* 4) Light vignette (subtle) */
          radial-gradient(1500px 1100px at 50% 55%,
            rgba(245,245,247,0.00) 42%,
            rgba(229,229,234,0.50) 82%,
            rgba(229,229,234,0.78) 100%
          )
        `,
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      <div className="absolute inset-0" style={style} />

      {/* Ultra-soft anti-banding layer (reduced so it doesn't wash contrast) */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark ? "rgba(0,0,0,0.10)" : "rgba(245,245,247,0.14)",
          filter: "blur(28px)",
        }}
      />
    </div>
  );
};

export default HeroBackground;
