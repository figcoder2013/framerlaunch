import { useEffect, useMemo, useState } from "react";
import { Menu, X, SunMoon } from "lucide-react";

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

  const [open, setOpen] = useState(false);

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  const scrollToSection = (href: string) => {
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: "smooth" });
    setOpen(false);
  };

  const navLinkClass = useMemo(() => "text-[14px] font-medium transition-colors", []);

  return (
    <nav className="absolute top-0 left-0 right-0 z-50">
      <div className="mx-auto max-w-[1100px] px-4 md:px-6">
        <div className="flex h-14 md:h-20 items-center justify-between">
          {/* Logo */}
          <a
            href="#"
            className="text-[17px] md:text-[18px] font-semibold tracking-tight hover:opacity-80 transition-opacity"
            style={{ color: "hsl(var(--foreground))" }}
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
              setOpen(false);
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
                className={navLinkClass}
                style={{ color: "var(--fl-nav-link)" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "var(--fl-nav-link-hover)")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "var(--fl-nav-link)")}
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Right actions: Toggle + Hamburger (mobile/tablet) + CTA (desktop) */}
          <div className="flex items-center gap-3">
            {/* Theme toggle pill (always visible, not inside menu) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              aria-pressed={theme === "dark"}
              className="
                fl-theme-toggle
                relative
                inline-flex items-center
                rounded-full
                select-none
                transition-colors
              "
              style={{
                background: "var(--fl-nav-toggle-track)",
                border: "1px solid var(--fl-nav-toggle-border)",
                boxShadow: "var(--fl-nav-toggle-shadow)",
              }}
            >
              {/* Track size is controlled by padding tokens */}
              <span className="relative block h-[22px] w-[38px]">
                {/* Thumb */}
                <span
                  className="absolute top-0 left-0 h-[22px] w-[22px] rounded-full transition-transform duration-200"
                  style={{
                    background: "var(--fl-nav-toggle-thumb)",
                    boxShadow: "var(--fl-nav-toggle-thumb-shadow)",
                    transform: theme === "dark" ? "translateX(16px)" : "translateX(0px)",
                  }}
                >
                  <span className="absolute inset-0 grid place-items-center">
                    <SunMoon className="h-[14px] w-[14px]" style={{ color: "var(--fl-nav-toggle-icon)" }} />
                  </span>
                </span>
              </span>
            </button>

            {/* Hamburger (mobile + tablet) */}
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={open}
              className="
                inline-flex lg:hidden items-center justify-center
                h-10 w-10
                rounded-xl
                transition-colors
              "
              style={{
                border: "1px solid rgba(255,255,255,0.0)",
                background: "transparent",
                color: "hsl(var(--foreground))",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(0,122,255,0.06)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
            >
              {open ? <X className="h-[18px] w-[18px]" /> : <Menu className="h-[18px] w-[18px]" />}
            </button>

            {/* CTA (desktop only) */}
            <a
              href={FRAMER_TEMPLATES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="
                hidden lg:inline-flex
                items-center justify-center
                h-10 px-5
                rounded-full
                text-[15px] font-medium
                transition-opacity
                whitespace-nowrap
              "
              style={{
                background: "hsl(var(--primary))",
                color: "hsl(var(--primary-foreground))",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.92")}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              onMouseDown={(e) => (e.currentTarget.style.opacity = "0.86")}
              onMouseUp={(e) => (e.currentTarget.style.opacity = "0.92")}
            >
              Framer Templates
            </a>
          </div>
        </div>

        {/* Mobile/Tablet Panel */}
        {open && (
          <div className="lg:hidden pb-4">
            <div
              className="rounded-2xl overflow-hidden"
              style={{
                background: "var(--fl-nav-panel-bg)",
                border: `1px solid var(--fl-nav-panel-border)`,
                boxShadow: "var(--fl-nav-panel-shadow)",
                backdropFilter: "blur(18px)",
              }}
            >
              <div className="px-4 py-4">
                <div className="flex flex-col gap-2">
                  {navLinks.map((link) => (
                    <button
                      key={link.href}
                      onClick={() => scrollToSection(link.href)}
                      className="text-left py-2 text-[15px] font-medium transition-colors"
                      style={{ color: "var(--fl-nav-link)" }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = "var(--fl-nav-link-hover)")}
                      onMouseLeave={(e) => (e.currentTarget.style.color = "var(--fl-nav-link)")}
                    >
                      {link.label}
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex justify-center">
                  <a
                    href={FRAMER_TEMPLATES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                      inline-flex items-center justify-center
                      h-10 px-5
                      rounded-full
                      text-[15px] font-medium
                      transition-opacity
                      whitespace-nowrap
                    "
                    style={{
                      background: "hsl(var(--primary))",
                      color: "hsl(var(--primary-foreground))",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.92")}
                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
                    onMouseDown={(e) => (e.currentTarget.style.opacity = "0.86")}
                    onMouseUp={(e) => (e.currentTarget.style.opacity = "0.92")}
                  >
                    Framer Templates
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
