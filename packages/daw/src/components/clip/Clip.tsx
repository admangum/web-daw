import { Dialog } from "@/ui";
import type { ClipData } from "../../stores/types";
import { useMemo, useState } from "react";
import { usePressAndHold } from "../../hooks";
import { ClipEditor } from "./ClipEditor";
import { useUIStore } from "../../stores/useUIStore";
import { ClipContent } from "./ClipContent";
import { useClipEditor } from "./use-clip-editor";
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
}

const HANDLE_CLASS =
  "absolute inset-y-0 z-10 w-1.5 cursor-ew-resize touch-none hover:bg-slate-200/40";

export function Clip({ clip, onClick, pos, size, maxEndTime, ...props }: Props) {
  const { isEditing, open, close } = useClipEditor(clip);
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);
  const isAnyClipEditing = useUIStore((s) => s.editingClipId !== null);
  const { preview, getHandleProps } = useClipResize(clip, {
    maxEndTime,
    disabled: isAnyClipEditing,
  });

  const [clickPos, setClickPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const pressAndHoldProps = usePressAndHold(
    (event) => {
      setClickPos({ x: event.pageX, y: event.pageY });
      open();
    },
    { threshold: 300 }
  );

  // While an edge is being dragged, show the in-progress bounds instead of the stored ones.
  const shownClip = useMemo(() => (preview ? { ...clip, ...preview } : clip), [clip, preview]);
  const x = preview ? preview.startTime * pixelsPerSecond : pos.x;
  const width = preview ? Math.max(4, preview.duration * pixelsPerSecond) : size.width;

  return (
    <Dialog.Root {...props} open={isEditing} modal={false}>
      <Dialog.Trigger asChild>
        <ClipContent
          title="Click to remove"
          onClick={() => onClick(clip, useUIStore.getState().editingClipId !== null)}
          {...pressAndHoldProps}
          className="absolute h-18 cursor-pointer overflow-hidden bg-slate-700/80 transition-colors delay-100 duration-300 hover:bg-slate-500/80 active:bg-slate-400/80"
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
          style={{ transformOrigin: `${clickPos.x}px ${clickPos.y}px` }}
        />
      </Dialog.Content>
    </Dialog.Root>
  );
}
