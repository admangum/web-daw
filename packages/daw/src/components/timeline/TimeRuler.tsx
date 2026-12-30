import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";
import { TIMELINE_WIDTH_BEATS } from "./constants";

function formatTime(totalMs: number) {
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  // When zoom controls are implemented, millisecond display could become useful
  // const ms = Math.floor(totalMs % 1000);
  const pad = (num: number, size = 2) => String(num).padStart(size, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

const MIN_PIXELS_PER_MARK = 70;

export function TimeRuler() {
  const pixelsPerBeat = useUIStore((s) => s.pixelsPerBeat);
  const bps = useProjectStore((s) => s.bpm) / 60;
  const pixelsPerSecond = bps * pixelsPerBeat;
  const marks = Array.from({ length: Math.ceil(TIMELINE_WIDTH_BEATS / bps) }, (_, i) => i);
  const markN = Math.ceil(MIN_PIXELS_PER_MARK / pixelsPerSecond);
  return (
    <div
      className="relative h-6 shrink-0 border-b border-slate-700"
      style={{ width: TIMELINE_WIDTH_BEATS * pixelsPerBeat }}
    >
      {marks.map(
        (mark) =>
          mark % markN === 0 && (
            <div
              key={mark}
              className="absolute flex h-full items-center border-l border-slate-800 align-middle text-[10px] text-slate-500"
              style={{ transform: `translateX(${mark * pixelsPerSecond - 1}px)` }}
            >
              <span className="ml-1">{formatTime(mark * 1000)}</span>
            </div>
          )
      )}
    </div>
  );
}
