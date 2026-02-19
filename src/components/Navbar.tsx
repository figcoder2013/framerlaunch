import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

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

  const toggleTheme = () => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  };

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav
      className="
        fixed top-0 left-0 right-0 z-10
        bg-[hsl(var(--glass-bg))] backdrop-blur-[20px]
        border-b border-[hsl(var(--glass-border))]
      "
    >
      <div className="mx-auto max-w-[1100px] px-4 md:px-6">
        <div className="flex h-16 md:h-20 items-center justify-between">
          {/* Logo */}
          <a
            href="#"
            className="text-[17px] md:text-[18px] font-semibold tracking-tight text-foreground hover:opacity-80 transition-opacity"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            FramerLaunch
          </a>

          {/* Center Links (desktop only) */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <button
                key={link.href}
                onClick={() => scrollToSection(link.href)}
                className="text-[14px] font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Right actions: Theme toggle + CTA */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="
                inline-flex items-center justify-center
                h-10 w-10
                rounded-xl
                border border-[hsl(var(--border))]
                bg-transparent
                text-foreground
                hover:bg-[hsl(var(--secondary))]
                transition-colors
              "
            >
              {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>

            <a
              href={FRAMER_TEMPLATES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="
                inline-flex items-center justify-center
                h-10 px-4
                rounded-xl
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
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
