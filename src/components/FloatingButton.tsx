const FloatingButton = () => {
  const scrollToForm = () => {
    const element = document.getElementById("hero-form");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <button
      onClick={scrollToForm}
      className="hidden md:block fixed bottom-6 right-6 z-40 px-6 py-3 rounded-full bg-background/80 backdrop-blur-md border border-border text-sm text-foreground hover:bg-background hover:border-primary transition-all shadow-lg"
    >
      Go to Form
    </button>
  );
};

export default FloatingButton;
