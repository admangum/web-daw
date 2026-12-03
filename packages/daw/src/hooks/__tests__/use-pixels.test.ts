import { describe, expect, it } from "vitest";
import { getPixels } from "@/hooks/use-pixels";
import { GRID_DIVISIONS } from "@/util/grid-interval";

// 120 bpm at 80px/s => a beat is 40px.
describe("getPixels", () => {
  it("defaults the step to one beat", () => {
    expect(getPixels(80, 120)).toEqual({
      pixelsPerBeat: 40,
      pixelsPerStep: 40,
      pixelsPerSecond: 80,
    });
  });

  it.each(GRID_DIVISIONS)("scales the step by the division %d", (division) => {
    expect(getPixels(80, 120, division).pixelsPerStep).toBeCloseTo(40 * division);
  });

  it("scales the step by two thirds for triplets", () => {
    expect(getPixels(80, 120, 1 / 2, true).pixelsPerStep).toBeCloseTo(40 / 3);
  });

  it("does not round the step", () => {
    expect(getPixels(80, 120, 1 / 32).pixelsPerStep).toBe(1.25);
  });
});
