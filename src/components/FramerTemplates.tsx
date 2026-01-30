import { Button } from "@/components/ui/button";

const FramerTemplates = () => {
  return (
    <section id="framer-templates" className="py-20 md:py-32 bg-secondary/20">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
          Explore Framer Templates
        </h2>
        <p className="text-muted-foreground max-w-xl mx-auto mb-8">
          Browse professionally designed Framer templates you can use as a starting point for your website.
        </p>
        <Button
          asChild
          className="bg-primary text-primary-foreground hover:bg-primary/90"
          size="lg"
        >
          <a href="https://www.framer.com/marketplace/templates">
            Visit Framer Marketplace
          </a>
        </Button>
      </div>
    </section>
  );
};

export default FramerTemplates;
