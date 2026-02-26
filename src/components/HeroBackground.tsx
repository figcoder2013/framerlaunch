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
   * STATIC HERO BACKGROUND (no animated blobs):
   * - Synced Light/Dark
   * - Whole-hero blue wash (prevents flat monochrome)
   * - Center diffusion (keeps wizard zone clean)
   * - Bottom lift (prevents wizard bottom from melting at low brightness)
   * - Vignette to frame content
   */

  const style = isDark
    ? {
        backgroundColor: "#05070B",
        backgroundImage: `
          /* 1) Whole-hero blue fog wash */
          radial-gradient(1800px 1200px at 50% 40%,
            rgba(0,122,255,0.18) 0%,
            rgba(0,122,255,0.10) 34%,
            rgba(0,122,255,0.00) 78%
          ),

          /* 2) Center studio diffusion */
          radial-gradient(1250px 900px at 50% 60%,
            rgba(255,255,255,0.07) 0%,
            rgba(0,122,255,0.06) 28%,
            rgba(0,122,255,0.03) 48%,
            rgba(0,0,0,0.00) 78%
          ),

          /* 3) Bottom lift */
          radial-gradient(1700px 980px at 50% 102%,
            rgba(0,122,255,0.18) 0%,
            rgba(0,122,255,0.10) 40%,
            rgba(0,0,0,0.00) 82%
          ),

          /* 4) Vignette (softer bottom; avoids crushing the sheet) */
          radial-gradient(1700px 1200px at 50% 50%,
            rgba(0,0,0,0.00) 28%,
            rgba(0,0,0,0.52) 74%,
            rgba(0,0,0,0.86) 100%
          )
        `,
      }
    : {
        backgroundColor: "#F5F5F7",
        backgroundImage: `
          /* 1) Whole-hero blue mist wash */
          radial-gradient(1800px 1200px at 50% 40%,
            rgba(0,122,255,0.10) 0%,
            rgba(0,122,255,0.05) 40%,
            rgba(0,122,255,0.00) 82%
          ),

          /* 2) Center diffusion */
          radial-gradient(1250px 900px at 50% 60%,
            rgba(255,255,255,0.92) 0%,
            rgba(255,255,255,0.42) 44%,
            rgba(245,245,247,0.00) 84%
          ),

          /* 3) Bottom lift */
          radial-gradient(1700px 980px at 50% 102%,
            rgba(0,122,255,0.08) 0%,
            rgba(0,122,255,0.04) 44%,
            rgba(245,245,247,0.00) 86%
          ),

          /* 4) Light vignette */
          radial-gradient(1700px 1200px at 50% 50%,
            rgba(245,245,247,0.00) 42%,
            rgba(229,229,234,0.52) 84%,
            rgba(229,229,234,0.82) 100%
          )
        `,
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      <div className="absolute inset-0" style={style} />

      {/* Ultra-soft anti-banding layer */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark ? "rgba(0,0,0,0.06)" : "rgba(245,245,247,0.10)",
          filter: "blur(28px)",
        }}
      />
    </div>
  );
};

export default HeroBackground;
