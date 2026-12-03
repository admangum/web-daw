interface SnapToGridOptions {
  clientX: number;
  /** Left edge of the element the click is measured against (`rect.left`). */
  rectLeft: number;
  /** Width of one grid step, which may be fractional. */
  pixelsPerStep: number;
  pixelsPerBeat: number;
  snapMethod?: "floor" | "round";
}

/**
 * Beats from the element's left edge to the grid line nearest `clientX`.
 * The result is negative when `clientX` is left of the element.
 */
export function snapToGrid({
  clientX,
  rectLeft,
  pixelsPerStep,
  pixelsPerBeat,
  snapMethod = "round",
}: SnapToGridOptions): number {
  const x = Math[snapMethod]((clientX - rectLeft) / pixelsPerStep) * pixelsPerStep;
  return x / pixelsPerBeat;
}
