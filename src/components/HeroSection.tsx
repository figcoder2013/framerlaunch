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

  // ULTRA obvious aura + visual badge (temporary proof)
  const bgStyle = isDark
    ? {
        backgroundColor: "#000000",
        backgroundImage: `
          radial-gradient(900px 700px at 50% 60%, rgba(0,122,255,0.75) 0%, rgba(0,122,255,0.00) 70%),
          radial-gradient(700px 520px at 18% 14%, rgba(0,122,255,0.55) 0%, rgba(0,122,255,0.00) 62%),
          radial-gradient(700px 520px at 82% 16%, rgba(10,132,255,0.42) 0%, rgba(10,132,255,0.00) 64%)
        `,
      }
    : {
        backgroundColor: "#F5F5F7",
        backgroundImage: `
          radial-gradient(900px 700px at 50% 60%, rgba(0,122,255,0.42) 0%, rgba(0,122,255,0.00) 72%),
          radial-gradient(700px 520px at 18% 14%, rgba(0,122,255,0.36) 0%, rgba(0,122,255,0.00) 68%),
          radial-gradient(700px 520px at 82% 16%, rgba(0,122,255,0.26) 0%, rgba(0,122,255,0.00) 70%)
        `,
      };

  return (
    <div className="absolute inset-0">
      {/* This badge MUST be visible if the component renders */}
      <div className="absolute top-3 left-3 z-[9999] px-2 py-1 rounded-md text-[12px] font-semibold bg-white text-black">
        HERO BG ACTIVE
      </div>

      <div className="absolute inset-0" style={bgStyle} />
      <div
        className="absolute inset-0"
        style={{
          background: isDark ? "rgba(0,0,0,0.20)" : "rgba(245,245,247,0.55)",
          filter: "blur(30px)",
        }}
      />
    </div>
  );
};

export default HeroBackground;
