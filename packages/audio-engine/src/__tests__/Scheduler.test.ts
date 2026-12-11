import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Clip } from "../timeline/Clip";
import { Scheduler } from "../timeline/Scheduler";
import { Sound } from "../timeline/Sound";
import type { Track } from "../track/Track";
import { Transport } from "../transport/Transport";
import type { MidiNote } from "../types/note";
import { FakeAudioContext } from "./fakeAudioContext";

const TICK_MS = 25;

function setup(bpm: number) {
  const ctx = new FakeAudioContext();
  const transport = new Transport(ctx as unknown as BaseAudioContext);
  transport.setBpm(bpm);
  const scheduler = new Scheduler(ctx as unknown as BaseAudioContext, transport);

  const track = {
    input: {},
    instrument: { getAudioBuffer: () => ({}) as AudioBuffer },
  } as unknown as Track;
  scheduler.setTracks(new Map([["t1", track]]));

  // Beat 4, one beat long, inside a clip spanning beats 0-8.
  const sound = new Sound({
    id: "s1",
    clipId: "c1",
    startTime: 4,
    duration: 1,
    midiNote: 60 as MidiNote,
  });
  scheduler.setClips([
    new Clip({ id: "c1", trackId: "t1", startTime: 0, duration: 8, sounds: [sound] }),
  ]);

  return { ctx, transport, scheduler };
}

/**
 * Starts playback 0.05 beat before beat 4 and runs one scheduler tick. The lookahead is 0.1s, which
 * is at least 0.1 beat at any tempo >= 60 bpm, so beat 4 is always inside the window.
 */
function playIntoWindow(bpm: number) {
  const { ctx, transport, scheduler } = setup(bpm);
  ctx.currentTime = 0;
  transport.seek(3.95);
  transport.play();
  scheduler.start();
  vi.advanceTimersByTime(TICK_MS);
  scheduler.stop();
  return ctx;
}

describe("Scheduler", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("schedules a sound at its beat converted to seconds at 120 bpm", () => {
    const ctx = playIntoWindow(120);

    expect(ctx.bufferSources).toHaveLength(1);
    // 0.05 beat past the playhead at 0.5s per beat.
    expect(ctx.bufferSources[0]!.startedAt).toBeCloseTo(0.025);
    // One beat is half a second.
    expect(ctx.bufferSources[0]!.startedDuration).toBeCloseTo(0.5);
  });

  it("schedules the same sound later and longer at a slower tempo", () => {
    const ctx = playIntoWindow(60);

    expect(ctx.bufferSources).toHaveLength(1);
    expect(ctx.bufferSources[0]!.startedAt).toBeCloseTo(0.05);
    expect(ctx.bufferSources[0]!.startedDuration).toBeCloseTo(1);
  });

  it("schedules the same sound sooner and shorter at a faster tempo", () => {
    const ctx = playIntoWindow(180);

    expect(ctx.bufferSources).toHaveLength(1);
    expect(ctx.bufferSources[0]!.startedAt).toBeCloseTo(0.05 / 3);
    expect(ctx.bufferSources[0]!.startedDuration).toBeCloseTo(1 / 3);
  });

  it("does not schedule a sound that is still beyond the lookahead window", () => {
    const { ctx, transport, scheduler } = setup(120);
    ctx.currentTime = 0;
    transport.seek(1); // beat 4 is 3 beats (1.5s) away; the window is 0.2 beats
    transport.play();
    scheduler.start();
    vi.advanceTimersByTime(TICK_MS);
    scheduler.stop();

    expect(ctx.bufferSources).toHaveLength(0);
  });

  it("does not schedule a sound that falls outside its clip", () => {
    const { ctx, transport, scheduler } = setup(120);
    scheduler.setClips([
      new Clip({
        id: "c1",
        trackId: "t1",
        startTime: 0,
        duration: 3, // ends before the sound at beat 4
        sounds: [
          new Sound({
            id: "s1",
            clipId: "c1",
            startTime: 4,
            duration: 1,
            midiNote: 60 as MidiNote,
          }),
        ],
      }),
    ]);
    ctx.currentTime = 0;
    transport.seek(3.95);
    transport.play();
    scheduler.start();
    vi.advanceTimersByTime(TICK_MS);
    scheduler.stop();

    expect(ctx.bufferSources).toHaveLength(0);
  });
});

describe("Scheduler looping", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Runs the scheduler at 60 bpm (a beat is a second), advancing the audio clock with each tick. */
  function run(ctx: FakeAudioContext, seconds: number) {
    const end = ctx.currentTime + seconds;
    while (ctx.currentTime < end - 1e-9) {
      ctx.currentTime += TICK_MS / 1000;
      vi.advanceTimersByTime(TICK_MS);
    }
  }

  const startTimes = (ctx: FakeAudioContext) => ctx.bufferSources.map((s) => s.startedAt);

  function expectTimes(actual: number[], expected: number[]) {
    expect(actual).toHaveLength(expected.length);
    expected.forEach((time, i) => expect(actual[i]).toBeCloseTo(time));
  }

  it("schedules a sound once per pass of the transport loop, at the right times", () => {
    const { ctx, transport, scheduler } = setup(60);
    transport.setLoop({ start: 4, end: 6 });
    transport.seek(4);
    transport.play();
    scheduler.start();
    run(ctx, 5.5);
    scheduler.stop();

    // The sound at beat 4 sits on the loop start.
    expectTimes(startTimes(ctx), [0, 2, 4]);
  });

  it("handles a loop shorter than the lookahead window", () => {
    const { ctx, transport, scheduler } = setup(60);
    transport.setLoop({ start: 4, end: 4.0625 });
    transport.seek(4);
    transport.play();
    scheduler.start();
    run(ctx, 0.1);
    scheduler.stop();

    expectTimes(startTimes(ctx), [0, 0.0625, 0.125, 0.1875]);
    expect(ctx.bufferSources[0]!.startedDuration).toBeCloseTo(0.0625);
  });

  it("schedules a repeating clip", () => {
    const { ctx, transport, scheduler } = setup(60);
    scheduler.setClips([
      new Clip({
        id: "c1",
        trackId: "t1",
        startTime: 0,
        duration: 3,
        loop: { start: 0, end: 1 },
        sounds: [
          new Sound({
            id: "s1",
            clipId: "c1",
            startTime: 0,
            duration: 1,
            midiNote: 60 as MidiNote,
          }),
        ],
      }),
    ]);
    transport.play();
    scheduler.start();
    run(ctx, 4);
    scheduler.stop();

    expectTimes(startTimes(ctx), [0, 1, 2]);
  });

  it("schedules a sound again after seeking back to it", () => {
    const { ctx, transport, scheduler } = setup(60);
    transport.seek(4);
    transport.play();
    scheduler.start();
    run(ctx, 1);
    transport.seek(4);
    run(ctx, 1);
    scheduler.stop();

    expectTimes(startTimes(ctx), [0, 1]);
  });
});
