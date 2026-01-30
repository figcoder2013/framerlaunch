import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const services = [
  {
    title: "Template Customization",
    description:
      "We adapt a proven Framer template to your business — content, visuals, and one custom section.",
    bullets: [
      "Faster than building from scratch",
      "Visual adjustments included",
      "One custom section added",
      "We fix bad templates",
      "Cost-effective approach",
    ],
  },
  {
    title: "Custom Framer Website",
    description:
      "A fully custom website built on Framer, tailored to your business and growth goals.",
    bullets: [
      "Built from scratch",
      "Designed around your plan",
      "Custom layout and structure",
      "Optimized user experience",
      "No template limitations",
      "Long-term flexibility",
    ],
  },
];

const Services = () => {
  const scrollToForm = () => {
    const element = document.getElementById("hero-form");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="services" className="py-20 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Our Services
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Two paths to a professional Framer website, depending on your needs.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto mb-12">
          {services.map((service, index) => (
            <div
              key={index}
              className="p-8 rounded-2xl border border-border bg-secondary/30 hover:bg-secondary/50 transition-colors"
            >
              <h3 className="text-2xl font-bold text-foreground mb-4">
                {service.title}
              </h3>
              <p className="text-muted-foreground mb-6">{service.description}</p>
              <ul className="space-y-3">
                {service.bullets.map((bullet, bulletIndex) => (
                  <li key={bulletIndex} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                      <Check className="w-3 h-3 text-primary" />
                    </div>
                    <span className="text-foreground text-sm">{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Button
            onClick={scrollToForm}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            size="lg"
          >
            See if this fits your project
          </Button>
        </div>
      </div>
    </section>
  );
};

export default Services;
