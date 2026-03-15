import Navbar from "@/components/Navbar";
import HeroBackground from "@/components/HeroBackground";
import AIToolsHero from "@/components/ai-tools/AIToolsHero";
import AIToolsProcess from "@/components/ai-tools/AIToolsProcess";
import AIToolsCategories from "@/components/ai-tools/AIToolsCategories";
import AIToolsAudience from "@/components/ai-tools/AIToolsAudience";
import AIToolsUseCases from "@/components/ai-tools/AIToolsUseCases";
import AIToolsFAQ from "@/components/ai-tools/AIToolsFAQ";
import AIToolsContact from "@/components/ai-tools/AIToolsContact";
import Footer from "@/components/Footer";

const AICustomTools = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Global hero scene (covers Navbar + Hero only) */}
      <div className="relative min-h-[100dvh] md:h-[100svh]">
        <HeroBackground />
        <div className="relative z-10 min-h-[100dvh] md:h-full flex flex-col">
          <Navbar />
          <AIToolsHero />
        </div>
      </div>

      {/* Rest of the page uses normal background */}
      <AIToolsProcess />
      <AIToolsCategories />
      <AIToolsAudience />
      <AIToolsUseCases />
      <AIToolsFAQ />
      <AIToolsContact />
      <Footer />
    </div>
  );
};

export default AICustomTools;
```

---

**Lovable prompt za `AIToolsHero.tsx`:**
```
Replace the entire content of `src/components/ai-tools/AIToolsHero.tsx` with the following code. Delete everything currently in the file and replace with exactly this. Do not change any other file, logic, or routing: