import { useEffect, useRef, useState, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PageThumbnail from "@/components/PageThumbnail";
import { domNodeToImage } from "@/lib/domToImage";
import { BookFlipPreview } from "./BookFlipPreview";

const PREVIEW_SIZE = 800;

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

const waitForImages = (el: HTMLElement): Promise<void> => {
  const imgs = Array.from(el.querySelectorAll("img"));
  const incomplete = imgs.filter((img) => !img.complete || img.naturalWidth === 0);
  if (incomplete.length === 0) return Promise.resolve();
  return Promise.all(
    incomplete.map(
      (img) =>
        new Promise<void>((resolve) => {
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        })
    )
  ).then(() => void 0);
};

// Placeholder gray page image (tiny base64 gray square)
const LOADING_PLACEHOLDER =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/+F9PQAI9gNhFS4KNAAAAABJRU5ErkJggg==";

export const BookPreview = ({
  isOpen,
  onClose,
  album,
  pages,
  photos,
}: BookPreviewProps) => {
  const [rendered, setRendered] = useState<Record<string, string>>({});
  const [renderProgress, setRenderProgress] = useState(0);
  const [totalToRender, setTotalToRender] = useState(0);
  const [flipIndex, setFlipIndex] = useState(0);
  // Track which keys are fully done
  const [doneKeys, setDoneKeys] = useState<Set<string>>(new Set());

  const hiddenRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const flipRef = useRef<any>(null);

  const albumConfig = (() => {
    try { return album.description ? JSON.parse(album.description) : {}; }
    catch { return {}; }
  })();

  const coverLayout = albumConfig.coverLayout || "classic";
  const selectedColor = COLOR_MAP[albumConfig.color] || "#1E40AF";
  const albumDate = albumConfig.date || new Date().toISOString().split("T")[0];

  const coverPage = pages.find((p) => p.page_number === 0);
  const coverItem = coverPage?.layout?.items?.[0];
  const API_BASE = import.meta.env?.VITE_API_BASE || "";
  const normalizeCoverUrl = (url?: string) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${API_BASE}${url}`;
  };
  const coverImageUrl = coverItem?.imageUrl
    || photos.find((p) => p.id === coverItem?.photoId)?.image_url
    || null;
  const coverImageSrc = coverImageUrl ? normalizeCoverUrl(coverImageUrl) : null;

  const handleFlip = () => {
    const audio = new Audio("/sounds/page-turn.mp3");
    audio.volume = 0.6;
    audio.play().catch(() => {});
    if (navigator.vibrate) navigator.vibrate(12);
  };

  const innerPages = useMemo(() =>
    pages
      .filter((p) => p.page_number !== 0)
      .sort((a, b) => a.page_number - b.page_number),
    [pages]
  );

  const previewPages: PreviewItem[] = useMemo(() => [
    { type: "cover" },
    ...pages.map((p): PreviewItem => ({ type: "page", page: p })),
    { type: "branding" },
  ], [pages]);

  // flipPages uses rendered images, falls back to placeholder so the book
  // shows immediately and pages "pop in" as they finish rendering
  const flipPages = useMemo(() => {
    const out: string[] = [];

    out.push(rendered["__cover__"] ?? LOADING_PLACEHOLDER);

    if (innerPages.length % 2 !== 0) {
      out.push("BLANK");
    }

    for (const p of innerPages) {
      out.push(rendered[String(p.page_number)] ?? LOADING_PLACEHOLDER);
    }

    out.push(rendered["__branding__"] ?? LOADING_PLACEHOLDER);

    return out;
  }, [rendered, innerPages]);

  const totalLeaves = flipPages.length;

  // Are all pages done?
  const isFullyRendered = totalToRender > 0 && renderProgress >= totalToRender;

  /**
   * Progressive render — each page fires setRendered as soon as it's ready
   * so the flipbook updates page by page rather than all-or-nothing
   */
  useEffect(() => {
    if (!isOpen) return;

    setRendered({});
    setDoneKeys(new Set());
    setRenderProgress(0);
    setFlipIndex(0);

    const run = async () => {
      // Let React mount all hidden divs
      await new Promise((r) => setTimeout(r, 100));

      const entries = previewPages.map((item) => {
        const key =
          item.type === "cover"
            ? "__cover__"
            : item.type === "branding"
            ? "__branding__"
            : String((item as any).page.page_number);
        return { key, ref: hiddenRefs.current[key] };
      }).filter((e) => !!e.ref);

      setTotalToRender(entries.length);

      // Render each page independently and update state as soon as it's ready
      entries.forEach(async ({ key, ref }) => {
        try {
          await waitForImages(ref!);
          // Small buffer for onLoad transforms (zoom/scale)
          await new Promise((r) => setTimeout(r, 40));
          const img = await domNodeToImage(ref!, PREVIEW_SIZE);

          // Update just this one page
          setRendered((prev) => ({ ...prev, [key]: img }));
          setRenderProgress((prev) => prev + 1);
          setDoneKeys((prev) => new Set(prev).add(key));
        } catch (e) {
          console.error(`Failed to render "${key}":`, e);
          setRenderProgress((prev) => prev + 1);
        }
      });
    };

    run();
  }, [isOpen, previewPages]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[98vw] w-full sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-bold">
            Book Preview
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-6">

          {/* Progress bar — shows while rendering, disappears when done */}
          {!isFullyRendered && totalToRender > 0 && (
            <div className="w-full max-w-[760px] space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Rendering pages…</span>
                <span>{renderProgress} / {totalToRender}</span>
              </div>
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300 rounded-full"
                  style={{
                    width: `${totalToRender > 0 ? (renderProgress / totalToRender) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Book — shows immediately, pages pop in as they render */}
          <div
            className="bg-white shadow-xl border rounded-none overflow-hidden flex items-center justify-center"
            style={{
              width: "100%",
              maxWidth: "760px",
              aspectRatio: "2 / 1",
            }}
          >
            {totalToRender === 0 ? (
              // Initial mount — not yet started
              <div className="flex flex-col items-center gap-3 text-muted-foreground">
                <svg
                  className="animate-spin h-8 w-8 text-primary"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                <p className="text-sm font-medium">Preparing preview…</p>
              </div>
            ) : (
              <BookFlipPreview
                ref={flipRef}
                pages={flipPages}
                onFlip={(e: any) => {
                  setFlipIndex(e.data);
                  handleFlip();
                }}
              />
            )}
          </div>

          {/* NAV */}
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              disabled={totalToRender === 0 || flipIndex === 0}
              onClick={() => flipRef.current?.pageFlip()?.flipPrev()}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Prev
            </Button>

            <span className="text-sm text-muted-foreground">
              {flipIndex === 0
                ? "Cover"
                : flipIndex >= totalLeaves - 1
                ? "Back Cover"
                : `Spread ${Math.ceil(flipIndex / 2)} of ${Math.ceil(
                    (totalLeaves - 2) / 2
                  )}`}
            </span>

            <Button
              variant="outline"
              disabled={totalToRender === 0 || flipIndex >= totalLeaves - 1}
              onClick={() => flipRef.current?.pageFlip()?.flipNext()}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Visual preview — final export is true 8×8 inches @ 300 DPI
          </p>
        </div>

        {/* HIDDEN RENDER TARGETS */}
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
            {coverImageSrc && coverLayout !== "classic" && (
              <img
                src={coverImageSrc}
                crossOrigin="anonymous"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: coverLayout === "contain" ? "contain" : "cover",
                  zIndex: 1,
                }}
              />
            )}
            {coverImageSrc && coverLayout === "classic" && (
              <img
                src={coverImageSrc}
                crossOrigin="anonymous"
                style={{
                  position: "absolute",
                  bottom: 60,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: "70%",
                  height: "55%",
                  objectFit: "cover",
                  zIndex: 1,
                  boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
                }}
              />
            )}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: coverLayout === "classic" ? "flex-start" : "center",
                paddingTop: coverLayout === "classic" ? 60 : 0,
                textAlign: "center",
                zIndex: 2,
              }}
            >
              <h1 style={{
                color: coverLayout === "classic" ? "white" : "#111",
                fontSize: 48,
                fontWeight: "bold",
                marginBottom: 12,
                padding: "0 40px",
              }}>
                {album.title}
              </h1>
              <p style={{ color: coverLayout === "classic" ? "rgba(255,255,255,0.8)" : "#555" }}>
                {albumDate}
              </p>
            </div>
          </div>

          {/* INNER PAGES */}
          {pages.map((page) => (
            <div
              key={page.page_number}
              ref={(el) => (hiddenRefs.current[String(page.page_number)] = el)}
              style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE, position: "relative" }}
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
              background: `linear-gradient(135deg, ${selectedColor}, ${selectedColor}dd)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
            }}
          >
            <div style={{ textAlign: "center" }}>
              <h1 style={{ fontSize: 48, fontFamily: "serif", marginBottom: 12 }}>ClickBook</h1>
              <p style={{ opacity: 0.8 }}>Creating memories that last forever</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};