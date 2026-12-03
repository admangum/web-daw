import { describe, expect, it } from "vitest";
import { moveClip, type MoveClipOptions } from "../move-clip";

// 120 bpm at 80px/s with a 1-beat grid => a step is 40px, or 0.5s.
const base: Omit<MoveClipOptions, "deltaSeconds"> = {
  startTime: 4,
  duration: 5,
  pixelsPerStep: 40,
  pixelsPerSecond: 80,
  maxEndTime: 60,
};

describe("moveClip", () => {
  it.each([
    ["moves right", 2, 6],
    ["moves left", -2, 2],
    ["snaps to the nearest step (down)", 0.2, 4],
    ["snaps to the nearest step (up)", 0.3, 4.5],
    ["does nothing for a zero delta", 0, 4],
    ["stops at the start of the timeline", -100, 0],
    ["stops when the clip reaches the end of the timeline", 100, 55],
  ])("%s", (_name, deltaSeconds, expected) => {
    expect(moveClip({ ...base, deltaSeconds })).toBe(expected);
  });

  it("keeps the clip on the grid when the end limit falls mid-step", () => {
    expect(moveClip({ ...base, duration: 5.2, deltaSeconds: 100 })).toBe(54.5);
  });

  describe("with a 1/2 beat grid (20px, 0.25s)", () => {
    const half = { ...base, pixelsPerStep: 20 };

    it.each([
      ["snaps down", 0.1, 4],
      ["snaps up", 0.15, 4.25],
      ["keeps the clip on the grid at the end limit", 100, 55],
    ])("%s", (_name, deltaSeconds, expected) => {
      expect(moveClip({ ...half, deltaSeconds })).toBe(expected);
    });
  });

  it("snaps to a fractional (triplet) step", () => {
    // 1/2 beat triplet => 40/3 px, or 1/6s.
    const result = moveClip({ ...base, pixelsPerStep: 40 / 3, deltaSeconds: 0.2 });
    expect(result).toBeCloseTo(4 + 1 / 6);
  });
});
