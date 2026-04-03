const AIToolsHero = () => {
  const scrollToContact = () => {
    const el = document.getElementById("ai-tools-contact");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="flex-1 flex items-center">
      <div className="container mx-auto max-w-[1100px] px-4 py-12 md:py-0">
        <div className="mx-auto max-w-[720px] text-center">
          {/* Kicker */}
          <div className="fl-wiz-kicker text-[14px] leading-[20px] font-medium mb-4">AI Custom Tools</div>

          {/* H1 */}
          <h1
            className="
              fl-hero-title pb-2
              font-semibold tracking-[-0.03em]
              text-[30px] leading-[38px]
              sm:text-[38px] sm:leading-[46px]
              md:text-[48px] md:leading-[58px]
            "
          >
            Your idea, built into a working AI product
          </h1>

          {/* Subtext */}
          <p
            className="
              fl-hero-subtext
              mx-auto mt-5
              max-w-[560px]
              text-[15px] leading-[26px]
              text-left md:text-center
              sm:text-[16px]
              md:text-[17px] md:leading-[28px]
              font-normal
            "
          >
            From internal tools to micro SaaS products, I help you shape a specific idea into something focused,
            practical, and ready to use.
          </p>

          {/* CTA */}
        </div>
      </div>
    </section>
  );
};

export default AIToolsHero;
