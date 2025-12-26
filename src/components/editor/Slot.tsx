import { Image as ImageIcon } from "lucide-react";
import SlotImage from "./SlotImage";
import PrintGuides from "./PrintGuides";
import { FilterPreset, FilterAdjustments } from "../../utils/filter";

type SlotProps = {
  slotId: string;
  item: {
    photoId: number | null;
    imageUrl?: string;
    zoom: number;
    offsetX: number;
    offsetY: number;
    filter: {
      preset: FilterPreset;
      adjustments: FilterAdjustments;
    };
  };
  isActive: boolean;
  showGuides: boolean;
  snapX?: boolean;   // ✅ NEW
  snapY?: boolean;   // ✅ NEW
  onSelect: () => void;
  onMove: (dx: number, dy: number) => void;
};

export default function Slot({
  slotId,
  item,
  isActive,
  onSelect,
  onMove,
  showGuides,
  snapX = false,
  snapY = false,
}: SlotProps) {
  return (
    <div
      className={`relative w-full h-full overflow-hidden cursor-pointer ${
        isActive ? "ring-2 ring-primary/40" : ""
      }`}
      onClick={onSelect}
    >
      {item.photoId && item.imageUrl ? (
        <div className="relative w-full h-full overflow-hidden">

          {/* 🌸 SNAP LINES (slot-relative) */}
          {isActive && snapX && (
            <div className="absolute inset-y-0 left-1/2 w-px bg-pink-500 pointer-events-none z-40" />
          )}

          {isActive && snapY && (
            <div className="absolute inset-x-0 top-1/2 h-px bg-pink-500 pointer-events-none z-40" />
          )}

          {/* IMAGE */}
          <SlotImage
            src={item.imageUrl}
            zoom={item.zoom}
            offsetX={item.offsetX}
            offsetY={item.offsetY}
            filter={item.filter}
            onMove={onMove}
          />

          {/* 🖨 PRINT GUIDES */}
          {isActive && showGuides && (
            <PrintGuides bleedPct={4} safePct={10} />
          )}

          {/* DRAG HINT */}
          {isActive && (
            <div className="absolute bottom-2 right-2 z-30 text-[10px] bg-black/50 text-white px-2 py-1 rounded pointer-events-none">
              Drag to move
            </div>
          )}
        </div>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-xs text-muted-foreground">
          <ImageIcon className="h-6 w-6 mb-1" />
          Tap a photo
        </div>
      )}
    </div>
  );
}
