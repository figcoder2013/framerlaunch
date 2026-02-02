import { useState, useRef, useEffect } from "react";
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

const FinalPlan = () => {
  const [searchParams] = useSearchParams();
  const leadId = searchParams.get("lead");
  const planToken = searchParams.get("token");
  const { toast } = useToast();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [userMessage, setUserMessage] = useState("");
  const [hasReplied, setHasReplied] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [isSubmittingRefinement, setIsSubmittingRefinement] = useState(false);
  const [planLoading, setPlanLoading] = useState(true);
  const [planError, setPlanError] = useState<string | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Load plan on mount
  useEffect(() => {
    const loadPlan = async () => {
      if (!leadId) {
        setPlanError("No lead ID provided");
        setPlanLoading(false);
        return;
      }

      if (!planToken) {
        setPlanError("Access denied. Please use the link from your verification email.");
        setPlanLoading(false);
        return;
      }

      try {
        // 1. Fetch existing plan
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-plan?lead=${leadId}&token=${planToken}`
        );

        if (response.status === 403) {
          setPlanError("Access denied. Please use the link from your verification email.");
          setPlanLoading(false);
          return;
        }

        if (response.status === 404) {
          setPlanError("Plan not found");
          setPlanLoading(false);
          return;
        }

        if (!response.ok) {
          setPlanError("Failed to load plan. Please try again.");
          setPlanLoading(false);
          return;
        }

        let data = await response.json();

        // 2. Check if plan needs generation
        if (!data.plan.is_generated) {
          setGeneratingPlan(true);
          
          const genResponse = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-plan`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ lead_id: leadId, token: planToken }),
            }
          );

          if (!genResponse.ok) {
            setPlanError("Failed to generate plan. Please try again.");
            setPlanLoading(false);
            setGeneratingPlan(false);
            return;
          }

          // Re-fetch with generated content
          const refreshResponse = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-plan?lead=${leadId}&token=${planToken}`
          );
          
          if (!refreshResponse.ok) {
            setPlanError("Failed to load generated plan. Please try again.");
            setPlanLoading(false);
            setGeneratingPlan(false);
            return;
          }
          
          data = await refreshResponse.json();
          setGeneratingPlan(false);
        }

        // 3. Build message history from stored data
        const initialMessages: Message[] = [];
        
        if (data.plan.full_output) {
          initialMessages.push({ role: "assistant", content: data.plan.full_output });
        }

        // 4. If refinement exists, add to history
        if (data.refinement) {
          initialMessages.push(
            { role: "user", content: data.refinement.user_input },
            { role: "assistant", content: data.refinement.ai_output }
          );
          setHasReplied(true);
        }

        setMessages(initialMessages);
        setPlanLoading(false);
      } catch (error) {
        console.error("Error loading plan:", error);
        setPlanError("Failed to load plan. Please try again.");
        setPlanLoading(false);
      }
    };

    loadPlan();
  }, [leadId, planToken]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!userMessage.trim() || hasReplied || !planToken) return;

    setIsSubmittingRefinement(true);

    // Add user message optimistically
    const trimmedMessage = userMessage.trim();
    setMessages((prev) => [
      ...prev,
      { role: "user", content: trimmedMessage },
    ]);
    setUserMessage("");

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-refinement`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lead_id: leadId,
            token: planToken,
            message: trimmedMessage,
          }),
        }
      );

      if (response.status === 409) {
        toast({
          title: "Refinement already submitted",
          description: "You can only submit one refinement request.",
          variant: "destructive",
        });
        setHasReplied(true);
        setIsSubmittingRefinement(false);
        return;
      }

      if (response.status === 403) {
        toast({
          title: "Access denied",
          description: "Please use the link from your verification email.",
          variant: "destructive",
        });
        // Remove optimistically added message
        setMessages((prev) => prev.slice(0, -1));
        setIsSubmittingRefinement(false);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to submit refinement");
      }

      const data = await response.json();

      // Add AI response
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.ai_output },
      ]);

      setHasReplied(true);

    } catch (error) {
      console.error("Error submitting refinement:", error);
      toast({
        title: "Failed to submit refinement",
        description: "Please try again.",
        variant: "destructive",
      });
      // Remove optimistically added user message
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsSubmittingRefinement(false);
    }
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

  // Render markdown-style content
  const renderMessageContent = (content: string) => {
    return content.split("\n").map((line, i) => {
      // Bold headers like **Title**
      if (line.startsWith("**") && line.endsWith("**")) {
        return (
          <p key={i} className="font-semibold mt-3 mb-1 first:mt-0">
            {line.replace(/\*\*/g, "")}
          </p>
        );
      }
      // H2 headers like ## Title
      if (line.startsWith("## ")) {
        return (
          <h2 key={i} className="font-bold text-lg mt-4 mb-2 first:mt-0">
            {line.substring(3)}
          </h2>
        );
      }
      // H3 headers like ### Title
      if (line.startsWith("### ")) {
        return (
          <h3 key={i} className="font-semibold mt-3 mb-1">
            {line.substring(4)}
          </h3>
        );
      }
      // Bullet points
      if (line.startsWith("- ")) {
        return (
          <p key={i} className="ml-4 text-form-muted">
            • {line.substring(2)}
          </p>
        );
      }
      // Numbered lists with bold titles
      if (line.match(/^\d+\.\s\*\*/)) {
        const content = line.replace(/^\d+\.\s\*\*/, "").replace(/\*\*.*/, "");
        const description = line.match(/\*\* — (.+)/)?.[1] || line.match(/\*\* - (.+)/)?.[1] || "";
        return (
          <p key={i} className="ml-4">
            <span className="font-medium">{content}</span>
            {description && <span className="text-form-muted"> — {description}</span>}
          </p>
        );
      }
      // Regular numbered lists
      if (line.match(/^\d+\.\s/)) {
        return (
          <p key={i} className="ml-4">
            {line}
          </p>
        );
      }
      // Inline bold text
      if (line.includes("**")) {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i}>
            {parts.map((part, j) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return <strong key={j}>{part.slice(2, -2)}</strong>;
              }
              return part;
            })}
          </p>
        );
      }
      return line ? <p key={i}>{line}</p> : <br key={i} />;
    });
  };

  // Loading state
  if (planLoading || generatingPlan) {
    return (
      <div className="min-h-screen bg-form-surface flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-form-foreground">
            {generatingPlan ? "Generating your website plan..." : "Loading your plan..."}
          </p>
          {generatingPlan && (
            <p className="text-form-muted text-sm mt-2">This may take a moment</p>
          )}
        </div>
      </div>
    );
  }

  // Error state
  if (planError) {
    return (
      <div className="min-h-screen bg-form-surface flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <p className="text-form-foreground mb-4">{planError}</p>
          <Button
            onClick={() => window.location.reload()}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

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
                  {renderMessageContent(message.content)}
                </div>
              </div>
            </div>
          ))}
          {isSubmittingRefinement && (
            <div className="flex justify-start">
              <div className="bg-white border border-form-border shadow-sm rounded-2xl px-4 py-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            </div>
          )}
        </div>

        {/* Sticky Input */}
        <div className="py-4 border-t border-form-border bg-form-surface">
          <div className="relative">
            <Textarea
              value={userMessage}
              onChange={(e) => setUserMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question or request changes..."
              disabled={hasReplied || isSubmittingRefinement}
              className={`min-h-[56px] max-h-[120px] pr-12 resize-none bg-white border-form-border text-form-foreground placeholder:text-form-muted ${
                hasReplied ? "opacity-50 cursor-not-allowed" : ""
              }`}
            />
            <Button
              size="icon"
              onClick={handleSendMessage}
              disabled={!userMessage.trim() || hasReplied || isSubmittingRefinement}
              className="absolute right-2 bottom-2 h-8 w-8 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmittingRefinement ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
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
