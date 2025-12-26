import { Canvas, Text, Rect } from "fabric";
import { getCaptionStyles } from "@/lib/renderCaption";

export function renderFabricCaption(
  canvas: Canvas,
  captionRaw: any,
  SIZE: number
) {
  const caption = getCaptionStyles(captionRaw);
  if (!caption || !caption.text?.trim()) return;

  const scale = SIZE / 600;

  const paddingX = 10 * scale;
  const paddingY = 4 * scale;
  const edgeOffset = 6 * scale;

  // ---------- TEXT ----------
  const text = new Text(caption.text, {
    fill: caption.color,
    fontFamily: caption.fontFamily,
    fontSize: caption.fontSize * scale,
    originX: "center",
    originY: "center",
    selectable: false,
    evented: false,
  });

  text.left = SIZE / 2;
  text.top =
    caption.position === "top"
      ? edgeOffset + text.height! / 2
      : SIZE - edgeOffset - text.height! / 2;

  text.initDimensions();

  // ---------- BACKGROUND ----------
  const bgWidth = text.width! + paddingX * 2;
  const bgHeight = text.height! + paddingY * 2;

  const bg = new Rect({
    left: text.left! - bgWidth / 2,
    top: text.top! - bgHeight / 2,
    width: bgWidth,
    height: bgHeight,
    rx:
      caption.borderRadius >= 999
        ? bgHeight / 2
        : caption.borderRadius * scale,
    ry:
      caption.borderRadius >= 999
        ? bgHeight / 2
        : caption.borderRadius * scale,
    fill: caption.backgroundColor,
    opacity: caption.backgroundOpacity,
    selectable: false,
    evented: false,
  });

  // 🔥 ORDER IS EVERYTHING
  canvas.add(bg);
  canvas.add(text);
}
