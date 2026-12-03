import { snapToGrid } from "@/util/snap-to-grid";

export interface MoveClipOptions {
  /** The clip's start time before the drag, in beats. */
  startTime: number;
  /** The clip's duration, in beats. */
  duration: number;
  /** How far the pointer has moved since the drag began, in beats. */
  deltaBeats: number;
  pixelsPerStep: number;
  pixelsPerBeat: number;
  /** The clip may not end after this time, in beats. */
  maxEndTime: number;
}

/**
 * Computes a clip's new start time (in beats) while it is dragged. The start snaps to the nearest
 * grid step and the clip never starts before 0 or ends after `maxEndTime`.
 */
export function moveClip({
  startTime,
  duration,
  deltaBeats,
  pixelsPerStep,
  pixelsPerBeat,
  maxEndTime,
}: MoveClipOptions): number {
  const snapped = snapToGrid({
    clientX: (startTime + deltaBeats) * pixelsPerBeat,
    rectLeft: 0,
    pixelsPerStep,
    pixelsPerBeat,
    snapMethod: "round",
  });
  // The latest start that still fits, rounded down so it stays on the grid.
  const latestStart =
    (Math.floor(((maxEndTime - duration) * pixelsPerBeat) / pixelsPerStep) * pixelsPerStep) /
    pixelsPerBeat;
  return Math.max(0, Math.min(snapped, latestStart));
}
