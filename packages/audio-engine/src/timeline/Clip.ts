import type { LoopRegion } from "../transport/Transport";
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
  /** Region repeated to fill the clip, in beats from the clip's start. Omit or null to play straight through. */
  loop?: LoopRegion | null;
}

/** One time a sound is heard. A looping clip can have several per sound. */
export interface SoundOccurrence {
  sound: Sound;
  /** When it starts on the timeline, in beats. */
  startTime: number;
  /** How long it plays, in beats. */
  duration: number;
}

export class Clip {
  readonly id: string;
  readonly trackId: string;
  startTime: number;
  duration: number;
  offset: number;
  sounds: Sound[];
  loop: LoopRegion | null;

  constructor(options: ClipOptions) {
    this.id = options.id;
    this.trackId = options.trackId;
    this.startTime = options.startTime;
    this.duration = options.duration;
    this.offset = options.offset ?? 0;
    this.sounds = options.sounds;
    const loop = options.loop;
    this.loop = loop && loop.end > loop.start ? loop : null;
  }

  get endTime(): number {
    return this.startTime + this.duration;
  }

  /** Whether `time` falls within the clip's window: `[startTime, endTime)`. */
  contains(time: number): boolean {
    return time >= this.startTime && time < this.endTime;
  }

  /**
   * The sounds starting within both `[from, to)` (timeline beats) and the clip's window. Sound
   * and loop times are relative to the clip's start; the occurrences returned are on the timeline.
   * A looping clip plays from its start to the loop end, then repeats the loop region until it
   * ends: sounds before the region are heard once, sounds at or after its end are not heard, and
   * sounds are cut off at its end.
   */
  getOccurrences(from: number, to: number): SoundOccurrence[] {
    const origin = this.startTime;
    const low = Math.max(from - origin, 0);
    const high = Math.min(to - origin, this.duration);
    const occurrences: SoundOccurrence[] = [];
    if (high <= low) return occurrences;

    const loop = this.loop;
    for (const sound of this.sounds) {
      const { startTime, duration } = sound;
      if (!loop) {
        if (startTime >= low && startTime < high) {
          occurrences.push({ sound, startTime: origin + startTime, duration });
        }
        continue;
      }
      if (startTime >= loop.end) continue;

      const length = loop.end - loop.start;
      const lastRepeat = startTime >= loop.start ? Infinity : 0;
      const firstRepeat = Math.max(0, Math.floor((low - startTime) / length));
      for (let repeat = firstRepeat; repeat <= lastRepeat; repeat++) {
        const time = startTime + repeat * length;
        if (time >= high) break;
        if (time < low) continue;
        occurrences.push({
          sound,
          startTime: origin + time,
          duration: Math.min(duration, loop.end - startTime),
        });
      }
    }
    return occurrences;
  }

  overlaps(other: Clip): boolean {
    return this.startTime < other.endTime && other.startTime < this.endTime;
  }
}
