import { useEffect, useState } from "react";
import { Instagram, Youtube, Linkedin } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const navLinks = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Case Studies", href: "#case-studies" },
  { label: "Services", href: "#services" },
  { label: "Contact", href: "#contact" },
];

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Use", href: "/terms-of-use" },
];

const socialLinks = [
  { label: "YouTube", href: "https://www.youtube.com/@figcoder", icon: <Youtube className="w-5 h-5" /> },
  {
    label: "X",
    href: "https://x.com/FigCoder",
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.259 5.63 5.905-5.63zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/zeljko-djurdjevic", icon: <Linkedin className="w-5 h-5" /> },
  { label: "Instagram", href: "https://www.instagram.com/figcoder/", icon: <Instagram className="w-5 h-5" /> },
];

const Footer = () => {
  const [isDark, setIsDark] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const handleLogoClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      navigate("/");
    }
  };

  const handleGetMyPlan = () => {
    if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      navigate("/");
    }
  };

  const scrollToSection = (href: string) => {
    if (href === "#") return;
    if (location.pathname === "/") {
      const element = document.querySelector(href);
      element?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/" + href);
    }
  };

  const logoFilter = isDark ? "brightness(0) invert(1)" : "brightness(0) opacity(0.82)";

  return (
    <footer style={{ background: "var(--wiz-surface)", borderTop: "1px solid var(--wiz-divider)" }}>
      <div className="py-14 md:py-16" style={{ borderBottom: "1px solid var(--wiz-divider)" }}>
        <div className="container mx-auto px-4 max-w-[1100px]">
          <div className="grid md:grid-cols-3 gap-12">
            <div>
              <a href="/" onClick={handleLogoClick} className="block mb-4">
                <img
                  src="/logo.svg"
                  alt="FigCoder"
                  className="h-7 w-auto"
                  style={{ filter: logoFilter, transition: "filter 200ms ease" }}
                />
              </a>
              <p className="text-[14px] leading-[22px] mb-6" style={{ color: "var(--wiz-muted)" }}>
                FigCoder helps you turn your idea into a website, a design, or a custom AI product with clarity from the
                first step.
              </p>
              <div className="flex gap-3">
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
              <a
                href="mailto:hello@figcoder.com"
                className="mt-4 inline-block text-[14px] font-medium"
                style={{ color: "hsl(var(--primary))" }}
              >
                hello@figcoder.com
              </a>
            </div>

            <div className="flex flex-col items-start md:items-center">
              <h4 className="text-[14px] font-semibold mb-4" style={{ color: "var(--wiz-text)" }}>
                Navigation
              </h4>
              <ul className="space-y-3">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <button
                      onClick={() => scrollToSection(link.href)}
                      className="text-[14px] transition-colors"
                      style={{ color: "var(--wiz-muted)" }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "var(--wiz-text)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = "var(--wiz-muted)";
                      }}
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col items-start">
              <h4 className="text-[14px] font-semibold mb-4" style={{ color: "var(--wiz-text)" }}>
                Legal
              </h4>
              <ul className="space-y-3">
                {legalLinks.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-[14px] transition-colors"
                      style={{ color: "var(--wiz-muted)" }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "var(--wiz-text)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = "var(--wiz-muted)";
                      }}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="py-10 md:py-12">
        <div className="container mx-auto px-4 max-w-[1100px]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <p className="text-[20px] md:text-[24px] leading-[32px] font-medium" style={{ color: "var(--wiz-text)" }}>
              Ready to build?
            </p>
            <button
              type="button"
              onClick={handleGetMyPlan}
              className="inline-flex items-center justify-center h-[52px] px-8 rounded-full text-[16px] font-medium text-white transition-opacity hover:opacity-90 active:opacity-80"
              style={{ background: "hsl(var(--primary))" }}
            >
              Get my plan
            </button>
          </div>

          <div className="mt-10 pt-8" style={{ borderTop: "1px solid var(--wiz-divider)" }}>
            <p className="text-[13px] text-center" style={{ color: "var(--wiz-muted)" }}>
              © 2026 FigCoder. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
