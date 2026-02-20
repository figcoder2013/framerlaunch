import { useEffect, useState } from "react";

const HeroBackground = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;

    const read = () => {
      setIsDark(root.getAttribute("data-theme") === "dark");
    };

    read();

    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    return () => obs.disconnect();
  }, []);

  /**
   * Fix:
   * - Keep a subtle animated mesh (nice polish)
   * - Add a STATIC "aura ring" centered behind the wizard so contrast NEVER disappears.
   *   This solves the "glow moves away and the sheet sinks" problem.
   * No neon: we use Apple blue with controlled opacity + wide blur.
   */

  // Subtle animated mesh (can move)
  const meshBackground = isDark
    ? {
        backgroundImage: `
          radial-gradient(900px 600px at 18% 14%, rgba(0,122,255,0.55) 0%, rgba(0,122,255,0.00) 62%),
          radial-gradient(820px 560px at 82% 18%, rgba(10,132,255,0.34) 0%, rgba(10,132,255,0.00) 64%),
          radial-gradient(1200px 720px at 50% 96%, rgba(0,122,255,0.16) 0%, rgba(0,122,255,0.00) 72%),
          radial-gradient(1000px 800px at 14% 90%, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.00) 76%)
        `,
        backgroundColor: "#000000",
      }
    : {
        backgroundImage: `
          radial-gradient(980px 640px at 18% 14%, rgba(0,122,255,0.46) 0%, rgba(0,122,255,0.00) 66%),
          radial-gradient(980px 640px at 86% 18%, rgba(0,122,255,0.30) 0%, rgba(0,122,255,0.00) 70%),
          radial-gradient(900px 620px at 86% 28%, rgba(229,229,234,0.96) 0%, rgba(229,229,234,0.00) 64%),
          radial-gradient(980px 760px at 64% 92%, rgba(245,245,247,1.00) 0%, rgba(245,245,247,0.00) 74%)
        `,
        backgroundColor: "#F5F5F7",
      };

  // Overlay keeps things premium and prevents gradients from feeling loud
  const overlayStyle = isDark
    ? { background: "rgba(0,0,0,0.24)", filter: "blur(44px)" }
    : { background: "rgba(245,245,247,0.74)", filter: "blur(44px)" };

  // STATIC aura ring behind the wizard (never moves)
  // Center aligns well for desktop. It still helps mobile because it’s wide.
  const auraStyle = isDark
    ? {
        background:
          "radial-gradient(650px 520px at 50% 55%, rgba(0,122,255,0.48) 0%, rgba(0,122,255,0.22) 32%, rgba(0,122,255,0.00) 68%)",
        filter: "blur(38px)",
        opacity: 1,
      }
    : {
        background:
          "radial-gradient(650px 520px at 50% 55%, rgba(0,122,255,0.28) 0%, rgba(0,122,255,0.14) 34%, rgba(0,122,255,0.00) 70%)",
        filter: "blur(40px)",
        opacity: 1,
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      <style>{`
        @keyframes flMeshMove {
          0%   { transform: translate3d(0px, 0px, 0px) scale(1); }
          50%  { transform: translate3d(-14px, 10px, 0px) scale(1.03); }
          100% { transform: translate3d(12px, -12px, 0px) scale(1.01); }
        }
      `}</style>

      {/* Animated mesh (z=0) */}
      <div
        className="absolute inset-0"
        style={{
          ...meshBackground,
          animation: "flMeshMove 18s ease-in-out infinite",
          willChange: "transform",
        }}
      />

      {/* Static aura ring centered behind the wizard (z=1) */}
      <div className="absolute inset-0" style={auraStyle} />

      {/* Overlay (z=2) */}
      <div className="absolute inset-0" style={overlayStyle} />
    </div>
  );
};

export default HeroBackground;
