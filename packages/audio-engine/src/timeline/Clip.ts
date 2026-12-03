import type { Sound } from "./Sound";

export interface ClipOptions {
  id: string;
  trackId: string;
  /** Position on the timeline, in beats. */
  startTime: number;
  /** Duration of the clip as placed on the timeline, in beats. */
  duration: number;
  /** Offset into the source buffer where playback should begin, in seconds (tempo-independent). */
  offset?: number;
  // buffer: AudioBuffer;
  sounds: Sound[];
}

export class Clip {
  readonly id: string;
  readonly trackId: string;
  startTime: number;
  duration: number;
  offset: number;
  sounds: Sound[];

  constructor(options: ClipOptions) {
    this.id = options.id;
    this.trackId = options.trackId;
    this.startTime = options.startTime;
    this.duration = options.duration;
    this.offset = options.offset ?? 0;
    this.sounds = options.sounds;
  }

  get endTime(): number {
    return this.startTime + this.duration;
  }

  /** Whether `time` falls within the clip's window: `[startTime, endTime)`. */
  contains(time: number): boolean {
    return time >= this.startTime && time < this.endTime;
  }

  overlaps(other: Clip): boolean {
    return this.startTime < other.endTime && other.startTime < this.endTime;
  }
}
