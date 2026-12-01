import { snapToBeat } from "@/util/snap-to-beat";

export interface MoveClipOptions {
  /** The clip's start time before the drag, in seconds. */
  startTime: number;
  /** The clip's duration, in seconds. */
  duration: number;
  /** How far the pointer has moved since the drag began, in seconds. */
  deltaSeconds: number;
  pixelsPerBeat: number;
  pixelsPerSecond: number;
  /** The clip may not end after this time, in seconds. */
  maxEndTime: number;
}

/**
 * Computes a clip's new start time while it is dragged. The start snaps to the nearest beat and
 * the clip never starts before 0 or ends after `maxEndTime`.
 */
export function moveClip({
  startTime,
  duration,
  deltaSeconds,
  pixelsPerBeat,
  pixelsPerSecond,
  maxEndTime,
}: MoveClipOptions): number {
  const snapped = snapToBeat({
    clientX: (startTime + deltaSeconds) * pixelsPerSecond,
    rectLeft: 0,
    pixelsPerBeat,
    pixelsPerSecond,
    snapMethod: "round",
  });
  // The latest start that still fits, rounded down so it stays on a beat.
  const latestStart =
    (Math.floor(((maxEndTime - duration) * pixelsPerSecond) / pixelsPerBeat) * pixelsPerBeat) /
    pixelsPerSecond;
  return Math.max(0, Math.min(snapped, latestStart));
}
