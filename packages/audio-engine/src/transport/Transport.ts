export type TransportState = "stopped" | "playing" | "paused";

export interface LoopRegion {
  /** Loop start, in beats. */
  start: number;
  /** Loop end, in beats. */
  end: number;
}

/** A contiguous stretch of the timeline, as it will be heard. */
export interface TransportSpan {
  /** First timeline position covered, in beats. */
  start: number;
  /** Timeline position where the span ends (exclusive), in beats. */
  end: number;
  /** AudioContext.currentTime at which `start` is heard. */
  contextTime: number;
  /** Where playback jumps back, which notes must not ring past. Infinity if not looping. */
  limit: number;
}

/**
 * Owns the playback clock. Position is always derived from
 * AudioContext.currentTime, never accumulated in JS, so it stays
 * sample-accurate regardless of JS timer jitter or tab throttling.
 *
 * Position is measured in beats (musical time). Seconds only exist at the
 * AudioContext boundary, so changing bpm never touches stored positions.
 *
 * Alongside the position, which wraps while looping, the transport keeps an
 * "elapsed" clock: beats since the last play or seek, which never wraps. The
 * clock is anchored to a (context time, position, elapsed) triple.
 */
export class Transport {
  private context: BaseAudioContext;
  private state: TransportState = "stopped";
  private startedAtContextTime = 0;
  private startedAtPosition = 0;
  private startedAtElapsed = 0;
  private pausedPosition = 0;
  private _revision = 0;

  private _bpm = 120;
  private _loop: LoopRegion | null = null;

  constructor(context: BaseAudioContext) {
    this.context = context;
  }

  get bpm(): number {
    return this._bpm;
  }

  /**
   * Changes tempo. While playing, re-anchors at the current beat first so the
   * position stays continuous across the change.
   */
  setBpm(bpm: number): void {
    if (bpm <= 0 || bpm === this._bpm) return;
    this.reanchor();
    this._bpm = bpm;
  }

  get loop(): LoopRegion | null {
    return this._loop;
  }

  /**
   * Sets or clears the loop region. Playback wraps only if it is before the region's end: from
   * before the start it plays into the loop, and from the end onwards it carries on unlooped.
   * While playing, re-anchors first so the position stays continuous.
   */
  setLoop(region: LoopRegion | null): void {
    this.reanchor();
    this._loop = region && region.end > region.start ? { ...region } : null;
  }

  /** Changes on every play and seek, which restart the elapsed clock. */
  get revision(): number {
    return this._revision;
  }

  /** Converts a duration in beats to seconds at the current tempo. */
  beatsToSeconds(beats: number): number {
    return (beats * 60) / this._bpm;
  }

  get isPlaying(): boolean {
    return this.state === "playing";
  }

  play(): void {
    if (this.state === "playing") return;
    this.restartClock(this.pausedPosition);
    this.state = "playing";
  }

  pause(): void {
    if (this.state !== "playing") return;
    this.pausedPosition = this.getPosition();
    this.state = "paused";
  }

  stop(): void {
    this.state = "stopped";
    this.pausedPosition = 0;
  }

  seek(positionBeats: number): void {
    this.pausedPosition = Math.max(0, positionBeats);
    this.restartClock(this.pausedPosition);
  }

  /** Current playback position in beats, derived from AudioContext.currentTime. */
  getPosition(): number {
    if (this.state !== "playing") return this.pausedPosition;

    const unwrapped = this.startedAtPosition + this.getElapsed() - this.startedAtElapsed;
    const loop = this.activeLoop();
    if (!loop || unwrapped < loop.end) return unwrapped;
    return loop.start + ((unwrapped - loop.start) % (loop.end - loop.start));
  }

  /**
   * Beats played since the last play or seek. Unlike the position it never wraps, and it stays
   * continuous across tempo and loop changes.
   */
  getElapsed(): number {
    if (this.state !== "playing") return this.startedAtElapsed;
    const seconds = this.context.currentTime - this.startedAtContextTime;
    return this.startedAtElapsed + (seconds * this._bpm) / 60;
  }

