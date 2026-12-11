import { describe, expect, it } from "vitest";
import { applyLoopPatch, MIN_LOOP_BEATS } from "@/util/apply-loop-patch";

const current = { enabled: false, start: 4, end: 8 };

describe("applyLoopPatch", () => {
  it("merges a partial change", () => {
    expect(applyLoopPatch(current, { enabled: true })).toEqual({ ...current, enabled: true });
    expect(applyLoopPatch(current, { end: 12 })).toEqual({ ...current, end: 12 });
  });

  it("ignores values that are not finite", () => {
    expect(applyLoopPatch(current, { start: NaN, end: Infinity })).toEqual(current);
  });

  it("keeps the region at or after beat 0", () => {
    expect(applyLoopPatch(current, { start: -2 }).start).toBe(0);
  });

  it("stops a lone start short of the end", () => {
    expect(applyLoopPatch(current, { start: 20 })).toEqual({
      ...current,
      start: 8 - MIN_LOOP_BEATS,
    });
  });

  it("otherwise moves the end to keep the minimum length", () => {
    expect(applyLoopPatch(current, { end: 1 }).end).toBe(4 + MIN_LOOP_BEATS);
    expect(applyLoopPatch(current, { start: 10, end: 9 })).toEqual({
      ...current,
      start: 10,
      end: 10 + MIN_LOOP_BEATS,
    });
  });
});
