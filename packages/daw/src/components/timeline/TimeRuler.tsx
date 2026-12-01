import { useUIStore } from "@/stores/use-ui-store";
import { TIMELINE_WIDTH_SECONDS } from "./constants";

export function TimeRuler() {
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);
  const marks = Array.from({ length: TIMELINE_WIDTH_SECONDS + 1 }, (_, i) => i);

  return (
    <div
      className="relative h-6 shrink-0 border-b border-slate-700"
      style={{ width: TIMELINE_WIDTH_SECONDS * pixelsPerSecond }}
    >
      {marks.map((second) => (
        <div
          key={second}
          className="absolute top-0 h-full border-l border-slate-800 text-[10px] text-slate-500"
          style={{ left: second * pixelsPerSecond }}
        >
          <span className="ml-1">{second}s</span>
        </div>
      ))}
    </div>
  );
}
