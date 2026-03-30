import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowUp, Check, ChevronDown, Loader2 } from "lucide-react";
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

  // ─── 1. Theme init ────────────────────────────────────────────────────────
  useEffect(() => {
    const stored = localStorage.getItem("fl_theme");
    if (stored === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      document.documentElement.classList.add("dark");
    }
  }, []);
  // ─────────────────────────────────────────────────────────────────────────

  // ─── 2. MutationObserver ──────────────────────────────────────────────────
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setIsDark(root.getAttribute("data-theme") === "dark");
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);
  // ─────────────────────────────────────────────────────────────────────────

  const [messages, setMessages] = useState<Message[]>([]);
  const [userMessage, setUserMessage] = useState("");
  const [hasReplied, setHasReplied] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [isContactCollapsed, setIsContactCollapsed] = useState(false);

  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [builderTools, setBuilderTools] = useState<string[]>([]);
  const BUILDER_OPTIONS = ["Figma", "Framer", "Bolt.new", "Lovable"];
  const toggleBuilder = (b: string) =>
    setBuilderTools((prev) => (prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]));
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
  // ─── Scroll fix: snima scrollHeight prije nego AI Output 2 uđe u DOM ─────
  const preAiScrollHeightRef = useRef<number | null>(null);
  // ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (hasReplied) {
      setShowContactForm(true);
      setIsContactCollapsed(true);
    }
  }, [hasReplied]);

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

    // ─── Scroll fix: AI Output 2 počinje na vrhu viewporta ───────────────
    if (preAiScrollHeightRef.current !== null) {
      el.scrollTop = preAiScrollHeightRef.current;
      preAiScrollHeightRef.current = null;
      shouldAutoScrollToBottomRef.current = false;
      return;
    }
    // ─────────────────────────────────────────────────────────────────────

    if (shouldAutoScrollToBottomRef.current) {
      el.scrollTop = el.scrollHeight;
      shouldAutoScrollToBottomRef.current = false;
    }
  }, [messages]);

  const handleSendMessage = async () => {
    if (!userMessage.trim() || hasReplied || !planToken || !leadId) return;

    setIsSubmittingRefinement(true);

    const trimmedMessage = userMessage.trim();

    // Scroll na dno da se pokaže user bubble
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

      // ─── Scroll fix: snimi scrollHeight prije AI Output 2 ───────────────
      // useEffect će koristiti ovu vrijednost umjesto scrollHeight nakon rendera
      if (chatContainerRef.current) {
        preAiScrollHeightRef.current = chatContainerRef.current.scrollHeight;
      }
      // ────────────────────────────────────────────────────────────────────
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

  const handleFormSubmit = async () => {
    setIsSubmittingContact(true);

    try {
      const finalMessage =
        builderTools.length > 0
          ? `[Preferred builder: ${builderTools.join(", ")}]\n\n${formData.message}`
          : formData.message;

      const { data: submitData, error: submitError } = await supabase.functions.invoke("submit-contact", {
        body: {
          ...formData,
          message: finalMessage,
          lead_id: leadId || undefined,
          source: "final-plan",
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
          <p key={i} className="ml-4" style={{ color: "var(--wiz-muted)" }}>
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
            {description && <span style={{ color: "var(--wiz-muted)" }}> — {description}</span>}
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

  const logoFilter = isDark ? "brightness(0) invert(1)" : "brightness(0) opacity(0.82)";

  const canGoBack = showContactForm && !hasReplied;

  const isSendDisabled =
    isSubmittingContact || !formData.name.trim() || !formData.email.trim() || !formData.message.trim();

  const onFocusInset = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.boxShadow = "inset 0 0 0 1.5px rgba(0,122,255,0.42)";
  };
  const onBlurInset = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.boxShadow = "inset 0 0 0 1px var(--wiz-divider)";
  };

  if (planLoading || generatingPlan) {
    return (
      <div className="flex flex-col overflow-hidden" style={{ height: "100dvh", background: "var(--wiz-surface)" }}>
        <nav
          className="flex-shrink-0 flex items-center justify-center h-16"
          style={{ background: "var(--wiz-surface)", borderBottom: "1px solid var(--wiz-divider)" }}
        >
          <img
            src="/logo.svg"
            alt="FigCoder"
            className="h-7 w-auto"
            style={{ filter: logoFilter, transition: "filter 200ms ease" }}
          />
        </nav>
        <div className="flex-1 flex items-center justify-center" style={{ background: "var(--wiz-surface-2)" }}>
          <div className="text-center px-6">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" style={{ color: "hsl(var(--primary))" }} />
            <p style={{ color: "var(--wiz-text)", fontSize: "15px" }}>
              {generatingPlan ? "Generating your website plan…" : "Loading your plan…"}
            </p>
            {generatingPlan && (
              <p className="mt-2" style={{ color: "var(--wiz-muted)", fontSize: "13px" }}>
                This may take a moment
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (planError) {
    return (
      <div className="flex flex-col overflow-hidden" style={{ height: "100dvh", background: "var(--wiz-surface)" }}>
        <nav
          className="flex-shrink-0 flex items-center justify-center h-16"
          style={{ background: "var(--wiz-surface)", borderBottom: "1px solid var(--wiz-divider)" }}
        >
          <img
            src="/logo.svg"
            alt="FigCoder"
            className="h-7 w-auto"
            style={{ filter: logoFilter, transition: "filter 200ms ease" }}
          />
        </nav>
        <div className="flex-1 flex items-center justify-center" style={{ background: "var(--wiz-surface-2)" }}>
          <div className="text-center max-w-md px-6">
            <p className="mb-4" style={{ color: "var(--wiz-text)", fontSize: "15px" }}>
              {planError}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center h-10 px-6 rounded-full text-[15px] font-medium text-white transition-opacity hover:opacity-90"
              style={{ background: "hsl(var(--primary))" }}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderInputBar = () => {
    if (formSubmitted) {
      return (
        <div
          className="rounded-[18px] px-4 py-4 flex items-center gap-3"
          style={{ background: "rgba(0,122,255,0.06)", boxShadow: "inset 0 0 0 1px rgba(0,122,255,0.18)" }}
        >
          <Check className="w-4 h-4 flex-shrink-0" style={{ color: "hsl(var(--primary))" }} />
          <span className="text-[14px]" style={{ color: "var(--wiz-text)" }}>
            Message sent ✓ — We'll be in touch soon.
          </span>
        </div>
      );
    }

    if (isSubmittingRefinement) {
      return (
        <div
          className="flex items-center gap-[10px] rounded-[18px] px-4 py-[14px]"
          style={{ background: "var(--wiz-input-bg)", boxShadow: "inset 0 0 0 1px var(--wiz-divider)" }}
        >
          <Loader2 className="w-[18px] h-[18px] animate-spin flex-shrink-0" style={{ color: "hsl(var(--primary))" }} />
          <span className="text-[14px]" style={{ color: "var(--wiz-muted)" }}>
            Generating your refined plan…
          </span>
        </div>
      );
    }

    if (showContactForm) {
      if (isContactCollapsed) {
        return (
          <div
            className="rounded-[18px] overflow-hidden"
            style={{
              background: "var(--wiz-input-bg)",
              boxShadow: "inset 0 0 0 1px var(--wiz-divider)",
              cursor: "pointer",
            }}
            onClick={() => setIsContactCollapsed(false)}
          >
            <div className="flex items-center justify-between" style={{ padding: "14px 12px 14px 18px", gap: "12px" }}>
              <span
                className="text-[15px] flex-1"
                style={{ color: "var(--wiz-muted)", lineHeight: "1.5", userSelect: "none" }}
              >
                Your plan is ready — let's bring it to life.
              </span>
              <div
                className="flex-shrink-0 flex items-center justify-center rounded-full"
                style={{ width: "34px", height: "34px", background: "hsl(var(--primary))" }}
              >
                <ChevronDown className="w-4 h-4" style={{ color: "#fff", transform: "rotate(180deg)" }} />
              </div>
            </div>
          </div>
        );
      }

      return (
        <div
          className="rounded-[18px] overflow-hidden"
          style={{ background: "var(--wiz-input-bg)", boxShadow: "inset 0 0 0 1px var(--wiz-divider)" }}
        >
          <div
            className="flex items-center justify-between"
            style={{ padding: "13px 14px 13px 16px", cursor: "pointer", userSelect: "none" }}
            onClick={() => setIsContactCollapsed(true)}
          >
            <div className="flex-1 min-w-0">
              <span className="fl-wiz-kicker text-[12px] font-medium leading-[1.5]">
                ✦ You've used your one refinement — get in touch to continue.
              </span>
            </div>
            <div className="flex items-center flex-shrink-0 ml-3" style={{ gap: "8px" }}>
              <div
                className="flex items-center justify-center rounded-full flex-shrink-0"
                style={{
                  width: "26px",
                  height: "26px",
                  background: "var(--wiz-surface)",
                  boxShadow: "inset 0 0 0 1px var(--wiz-divider)",
                }}
              >
                <ChevronDown className="w-[14px] h-[14px]" style={{ color: "var(--wiz-muted)" }} />
              </div>
            </div>
          </div>

          <div style={{ height: "1px", background: "var(--wiz-divider)", margin: "0 14px" }} />

          <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "12px 14px" }}>
            <input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Your name"
              maxLength={100}
              disabled={isSubmittingContact}
              className="w-full text-[15px] rounded-[10px]"
              style={{
                height: "52px",
                padding: "0 14px",
                background: "var(--wiz-surface)",
                boxShadow: "inset 0 0 0 1px var(--wiz-divider)",
                border: "none",
                outline: "none",
                color: "var(--wiz-text)",
                fontFamily: "inherit",
                caretColor: "hsl(var(--primary))",
              }}
              onFocus={onFocusInset}
              onBlur={onBlurInset}
            />
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Your email"
              maxLength={255}
              disabled={isSubmittingContact}
              className="w-full text-[15px] rounded-[10px]"
              style={{
                height: "52px",
                padding: "0 14px",
                background: "var(--wiz-surface)",
                boxShadow: "inset 0 0 0 1px var(--wiz-divider)",
                border: "none",
                outline: "none",
                color: "var(--wiz-text)",
                fontFamily: "inherit",
                caretColor: "hsl(var(--primary))",
              }}
              onFocus={onFocusInset}
              onBlur={onBlurInset}
            />
            <div
              className="rounded-[10px]"
              style={{
                padding: "10px 12px",
                background: "var(--wiz-surface)",
                boxShadow: "inset 0 0 0 1px var(--wiz-divider)",
              }}
            >
              <p className="text-[12px] font-medium mb-2" style={{ color: "var(--wiz-muted)" }}>
                Preferred tool (optional)
              </p>
              <div style={{ display: "flex", gap: "6px", justifyContent: "space-between" }}>
                {BUILDER_OPTIONS.map((opt) => {
                  const selected = builderTools.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isSubmittingContact}
                      onClick={() => toggleBuilder(opt)}
                      className="rounded-full text-[13px] font-medium transition-colors"
                      style={{
                        flex: "1",
                        height: "30px",
                        padding: "0",
                        textAlign: "center",
                        border: selected ? "1px solid #007AFF" : "1px solid var(--wiz-divider)",
                        background: selected ? "var(--wiz-selected-tint)" : "transparent",
                        color: selected ? "hsl(var(--primary))" : "var(--wiz-text)",
                        cursor: "pointer",
                      }}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Your message"
              maxLength={5000}
              disabled={isSubmittingContact}
              rows={3}
              className="w-full text-[15px] rounded-[10px] resize-none"
              style={{
                padding: "14px",
                background: "var(--wiz-surface)",
                boxShadow: "inset 0 0 0 1px var(--wiz-divider)",
                border: "none",
                outline: "none",
                color: "var(--wiz-text)",
                fontFamily: "inherit",
                caretColor: "hsl(var(--primary))",
              }}
              onFocus={onFocusInset}
              onBlur={onBlurInset}
            />
          </div>

          <div className="flex items-center justify-between" style={{ padding: "8px 12px 10px 14px" }}>
            {canGoBack ? (
              <button
                type="button"
                onClick={() => setShowContactForm(false)}
                className="inline-flex items-center gap-[6px] text-[13px] font-medium rounded-full transition-colors"
                style={{
                  height: "30px",
                  padding: "0 12px",
                  border: "1px solid var(--wiz-divider)",
                  background: "transparent",
                  color: "var(--wiz-muted)",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "rgba(0,122,255,0.35)";
                  e.currentTarget.style.color = "hsl(var(--primary))";
                  e.currentTarget.style.background = "rgba(0,122,255,0.05)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--wiz-divider)";
                  e.currentTarget.style.color = "var(--wiz-muted)";
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                Add a comment
              </button>
            ) : (
              <div />
            )}
            <button
              type="button"
              onClick={handleFormSubmit}
              disabled={isSendDisabled}
              className="flex-shrink-0 flex items-center justify-center rounded-full"
              style={{
                width: "34px",
                height: "34px",
                background: "hsl(var(--primary))",
                color: "#fff",
                border: "none",
                opacity: isSendDisabled ? 0.28 : 1,
                cursor: isSendDisabled ? "not-allowed" : "pointer",
                transition: "opacity 200ms ease, transform 120ms ease",
              }}
              onMouseEnter={(e) => {
                if (!isSendDisabled) e.currentTarget.style.opacity = "0.88";
              }}
              onMouseLeave={(e) => {
                if (!isSendDisabled) e.currentTarget.style.opacity = "1";
              }}
              onMouseDown={(e) => {
                if (!isSendDisabled) e.currentTarget.style.transform = "scale(0.95)";
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.transform = "scale(1)";
              }}
            >
              {isSubmittingContact ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowUp className="w-4 h-4" />}
            </button>
          </div>
        </div>
      );
    }

    const isMessageActive = userMessage.trim().length > 0;

    return (
      <div
        className="rounded-[18px] overflow-hidden"
        style={{ background: "var(--wiz-input-bg)", boxShadow: "inset 0 0 0 1px var(--wiz-divider)" }}
      >
        <textarea
          value={userMessage}
          onChange={(e) => setUserMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a comment or request changes…"
          disabled={hasReplied || isSubmittingRefinement}
          rows={2}
          className="w-full resize-none bg-transparent border-none outline-none text-[15px]"
          style={{
            padding: "14px 16px 8px",
            color: "var(--wiz-text)",
            fontFamily: "inherit",
            caretColor: "hsl(var(--primary))",
          }}
        />
        <div className="flex items-center justify-between" style={{ padding: "0 10px 10px" }}>
          <button
            type="button"
            onClick={() => {
              setShowContactForm(true);
              setIsContactCollapsed(false);
            }}
            className="inline-flex items-center gap-[6px] text-[13px] font-medium rounded-full transition-colors"
            style={{
              height: "30px",
              padding: "0 12px",
              border: "1px solid var(--wiz-divider)",
              background: "transparent",
              color: "var(--wiz-muted)",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "rgba(0,122,255,0.35)";
              e.currentTarget.style.color = "hsl(var(--primary))";
              e.currentTarget.style.background = "rgba(0,122,255,0.05)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--wiz-divider)";
              e.currentTarget.style.color = "var(--wiz-muted)";
              e.currentTarget.style.background = "transparent";
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            Contact Us
          </button>
          <button
            type="button"
            onClick={handleSendMessage}
            disabled={!isMessageActive}
            className="flex-shrink-0 flex items-center justify-center rounded-full"
            style={{
              width: "34px",
              height: "34px",
              background: "hsl(var(--primary))",
              color: "#fff",
              border: "none",
              opacity: isMessageActive ? 1 : 0.28,
              cursor: isMessageActive ? "pointer" : "not-allowed",
              transition: "opacity 200ms ease, transform 120ms ease",
            }}
            onMouseEnter={(e) => {
              if (isMessageActive) e.currentTarget.style.opacity = "0.88";
            }}
            onMouseLeave={(e) => {
              if (isMessageActive) e.currentTarget.style.opacity = "1";
            }}
            onMouseDown={(e) => {
              if (isMessageActive) e.currentTarget.style.transform = "scale(0.95)";
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: "100dvh", background: "var(--wiz-surface)" }}>
      <nav
        className="flex-shrink-0 flex items-center justify-center h-16"
        style={{ background: "var(--wiz-surface)", borderBottom: "1px solid var(--wiz-divider)" }}
      >
        <img
          src="/logo.svg"
          alt="FigCoder"
          className="h-7 w-auto"
          style={{ filter: logoFilter, transition: "filter 200ms ease" }}
        />
      </nav>

      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto wiz-scroll"
        style={{ background: "var(--wiz-surface-2)" }}
      >
        <div className="max-w-[760px] mx-auto" style={{ padding: "36px 24px 28px" }}>
          {messages.map((message, index) => (
            <div key={index} className={`flex mb-4 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
              {message.role === "user" ? (
                <div
                  className="max-w-[85%] rounded-[18px] px-4 py-3 text-[15px] leading-[26px]"
                  style={{ background: "hsl(var(--primary))", color: "#fff" }}
                >
                  {renderMessageContent(message.content)}
                </div>
              ) : (
                <div className="w-full text-[15px] leading-[26px]" style={{ color: "var(--wiz-text)" }}>
                  {renderMessageContent(message.content)}
                </div>
              )}
            </div>
          ))}
          {isSubmittingRefinement && (
            <div className="flex justify-start mb-4">
              <div className="flex items-center gap-1 px-1 py-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full"
                    style={{
                      background: "var(--wiz-muted)",
                      animation: `fp-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
        <style>{`
          @keyframes fp-bounce {
            0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
            30% { transform: translateY(-6px); opacity: 1; }
          }
        `}</style>
      </div>

      <div
        className="flex-shrink-0"
        style={{
          background: "var(--wiz-surface)",
          borderTop: "1px solid var(--wiz-divider)",
          padding: "14px 24px 18px",
        }}
      >
        <div className="max-w-[760px] mx-auto">
          {renderInputBar()}
          <p className="text-center text-[11px] mt-3" style={{ color: "var(--wiz-muted)", opacity: 0.65 }}>
            FigCoder — AI-generated plan
          </p>
        </div>
      </div>
    </div>
  );
};

export default FinalPlan;
