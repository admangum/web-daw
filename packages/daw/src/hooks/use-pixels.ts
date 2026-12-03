import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";
import { getGridIntervalBeats, type GridDivision } from "@/util/grid-interval";

export function getPixels(
  pixelsPerSecond: number,
  bpm: number,
  gridDivision: GridDivision = 1,
  gridTriplet = false
) {
  const pixelsPerBeat = Math.round(pixelsPerSecond / (bpm / 60));
  // Not rounded: 1/32 and triplet steps are fractional and would drift if rounded.
  const pixelsPerStep =
    (pixelsPerSecond / (bpm / 60)) * getGridIntervalBeats(gridDivision, gridTriplet);
  return { pixelsPerBeat, pixelsPerStep, pixelsPerSecond };
}

export function usePixels() {
  const bpm = useProjectStore((s) => s.bpm);
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);
  const gridDivision = useUIStore((s) => s.gridDivision);
  const gridTriplet = useUIStore((s) => s.gridTriplet);
  return getPixels(pixelsPerSecond, bpm, gridDivision, gridTriplet);
}
