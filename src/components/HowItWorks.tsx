import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

const steps = [
  {
    title: "Share your business details",
    description: "Answer a few focused questions about your business and website needs.",
    bullets: [
      "Works for new websites and redesigns",
      "Helps define structure before design",
      "Removes guesswork early",
    ],
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "We analyze your inputs",
    description: "Your answers are structured and evaluated to define the right website approach.",
    bullets: [
      "Understands business context",
      "Identifies website structure needs",
      "Focuses on usability",
    ],
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "Get your website plan",
    description: "You receive a clear, easy-to-read website plan tailored to your business.",
    bullets: [
      "Feature recommendations",
      "Clear layout direction",
      "Focused on outcomes",
    ],
    image: "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "Refine if needed",
    description: "Review the plan and refine it if something needs adjustment.",
    bullets: [
      "Clarify priorities",
      "Keeps plan concise",
      "Stays goal-driven",
    ],
    image: "https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "Build with confidence",
    description: "Move forward knowing exactly what your website should include.",
    bullets: [
      "No wasted budget",
      "Clear expectations",
      "Designed for growth",
    ],
    image: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80",
  },
];

const HowItWorks = () => {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = stepRefs.current.findIndex((ref) => ref === entry.target);
            if (index !== -1) {
              setActiveStep(index);
            }
          }
        });
      },
      {
        root: null,
        rootMargin: "-40% 0px -40% 0px",
        threshold: 0,
      }
    );

    stepRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <section id="how-it-works" ref={sectionRef} className="py-20 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            How it works
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            From questions to a complete website plan in five simple steps.
          </p>
        </div>

        <div className="relative">
          {steps.map((step, index) => (
            <div
              key={index}
              ref={(el) => (stepRefs.current[index] = el)}
              className={`py-16 md:py-24 transition-opacity duration-500 ${
                activeStep === index ? "opacity-100" : "opacity-40"
              }`}
            >
              <div
                className={`grid md:grid-cols-2 gap-8 md:gap-16 items-center ${
                  index % 2 === 1 ? "md:flex-row-reverse" : ""
                }`}
              >
                {/* Image */}
                <div className={`${index % 2 === 1 ? "md:order-2" : ""}`}>
                  <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-background/50">
                    <img
                      src={step.image}
                      alt={step.title}
                      className="w-full aspect-video object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background/40 to-transparent" />
                    <div className="absolute top-4 left-4 w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                      {index + 1}
                    </div>
                  </div>
                </div>

                {/* Text */}
                <div className={`${index % 2 === 1 ? "md:order-1" : ""}`}>
                  <h3 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
                    {step.title}
                  </h3>
                  <p className="text-muted-foreground mb-6 text-lg">
                    {step.description}
                  </p>
                  <ul className="space-y-3">
                    {step.bullets.map((bullet, bulletIndex) => (
                      <li key={bulletIndex} className="flex items-center gap-3">
                        <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                          <Check className="w-3 h-3 text-primary" />
                        </div>
                        <span className="text-foreground">{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
