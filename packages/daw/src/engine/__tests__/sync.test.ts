import type { MidiNote } from "audio-engine";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { engine } from "@/engine/engine";
import {
  addSoundAt,
  MAX_BPM,
  MIN_BPM,
  moveClip,
  removeSound,
  resizeClip,
  seek,
  setBpm,
  setClipLoop,
  setEditingClip,
  setSongLoop,
  setTrackInstrument,
  stop,
} from "@/engine/sync";
import type { ClipData, SoundData, TrackData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { useTransportStore } from "@/stores/use-transport-store";
import { useUIStore } from "@/stores/use-ui-store";

vi.mock("@/engine/engine", () => ({
  engine: {
    stop: vi.fn(),
    getTrack: vi.fn(),
    setClips: vi.fn(),
    transport: { seek: vi.fn(), getPosition: vi.fn(() => 0), setBpm: vi.fn(), setLoop: vi.fn() },
  },
}));

const MIDI_C4 = 60 as MidiNote;

const makeTrack = (overrides: Partial<TrackData> = {}): TrackData => ({
  id: "t1",
  name: "Track 1",
  volume: 1,
  muted: false,
  soloed: false,
  instrumentId: "drum-kit-alpha",
  ...overrides,
});

const makeClip = (overrides: Partial<ClipData> = {}): ClipData => ({
  id: "c1",
  trackId: "t1",
  startTime: 4,
  duration: 5,
  offset: 0,
  sounds: [],
  loop: { enabled: false, start: 0, end: 5 },
  ...overrides,
});

const makeSound = (overrides: Partial<SoundData> = {}): SoundData => ({
  id: "s1",
  clipId: "c1",
  startTime: 0,
  duration: 0.5,
  offset: 0,
  midiNote: MIDI_C4,
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  useProjectStore.setState({
    tracks: [],
    clips: [],
    loop: { enabled: false, start: 0, end: 16 },
  });
  useUIStore.setState({ editingClipId: null });
  useTransportStore.setState({ isPlaying: true, playbackPosition: 99 });
});

describe("stop", () => {
  it("stops the engine, clears isPlaying and returns to 0 with no clip being edited", () => {
    stop();

    expect(engine.stop).toHaveBeenCalledTimes(1);
    expect(useTransportStore.getState().isPlaying).toBe(false);
    expect(useTransportStore.getState().playbackPosition).toBe(0);
    expect(engine.transport.seek).toHaveBeenLastCalledWith(0);
  });

  it("returns to the start of the clip being edited", () => {
    useProjectStore.setState({ clips: [makeClip({ id: "c1", startTime: 4 })] });
    useUIStore.setState({ editingClipId: "c1" });

    stop();

    expect(useTransportStore.getState().isPlaying).toBe(false);
    expect(useTransportStore.getState().playbackPosition).toBe(4);
    expect(engine.transport.seek).toHaveBeenLastCalledWith(4);
  });

  it("falls back to 0 instead of throwing when the editing clip no longer exists", () => {
    useProjectStore.setState({ clips: [makeClip({ id: "c1", startTime: 4 })] });
    useUIStore.setState({ editingClipId: "deleted-clip" });

    expect(() => stop()).not.toThrow();
    expect(useTransportStore.getState().playbackPosition).toBe(0);
    expect(engine.transport.seek).toHaveBeenLastCalledWith(0);
  });
});

describe("seek", () => {
  it("moves the engine transport and records the position", () => {
    seek(12);

    expect(engine.transport.seek).toHaveBeenCalledWith(12);
    expect(useTransportStore.getState().playbackPosition).toBe(12);
  });
});

describe("setTrackInstrument", () => {
  // Disabled until more than one instrument exists
  it.skip("applies the instrument to the engine track and then updates the store", () => {
    const engineTrack = { setInstrument: vi.fn() };
    vi.mocked(engine.getTrack).mockReturnValue(engineTrack as never);
    useProjectStore.setState({ tracks: [makeTrack({ instrumentId: "drum-kit-alpha" })] });

    setTrackInstrument("t1", "synth-gamma");

    expect(engineTrack.setInstrument).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "synth" })
    );
    expect(useProjectStore.getState().tracks[0].instrumentId).toBe("synth-gamma");
  });

  it("leaves the store untouched when the instrument is unknown", () => {
    const engineTrack = { setInstrument: vi.fn() };
    vi.mocked(engine.getTrack).mockReturnValue(engineTrack as never);
    useProjectStore.setState({ tracks: [makeTrack({ instrumentId: "drum-kit-alpha" })] });

    setTrackInstrument("t1", "does-not-exist");

    expect(engineTrack.setInstrument).not.toHaveBeenCalled();
    expect(useProjectStore.getState().tracks[0].instrumentId).toBe("drum-kit-alpha");
  });

  it("leaves the store untouched when the engine has no such track", () => {
    vi.mocked(engine.getTrack).mockReturnValue(undefined);
    useProjectStore.setState({ tracks: [makeTrack({ instrumentId: "drum-kit-alpha" })] });

    setTrackInstrument("t1", "synth-gamma");

    expect(useProjectStore.getState().tracks[0].instrumentId).toBe("drum-kit-alpha");
  });
});

