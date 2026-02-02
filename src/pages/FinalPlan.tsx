import { useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowUp, Check, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  role: "assistant" | "user";
  content: string;
}

const initialPlanContent = `Based on my analysis of your business, I've created a comprehensive website plan designed to achieve your goals.

**Business Understanding**
You're building a service-based business that needs a professional online presence to attract and convert potential clients. Your target audience values clarity, trust, and easy access to information.

**Primary Website Goal**
Convert visitors into qualified leads through a clear value proposition and streamlined contact process.

**Recommended Structure**
1. **Hero Section** — Clear headline, subheadline, and primary CTA
2. **Services Overview** — What you offer and how it helps
3. **How It Works** — Simple 3-step process
4. **Social Proof** — Testimonials or case studies
5. **About Section** — Build trust and credibility
6. **FAQ** — Address common objections
7. **Contact/CTA Section** — Final conversion point

**Key Calls to Action**
- Primary: "Get Started" or "Book a Call"
- Secondary: "Learn More" or "View Services"

**Content Recommendations**
- Lead with benefits, not features
- Use specific numbers when possible
- Include trust signals (testimonials, logos, certifications)
- Keep paragraphs short and scannable

**Technical Considerations**
- Mobile-first responsive design
- Fast loading times (optimized images)
- Clear navigation structure
- SEO-friendly page structure`;

const refinedResponse = `Thank you for that additional context — it helps me refine the plan.

Based on your input, I've made the following adjustments:

**Updated Recommendations**
- I've prioritized the elements you mentioned and restructured the page flow accordingly
- The CTA language has been refined to better match your brand voice
- I've added specific section suggestions that align with your unique selling points

**Next Steps**
This plan is now ready to be implemented. You can choose between a template-based approach for faster delivery, or a fully custom build for maximum flexibility.

Scroll down to see your implementation options and get started.`;

