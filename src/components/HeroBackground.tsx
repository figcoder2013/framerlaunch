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
   * - Light: neutral studio diffusion (Apple-clean) + very subtle blue air
   * - Dark: lifted base + visible blue fog even at low brightness
   * - Stable center diffusion + bottom lift
   * - Gentle vignette to frame content (no harsh ring)
   */

  const style = isDark
    ? {
        backgroundColor: "#070A10",
        backgroundImage: `
          /* 1) Wide blue air (top/center) — visible but soft */
          radial-gradient(1900px 1300px at 50% 34%,
            rgba(0,122,255,0.22) 0%,
            rgba(0,122,255,0.12) 34%,
            rgba(0,122,255,0.00) 78%
          ),

          /* 2) Side diffusion (adds depth; avoids flat look) */
          radial-gradient(1500px 1100px at 18% 56%,
            rgba(0,122,255,0.12) 0%,
            rgba(0,122,255,0.06) 40%,
            rgba(0,122,255,0.00) 76%
          ),

          /* 3) Center studio diffusion (keeps wizard zone readable) */
          radial-gradient(1300px 980px at 50% 60%,
            rgba(255,255,255,0.08) 0%,
            rgba(255,255,255,0.04) 26%,
            rgba(0,0,0,0.00) 72%
          ),

          /* 4) Bottom lift (prevents wizard bottom from melting) */
          radial-gradient(1900px 1100px at 50% 104%,
            rgba(0,122,255,0.20) 0%,
            rgba(0,122,255,0.10) 42%,
            rgba(0,0,0,0.00) 84%
          ),

          /* 5) Gentle vignette (frame without crushing) */
          radial-gradient(1800px 1300px at 50% 52%,
            rgba(0,0,0,0.00) 30%,
            rgba(0,0,0,0.46) 78%,
            rgba(0,0,0,0.82) 100%
          )
        `,
      }
    : {
        backgroundColor: "#F5F5F7",
        backgroundImage: `
          /* 1) Neutral studio diffusion (dominant) */
          radial-gradient(1800px 1250px at 50% 44%,
            rgba(255,255,255,0.98) 0%,
            rgba(255,255,255,0.68) 44%,
            rgba(245,245,247,0.00) 84%
          ),

          /* 2) Very subtle blue air (top) — keeps brand tone without looking “glowy” */
          radial-gradient(2000px 1300px at 50% 30%,
            rgba(0,122,255,0.08) 0%,
            rgba(0,122,255,0.04) 40%,
            rgba(0,122,255,0.00) 82%
          ),

          /* 3) Bottom lift (tiny, neutral-first) */
          radial-gradient(1900px 1100px at 50% 104%,
            rgba(0,122,255,0.06) 0%,
            rgba(0,122,255,0.03) 46%,
            rgba(245,245,247,0.00) 86%
          ),

          /* 4) Light vignette (extra subtle; avoids “unprofessional” framing) */
          radial-gradient(1800px 1300px at 50% 52%,
            rgba(245,245,247,0.00) 48%,
            rgba(229,229,234,0.38) 86%,
            rgba(229,229,234,0.62) 100%
          )
        `,
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      <div className="absolute inset-0" style={style} />

      {/* Ultra-soft anti-banding layer (kept subtle) */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark ? "rgba(0,0,0,0.05)" : "rgba(245,245,247,0.08)",
          filter: "blur(26px)",
        }}
      />
    </div>
  );
};

export default HeroBackground;
