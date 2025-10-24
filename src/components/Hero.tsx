import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useMemo, useState, Suspense, lazy } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import SecondaryImagesInfiniteStrip from "./SecondaryImagesInfiniteStrip";

// ⬇️ Lazy-load the backend-powered carousel for faster TTI
const CategoriesCarousel = lazy(() => import("@/components/CategoriesCarousel"));

// Environment-aware API base, falling back to local dev
const API_BASE =
  (import.meta as any).env?.VITE_API_BASE_URL?.replace(/\/$/, "") ?? "https://admin.clickbook.world/";

/** Backend shapes (based on your sample) */
type CategoryCard = {
  id: number;
  title: string;
  subtitle: string;
  image: string;
  order: number;
  is_active: boolean;
  cta_text: string;
  cta_url: string;
};

type BackendCategory = {
  id: number;
  title: string;
  slug: string;
  description: string;
  order: number;
  is_active: boolean;
  background_color: string;
  accent_color: string;
  cards: CategoryCard[];
};

export default function Hero() {
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [categories, setCategories] = useState<BackendCategory[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [params] = useSearchParams();
  const navigate = useNavigate();

  // Compute the endpoint once
  const categoriesEndpoint = useMemo(() => `${API_BASE}api/categories/`, []);

  // Fetch categories from backend only
  useEffect(() => {
    const abort = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(categoriesEndpoint, { signal: abort.signal });
        if (!res.ok) throw new Error(`Failed to load categories (${res.status})`);
        const data: BackendCategory[] = await res.json();

        // Keep only active categories, sorted by "order"
        const activeSorted = (data ?? [])
          .filter((c) => c?.is_active)
          .sort((a, b) => (a?.order ?? 0) - (b?.order ?? 0));

        setCategories(activeSorted);

        // Sync ?category= from URL if it exists and matches a slug
        const fromUrl = params.get("category");
        if (fromUrl && activeSorted.some((c) => c.slug === fromUrl)) {
          setSelectedCategory(fromUrl);
        }
      } catch (err: any) {
        if (err?.name !== "AbortError") setError(err?.message ?? "Could not load categories");
      } finally {
        setLoading(false);
      }
    })();

    return () => abort.abort();
  }, [categoriesEndpoint]);

  const handleCategorySelect = (slug: string) => {
    setSelectedCategory(slug);
    navigate(`/upload?category=${encodeURIComponent(slug)}`);
  };

  return (
    <section className="relative min-h-screen flex flex-col justify-center overflow-hidden py-20">
      {/* Background gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-background via-primary/5 to-accent/10" />

      <div className="relative container mx-auto px-4 z-10">
        {/* ===================== */}
        {/*      HERO HEADING     */}
        {/* ===================== */}
        <div className="flex flex-col items-center text-center mb-12">
          {/* Mobile: split across two lines */}
          <div className="block md:hidden">
            <h2 className="text text-3xl font-bold leading-tight">
              Your Most Beautiful Memories
            </h2>
            <h2 className="text text-3xl font-bold leading-tight">
             Beautifully Preserved
            </h2>
          </div>

          {/* Desktop: single line */}
          <h2 className="hidden md:block text text-4xl md:text-5xl font-bold leading-tight">
            Your Most Beautiful Memories&nbsp;Beautifully Preserved
          </h2>

          {/* Subtext */}
          <p className="mt-4 text-muted-foreground text-base md:text-lg max-w-2xl">
            A new-age photo album, created in just 60 seconds form your phone - made to last forever.
          </p>
        </div>

        {/* ===================== */}
        {/*  SCROLLER UNDER HERO  */}
        {/* ===================== */}
        <SecondaryImagesInfiniteStrip  
          apiUrl="https://admin.clickbook.world/api/secondary-images/?active=1&homepage=1&current=1"
          height={320}
          speedSec={28}
          showCaptions={false}
          className="rounded-xl"
        />

        {/* ===================== */}
        {/*   QUESTION + SELECT   */}
        {/* ===================== */}
        <div className="text-center mb-16">
          <p className="text-4xl md:text-3xl font-bold mb-8 text-center mt-4">
            What are you clickbooking today?
          </p>

          <div className="max-w-md mx-auto">
            {error && (
              <div className="text-red-500 text-sm mb-3" role="alert">
                {error}
              </div>
            )}

            <Select
              value={selectedCategory}
              onValueChange={handleCategorySelect}
              disabled={loading || categories.length === 0}
            >
              <SelectTrigger
                aria-label="Select a photo category"
                className="w-full h-14 text-lg bg-white/10 backdrop-blur-sm border-2 border-emerald-500 rounded-xl text-foreground focus:ring-2 focus:ring-emerald-400"
              >
                <SelectValue placeholder={loading ? "Loading categories…" : "Choose a category"} />
              </SelectTrigger>

              <SelectContent className="bg-background/95 backdrop-blur-sm border-white/20">
                {categories.map((cat) => (
                  <SelectItem key={cat.slug} value={cat.slug} className="text-lg py-3">
                    {cat.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        

        {/* ===================== */}
        {/*  3D CARDS CAROUSEL    */}
        {/* ===================== */}
        <div className="w-full max-w-7xl mx-auto">
          <Suspense fallback={<div className="text-center py-10 text-sm opacity-80">Loading collections…</div>}>
            <CategoriesCarousel endpoint={categoriesEndpoint} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
