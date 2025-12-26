// utils/applySoftSnap.ts

const SNAP_THRESHOLD = 3;   // how close before snapping (%)
const SNAP_STRENGTH = 0.4;  // softness (0–1)

export function applySoftSnap(
  value: number,
  isAltPressed: boolean
): { value: number; snapped: boolean } {
  if (isAltPressed) {
    return { value, snapped: false };
  }

  if (Math.abs(value) < SNAP_THRESHOLD) {
    const snappedValue = value * (1 - SNAP_STRENGTH);
    return { value: snappedValue, snapped: true };
  }

  return { value, snapped: false };
}
