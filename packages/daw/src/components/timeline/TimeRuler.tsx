import { useUIStore } from "@/stores/use-ui-store";
import { BEATS_PER_BAR, TIMELINE_WIDTH_BEATS } from "./constants";

export function TimeRuler() {
  const pixelsPerBeat = useUIStore((s) => s.pixelsPerBeat);
  const marks = Array.from({ length: TIMELINE_WIDTH_BEATS + 1 }, (_, i) => i);

  return (
    <div
      className="relative h-6 shrink-0 border-b border-slate-700"
      style={{ width: TIMELINE_WIDTH_BEATS * pixelsPerBeat }}
    >
      {marks.map((beat) => (
        <div
          key={beat}
          className="absolute top-0 h-full border-l border-slate-800 text-[10px] text-slate-500"
          style={{ left: beat * pixelsPerBeat }}
        >
          {beat % BEATS_PER_BAR === 0 && <span className="ml-1">{beat / BEATS_PER_BAR + 1}</span>}
        </div>
      ))}
    </div>
  );
}
