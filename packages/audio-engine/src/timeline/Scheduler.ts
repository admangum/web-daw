import type { Transport, TransportSpan } from "../transport/Transport";
import type { Track } from "../track/Track";
import type { Clip } from "./Clip";
import { BufferSource } from "../track/sources/BufferSource";
import { midiNoteToNote } from "../utils/note";

const TICK_INTERVAL_MS = 25;
const LOOKAHEAD_SECONDS = 0.1;

/**
 * Look-ahead scheduler. Wakes on a fixed timer and schedules any clip
 * boundaries falling within the next LOOKAHEAD_SECONDS window using
 * AudioContext.currentTime, rather than triggering playback in real time —
 * this is what keeps playback sample-accurate under JS timer jitter.
 */
export class Scheduler {
  private context: BaseAudioContext;
  private transport: Transport;
  private clips: Clip[] = [];
  private tracks = new Map<string, Track>();

  private timer: ReturnType<typeof setInterval> | null = null;
  private scheduledUpTo = 0;
  private revision = 0;

  constructor(context: BaseAudioContext, transport: Transport) {
    this.context = context;
    this.transport = transport;
  }

  setClips(clips: Clip[]): void {
    this.clips = clips;
  }

  setTracks(tracks: Map<string, Track>): void {
    this.tracks = tracks;
  }

  start(): void {
    if (this.timer !== null) return;
    this.scheduledUpTo = this.transport.getElapsed();
    this.revision = this.transport.revision;
    this.timer = setInterval(() => this.tick(), TICK_INTERVAL_MS);
  }

  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private tick(): void {
    if (!this.transport.isPlaying) return;

    // A play or seek restarts the elapsed clock, so the watermark starts over with it.
    if (this.transport.revision !== this.revision) {
      this.revision = this.transport.revision;
      this.scheduledUpTo = 0;
    }

    // The lookahead is a wall-clock window; the schedule itself is in beats.
    const windowEnd = this.transport.getElapsed() + (LOOKAHEAD_SECONDS * this.transport.bpm) / 60;

    for (const span of this.transport.getSpans(this.scheduledUpTo, windowEnd)) {
      this.scheduleSpan(span);
    }

    // Never moves back, even if a slower tempo shrinks the window.
    this.scheduledUpTo = Math.max(this.scheduledUpTo, windowEnd);
  }

  private scheduleSpan(span: TransportSpan): void {
    for (const clip of this.clips) {
      const track = this.tracks.get(clip.trackId);
      if (!track || !track.instrument) continue;

      // Sounds outside the clip's window (e.g. after it was resized) are kept
      // in the data but are not played.
      for (const { sound, startTime, duration } of clip.getOccurrences(span.start, span.end)) {
        const note = midiNoteToNote(sound.midiNote);
        const audioBuffer = track.instrument.getAudioBuffer(note);
        if (!audioBuffer) {
          continue;
        }
        const source = new BufferSource(this.context, audioBuffer);
        source.play(track.input, {
          when: span.contextTime + this.transport.beatsToSeconds(startTime - span.start),
          offset: sound.offset,
          duration: this.transport.beatsToSeconds(Math.min(duration, span.limit - startTime)),
        });
      }
    }
  }
}
