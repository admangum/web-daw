import { useUIStore } from "@/stores/use-ui-store";
import { getGridIntervalBeats, type GridDivision } from "@/util/grid-interval";

/**
 * Horizontal layout is measured in beats, so it doesn't depend on bpm: changing the tempo never
 * moves clips, sounds or grid lines.
 */
export function getPixels(
  pixelsPerBeat: number,
  gridDivision: GridDivision = 1,
  gridTriplet = false
) {
  // Not rounded: 1/32 and triplet steps are fractional and would drift if rounded.
  const pixelsPerStep = pixelsPerBeat * getGridIntervalBeats(gridDivision, gridTriplet);
  return { pixelsPerBeat, pixelsPerStep };
}

export function usePixels() {
  const pixelsPerBeat = useUIStore((s) => s.pixelsPerBeat);
  const gridDivision = useUIStore((s) => s.gridDivision);
  const gridTriplet = useUIStore((s) => s.gridTriplet);
  return getPixels(pixelsPerBeat, gridDivision, gridTriplet);
}
