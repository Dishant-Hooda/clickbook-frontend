import { forwardRef, useEffect, useRef, useState } from "react";
import HTMLFlipBook from "react-pageflip";

const FlipBook = HTMLFlipBook as any;

interface BookFlipPreviewProps {
  pages: string[];
  onFlip?: (e: { data: number }) => void;
}

export const BookFlipPreview = forwardRef<any, BookFlipPreviewProps>(
  ({ pages, onFlip }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

    useEffect(() => {
      const calculate = () => {
        if (!containerRef.current) return;
        const containerW = containerRef.current.offsetWidth;
        // Each page = half the container width (spread = 2 pages side by side)
        const pageW = Math.floor(containerW / 2);
        const pageH = pageW; // square pages (8×8 book)
        setDims({ w: pageW, h: pageH });
      };

      calculate();

      const ro = new ResizeObserver(calculate);
      if (containerRef.current) ro.observe(containerRef.current);
      return () => ro.disconnect();
    }, []);

    return (
      <div ref={containerRef} className="w-full flex justify-center">
        {dims && (
          <FlipBook
            ref={ref}
            width={dims.w}
            height={dims.h}
            size="fixed"
            minWidth={120}
            maxWidth={760}
            minHeight={120}
            maxHeight={760}
            showCover={true}
            drawShadow={true}
            flippingTime={900}
            useMouseEvents={true}
            mobileScrollSupport={true}
            maxShadowOpacity={0.5}
            disableFlipByClick={false}
            clickEventForward={true}
            startPage={0}
            usePortrait={false}
            onFlip={onFlip}
          >
            {pages.map((src, index) => (
              <div key={index} className="bg-white w-full h-full">
                {src === "BLANK" ? (
                  <div className="w-full h-full bg-gray-50 border-l border-gray-200" />
                ) : (
                  <img
                    src={src}
                    loading="lazy"
                    draggable={false}
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            ))}
          </FlipBook>
        )}
      </div>
    );
  }
);