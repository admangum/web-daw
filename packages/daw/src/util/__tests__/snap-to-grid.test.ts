import { describe, expect, it } from "vitest";
import { snapToGrid } from "@/util/snap-to-grid";

// 40px per step at 80px per second makes a step half a second long.
const base = { rectLeft: 10, pixelsPerStep: 40, pixelsPerSecond: 80 };

describe("snapToGrid", () => {
  it("returns 0 for a click within the first half step", () => {
    expect(snapToGrid({ ...base, clientX: 25 })).toBe(0);
  });

  it("returns 0 for a click exactly on the left edge", () => {
    expect(snapToGrid({ ...base, clientX: 10 })).toBe(0);
  });

  it("snaps a click exactly on a step boundary to that step", () => {
    expect(snapToGrid({ ...base, clientX: 50 })).toBe(0.5);
  });

  it("rounds a click in the first half of a step down to its start", () => {
    expect(snapToGrid({ ...base, clientX: 69 })).toBe(0.5);
  });

  it("rounds a click in the second half of a step up to the next step", () => {
    expect(snapToGrid({ ...base, clientX: 71 })).toBe(1);
  });

  it("rounds a click exactly halfway through a step up", () => {
    expect(snapToGrid({ ...base, clientX: 30 })).toBe(0.5);
  });

  it("floors when asked to", () => {
    expect(snapToGrid({ ...base, clientX: 69, snapMethod: "floor" })).toBe(0.5);
    expect(snapToGrid({ ...base, clientX: 91, snapMethod: "floor" })).toBe(1);
  });

  it("measures from rectLeft, not from 0", () => {
    expect(snapToGrid({ ...base, rectLeft: 200, clientX: 290 })).toBe(1);
  });

  it("scales with pixelsPerSecond", () => {
    expect(snapToGrid({ ...base, pixelsPerStep: 40, pixelsPerSecond: 40, clientX: 100 })).toBe(2);
  });

  it("returns a negative offset for a click left of the element", () => {
    expect(snapToGrid({ ...base, clientX: -20 })).toBe(-0.5);
  });

  it("snaps to a step smaller than a beat", () => {
    // A 10px step is 0.125s at 80px per second.
    expect(snapToGrid({ ...base, pixelsPerStep: 10, clientX: 33 })).toBe(0.25);
  });

  it("snaps to a fractional step width", () => {
    // A triplet 1/2 step at 40px per beat is 13.33px wide, so three steps span one beat.
    expect(snapToGrid({ ...base, pixelsPerStep: 40 / 3, clientX: 50 })).toBeCloseTo(0.5);
  });
});
