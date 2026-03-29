import { useNavigate } from "react-router-dom";
import { ArrowRight, Download } from "lucide-react";

const socialLinks = [
  {
    label: "YouTube",
    href: "https://www.youtube.com/@figcoder",
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z" />
        <polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "X",
    href: "https://x.com/FigCoder",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.259 5.63 5.905-5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/zeljko-djurdjevic",
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect x="2" y="9" width="4" height="12" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/figcoder/",
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
];

const CreatorHero = () => {
  return (
    <section className="flex-1 flex items-center py-24 md:py-36">
      <div className="container mx-auto px-4 max-w-[1100px] w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
          {/* Text */}
          <div className="flex flex-col">
            <span className="text-[14px] leading-[20px] font-medium mb-6 fl-wiz-kicker text-center">Željko Đurđević</span>
            <h1 className="pb-2 text-4xl md:text-5xl lg:text-[52px] font-semibold tracking-[-0.03em] leading-[1.12] fl-hero-title text-center">
              Plan it with AI.
              <br />
              Build it with me.
            </h1>
            <p
              className="mt-6 text-[16px] md:text-[17px] leading-[28px] max-w-[480px]"
              style={{ color: "var(--fl-hero-subtext)" }}
            >
              FigCoder helps clients think clearly about what they need. I'm the one who takes that plan and turns it
              into a website, a design, or a custom AI product.
            </p>

            {/* CTAs */}
            <div className="mt-10 gap-3 flex-wrap flex items-center justify-center">
              <a
                href="https://calendly.com/zeljko-djurdjevic/30min"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 h-[52px] px-8 rounded-full text-[16px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
                style={{ background: "hsl(var(--primary))" }}
              >
                Book a call
                <ArrowRight className="w-4 h-4" />
              </a>
              <a
                href="/cv-placeholder.pdf"
                download
                className="inline-flex items-center justify-center gap-2 h-[52px] px-8 rounded-full text-[16px] font-medium transition-opacity hover:opacity-90 active:opacity-80"
                style={{
                  background: "var(--wiz-surface-2)",
                  color: "var(--wiz-text)",
                  border: "1px solid var(--wiz-divider)",
                }}
              >
                <Download className="w-4 h-4" />
                Free Resume
              </a>
            </div>

            {/* Social icons */}
            <div className="mt-6 gap-3 flex items-center justify-center">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                  style={{
                    background: "var(--wiz-surface-2)",
                    border: "1px solid var(--wiz-divider)",
                    color: "var(--wiz-muted)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = "var(--wiz-text)";
                    e.currentTarget.style.borderColor = "rgba(0,122,255,0.28)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = "var(--wiz-muted)";
                    e.currentTarget.style.borderColor = "var(--wiz-divider)";
                  }}
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Photo */}
          <div className="flex justify-center md:justify-end">
            <div
              className="w-full max-w-[440px] aspect-[3/4] rounded-[20px] overflow-hidden"
              style={{ border: "1px solid var(--wiz-divider)" }}
            >
              <img
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=880&q=80"
                alt="Željko Đurđević, creator of FigCoder"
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
