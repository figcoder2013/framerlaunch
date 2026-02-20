import HeroBackground from "./HeroBackground";
import MultiStepForm from "./MultiStepForm";

const HeroSection = () => {
  return (
    <section
      className="
        relative overflow-hidden
        min-h-[100dvh]
        pt-20 md:pt-24
        pb-10
      "
    >
      {/* Hero background (mesh + overlay) */}
      <div className="absolute inset-0 z-0">
        <HeroBackground />
      </div>

      {/* Content */}
      <div className="relative z-10">
        <div className="container mx-auto max-w-[1100px] px-4">
          {/* Top zone: Navbar already fixed; this is the hero header */}
          <div className="text-center pt-6 md:pt-10">
            <h1 className="text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] font-semibold tracking-[-0.02em] text-foreground">
              Generate your AI website plan
            </h1>
            <p className="mt-4 text-[20px] leading-[32px] font-normal text-muted-foreground">
              Answer a few questions. Get a clear plan instantly.
            </p>
          </div>

          {/* Wizard sheet */}
          <div className="mt-10 md:mt-12 flex justify-center">
            <div className="w-full max-w-[760px]">
              <MultiStepForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
