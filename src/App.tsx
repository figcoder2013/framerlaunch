import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ScrollToTop from "@/components/ScrollToTop";
import Index from "./pages/Index";
import Analysis from "./pages/Analysis";
import PlanPreview from "./pages/PlanPreview";
import FinalPlan from "./pages/FinalPlan";
import NotFound from "./pages/NotFound";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLeadDetail from "./pages/AdminLeadDetail";
import AdminPlanView from "./pages/AdminPlanView";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfUse from "./pages/TermsOfUse";
import AICustomTools from "./pages/AICustomTools";
import CreatorPage from "./pages/CreatorPage";
import AllCaseStudies from "./pages/AllCaseStudies";
import WeddiSnapPage from "@/pages/WeddiSnapPage";
import DomTrifuncevicPage from "@/pages/DomTrifuncevicPage";
import VienaTourPage from "@/pages/VienaTourPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/preview" element={<PlanPreview />} />
          <Route path="/plan" element={<FinalPlan />} />
          <Route path="/admin" element={<AdminLogin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/lead/:id" element={<AdminLeadDetail />} />
          <Route path="/admin/plan/:leadId" element={<AdminPlanView />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-use" element={<TermsOfUse />} />
          <Route path="/ai-custom-tools" element={<AICustomTools />} />
          <Route path="/creator" element={<CreatorPage />} />
          <Route path="/use-cases" element={<AllCaseStudies />} />
          <Route path="/use-cases/weddisnap" element={<WeddiSnapPage />} />
          <Route path="/use-cases/dom-trifuncevic" element={<DomTrifuncevicPage />} />
          <Route path="/use-cases/viena-tour" element={<VienaTourPage />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
