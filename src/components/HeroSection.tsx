import HeroBackground from "./HeroBackground";
import MultiStepForm from "./MultiStepForm";

const HeroSection = () => {
  return (
    <section className="relative overflow-hidden pt-14 md:pt-20">
      {/* Hero background */}
      <div className="absolute inset-0 z-0">
        <HeroBackground />
      </div>

      {/* Content */}
      <div className="relative z-10">
        <div className="container mx-auto max-w-[1100px] px-4">
          {/* Hero body height = 100svh - navbar (56px mobile / 80px md) */}
          <div className="h-[calc(100svh-3.5rem)] md:h-[calc(100svh-5rem)] flex flex-col pb-4 md:pb-6">
            {/* Hero header */}
            <div className="text-center pt-4 md:pt-6">
              <h1
                className="
                  font-semibold tracking-[-0.02em] text-foreground
                  text-[26px] leading-[32px]
                  sm:text-[28px] sm:leading-[34px]
                  md:text-[44px] md:leading-[50px]
                "
              >
                Generate your AI website plan
              </h1>

              <p
                className="
                  mt-2
                  text-[15px] leading-[24px]
                  sm:text-[16px] sm:leading-[26px]
                  md:text-[17px] md:leading-[26px]
                  font-normal text-muted-foreground
                "
              >
                Answer a few questions. Get a clear plan instantly.
              </p>
            </div>

            {/* Wizard sheet pinned low, with small controlled gap */}
            <div className="mt-auto pt-3 md:pt-5 flex justify-center">
              <div className="w-full max-w-[760px]">
                <MultiStepForm />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
