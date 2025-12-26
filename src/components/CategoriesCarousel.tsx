// src/components/CategoriesCarousel.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Carousel3D } from "@/components/Carousel3d";
import { useToast } from "@/hooks/use-toast";

type ApiCard = {
  id: number;
  title: string;
  subtitle?: string;
  image: string;
  cta_text?: string;
  cta_url?: string;
  order?: number;
  is_active?: boolean;
};

type CategoryAPI = {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  order?: number;
  is_active?: boolean;
  background_color?: string;
  accent_color?: string;
  cards: ApiCard[];
};

interface Props {
  /** API endpoint for categories */
  endpoint?: string;
  /**
   * If provided, this will run instead of default navigation.
   * Use it to open a custom uploader. You can still read the category in that handler if you want.
   */
  onStartCreate?: (category?: CategoryAPI) => void;
  /** Pre-fetched categories (skip fetching when provided) */
  initialCategories?: CategoryAPI[] | null;
  /** Whether to fetch on mount when initialCategories not provided */
  fetchOnMount?: boolean;
  /** Optional: show a toast when user taps CTA */
  showToast?: boolean;
}
const API_BASE = import.meta.env.VITE_API_BASE || "https://admin.clickbook.world";

export default function CategoriesCarousel({
  endpoint = `${API_BASE}/api/categories/`,
  onStartCreate,
  initialCategories = null,
  fetchOnMount = true,
  showToast = true,
}: Props) {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [categories, setCategories] = useState<CategoryAPI[] | null>(initialCategories);
  const [loading, setLoading] = useState<boolean>(!initialCategories);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fetchOnMount || initialCategories) {
      setLoading(false);
      setError(null);
      return;
    }

    let mounted = true;
    setLoading(true);
    setError(null);

    fetch(endpoint)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to fetch categories (${r.status})`);
        return r.json();
      })
      .then((data: CategoryAPI[]) => {
        if (!mounted) return;
        setCategories(Array.isArray(data) ? data : []);
      })
      .catch((err: any) => {
        if (!mounted) return;
        console.error("Categories fetch error:", err);
        setError(err?.message || "Failed to load categories");
        setCategories([]);
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [endpoint, fetchOnMount, initialCategories]);

  if (loading) {
    return (
      <section className="py-12">
        <div className="container mx-auto px-6">
          <div className="h-[700px] rounded-xl bg-slate-100 animate-pulse" />
        </div>
      </section>
    );
  }

  if (error || !categories || categories.length === 0) {
    return (
      <section className="py-12">
        <div className="container mx-auto px-6 text-center text-slate-500">
          {error ?? "No categories available."}
        </div>
      </section>
    );
  }

  // Map API -> Carousel3D items
  const items = categories.map((cat) => {
    const images = (cat.cards ?? [])
      .filter((c) => c?.image)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((c) => c.image);

    const ctaText = (cat.cards?.[0]?.cta_text || "Upload Photos to Begin").trim();

    const ctaAction = () => {
      if (showToast) {
        toast({
          title: cat.title,
          description: `Open ${cat.title} • ${ctaText}`,
        });
      }

      // If the parent wants to override with a custom flow (like opening a modal), call it.
      if (typeof onStartCreate === "function") {
        try {
          onStartCreate(cat);
        } catch (err) {
          console.error("onStartCreate handler threw:", err);
        }
        return;
      }

      // Default: persist the category via query param to /upload
      const slugOrId = cat.slug ?? String(cat.id);
      navigate(`/upload?category=${encodeURIComponent(slugOrId)}`);
    };

    return {
      id: String(cat.id),
      subheading: cat.description ?? "",
      title: cat.title,
      images: images.length ? images : ["/placeholder.svg"], // safe fallback
      description: "*change into any layout and colour while editing.",
      ctaText,
      ctaAction,
      color: cat.accent_color || "from-emerald-400 to-teal-600",
      // color is not required by the current Carousel3D design; add if you switch to gradient headers
      // color: cat.accent_color ? cat.accent_color : "from-emerald-400 to-teal-600",
    };
  });

  return (
    <section className="py-12">
      <div className="container mx-auto px-6">
        <Carousel3D items={items} />
      </div>
    </section>
  );
}
