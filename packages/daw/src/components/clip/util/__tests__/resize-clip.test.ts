import { describe, expect, it } from "vitest";
import { resizeClip, type ResizeClipOptions } from "../resize-clip";

// 120 bpm at 80px/s with a 1-beat grid => a step is 40px, or 0.5s.
const base: Omit<ResizeClipOptions, "edge" | "deltaSeconds"> = {
  startTime: 4,
  duration: 5,
  pixelsPerStep: 40,
  pixelsPerSecond: 80,
  maxEndTime: 60,
};

describe("resizeClip", () => {
  describe("right edge", () => {
    it.each([
      ["grows", 2, 7],
      ["shrinks", -2, 3],
      ["snaps to the nearest step (down)", 0.2, 5],
      ["snaps to the nearest step (up)", 0.3, 5.5],
      ["does nothing for a zero delta", 0, 5],
      ["stops at the minimum width", -10, 0.5],
      ["stops at the end of the timeline", 100, 56],
    ])("%s", (_name, deltaSeconds, duration) => {
      expect(resizeClip({ ...base, edge: "right", deltaSeconds })).toEqual({
        startTime: 4,
        duration,
      });
    });
  });

  describe("left edge", () => {
    it.each([
      ["shrinks from the left", 2, 6, 3],
      ["grows to the left", -2, 2, 7],
      ["snaps to the nearest step (down)", 0.2, 4, 5],
      ["snaps to the nearest step (up)", 0.3, 4.5, 4.5],
      ["does nothing for a zero delta", 0, 4, 5],
      ["stops at the minimum width", 100, 8.5, 0.5],
      ["stops at the start of the timeline", -100, 0, 9],
    ])("%s", (_name, deltaSeconds, startTime, duration) => {
      expect(resizeClip({ ...base, edge: "left", deltaSeconds })).toEqual({ startTime, duration });
    });

    it("keeps the right edge fixed", () => {
      const result = resizeClip({ ...base, edge: "left", deltaSeconds: 1.5 });
      expect(result.startTime + result.duration).toBe(9);
    });
  });

  describe("with a 1/2 beat grid (20px, 0.25s)", () => {
    const half = { ...base, pixelsPerStep: 20 };

    it("snaps the right edge to the finer grid", () => {
      expect(resizeClip({ ...half, edge: "right", deltaSeconds: 0.15 })).toEqual({
        startTime: 4,
        duration: 5.25,
      });
    });

    it("uses one step as the minimum width", () => {
      expect(resizeClip({ ...half, edge: "right", deltaSeconds: -10 })).toEqual({
        startTime: 4,
        duration: 0.25,
      });
    });
  });
});
