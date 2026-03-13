import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CreatorHero from "@/components/creator/CreatorHero";
import CreatorPerspective from "@/components/creator/CreatorPerspective";
import CreatorFocus from "@/components/creator/CreatorFocus";
import CreatorBusinessModel from "@/components/creator/CreatorBusinessModel";
import CreatorFigCoder from "@/components/creator/CreatorFigCoder";
import CreatorNextStep from "@/components/creator/CreatorNextStep";

const CreatorPage = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <CreatorHero />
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
