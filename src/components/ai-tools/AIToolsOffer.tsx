// AIToolsOffer.tsx — FigCoder
import { useEffect, useRef, useState } from "react";

const zone1 = [
  "Agencies",
  "Beauty Studios",
  "Real Estate Agents",
  "Medical Practices",
  "Consultants",
  "Car Dealerships",
  "Home Service Providers",
];

const zone3 = [
  "New Bookings",
  "Direct Contacts",
  "Subscriptions",
  "Appointment Requests",
  "Product Inquiries",
  "Service Inquiries",
  "Follow-up Conversations",
];

const AIToolsOffer = () => {
  const [isDark, setIsDark] = useState(false);
  const islandRef = useRef<HTMLDivElement>(null);
  const cboxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // isDark detection — MutationObserver on data-theme
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  // SVG animated lines — restarts when isDark changes to pick up new colours
  useEffect(() => {
    let offset = 0;
    let rafId: number;

    const draw = () => {
      const island = islandRef.current;
      const cbox = cboxRef.current;
      const svg = svgRef.current;
      if (!island || !cbox || !svg) return;

      const iR = island.getBoundingClientRect();
      const cR = cbox.getBoundingClientRect();
      const cx = cR.left - iR.left + cR.width / 2;
      const cyTop = cR.top - iR.top;
      const cyBot = cR.top - iR.top + cR.height;

      const l1 = isDark ? "rgba(190,205,230,0.15)" : "rgba(20,35,60,0.11)";
      const m1 = isDark ? "rgba(190,205,230,0.32)" : "rgba(20,35,60,0.24)";
      const l3 = "rgba(0,122,255,0.38)";
      const m3 = "rgba(0,122,255,0.72)";

      let html = `<defs>
        <marker id="aio-arr1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M2 2L8 5L2 8" fill="none" stroke="${m1}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </marker>
        <marker id="aio-arr3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M2 2L8 5L2 8" fill="none" stroke="${m3}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </marker>
      </defs>`;

      Array.from(island.querySelectorAll(".aio-pill-1")).forEach((el, i) => {
        const r = (el as HTMLElement).getBoundingClientRect();
        const px = r.left - iR.left + r.width / 2;
        const py = r.top - iR.top + r.height + 2;
        const my = py + (cyTop - py) * 0.55;
        html += `<path
          d="M${px.toFixed(1)},${py.toFixed(1)} C${px.toFixed(1)},${my.toFixed(1)} ${cx.toFixed(1)},${my.toFixed(1)} ${cx.toFixed(1)},${(cyTop - 4).toFixed(1)}"
          fill="none"
          stroke="${l1}"
          stroke-width="1"
          stroke-dasharray="5 6"
          stroke-dashoffset="${(offset + i * 18).toFixed(1)}"
          marker-end="url(#aio-arr1)"
        />`;
      });

      Array.from(island.querySelectorAll(".aio-pill-3")).forEach((el, i) => {
        const r = (el as HTMLElement).getBoundingClientRect();
        const px = r.left - iR.left + r.width / 2;
        const py = r.top - iR.top - 2;
        const my = cyBot + (py - cyBot) * 0.5;
        html += `<path
          d="M${cx.toFixed(1)},${(cyBot + 4).toFixed(1)} C${cx.toFixed(1)},${my.toFixed(1)} ${px.toFixed(1)},${my.toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)}"
          fill="none"
          stroke="${l3}"
          stroke-width="1"
          stroke-dasharray="5 6"
          stroke-dashoffset="${(offset + i * 18).toFixed(1)}"
          marker-end="url(#aio-arr3)"
        />`;
      });

      svg.innerHTML = html;
    };

    const animate = () => {
      offset -= 0.35;
      draw();
      rafId = requestAnimationFrame(animate);
    };

    const timer = setTimeout(() => {
      draw();
      rafId = requestAnimationFrame(animate);
    }, 250);

    const onResize = () => draw();
    window.addEventListener("resize", onResize);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [isDark]);

  // ── Island styles (isDark-responsive, like CustomTools) ──────────────────

  const containerStyle = isDark
    ? {
        background: "#060A12",
        border: "1px solid rgba(0,122,255,0.18)",
        boxShadow: "0 34px 110px rgba(0,0,0,0.52)",
      }
    : {
        background: "#EEF4FF",
        border: "1px solid rgba(0,122,255,0.22)",
        boxShadow: "0 20px 60px rgba(0,122,255,0.14)",
      };

  const glow1Style = isDark
    ? {
        background:
          "radial-gradient(800px 500px at 50% 18%, rgba(0,122,255,0.15) 0%, rgba(0,122,255,0.07) 42%, transparent 76%)",
      }
    : {
        background:
          "radial-gradient(800px 500px at 50% 18%, rgba(0,122,255,0.10) 0%, rgba(0,122,255,0.05) 42%, transparent 76%)",
      };

  const glow2Style = isDark
    ? {
        background:
          "radial-gradient(600px 400px at 50% 100%, rgba(0,122,255,0.12) 0%, rgba(0,122,255,0.04) 50%, transparent 82%)",
      }
    : {
        background:
          "radial-gradient(600px 400px at 50% 100%, rgba(0,122,255,0.08) 0%, rgba(0,122,255,0.03) 50%, transparent 82%)",
      };

  const hlColor = isDark ? "rgba(255,255,255,0.13)" : "rgba(0,20,60,0.05)";

  // Island kicker — luminance gradient, isDark-responsive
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
          "linear-gradient(90deg, rgba(20,35,60,0.60) 0%, rgba(20,35,60,0.88) 50%, rgba(20,35,60,0.60) 100%)",
        WebkitBackgroundClip: "text" as const,
        backgroundClip: "text" as const,
        color: "transparent",
      };

  // Island subtext / muted colour
  const iSubColor = isDark ? "rgba(220,232,248,0.82)" : "rgba(45,60,90,0.65)";

  // Zone 1 pill styles
  const p1Style = isDark
    ? {
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.10)",
        color: "rgba(220,232,248,0.82)",
      }
    : {
        background: "rgba(0,20,60,0.05)",
        border: "1px solid rgba(0,20,60,0.10)",
        color: "rgba(45,60,90,0.68)",
      };

  // Prompt box
  const cboxStyle = isDark
    ? {
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.13)",
        boxShadow: "0 0 48px rgba(0,122,255,0.10), inset 0 1px 0 rgba(255,255,255,0.06)",
      }
    : {
        background: "rgba(255,255,255,0.88)",
        border: "1px solid rgba(0,20,60,0.11)",
        boxShadow: "0 0 32px rgba(0,122,255,0.08), inset 0 1px 0 rgba(255,255,255,0.9)",
      };

  const cboxSepColor = isDark ? "rgba(255,255,255,0.07)" : "rgba(0,20,60,0.08)";
  const cboxPhColor = isDark ? "rgba(255,255,255,0.28)" : "rgba(45,60,90,0.35)";

  // Contact tag
  const ctagStyle = isDark
    ? {
        background: "rgba(255,255,255,0.05)",
        border: "1px solid rgba(255,255,255,0.11)",
        color: "rgba(220,232,248,0.82)",
      }
    : {
        background: "rgba(0,20,60,0.04)",
        border: "1px solid rgba(0,20,60,0.09)",
        color: "rgba(45,60,90,0.68)",
      };

  return (
    <>
      <style>{`
        @keyframes aio-blink {
          0%, 48% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .aio-cursor { animation: aio-blink 1.1s step-start infinite; }
      `}</style>

      <section className="py-20 md:py-32 bg-[#F6F9FF] dark:bg-[#050117]">
        <div className="container mx-auto max-w-[1100px] px-4">
          {/* ── Section header ───────────────────────────────────────────── */}
          <div className="mb-14 text-center md:mb-16">
            <span className="fl-wiz-kicker mb-3 block text-[14px] font-medium leading-[20px]">The Offer</span>
            <h2 className="fl-section-title pb-1 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
              Your business deserves more than a contact form
            </h2>
            <div aria-hidden="true" className="h-4 md:h-5" />
            <p
              className="mx-auto max-w-xl text-[16px] leading-[26px] md:text-[17px] text-left md:text-center"
              style={{ color: "var(--wiz-muted)" }}
            >
              An AI Lead Generator is a custom-built interactive tool embedded directly in your website. It qualifies
              visitors, guides them through a focused conversation, and captures real business inquiries automatically.
              Not a chatbot template. Not a static form. A dedicated AI-powered lead generation experience built around
              your specific audience and what they need before they decide to contact you.
            </p>
          </div>

          {/* ── Island ───────────────────────────────────────────────────── */}
          <div
            ref={islandRef}
            className="relative mx-auto overflow-hidden rounded-[28px] px-4 md:px-[40px] pt-[48px] pb-[44px]"
            style={{ maxWidth: 860, ...containerStyle }}
          >
            {/* Top highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-11 top-0 h-px"
              style={{
                background: `linear-gradient(90deg, transparent 0%, ${hlColor} 50%, transparent 100%)`,
              }}
            />

            {/* Glow layers */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={glow1Style} />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={glow2Style} />

            {/* Animated SVG lines */}
            <svg
              ref={svgRef}
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              style={{ zIndex: 1 }}
            />

            {/* ── Zone 1 ── */}
            <span
              className="relative z-[2] mb-1.5 block text-center text-[11px] font-semibold uppercase tracking-[0.09em]"
              style={kickerStyle}
            >
              Your target audience lands on it
            </span>
            <p
              className="relative z-[2] mx-auto mb-[18px] max-w-[480px] text-center text-[13px] leading-[20px]"
              style={{ color: iSubColor }}
            >
              People actively searching for what you offer — but not yet ready to fill out a form.
            </p>
            <div className="relative z-[2] flex flex-wrap justify-center gap-[7px]">
              {zone1.map((label) => (
                <span
                  key={label}
                  className="aio-pill-1 inline-flex items-center rounded-full px-[13px] py-[6px] text-[12px] font-medium"
                  style={p1Style}
                >
                  {label}
                </span>
              ))}
            </div>

            {/* Gap */}
            <div className="relative z-[2] h-12" />

            {/* ── Prompt box ── */}
            <div className="relative z-[2] flex justify-center">
              <div
                ref={cboxRef}
                className="w-full rounded-[18px] px-5 pb-[14px] pt-[18px]"
                style={{ maxWidth: 540, ...cboxStyle }}
              >
                {/* Input row */}
                <div className="min-h-[52px] flex items-start justify-start">
                  <span
                    className="aio-cursor mr-[1px] inline-block h-[18px] w-[2px] flex-shrink-0 rounded-[1px]"
                    style={{ background: "rgba(0,122,255,1)" }}
                  />
                  <span className="flex-1 text-[15px] leading-relaxed" style={{ color: cboxPhColor }}>
                    How can I help you today?
                  </span>
                </div>

                {/* Footer row */}
                <div
                  className="mt-[14px] flex items-center justify-between"
                  style={{ borderTop: `1px solid ${cboxSepColor}`, paddingTop: 12 }}
                >
                  <span
                    className="inline-flex items-center gap-[6px] rounded-full px-[13px] py-[6px] text-[12px] font-medium"
                    style={ctagStyle}
                  >
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                      <path
                        d="M1.5 3.5C1.5 2.95 1.95 2.5 2.5 2.5H11.5C12.05 2.5 12.5 2.95 12.5 3.5V9.5C12.5 10.05 12.05 10.5 11.5 10.5H2.5C1.95 10.5 1.5 10.05 1.5 9.5V3.5Z"
                        stroke="currentColor"
                        strokeWidth="1.1"
                      />
                      <path d="M1.5 3.5L7 7L12.5 3.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                    </svg>
                    Contact Us
                  </span>
                  <div
                    className="flex h-[32px] w-[32px] flex-shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: "hsl(var(--primary))",
                      boxShadow: "0 0 18px rgba(0,122,255,0.48)",
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path
                        d="M7 11V3M3.5 6.5L7 3L10.5 6.5"
                        stroke="white"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Gap */}
            <div className="relative z-[2] h-12" />

            {/* ── Zone 3 ── */}
            <div className="relative z-[2] flex flex-wrap justify-center gap-[7px]">
              {zone3.map((label) => (
                <span
                  key={label}
                  className="aio-pill-3 inline-flex items-center rounded-full px-[13px] py-[6px] text-[12px] font-medium"
                  style={{
                    background: "transparent",
                    border: "1px solid rgba(0,122,255,0.55)",
                    color: "rgba(80,160,255,0.92)",
                  }}
                >
                  {label}
                </span>
              ))}
            </div>
            <p
              className="relative z-[2] mx-auto mb-[6px] mt-[18px] max-w-[480px] text-center text-[13px] leading-[20px]"
              style={{ color: iSubColor }}
            >
              They interact, qualify themselves, and convert into a real inquiry.
            </p>
            <span
              className="relative z-[2] block text-center text-[11px] font-semibold uppercase tracking-[0.09em]"
              style={kickerStyle}
            >
              You receive qualified leads
            </span>
          </div>
        </div>
      </section>
    </>
  );
};

export default AIToolsOffer;
