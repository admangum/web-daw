import { describe, expect, it } from "vitest";
import {
  layoutSounds,
  MIN_ROW_GAP,
  PREVIEW_PADDING,
  SOUND_RECT_HEIGHT,
  SOUND_RECT_MIN_WIDTH,
} from "@/components/clip/util/preview-layout";
import type { ClipData, SoundData } from "@/stores/types";

const HEIGHT = 72;
const PPS = 100;

function sound(id: string, midiNote: number, startTime: number, duration = 0.5): SoundData {
  return { id, clipId: "c", startTime, duration, offset: 0, midiNote } as SoundData;
}

type Loop = { enabled: boolean; start: number; end: number };
const NO_LOOP: Loop = { enabled: false, start: 0, end: 0 };

function clip(sounds: SoundData[], loop: Loop = NO_LOOP, startTime = 2): ClipData {
  return { id: "c", trackId: "t", startTime, duration: 5, offset: 0, sounds, loop } as ClipData;
}

// With looping disabled every rect lands in `outsideLoopRects`.
function layout(c: ClipData, pps = PPS) {
  return layoutSounds(c, pps, HEIGHT).outsideLoopRects;
}

describe("layoutSounds", () => {
  it("returns nothing for an empty clip", () => {
    expect(layoutSounds(clip([]), PPS, HEIGHT)).toEqual({ inLoopRects: [], outsideLoopRects: [] });
  });

  it("centers a single row", () => {
    const [rect] = layout(clip([sound("a", 60, 0)]));
    expect(rect.y).toBe((HEIGHT - SOUND_RECT_HEIGHT) / 2);
  });

  it("puts sounds on the same note in the same row", () => {
    const rects = layout(clip([sound("a", 60, 2), sound("b", 60, 3)]));
    expect(rects[0].y).toBe(rects[1].y);
  });

  it("places higher notes higher and spans the full usable height", () => {
    const rects = layout(clip([sound("lo", 40, 2), sound("hi", 80, 2), sound("mid", 60, 2)]));
    const y = Object.fromEntries(rects.map((r) => [r.id, r.y]));
    expect(y.hi).toBe(PREVIEW_PADDING);
    expect(y.lo).toBe(HEIGHT - PREVIEW_PADDING - SOUND_RECT_HEIGHT);
    expect(y.hi).toBeLessThan(y.mid);
    expect(y.mid).toBeLessThan(y.lo);
  });

  it("keeps only the highest notes when they do not all fit", () => {
    const maxRows = Math.floor(
      (HEIGHT - 2 * PREVIEW_PADDING + MIN_ROW_GAP) / (SOUND_RECT_HEIGHT + MIN_ROW_GAP)
    );
    const sounds = Array.from({ length: maxRows + 5 }, (_, i) => sound(`s${i}`, 20 + i, 2));
    const rects = layout(clip(sounds));
    expect(rects).toHaveLength(maxRows);
    const kept = new Set(rects.map((r) => r.id));
    expect(kept.has(`s${maxRows + 4}`)).toBe(true);
    expect(kept.has("s0")).toBe(false);
  });

  it("positions x relative to the clip and scales with pixelsPerSecond", () => {
    const c = clip([sound("a", 60, 1.5)]);
    expect(layout(c)[0].x).toBe(150);
    expect(layout(c, 200)[0].x).toBe(300);
  });

  it("sizes width by duration with a minimum", () => {
    const rects = layout(clip([sound("long", 60, 0, 1), sound("tiny", 62, 0, 0.001)]));
    expect(rects.find((r) => r.id === "long")?.width).toBe(100);
    expect(rects.find((r) => r.id === "tiny")?.width).toBe(SOUND_RECT_MIN_WIDTH);
  });

  it("skips sounds starting beyond the clip end", () => {
    const rects = layout(clip([sound("a", 60, 0), sound("b", 60, 7)]));
    expect(rects.map((r) => r.id)).toEqual(["a"]);
  });

  it("skips sounds starting before the clip start", () => {
    const rects = layout(clip([sound("a", 60, 0), sound("b", 60, -0.5)]));
    expect(rects.map((r) => r.id)).toEqual(["a"]);
  });

  describe("looping", () => {
    const loop: Loop = { enabled: true, start: 1, end: 3 };
    const ids = (rects: { id: string }[]) => rects.map((r) => r.id);

    it("splits sounds into before-loop and in-loop groups", () => {
      const { inLoopRects, outsideLoopRects } = layoutSounds(
        clip([sound("pre", 60, 0.5), sound("in", 60, 1), sound("in2", 60, 2.9)], loop),
        PPS,
        HEIGHT
      );
      expect(ids(outsideLoopRects)).toEqual(["pre"]);
      expect(ids(inLoopRects)).toEqual(["in", "in2"]);
    });

    it("drops sounds starting at or after the loop end", () => {
      const { inLoopRects, outsideLoopRects } = layoutSounds(
        clip([sound("a", 60, 3), sound("b", 60, 4)], loop),
        PPS,
        HEIGHT
      );
      expect(inLoopRects).toEqual([]);
      expect(outsideLoopRects).toEqual([]);
    });

    it("puts everything outside the loop when looping is disabled", () => {
      const { inLoopRects, outsideLoopRects } = layoutSounds(
        clip([sound("a", 60, 1.5)], { ...loop, enabled: false }),
        PPS,
        HEIGHT
      );
      expect(inLoopRects).toEqual([]);
      expect(ids(outsideLoopRects)).toEqual(["a"]);
    });
  });
});
