import { Canvas as FabricCanvas, Image as FabricImage, Rect } from "fabric";
import { getSlots } from "@/lib/layoutSlots";
import { buildFabricFilters } from "@/lib/fabricFilters";
import { resolveItemImageUrl } from "@/lib/resolveItemImageUrl";
import { renderFabricCaption } from "@/lib/renderFabricCaption";

export async function renderPageForPrint(
  layout: any,
  photos: any[],
  pageIndex: number,
  albumBg: string // 🔥 REQUIRED
): Promise<Blob> {



  const SIZE = 2400;

  const canvasEl = document.createElement("canvas");
  canvasEl.width = SIZE;
  canvasEl.height = SIZE;

  const canvas = new FabricCanvas(canvasEl, {
    width: SIZE,
    height: SIZE,
    enableRetinaScaling: false,
  });

  // 🔥 REAL BACKGROUND — MATCHES PageThumbnail
  canvas.add(
    new Rect({
      left: 0,
      top: 0,
      width: SIZE,
      height: SIZE,
      fill: albumBg, // ✅ GUARANTEED COLOR
      selectable: false,
      evented: false,
    })
  );

  const slots = getSlots(layout.template);

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const item = layout.items[i];
    if (!item) continue;

    const src = resolveItemImageUrl(item, photos, pageIndex);
    if (!src) continue;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    await img.decode();

    const slotX = SIZE * slot.x;
    const slotY = SIZE * slot.y;
    const slotW = SIZE * slot.w;
    const slotH = SIZE * slot.h;

    const baseScale = Math.max(
      slotW / img.width,
      slotH / img.height
    );

    const zoom = item.zoom ?? 1;
    const offsetX = item.offsetX ?? 0;
    const offsetY = item.offsetY ?? 0;

    const scale = baseScale * zoom;

    const fabricImg = new FabricImage(img, {
      originX: "center",
      originY: "center",
      left: slotX + slotW / 2,
      top: slotY + slotH / 2,
      scaleX: scale,
      scaleY: scale,
      selectable: false,
      evented: false,
    });

    fabricImg.filters = buildFabricFilters(item.filter);
    canvas.add(fabricImg);
    await fabricImg.applyFilters();

    const renderedW = img.width * scale;
    const renderedH = img.height * scale;

    fabricImg.set({
      left: slotX + slotW / 2 + (offsetX / 100) * renderedW,
      top: slotY + slotH / 2 + (offsetY / 100) * renderedH,
    });

    fabricImg.clipPath = new Rect({
      left: slotX,
      top: slotY,
      width: slotW,
      height: slotH,
      absolutePositioned: true,
    });
  }

  if (layout?.caption) {
    renderFabricCaption(canvas, layout.caption, SIZE);
  }

  canvas.renderAll();

  return new Promise((resolve) => {
    canvasEl.toBlob((blob) => {
      canvas.dispose();
      resolve(blob!);
    }, "image/png", 1);
  });
}
