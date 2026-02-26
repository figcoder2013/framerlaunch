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
   * - Static center lift (stable contrast behind wizard)
   * - Static ring halo (stable separation around wizard edges)
   * - 2 animated outer glows (premium ambience)
   * - Center mask so animated glows NEVER cross the wizard zone
   * - Vignette to frame content
   */

  const staticStyle = isDark
    ? {
        backgroundColor: "#000000",
        backgroundImage: `
          /* 1) Center lift (STATIC) — raises background behind wizard for contrast */
          radial-gradient(980px 720px at 50% 62%,
            rgba(255,255,255,0.06) 0%,
            rgba(0,122,255,0.06) 34%,
            rgba(0,0,0,0.00) 72%
          ),

          /* 2) Ring halo (STATIC) — soft edge separation */
          radial-gradient(980px 760px at 50% 62%,
            rgba(0,122,255,0.00) 0%,
            rgba(0,122,255,0.00) 52%,
            rgba(0,122,255,0.22) 62%,
            rgba(0,122,255,0.10) 70%,
            rgba(0,122,255,0.00) 82%
          ),

          /* 3) Subtle top ambience (STATIC) */
          radial-gradient(1200px 860px at 50% 38%,
            rgba(0,122,255,0.12) 0%,
            rgba(0,122,255,0.06) 36%,
            rgba(0,122,255,0.00) 74%
          ),

          /* 4) Vignette (STATIC) — corners darker */
          radial-gradient(1500px 1100px at 50% 55%,
            rgba(0,0,0,0.00) 32%,
            rgba(0,0,0,0.62) 78%,
            rgba(0,0,0,0.92) 100%
          )
        `,
      }
    : {
        backgroundColor: "#F5F5F7",
        backgroundImage: `
          /* 1) Center lift (STATIC) — keeps wizard zone clean and readable */
          radial-gradient(980px 720px at 50% 62%,
            rgba(255,255,255,0.85) 0%,
            rgba(255,255,255,0.35) 42%,
            rgba(245,245,247,0.00) 78%
          ),

          /* 2) Ring halo (STATIC) — very subtle in light mode */
          radial-gradient(980px 760px at 50% 62%,
            rgba(0,122,255,0.00) 0%,
            rgba(0,122,255,0.00) 54%,
            rgba(0,122,255,0.12) 64%,
            rgba(0,122,255,0.06) 70%,
            rgba(0,122,255,0.00) 84%
          ),

          /* 3) Soft top ambience (STATIC) */
          radial-gradient(1200px 860px at 50% 38%,
            rgba(0,122,255,0.08) 0%,
            rgba(0,122,255,0.04) 38%,
            rgba(0,122,255,0.00) 78%
          ),

          /* 4) Light vignette (STATIC) */
          radial-gradient(1500px 1100px at 50% 55%,
            rgba(245,245,247,0.00) 42%,
            rgba(229,229,234,0.50) 82%,
            rgba(229,229,234,0.80) 100%
          )
        `,
      };

  // Animated glows (kept OUT of center via mask)
  const glow1 = isDark
    ? `radial-gradient(900px 700px at 20% 28%,
        rgba(0,122,255,0.22) 0%,
        rgba(0,122,255,0.12) 34%,
        rgba(0,122,255,0.00) 72%
      )`
    : `radial-gradient(900px 700px at 20% 28%,
        rgba(0,122,255,0.12) 0%,
        rgba(0,122,255,0.06) 36%,
        rgba(0,122,255,0.00) 78%
      )`;

  const glow2 = isDark
    ? `radial-gradient(760px 600px at 78% 62%,
        rgba(64,196,255,0.18) 0%,
        rgba(64,196,255,0.10) 38%,
        rgba(64,196,255,0.00) 74%
      )`
    : `radial-gradient(760px 600px at 78% 62%,
        rgba(64,196,255,0.10) 0%,
        rgba(64,196,255,0.05) 40%,
        rgba(64,196,255,0.00) 78%
      )`;

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      {/* Static base (center lift + ring + vignette) */}
      <div className="absolute inset-0" style={staticStyle} />

      {/* Animated ambience (masked so it never crosses the wizard zone) */}
      <div className="absolute inset-0 fl-mesh-mask">
        <div
          className="absolute inset-0 fl-mesh-blob fl-mesh-blob-1"
          style={{
            backgroundImage: glow1,
            filter: "blur(54px)",
            opacity: isDark ? 1 : 0.9,
          }}
        />
        <div
          className="absolute inset-0 fl-mesh-blob fl-mesh-blob-2"
          style={{
            backgroundImage: glow2,
            filter: "blur(60px)",
            opacity: isDark ? 1 : 0.85,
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
