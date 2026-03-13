import ContactSection from "@/components/ContactSection";

const AIToolsContact = () => {
  return (
    <div id="ai-tools-contact">
      {/* Custom header overlay — sits visually above the contact form */}
      <section className="pt-20 md:pt-32 pb-0 bg-[#F6F9FF] dark:bg-[#050117]">
        <div className="container mx-auto px-4 max-w-[1100px]">
          <div className="text-center mb-0">
            <h2 className="fl-section-title text-3xl md:text-4xl font-semibold tracking-[-0.02em]">
              Let's talk about your AI tool idea
            </h2>
            <div aria-hidden="true" className="h-4 md:h-5" />
            <p
              className="text-[16px] md:text-[17px] leading-[28px] max-w-xl mx-auto"
              style={{ color: "var(--wiz-muted)" }}
            >
              Share the problem, process, or product idea you have in mind, and I'll review whether it fits a custom AI
              solution.
            </p>
          </div>
        </div>
      </section>

      {/* Existing contact form — reused as-is, its own header will show below */}
      <ContactSection />
    </div>
  );
};

export default AIToolsContact;
