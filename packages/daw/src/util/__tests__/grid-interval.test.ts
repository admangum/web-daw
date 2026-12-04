import { describe, expect, it } from "vitest";
import { getGridIntervalBeats, GRID_DIVISIONS } from "@/util/grid-interval";

const gridDivisionValues = GRID_DIVISIONS.map((d) => d.value);

describe("getGridIntervalBeats", () => {
  it("supports 1/32 through 4 beats", () => {
    expect([...gridDivisionValues]).toEqual([1 / 8, 1 / 4, 1 / 2, 1, 2]);
  });

  it.each(gridDivisionValues)("returns the division itself for %d without triplets", (division) => {
    expect(getGridIntervalBeats(division, false)).toBe(division);
  });

  it.each(gridDivisionValues)(
    "returns two thirds of the division for %d with triplets",
    (division) => {
      expect(getGridIntervalBeats(division, true)).toBeCloseTo((division * 2) / 3);
    }
  );

  it("fits three triplet steps in place of two regular steps", () => {
    expect(getGridIntervalBeats(1 / 2, true) * 3).toBeCloseTo(1);
  });
});
