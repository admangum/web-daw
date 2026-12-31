import type { MouseEvent } from "react";
import { useShallow } from "zustand/react/shallow";
import { Clip } from "@/components/clip/Clip";
import { TIMELINE_WIDTH_BEATS } from "@/components/timeline/constants";
import * as Sync from "@/engine/sync";
import { usePixels } from "@/hooks";
import type { ClipData, TrackData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { snapToGrid } from "@/util";

interface Props {
  track: TrackData;
}

export function TrackLane({ track, ...props }: Props) {
  const { pixelsPerStep, pixelsPerBeat } = usePixels();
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
      pixelsPerBeat,
      snapMethod: "floor",
    });
    Sync.addClipAt(track.id, startTime);
  };

  const onClipClick = (clip: ClipData, isEditing: boolean) => {
    if (!isEditing) {
      Sync.removeClip(clip.id);
    }
  };

  const bg = "bg-transparent";

  return (
    <div
      {...props}
      className={`relative box-border h-18 shrink-0 border-b border-slate-800 ${bg}`}
      style={{
        width: TIMELINE_WIDTH_BEATS * pixelsPerBeat,
      }}
      onClick={onClick}
    >
      {clips.map((clip) => (
        <Clip
          key={clip.id}
          clip={clip}
          instrumentId={track.instrumentId}
          onClick={onClipClick}
          maxEndTime={TIMELINE_WIDTH_BEATS}
          pos={{ x: clip.startTime * pixelsPerBeat, y: 0 }}
          size={{ width: Math.max(4, clip.duration * pixelsPerBeat) }}
        />
      ))}
    </div>
  );
}
