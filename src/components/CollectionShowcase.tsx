import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Upload, Heart, Camera, Baby, PartyPopper, Cake, Plane } from "lucide-react";
import { useNavigate } from "react-router-dom";

const collections = [
  {
    id: "travel",
    title: "Travel Collection",
    subtitle: "your wonderful",
    description: "Create stunning travel photo books from your adventures",
    icon: Plane,
    color: "from-blue-500 to-cyan-500",
    images: 14,
  },
  {
    id: "paws",
    title: "Paws Collection",
    subtitle: "For your furry friends",
    description: "Capture precious moments with your beloved pets",
    icon: Heart,
    color: "from-pink-500 to-rose-500",
    images: 10,
  },
  {
    id: "pregnancy",
    title: "Pregnancy Moments",
    subtitle: "Your beautiful",
    description: "Document your pregnancy journey with elegant layouts",
    icon: Baby,
    color: "from-purple-500 to-pink-500",
    images: 10,
  },
  {
    id: "first-year",
    title: "First-Year Memories",
    subtitle: "Newborn and",
    description: "Preserve every milestone of your baby's first year",
    icon: Baby,
    color: "from-green-500 to-emerald-500",
    images: 10,
  },
  {
    id: "festivals",
    title: "Festivals and Celebrations",
    subtitle: "Cherish all your moments",
    description: "Beautiful albums for festivals and special occasions",
    icon: PartyPopper,
    color: "from-orange-500 to-yellow-500",
    images: 6,
  },
  {
    id: "birthday",
    title: "Birthday Collection",
    subtitle: "Forever special",
    description: "Make birthdays memorable with custom photo albums",
    icon: Cake,
    color: "from-red-500 to-pink-500",
    images: 11,
  },
  {
    id: "childhood",
    title: "Childhood Memories",
    subtitle: "Their evergreen",
    description: "Capture the magic of childhood in beautiful albums",
    icon: Camera,
    color: "from-indigo-500 to-purple-500",
    images: 10,
  },
];

const CollectionShowcase = () => {
  const navigate = useNavigate();

  const goToUpload = (categoryId: string) => {
    navigate(`/upload?category=${encodeURIComponent(categoryId)}`);
  };

  return (
    <section className="py-20 bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4 py-12">
        {/* Hero Heading Section */}
        <div className="flex flex-col items-center text-center mb-12">
          {/* Mobile View */}
          <div className="block md:hidden">
            <h2 className="text-secondary text-3xl font-bold leading-tight">
              HOME FOR ALL YOUR
            </h2>
            <h2 className="text-secondary text-3xl font-bold leading-tight">
              VACATION MEMORIES
            </h2>
          </div>

          {/* Desktop View */}
          <h2 className="hidden md:block text-secondary text-4xl md:text-5xl font-bold leading-tight">
            HOME FOR ALL YOUR&nbsp;VACATION MEMORIES
          </h2>

          {/* Subtext */}
          <p className="mt-4 text-muted-foreground text-base md:text-lg max-w-2xl">
            An innovative new-age Photo album that takes just 60 seconds to create,
            straight from your phone, and lasts forever.
          </p>
        </div>

        {/* Section Title */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            What are you{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              ClickBooking
            </span>{" "}
            today?
          </h2>

          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full">
            <span className="text-primary font-medium">MEMORY COLLECTIONS</span>
            <span className="text-muted-foreground">▾</span>
          </div>
        </div>
      </div>

    </section>
  );
};

export default CollectionShowcase;
