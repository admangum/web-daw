import { describe, expect, it } from "vitest";
import { resizeClip, type ResizeClipOptions } from "../resize-clip";

// All times are in beats. 40px per beat with a 1-beat grid => a step is 40px, or 1 beat.
const base: Omit<ResizeClipOptions, "edge" | "deltaBeats"> = {
  startTime: 4,
  duration: 5,
  pixelsPerStep: 40,
  pixelsPerBeat: 40,
  maxEndTime: 60,
};

describe("resizeClip", () => {
  describe("right edge", () => {
    it.each([
      ["grows", 2, 7],
      ["shrinks", -2, 3],
      ["snaps to the nearest step (down)", 0.2, 5],
      ["snaps to the nearest step (up)", 0.6, 6],
      ["does nothing for a zero delta", 0, 5],
      ["stops at the minimum width", -10, 1],
      ["stops at the end of the timeline", 100, 56],
    ])("%s", (_name, deltaBeats, duration) => {
      expect(resizeClip({ ...base, edge: "right", deltaBeats })).toEqual({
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
      ["snaps to the nearest step (up)", 0.6, 5, 4],
      ["does nothing for a zero delta", 0, 4, 5],
      ["stops at the minimum width", 100, 8, 1],
      ["stops at the start of the timeline", -100, 0, 9],
    ])("%s", (_name, deltaBeats, startTime, duration) => {
      expect(resizeClip({ ...base, edge: "left", deltaBeats })).toEqual({ startTime, duration });
    });

    it("keeps the right edge fixed", () => {
      const result = resizeClip({ ...base, edge: "left", deltaBeats: 1.5 });
      expect(result.startTime + result.duration).toBe(9);
    });
  });

  describe("with a 1/2 beat grid (20px, 0.5 beat)", () => {
    const half = { ...base, pixelsPerStep: 20 };

    it("snaps the right edge to the finer grid", () => {
      expect(resizeClip({ ...half, edge: "right", deltaBeats: 0.3 })).toEqual({
        startTime: 4,
        duration: 5.5,
      });
    });

    it("uses one step as the minimum width", () => {
      expect(resizeClip({ ...half, edge: "right", deltaBeats: -10 })).toEqual({
        startTime: 4,
        duration: 0.5,
      });
    });
  });
});
