import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import CollectionShowcase from "@/components/CollectionShowcase";
import Footer from "@/components/Footer";
import OfferModal from "@/components/OfferModal";
import { useScrollTrigger } from "@/hooks/useScrollTrigger";
import HeroGallery from "@/components/HeroGallery";
import Collections3D from "@/components/Collection3D"; // <-- new
import ClickbookShowcase from "@/components/ClickBookShowCase";
import HowItWorks from "@/components/HowItWorks";
import ReviewsSection from "@/components/ReviewsSection";
import VideosSection from "@/components/VideoSection";

// import SecondaryImagesInfiniteStrip from "@/components/SecondaryImagesInfiniteStrip";
// (No need to import Carousel3D directly here unless you want to)

const Index = () => {
  const { isTriggered, dismiss } = useScrollTrigger({
    threshold: 300,
    delay: 2000,
    once: true,
  });

  return (
    <div className="min-h-screen">
      <Navbar />
      <HeroGallery />
      
      <Hero />
     
      <ClickbookShowcase />
       <HowItWorks
        titleLines={["Click.", "Upload.", "Cherish."]}
        badgeText="In 2 minutes"
        // tweak accent color by swapping the tailwind color token:
        accentClass="emerald-400" // or "teal-400", "cyan-400", etc.
      />
      <VideosSection />
      <ReviewsSection />
      <Footer />
      <OfferModal isOpen={isTriggered} onClose={dismiss} />
    </div>
  );
};

export default Index;
