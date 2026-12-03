import { useMemo, type ComponentProps } from "react";
import type { ClipData } from "@/stores/types";
import { useUIStore } from "@/stores/use-ui-store";
import { layoutSounds, SOUND_RECT_HEIGHT } from "./util/preview-layout";

// Matches the `h-18` class applied to the clip in Clip.tsx.
const CLIP_HEIGHT = 72;

interface Props extends ComponentProps<"div"> {
  clip: ClipData;
}
export function ClipContent({ clip, children, ...props }: Props) {
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);
  const rects = useMemo(
    () => layoutSounds(clip, pixelsPerSecond, CLIP_HEIGHT),
    [clip, pixelsPerSecond]
  );

  return (
    <div {...props}>
      {rects.map((r) => (
        <div
          key={r.id}
          className="pointer-events-none absolute px-0.5"
          style={{
            width: r.width,
            height: SOUND_RECT_HEIGHT,
            translate: `${r.x}px ${r.y}px`,
          }}
        >
          <div className="pointer-events-none h-full w-full rounded-[1px] bg-slate-200/80" />
        </div>
      ))}
      {children}
    </div>
  );
}
