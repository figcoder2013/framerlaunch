import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HeroBackground from "@/components/HeroBackground";
import CreatorHero from "@/components/creator/CreatorHero";
import CreatorPerspective from "@/components/creator/CreatorPerspective";
import CreatorFocus from "@/components/creator/CreatorFocus";
import CreatorBusinessModel from "@/components/creator/CreatorBusinessModel";
import CreatorFigCoder from "@/components/creator/CreatorFigCoder";
import CreatorNextStep from "@/components/creator/CreatorNextStep";

const CreatorPage = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Global hero scene (covers Navbar + Hero only) */}
      <div className="relative min-h-[100dvh] md:h-[100svh]">
        <HeroBackground />
        <div className="relative z-10 min-h-[100dvh] md:h-full flex flex-col">
          <Navbar />
          <CreatorHero />
        </div>
      </div>
      {/* Rest of the page uses normal background */}
      <CreatorPerspective />
      <CreatorFocus />
      <CreatorBusinessModel />
      <CreatorFigCoder />
      <CreatorNextStep />
      <Footer />
    </div>
  );
};

export default CreatorPage;
