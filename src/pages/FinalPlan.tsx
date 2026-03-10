import { useEffect, useRef, useState } from "react";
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

const BUILD_TAG = "FIGCODER-FINAL-PLAN-BUILD-2026-03-04-01";

const MIN_TEXT_LEN = 50;

const FinalPlan = () => {
  const [searchParams] = useSearchParams();
  const leadId = searchParams.get("lead");
  const planId = searchParams.get("plan");
  const planToken = searchParams.get("token");
  const { toast } = useToast();

  const [messages, setMessages] = useState<Message[]>([]);
  const [userMessage, setUserMessage] = useState("");
  const [hasReplied, setHasReplied] = useState(false);

  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [builderTools, setBuilderTools] = useState<string[]>([]);
  const BUILDER_OPTIONS = ["Figma", "Framer", "Bolt.new", "Lovable.dev"];
  const toggleBuilder = (b: string) => setBuilderTools(prev => prev.includes(b) ? prev.filter(x => x !== b) : [...prev, b]);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [isSubmittingRefinement, setIsSubmittingRefinement] = useState(false);

  const [planLoading, setPlanLoading] = useState(true);
  const [planError, setPlanError] = useState<string | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);

  const didLoadRef = useRef(false);
  const isInitialRenderScrollRef = useRef(true);
  const shouldAutoScrollToBottomRef = useRef(false);

  const buildGetPlanUrl = (lead: string, token: string, plan?: string | null) => {
    const base = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-plan`;
    const params = new URLSearchParams();
    params.set("lead", lead);
    params.set("token", token);
    if (plan) params.set("plan", plan);
    params.set("_ts", Date.now().toString());
    return `${base}?${params.toString()}`;
  };

  const fetchJson = async (url: string, signal?: AbortSignal) => {
    const res = await fetch(url, {
      method: "GET",
      signal,
      headers: { Accept: "application/json" },
    });
    return res;
  };

  const postJson = async (url: string, body: any, signal?: AbortSignal) => {
    const res = await fetch(url, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
    return res;
  };

  const safeText = (v: unknown): string => (typeof v === "string" ? v : "");

  const hasMeaningfulText = (v: unknown, minLen = MIN_TEXT_LEN) => {
    const s = safeText(v).trim();
    return s.length >= minLen;
  };

  useEffect(() => {
    if (didLoadRef.current) return;
    didLoadRef.current = true;

    const controller = new AbortController();

    const loadPlan = async () => {
      setPlanLoading(true);
      setPlanError(null);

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
        console.log("[FinalPlan] BUILD:", BUILD_TAG);

        const response = await fetchJson(buildGetPlanUrl(leadId, planToken, planId), controller.signal);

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

        const preview0 = safeText(data?.plan?.preview_output);
        const hasPreview0 = hasMeaningfulText(preview0);

        if (!hasPreview0) {
          setGeneratingPlan(true);

          const genRes = await postJson(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-plan`,
            {
              lead_id: leadId,
              token: planToken,
              plan_id: planId || undefined,
            },
            controller.signal,
          );

          if (!genRes.ok) {
            setPlanError("Failed to generate plan. Please try again.");
            setPlanLoading(false);
            setGeneratingPlan(false);
            return;
          }

          const refreshRes = await fetchJson(buildGetPlanUrl(leadId, planToken, planId), controller.signal);
          if (!refreshRes.ok) {
            setPlanError("Failed to load generated plan. Please try again.");
            setPlanLoading(false);
            setGeneratingPlan(false);
            return;
          }

          data = await refreshRes.json();
          setGeneratingPlan(false);
        } else {
          setGeneratingPlan(false);
        }

        const preview = safeText(data?.plan?.preview_output);

        const refinementUser = safeText(data?.refinement?.user_input);
        const refinementAi = safeText(data?.refinement?.ai_output);
        const hasRefinement = hasMeaningfulText(refinementUser, 3) && hasMeaningfulText(refinementAi, 20);

        const initial: Message[] = [];

        if (hasMeaningfulText(preview, 20)) {
          initial.push({ role: "assistant", content: preview });
        } else {
          initial.push({
            role: "assistant",
            content: "Preview content is not available yet. Please refresh the page.",
          });
        }

        if (hasRefinement) {
          initial.push({ role: "user", content: refinementUser }, { role: "assistant", content: refinementAi });
          setHasReplied(true);
        } else {
          setHasReplied(false);
        }

        isInitialRenderScrollRef.current = true;
        shouldAutoScrollToBottomRef.current = false;

        setMessages(initial);
        setPlanLoading(false);
      } catch (error: any) {
        if (error?.name === "AbortError") return;
        console.error("Error loading plan:", error);
        setPlanError("Failed to load plan. Please try again.");
        setPlanLoading(false);
        setGeneratingPlan(false);
      }
    };

    loadPlan();

    return () => controller.abort();
  }, [leadId, planId, planToken]);

  useEffect(() => {
    const el = chatContainerRef.current;
    if (!el) return;

    if (isInitialRenderScrollRef.current) {
      el.scrollTop = 0;
      isInitialRenderScrollRef.current = false;
      return;
    }

    if (shouldAutoScrollToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      shouldAutoScrollToBottomRef.current = false;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!userMessage.trim() || hasReplied || !planToken || !leadId) return;

    setIsSubmittingRefinement(true);

    const trimmedMessage = userMessage.trim();

    shouldAutoScrollToBottomRef.current = true;
    setMessages((prev) => [...prev, { role: "user", content: trimmedMessage }]);
    setUserMessage("");

    try {
      const response = await postJson(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-refinement`, {
        lead_id: leadId,
        token: planToken,
        message: trimmedMessage,
        plan_id: planId || undefined,
      });

      let data: any = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.status === 409) {
        toast({
          title: "Refinement already submitted",
          description: "You can only submit one refinement request.",
          variant: "destructive",
        });
        setHasReplied(true);
        return;
      }

      if (response.status === 403) {
        toast({
          title: "Access denied",
          description: data?.error || "Please use the link from your verification email.",
          variant: "destructive",
        });
        setMessages((prev) => prev.slice(0, -1));
        return;
      }

      if (response.status === 400) {
        toast({
          title: "Unable to process refinement",
          description: data?.error || "Please reload the page and try again.",
          variant: "destructive",
        });
        setMessages((prev) => prev.slice(0, -1));
        return;
      }

      if (!response.ok) {
        throw new Error(data?.error || "Failed to submit refinement");
      }

      shouldAutoScrollToBottomRef.current = true;

      setMessages((prev) => [...prev, { role: "assistant", content: safeText(data?.ai_output) }]);
      setHasReplied(true);
    } catch (error) {
      console.error("Error submitting refinement:", error);
      toast({
        title: "Failed to submit refinement",
        description: "Please try again.",
        variant: "destructive",
      });
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setIsSubmittingRefinement(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingContact(true);

    try {
      const finalMessage = builderTools.length > 0
        ? `[Preferred builder: ${builderTools.join(", ")}]\n\n${formData.message}`
        : formData.message;
      const { data: submitData, error: submitError } = await supabase.functions.invoke("submit-contact", {
        body: {
          ...formData,
          message: finalMessage,
          lead_id: leadId || undefined,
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
          setFormSubmitted(true);
          return;
        }
      }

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

  const renderMessageContent = (content: string) => {
    return content.split("\n").map((line, i) => {
      if (line.startsWith("**") && line.endsWith("**")) {
        return (
          <p key={i} className="font-semibold mt-3 mb-1 first:mt-0">
            {line.replace(/\*\*/g, "")}
          </p>
        );
      }
      if (line.startsWith("## ")) {
        return (
          <h2 key={i} className="font-bold text-lg mt-4 mb-2 first:mt-0">
            {line.substring(3)}
          </h2>
        );
      }
      if (line.startsWith("### ")) {
        return (
          <h3 key={i} className="font-semibold mt-3 mb-1">
            {line.substring(4)}
          </h3>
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
        const title = line.replace(/^\d+\.\s\*\*/, "").replace(/\*\*.*/, "");
        const description = line.match(/\*\* — (.+)/)?.[1] || line.match(/\*\* - (.+)/)?.[1] || "";
        return (
          <p key={i} className="ml-4">
            <span className="font-medium">{title}</span>
            {description && <span className="text-form-muted"> — {description}</span>}
          </p>
        );
      }
      if (line.match(/^\d+\.\s/)) {
        return (
          <p key={i} className="ml-4">
            {line}
          </p>
        );
      }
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

  if (planLoading || generatingPlan) {
    return (
      <div className="min-h-screen bg-form-surface flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-form-foreground">
            {generatingPlan ? "Generating your website plan..." : "Loading your plan..."}
          </p>
          {generatingPlan && <p className="text-form-muted text-sm mt-2">This may take a moment</p>}
        </div>
      </div>
    );
  }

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

          <p className="mt-4 text-[10px] text-form-muted font-mono">{BUILD_TAG}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-form-surface overflow-y-auto">
      <div className="px-4 md:px-8 lg:px-16 pt-3">
        <p className="text-[10px] text-form-muted font-mono">{BUILD_TAG}</p>
      </div>

      <section className="h-[70vh] flex flex-col px-4 md:px-8 lg:px-16">
        <div className="pt-6 pb-4">
          <p className="text-primary text-sm font-medium mb-2">FigCoder</p>
          <h2 className="text-2xl md:text-3xl font-bold text-form-foreground">Your website plan is ready</h2>
        </div>

        <div ref={chatContainerRef} className="flex-1 overflow-y-auto space-y-4 pb-4">
          {messages.map((message, index) => (
            <div key={index} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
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
              {isSubmittingRefinement ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </section>

      <section className="min-h-[30vh] px-4 md:px-8 lg:px-16 py-12 bg-form-surface">
        <div className="max-w-4xl mx-auto">
          <h3 className="text-2xl md:text-3xl font-bold text-form-foreground mb-3">How this plan can be implemented</h3>
          <p className="text-form-muted text-lg mb-8">
            There are two ways to move forward, depending on your goals, timeline, and budget.
          </p>

          <h4 className="text-lg font-medium text-form-foreground mb-8">
            Some projects need refinement, others need a fresh start. Both options below follow your plan.
          </h4>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <Card className="bg-white border-form-border shadow-md">
              <CardHeader>
                <CardTitle className="text-xl text-form-foreground">Framer Template Customization</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-form-muted text-sm">
                  A fast and efficient way to implement your plan using a Framer template. We customize structure,
                  content, and visuals to align with your goals — with targeted improvements where they matter most.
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
                <p className="text-lg font-semibold text-form-foreground pt-2">Starting from $299</p>
              </CardContent>
            </Card>

            <Card className="bg-white border-form-border shadow-md">
              <CardHeader>
                <CardTitle className="text-xl text-form-foreground">Custom Framer Website</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-form-muted text-sm">
                  A fully custom Framer website built from the ground up, based on your plan. Designed for clarity,
                  conversions, and long-term growth — without template constraints.
                </p>
                <ul className="space-y-2">
                  {[
                    "Custom structure defined by your website plan",
                    "UX-focused layout and navigation",
                    "Conversion-oriented page design",
                    "Scalable foundation for future growth",
                  ].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-form-foreground">
                      <Check className="h-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-lg font-semibold text-form-foreground pt-2">Starting from $899</p>
              </CardContent>
            </Card>
          </div>

          <p className="text-form-muted text-sm mb-12 text-center">
            Paid Framer templates (if required) are not included in the service price and are purchased separately.
          </p>

          <p className="text-form-foreground text-center mb-8">
            Not sure which option is right for you? Get in touch and we'll help you choose the best way to implement
            your website plan.
          </p>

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
                <div className="space-y-2">
                  <label className="text-sm text-form-muted">Preferred builder tool (optional)</label>
                  <div className="flex flex-wrap gap-2">
                    {BUILDER_OPTIONS.map((opt) => {
                      const selected = builderTools.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isSubmittingContact}
                          onClick={() => toggleBuilder(opt)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                            selected
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-form-border bg-white text-form-muted hover:border-primary/50"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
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
                  Thanks for reaching out. I'll review your website plan and get back to you with a clear proposal and a
                  more precise estimate.
                </p>
              </div>
            )}
          </div>

          <Separator className="mb-6" />
          <p className="text-form-muted text-xs text-center pb-8">
            FigCoder is an independent platform and is not affiliated with, endorsed by, or officially connected to any
            specific builder, platform, or software partner.
          </p>
        </div>
      </section>
    </div>
  );
};

export default FinalPlan;
