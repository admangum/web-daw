import { describe, expect, it } from "vitest";
import { getPixels } from "@/hooks/use-pixels";
import { GRID_DIVISIONS } from "@/util/grid-interval";

// Layout is in beats, so bpm never enters into it: 40px per beat => a beat is 40px.
describe("getPixels", () => {
  it("defaults the step to one beat", () => {
    expect(getPixels(40)).toEqual({
      pixelsPerBeat: 40,
      pixelsPerStep: 40,
    });
  });

  it.each(GRID_DIVISIONS)("scales the step by the division %d", (division) => {
    expect(getPixels(40, division.value).pixelsPerStep).toBeCloseTo(40 * division.value);
  });

  it("scales the step by two thirds for triplets", () => {
    expect(getPixels(40, 1 / 2, true).pixelsPerStep).toBeCloseTo(40 / 3);
  });

  it("does not round the step", () => {
    expect(getPixels(40, 1 / 32).pixelsPerStep).toBe(1.25);
  });

  it("does not round the beat width", () => {
    expect(getPixels(37.5).pixelsPerBeat).toBe(37.5);
  });
});
