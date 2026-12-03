import { snapToGrid } from "@/util/snap-to-grid";

export type ClipEdge = "left" | "right";

export interface ResizeClipOptions {
  /** Which edge of the clip is being dragged. */
  edge: ClipEdge;
  /** The clip's start time before the drag, in beats. */
  startTime: number;
  /** The clip's duration before the drag, in beats. */
  duration: number;
  /** How far the pointer has moved since the drag began, in beats. */
  deltaBeats: number;
  /** Edges snap to grid steps and a clip is at least one step long. */
  pixelsPerStep: number;
  pixelsPerBeat: number;
  /** The clip may not end after this time, in beats. */
  maxEndTime: number;
}

export interface ClipBounds {
  startTime: number;
  duration: number;
}

/**
 * Computes a clip's new bounds (in beats) while one of its edges is dragged. The dragged edge snaps
 * to the nearest grid step; the opposite edge stays put. The clip never gets shorter than one step,
 * starts before 0, or ends after `maxEndTime`.
 */
export function resizeClip({
  edge,
  startTime,
  duration,
  deltaBeats,
  pixelsPerStep,
  pixelsPerBeat,
  maxEndTime,
}: ResizeClipOptions): ClipBounds {
  const stepBeats = pixelsPerStep / pixelsPerBeat;
  const snap = (time: number) =>
    snapToGrid({
      clientX: time * pixelsPerBeat,
      rectLeft: 0,
      pixelsPerStep,
      pixelsPerBeat,
      snapMethod: "round",
    });
  const endTime = startTime + duration;

  if (edge === "right") {
    const snappedEnd = snap(endTime + deltaBeats);
    const newEnd = Math.max(startTime + stepBeats, Math.min(snappedEnd, maxEndTime));
    return { startTime, duration: newEnd - startTime };
  }

  const snappedStart = snap(startTime + deltaBeats);
  const newStart = Math.min(endTime - stepBeats, Math.max(snappedStart, 0));
  return { startTime: newStart, duration: endTime - newStart };
}
