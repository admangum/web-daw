import { useMemo, useState, type PointerEvent } from "react";
import { usePressAndHold } from "@/hooks";
import type { InstrumentID } from "@/instruments/catalog";
import type { ClipData } from "@/stores/types";
import { useUIStore } from "@/stores/use-ui-store";
import { Dialog } from "@/ui";
import { ClipContent } from "./ClipContent";
import { ClipEditor } from "./ClipEditor";
import { useClipEditor } from "./use-clip-editor";
import { DRAG_THRESHOLD_PX, useClipMove } from "./use-clip-move";
import { useClipResize } from "./use-clip-resize";

interface Pos {
  x: number;
  y: number;
}

interface Size {
  width: number;
}

interface Props {
  clip: ClipData;
  onClick: (clip: ClipData, isEditing: boolean) => void;
  pos: Pos;
  size: Size;
  /** The clip may not be resized to end after this time, in seconds. */
  maxEndTime: number;
  instrumentId: InstrumentID;
}

const HANDLE_CLASS =
  "absolute inset-y-0 z-10 w-1.5 cursor-ew-resize touch-none hover:bg-slate-200/40";

export function Clip({ clip, instrumentId, onClick, pos, size, maxEndTime, ...props }: Props) {
  const { isEditing, open, close } = useClipEditor(clip);
  const pixelsPerBeat = useUIStore((s) => s.pixelsPerBeat);
  const isAnyClipEditing = useUIStore((s) => s.editingClipId !== null);
  const { preview: resizePreview, getHandleProps } = useClipResize(clip, {
    maxEndTime,
    disabled: isAnyClipEditing,
  });

  const {
    preview: movePreview,
    bodyProps: moveProps,
    consumeDragClick,
  } = useClipMove(clip, { maxEndTime, disabled: isAnyClipEditing });

  const [clickPos, setClickPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const pressAndHoldProps = usePressAndHold(
    (event) => {
      setClickPos({ x: event.pageX, y: event.pageY });
      open();
    },
    // A press that travels this far is a drag, not a hold.
    { threshold: 300, moveTolerance: DRAG_THRESHOLD_PX }
  );

  // Press-and-hold and drag-to-move both listen to the clip body's pointer events.
  const bodyProps = {
    ...pressAndHoldProps,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      pressAndHoldProps.onPointerDown(event);
      moveProps.onPointerDown(event);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      pressAndHoldProps.onPointerMove(event);
      moveProps.onPointerMove(event);
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      pressAndHoldProps.onPointerUp();
      moveProps.onPointerUp(event);
    },
    onPointerCancel: (event: PointerEvent<HTMLElement>) => {
      pressAndHoldProps.onPointerCancel();
      moveProps.onPointerCancel(event);
    },
  };

  // While the clip is being dragged or resized, show the in-progress bounds instead of the
  // stored ones. A moved clip's sounds shift with it.
  const shownClip = useMemo(() => {
    if (resizePreview) return { ...clip, ...resizePreview };
    if (movePreview !== null) {
      const delta = movePreview - clip.startTime;
      return {
        ...clip,
        startTime: movePreview,
        sounds: clip.sounds.map((s) => ({ ...s, startTime: s.startTime + delta })),
      };
    }
    return clip;
  }, [clip, resizePreview, movePreview]);
  let x = pos.x;
  let width = size.width;
  if (resizePreview) {
    x = resizePreview.startTime * pixelsPerBeat;
    width = Math.max(4, resizePreview.duration * pixelsPerBeat);
  } else if (movePreview !== null) {
    x = movePreview * pixelsPerBeat;
  }

  return (
    <Dialog.Root {...props} open={isEditing} modal={false}>
      <Dialog.Trigger asChild>
        <ClipContent
          title="Click to remove. Long click to edit."
          onClick={(event) => {
            if (consumeDragClick(event)) return;
            onClick(clip, useUIStore.getState().editingClipId !== null);
          }}
          {...bodyProps}
          className="absolute h-18 cursor-grab touch-none overflow-hidden bg-slate-800/80 transition-colors delay-100 duration-300 hover:bg-slate-700/80 active:cursor-grabbing active:bg-slate-700/80"
          style={{
            translate: `${x}px var(--tw-translate-y)`,
            width,
          }}
          clip={shownClip}
        >
          {!isAnyClipEditing && (
            <>
              <div
                aria-label="Resize clip start"
                className={`${HANDLE_CLASS} left-0`}
                {...getHandleProps("left")}
              />
              <div
                aria-label="Resize clip end"
                className={`${HANDLE_CLASS} right-0`}
                {...getHandleProps("right")}
              />
            </>
          )}
        </ClipContent>
      </Dialog.Trigger>
      <Dialog.Content
        className="size-full bg-transparent"
        portalContainer={document.getElementById("main")}
      >
        <ClipEditor
          onCloseClick={close}
          clip={clip}
          instrumentId={instrumentId}
          style={{ transformOrigin: `${clickPos.x}px ${clickPos.y}px` }}
        />
      </Dialog.Content>
    </Dialog.Root>
  );
}
