import React, { forwardRef } from "react";
import { getSlots } from "@/lib/layoutSlots";
import { getCaptionStyles } from "@/lib/renderCaption";
import {
  buildCssFilter,
  resolveAdjustments,
  DEFAULT_ADJUSTMENTS,
} from "@/utils/filter";

const API_BASE = import.meta.env.VITE_API_BASE || "";

const normalizeImageUrl = (url?: string) => {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_BASE}${url}`;
};

type Props = {
  layout: any;
  photos: any[];
  albumBg?: string;
};

/**
 * ✅ SAME LAYOUT
 * ✅ SAME STYLES
 * ✅ JUST ADD ref SUPPORT
 */
const PageThumbnail = forwardRef<HTMLDivElement, Props>(
  ({ layout, photos, albumBg }, ref) => {
    const photoMap = new Map(photos.map((p) => [p.id, p.image_url]));
    const pageBg = albumBg || "#FFFFFF";
    const caption = getCaptionStyles(layout.caption);
    const slots = getSlots(layout.template);

    return (
      // 🔥 SAME ROOT — just attach ref
      <div ref={ref} className="absolute inset-0 bg-white">
        <div
          className="absolute inset-2 overflow-hidden"
          style={{ backgroundColor: pageBg }}
        >
          {caption && caption.text && (
            <div
              className="absolute left-0 right-0 z-40 pointer-events-none"
              style={{
                top: caption.position === "top" ? 6 : undefined,
                bottom: caption.position === "bottom" ? 6 : undefined,
                textAlign: "center",
              }}
            >
              <span
                style={{
                  color: caption.color,
                  fontFamily: caption.fontFamily,
                  fontSize: caption.fontSize,
                  backgroundColor: `rgba(
                    ${caption.backgroundColor
                      .replace("#", "")
                      .match(/.{2}/g)!
                      .map((x: string) => parseInt(x, 16))
                      .join(",")},
                    ${caption.backgroundOpacity}
                  )`,
                  padding: "4px 10px",
                  borderRadius: caption.borderRadius,
                  display: "inline-block",
                }}
              >
                {caption.text}
              </span>
            </div>
          )}

          <div className="absolute inset-0">
            {slots.map((slot, index) => {
              const item = layout.items[index];
              if (!item) return null;

              const raw = item.imageUrl || photoMap.get(item.photoId);
              const img = raw ? normalizeImageUrl(raw) : null;
              if (!img) return null;

              return (
                <div
                  key={index}
                  className="absolute overflow-hidden"
                  style={{
                    left: `${slot.x * 100}%`,
                    top: `${slot.y * 100}%`,
                    width: `${slot.w * 100}%`,
                    height: `${slot.h * 100}%`,
                  }}
                >
                  <img
                    src={img}
                    crossOrigin="anonymous"
                    loading="lazy"
                    draggable={false}
                    className="absolute"
                    style={{
                      left: "50%",
                      top: "50%",
                      transformOrigin: "center",
                      maxWidth: "none",
                      maxHeight: "none",
                      filter: item.filter
                        ? buildCssFilter(
                            resolveAdjustments(
                              item.filter.preset,
                              item.filter.adjustments ?? DEFAULT_ADJUSTMENTS
                            )
                          )
                        : "none",
                    }}
                    onLoad={(e) => {
                      const image = e.currentTarget;
                      const container = image.parentElement!;
                      const baseScale = Math.max(
                        container.clientWidth / image.naturalWidth,
                        container.clientHeight / image.naturalHeight
                      );

                      const zoom = item.zoom ?? 1;
                      const offsetX = item.offsetX ?? 0;
                      const offsetY = item.offsetY ?? 0;

                      image.style.transform = `
                        translate(-50%, -50%)
                        scale(${baseScale * zoom})
                        translate(${offsetX}%, ${offsetY}%)
                      `;
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }
);

export default React.memo(PageThumbnail);
