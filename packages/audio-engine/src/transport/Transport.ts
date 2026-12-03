export type TransportState = "stopped" | "playing" | "paused";

export interface LoopRegion {
  /** Loop start, in beats. */
  start: number;
  /** Loop end, in beats. */
  end: number;
}

/**
 * Owns the playback clock. Position is always derived from
 * AudioContext.currentTime, never accumulated in JS, so it stays
 * sample-accurate regardless of JS timer jitter or tab throttling.
 *
 * Position is measured in beats (musical time). Seconds only exist at the
 * AudioContext boundary, so changing bpm never touches stored positions.
 */
export class Transport {
  private context: BaseAudioContext;
  private state: TransportState = "stopped";
  private startedAtContextTime = 0;
  private startedAtPosition = 0;
  private pausedPosition = 0;

  private _bpm = 120;
  loop: LoopRegion | null = null;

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
    if (this.state === "playing") {
      this.startedAtPosition = this.getPosition();
      this.startedAtContextTime = this.context.currentTime;
    }
    this._bpm = bpm;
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
    this.startedAtContextTime = this.context.currentTime;
    this.startedAtPosition = this.pausedPosition;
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
    const wasPlaying = this.state === "playing";
    this.pausedPosition = Math.max(0, positionBeats);
    if (wasPlaying) {
      this.startedAtContextTime = this.context.currentTime;
      this.startedAtPosition = this.pausedPosition;
    }
  }

  /** Current playback position in beats, derived from AudioContext.currentTime. */
  getPosition(): number {
    if (this.state !== "playing") return this.pausedPosition;

    let position =
      this.startedAtPosition +
      ((this.context.currentTime - this.startedAtContextTime) * this._bpm) / 60;

    if (this.loop && position >= this.loop.end) {
      const loopLength = this.loop.end - this.loop.start;
      const overshoot = (position - this.loop.start) % loopLength;
      position = this.loop.start + overshoot;
    }

    return position;
  }

  /** Converts a position in beats to an absolute AudioContext.currentTime. */
  toContextTime(positionBeats: number): number {
    return this.startedAtContextTime + this.beatsToSeconds(positionBeats - this.startedAtPosition);
  }
}
