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
   * - Dark: ONE big aura behind the wizard (center), plus supporting glows (top-left + bottom),
   *         so the lower hero is not "dead" and the sheet feels premium.
   * - Light: keep base #F5F5F7 but ensure BOTH left + right blue accents are visible.
   */

  const meshBackground = isDark
    ? {
        backgroundImage: `
          /* BIG AURA behind the form (center) */
          radial-gradient(1100px 760px at 50% 58%, rgba(0,122,255,0.38) 0%, rgba(0,122,255,0.00) 70%),

          /* Supporting glows */
          radial-gradient(900px 600px at 18% 14%, rgba(0,122,255,0.55) 0%, rgba(0,122,255,0.00) 62%),
          radial-gradient(820px 560px at 82% 18%, rgba(10,132,255,0.32) 0%, rgba(10,132,255,0.00) 64%),

          /* Bottom lift (prevents dead bottom) */
          radial-gradient(1200px 720px at 50% 96%, rgba(0,122,255,0.18) 0%, rgba(0,122,255,0.00) 72%),

          /* Deepen edges */
          radial-gradient(1000px 760px at 72% 90%, rgba(28,28,30,0.50) 0%, rgba(28,28,30,0.00) 72%),
          radial-gradient(1000px 800px at 14% 90%, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.00) 76%)
        `,
        backgroundColor: "#000000",
      }
    : {
        backgroundImage: `
          /* Visible left accent */
          radial-gradient(980px 640px at 18% 14%, rgba(0,122,255,0.46) 0%, rgba(0,122,255,0.00) 66%),

          /* Visible right accent (was too subtle before) */
          radial-gradient(980px 640px at 86% 18%, rgba(0,122,255,0.26) 0%, rgba(0,122,255,0.00) 70%),

          /* Soft neutral diffusion */
          radial-gradient(900px 620px at 86% 28%, rgba(229,229,234,0.96) 0%, rgba(229,229,234,0.00) 64%),
          radial-gradient(980px 760px at 64% 92%, rgba(245,245,247,1.00) 0%, rgba(245,245,247,0.00) 74%),
          radial-gradient(1000px 800px at 12% 90%, rgba(255,255,255,0.84) 0%, rgba(255,255,255,0.00) 78%)
        `,
        backgroundColor: "#F5F5F7",
      };

  // Overlay: keep the wizard solid, but let glows show through.
  // Dark overlay was making everything merge -> lighten it a bit more.
  const overlayStyle = isDark
    ? {
        background: "rgba(0,0,0,0.28)",
        filter: "blur(42px)",
      }
    : {
        background: "rgba(245,245,247,0.76)",
        filter: "blur(42px)",
      };

  return (
    <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
      <style>{`
        @keyframes flMeshMove {
          0%   { transform: translate3d(0px, 0px, 0px) scale(1); }
          50%  { transform: translate3d(-16px, 10px, 0px) scale(1.03); }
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