describe("addSoundAt", () => {
  it("adds a sound without mutating the previous clip or its sounds array", () => {
    useProjectStore.setState({ clips: [makeClip()] });
    const clipBefore = useProjectStore.getState().clips[0];
    const soundsBefore = clipBefore.sounds;

    addSoundAt("c1", MIDI_C4, 1);

    const clipAfter = useProjectStore.getState().clips[0];
    expect(clipAfter).not.toBe(clipBefore);
    expect(clipAfter.sounds).not.toBe(soundsBefore);
    expect(soundsBefore).toHaveLength(0);
    expect(clipAfter.sounds).toHaveLength(1);
    expect(clipAfter.sounds[0]).toMatchObject({
      clipId: "c1",
      midiNote: MIDI_C4,
      startTime: 1,
      duration: 1,
      offset: 0,
    });
  });

  it("pushes the updated clips to the engine", () => {
    useProjectStore.setState({ clips: [makeClip()] });

    addSoundAt("c1", MIDI_C4, 1);

    expect(engine.setClips).toHaveBeenCalledTimes(1);
    expect(vi.mocked(engine.setClips).mock.calls[0][0]).toHaveLength(1);
  });

  it("clamps a negative start time to 0", () => {
    useProjectStore.setState({ clips: [makeClip()] });

    addSoundAt("c1", MIDI_C4, -3);

    expect(useProjectStore.getState().clips[0].sounds[0].startTime).toBe(0);
  });

  it("only changes the targeted clip", () => {
    const other = makeClip({ id: "c2" });
    useProjectStore.setState({ clips: [makeClip({ id: "c1" }), other] });

    addSoundAt("c1", MIDI_C4, 1);

    expect(useProjectStore.getState().clips[1]).toBe(other);
  });
});

