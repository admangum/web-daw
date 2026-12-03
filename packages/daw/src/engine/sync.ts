import { Clip, Sound, type MidiNote, type Note } from "audio-engine";
import { DEFAULT_INSTRUMENT_ID, getInstrumentDef } from "@/instruments/catalog";
import type { ClipData, SoundData, TrackData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { useTransportStore } from "@/stores/use-transport-store";
import { useUIStore } from "@/stores/use-ui-store";
import { engine } from "./engine";

/**
 * The only module allowed to translate between useProjectStore's plain
 * ClipData/TrackData and audio-engine's live Track/Clip graph. Components
 * and store actions should call these functions rather than reaching into
 * `engine` or the store's setters directly.
 *
 * Ordering: update the engine first, then the store, so a failure never leaves
 * the store claiming something the engine didn't do. Clip/sound operations are
 * the exception: they change the store first because pushClipsToEngine()
 * rebuilds the engine graph from it.
 *
 * Units: all clip/sound times and the transport position are in beats. Only the audio-engine
 * converts to seconds, using the transport's bpm.
 */

export const MIN_BPM = 20;
export const MAX_BPM = 300;
const DEFAULT_CLIP_BEATS = 10;

function pushClipsToEngine(): void {
  const clips = useProjectStore.getState().clips;
  const engineClips = clips
    .map((clip) => {
      const sounds: Sound[] = [];
      for (const sound of clip.sounds) {
        sounds.push(
          new Sound({
            id: sound.id,
            clipId: clip.id,
            startTime: sound.startTime,
            duration: sound.duration,
            offset: sound.offset,
            midiNote: sound.midiNote,
          })
        );
      }
      return new Clip({
        id: clip.id,
        trackId: clip.trackId,
        startTime: clip.startTime,
        duration: clip.duration,
        offset: clip.offset,
        sounds,
      });
    })
    .filter((clip): clip is Clip => clip !== null);

  engine.setClips(engineClips);
}

function getStopPosition() {
  const editingClipId = useUIStore.getState().editingClipId;
  const clip = useProjectStore.getState().clips.find((c) => c.id === editingClipId);
  return clip?.startTime ?? 0;
}

function getNextTrackName() {
  const { tracks } = useProjectStore.getState();
  const used = new Set(tracks.map((t) => t.name));
  let n = tracks.length + 1;
  while (used.has(`Track ${n}`)) n++;
  return `Track ${n}`;
}

export function addTrack(name: string = getNextTrackName()): void {
  const id = crypto.randomUUID();
  const track: TrackData = {
    id,
    name,
    volume: 1,
    muted: false,
    soloed: false,
    instrumentId: DEFAULT_INSTRUMENT_ID,
  };
  const instrumentDef = getInstrumentDef(DEFAULT_INSTRUMENT_ID);
  engine.addTrack({ id, name, volume: track.volume, instrumentDef });
  useProjectStore.getState().addTrack(track);
}

export function removeTrack(id: string): void {
  engine.removeTrack(id);
  useProjectStore.getState().removeTrack(id);
  pushClipsToEngine();
}

export function setTrackVolume(id: string, volume: number): void {
  const track = engine.getTrack(id);
  track?.volume.setValueAtTime(volume, engine.context.currentTime);
  useProjectStore.getState().updateTrack(id, { volume });
}

export function setTrackMuted(id: string, muted: boolean): void {
  engine.mixer.setMuted(id, muted);
  useProjectStore.getState().updateTrack(id, { muted });
}

export function setTrackSoloed(id: string, soloed: boolean): void {
  engine.mixer.setSoloed(id, soloed);
  useProjectStore.getState().updateTrack(id, { soloed });
}

export function setTrackInstrument(id: string, instrumentId: string): void {
  const track = engine.getTrack(id);
  const instrumentDef = getInstrumentDef(instrumentId);
  if (!track || !instrumentDef) return;

  track.setInstrument(instrumentDef);
  useProjectStore.getState().updateTrack(id, { instrumentId });
}

export function playTrackInstrument(id: string, note: Note | MidiNote): void {
  const track = engine.getTrack(id);
  track?.playInstrument(note);
}

/**
 * Changes the project tempo. Clip and sound times are stored in beats, so this is O(1): no stored
 * data changes and the engine graph doesn't need rebuilding. The transport re-anchors itself so
 * playback continues from the same beat.
 */
export function setBpm(bpm: number): void {
  const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
  if (!Number.isFinite(clamped)) return;
  engine.transport.setBpm(clamped);
  useProjectStore.getState().setBpm(clamped);
}

export function addClipAt(trackId: string, startTime: number): void {
  const duration = DEFAULT_CLIP_BEATS;

  const clip: ClipData = {
    id: crypto.randomUUID(),
    trackId,
    startTime: Math.max(0, startTime),
    duration,
    offset: 0,
    sounds: [],
  };
  useProjectStore.getState().addClip(clip);
  pushClipsToEngine();
}

/**
 * Changes a clip's window on the timeline. Sounds keep their absolute start beats, so sounds
 * outside the new window are preserved but not played.
 */
export function resizeClip(id: string, bounds: { startTime: number; duration: number }): void {
  useProjectStore.getState().updateClip(id, bounds);
  pushClipsToEngine();
}

/**
 * Moves a clip so it starts at `startTime`. Sounds hold absolute start beats, so they shift by the
 * same amount and keep their place within the clip.
 */
export function moveClip(id: string, startTime: number): void {
  const clip = useProjectStore.getState().clips.find((c) => c.id === id);
  if (!clip) return;
  const delta = startTime - clip.startTime;
  if (delta === 0) return;
  useProjectStore.getState().updateClip(id, {
    startTime,
    sounds: clip.sounds.map((s) => ({ ...s, startTime: s.startTime + delta })),
  });
  pushClipsToEngine();
}

export function removeClip(id: string): void {
  useProjectStore.getState().removeClip(id);
  pushClipsToEngine();
}

export function addSoundAt(
  clipId: string,
  midiNote: MidiNote,
  startTime: number,
  duration: number = 1
) {
  const sound: SoundData = {
    id: crypto.randomUUID(),
    clipId,
    startTime: Math.max(0, startTime),
    duration,
    offset: 0,
    midiNote,
  };
  useProjectStore.getState().addSound(clipId, sound);
  pushClipsToEngine();
}

export function removeSound(clipId: string, soundId: string) {
  useProjectStore.getState().removeSound(clipId, soundId);
  pushClipsToEngine();
}

export async function play(): Promise<void> {
  await engine.play();
  useTransportStore.getState().setIsPlaying(true);
}

export function pause(): void {
  engine.pause();
  useTransportStore.getState().setIsPlaying(false);
  useTransportStore.getState().setPlaybackPosition(engine.transport.getPosition());
}

export function stop(): void {
  engine.stop();
  useTransportStore.getState().setIsPlaying(false);
  seek(getStopPosition());
}

export function seek(position: number): void {
  engine.transport.seek(position);
  useTransportStore.getState().setPlaybackPosition(position);
}

export function getTransportPosition(): number {
  return engine.transport.getPosition();
}
