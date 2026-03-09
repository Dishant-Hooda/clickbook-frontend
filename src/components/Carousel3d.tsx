import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CarouselItem {
  id: string;
  subheading: string;
  title: string;
  images: string[];       // images for the vertical list inside each card
  description: string;
  ctaText: string;
  ctaAction: () => void;  // e.g. () => navigate(`/upload?category=...`)
  color: string;          // still kept if you want to use it later
}

interface Carousel3DProps {
  items: CarouselItem[];
}

export const Carousel3D: React.FC<Carousel3DProps> = ({ items }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [currentTranslate, setCurrentTranslate] = useState(0);
  const [prevTranslate, setPrevTranslate] = useState(0);
  const [isAutoScrolling, setIsAutoScrolling] = useState(true);
  const [userInteracted, setUserInteracted] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageGridRefs = useRef<(HTMLDivElement | null)[]>([]);
  const autoScrollRef = useRef<number | null>(null);

  // ===== Auto-advance slides =====
  useEffect(() => {
    if (items.length <= 1) return;
    if (isAutoScrolling && !userInteracted) {
      autoScrollRef.current = window.setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % items.length);
      }, 3000);
    } else if (autoScrollRef.current) {
      clearInterval(autoScrollRef.current);
      autoScrollRef.current = null;
    }
    return () => {
      if (autoScrollRef.current) {
        clearInterval(autoScrollRef.current);
        autoScrollRef.current = null;
      }
    };
  }, [isAutoScrolling, userInteracted, items.length]);

  // ===== Auto-scroll the active card's image column (top -> bottom) =====
  useEffect(() => {
    const currentGrid = imageGridRefs.current[currentIndex];
    if (!currentGrid) return;
    currentGrid.scrollTo({ top: 0, behavior: "smooth" });
    const t = window.setTimeout(() => {
      currentGrid.scrollTo({ top: currentGrid.scrollHeight, behavior: "smooth" });
    }, 800);
    return () => window.clearTimeout(t);
  }, [currentIndex]);

  const handleUserInteraction = () => {
    setUserInteracted(true);
    setIsAutoScrolling(false);
  };

  const goToSlide = (index: number) => {
    handleUserInteraction();
    setCurrentIndex(index);
    setPrevTranslate(0);
    setCurrentTranslate(0);
  };

  const nextSlide = () => {
    if (!items.length) return;
    goToSlide((currentIndex + 1) % items.length);
  };

  const prevSlide = () => {
    if (!items.length) return;
    goToSlide(currentIndex === 0 ? items.length - 1 : currentIndex - 1);
  };

  // ===== Drag/Swipe handling =====
  const handleStart = (clientX: number) => {
    handleUserInteraction();
    setIsDragging(true);
    setStartX(clientX);
    setPrevTranslate(currentTranslate);
  };

  const handleMove = (clientX: number) => {
    if (!isDragging) return;
    const currentPosition = clientX - startX;
    setCurrentTranslate(prevTranslate + currentPosition);
  };

  const handleEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    const movedBy = currentTranslate - prevTranslate;
    if (movedBy < -100) nextSlide();
    else if (movedBy > 100) prevSlide();
    else setCurrentTranslate(prevTranslate);
  };

  // Mouse events
  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleStart(e.clientX);
  };
  const onMouseMove = (e: React.MouseEvent) => handleMove(e.clientX);
  const onMouseUp = () => handleEnd();

  // Touch events
  const onTouchStart = (e: React.TouchEvent) => handleStart(e.touches[0].clientX);
  const onTouchMove = (e: React.TouchEvent) => handleMove(e.touches[0].clientX);
  const onTouchEnd = () => handleEnd();

  // ===== 3D transforms (exact style) =====
  const getCardTransform = (index: number) => {
    const offset = index - currentIndex;
    const absOffset = Math.abs(offset);
    if (absOffset === 0) return "translateX(0) translateZ(0) rotateY(0deg) scale(1)";
    if (absOffset === 1) {
      const dir = offset > 0 ? 1 : -1;
      return `translateX(${dir * 200}px) translateZ(-100px) rotateY(${dir * -20}deg) scale(0.85)`;
    }
    const dir = offset > 0 ? 1 : -1;
    return `translateX(${dir * 320}px) translateZ(-200px) rotateY(${dir * -35}deg) scale(0.7)`;
  };

  const getCardZIndex = (index: number) => {
    const absOffset = Math.abs(index - currentIndex);
    if (absOffset === 0) return 10;
    if (absOffset === 1) return 5;
    return 1;
  };

  return (
    <div className="relative w-full h-[700px] overflow-hidden bg-gradient-subtle rounded-xl">
      {/* Nav Buttons */}
      {items.length > 1 && (
        <>
          <Button
            variant="outline"
            size="icon"
            className="absolute left-4 top-1/2 z-20 -translate-y-1/2 bg-card/80 backdrop-blur-sm border-border/50 hover:bg-card shadow-card"
            onClick={prevSlide}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="absolute right-4 top-1/2 z-20 -translate-y-1/2 bg-card/80 backdrop-blur-sm border-border/50 hover:bg-card shadow-card"
            onClick={nextSlide}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </>
      )}

      {/* Drag Surface */}
      <div
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center"
        style={{ perspective: "1000px" }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="absolute w-80 h-[500px] transition-all duration-600 ease-out cursor-grab active:cursor-grabbing"
            style={{
              transform: getCardTransform(idx),
              zIndex: getCardZIndex(idx),
              opacity: Math.abs(idx - currentIndex) > 2 ? 0 : 1,
            }}
          >
            {/* === Card body EXACTLY like your reference === */}
            <div className="w-full h-full bg-card rounded-xl shadow-carousel border border-border/30 p-6 flex flex-col">
              {/* Sub-heading & Title */}
              <div className="mb-4 text-center">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                  {item.subheading}
                </p>
                <h3 className="text-lg font-bold text-foreground uppercase tracking-tight">
                  {item.title}
                </h3>
              </div>

              {/* Single-column image list with auto-scroll */}
              <div
                ref={(el) => (imageGridRefs.current[idx] = el)}
                className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent mb-4"
                style={{
                  scrollbarWidth: "thin",
                  scrollbarColor: "hsl(var(--border)) transparent",
                }}
              >
                <div className="flex flex-col gap-3 pb-4">
                  {item.images.map((src, i) => (
                    <div
                      key={i}
                      className="w-full aspect-[4/3] bg-muted rounded-lg overflow-hidden hover:shadow-card-hover transition-shadow duration-300"
                    >
                      <img
                        src={src}
                        crossOrigin="anonymous"
                        alt={`${item.title} ${i + 1}`}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="mb-3">
                <p className="text-xs text-center text-muted-foreground">{item.description}</p>
              </div>

              {/* CTA */}
              <Button
                onClick={item.ctaAction}
                className="w-full bg-green-500 hover:opacity-90 text-primary-foreground shadow-card hover:shadow-card-hover transition-all duration-300"
              >
                {item.ctaText}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Auto-scroll indicator */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
        <div
          className={`text-xs px-3 py-1 rounded-full transition-opacity duration-300 ${
            isAutoScrolling && !userInteracted ? "bg-primary/10 text-primary opacity-100" : "opacity-0"
          }`}
        >
          Auto-scrolling • Interact to stop
        </div>
      </div>

      {/* Dots */}
      {items.length > 1 && (
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 z-20">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => goToSlide(i)}
              className={`w-2 h-2 rounded-full transition-all duration-300 ${
                i === currentIndex
                  ? "bg-primary scale-125"
                  : "bg-muted-foreground/40 hover:bg-muted-foreground/60"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};
