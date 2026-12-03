import type { MouseEvent } from "react";
import { useShallow } from "zustand/react/shallow";
import { Clip } from "@/components/clip/Clip";
import { TIMELINE_WIDTH_SECONDS } from "@/components/timeline/constants";
import * as Sync from "@/engine/sync";
import { usePixels } from "@/hooks";
import type { ClipData, TrackData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";
import { snapToGrid } from "@/util";

interface Props {
  track: TrackData;
}

export function TrackLane({ track, ...props }: Props) {
  const isSelected = useUIStore((s) => s.selectedTrackId === track.id);
  const { pixelsPerStep, pixelsPerSecond } = usePixels();
  const clips = useProjectStore(useShallow((s) => s.clips.filter((c) => c.trackId === track.id)));

  const onClick = (e: MouseEvent) => {
    // Only proceed if the lane itself was clicked. Clicking anything
    // already in the lane (like a clip) should not be handled here.
    if (e.target !== e.currentTarget) {
      return;
    }
    const startTime = snapToGrid({
      clientX: e.clientX,
      rectLeft: e.currentTarget.getBoundingClientRect().left,
      pixelsPerStep,
      pixelsPerSecond,
      snapMethod: "floor",
    });
    Sync.addClipAt(track.id, startTime);
  };

  const onClipClick = (clip: ClipData, isEditing: boolean) => {
    if (!isEditing) {
      Sync.removeClip(clip.id);
    }
  };

  const bg = isSelected
    ? "bg-[repeating-linear-gradient(135deg,--alpha(var(--color-slate-200)/12%)_0,--alpha(var(--color-slate-200)/12%)_1px,transparent_0,transparent_50%)] bg-size-[10px_10px] bg-top-left"
    : "bg-transparent";

  return (
    <div
      {...props}
      className={`relative h-18 shrink-0 border-b border-slate-700 ${bg}`}
      style={{
        width: TIMELINE_WIDTH_SECONDS * pixelsPerSecond,
      }}
      onClick={onClick}
    >
      {clips.map((clip) => (
        <Clip
          key={clip.id}
          clip={clip}
          onClick={onClipClick}
          maxEndTime={TIMELINE_WIDTH_SECONDS}
          pos={{ x: clip.startTime * pixelsPerSecond, y: 0 }}
          size={{ width: Math.max(4, clip.duration * pixelsPerSecond) }}
        />
      ))}
    </div>
  );
}
