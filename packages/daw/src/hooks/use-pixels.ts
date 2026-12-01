import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";

export function usePixels() {
  const bpm = useProjectStore((s) => s.bpm);
  const pixelsPerSecond = useUIStore((s) => s.pixelsPerSecond);
  const pixelsPerBeat = Math.round(pixelsPerSecond / (bpm / 60));
  return { pixelsPerBeat, pixelsPerSecond };
}
