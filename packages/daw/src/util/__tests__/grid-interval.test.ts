import { describe, expect, it } from "vitest";
import { getGridIntervalBeats, GRID_DIVISIONS } from "@/util/grid-interval";

describe("getGridIntervalBeats", () => {
  it("supports 1/32 through 4 beats", () => {
    expect([...GRID_DIVISIONS]).toEqual([1 / 32, 1 / 16, 1 / 8, 1 / 4, 1 / 2, 1, 2, 4]);
  });

  it.each(GRID_DIVISIONS)("returns the division itself for %d without triplets", (division) => {
    expect(getGridIntervalBeats(division, false)).toBe(division);
  });

  it.each(GRID_DIVISIONS)("returns two thirds of the division for %d with triplets", (division) => {
    expect(getGridIntervalBeats(division, true)).toBeCloseTo((division * 2) / 3);
  });

  it("fits three triplet steps in place of two regular steps", () => {
    expect(getGridIntervalBeats(1 / 2, true) * 3).toBeCloseTo(1);
  });
});
