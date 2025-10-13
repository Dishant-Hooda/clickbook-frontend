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
      <div className="container mx-auto px-4">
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {collections.map((collection) => {
            const IconComponent = collection.icon;
            return (
              <Card
                key={collection.id}
                className="group hover:shadow-2xl transition-all duration-500 border-0 bg-card/50 backdrop-blur-sm overflow-hidden hover:-translate-y-2"
              >
                <CardContent className="p-6">
                  <div className="relative mb-6">
                    <div
                      className={`w-20 h-20 rounded-2xl bg-gradient-to-r ${collection.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}
                    >
                      <IconComponent className="h-10 w-10 text-white" />
                    </div>
                    <Badge variant="secondary" className="absolute top-0 right-0">
                      {collection.images} layouts
                    </Badge>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground italic">{collection.subtitle}</p>
                      <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
                        {collection.title}
                      </h3>
                    </div>

                    <p className="text-muted-foreground leading-relaxed">
                      {collection.description}
                    </p>

                    <div className="grid grid-cols-4 gap-2 my-4">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div
                          key={i}
                          className="aspect-square bg-gradient-to-br from-muted to-muted/50 rounded-lg animate-pulse"
                          style={{
                            animationDelay: `${i * 150}ms`,
                          }}
                        />
                      ))}
                    </div>

                    <p className="text-xs text-muted-foreground italic">
                      *change into any layout and colour while editing.
                    </p>

                    <Button
                      className="w-full group-hover:shadow-lg group-hover:shadow-primary/25 transition-all duration-300"
                      variant="gradient"
                      onClick={() => goToUpload(collection.id)}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Photos to Begin
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CollectionShowcase;
