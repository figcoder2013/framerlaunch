import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import HeroBackground from "@/components/HeroBackground";
import Footer from "@/components/Footer";

/* ── Small tool SVGs ── */
const FigmaIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 346 512.36" fill="none" className="h-[14px] w-[14px]">
    <g fillRule="nonzero">
      <path
        fill="currentColor"
        d="M172.53 246.9c0-42.04 34.09-76.11 76.12-76.11h11.01c.3.01.63-.01.94-.01 47.16 0 85.4 38.25 85.4 85.4 0 47.15-38.24 85.39-85.4 85.39-.31 0-.64-.01-.95-.01l-11 .01c-42.03 0-76.12-34.09-76.12-76.12V246.9z"
      />
      <path
        fill="currentColor"
        d="M0 426.98c0-47.16 38.24-85.41 85.4-85.41l87.13.01v84.52c0 47.65-39.06 86.26-86.71 86.26C38.67 512.36 0 474.13 0 426.98z"
      />
      <path
        fill="currentColor"
        d="M172.53.01v170.78h87.13c.3-.01.63.01.94.01 47.16 0 85.4-38.25 85.4-85.4C346 38.24 307.76 0 260.6 0c-.31 0-.64.01-.95.01h-87.12z"
      />
      <path fill="currentColor" d="M0 85.39c0 47.16 38.24 85.4 85.4 85.4h87.13V.01H85.39C38.24.01 0 38.24 0 85.39z" />
      <path
        fill="currentColor"
        d="M0 256.18c0 47.16 38.24 85.4 85.4 85.4h87.13V170.8H85.39C38.24 170.8 0 209.03 0 256.18z"
      />
    </g>
  </svg>
);

const FramerIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 341 511.492" fill="none" className="h-[14px] w-[14px]">
    <path
      fill="currentColor"
      fillRule="nonzero"
      clipRule="evenodd"
      d="M170.5 340.995v170.497L0 340.992V170.5h170.5L0 0h341v170.5H170.5L341 340.999z"
    />
  </svg>
);

const BoltIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" className="h-[16px] w-[16px]">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M8.64368 11.7731C7.91976 11.7731 7.20901 11.5147 6.80099 10.9591L6.65707 11.6143L4 13L4.28684 11.6143L6.22186 3H8.59103L7.9066 6.03634C8.45941 5.44199 8.97273 5.22234 9.63083 5.22234C11.0523 5.22234 12 6.1397 12 7.81938C12 9.55074 10.9076 11.7731 8.64368 11.7731ZM9.55186 8.31036C9.55186 9.11144 8.97273 9.71871 8.22249 9.71871C7.8013 9.71871 7.4196 9.56366 7.16952 9.29233L7.53806 7.70309C7.81447 7.43176 8.13036 7.27671 8.49889 7.27671C9.06486 7.27671 9.55186 7.69017 9.55186 8.31036Z"
      fill="currentColor"
    />
  </svg>
);

const LovableIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none" className="h-[14px] w-[14px]">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M151.083 0c83.413 0 151.061 67.819 151.061 151.467v57.6h50.283c83.413 0 151.082 67.797 151.082 151.466 0 83.691-67.626 151.467-151.082 151.467H0V151.467C0 67.84 67.627 0 151.083 0z"
      fill="currentColor"
    />
  </svg>
);

const toolMap: Record<string, { icon: React.ReactNode; name: string }> = {
  figma: { icon: <FigmaIcon />, name: "Figma" },
  framer: { icon: <FramerIcon />, name: "Framer" },
  bolt: { icon: <BoltIcon />, name: "Bolt.new" },
  lovable: { icon: <LovableIcon />, name: "Lovable.dev" },
};

/* ── Card data ── */
interface CaseStudy {
  thumbnail: string;
  primaryPill: string;
  aiPill?: string;
  title: string;
  description: string;
  tools: string[];
  href: string;
}

const caseStudies: CaseStudy[] = [
  {
    thumbnail: "https://images.unsplash.com/photo-1519741497674-611481863552?w=700&auto=format&fit=crop&q=70",
    primaryPill: "UI/UX Design",
    aiPill: "AI Lead Generator",
    title: "WeddiSnap",
    description:
      "A private video gallery app for celebrations. Guests scan a QR code and upload their own videos directly. Built for a photography agency in Slovenia as a tool that brings in new clients through every event it powers.",
    tools: ["figma", "lovable"],
    href: "/use-cases/weddisnap",
  },
  {
    thumbnail: "https://images.unsplash.com/photo-1586105449897-20b5efeb3233?w=700&auto=format&fit=crop&q=70",
    primaryPill: "Website & Design",
    title: "Dom Trifunčević",
    description:
      "A care home website built for a family that needed trust before a decision. Clear room options, 24/7 medical care highlighted upfront, and a structure designed to turn a first visit into a scheduled tour.",
    tools: ["framer", "bolt"],
    href: "/use-cases/dom-trifuncevic",
  },
  {
    thumbnail: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=700&auto=format&fit=crop&q=70",
    primaryPill: "New Website",
    title: "Viena Tour",
    description:
      "A new website for a passenger transport company with 39 years of experience. Built around clear route information, fleet presentation, and a structure that converts first-time visitors into ticket buyers or rental inquiries.",
    tools: ["bolt"],
    href: "/use-cases/viena-tour",
  },
];

