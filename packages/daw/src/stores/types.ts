import type { LoopRegion, MidiNote } from "audio-engine";

/** A loop region in timeline beats, kept while looping is off. */
export interface LoopSettings extends LoopRegion {
  enabled: boolean;
}

export interface TrackData {
  id: string;
  name: string;
  volume: number;
  muted: boolean;
  soloed: boolean;
  instrumentId: string;
}

export interface ClipData {
  id: string;
  trackId: string;
  startTime: number;
  duration: number;
  offset: number;
  sounds: SoundData[];
  loop: LoopSettings;
}

export interface SoundData {
  id: string;
  clipId: string;
  startTime: number;
  duration: number;
  offset: number;
  midiNote: MidiNote;
}
