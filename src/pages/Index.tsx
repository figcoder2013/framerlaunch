import Navbar from "@/components/Navbar";
import HeroBackground from "@/components/HeroBackground";
import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import OneSentenceBenefit from "@/components/OneSentenceBenefit";
import Services from "@/components/Services";
import BlogSection from "@/components/BlogSection";
import FAQ from "@/components/FAQ";
import FramerTemplates from "@/components/FramerTemplates";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Global hero scene (covers Navbar + Hero only) */}
      <div className="relative h-[100svh] overflow-hidden">
        <HeroBackground />

        {/* Foreground content */}
        <div className="relative z-10 h-full flex flex-col">
          <Navbar />
          <HeroSection />
        </div>
      </div>

      {/* Rest of the page uses normal background */}
      <HowItWorks />
      <OneSentenceBenefit />
      <Services />
      <BlogSection />
      <FAQ />
      <FramerTemplates />
      <ContactSection />
      <Footer />
    </div>
  );
};

export default Index;