/* ── Clamped description ── */
const ClampedDescription = ({ text, href }: { text: string; href: string }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const check = () => {
      const el = ref.current;
      if (el) setOverflows(el.scrollHeight > el.clientHeight + 2);
    };
    const timer = setTimeout(check, 120);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div>
      <p
        ref={ref}
        className="text-[14px] leading-[22px]"
        style={{
          color: "var(--wiz-muted)",
          display: "-webkit-box",
          WebkitLineClamp: 4,
          WebkitBoxOrient: "vertical" as const,
          overflow: "hidden",
        }}
      >
        {text}
      </p>
      {overflows && (
        <Link
          to={href}
          className="mt-1.5 inline-block text-[13px] font-medium transition-opacity hover:opacity-75"
          style={{ color: "var(--wiz-text)", opacity: 0.55 }}
        >
          Read more →
        </Link>
      )}
    </div>
  );
};

/* ── Page ── */
const AllCaseStudies = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero — compact inner page height */}
      <div className="relative" style={{ minHeight: "360px" }}>
        <HeroBackground />
        <div className="relative z-10 flex flex-col" style={{ minHeight: "360px" }}>
          <Navbar />
          <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
            <span className="fl-wiz-kicker text-[14px] font-medium leading-[20px]">✦ Projects. Built. Delivered.</span>
            <h1 className="fl-hero-title mt-4 text-[32px] font-semibold tracking-[-0.025em] leading-[1.15] md:text-[44px]">
              Real projects, built around real business needs.
            </h1>
            <p className="fl-hero-subtext mt-4 max-w-[560px] text-[16px] md:text-[17px] leading-[28px]">
              From custom AI tools and lead systems to websites and interface design, each project here solves one
              specific problem for one specific client.
            </p>
          </div>
        </div>
      </div>

      {/* Cards grid */}
      <section className="bg-[#F6F9FF] py-20 dark:bg-[#050117] md:py-32">
        <div className="container mx-auto max-w-[1100px] px-4">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {caseStudies.map((study) => (
              <article
                key={study.title}
                className="group relative flex flex-col overflow-hidden rounded-[20px] transition-[border-color] duration-200"
                style={{
                  background: "var(--wiz-surface)",
                  border: "1px solid var(--wiz-divider)",
                  boxShadow: "var(--wiz-shadow)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "rgba(0,122,255,0.24)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--wiz-divider)";
                }}
              >
                {/* Top highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-6 top-0 h-px"
                  style={{
                    background: "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.45) 50%, transparent 100%)",
                  }}
                />

                {/* Thumbnail */}
                <div className="aspect-[16/9] overflow-hidden">
                  <img
                    src={study.thumbnail}
                    alt={study.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  {/* Pills */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                      style={{
                        background: "var(--wiz-selected-tint)",
                        color: "hsl(var(--primary))",
                        border: "1px solid rgba(0,122,255,0.16)",
                      }}
                    >
                      {study.primaryPill}
                    </span>
                    {study.aiPill && (
                      <span
                        className="inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium tracking-[-0.01em]"
                        style={{
                          background: "transparent",
                          color: "hsl(var(--primary))",
                          border: "1px solid hsl(var(--primary))",
                        }}
                      >
                        {study.aiPill}
                      </span>
                    )}
                  </div>

                  {/* Separator */}
                  <div className="mt-3 mb-3 h-px w-full" style={{ background: "var(--wiz-divider)" }} />

                  {/* Title */}
                  <h3
                    className="text-[18px] font-medium leading-[26px] tracking-[-0.01em]"
                    style={{ color: "var(--wiz-text)" }}
                  >
                    {study.title}
                  </h3>

                  {/* Description */}
                  <div className="mt-2.5">
                    <ClampedDescription text={study.description} href={study.href} />
                  </div>

                  {/* Spacer */}
                  <div className="flex-1" />

                  {/* Bottom separator */}
                  <div className="mt-4 h-px w-full" style={{ background: "var(--wiz-divider)" }} />

                  {/* Built with */}
                  <div className="mt-3">
                    <span className="text-[11px] font-medium" style={{ color: "var(--wiz-muted)" }}>
                      built with
                    </span>
                    <div className="mt-2 flex items-center gap-3">
                      {study.tools.map((toolKey, i) => {
                        const tool = toolMap[toolKey];
                        if (!tool) return null;
                        return (
                          <span key={toolKey} className="flex items-center gap-3">
                            {i > 0 && (
                              <span className="inline-block h-3 w-px" style={{ background: "var(--wiz-divider)" }} />
                            )}
                            <span className="flex items-center gap-1.5" style={{ color: "var(--wiz-muted)" }}>
                              {tool.icon}
                              <span className="text-[12px] font-medium" style={{ color: "var(--wiz-muted)" }}>
                                {tool.name}
                              </span>
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* View case study — right aligned */}
                  <div className="mt-3 flex justify-end">
                    <Link
                      to={study.href}
                      className="text-[13px] font-medium transition-opacity hover:opacity-75"
                      style={{ color: "hsl(var(--primary))" }}
                    >
                      View case study →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AllCaseStudies;
