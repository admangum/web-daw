import { useRef, useState, type PointerEvent } from "react";
import { getPixels } from "@/hooks/use-pixels";
import type { ClipData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";
import * as Sync from "../../engine/sync";
import { resizeClip, type ClipBounds, type ClipEdge } from "./util/resize-clip";

interface Options {
  /** The clip may not end after this time, in seconds. */
  maxEndTime: number;
  disabled?: boolean;
}

interface Drag {
  edge: ClipEdge;
  pointerId: number;
  startX: number;
  /** The clip's bounds when the drag began. */
  origin: ClipBounds;
  /** The latest bounds computed for the drag. */
  latest: ClipBounds;
}

/**
 * Drag-to-resize for one clip. While a drag is in progress `preview` holds the bounds to render;
 * the project store and engine are only updated once, when the pointer is released.
 */
export function useClipResize(clip: ClipData, { maxEndTime, disabled = false }: Options) {
  const [preview, setPreview] = useState<ClipBounds | null>(null);
  const drag = useRef<Drag | null>(null);

  const getHandleProps = (edge: ClipEdge) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      // Keep the clip's own handlers (press-and-hold to edit) out of the drag.
      event.stopPropagation();
      if (disabled || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const origin = { startTime: clip.startTime, duration: clip.duration };
      drag.current = {
        edge,
        pointerId: event.pointerId,
        startX: event.clientX,
        origin,
        latest: origin,
      };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      const ui = useUIStore.getState();
      const { pixelsPerStep, pixelsPerSecond } = getPixels(
        ui.pixelsPerSecond,
        useProjectStore.getState().bpm,
        ui.gridDivision,
        ui.gridTriplet
      );
      const next = resizeClip({
        edge: current.edge,
        ...current.origin,
        deltaSeconds: (event.clientX - current.startX) / pixelsPerSecond,
        pixelsPerStep,
        pixelsPerSecond,
        maxEndTime,
      });
      if (next.startTime === current.latest.startTime && next.duration === current.latest.duration)
        return;
      current.latest = next;
      setPreview(next);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      drag.current = null;
      setPreview(null);
      const { origin, latest } = current;
      if (latest.startTime !== origin.startTime || latest.duration !== origin.duration) {
        Sync.resizeClip(clip.id, latest);
      }
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      if (drag.current?.pointerId !== event.pointerId) return;
      drag.current = null;
      setPreview(null);
    },
    // The handle sits inside the clip, whose click removes it.
    onClick: (event: React.MouseEvent) => event.stopPropagation(),
  });

  return { preview, getHandleProps };
}
