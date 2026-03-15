import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Navbar from "@/components/Navbar";
import HeroBackground from "@/components/HeroBackground";
import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import ToolsSection from "@/components/ToolsSection";
import Services from "@/components/Services";
import CaseStudies from "@/components/CaseStudies";
import FAQ from "@/components/FAQ";
import CustomTools from "@/components/CustomTools";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";

const Index = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      setTimeout(() => {
        const element = document.querySelector(location.hash);
        element?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [location.hash]);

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
      <ContactSection />
      <CustomTools />
      <Footer />
    </div>
  );
};

export default Index;
