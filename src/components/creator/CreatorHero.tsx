import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

const CreatorHero = () => {
  return (
    <section className="py-24 md:py-36 bg-[#F6F9FF] dark:bg-[#050117]">
      <div className="container mx-auto px-4 max-w-[1100px]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
          {/* Text */}
          <div className="flex flex-col">
            <span
              className="text-[14px] leading-[20px] font-medium mb-6 fl-wiz-kicker"
            >
              Hi, I'm Zeljko, creator of FigCoder
            </span>
            <h1
              className="text-4xl md:text-5xl lg:text-[52px] font-semibold tracking-[-0.03em] leading-[1.12] fl-section-title"
            >
              Building models that create real value
            </h1>
            <p
              className="mt-6 text-[16px] md:text-[17px] leading-[28px] max-w-[480px]"
              style={{ color: "var(--wiz-muted)" }}
            >
              I focus on building solutions that solve the right problem, fit the business behind them, and create value that holds up in practice.
            </p>
            <Link
              to="/#contact"
              className="mt-10 inline-flex items-center justify-center gap-2 h-[52px] px-8 rounded-full text-[16px] font-medium text-primary-foreground transition-opacity hover:opacity-90 active:opacity-80 bg-primary self-start"
            >
              Get in touch
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Photo */}
          <div className="flex justify-center md:justify-end">
            <div className="w-full max-w-[440px] aspect-[3/4] rounded-[20px] overflow-hidden" style={{ border: "1px solid var(--wiz-divider)" }}>
              <img
                src="/creator-photo.jpg"
                alt="Zeljko, creator of FigCoder"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CreatorHero;
