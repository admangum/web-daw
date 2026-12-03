import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useClipMove } from "@/components/clip/use-clip-move";
import * as Sync from "@/engine/sync";
import type { ClipData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";

vi.mock("@/engine/sync", () => ({
  moveClip: vi.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const clip: ClipData = {
  id: "c1",
  trackId: "t1",
  startTime: 4,
  duration: 5,
  offset: 0,
  sounds: [],
};

let result: ReturnType<typeof useClipMove>;

function Harness({ disabled }: { disabled: boolean }) {
  result = useClipMove(clip, { maxEndTime: 60, disabled });
  return null;
}

let container: HTMLDivElement;
let root: Root | null;

function render(disabled = false) {
  act(() => {
    root!.render(<Harness disabled={disabled} />);
  });
}

/** A minimal stand-in for a React pointer event; jsdom has no `setPointerCapture`. */
const pointer = (clientX: number, extra: { button?: number; pointerId?: number } = {}) =>
  ({
    button: 0,
    pointerId: 1,
    clientX,
    currentTarget: { setPointerCapture: vi.fn() },
    ...extra,
  }) as never;

const down = (x: number, extra?: Parameters<typeof pointer>[1]) =>
  act(() => result.bodyProps.onPointerDown(pointer(x, extra)));
const move = (x: number, extra?: Parameters<typeof pointer>[1]) =>
  act(() => result.bodyProps.onPointerMove(pointer(x, extra)));
const up = (x: number, extra?: Parameters<typeof pointer>[1]) =>
  act(() => result.bodyProps.onPointerUp(pointer(x, extra)));
const cancel = () => act(() => result.bodyProps.onPointerCancel(pointer(0)));

const clickEvent = () => ({ preventDefault: vi.fn() });
const consume = (event: ReturnType<typeof clickEvent>) => result.consumeDragClick(event as never);

beforeEach(() => {
  vi.clearAllMocks();
  // 120 bpm at 80px/s: a beat is 40px (0.5s), so an 80px drag is 1s.
  useUIStore.setState({ pixelsPerSecond: 80, gridDivision: 1, gridTriplet: false });
  useProjectStore.setState({ bpm: 120 });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  render();
});

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  root = null;
  container.remove();
});

describe("useClipMove", () => {
  it("previews a drag and commits the new start time on release", () => {
    down(0);
    move(80);
    expect(result.preview).toBe(5);

    up(80);

    expect(result.preview).toBeNull();
    expect(Sync.moveClip).toHaveBeenCalledTimes(1);
    expect(Sync.moveClip).toHaveBeenCalledWith("c1", 5);
  });

  it("ignores movement below the drag threshold", () => {
    down(0);
    move(2);
    expect(result.preview).toBeNull();

    up(2);

    expect(Sync.moveClip).not.toHaveBeenCalled();
  });

  it("snaps the preview to the nearest beat", () => {
    down(0);
    move(30); // 0.375s => 4.375s, nearest beat is 4.5s

    expect(result.preview).toBe(4.5);
  });

  it("snaps the preview to the current grid interval", () => {
    useUIStore.setState({ gridDivision: 1 / 2 }); // a step is 20px, or 0.25s
    down(0);
    move(25); // 0.3125s => 4.3125s, nearest step is 4.25s

    expect(result.preview).toBe(4.25);
  });

  it("does not commit when the drag ends where it started", () => {
    down(0);
    move(80);
    move(0);

    up(0);

    expect(Sync.moveClip).not.toHaveBeenCalled();
  });

  it("ignores presses from non-primary buttons", () => {
    down(0, { button: 2 });
    move(80);

    expect(result.preview).toBeNull();
  });

  it("ignores moves from a different pointer", () => {
    down(0, { pointerId: 1 });
    move(80, { pointerId: 2 });

    expect(result.preview).toBeNull();
  });

  it("clears the preview and does not commit on pointer cancel", () => {
    down(0);
    move(80);
    cancel();
    expect(result.preview).toBeNull();

    up(80);

    expect(Sync.moveClip).not.toHaveBeenCalled();
  });

  describe("when disabled mid-drag (the clip editor opens)", () => {
    beforeEach(() => {
      down(0);
      move(80);
      expect(result.preview).toBe(5);
      render(true);
    });

    it("clears the preview", () => {
      expect(result.preview).toBeNull();
    });

    it("does not commit on release", () => {
      up(80);

      expect(Sync.moveClip).not.toHaveBeenCalled();
    });

    it("ignores further movement", () => {
      move(160);

      expect(result.preview).toBeNull();
    });

    it("does not swallow the next click", () => {
      const event = clickEvent();

      expect(consume(event)).toBe(false);
      expect(event.preventDefault).not.toHaveBeenCalled();
    });

    it("drags normally again once re-enabled", () => {
      render(false);

      down(0);
      move(80);
      up(80);

      expect(Sync.moveClip).toHaveBeenCalledWith("c1", 5);
    });
  });

  describe("consumeDragClick", () => {
    it("swallows the click that follows a drag, once", () => {
      down(0);
      move(80);
      up(80);
      const first = clickEvent();
      const second = clickEvent();

      expect(consume(first)).toBe(true);
      expect(first.preventDefault).toHaveBeenCalled();
      expect(consume(second)).toBe(false);
      expect(second.preventDefault).not.toHaveBeenCalled();
    });

    it("lets a plain click through", () => {
      down(0);
      up(0);

      expect(consume(clickEvent())).toBe(false);
    });
  });
});
