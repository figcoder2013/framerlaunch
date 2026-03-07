import { Button } from "@/components/ui/button";

const caseStudies = [
  {
    title: "Why a Website Plan Saves You Money",
    description:
      "Learn how planning your website before building can cut costs and improve results.",
    image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "Landing Page vs Multi-Page: Which Is Right for You?",
    description:
      "A clear breakdown of when to choose a single landing page or a full multi-page site.",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80",
  },
  {
    title: "5 Signs Your Website Needs a Redesign",
    description:
      "Discover the warning signs that your current website is holding your business back.",
    image: "https://images.unsplash.com/photo-1559028012-481c04fa702d?w=800&auto=format&fit=crop&q=80",
  },
];

const CaseStudies = () => {
  return (
    <section id="case-studies" className="py-20 md:py-32 bg-secondary/20">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Case Studies
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Insights and tips to help you build a better website.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-12">
          {caseStudies.map((post, index) => (
            <article
              key={index}
              className="group rounded-2xl overflow-hidden border border-border bg-card hover:border-primary/50 transition-colors"
            >
              <div className="aspect-video overflow-hidden">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-6">
                <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                  {post.title}
                </h3>
                <p className="text-muted-foreground text-sm mb-4">
                  {post.description}
                </p>
                <a
                  href="#"
                  className="text-sm text-primary hover:underline font-medium"
                >
                  Learn more →
                </a>
              </div>
            </article>
          ))}
        </div>

        <div className="text-center">
          <Button variant="outline" className="border-border text-foreground hover:bg-secondary">
            All Blog Posts
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CaseStudies;
