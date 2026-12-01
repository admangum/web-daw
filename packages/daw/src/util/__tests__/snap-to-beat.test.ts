import { describe, expect, it } from "vitest";
import { snapToBeat } from "@/util/snap-to-beat";

// 40px per beat at 80px per second makes a beat half a second long.
const base = { rectLeft: 10, pixelsPerBeat: 40, pixelsPerSecond: 80 };

describe("snapToBeat", () => {
  it("returns 0 for a click within the first half beat", () => {
    expect(snapToBeat({ ...base, clientX: 25 })).toBe(0);
  });

  it("returns 0 for a click exactly on the left edge", () => {
    expect(snapToBeat({ ...base, clientX: 10 })).toBe(0);
  });

  it("snaps a click exactly on a beat boundary to that beat", () => {
    expect(snapToBeat({ ...base, clientX: 50 })).toBe(0.5);
  });

  it("rounds a click in the first half of a beat down to its start", () => {
    expect(snapToBeat({ ...base, clientX: 69 })).toBe(0.5);
  });

  it("rounds a click in the second half of a beat up to the next beat", () => {
    expect(snapToBeat({ ...base, clientX: 71 })).toBe(1);
  });

  it("rounds a click exactly halfway through a beat up", () => {
    expect(snapToBeat({ ...base, clientX: 30 })).toBe(0.5);
  });

  it("measures from rectLeft, not from 0", () => {
    expect(snapToBeat({ ...base, rectLeft: 200, clientX: 290 })).toBe(1);
  });

  it("scales with pixelsPerSecond", () => {
    expect(snapToBeat({ ...base, pixelsPerBeat: 40, pixelsPerSecond: 40, clientX: 100 })).toBe(2);
  });

  it("returns a negative offset for a click left of the element", () => {
    expect(snapToBeat({ ...base, clientX: -20 })).toBe(-0.5);
  });
});
