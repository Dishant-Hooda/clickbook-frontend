import * as fabric from "fabric";
import {
  FilterPreset,
  FilterAdjustments,
  DEFAULT_ADJUSTMENTS,
  FILTER_PRESETS,
} from "@/utils/filter";

/**
 * Convert editor filter data → Fabric.js filters
 * Fabric v6 compatible
 * Runtime-safe, typing intentionally relaxed
 */
export function buildFabricFilters(filter?: {
  preset: FilterPreset;
  adjustments?: Partial<FilterAdjustments>;
}): any[] {
  if (!filter) return [];

  const resolved: FilterAdjustments = {
    ...DEFAULT_ADJUSTMENTS,
    ...FILTER_PRESETS[filter.preset],
    ...(filter.adjustments ?? {}),
  };

  const filters: any[] = [];

  if (resolved.brightness !== 100) {
    filters.push(
      new fabric.filters.Brightness({
        brightness: (resolved.brightness - 100) / 100,
      })
    );
  }

  if (resolved.contrast !== 100) {
    filters.push(
      new fabric.filters.Contrast({
        contrast: (resolved.contrast - 100) / 100,
      })
    );
  }

  if (resolved.saturation !== 100) {
    filters.push(
      new fabric.filters.Saturation({
        saturation: (resolved.saturation - 100) / 100,
      })
    );
  }

  if (resolved.grayscale > 0) {
    filters.push(new fabric.filters.Grayscale());
  }

  if (resolved.sepia > 0) {
    filters.push(new fabric.filters.Sepia());
  }

  if (resolved.hue !== 0) {
    filters.push(
      new fabric.filters.HueRotation({
        rotation: (resolved.hue * Math.PI) / 180,
      })
    );
  }

  return filters;
}
