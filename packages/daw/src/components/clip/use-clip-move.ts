import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { getPixels } from "@/hooks/use-pixels";
import type { ClipData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";
import * as Sync from "../../engine/sync";
import { moveClip } from "./util/move-clip";

/** The pointer must travel this many pixels before a press becomes a drag. */
export const DRAG_THRESHOLD_PX = 4;

interface Options {
  /** The clip may not end after this time, in seconds. */
  maxEndTime: number;
  disabled?: boolean;
}

interface Drag {
  pointerId: number;
  startX: number;
  /** The clip's start time when the drag began. */
  origin: number;
  /** The latest start time computed for the drag. */
  latest: number;
  /** Whether the pointer has travelled past the drag threshold. */
  moved: boolean;
}

/**
 * Drag-to-move for one clip, snapping its start to the nearest beat. While a drag is in progress
 * `preview` holds the start time to render; the project store and engine are only updated once,
 * when the pointer is released.
 */
export function useClipMove(clip: ClipData, { maxEndTime, disabled = false }: Options) {
  const [preview, setPreview] = useState<number | null>(null);
  const drag = useRef<Drag | null>(null);
  // Set when a press turned into a drag, so the click that follows the release can be ignored.
  const didDrag = useRef(false);

  /**
   * If disabled becomes true, when opeing clip editor for example,
   * we effectively stop processing any drag gesture.
   */
  useEffect(() => {
    if (!disabled) return;
    drag.current = null;
    didDrag.current = false;
    setPreview(null);
  }, [disabled]);

  const bodyProps = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      didDrag.current = false;
      if (disabled || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        origin: clip.startTime,
        latest: clip.startTime,
        moved: false,
      };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (disabled) return;
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      const dx = event.clientX - current.startX;
      if (!current.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
      current.moved = true;
      didDrag.current = true;
      const ui = useUIStore.getState();
      const { pixelsPerStep, pixelsPerSecond } = getPixels(
        ui.pixelsPerSecond,
        useProjectStore.getState().bpm,
        ui.gridDivision,
        ui.gridTriplet
      );
      const next = moveClip({
        startTime: current.origin,
        duration: clip.duration,
        deltaSeconds: dx / pixelsPerSecond,
        pixelsPerStep,
        pixelsPerSecond,
        maxEndTime,
      });
      current.latest = next;
      setPreview(next); // React skips the render when the value is unchanged.
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      if (disabled) return;
      const current = drag.current;
      if (!current || current.pointerId !== event.pointerId) return;
      drag.current = null;
      setPreview(null);
      if (current.moved && current.latest !== current.origin) {
        Sync.moveClip(clip.id, current.latest);
      }
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      if (drag.current?.pointerId !== event.pointerId) return;
      drag.current = null;
      setPreview(null);
    },
  };

  /** True (once) if the click being handled is the tail of a drag and should be ignored. */
  const consumeDragClick = (event: MouseEvent) => {
    if (!didDrag.current) return false;
    didDrag.current = false;
    // Also stops Radix's Dialog.Trigger from toggling the editor.
    event.preventDefault();
    return true;
  };

  return { preview, bodyProps, consumeDragClick };
}
