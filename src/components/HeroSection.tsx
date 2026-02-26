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
              {/* Wrapper MUST be relative so the glow plate can track the form responsively */}
              <div className="relative w-full max-w-[760px]">
                {/* Glow plate (responsive "kocka" behind the form) */}
                <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
                  {/* Plate is slightly smaller than the form wrapper, so the light spills OUTSIDE */}
                  <div
                    className="
                      absolute
                      inset-[10px] sm:inset-[12px] md:inset-[14px]
                      rounded-[18px]
                      opacity-100
                      blur-[22px]
                      dark:blur-[26px]
                    "
                    style={{
                      background:
                        "radial-gradient(120% 120% at 50% 35%, rgba(0,122,255,0.22) 0%, rgba(0,122,255,0.10) 38%, rgba(0,122,255,0.00) 72%)",
                    }}
                  />

                  {/* Extra soft rim lift (subtle separation around edges) */}
                  <div
                    className="
                      absolute
                      inset-[12px] sm:inset-[14px] md:inset-[16px]
                      rounded-[20px]
                      opacity-60
                      blur-[34px]
                      dark:opacity-75
                      dark:blur-[44px]
                    "
                    style={{
                      background:
                        "radial-gradient(120% 120% at 50% 55%, rgba(0,122,255,0.14) 0%, rgba(0,122,255,0.06) 48%, rgba(0,122,255,0.00) 78%)",
                    }}
                  />

                  {/* Very subtle dark-only base lift to ensure separation at low brightness */}
                  <div
                    className="
                      hidden dark:block
                      absolute
                      inset-[8px]
                      rounded-[20px]
                      opacity-100
                      blur-[10px]
                    "
                    style={{
                      background:
                        "radial-gradient(140% 140% at 50% 50%, rgba(0,0,0,0.00) 0%, rgba(0,0,0,0.25) 58%, rgba(0,0,0,0.45) 100%)",
                    }}
                  />
                </div>

                {/* Actual form */}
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
