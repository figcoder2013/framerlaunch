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
                  fl-hero-title
                  pb-[2px]
                  font-semibold tracking-[-0.02em]
                  text-[26px] leading-[34px]
                  sm:text-[28px] sm:leading-[36px]
                  md:text-[44px] md:leading-[54px]
                "
              >
                Generate your AI website plan
              </h1>

              <p
                className="
                  fl-hero-subtext
                  mt-2
                  text-[15px] leading-[24px]
                  sm:text-[16px] sm:leading-[26px]
                  md:text-[17px] md:leading-[26px]
                  font-normal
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
                  {/* Plate 1 (primary diffusion) — synced via CSS vars (Light neutral / Dark blue) */}
                  <div
                    className="
                      absolute
                      inset-[10px] sm:inset-[12px] md:inset-[14px]
                      rounded-[18px]
                    "
                    style={{
                      background: "var(--fl-plate-1)",
                      opacity: "var(--fl-plate-1-opacity)" as any,
                      filter: `blur(var(--fl-plate-1-blur))`,
                    }}
                  />

                  {/* Plate 2 (secondary rim/lift) — synced via CSS vars */}
                  <div
                    className="
                      absolute
                      inset-[12px] sm:inset-[14px] md:inset-[16px]
                      rounded-[20px]
                    "
                    style={{
                      background: "var(--fl-plate-2)",
                      opacity: "var(--fl-plate-2-opacity)" as any,
                      filter: `blur(var(--fl-plate-2-blur))`,
                    }}
                  />

                  {/* Dark-only subtle base vignette to ensure separation at low brightness */}
                  <div
                    className="
                      hidden dark:block
                      absolute
                      inset-[10px]
                      rounded-[20px]
                      blur-[12px]
                      opacity-80
                    "
                    style={{
                      background:
                        "radial-gradient(140% 140% at 50% 52%, rgba(0,0,0,0.00) 0%, rgba(0,0,0,0.22) 62%, rgba(0,0,0,0.40) 100%)",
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
