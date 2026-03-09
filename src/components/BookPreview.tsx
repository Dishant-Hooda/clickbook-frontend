import { useEffect, useRef, useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PageThumbnail from "@/components/PageThumbnail";
import { domNodeToImage } from "@/lib/domToImage";
import { BookFlipPreview } from "./BookFlipPreview";
const PREVIEW_SIZE = 800; // visual 8x8 equivalent



interface BookPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  album: any;
  pages: any[];
  photos: any[];
}

const COLOR_MAP: Record<string, string> = {
  shield: "#1E40AF",
  armor: "#DC2626",
  moonlit: "#9333EA",
  ocean: "#0EA5E9",
  cashmere: "#F3F4F6",
  lilac: "#C084FC",
  snow: "#FFFFFF",
  sage: "#84CC16",
  daydream: "#60A5FA",
  soft: "#F472B6",
  desert: "#A3A3A3",
  mint: "#10B981",
};

type PreviewItem =
  | { type: "cover" }
  | { type: "page"; page: any }
  | { type: "branding" };

export const BookPreview = ({
  isOpen,
  onClose,
  album,
  pages,
  photos,
}: BookPreviewProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [rendered, setRendered] = useState<Record<string, string>>({});
  const hiddenRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const albumConfig = album.description ? JSON.parse(album.description) : {};
  const coverLayout = albumConfig.coverLayout || "classic";
  const selectedColor =
    COLOR_MAP[albumConfig.color] || "#1E40AF";
  const coverPage = pages.find((p) => p.page_number === 0);
  const [flipIndex, setFlipIndex] = useState(0);

  const flipRef = useRef<any>(null);

  const handleFlip = () => {
    const audio = new Audio("/sounds/page-turn.mp3");
    audio.volume = 0.6;
    audio.play().catch(() => { });

    if (navigator.vibrate) {
      navigator.vibrate(12);
    }
  };

  const albumDate =
    albumConfig.date || new Date().toISOString().split("T")[0];

  const flipPages = useMemo(() => {
    const out: string[] = [];

    // 1️⃣ FRONT COVER (single)
    if (rendered["__cover__"]) {
      out.push(rendered["__cover__"]);
    }

    // 2️⃣ BACK OF COVER (blank page)
    out.push("BLANK");

    // 3️⃣ INNER PAGES
    const innerPages = pages
      .filter((p) => p.page_number !== 0)
      .sort((a, b) => a.page_number - b.page_number)
      .map((p) => rendered[String(p.page_number)])
      .filter(Boolean) as string[];

    innerPages.forEach((img) => {
      // front of page
      out.push(img);
      // back of page (blank for now)
      out.push("BLANK");
    });

    // 4️⃣ BACK COVER
    if (rendered["__branding__"]) {
      out.push(rendered["__branding__"]);
    }

    return out;
  }, [rendered, pages]);




  /**
   * 🔥 PREVIEW STRUCTURE
   * cover → edited pages → branding
   */
  const previewPages: PreviewItem[] = useMemo(() => {
    const pageItems: PreviewItem[] = pages.map(
      (p): PreviewItem => ({
        type: "page",
        page: p,
      })
    );

    return [
      { type: "cover" },
      ...pageItems,
      { type: "branding" },
    ];
  }, [pages]);


  /**
   * 🔥 RENDER ALL PREVIEW PAGES TO IMAGES
   */
  useEffect(() => {
    if (!isOpen) return;

    const run = async () => {
      const out: Record<string, string> = {};

      for (const item of previewPages) {
        const key =
          item.type === "cover"
            ? "__cover__"
            : item.type === "branding"
              ? "__branding__"
              : String(item.page.page_number);

        const ref = hiddenRefs.current[key];
        if (!ref) continue;

        out[key] = await domNodeToImage(ref, PREVIEW_SIZE);
      }

      setRendered(out);
      setCurrentIndex(0);
    };

    setTimeout(run, 50);
  }, [isOpen, previewPages]);

  /**
   * 🔥 CURRENT IMAGE
   */
  const current = previewPages[currentIndex];
  const totalPages = flipPages.length;
  const image =
    current.type === "cover"
      ? rendered["__cover__"]
      : current.type === "branding"
        ? rendered["__branding__"]
        : rendered[String(current.page.page_number)];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">
            Book Preview
          </DialogTitle>
        </DialogHeader>

        {/* MAIN PREVIEW */}
        <div className="flex flex-col items-center gap-6 py-6">
          <div
            className="bg-white shadow-xl border rounded-md overflow-hidden"
            style={{
              width: "100%",
              maxWidth: "420px",
              aspectRatio: "1",
            }}
          >
            {image ? (
              <BookFlipPreview
                ref={flipRef}
                pages={flipPages}
                onFlip={(e: any) => {
                  setFlipIndex(e.data);
                  handleFlip();
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                Rendering…
              </div>
            )}
          </div>

          {/* NAV */}


          <Button
            variant="outline"
            disabled={flipIndex === 0}
            onClick={() => {
              if (flipIndex === 0) return;
              flipRef.current?.pageFlip()?.flipPrev();

            }}
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Prev
          </Button>

          <Button
            variant="outline"
            disabled={flipIndex >= totalPages - 1}
            onClick={() => {
              if (flipIndex >= totalPages - 1) return;
              flipRef.current?.pageFlip()?.flipNext();

            }}
          >
            Next
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>



          <p className="text-xs text-muted-foreground">
            Visual preview — final export is true 8×8 inches @ 300 DPI
          </p>
        </div>

        {/* 🔥 HIDDEN RENDER TARGETS */}
        <div
          style={{
            position: "fixed",
            left: -9999,
            top: -9999,
            width: PREVIEW_SIZE,
            height: PREVIEW_SIZE,
          }}
        >
          {/* COVER */}
          {/* COVER */}
          <div
            ref={(el) => (hiddenRefs.current["__cover__"] = el)}
            style={{
              width: PREVIEW_SIZE,
              height: PREVIEW_SIZE,
              position: "relative",
              overflow: "hidden",
              background:
                coverLayout === "classic"
                  ? `linear-gradient(135deg, ${selectedColor}, ${selectedColor}dd)`
                  : "#ffffff",
            }}
          >
            {/* Cover Image */}
            {photos[0] && coverLayout !== "classic" && (
              <img
                src={photos[0].image_url}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/placeholder.jpg";
                }}
                loading="lazy"
                crossOrigin="anonymous"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit:
                    coverLayout === "contain" ? "contain" : "cover",
                  zIndex: 1,
                }}
              />
            )}

            {/* Title + Date */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                zIndex: 2,
              }}
            >
              <h1
                style={{
                  color: coverLayout === "classic" ? "white" : "#111",
                  fontSize: 48,
                  fontWeight: "bold",
                  marginBottom: 12,
                }}
              >
                {album.title}
              </h1>

              <p
                style={{
                  color:
                    coverLayout === "classic"
                      ? "rgba(255,255,255,0.8)"
                      : "#555",
                }}
              >
                {albumDate}
              </p>
            </div>
          </div>



          {/* EDITED PAGES */}
          {pages.map((page) => (
            <div
              key={page.page_number}
              ref={(el) =>
                (hiddenRefs.current[String(page.page_number)] = el)
              }
              style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
            >
              <PageThumbnail
                layout={page.layout}
                photos={photos}
                albumBg={album.page_background_color}
              />
            </div>
          ))}



          {/* BRANDING */}
          <div
            ref={(el) => (hiddenRefs.current["__branding__"] = el)}
            style={{
              width: PREVIEW_SIZE,
              height: PREVIEW_SIZE,
              background:
                coverLayout === "classic"
                  ? `linear-gradient(135deg, ${selectedColor}, ${selectedColor}dd)`
                  : selectedColor,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: coverLayout === "classic" ? "white" : "#111",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <h1
                style={{
                  fontSize: 48,
                  fontFamily: "serif",
                  marginBottom: 12,
                }}
              >
                ClickBook
              </h1>
              <p style={{ opacity: 0.8 }}>
                Creating memories that last forever
              </p>
            </div>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
};
