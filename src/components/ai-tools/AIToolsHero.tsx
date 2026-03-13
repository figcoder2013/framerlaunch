import { useState } from "react";
import { ArrowUp } from "lucide-react";

const AIToolsHero = () => {
  const [input, setInput] = useState("");

  const scrollToContact = () => {
    const el = document.getElementById("ai-tools-contact");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative overflow-hidden py-24 md:py-36 bg-[#F6F9FF] dark:bg-[#050117]">
      {/* Atmospheric glow */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="fl-glow fl-glow-1 absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(0,122,255,0.12) 0%, rgba(0,122,255,0) 70%)",
            filter: "blur(60px)",
          }}
        />
        <div
          className="fl-glow fl-glow-2 absolute left-[40%] top-[60%] h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: "radial-gradient(circle, rgba(0,122,255,0.08) 0%, rgba(0,122,255,0) 70%)",
            filter: "blur(50px)",
          }}
        />
      </div>

      <div className="container relative z-10 mx-auto max-w-[1100px] px-4">
        <div className="mx-auto max-w-[720px] text-center">
          {/* H1 */}
          <h1 className="fl-hero-title text-[32px] leading-[1.18] font-semibold tracking-[-0.03em] sm:text-[40px] md:text-[48px]">
            AI Custom Solutions for real business workflows
          </h1>

          {/* Subtitle */}
          <p className="fl-hero-subtext mx-auto mt-6 max-w-[600px] text-[16px] leading-[26px] md:text-[17px] md:leading-[28px]">
            From internal tools to niche AI products, I help turn business bottlenecks, repetitive tasks, and early-stage
            ideas into focused digital solutions that are built around how your workflow actually works.
          </p>

          {/* Fake chat input */}
          <div className="mx-auto mt-10 max-w-[560px]">
            <div
              className="flex items-center gap-3 rounded-[16px] p-1.5 transition-all duration-200"
              style={{
                background: "var(--wiz-surface)",
                border: "1px solid var(--wiz-divider)",
                boxShadow: "var(--wiz-shadow)",
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") scrollToContact();
                }}
                placeholder="Describe the workflow, problem, or AI idea you want to build..."
                className="flex-1 bg-transparent px-4 py-3 text-[15px] leading-[22px] outline-none placeholder:opacity-70"
                style={{
                  color: "var(--wiz-text)",
                }}
              />
              <button
                type="button"
                onClick={scrollToContact}
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] transition-opacity hover:opacity-90 active:opacity-80"
                style={{ background: "hsl(var(--primary))" }}
                aria-label="Send"
              >
                <ArrowUp className="h-[18px] w-[18px] text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AIToolsHero;
