import Navbar from "@/components/Navbar";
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
      <Navbar />
      <AIToolsHero />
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
