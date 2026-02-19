import HeroBackground from "./HeroBackground";
import MultiStepForm from "./MultiStepForm";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden min-h-[100dvh] bg-background">
      {/* Hero-only background layers (z=0/1 inside HeroBackground) */}
      <div className="absolute inset-0 z-0">
        <HeroBackground />
      </div>

      <div className="relative mx-auto max-w-[1100px] px-4 md:px-6">
        <div className="min-h-[100dvh] pt-24 md:pt-28 pb-4 md:pb-16 flex flex-col">
          {/* Top zone (z=2) */}
          <div className="relative z-[2] text-center flex-shrink-0">
            <h1 className="text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] font-semibold tracking-[-0.02em] text-foreground">
              Generate your AI website plan
            </h1>

            <p className="mt-3 md:mt-4 text-[16px] leading-[26px] md:text-[20px] md:leading-[32px] font-normal text-muted-foreground">
              Answer a few questions. Get a clear plan instantly.
            </p>
          </div>

          {/* Bottom zone (wizard sheet z=3) */}
          <div className="relative z-[3] flex-1 flex items-end justify-center mt-6 md:mt-12 pb-3 md:pb-0">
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
