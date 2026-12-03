import { describe, expect, it } from "vitest";
import { Transport } from "../transport/Transport";
import { FakeAudioContext } from "./fakeAudioContext";

/** Position is in beats, so at 60 bpm one beat is one second and tests can reason in seconds. */
function setup(bpm = 60) {
  const ctx = new FakeAudioContext();
  const transport = new Transport(ctx as unknown as BaseAudioContext);
  transport.setBpm(bpm);
  return { ctx, transport };
}

describe("Transport", () => {
  it("derives position from AudioContext.currentTime, not JS-accumulated time", () => {
    const { ctx, transport } = setup();

    ctx.currentTime = 10;
    transport.play();

    ctx.currentTime = 12.5;
    expect(transport.getPosition()).toBeCloseTo(2.5);
  });

  it("resumes from the paused position rather than restarting at 0", () => {
    const { ctx, transport } = setup();

    ctx.currentTime = 0;
    transport.play();
    ctx.currentTime = 3;
    transport.pause();
    expect(transport.getPosition()).toBeCloseTo(3);

    ctx.currentTime = 10;
    transport.play();
    ctx.currentTime = 11;
    expect(transport.getPosition()).toBeCloseTo(4);
  });

  it("seeking while playing keeps the clock consistent", () => {
    const { ctx, transport } = setup();

    ctx.currentTime = 0;
    transport.play();
    ctx.currentTime = 1;
    transport.seek(20);
    ctx.currentTime = 3;
    expect(transport.getPosition()).toBeCloseTo(22);
  });

  it("wraps position within the loop region", () => {
    const { ctx, transport } = setup();
    transport.loop = { start: 4, end: 8 };

    ctx.currentTime = 0;
    transport.play();
    ctx.currentTime = 9; // 5 beats past loop start of 4 -> wraps within a 4 beat loop
    expect(transport.getPosition()).toBeCloseTo(5);
  });

  it("stop resets position to 0", () => {
    const { ctx, transport } = setup();

    ctx.currentTime = 0;
    transport.play();
    ctx.currentTime = 5;
    transport.stop();
    expect(transport.getPosition()).toBe(0);
  });

  describe("tempo", () => {
    it("advances two beats per second at 120 bpm", () => {
      const { ctx, transport } = setup(120);

      ctx.currentTime = 0;
      transport.play();
      ctx.currentTime = 3;
      expect(transport.getPosition()).toBeCloseTo(6);
    });

    it("converts beats to context time at the current tempo", () => {
      const { ctx, transport } = setup(120);

      ctx.currentTime = 5;
      transport.play();
      expect(transport.toContextTime(4)).toBeCloseTo(7); // 4 beats = 2s
      transport.setBpm(60);
      expect(transport.toContextTime(4)).toBeCloseTo(9); // 4 beats = 4s
    });

    it("converts a duration in beats to seconds", () => {
      const { transport } = setup(90);
      expect(transport.beatsToSeconds(3)).toBeCloseTo(2);
    });

    it("keeps the position continuous when the tempo changes while playing", () => {
      const { ctx, transport } = setup(120);

      ctx.currentTime = 0;
      transport.play();
      ctx.currentTime = 2; // beat 4
      transport.setBpm(60);
      expect(transport.getPosition()).toBeCloseTo(4);

      ctx.currentTime = 4; // 2s at 60 bpm => beat 6
      expect(transport.getPosition()).toBeCloseTo(6);
    });

    it("changes tempo while paused without moving the position", () => {
      const { ctx, transport } = setup(120);

      ctx.currentTime = 0;
      transport.play();
      ctx.currentTime = 2;
      transport.pause();
      transport.setBpm(240);
      expect(transport.getPosition()).toBeCloseTo(4);

      ctx.currentTime = 10;
      transport.play();
      ctx.currentTime = 11; // 1s at 240 bpm => 4 beats
      expect(transport.getPosition()).toBeCloseTo(8);
    });

    it("ignores a non-positive tempo", () => {
      const { transport } = setup(120);
      transport.setBpm(0);
      transport.setBpm(-10);
      expect(transport.bpm).toBe(120);
    });
  });
});
