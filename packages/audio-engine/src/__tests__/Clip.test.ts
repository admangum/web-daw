import { describe, expect, it } from "vitest";
import { Clip } from "../timeline/Clip";
import { Sound } from "../timeline/Sound";
import type { MidiNote } from "../types/note";

function makeClip(startTime: number, duration: number, id = "c") {
  return new Clip({
    id,
    trackId: "t1",
    startTime,
    duration,
    sounds: [],
  });
}

describe("Clip", () => {
  it("computes endTime from startTime + duration", () => {
    const clip = makeClip(2, 3);
    expect(clip.endTime).toBe(5);
  });

  it("contains times from startTime (inclusive) up to endTime (exclusive)", () => {
    const clip = makeClip(2, 3);
    expect(clip.contains(1.99)).toBe(false);
    expect(clip.contains(2)).toBe(true);
    expect(clip.contains(4.99)).toBe(true);
    expect(clip.contains(5)).toBe(false);
  });

  it("detects overlapping clips", () => {
    const a = makeClip(0, 5, "a");
    const b = makeClip(3, 5, "b");
    expect(a.overlaps(b)).toBe(true);
    expect(b.overlaps(a)).toBe(true);
  });

  it("does not flag adjacent, non-overlapping clips", () => {
    const a = makeClip(0, 5, "a");
    const b = makeClip(5, 5, "b");
    expect(a.overlaps(b)).toBe(false);
  });

  it("does not flag clips separated by a gap", () => {
    const a = makeClip(0, 2, "a");
    const b = makeClip(10, 2, "b");
    expect(a.overlaps(b)).toBe(false);
  });
});

describe("Clip.getOccurrences", () => {
  const sound = (startTime: number, duration = 0.5) =>
    new Sound({
      id: `s${startTime}`,
      clipId: "c1",
      startTime,
      duration,
      midiNote: 60 as MidiNote,
    });

  const heard = (clip: Clip, from = 0, to = 100) =>
    clip
      .getOccurrences(from, to)
      .map((o) => [o.startTime, o.duration])
      .sort((a, b) => a[0]! - b[0]!);

  const makeClip = (sounds: Sound[], loop: { start: number; end: number } | null = null) =>
    new Clip({ id: "c1", trackId: "t1", startTime: 4, duration: 8, sounds, loop });

  it("plays each sound once without a loop", () => {
    expect(heard(makeClip([sound(1), sound(7), sound(8)]))).toEqual([
      [5, 0.5],
      [11, 0.5],
    ]);
  });

  it("repeats the loop region until the clip ends", () => {
    expect(heard(makeClip([sound(1)], { start: 0, end: 3 }))).toEqual([
      [5, 0.5],
      [8, 0.5],
      [11, 0.5],
    ]);
  });

  it("plays sounds before the region once and skips those after it", () => {
    const clip = makeClip([sound(0), sound(2), sound(5)], { start: 2, end: 4 });

    expect(heard(clip)).toEqual([
      [4, 0.5],
      [6, 0.5],
      [8, 0.5],
      [10, 0.5],
    ]);
  });

  it("cuts a sound off at the loop end", () => {
    expect(heard(makeClip([sound(1, 4)], { start: 0, end: 4 }))).toEqual([
      [5, 3],
      [9, 3],
    ]);
  });

  it("only returns occurrences starting in the requested range", () => {
    const clip = makeClip([sound(0)], { start: 0, end: 2 });

    expect(heard(clip, 6, 10)).toEqual([
      [6, 0.5],
      [8, 0.5],
    ]);
  });

  it("keeps sound and loop times relative to the clip when it moves", () => {
    const sounds = [sound(1)];
    const loop = { start: 0, end: 2 };
    const clip = makeClip(sounds, loop);
    clip.startTime = 10;

    expect(heard(clip)).toEqual([
      [11, 0.5],
      [13, 0.5],
      [15, 0.5],
      [17, 0.5],
    ]);
  });

  it("plays nothing for sounds moved before the clip's start", () => {
    expect(heard(makeClip([sound(-1)]))).toEqual([]);
  });
});
