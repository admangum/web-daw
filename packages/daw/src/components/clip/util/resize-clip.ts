import { snapToGrid } from "@/util/snap-to-grid";

export type ClipEdge = "left" | "right";

export interface ResizeClipOptions {
  /** Which edge of the clip is being dragged. */
  edge: ClipEdge;
  /** The clip's start time before the drag, in seconds. */
  startTime: number;
  /** The clip's duration before the drag, in seconds. */
  duration: number;
  /** How far the pointer has moved since the drag began, in seconds. */
  deltaSeconds: number;
  /** Edges snap to grid steps and a clip is at least one step long. */
  pixelsPerStep: number;
  pixelsPerSecond: number;
  /** The clip may not end after this time, in seconds. */
  maxEndTime: number;
}

export interface ClipBounds {
  startTime: number;
  duration: number;
}

/**
 * Computes a clip's new bounds while one of its edges is dragged. The dragged edge snaps to the
 * nearest grid step; the opposite edge stays put. The clip never gets shorter than one step,
 * starts before 0, or ends after `maxEndTime`.
 */
export function resizeClip({
  edge,
  startTime,
  duration,
  deltaSeconds,
  pixelsPerStep,
  pixelsPerSecond,
  maxEndTime,
}: ResizeClipOptions): ClipBounds {
  const stepSeconds = pixelsPerStep / pixelsPerSecond;
  const snap = (time: number) =>
    snapToGrid({
      clientX: time * pixelsPerSecond,
      rectLeft: 0,
      pixelsPerStep,
      pixelsPerSecond,
      snapMethod: "round",
    });
  const endTime = startTime + duration;

  if (edge === "right") {
    const snappedEnd = snap(endTime + deltaSeconds);
    const newEnd = Math.max(startTime + stepSeconds, Math.min(snappedEnd, maxEndTime));
    return { startTime, duration: newEnd - startTime };
  }

  const snappedStart = snap(startTime + deltaSeconds);
  const newStart = Math.min(endTime - stepSeconds, Math.max(snappedStart, 0));
  return { startTime: newStart, duration: endTime - newStart };
}
