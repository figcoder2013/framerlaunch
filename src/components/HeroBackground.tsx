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
   * Goal:
   * - Light: keep base #F5F5F7 (so sheet #FFF pops), but make the blue accent clearly visible.
   * - Dark: keep base #000 (so sheet #0A0A0A pops), add visible blue glow, and reduce overlay darkness
   *   so background doesn't collapse into the sheet.
   */
  const meshBackground = isDark
    ? {
        backgroundImage: `
          radial-gradient(900px 600px at 18% 12%, rgba(0,122,255,0.75) 0%, rgba(0,122,255,0.00) 62%),
          radial-gradient(820px 560px at 82% 18%, rgba(10,132,255,0.50) 0%, rgba(10,132,255,0.00) 64%),
          radial-gradient(1000px 760px at 70% 88%, rgba(28,28,30,0.55) 0%, rgba(28,28,30,0.00) 70%),
          radial-gradient(1000px 800px at 14% 88%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.00) 74%)
        `,
        backgroundColor: "#000000",
      }
    : {
        backgroundImage: `
          radial-gradient(900px 600px at 18% 12%, rgba(0,122,255,0.42) 0%, rgba(0,122,255,0.00) 64%),
          radial-gradient(820px 560px at 86% 22%, rgba(229,229,234,0.95) 0%, rgba(229,229,234,0.00) 64%),
          radial-gradient(980px 760px at 64% 90%, rgba(245,245,247,1.00) 0%, rgba(245,245,247,0.00) 72%),
          radial-gradient(1000px 800px at 12% 88%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.00) 76%)
        `,
        backgroundColor: "#F5F5F7",
      };

  // Overlay controls subtlety without affecting the sheet.
  // Light: slightly less opaque so blue is visible.
  // Dark: significantly less opaque so background doesn't become same as sheet.
  const overlayStyle = isDark
    ? {
        background: "rgba(0,0,0,0.38)",
        filter: "blur(40px)",
      }
    : {
        background: "rgba(245,245,247,0.78)",
        filter: "blur(40px)",
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      <style>{`
        @keyframes flMeshMove {
          0%   { transform: translate3d(0px, 0px, 0px) scale(1); }
          50%  { transform: translate3d(-18px, 10px, 0px) scale(1.03); }
          100% { transform: translate3d(14px, -12px, 0px) scale(1.01); }
        }
      `}</style>

      {/* Mesh (z=0) */}
      <div
        className="absolute inset-0"
        style={{
          ...meshBackground,
          animation: "flMeshMove 18s ease-in-out infinite",
          willChange: "transform",
        }}
      />

      {/* Overlay (z=1) */}
      <div className="absolute inset-0" style={overlayStyle} />
    </div>
  );
};

export default HeroBackground;
