import Navbar from "@/components/Navbar";
import HeroBackground from "@/components/HeroBackground";
import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import ToolsSection from "@/components/ToolsSection";
import Services from "@/components/Services";
import CaseStudies from "@/components/CaseStudies";
import FAQ from "@/components/FAQ";
import FramerTemplates from "@/components/FramerTemplates";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Global hero scene (covers Navbar + Hero only) */}
      <div className="relative min-h-[100dvh] md:h-[100svh]">
        <HeroBackground />

        {/* Foreground content */}
        <div className="relative z-10 min-h-[100dvh] md:h-full flex flex-col">
          <Navbar />
          <HeroSection />
        </div>
      </div>

      {/* Rest of the page uses normal background */}
      <HowItWorks />
      <ToolsSection />
      <CaseStudies />
      <Services />
      <FAQ />
      <FramerTemplates />
      <ContactSection />
      <Footer />
    </div>
  );
};

export default Index;
