interface SnapToGridOptions {
  clientX: number;
  /** Left edge of the element the click is measured against (`rect.left`). */
  rectLeft: number;
  /** Width of one grid step, which may be fractional. */
  pixelsPerStep: number;
  pixelsPerSecond: number;
  snapMethod?: "floor" | "round";
}

/**
 * Seconds from the element's left edge to the grid line nearest `clientX`.
 * The result is negative when `clientX` is left of the element.
 */
export function snapToGrid({
  clientX,
  rectLeft,
  pixelsPerStep,
  pixelsPerSecond,
  snapMethod = "round",
}: SnapToGridOptions): number {
  const x = Math[snapMethod]((clientX - rectLeft) / pixelsPerStep) * pixelsPerStep;
  return x / pixelsPerSecond;
}
