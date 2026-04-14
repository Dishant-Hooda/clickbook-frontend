import { forwardRef } from "react";
import HTMLFlipBook from "react-pageflip";

const FlipBook = HTMLFlipBook as any;

interface BookFlipPreviewProps {
  pages: string[];
  onFlip?: (e: { data: number }) => void;
}

export const BookFlipPreview = forwardRef<any, BookFlipPreviewProps>(
  ({ pages, onFlip }, ref) => {
    return (
      <div className="flex justify-center w-full">
        <FlipBook
          ref={ref}
          width={380}
          height={380}
          size="fixed"
          minWidth={280}
          maxWidth={760}
          minHeight={280}
          maxHeight={760}
          showCover={true}        // first + last page render as single-page covers
          drawShadow={true}
          flippingTime={900}
          useMouseEvents={true}
          mobileScrollSupport={true}
          maxShadowOpacity={0.5}
          disableFlipByClick={false}
          clickEventForward={true}
          startPage={0}
          usePortrait={false}     // always show spread (2-up), never collapse to 1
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
      </div>
    );
  }
);