describe("resizeClip", () => {
  it("updates the clip's window and keeps its sounds, including ones now outside it", () => {
    const sound = makeSound({ id: "late", startTime: 4 });
    useProjectStore.setState({ clips: [makeClip({ startTime: 4, duration: 5, sounds: [sound] })] });

    resizeClip("c1", { startTime: 4, duration: 1 });

    const clip = useProjectStore.getState().clips[0];
    expect(clip).toMatchObject({ startTime: 4, duration: 1 });
    expect(clip.sounds).toEqual([sound]);
  });

  it("anchors sounds and the loop region to the left edge when the start moves", () => {
    const sound = makeSound({ id: "a", startTime: 2 });
    const loop = { enabled: true, start: 1, end: 3 };
    useProjectStore.setState({
      clips: [makeClip({ startTime: 4, duration: 5, sounds: [sound], loop })],
    });

    resizeClip("c1", { startTime: 5, duration: 4 });

    const clip = useProjectStore.getState().clips[0];
    expect(clip).toMatchObject({ startTime: 5, duration: 4 });
    expect(clip.sounds).toEqual([sound]); // plays at beat 7 now
    expect(clip.loop).toEqual(loop);
  });

  it("pushes the updated clips to the engine", () => {
    useProjectStore.setState({ clips: [makeClip()] });

    resizeClip("c1", { startTime: 4, duration: 2 });

    expect(engine.setClips).toHaveBeenCalledTimes(1);
    const [engineClip] = vi.mocked(engine.setClips).mock.calls[0][0];
    expect(engineClip).toMatchObject({ startTime: 4, duration: 2 });
  });

  it("only changes the targeted clip", () => {
    const other = makeClip({ id: "c2" });
    useProjectStore.setState({ clips: [makeClip({ id: "c1" }), other] });

    resizeClip("c1", { startTime: 0, duration: 1 });

    expect(useProjectStore.getState().clips[1]).toBe(other);
  });
});

describe("moveClip", () => {
  it("moves the clip without touching its clip-relative sounds", () => {
    const a = makeSound({ id: "a", startTime: 0.5 });
    const b = makeSound({ id: "b", startTime: 2 });
    useProjectStore.setState({ clips: [makeClip({ startTime: 4, duration: 5, sounds: [a, b] })] });

    moveClip("c1", 10);

    const clip = useProjectStore.getState().clips[0];
    expect(clip).toMatchObject({ startTime: 10, duration: 5 });
    expect(clip.sounds.map((s) => s.startTime)).toEqual([0.5, 2]);
  });

  it("pushes the updated clips to the engine", () => {
    useProjectStore.setState({ clips: [makeClip({ startTime: 4 })] });

    moveClip("c1", 8);

    expect(engine.setClips).toHaveBeenCalledTimes(1);
    const [engineClip] = vi.mocked(engine.setClips).mock.calls[0][0];
    expect(engineClip).toMatchObject({ startTime: 8 });
  });

  it("does nothing when the start time is unchanged", () => {
    useProjectStore.setState({ clips: [makeClip({ startTime: 4 })] });

    moveClip("c1", 4);

    expect(engine.setClips).not.toHaveBeenCalled();
  });

  it("only changes the targeted clip", () => {
    const other = makeClip({ id: "c2" });
    useProjectStore.setState({ clips: [makeClip({ id: "c1" }), other] });

    moveClip("c1", 20);

    expect(useProjectStore.getState().clips[1]).toBe(other);
  });
});

describe("removeSound", () => {
  it("removes only the targeted sound without mutating the previous sounds array", () => {
    const kept = makeSound({ id: "keep" });
    const removed = makeSound({ id: "drop" });
    useProjectStore.setState({ clips: [makeClip({ sounds: [kept, removed] })] });
    const soundsBefore = useProjectStore.getState().clips[0].sounds;

    removeSound("c1", "drop");

    const soundsAfter = useProjectStore.getState().clips[0].sounds;
    expect(soundsAfter).not.toBe(soundsBefore);
    expect(soundsAfter).toEqual([kept]);
    expect(soundsBefore).toHaveLength(2);
    expect(engine.setClips).toHaveBeenCalledTimes(1);
  });

  it("does nothing harmful when the sound id does not exist", () => {
    const sound = makeSound({ id: "only" });
    useProjectStore.setState({ clips: [makeClip({ sounds: [sound] })] });

    expect(() => removeSound("c1", "missing")).not.toThrow();
    expect(useProjectStore.getState().clips[0].sounds).toEqual([sound]);
  });
});

