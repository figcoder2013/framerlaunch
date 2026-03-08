import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const SERVICE_OPTIONS = ["New Website", "UI/UX Design", "Website & Design", "AI Custom Tools"];

const ContactSection = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [services, setServices] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleService = (service: string) => {
    setServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { data: submitData, error: submitError } = await supabase.functions.invoke("submit-contact", {
        body: {
          ...formData,
          message: services.length > 0
            ? `[Interested in: ${services.join(", ")}]\n\n${formData.message}`
            : formData.message,
        },
      });

      if (submitError) throw submitError;

      const contactId = submitData?.contact_id;

      // ✅ Send notification email (same pattern as /plan)
      if (contactId) {
        const { data: notifyData, error: notifyError } = await supabase.functions.invoke("notify-contact", {
          body: { contact_id: contactId },
        });

        if (notifyError || !notifyData?.ok) {
          toast({
            title: "Message saved",
            description: "We couldn't send the notification email. Please try again.",
            variant: "destructive",
          });
          setFormData({ name: "", email: "", message: "" });
          setServices([]);
          return;
        }
      }

      toast({
        title: "Message sent!",
        description: "We'll get back to you as soon as possible.",
      });
      setFormData({ name: "", email: "", message: "" });
      setServices([]);
    } catch (error) {
      toast({
        title: "Failed to send message",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-20 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Get in Touch</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Have questions? We'd love to hear from you.</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-w-xl mx-auto space-y-6 bg-secondary/30 p-8 rounded-2xl border border-border"
        >
          <div className="space-y-2">
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Your name"
              required
              maxLength={100}
              disabled={isSubmitting}
              className="bg-background border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <div className="space-y-2">
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Your email"
              required
              maxLength={255}
              disabled={isSubmitting}
              className="bg-background border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <div className="space-y-2">
            <span className="text-xs text-muted-foreground">Interested in (optional)</span>
            <div className="flex flex-wrap gap-2">
              {SERVICE_OPTIONS.map((service) => {
                const isSelected = services.includes(service);
                return (
                  <button
                    key={service}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => toggleService(service)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-primary text-primary bg-transparent hover:bg-primary/5"
                    } disabled:opacity-50 disabled:pointer-events-none`}
                  >
                    {service}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="space-y-2">
            <Textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Your message"
              required
              maxLength={5000}
              disabled={isSubmitting}
              className="min-h-[120px] bg-background border-border text-foreground placeholder:text-muted-foreground resize-none"
            />
          </div>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isSubmitting ? "Sending..." : "Send message"}
          </Button>
        </form>
      </div>
    </section>
  );
};

export default ContactSection;
