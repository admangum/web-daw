import { useId, useMemo, type ComponentProps } from "react";
import type { ClipData } from "@/stores/types";
import { useUIStore } from "@/stores/use-ui-store";
import { SoundRect } from "./SoundRect";
import { layoutSounds, SOUND_RECT_HEIGHT } from "./util/preview-layout";

interface Props extends ComponentProps<"div"> {
  clip: ClipData;
  clipHeight: number;
}
export function ClipContent({ clip, clipHeight, children, ...props }: Props) {
  const pixelsPerBeat = useUIStore((s) => s.pixelsPerBeat);
  const { inLoopRects, outsideLoopRects } = useMemo(
    () => layoutSounds(clip, pixelsPerBeat, clipHeight),
    [clip, clipHeight, pixelsPerBeat]
  );
  const loopPatternId = useId();
  const loopWidth = clip.loop.enabled ? (clip.loop.end - clip.loop.start) * pixelsPerBeat : 0;
  const loopStartX = clip.loop.enabled ? clip.loop.start * pixelsPerBeat : 0;
  const clipWidth = clip.duration * pixelsPerBeat;

  return (
    <div {...props}>
      <svg width="100%" height="100%" className="pointer-events-none">
        {clip.loop.enabled && (
          <defs>
            <pattern
              id={loopPatternId}
              patternUnits="userSpaceOnUse"
              x={loopStartX}
              y={0}
              width={loopWidth}
              height={clipHeight}
              viewBox={`${loopStartX} 0 ${loopWidth} ${clipHeight}`}
            >
              {inLoopRects.map(({ id, ...r }) => (
                <SoundRect key={id} {...r} height={SOUND_RECT_HEIGHT} />
              ))}
            </pattern>
          </defs>
        )}
        {outsideLoopRects.map(({ id, ...r }) => (
          <SoundRect key={id} {...r} height={SOUND_RECT_HEIGHT} />
        ))}
        {clip.loop.enabled && (
          <rect
            fill={`url(#${loopPatternId})`}
            x={loopStartX}
            y={0}
            width={Math.max(0, clipWidth - loopStartX)}
            height={clipHeight}
            className="pointer-events-none"
          />
        )}
      </svg>
      {children}
    </div>
  );
}
