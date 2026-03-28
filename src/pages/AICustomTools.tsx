import Navbar from "@/components/Navbar";
import HeroBackground from "@/components/HeroBackground";
import AIToolsHero from "@/components/ai-tools/AIToolsHero";
import AIToolsOffer from "@/components/ai-tools/AIToolsOffer";
import AIToolsAudience from "@/components/ai-tools/AIToolsAudience";
import AIToolsProcess from "@/components/ai-tools/AIToolsProcess";
import AIToolsUseCases from "@/components/ai-tools/AIToolsUseCases";
import AIToolsFAQ from "@/components/ai-tools/AIToolsFAQ";
import AIToolsContact from "@/components/ai-tools/AIToolsContact";
import Footer from "@/components/Footer";

const AICustomTools = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Compact inner-page hero */}
      <div className="relative" style={{ minHeight: 360 }}>
        <HeroBackground />
        <div className="relative z-10 flex flex-col" style={{ minHeight: 360 }}>
          <Navbar />
          <AIToolsHero />
        </div>
      </div>

      {/* Page sections */}
      <AIToolsOffer />
      <AIToolsAudience />
      <AIToolsProcess />
      <AIToolsUseCases />
      <AIToolsFAQ />
      <AIToolsContact />
      <Footer />
    </div>
  );
};

export default AICustomTools;