const FinalPlan = () => {
  const [searchParams] = useSearchParams();
  const leadId = searchParams.get("lead");
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: initialPlanContent },
  ]);
  const [userMessage, setUserMessage] = useState("");
  const [hasReplied, setHasReplied] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const handleSendMessage = () => {
    if (!userMessage.trim() || hasReplied) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", content: userMessage },
      { role: "assistant", content: refinedResponse },
    ]);
    setUserMessage("");
    setHasReplied(true);

    // Scroll to bottom of chat after adding messages
    setTimeout(() => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
    }, 50);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingContact(true);

    try {
      // Step 1: Submit contact
      const { data: submitData, error: submitError } = await supabase.functions.invoke("submit-contact", {
        body: {
          ...formData,
          lead_id: leadId || undefined,
        },
      });

      if (submitError) throw submitError;

      const contactId = submitData?.contact_id;

      // Step 2: Send notification email
      if (contactId) {
        const { data: notifyData, error: notifyError } = await supabase.functions.invoke("notify-contact", {
          body: { contact_id: contactId },
        });

        if (notifyError || !notifyData?.ok) {
          // Contact saved but notification failed
          toast({
            title: "Message saved",
            description: "We couldn't send the notification email. Please try again.",
            variant: "destructive",
          });
          setFormSubmitted(true);
          return;
        }
      }

      // Full success
      setFormSubmitted(true);
    } catch (error) {
      toast({
        title: "Failed to send message",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingContact(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-form-surface overflow-y-auto">
      {/* Section 1: Plan Conversation (70vh) */}
      <section className="h-[70vh] flex flex-col px-4 md:px-8 lg:px-16">
        {/* Header */}
        <div className="pt-6 pb-4">
          <p className="text-primary text-sm font-medium mb-2">FramerLaunch</p>
          <h2 className="text-2xl md:text-3xl font-bold text-form-foreground">
            Your website plan is ready
          </h2>
        </div>

        {/* Chat Area */}
        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto space-y-4 pb-4"
        >
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] md:max-w-[75%] rounded-2xl px-4 py-3 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-white border border-form-border shadow-sm"
                }`}
              >
                <div
                  className={`text-sm md:text-base whitespace-pre-wrap ${
                    message.role === "user" ? "" : "text-form-foreground"
                  }`}
                >
                  {message.content.split("\n").map((line, i) => {
                    if (line.startsWith("**") && line.endsWith("**")) {
                      return (
                        <p key={i} className="font-semibold mt-3 mb-1 first:mt-0">
                          {line.replace(/\*\*/g, "")}
                        </p>
                      );
                    }
                    if (line.startsWith("- ")) {
                      return (
                        <p key={i} className="ml-4 text-form-muted">
                          • {line.substring(2)}
                        </p>
                      );
                    }
                    if (line.match(/^\d+\.\s\*\*/)) {
                      const content = line.replace(/^\d+\.\s\*\*/, "").replace(/\*\*.*/, "");
                      const description = line.match(/\*\* — (.+)/)?.[1] || "";
                      return (
                        <p key={i} className="ml-4">
                          <span className="font-medium">{content}</span>
                          {description && <span className="text-form-muted"> — {description}</span>}
                        </p>
                      );
                    }
                    return line ? <p key={i}>{line}</p> : <br key={i} />;
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Sticky Input */}
        <div className="py-4 border-t border-form-border bg-form-surface">
          <div className="relative">
            <Textarea
              value={userMessage}
              onChange={(e) => setUserMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question or request changes..."
              disabled={hasReplied}
              className={`min-h-[56px] max-h-[120px] pr-12 resize-none bg-white border-form-border text-form-foreground placeholder:text-form-muted ${
                hasReplied ? "opacity-50 cursor-not-allowed" : ""
              }`}
            />
            <Button
              size="icon"
              onClick={handleSendMessage}
              disabled={!userMessage.trim() || hasReplied}
              className="absolute right-2 bottom-2 h-8 w-8 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Section 2: Offers */}
      <section className="min-h-[30vh] px-4 md:px-8 lg:px-16 py-12 bg-form-surface">
        {/* Initially Visible */}
        <div className="max-w-4xl mx-auto">
          <h3 className="text-2xl md:text-3xl font-bold text-form-foreground mb-3">
            How this plan can be implemented
          </h3>
          <p className="text-form-muted text-lg mb-8">
            There are two ways to move forward, depending on your goals, timeline, and budget.
          </p>

          {/* Revealed on Scroll */}
          <h4 className="text-lg font-medium text-form-foreground mb-8">
            Some projects need refinement, others need a fresh start. Both options below follow your plan.
          </h4>

          {/* Offer Cards */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Card 1: Template Customization */}
            <Card className="bg-white border-form-border shadow-md">
              <CardHeader>
                <CardTitle className="text-xl text-form-foreground">
                  Framer Template Customization
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-form-muted text-sm">
                  A fast and efficient way to implement your plan using a Framer template. We customize structure, content, and visuals to align with your goals — with targeted improvements where they matter most.
                </p>
                <ul className="space-y-2">
                  {[
                    "Framer template selection based on your website plan",
                    "Structure and content adaptation",
                    "Visual and layout customization",
                    "One custom section tailored to your goals",
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-form-foreground">
                      <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-lg font-semibold text-form-foreground pt-2">
                  Starting from $299
                </p>
              </CardContent>
            </Card>

            {/* Card 2: Custom Website */}
            <Card className="bg-white border-form-border shadow-md">
              <CardHeader>
                <CardTitle className="text-xl text-form-foreground">
                  Custom Framer Website
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-form-muted text-sm">
                  A fully custom Framer website built from the ground up, based on your plan. Designed for clarity, conversions, and long-term growth — without template constraints.
                </p>
                <ul className="space-y-2">
                  {[
                    "Custom structure defined by your website plan",
                    "UX-focused layout and navigation",
                    "Conversion-oriented page design",
                    "Scalable foundation for future growth",
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-form-foreground">
                      <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-lg font-semibold text-form-foreground pt-2">
                  Starting from $899
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Note */}
          <p className="text-form-muted text-sm mb-12 text-center">
            Paid Framer templates (if required) are not included in the service price and are purchased separately.
          </p>

          {/* Transition Text */}
          <p className="text-form-foreground text-center mb-8">
            Not sure which option is right for you? Get in touch and we'll help you choose the best way to implement your website plan.
          </p>

          {/* Contact Form */}
          <div className="max-w-xl mx-auto mb-12">
            {!formSubmitted ? (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your name"
                  required
                  maxLength={100}
                  disabled={isSubmittingContact}
                  className="bg-white border-form-border text-form-foreground placeholder:text-form-muted"
                />
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="Your email"
                  required
                  maxLength={255}
                  disabled={isSubmittingContact}
                  className="bg-white border-form-border text-form-foreground placeholder:text-form-muted"
                />
                <Textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Your message"
                  required
                  maxLength={5000}
                  disabled={isSubmittingContact}
                  className="min-h-[100px] bg-white border-form-border text-form-foreground placeholder:text-form-muted resize-none"
                />
                <Button
                  type="submit"
                  disabled={isSubmittingContact}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {isSubmittingContact ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send"
                  )}
                </Button>
              </form>
            ) : (
              <div className="text-center py-8 px-4 bg-white rounded-lg border border-form-border">
                <Check className="h-8 w-8 text-primary mx-auto mb-3" />
                <p className="text-form-foreground">
                  Thanks for reaching out. I'll review your website plan and get back to you with a clear proposal and a more precise estimate.
                </p>
              </div>
            )}
          </div>

          {/* Disclaimer */}
          <Separator className="mb-6" />
          <p className="text-form-muted text-xs text-center pb-8">
            FramerLaunch is an independent platform and is not affiliated with, endorsed by, or officially connected to Framer or its partners.
          </p>
        </div>
      </section>
    </div>
  );
};

export default FinalPlan;
