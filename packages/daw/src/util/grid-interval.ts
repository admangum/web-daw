/** Grid divisions as multiples of one beat, e.g. 1/4 is a quarter of a beat and 4 is four beats. */
export const GRID_DIVISIONS = [
  { label: "1/8", value: 1 / 8 },
  { label: "1/4", value: 1 / 4 },
  { label: "1/2", value: 1 / 2 },
  { label: "1", value: 1 },
  { label: "2", value: 2 },
] as const;

export type GridDivision = (typeof GRID_DIVISIONS)[number]["value"];

/** Length of one grid step in beats. Triplets fit three notes where two would normally go. */
export function getGridIntervalBeats(division: GridDivision, triplet: boolean): number {
  return triplet ? (division * 2) / 3 : division;
}
