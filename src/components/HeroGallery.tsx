// src/components/HeroGallery.tsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

// Swiper
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Keyboard, Thumbs, FreeMode } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import "swiper/css/free-mode";
import "swiper/css/thumbs";

type HeroImage = {
  id: number;
  image: string;
  order?: number;
  is_active?: boolean;
};

const API_BASE = import.meta.env.VITE_API_BASE || "https://admin.clickbook.world/";
const AUTO_PLAY_INTERVAL_MS = 4000;

export default function HeroGallery({
  onStartCreate,
  category,
}: {
  onStartCreate?: () => void;
  /** Optional: if provided, we’ll navigate to /upload?category=<category> */
  category?: string;
}): JSX.Element {
  const [images, setImages] = useState<HeroImage[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);

  // Swiper thumbs controller
  const [thumbsSwiper, setThumbsSwiper] = useState<SwiperType | null>(null);

  const navigate = useNavigate();

  // fetch images
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetch(`${API_BASE}/api/hero/`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        return res.json();
      })
      .then((json: HeroImage[]) => {
        if (!mounted) return;
        const list = (json || [])
          .filter((i) => i.is_active !== false)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setImages(list);
        setIndex(0);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setError(err.message || "Failed to load hero images");
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // render states
  if (loading)
    return (
      <section className="py-16">
        <div className="container mx-auto px-6">
          <div className="h-[60vh] rounded-2xl bg-slate-100 animate-pulse" />
        </div>
      </section>
    );
  if (error)
    return (
      <section className="py-16">
        <div className="container mx-auto px-6 text-center text-red-600">Error: {error}</div>
      </section>
    );
  if (!images || images.length === 0)
    return (
      <section className="py-16">
        <div className="container mx-auto px-6 text-center text-slate-500">No images found.</div>
      </section>
    );

  return (
    <section className="py-12">
      <div className="container mx-auto px-6">
        <div className="flex flex-col items-center">
          {/* Main Swiper */}
          <div className="w-full flex justify-center">
            <div
              className="relative rounded-2xl overflow-hidden"
              style={{ width: "clamp(320px, 40vw, 480px)" }}
            >
              {/* Decorative frame */}
              <div
                className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{ boxShadow: "0 0 0 3px rgba(191,219,254,0.6)", borderRadius: 12 }}
              />

              <Swiper
                modules={[Autoplay, Keyboard, Thumbs]}
                thumbs={{
                  swiper: thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null,
                }}
                onSlideChange={(s) => setIndex(s.realIndex)}
                autoplay={{
                  delay: AUTO_PLAY_INTERVAL_MS,
                  disableOnInteraction: false,
                }}
                keyboard={{ enabled: true }}
                speed={300}
                grabCursor
                simulateTouch
                resistanceRatio={0.85}
                className="rounded-2xl"
                style={{
                  height: "min(80vh, calc(clamp(320px,40vw,480px) * 1.25))",
                }}
              >
                {images.map((img) => (
                  <SwiperSlide key={img.id}>
                    <div className="w-full h-full flex items-center justify-center">
                      <img
                        src={img.image}
                        alt=""
                        loading="lazy"
                        crossOrigin="anonymous"
                        className="w-full h-full object-contain"
                        style={{ borderRadius: 12 }}
                      />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </div>

          {/* Thumbnails Swiper */}
          <div className="mt-6 w-full max-w-3xl flex flex-col items-center">
            <Swiper
              modules={[FreeMode, Thumbs]}
              onSwiper={setThumbsSwiper}
              watchSlidesProgress
              freeMode
              slidesPerView="auto"
              spaceBetween={16}
              className="w-full px-6 py-3"
              style={{ paddingBottom: 8 }}
            >
              {images.map((img, i) => (
                <SwiperSlide
                  key={img.id}
                  style={{ width: 88 }} // ~w-22
                  className={`rounded-lg overflow-hidden p-1 transition ${
                    i === index ? "scale-105 ring-2 ring-emerald-400" : "hover:scale-105"
                  }`}
                >
                  <img
                    src={img.image}
                    loading="lazy"
                    crossOrigin="anonymous"
                    alt={`Thumbnail ${i + 1}`}
                    className="w-20 h-20 object-cover rounded"
                  />
                </SwiperSlide>
              ))}
            </Swiper>

            {/* Dots */}
            <div className="flex justify-center gap-2 mt-2">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    i === index ? "bg-emerald-600 scale-110" : "bg-gray-300"
                  }`}
                />
              ))}
            </div>

            {/* CTA */}
            <div className="mt-6">
              <button
                type="button"
                className="px-6 py-3 rounded-full bg-emerald-600 text-white font-medium shadow hover:bg-emerald-700 transition"
                onClick={() => {
                  if (onStartCreate) {
                    onStartCreate();
                  } else {
                    const to = category
                      ? `/upload?category=${encodeURIComponent(category)}`
                      : "/upload";
                    navigate(to);
                  }
                }}
              >
                Upload Photos to Begin
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
