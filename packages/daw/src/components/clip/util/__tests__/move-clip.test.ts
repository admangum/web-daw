import { describe, expect, it } from "vitest";
import { moveClip, type MoveClipOptions } from "../move-clip";

// All times are in beats. 40px per beat with a 1-beat grid => a step is 40px, or 1 beat.
const base: Omit<MoveClipOptions, "deltaBeats"> = {
  startTime: 4,
  duration: 5,
  pixelsPerStep: 40,
  pixelsPerBeat: 40,
  maxEndTime: 60,
};

describe("moveClip", () => {
  it.each([
    ["moves right", 2, 6],
    ["moves left", -2, 2],
    ["snaps to the nearest step (down)", 0.2, 4],
    ["snaps to the nearest step (up)", 0.6, 5],
    ["does nothing for a zero delta", 0, 4],
    ["stops at the start of the timeline", -100, 0],
    ["stops when the clip reaches the end of the timeline", 100, 55],
  ])("%s", (_name, deltaBeats, expected) => {
    expect(moveClip({ ...base, deltaBeats })).toBe(expected);
  });

  it("keeps the clip on the grid when the end limit falls mid-step", () => {
    expect(moveClip({ ...base, duration: 5.2, deltaBeats: 100 })).toBe(54);
  });

  describe("with a 1/2 beat grid (20px, 0.5 beat)", () => {
    const half = { ...base, pixelsPerStep: 20 };

    it.each([
      ["snaps down", 0.2, 4],
      ["snaps up", 0.3, 4.5],
      ["keeps the clip on the grid at the end limit", 100, 55],
    ])("%s", (_name, deltaBeats, expected) => {
      expect(moveClip({ ...half, deltaBeats })).toBe(expected);
    });
  });

  it("snaps to a fractional (triplet) step", () => {
    // 1/2 beat triplet => 40/3 px, or 1/3 beat.
    const result = moveClip({ ...base, pixelsPerStep: 40 / 3, deltaBeats: 0.4 });
    expect(result).toBeCloseTo(4 + 1 / 3);
  });

  it("is independent of tempo: only beats and pixels matter", () => {
    // The same drag gives the same result whatever the bpm; bpm isn't an input.
    expect(moveClip({ ...base, deltaBeats: 2 })).toBe(6);
  });
});
