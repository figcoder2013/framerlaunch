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
   * RADICAL CHANGE (stable contrast, no "random glow blobs"):
   * - One CENTERED spotlight (soft illumination) behind the wizard area
   * - One RING halo (gives contrast around edges, not only top)
   * - One vignette (darkens corners so the sheet pops)
   *
   * No neon: controlled opacity + wide fades.
   * No movement: contrast stays consistent (we can add subtle opacity pulse later if wanted).
   */

  const style = isDark
    ? {
        backgroundColor: "#000000",
        backgroundImage: `
          /* 1) Soft spotlight behind wizard area */
          radial-gradient(1100px 780px at 50% 62%,
            rgba(0,122,255,0.16) 0%,
            rgba(0,122,255,0.10) 35%,
            rgba(0,122,255,0.00) 72%
          ),

          /* 2) Ring halo: strongest near sheet edges */
          radial-gradient(760px 620px at 50% 62%,
            rgba(0,122,255,0.00) 0%,
            rgba(0,122,255,0.00) 46%,
            rgba(0,122,255,0.34) 58%,
            rgba(0,122,255,0.18) 64%,
            rgba(0,122,255,0.00) 76%
          ),

          /* 3) Very subtle secondary blue lift (keeps it premium, not flat) */
          radial-gradient(900px 520px at 50% 100%,
            rgba(0,122,255,0.10) 0%,
            rgba(0,122,255,0.00) 70%
          ),

          /* 4) Vignette: corners darker => sheet pops */
          radial-gradient(1400px 1000px at 50% 55%,
            rgba(0,0,0,0.00) 35%,
            rgba(0,0,0,0.55) 78%,
            rgba(0,0,0,0.88) 100%
          )
        `,
      }
    : {
        backgroundColor: "#F5F5F7",
        backgroundImage: `
          /* 1) Soft spotlight behind wizard area */
          radial-gradient(1100px 780px at 50% 62%,
            rgba(0,122,255,0.12) 0%,
            rgba(0,122,255,0.06) 38%,
            rgba(0,122,255,0.00) 76%
          ),

          /* 2) Ring halo (lighter than dark mode) */
          radial-gradient(760px 620px at 50% 62%,
            rgba(0,122,255,0.00) 0%,
            rgba(0,122,255,0.00) 48%,
            rgba(0,122,255,0.18) 60%,
            rgba(0,122,255,0.10) 66%,
            rgba(0,122,255,0.00) 78%
          ),

          /* 3) Gentle neutral diffusion */
          radial-gradient(1200px 900px at 50% 55%,
            rgba(255,255,255,0.70) 0%,
            rgba(255,255,255,0.00) 72%
          ),

          /* 4) Light vignette (subtle) */
          radial-gradient(1400px 1000px at 50% 55%,
            rgba(245,245,247,0.00) 42%,
            rgba(229,229,234,0.55) 82%,
            rgba(229,229,234,0.80) 100%
          )
        `,
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      <div className="absolute inset-0" style={style} />
      {/* Optional ultra-soft blur layer (keeps it premium, not "banded") */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark ? "rgba(0,0,0,0.18)" : "rgba(245,245,247,0.22)",
          filter: "blur(42px)",
        }}
      />
    </div>
  );
};

export default HeroBackground;
