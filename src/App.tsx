import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route } from "react-router-dom";

import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Upload from "./pages/Upload";
import Editor from "./pages/Editor";
import PageEditor from "./pages/PageEditor";
import Cart from "./pages/Cart";
import NotFound from "./pages/NotFound";
import BlogListPage from "./pages/BlogListPage";
import BlogDetailPage from "./pages/BlogDetailPage";
import PrivacyPolicyPage from "./pages/PrivacyPolicy";
import RefundPolicyPage from "./pages/CancellationPolicy";
import TermsPage from "./pages/TermsandCondition";
import ShippingPolicyPage from "./pages/ShippingandDelivery";
import FaqPage from "./pages/Faq";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Profile from "./pages/Profile";
import TrackOrder from "./pages/track-order";
import { useAutoLogout } from "./hooks/useAutoLogout";

const queryClient = new QueryClient();

const App = () => {
  useAutoLogout(); // ✅ CALL IT HERE (THIS IS THE KEY LINE)

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />

        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/editor/:albumId" element={<Editor />} />
          <Route path="/page-editor/:albumId/:pageIndex" element={<PageEditor />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/blogs" element={<BlogListPage />} />
          <Route path="/blogs/:slug" element={<BlogDetailPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/cancellation-refund" element={<RefundPolicyPage />} />
          <Route path="/shipping" element={<ShippingPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/track-order" element={<TrackOrder />} />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
