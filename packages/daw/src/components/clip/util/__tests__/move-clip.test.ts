import { describe, expect, it } from "vitest";
import { moveClip, type MoveClipOptions } from "../move-clip";

// 120 bpm at 80px/s => a beat is 40px, or 0.5s.
const base: Omit<MoveClipOptions, "deltaSeconds"> = {
  startTime: 4,
  duration: 5,
  pixelsPerBeat: 40,
  pixelsPerSecond: 80,
  maxEndTime: 60,
};

describe("moveClip", () => {
  it.each([
    ["moves right", 2, 6],
    ["moves left", -2, 2],
    ["snaps to the nearest beat (down)", 0.2, 4],
    ["snaps to the nearest beat (up)", 0.3, 4.5],
    ["does nothing for a zero delta", 0, 4],
    ["stops at the start of the timeline", -100, 0],
    ["stops when the clip reaches the end of the timeline", 100, 55],
  ])("%s", (_name, deltaSeconds, expected) => {
    expect(moveClip({ ...base, deltaSeconds })).toBe(expected);
  });

  it("keeps the clip on a beat when the end limit falls mid-beat", () => {
    expect(moveClip({ ...base, duration: 5.2, deltaSeconds: 100 })).toBe(54.5);
  });
});
