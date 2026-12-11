import type { LoopSettings } from "@/stores/types";

export const MIN_LOOP_BEATS = 0.125;

/**
 * Applies a partial change to loop settings. Non-finite values are ignored, and the region stays at
 * or after beat 0 and at least `MIN_LOOP_BEATS` long. Changing only the start stops it short of the
 * end; otherwise the end gives way.
 */
export function applyLoopPatch(current: LoopSettings, patch: Partial<LoopSettings>): LoopSettings {
  const hasStart = Number.isFinite(patch.start);
  const hasEnd = Number.isFinite(patch.end);
  let start = hasStart ? patch.start! : current.start;
  const end = hasEnd ? patch.end! : current.end;

  if (hasStart && !hasEnd) start = Math.min(start, end - MIN_LOOP_BEATS);
  start = Math.max(0, start);

  return {
    enabled: patch.enabled ?? current.enabled,
    start,
    end: Math.max(end, start + MIN_LOOP_BEATS),
  };
}
