import { ArrowRight } from "lucide-react";

const CreatorNextStep = () => {
  return (
    <section className="py-16 md:py-24 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div
          className="rounded-[24px] px-8 py-14 md:px-16 md:py-20 text-center"
          style={{
            background: "var(--wiz-surface)",
            border: "1px solid var(--wiz-divider)",
          }}
        >
          <span className="block text-[13px] leading-[20px] font-medium uppercase tracking-[0.08em] fl-wiz-kicker">
            Schedule a meeting
          </span>
          <h2 className="mt-3 text-3xl md:text-4xl font-semibold tracking-[-0.025em] leading-[1.15] pb-1 fl-section-title">
            The right project starts
            <br />
            with a clear brief
          </h2>
          <p
            className="mt-5 text-[16px] md:text-[17px] leading-[28px] max-w-[580px] mx-auto text-left md:text-center"
            style={{ color: "var(--wiz-muted)" }}
          >
            Get started with FigCoder to generate your AI plan or contact me directly. Describe your project in your own
            words — what is important, what you want to achieve, and what you are unsure about. I will come up with
            concrete suggestions tailored to your specific goals.
          </p>
          <a
            href="https://calendly.com/zeljko-djurdjevic/30min"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-10 inline-flex items-center justify-center gap-2 h-[52px] px-8 rounded-full text-[16px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
            style={{ background: "hsl(var(--primary))" }}
          >
            Book a call
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default CreatorNextStep;
