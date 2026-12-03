import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ClipEditor } from "@/components/clip/ClipEditor";
import * as Sync from "@/engine/sync";
import type { ClipData } from "@/stores/types";
import { useProjectStore } from "@/stores/use-project-store";
import { useUIStore } from "@/stores/use-ui-store";

vi.mock("@/engine/sync", () => ({
  addSoundAt: vi.fn(),
  removeSound: vi.fn(),
  playTrackInstrument: vi.fn(),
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

let container: HTMLDivElement;
let root: Root | null;

function render(c: ClipData = clip) {
  act(() => {
    root!.render(<ClipEditor clip={c} onCloseClick={vi.fn()} />);
  });
}

/** Clicks the first note row at `clientX`, with the row's left edge at 0. */
function clickRow(clientX: number) {
  const row = container.querySelector<HTMLDivElement>("div.box-border.items-center.border-b")!;
  row.getBoundingClientRect = () => ({ left: 0 }) as DOMRect;
  act(() => {
    row.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX }));
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollTo = vi.fn();
  // 120 bpm at 80px/s: a beat is 40px (0.5s).
  useUIStore.setState({ pixelsPerSecond: 80, gridDivision: 1, gridTriplet: false });
  useProjectStore.setState({ bpm: 120 });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  root = null;
  container.remove();
});

describe("ClipEditor", () => {
  it("adds a one-beat note on the default grid", () => {
    render();
    clickRow(50); // floors to the beat at 40px => 0.5s into the clip

    expect(Sync.addSoundAt).toHaveBeenCalledWith("c1", expect.any(Number), 4.5, 0.5);
  });

  it("snaps a new note to the grid step and makes it one step long", () => {
    useUIStore.setState({ gridDivision: 1 / 4 }); // 10px, 0.125s
    render();
    clickRow(37); // floors to 30px => 0.375s into the clip

    expect(Sync.addSoundAt).toHaveBeenCalledWith("c1", expect.any(Number), 4.375, 0.125);
  });

  it("uses a triplet step length when triplets are on", () => {
    useUIStore.setState({ gridDivision: 1 / 2, gridTriplet: true }); // 40/3px
    render();
    clickRow(30); // floors to 2 steps => 26.67px

    const [, , startTime, duration] = vi.mocked(Sync.addSoundAt).mock.calls[0]!;
    expect(startTime).toBeCloseTo(4 + 1 / 3);
    expect(duration).toBeCloseTo(1 / 6);
  });

  it("draws a note as wide as its duration", () => {
    render({
      ...clip,
      sounds: [
        {
          id: "s1",
          clipId: "c1",
          startTime: 4,
          duration: 0.125,
          offset: 0,
          midiNote: 60 as never,
        },
      ],
    });
    const note = container.querySelector<HTMLElement>("div.absolute.cursor-pointer");

    expect(note?.style.width).toBe("10px");
  });
});
