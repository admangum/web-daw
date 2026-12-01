import { useEffect, useRef, type PointerEvent } from "react";

const DEFAULT_THRESHOLD_MILLISECONDS = 250;

type Milliseconds = number;

interface Options {
  /**
   * Time in milliseconds before
   * callback is triggered
   */
  threshold?: Milliseconds;
  /**
   * Pixels the pointer may travel horizontally or vertically from where it was pressed before the
   * hold is cancelled. Unlimited by default.
   */
  moveTolerance?: number;
}

export function usePressAndHold(
  onPressAndHold: (event: PointerEvent) => void,
  { threshold = DEFAULT_THRESHOLD_MILLISECONDS, moveTolerance = Infinity }: Options = {}
) {
  const timer = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const callback = useRef(onPressAndHold);

  useEffect(() => {
    callback.current = onPressAndHold;
  });

  function clear() {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }

  useEffect(() => clear, []);

  const onPointerDown = (event: PointerEvent) => {
    clear();
    origin.current = { x: event.clientX, y: event.clientY };
    timer.current = window.setTimeout(() => {
      timer.current = null;
      callback.current(event);
    }, threshold);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (timer.current === null) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    if (Math.hypot(dx, dy) > moveTolerance) clear();
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: clear,
    onPointerLeave: clear,
    onPointerCancel: clear,
  };
}
