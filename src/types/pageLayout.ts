import { FilterPreset, FilterAdjustments } from "@/utils/filter";

export type LayoutItem = {
  slotId: string;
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

export type CaptionStyle = {
  font: "serif" | "sans" | "handwritten";
  color: string;
  size: "sm" | "md" | "lg";

  bgColor?: string;             // NEW
  bgOpacity?: number;           // NEW (0–100)
  shape?: "pill" | "rounded" | "square"; // NEW
};

export type PageLayout = {
  template:
    | "single"
    | "two-vertical"
    | "two-horizontal"
    | "three-grid"
    | "four-grid";

  items: LayoutItem[];

  caption?: {
    text: string;
    position: "top" | "bottom";
    style: CaptionStyle;
  };
};
