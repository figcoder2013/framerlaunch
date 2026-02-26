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
   * Background system (synced Light/Dark):
   * - Static center lift (studio-like diffusion behind wizard)
   * - NO hard "ring" band (avoid obvious outline)
   * - 2 animated outer glows (stronger / visible)
   * - Center mask so animated glows NEVER cross the wizard zone
   * - Vignette to frame content
   */

  const staticStyle = isDark
    ? {
        backgroundColor: "#000000",
        backgroundImage: `
          /* 1) Studio diffusion (STATIC) — soft lift behind & around wizard (no band) */
          radial-gradient(1200px 880px at 50% 60%,
            rgba(255,255,255,0.06) 0%,
            rgba(0,122,255,0.07) 28%,
            rgba(0,122,255,0.04) 46%,
            rgba(0,0,0,0.00) 78%
          ),

          /* 2) Gentle edge separation (STATIC) — very soft, avoids "ring" */
          radial-gradient(1400px 1050px at 50% 60%,
            rgba(0,122,255,0.06) 0%,
            rgba(0,122,255,0.04) 48%,
            rgba(0,122,255,0.00) 80%
          ),

          /* 3) Subtle top ambience (STATIC) */
          radial-gradient(1300px 920px at 50% 36%,
            rgba(0,122,255,0.14) 0%,
            rgba(0,122,255,0.08) 34%,
            rgba(0,122,255,0.00) 76%
          ),

          /* 4) Vignette (STATIC) — corners darker */
          radial-gradient(1600px 1200px at 50% 55%,
            rgba(0,0,0,0.00) 30%,
            rgba(0,0,0,0.64) 78%,
            rgba(0,0,0,0.93) 100%
          )
        `,
      }
    : {
        backgroundColor: "#F5F5F7",
        backgroundImage: `
          /* 1) Studio diffusion (STATIC) — clean wizard zone */
          radial-gradient(1200px 880px at 50% 60%,
            rgba(255,255,255,0.92) 0%,
            rgba(255,255,255,0.44) 40%,
            rgba(245,245,247,0.00) 82%
          ),

          /* 2) Gentle blue mist (STATIC) — subtle, synced with dark */
          radial-gradient(1500px 1100px at 50% 60%,
            rgba(0,122,255,0.08) 0%,
            rgba(0,122,255,0.04) 46%,
            rgba(0,122,255,0.00) 84%
          ),

          /* 3) Soft top ambience (STATIC) */
          radial-gradient(1300px 920px at 50% 36%,
            rgba(0,122,255,0.10) 0%,
            rgba(0,122,255,0.05) 36%,
            rgba(0,122,255,0.00) 80%
          ),

          /* 4) Light vignette (STATIC) */
          radial-gradient(1600px 1200px at 50% 55%,
            rgba(245,245,247,0.00) 42%,
            rgba(229,229,234,0.52) 84%,
            rgba(229,229,234,0.82) 100%
          )
        `,
      };

  // Animated glows (kept OUT of center via mask)
  const glow1 = isDark
    ? `radial-gradient(980px 760px at 20% 28%,
        rgba(0,122,255,0.34) 0%,
        rgba(0,122,255,0.18) 34%,
        rgba(0,122,255,0.00) 76%
      )`
    : `radial-gradient(980px 760px at 20% 28%,
        rgba(0,122,255,0.16) 0%,
        rgba(0,122,255,0.08) 36%,
        rgba(0,122,255,0.00) 82%
      )`;

  const glow2 = isDark
    ? `radial-gradient(840px 660px at 78% 62%,
        rgba(64,196,255,0.28) 0%,
        rgba(64,196,255,0.14) 40%,
        rgba(64,196,255,0.00) 78%
      )`
    : `radial-gradient(840px 660px at 78% 62%,
        rgba(64,196,255,0.14) 0%,
        rgba(64,196,255,0.07) 44%,
        rgba(64,196,255,0.00) 84%
      )`;

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      {/* Static base (studio diffusion + vignette) */}
      <div className="absolute inset-0" style={staticStyle} />

      {/* Animated ambience (masked so it never crosses the wizard zone) */}
      <div className="absolute inset-0 fl-mesh-mask">
        <div
          className="absolute inset-0 fl-mesh-blob fl-mesh-blob-1"
          style={{
            backgroundImage: glow1,
            filter: "blur(56px)",
            opacity: isDark ? 1 : 0.95,
          }}
        />
        <div
          className="absolute inset-0 fl-mesh-blob fl-mesh-blob-2"
          style={{
            backgroundImage: glow2,
            filter: "blur(64px)",
            opacity: isDark ? 1 : 0.9,
          }}
        />
      </div>

      {/* Ultra-soft anti-banding layer */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark ? "rgba(0,0,0,0.10)" : "rgba(245,245,247,0.12)",
          filter: "blur(26px)",
        }}
      />
    </div>
  );
};

export default HeroBackground;
