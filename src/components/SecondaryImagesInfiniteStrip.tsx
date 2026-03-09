import { useEffect, useMemo, useRef, useState, useId } from "react";

type SecondaryImage = {
  id: number;
  title: string;
  caption?: string;
  image: string;       // full URL from API
  // other fields ignored
};

interface Props {
  /** API that returns an array of SecondaryImage */
  apiUrl?: string;
  /** Height of the strip (e.g. 160, 220). Default 200px */
  height?: number;
  /** Animation duration in seconds for one full cycle. Default 30 */
  speedSec?: number;
  /** Optional className for outer wrapper */
  className?: string;
  /** Gap between slides in px (default 16) */
  gap?: number;
  /** Show captions overlay on each image (default: false) */
  showCaptions?: boolean;
  /** Roundness (Tailwind radius classes). Default: rounded-xl */
  radiusClassName?: string;
}

const DEFAULT_API =
  import.meta.env.VITE_SECONDARY_IMAGES_API ||
  "https://admin.clickbook.world/api/secondary-images/?active=1&homepage=1&current=1";

export default function SecondaryImagesInfiniteStrip({
  apiUrl = DEFAULT_API,
  height = 400,
  speedSec = 30,
  className = "",
  gap = 16,
  showCaptions = false,
  radiusClassName = "rounded-xl",
}: Props) {
  const [items, setItems] = useState<SecondaryImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  // unique keyframe name so multiple strips on a page don't clash
  const animName = `scrollX_${useId().replace(/[:]/g, "_")}`;

  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const res = await fetch(apiUrl, {
          signal: ctrl.signal,
          headers: { Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: SecondaryImage[] = await res.json();
        // keep only items with an image url
        const cleaned = (data || []).filter((d) => !!d.image);
        setItems(cleaned);
      } catch (e: any) {
        if (e.name !== "AbortError")
          setErr(e?.message || "Failed to load images");
      } finally {
        setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [apiUrl]);

  // Duplicate the list so we can seamless-loop with translateX(-50%)
  const track = useMemo(() => {
    if (!items.length) return [];
    // if only one image, duplicate several times so it still scrolls
    const base = items.length === 1 ? Array(6).fill(items[0]) : items;
    return [...base, ...base];
  }, [items]);

  if (loading) {
    return (
      <div
        className={`w-full overflow-hidden ${radiusClassName} bg-muted/40`}
        style={{ height }}
      >
        <div className="w-full h-full flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  if (err || !items.length) {
    return null; // or render a small placeholder
  }

  return (
    <div className={`relative w-full overflow-hidden mt-4 ${className}`} style={{ height }}>
      {/* Keyframes (scopes to this instance) */}
      <style>{`
        @keyframes ${animName} {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>

      {/* Gradient edges (optional nice fade) */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-background to-transparent" />

      {/* Track: two copies side-by-side, moving left infinitely */}
      <div
        className="flex items-stretch"
        style={{
          width: "200%", // two copies
          animation: `${animName} ${speedSec}s linear infinite`,
        }}
      >
        {/* First copy */}
        <SlideRow
          items={track.slice(0, track.length / 2)}
          gap={gap}
          radiusClassName={radiusClassName}
          showCaptions={showCaptions}
          height={height}
        />
        {/* Second copy (identical) */}
        <SlideRow
          items={track.slice(track.length / 2)}
          gap={gap}
          radiusClassName={radiusClassName}
          showCaptions={showCaptions}
          height={height}
        />
      </div>

      {/* Pause-on-hover (optional): apply group + [animation-play-state] */}
      <div className="absolute inset-0 group pointer-events-none" />
      <style>{`
        .group:hover + div, .group:hover ~ div { }
      `}</style>
    </div>
  );
}

function SlideRow({
  items,
  gap,
  radiusClassName,
  showCaptions,
  height,
}: {
  items: SecondaryImage[];
  gap: number;
  radiusClassName: string;
  showCaptions: boolean;
  height: number;
}) {
  return (
    <div
      className="flex items-center"
      style={{
        gap,
        width: "50%", // two rows together make 200% above
        paddingRight: gap, // nice spacing at seam
      }}
    >
      {items.map((it, idx) => (
        <figure
          key={`${it.id}-${idx}`}
          className={`relative overflow-hidden flex-shrink-0 ${radiusClassName} `}
          style={{
            height: height - 8, // account for border/padding tiny bit
            width: Math.round((height - 8) * (4 / 3)), // 4:3 card; tweak if needed
            pointerEvents: "none", // <-- non-openable, non-clickable
          }}
          aria-label={it.title}
        >
          <img
            src={it.image}
            alt={it.title}
            loading="lazy"
            crossOrigin="anonymous"
            className="w-full h-full object-cover transform scale-110 pointer-events-none select-none"
            draggable={false}
          />
          {showCaptions && (it.title || it.caption) ? (
            <figcaption className="absolute inset-x-0 bottom-0 p-2 text-xs text-white bg-gradient-to-t from-black/60 via-black/10 to-transparent">
              <div className="font-medium line-clamp-1">{it.title}</div>
              {it.caption ? (
                <div className="opacity-90 line-clamp-1">{it.caption}</div>
              ) : null}
            </figcaption>
          ) : null}
        </figure>
      ))}
    </div>
  );
}