describe("setBpm", () => {
  beforeEach(() => {
    useProjectStore.setState({ bpm: 120 });
  });

  it("updates the store and the engine transport", () => {
    setBpm(90);

    expect(useProjectStore.getState().bpm).toBe(90);
    expect(engine.transport.setBpm).toHaveBeenCalledWith(90);
  });

  it("leaves clips and sounds untouched, because times are stored in beats", () => {
    const clip = makeClip({ sounds: [makeSound({ startTime: 5 })] });
    useProjectStore.setState({ clips: [clip] });

    setBpm(60);

    expect(useProjectStore.getState().clips[0]).toBe(clip);
    expect(engine.setClips).not.toHaveBeenCalled();
  });

  it("clamps to the supported range", () => {
    setBpm(1000);
    expect(useProjectStore.getState().bpm).toBe(MAX_BPM);

    setBpm(1);
    expect(useProjectStore.getState().bpm).toBe(MIN_BPM);
  });

  it("ignores a value that is not a number", () => {
    setBpm(NaN);

    expect(useProjectStore.getState().bpm).toBe(120);
    expect(engine.transport.setBpm).not.toHaveBeenCalled();
  });
});

describe("looping", () => {
  const lastRegion = () => vi.mocked(engine.transport.setLoop).mock.lastCall?.[0];
  const lastEngineClip = () => vi.mocked(engine.setClips).mock.lastCall![0][0];

  it("sets the song loop in the store and on the transport", () => {
    setSongLoop({ enabled: true, start: 2, end: 6 });

    expect(useProjectStore.getState().loop).toEqual({ enabled: true, start: 2, end: 6 });
    expect(lastRegion()).toEqual({ start: 2, end: 6 });
  });

  it("keeps the region when the loop is turned off", () => {
    setSongLoop({ enabled: true, start: 2, end: 6 });
    setSongLoop({ enabled: false });

    expect(useProjectStore.getState().loop).toEqual({ enabled: false, start: 2, end: 6 });
    expect(lastRegion()).toBeNull();
  });

  it("tracks each clip's loop separately and passes it to the engine only while on", () => {
    const other = makeClip({ id: "c2" });
    useProjectStore.setState({ clips: [makeClip(), other] });

    setClipLoop("c1", { enabled: true, end: 2 });

    expect(useProjectStore.getState().clips[0].loop).toEqual({ enabled: true, start: 0, end: 2 });
    expect(useProjectStore.getState().clips[1]).toBe(other);
    expect(lastEngineClip().loop).toEqual({ start: 0, end: 2 });
    expect(lastRegion()).toBeNull();

    setClipLoop("c1", { enabled: false });
    expect(lastEngineClip().loop).toBeNull();
  });

  it("ignores an unknown clip", () => {
    setClipLoop("missing", { enabled: true });

    expect(engine.setClips).not.toHaveBeenCalled();
  });

  it("follows the edited clip's loop, then the song's once the editor closes", () => {
    useProjectStore.setState({
      clips: [makeClip({ startTime: 4, loop: { enabled: true, start: 0, end: 2 } })],
    });
    setSongLoop({ enabled: true, start: 0, end: 8 });

    setEditingClip("c1");
    expect(useUIStore.getState().editingClipId).toBe("c1");
    expect(lastRegion()).toEqual({ start: 4, end: 6 });

    setEditingClip(null);
    expect(lastRegion()).toEqual({ start: 0, end: 8 });
  });

  it("falls back to the song loop when the edited clip's loop is off", () => {
    useProjectStore.setState({ clips: [makeClip()] });
    setSongLoop({ enabled: true, start: 0, end: 8 });

    setEditingClip("c1");

    expect(lastRegion()).toEqual({ start: 0, end: 8 });
  });

  it("moves a clip's loop region with the clip", () => {
    useProjectStore.setState({
      clips: [makeClip({ startTime: 4, loop: { enabled: true, start: 1, end: 3 } })],
    });
    useUIStore.setState({ editingClipId: "c1" });

    moveClip("c1", 10);

    expect(useProjectStore.getState().clips[0].loop).toEqual({ enabled: true, start: 1, end: 3 });
    expect(lastRegion()).toEqual({ start: 11, end: 13 });
  });
});
