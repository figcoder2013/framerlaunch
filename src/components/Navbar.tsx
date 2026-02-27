import { useEffect, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";

const navLinks = [
  { label: "How it works", href: "#how-it-works" },
  { label: "Services", href: "#services" },
  { label: "Blog", href: "#blog" },
  { label: "Contact", href: "#contact" },
];

const THEME_STORAGE_KEY = "fl_theme";
const FRAMER_TEMPLATES_URL = "https://www.framer.com/marketplace/templates/";

const Navbar = () => {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === "dark" ? "dark" : "light";
  });

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;

    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
      root.classList.add("dark");
      localStorage.setItem(THEME_STORAGE_KEY, "dark");
    } else {
      root.removeAttribute("data-theme");
      root.classList.remove("dark");
      localStorage.setItem(THEME_STORAGE_KEY, "light");
    }
  }, [theme]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    element?.scrollIntoView({ behavior: "smooth" });
    setMenuOpen(false);
  };

  // HARD SIZES (force smaller than hamburger)
  const TOGGLE_H = 34; // px  (hamburger is 40px)
  const TOGGLE_W = 58; // px
  const TOGGLE_PAD = "var(--fl-nav-toggle-pad)"; // light/dark token
  const THUMB = 24; // px
  const SHIFT_X = TOGGLE_W - THUMB - 2 * 4; // conservative shift baseline (works with pad token)

  const thumbTranslateX = theme === "dark" ? SHIFT_X : 0;

  return (
    <nav
      className="relative z-50 border-b"
      style={{
        background: "transparent",
        borderBottomColor: "var(--fl-nav-separator)",
      }}
    >
      <div className="mx-auto max-w-[1100px] px-4 md:px-6">
        <div className="relative flex h-16 md:h-20 items-center justify-between">
          {/* Logo */}
          <a
            href="#"
            className="text-[17px] md:text-[18px] font-semibold tracking-tight text-foreground hover:opacity-80 transition-opacity"
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            FramerLaunch
          </a>

          {/* Center Links (desktop only) */}
          <div className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => (
              <button
                key={link.href}
                onClick={() => scrollToSection(link.href)}
                className="text-[14px] font-medium transition-colors"
                style={{ color: "var(--fl-nav-link)" }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = "var(--fl-nav-link-hover)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = "var(--fl-nav-link)";
                }}
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-3">
            {/* Theme toggle (FORCED smaller) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="relative inline-flex items-center rounded-full select-none"
              style={{
                height: TOGGLE_H,
                width: TOGGLE_W,
                padding: TOGGLE_PAD,
                background: "var(--fl-nav-toggle-track)",
                border: "1px solid var(--fl-nav-toggle-border)",
                boxShadow: "var(--fl-nav-toggle-shadow)",
                lineHeight: 0, // important: prevents text metrics from affecting height
              }}
            >
              <span
                className="inline-flex items-center justify-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  height: THUMB,
                  width: THUMB,
                  transform: `translateX(${thumbTranslateX}px)`,
                  background: "var(--fl-nav-toggle-thumb)",
                  boxShadow: "var(--fl-nav-toggle-thumb-shadow)",
                }}
              >
                {theme === "dark" ? (
                  <Sun className="h-[13px] w-[13px]" style={{ color: "var(--fl-nav-toggle-icon)" }} />
                ) : (
                  <Moon className="h-[13px] w-[13px]" style={{ color: "var(--fl-nav-toggle-icon)" }} />
                )}
              </span>
            </button>

            {/* Desktop CTA */}
            <a
              href={FRAMER_TEMPLATES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="
                hidden lg:inline-flex items-center justify-center
                h-10 px-4
                rounded-full
                bg-[hsl(var(--primary))]
                text-white
                text-[15px] font-medium
                hover:opacity-90 active:opacity-80
                transition-opacity
                whitespace-nowrap
              "
            >
              Framer Templates
            </a>

            {/* Hamburger (tablet + mobile) */}
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-full transition-colors"
              style={{
                background: "var(--fl-nav-toggle-track)",
                border: "1px solid var(--fl-nav-toggle-border)",
                boxShadow: "var(--fl-nav-toggle-shadow)",
                color: "var(--fl-nav-link)",
                lineHeight: 0,
              }}
            >
              {menuOpen ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
            </button>

            {/* Mobile / Tablet Panel */}
            {menuOpen && (
              <div
                className="
                  absolute right-0 top-full mt-3
                  w-[min(92vw,340px)]
                  rounded-[24px]
                  p-4
                  lg:hidden
                "
                style={{
                  background: "var(--fl-nav-panel-bg)",
                  border: "1px solid var(--fl-nav-panel-border)",
                  backdropFilter: "blur(18px)",
                  boxShadow: "var(--fl-nav-panel-shadow)",
                }}
              >
                <div className="flex flex-col items-start gap-1">
                  {navLinks.map((link) => (
                    <button
                      key={link.href}
                      onClick={() => scrollToSection(link.href)}
                      className="w-full text-left px-2 py-2 text-[15px] font-medium transition-colors"
                      style={{ color: "var(--fl-nav-link)" }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "var(--fl-nav-link-hover)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = "var(--fl-nav-link)";
                      }}
                    >
                      {link.label}
                    </button>
                  ))}

                  <div className="mt-4 w-full flex justify-center">
                    <a
                      href={FRAMER_TEMPLATES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="
                        inline-flex items-center justify-center
                        h-10 px-4
                        rounded-full
                        bg-[hsl(var(--primary))]
                        text-white
                        text-[15px] font-medium
                        hover:opacity-90 active:opacity-80
                        transition-opacity
                        whitespace-nowrap
                      "
                      onClick={() => setMenuOpen(false)}
                    >
                      Framer Templates
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
