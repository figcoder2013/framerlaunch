import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const SERVICE_OPTIONS = ["AI Micro SaaS", "AI Chatbot", "AI Internal Tools", "AI Lead Generators"];

const focusOutline =
  "outline-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#007AFF] focus-visible:outline-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0";

const inputHairline = "inset 0 0 0 1px var(--wiz-divider)";

const WizInput = (props: React.ComponentProps<typeof Input>) => (
  <Input
    {...props}
    className={[
      "h-[52px] border-0 shadow-none",
      "text-[16px] font-normal",
      "placeholder:opacity-100",
      "ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0",
      focusOutline,
      props.className || "",
    ].join(" ")}
    style={{
      backgroundColor: "var(--wiz-input-bg)",
      color: "var(--wiz-text)",
      boxShadow: inputHairline,
      ...(props.style || {}),
    }}
  />
);

const WizTextarea = (props: React.ComponentProps<typeof Textarea>) => (
  <Textarea
    {...props}
    className={[
      "border-0 shadow-none resize-none",
      "text-[16px] font-normal",
      "placeholder:opacity-100",
      "ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0",
      focusOutline,
      props.className || "",
    ].join(" ")}
    style={{
      backgroundColor: "var(--wiz-input-bg)",
      color: "var(--wiz-text)",
      boxShadow: inputHairline,
      ...(props.style || {}),
    }}
  />
);

const infoPoints = [
  "Typically responds within one business day",
  "No pitch, no pressure — just a clear conversation",
  "Works with clients remotely",
];

const AIToolsContact = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [services, setServices] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleService = (service: string) => {
    setServices((prev) => (prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const { data: submitData, error: submitError } = await supabase.functions.invoke("submit-contact", {
        body: {
          ...formData,
          message:
            services.length > 0 ? `[Interested in: ${services.join(", ")}]\n\n${formData.message}` : formData.message,
        },
      });

      if (submitError) throw submitError;

      const contactId = submitData?.contact_id;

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
    <section id="ai-tools-contact" className="py-20 md:py-32" style={{ background: "var(--wiz-surface)" }}>
      <div className="container mx-auto px-4 max-w-[1100px]">
        {/* Header */}
        <div className="text-center mb-14 md:mb-16">
          <h2 className="fl-section-title pb-1 text-3xl md:text-4xl font-semibold tracking-[-0.02em]">
            Let's talk about your idea
          </h2>
          <div aria-hidden="true" className="h-4 md:h-5" />
          <p
            className="text-[16px] md:text-[17px] leading-[28px] max-w-xl mx-auto"
            style={{ color: "var(--wiz-muted)" }}
          >
            Share the problem, process, or product you have in mind. I'll review whether it fits a custom AI solution.
          </p>
        </div>

        {/* Two column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[30fr_70fr] gap-10 lg:gap-14 items-start">
          {/* Left — info points */}
          <ul className="flex flex-col gap-4 pt-2">
            {infoPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-3">
                <span
                  className="text-[15px] leading-[24px] mt-[1px] flex-shrink-0"
                  style={{ color: "hsl(var(--primary))" }}
                >
                  ✦
                </span>
                <span className="text-[15px] leading-[24px]" style={{ color: "var(--wiz-muted)" }}>
                  {point}
                </span>
              </li>
            ))}
          </ul>

          {/* Right — Form card */}
          <form
            onSubmit={handleSubmit}
            className="rounded-[20px] overflow-hidden"
            style={{
              background: "var(--wiz-surface)",
              border: "1px solid var(--wiz-divider)",
              boxShadow: "var(--wiz-shadow)",
            }}
          >
            <div className="p-6 md:p-8 space-y-5" style={{ background: "var(--wiz-surface-2)" }}>
              {/* Name */}
              <WizInput
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Your name"
                required
                maxLength={100}
                disabled={isSubmitting}
              />

              {/* Email */}
              <WizInput
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Your email"
                required
                maxLength={255}
                disabled={isSubmitting}
              />

              {/* Service pills */}
              <div className="space-y-3">
                <div className="text-[14px] leading-[20px] font-medium" style={{ color: "var(--wiz-muted)" }}>
                  What are you interested in?
                </div>

                {/* Desktop: single row */}
                <div className="hidden lg:flex flex-row gap-2">
                  {SERVICE_OPTIONS.map((service) => {
                    const isSelected = services.includes(service);
                    return (
                      <button
                        key={service}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => toggleService(service)}
                        className="flex-1 h-9 rounded-full text-[13px] font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none"
                        style={{
                          background: isSelected ? "var(--wiz-selected-tint)" : "var(--wiz-surface)",
                          border: isSelected ? "1px solid #007AFF" : "1px solid var(--wiz-divider)",
                          color: "var(--wiz-text)",
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) e.currentTarget.style.background = "var(--wiz-hover)";
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) e.currentTarget.style.background = "var(--wiz-surface)";
                        }}
                      >
                        {service}
                      </button>
                    );
                  })}
                </div>

                {/* Tablet + Mobile: 2x2 grid */}
                <div className="grid grid-cols-2 gap-2 lg:hidden">
                  {SERVICE_OPTIONS.map((service) => {
                    const isSelected = services.includes(service);
                    return (
                      <button
                        key={service}
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => toggleService(service)}
                        className="w-full h-9 rounded-full text-[13px] font-medium text-center transition-colors disabled:opacity-50 disabled:pointer-events-none"
                        style={{
                          background: isSelected ? "var(--wiz-selected-tint)" : "var(--wiz-surface)",
                          border: isSelected ? "1px solid #007AFF" : "1px solid var(--wiz-divider)",
                          color: "var(--wiz-text)",
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) e.currentTarget.style.background = "var(--wiz-hover)";
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) e.currentTarget.style.background = "var(--wiz-surface)";
                        }}
                      >
                        {service}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message */}
              <WizTextarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Tell us about your project"
                required
                maxLength={5000}
                disabled={isSubmitting}
                className="min-h-[120px]"
              />
            </div>

            {/* Footer / Submit */}
            <div
              className="px-6 md:px-8 py-4"
              style={{
                background: "var(--wiz-surface)",
                borderTop: "1px solid var(--wiz-divider)",
              }}
            >
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[52px] rounded-full text-[16px] font-medium text-white inline-flex items-center justify-center gap-2 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed hover:opacity-90 active:opacity-80"
                style={{ background: "hsl(var(--primary))" }}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending…
                  </>
                ) : (
                  "Send message"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default AIToolsContact;
