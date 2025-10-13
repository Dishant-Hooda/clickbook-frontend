// src/components/Collections3D.tsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Carousel3D, CarouselItem } from "@/components/Carousel3d";

const API_BASE = import.meta.env.VITE_API_BASE || "https://admin.clickbook.world";

// Shape you expect from your backend (adjust if needed)
type ApiCollection = {
  id: string | number;
  category: string;               // e.g. "family"
  title: string;                  // e.g. "FAMILY MEMORIES"
  subtitle?: string;              // optional subheading
  description?: string;
  color?: string;                 // e.g. "from-emerald-400 to-teal-600"
  images?: string[];              // array of image URLs for the grid
};

export default function Collections3D({
  endpoint = "/api/collections",   // override if your route differs
  limit,                            // optional limiter
}: {
  endpoint?: string;
  limit?: number;
}) {
  const [items, setItems] = useState<CarouselItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch(`${API_BASE}${endpoint}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        return res.json();
      })
      .then((rows: ApiCollection[]) => {
        if (!mounted) return;

        const list = (rows || []).map<CarouselItem>((c) => {
          const imgs = Array.isArray(c.images) && c.images.length > 0 ? c.images : [];
          return {
            id: String(c.id ?? c.category),
            subheading: c.subtitle ?? "",
            title: c.title ?? c.category ?? "Collection",
            images: imgs.length ? imgs : ["/placeholder.svg"], // fallback image if needed
            description: c.description ?? "*change into any layout and colour while editing",
            ctaText: "Upload Photos to Begin",
            ctaAction: () =>
              navigate(`/upload?category=${encodeURIComponent(c.category ?? String(c.id))}`),
            color: c.color ?? "from-emerald-400 to-teal-600",
          };
        });

        setItems(typeof limit === "number" ? list.slice(0, limit) : list);
      })
      .catch((e: any) => setError(e?.message || "Failed to load collections"))
      .finally(() => setLoading(false));

    return () => {
      mounted = false;
    };
  }, [endpoint, limit, navigate]);

  if (loading) {
    return (
      <section className="py-12">
        <div className="container mx-auto px-6">
          <div className="h-[700px] rounded-xl bg-slate-100 animate-pulse" />
        </div>
      </section>
    );
  }

  if (error || !items || items.length === 0) {
    return (
      <section className="py-12">
        <div className="container mx-auto px-6 text-center text-slate-500">
          {error ?? "No collections found."}
        </div>
      </section>
    );
  }

  return (
    <section className="py-12">
      <div className="container mx-auto px-6">
        <Carousel3D items={items} />
      </div>
    </section>
  );
}
