import { useEffect, useState } from "react";

const logicBlocks = [
  {
    title: "Virtual Tours",
    copy: "360-degree spherical panoramas gave guests a complete view of each space before booking. The decision was made before arrival, without any need for a walkthrough or contact.",
  },
  {
    title: "Anonymous Booking",
    copy: "The booking system was scaled to support guests who preferred complete discretion. From selection to checkout, the experience required no interaction with staff at any point.",
  },
  {
    title: "Time-Based Model",
    copy: "A minimum stay structure turned unused hours between standard bookings into a separate, intentional offer. The space served two distinct audiences without conflict.",
  },
];

const CreatorBusinessModel = () => {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const containerStyle = isDark
    ? {
        background: "#060A12",
        border: "1px solid rgba(0,122,255,0.18)",
        boxShadow: "0 34px 110px rgba(0,0,0,0.5)",
      }
    : {
        background: "#EEF4FF",
        border: "1px solid rgba(0,122,255,0.22)",
        boxShadow: "0 20px 60px rgba(0,122,255,0.14)",
      };

  const glowStyle = isDark
    ? {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 0%, rgba(0,122,255,0.18) 0%, rgba(0,122,255,0.08) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.14) 0%, rgba(0,122,255,0.06) 46%, rgba(0,122,255,0.00) 84%)",
      }
    : {
        backgroundImage:
          "radial-gradient(900px 600px at 50% 0%, rgba(0,122,255,0.08) 0%, rgba(0,122,255,0.04) 40%, rgba(0,122,255,0.00) 78%), radial-gradient(700px 500px at 50% 100%, rgba(0,122,255,0.06) 0%, rgba(0,122,255,0.02) 46%, rgba(0,122,255,0.00) 84%)",
      };

  const kickerStyle = isDark
    ? {
        backgroundImage:
          "linear-gradient(90deg, rgba(210,222,240,0.72) 0%, rgba(245,247,251,0.92) 50%, rgba(210,222,240,0.72) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      }
    : {
        backgroundImage:
          "linear-gradient(90deg, var(--fl-wiz-kicker-edge) 0%, var(--fl-wiz-kicker-center) 50%, var(--fl-wiz-kicker-edge) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      };

  const h2Style = isDark
    ? {
        backgroundImage:
          "linear-gradient(90deg, rgba(245,247,251,0.64) 0%, rgba(255,255,255,0.995) 50%, rgba(245,247,251,0.64) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      }
    : {
        backgroundImage:
          "linear-gradient(90deg, var(--fl-section-title-edge) 0%, var(--fl-section-title-center) 50%, var(--fl-section-title-edge) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      };

  const pColor = isDark ? "rgba(220,232,248,0.82)" : "var(--wiz-muted)";
  const mutedColor = isDark ? "rgba(180,196,220,0.62)" : "var(--wiz-muted)";
  const blockTitleColor = isDark ? "rgba(245,247,251,0.92)" : "var(--wiz-text)";
  const blockCopyColor = isDark ? "rgba(220,232,248,0.72)" : "var(--wiz-muted)";
  const dividerColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,20,60,0.1)";
  const badgeBg = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,122,255,0.08)";
  const badgeBorder = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,122,255,0.18)";
  const badgeColor = isDark ? "rgba(220,232,248,0.72)" : "var(--wiz-muted)";

  return (
    <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div className="relative overflow-hidden rounded-[28px] px-8 py-16 md:px-16 md:py-20" style={containerStyle}>
          {/* Glow */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none" style={glowStyle} />

          <div className="relative z-10">
            {/* Badge */}
            <div className="flex justify-center mb-6">
              <span
                className="inline-flex items-center px-4 py-1.5 rounded-full text-[12px] font-medium tracking-[0.04em]"
                style={{
                  background: badgeBg,
                  border: `1px solid ${badgeBorder}`,
                  color: badgeColor,
                }}
              >
                Part of a team · Virtual Tours &amp; Booking System
              </span>
            </div>

            {/* Kicker */}
            <div className="text-center">
              <span className="text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em]" style={kickerStyle}>
                ✦ Nirvana Spa, Belgrade
              </span>
            </div>

            {/* H2 */}
            <h2
              className="mt-3 text-center text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1"
              style={h2Style}
            >
              A model built around privacy
            </h2>

            {/* Intro */}
            <p
              className="mt-4 mx-auto text-center text-[16px] md:text-[17px] leading-[28px] max-w-[620px]"
              style={{ color: pColor }}
            >
              The space already existed. The opportunity was in how it could be used more intentionally. My role was to
              build the system that made anonymous, self-directed bookings possible without any staff contact.
            </p>

            {/* Collage */}
            <div className="mt-12 w-full max-w-[720px] mx-auto">
              <div className="grid grid-cols-3 grid-rows-2 gap-2 h-[480px] md:h-[560px]">
                {/* foto 1 — main, left, full height */}
                <div
                  className="col-span-2 row-span-2 rounded-[16px] overflow-hidden"
                  style={{ border: `1px solid ${dividerColor}` }}
                >
                  <img
                    src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&q=80"
                    alt="Nirvana Spa main space"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                </div>

                {/* foto 2 — top right */}
                <div
                  className="col-span-1 row-span-1 rounded-[16px] overflow-hidden"
                  style={{ border: `1px solid ${dividerColor}` }}
                >
                  <img
                    src="https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=400&q=80"
                    alt="Nirvana Spa sauna"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                </div>

                {/* foto 3 + foto 4 — bottom right, split */}
                <div className="col-span-1 row-span-1 grid grid-cols-2 gap-2">
                  {/* foto 3 */}
                  <div className="rounded-[16px] overflow-hidden" style={{ border: `1px solid ${dividerColor}` }}>
                    <img
                      src="https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=300&q=80"
                      alt="Nirvana Spa detail"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  </div>

                  {/* foto 4 — najmanja, ginekološka stolica */}
                  <div className="rounded-[16px] overflow-hidden" style={{ border: `1px solid ${dividerColor}` }}>
                    <img
                      src="https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?w=200&q=80"
                      alt="Nirvana Spa distinctive feature"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Logic blocks */}
            <div
              className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-0"
              style={{ borderTop: `1px solid ${dividerColor}` }}
            >
              {logicBlocks.map((block, i) => (
                <div
                  key={block.title}
                  className={`py-6 md:py-0 ${i > 0 ? "border-t md:border-t-0 md:border-l" : ""}`}
                  style={{ borderColor: dividerColor }}
                >
                  <div className={`${i > 0 ? "md:pl-8" : ""} ${i === 0 ? "md:pr-8" : ""} pt-6`}>
                    <h3 className="text-[17px] font-semibold leading-[24px]" style={{ color: blockTitleColor }}>
                      {block.title}
                    </h3>
                    <p className="mt-3 text-[15px] leading-[26px]" style={{ color: blockCopyColor }}>
                      {block.copy}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CreatorBusinessModel;
