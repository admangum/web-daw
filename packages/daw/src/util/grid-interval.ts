/** Grid divisions as multiples of one beat, e.g. 1/4 is a quarter of a beat and 4 is four beats. */
export const GRID_DIVISIONS = [1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4] as const;

export type GridDivision = (typeof GRID_DIVISIONS)[number];

/** Length of one grid step in beats. Triplets fit three notes where two would normally go. */
export function getGridIntervalBeats(division: GridDivision, triplet: boolean): number {
  return triplet ? (division * 2) / 3 : division;
}
