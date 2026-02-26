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
   * RADICAL BACKGROUND (synced Light/Dark):
   * - Dark uses deep blue/graphite base (NOT pure black) so contrast holds at low brightness
   * - Whole-hero blue fog wash (prevents "flat/monochrome" look)
   * - Bottom lift (prevents wizard bottom from "melting" into bg)
   * - 2 stronger animated glows (left/top + right/lower), but center stays clean via per-blob fade masks
   * - Vignette is softer at bottom (so bottom doesn't get crushed)
   */

  const staticStyle = isDark
    ? {
        backgroundColor: "#05070B",
        backgroundImage: `
          /* 1) Whole-hero blue fog wash (STATIC) */
          radial-gradient(1800px 1200px at 50% 40%,
            rgba(0,122,255,0.18) 0%,
            rgba(0,122,255,0.10) 34%,
            rgba(0,122,255,0.00) 78%
          ),

          /* 2) Center studio diffusion (STATIC) — keeps sheet readable */
          radial-gradient(1250px 900px at 50% 60%,
            rgba(255,255,255,0.07) 0%,
            rgba(0,122,255,0.06) 28%,
            rgba(0,122,255,0.03) 48%,
            rgba(0,0,0,0.00) 78%
          ),

          /* 3) Bottom lift (STATIC) — protects wizard bottom at low brightness */
          radial-gradient(1700px 980px at 50% 102%,
            rgba(0,122,255,0.18) 0%,
            rgba(0,122,255,0.10) 40%,
            rgba(0,0,0,0.00) 82%
          ),

          /* 4) Vignette (STATIC) — softer bottom so it doesn’t crush the sheet */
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
          /* 1) Whole-hero blue mist wash (STATIC) — synced with dark but lighter */
          radial-gradient(1800px 1200px at 50% 40%,
            rgba(0,122,255,0.10) 0%,
            rgba(0,122,255,0.05) 40%,
            rgba(0,122,255,0.00) 82%
          ),

          /* 2) Center diffusion (STATIC) */
          radial-gradient(1250px 900px at 50% 60%,
            rgba(255,255,255,0.92) 0%,
            rgba(255,255,255,0.42) 44%,
            rgba(245,245,247,0.00) 84%
          ),

          /* 3) Bottom lift (STATIC) — subtle in light mode */
          radial-gradient(1700px 980px at 50% 102%,
            rgba(0,122,255,0.08) 0%,
            rgba(0,122,255,0.04) 44%,
            rgba(245,245,247,0.00) 86%
          ),

          /* 4) Light vignette (STATIC) */
          radial-gradient(1700px 1200px at 50% 50%,
            rgba(245,245,247,0.00) 42%,
            rgba(229,229,234,0.52) 84%,
            rgba(229,229,234,0.82) 100%
          )
        `,
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      {/* Static base */}
      <div className="absolute inset-0" style={staticStyle} />

      {/* Animated glows (stronger, but center-safe via per-blob fade masks) */}
      <div className="absolute inset-0">
        {/* LEFT / TOP glow */}
        <div
          className="absolute inset-y-0 left-[-18%] w-[72%] fl-glow fl-glow-1"
          style={{
            backgroundImage: isDark
              ? `radial-gradient(1100px 820px at 30% 34%,
                  rgba(0,122,255,0.46) 0%,
                  rgba(0,122,255,0.24) 34%,
                  rgba(0,122,255,0.00) 74%
                )`
              : `radial-gradient(1100px 820px at 30% 34%,
                  rgba(0,122,255,0.18) 0%,
                  rgba(0,122,255,0.10) 38%,
                  rgba(0,122,255,0.00) 82%
                )`,
            filter: "blur(72px)",
            opacity: isDark ? 1 : 0.9,
            // Fade toward center so it doesn't fight the wizard edges
            WebkitMaskImage: "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 48%, rgba(0,0,0,0) 78%)",
            maskImage: "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 48%, rgba(0,0,0,0) 78%)",
          }}
        />

        {/* RIGHT / LOWER glow (cyan accent) */}
        <div
          className="absolute inset-y-0 right-[-18%] w-[72%] fl-glow fl-glow-2"
          style={{
            backgroundImage: isDark
              ? `radial-gradient(980px 740px at 70% 62%,
                  rgba(64,196,255,0.42) 0%,
                  rgba(64,196,255,0.20) 40%,
                  rgba(64,196,255,0.00) 80%
                )`
              : `radial-gradient(980px 740px at 70% 62%,
                  rgba(64,196,255,0.16) 0%,
                  rgba(64,196,255,0.08) 44%,
                  rgba(64,196,255,0.00) 86%
                )`,
            filter: "blur(78px)",
            opacity: isDark ? 1 : 0.85,
            WebkitMaskImage: "linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 48%, rgba(0,0,0,0) 78%)",
            maskImage: "linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 48%, rgba(0,0,0,0) 78%)",
          }}
        />
      </div>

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
