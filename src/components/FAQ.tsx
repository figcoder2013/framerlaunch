import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "What exactly is included in the website plan?",
    answer:
      "Your website plan includes a clear overview of recommended pages, features, content structure, and layout direction. It's designed to give you everything you need to confidently move forward with building your site.",
  },
  {
    question: "How long does it take to receive my plan?",
    answer:
      "Most plans are generated within 24-48 hours after you complete the questionnaire. You'll receive an email notification when your plan is ready to view.",
  },
  {
    question: "Is the plan really free?",
    answer:
      "Yes, the website plan is completely free with no strings attached. We believe in providing value upfront so you can make informed decisions about your website project.",
  },
  {
    question: "What happens after I receive my plan?",
    answer:
      "After reviewing your plan, you can choose to implement it yourself, hire your own developer, or work with us on template customization or a custom build. There's no obligation to use our services.",
  },
  {
    question: "Is my information kept private?",
    answer:
      "Absolutely. Your business information is used solely for generating your website plan. We never share, sell, or distribute your data to third parties.",
  },
  {
    question: "Can I request changes to my plan?",
    answer:
      "Yes! If something in your plan needs adjustment, you can request refinements. We want to make sure the plan accurately reflects your business needs before you move forward.",
  },
];

const FAQ = () => {
  return (
    <section className="py-20 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Everything you need to know about our website planning service.
          </p>
        </div>

        <div className="max-w-3xl mx-auto">
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="border border-border rounded-lg px-6 bg-secondary/20"
              >
                <AccordionTrigger className="text-left text-foreground hover:text-primary hover:no-underline py-4">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};

export default FAQ;