  /**
   * Answers: between two moments of playback, which parts of the timeline will be heard, and when?
   * The scheduler needs this because its lookahead window can cross the loop end, so the next
   * stretch of audio isn't always one continuous range. Returns the spans in playback order, one
   * per pass through the loop.
   *
   * Three ways of measuring beats are involved:
   *
   * - Elapsed (`fromElapsed`, `toElapsed`): beats played since the last play or seek. It never
   *   jumps back.
   * - Unwrapped position (`from`, `to`, `low`, `high`): where the playhead would be on the timeline
   *   if there were no loop. With a loop of beats 2-4, unwrapped beat 5 is really beat 3 on the
   *   second pass.
   * - Timeline position (a span's `start` and `end`): where the playhead actually is.
   *
   * Passes are numbered by `cycle`. Cycle 0 runs up to the first wrap, including any lead-in before
   * the loop start. Cycle n (n >= 1) covers unwrapped `[loop.start + n * length, loop.end +
   * n * length)`, and subtracting `n * length` (`shift`) gives the timeline position.
   *
   * Example: a loop of beats 2-4 at 60 bpm (one beat per second), played from beat 0 at context
   * time 0. `getSpans(1, 7)` has `from` = 1 and `to` = 7 for the whole call, and each cycle takes
   * its share of that range as `low` and `high`:
   *
   * | cycle | low (unwrapped) | high (unwrapped) | start-end (timeline) | contextTime |
   * | ----- | --------------- | ---------------- | -------------------- | ----------- |
   * | 0     | 1 (`from`)      | 4 (cycle end)    | 1-4                  | 1           |
   * | 1     | 4 (cycle start) | 6 (cycle end)    | 2-4                  | 4           |
   * | 2     | 6 (cycle start) | 7 (`to`)         | 2-3                  | 6           |
   *
   * Cycle 3 would start at 8, which is past `to`, so the loop ends there. Every span has
   * `limit` = 4.
   *
   * `from` and `to` equal `fromElapsed` and `toElapsed` above only because playback started at
   * position 0. Had it started at beat 2, `getSpans(1, 7)` would have `from` = 3 and `to` = 9.
   *
   * Without a loop, or if playback was anchored at or after the loop end, the result is a single
   * span whose `limit` is Infinity.
   */
  getSpans(fromElapsed: number, toElapsed: number): TransportSpan[] {
    if (toElapsed <= fromElapsed) return [];
    // Elapsed -> unwrapped position, measured from the anchor.
    const from = this.startedAtPosition + fromElapsed - this.startedAtElapsed;
    const to = this.startedAtPosition + toElapsed - this.startedAtElapsed;

    const loop = this.activeLoop();
    if (!loop) {
      return [{ start: from, end: to, contextTime: this.toContextTime(from), limit: Infinity }];
    }

    const length = loop.end - loop.start;
    const spans: TransportSpan[] = [];
    // Begin at the cycle containing `from` rather than counting up from 0. Each cycle's bounds are
    // computed from its index, not by repeatedly adding `length`, so float error can't build up and
    // stall the loop.
    for (let cycle = Math.max(0, Math.floor((from - loop.start) / length)); ; cycle++) {
      const shift = cycle * length;
      const cycleStart = cycle === 0 ? -Infinity : loop.start + shift;
      if (cycleStart >= to) break;
      const cycleEnd = loop.end + shift;
      // The part of the requested range that falls in this cycle.
      const low = Math.max(from, cycleStart);
      const high = Math.min(to, cycleEnd);
      if (high <= low) continue;
      spans.push({
        // Snap to the loop's own bounds so a note exactly on one isn't lost to rounding.
        start: low === cycleStart ? loop.start : low - shift,
        end: high === cycleEnd ? loop.end : high - shift,
        // From the unwrapped position, so later passes get later audio times. Using the timeline
        // position would schedule them in the past.
        contextTime: this.toContextTime(low),
        // Where the scheduler must cut notes off.
        limit: loop.end,
      });
    }
    return spans;
  }

  /** Converts a position in beats to an absolute AudioContext.currentTime. */
  toContextTime(positionBeats: number): number {
    return this.startedAtContextTime + this.beatsToSeconds(positionBeats - this.startedAtPosition);
  }

  /** The loop region, if playback from the current anchor will wrap in it. */
  private activeLoop(): LoopRegion | null {
    return this._loop && this.startedAtPosition < this._loop.end ? this._loop : null;
  }

  private restartClock(position: number): void {
    this.startedAtContextTime = this.context.currentTime;
    this.startedAtPosition = position;
    this.startedAtElapsed = 0;
    this._revision++;
  }

  /** While playing, moves the anchor to now without a jump in position or elapsed time. */
  private reanchor(): void {
    if (this.state !== "playing") return;
    const position = this.getPosition();
    const elapsed = this.getElapsed();
    this.startedAtContextTime = this.context.currentTime;
    this.startedAtPosition = position;
    this.startedAtElapsed = elapsed;
  }
}
