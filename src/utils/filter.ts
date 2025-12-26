// filters.ts

export type FilterPreset =
  | "none"
  | "grayscale"
  | "high-contrast"
  | "vibrant"
  | "warm"
  | "cool"
  | "soft"
  | "dramatic";


export type FilterAdjustments = {
  brightness: number; // %
  contrast: number;   // %
  saturation: number; // %
  grayscale: number;  // %
  sepia: number;      // %
  hue: number;        // deg
};

export const DEFAULT_ADJUSTMENTS: FilterAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  sepia: 0,
  hue: 0,
};

export const FILTER_PRESETS: Record<
  FilterPreset,
  Partial<FilterAdjustments>
> = {
  none: {},

  grayscale: {
    grayscale: 100,
  },

  "high-contrast": {
    contrast: 130,
  },

  vibrant: {
    saturation: 140,
    contrast: 110,
  },

  warm: {
    sepia: 12,
    saturation: 115,
    brightness: 102,
  },

  cool: {
    hue: -8,
    saturation: 105,
  },

  soft: {
    contrast: 95,
    brightness: 105,
    saturation: 95,
  },

  dramatic: {
    contrast: 120,
    brightness: 90,
    saturation: 110,
  },
};


export function buildCssFilter(
  adjustments: FilterAdjustments
): string {
  return `
    brightness(${adjustments.brightness}%)
    contrast(${adjustments.contrast}%)
    saturate(${adjustments.saturation}%)
    grayscale(${adjustments.grayscale}%)
    sepia(${adjustments.sepia}%)
    hue-rotate(${adjustments.hue}deg)
  `;
}

export function resolveAdjustments(
  preset: FilterPreset,
  adjustments: FilterAdjustments
): FilterAdjustments {
  return {
    ...DEFAULT_ADJUSTMENTS,
    ...FILTER_PRESETS[preset],
    ...adjustments,
  };
}

