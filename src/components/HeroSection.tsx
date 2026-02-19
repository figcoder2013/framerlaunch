import MultiStepForm from "./MultiStepForm";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden min-h-[100dvh] bg-background">
      {/* NOTE (LOCKED spec):
          Mesh background is added later (Hero only) after sheet layout is finalized.
          Wizard sheet must remain 100% solid.
      */}

      <div className="relative z-10 mx-auto max-w-[1100px] px-4 md:px-6">
        <div className="min-h-[100dvh] pt-24 md:pt-28 pb-4 md:pb-16 flex flex-col">
          {/* Top zone (always visible) */}
          <div className="text-center flex-shrink-0">
            <h1 className="text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] font-semibold tracking-[-0.02em] text-foreground">
              Generate your AI website plan
            </h1>

            <p className="mt-3 md:mt-4 text-[16px] leading-[26px] md:text-[20px] md:leading-[32px] font-normal text-muted-foreground">
              Answer a few questions. Get a clear plan instantly.
            </p>
          </div>

          {/* Bottom zone (wizard product sheet) */}
          <div className="flex-1 flex items-end justify-center mt-6 md:mt-12 pb-3 md:pb-0">
            <div className="w-full">
              <MultiStepForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
