import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import OneSentenceBenefit from "@/components/OneSentenceBenefit";
import Services from "@/components/Services";
import BlogSection from "@/components/BlogSection";
import FAQ from "@/components/FAQ";
import FramerTemplates from "@/components/FramerTemplates";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";
import FloatingButton from "@/components/FloatingButton";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <HowItWorks />
      <OneSentenceBenefit />
      <Services />
      <BlogSection />
      <FAQ />
      <FramerTemplates />
      <ContactSection />
      <Footer />
      <FloatingButton />
    </div>
  );
};

export default Index;
