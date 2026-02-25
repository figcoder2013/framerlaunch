import HeroBackground from "./HeroBackground";
import MultiStepForm from "./MultiStepForm";

const HeroSection = () => {
  return (
    <section
      className="
        relative overflow-hidden
        min-h-[100dvh]
        pt-16 md:pt-20
        pb-6
      "
    >
      {/* Hero background (mesh + overlay) */}
      <div className="absolute inset-0 z-0">
        <HeroBackground />
      </div>

      {/* Content */}
      <div className="relative z-10">
        <div className="container mx-auto max-w-[1100px] px-4">
          {/* Hero header */}
          <div className="text-center pt-5 md:pt-6">
            <h1
              className="
                font-semibold tracking-[-0.02em] text-foreground
                text-[32px] leading-[38px]
                md:text-[48px] md:leading-[54px]
              "
            >
              Generate your AI website plan
            </h1>

            <p
              className="
                mt-3
                text-[16px] leading-[26px]
                md:text-[18px] md:leading-[28px]
                font-normal text-muted-foreground
              "
            >
              Answer a few questions. Get a clear plan instantly.
            </p>
          </div>

          {/* Wizard sheet */}
          <div className="mt-6 md:mt-7 flex justify-center">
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
