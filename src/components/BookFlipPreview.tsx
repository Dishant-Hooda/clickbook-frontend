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
      <div className="flex justify-center">
        <FlipBook
  ref={ref}
  width={420}
  height={420}
  size="fixed"
  minWidth={420}
  maxWidth={420}
  minHeight={420}
  maxHeight={420}
  showCover={true}
  drawShadow={true}
  flippingTime={900}
  useMouseEvents={true}
  mobileScrollSupport={true}
  maxShadowOpacity={0.5}

  disableFlipByClick={false}
  clickEventForward={true}
  startPage={0}

  onFlip={onFlip}
>

          {pages.map((src, index) => (
            <div key={index} className="bg-white w-full h-full">
              {src === "BLANK" ? (
                <div className="w-full h-full bg-gray-100" />
              ) : (
                <img
                  src={src}
                  loading="lazy"
                  draggable={false}
                  crossOrigin="anonymous"
                  className="w-full h-full object-contain"
                />
              )}
            </div>
          ))}
        </FlipBook>
      </div>
    );
  }
);
