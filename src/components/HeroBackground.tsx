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

  // Light: base is #F5F5F7 so the wizard sheet (#FFF) has clear contrast.
  const meshBackground = isDark
    ? {
        backgroundImage: `
          radial-gradient(900px 600px at 20% 10%, rgba(0,122,255,0.55) 0%, rgba(0,122,255,0.00) 60%),
          radial-gradient(800px 520px at 80% 20%, rgba(10,132,255,0.35) 0%, rgba(10,132,255,0.00) 60%),
          radial-gradient(900px 700px at 70% 85%, rgba(28,28,30,0.70) 0%, rgba(28,28,30,0.00) 65%),
          radial-gradient(1000px 800px at 15% 90%, rgba(0,0,0,0.90) 0%, rgba(0,0,0,0.00) 70%)
        `,
        backgroundColor: "#000000",
      }
    : {
        backgroundImage: `
          radial-gradient(900px 600px at 20% 10%, rgba(0,122,255,0.24) 0%, rgba(0,122,255,0.00) 60%),
          radial-gradient(820px 540px at 85% 25%, rgba(229,229,234,0.90) 0%, rgba(229,229,234,0.00) 62%),
          radial-gradient(980px 760px at 65% 90%, rgba(245,245,247,1.00) 0%, rgba(245,245,247,0.00) 70%),
          radial-gradient(1000px 800px at 10% 85%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.00) 72%)
        `,
        backgroundColor: "#F5F5F7",
      };

  // Overlay controls “subtle visibility” while keeping the wizard solid.
  // Light overlay uses #F5F5F7 (NOT pure white) to preserve contrast vs the sheet.
  // Dark overlay slightly stronger to make sheet separation clearer.
  const overlayStyle = isDark
    ? {
        background: "rgba(0,0,0,0.60)",
        filter: "blur(40px)",
      }
    : {
        background: "rgba(245,245,247,0.88)",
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
