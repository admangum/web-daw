import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GridStepToggle } from "@/components/transport/GridStepToggle";
import { useUIStore } from "@/stores/use-ui-store";
import { GRID_DIVISIONS } from "@/util/grid-interval";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const buttons = () => [...container.querySelectorAll("button")];

function button(label: string) {
  const match = buttons().find((b) => b.textContent === label);
  if (!match) throw new Error(`No button labelled ${label}`);
  return match;
}

function click(label: string) {
  act(() => {
    button(label).click();
  });
}

/** Labels of the buttons highlighted as selected. */
const highlighted = () =>
  buttons()
    .filter((b) => b.classList.contains("bg-yellow-500"))
    .map((b) => b.textContent);

beforeEach(() => {
  useUIStore.setState({ gridDivision: 1 / 2 });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root.render(<GridStepToggle />);
  });
});

afterEach(() => {
  act(() => {
    root.unmount();
  });
  container.remove();
});

describe("GridStepToggle", () => {
  it("renders a button for each grid division, in order", () => {
    expect(buttons().map((b) => b.textContent)).toEqual(GRID_DIVISIONS.map((d) => d.label));
  });

  it("highlights only the store's current division", () => {
    expect(highlighted()).toEqual(["1/2"]);
  });

  it.each(GRID_DIVISIONS)("sets the grid division when $label is clicked", ({ label, value }) => {
    // Start elsewhere, so that every click has to change the store
    act(() => {
      useUIStore.setState({ gridDivision: value === 1 ? 2 : 1 });
    });

    click(label);

    expect(useUIStore.getState().gridDivision).toBe(value);
    expect(highlighted()).toEqual([label]);
  });

  it("follows changes made to the store elsewhere", () => {
    act(() => {
      useUIStore.getState().setGridDivision(2);
    });

    expect(highlighted()).toEqual(["2"]);
  });

  it("keeps the division selected when it is clicked again", () => {
    click("1/4");
    click("1/4");

    expect(useUIStore.getState().gridDivision).toBe(1 / 4);
    expect(highlighted()).toEqual(["1/4"]);
  });

  it("styles whole numbers and fractions differently", () => {
    expect(button("1/4").classList).toContain("diagonal-fractions");
    expect(button("2").classList).toContain("tabular-nums");
  });

  it("reports the store's current division to assistive technology", () => {
    const checked = buttons().filter((b) => b.getAttribute("aria-checked") === "true");

    expect(checked.map((b) => b.textContent)).toEqual(["1/2"]);

    act(() => {
      useUIStore.getState().setGridDivision(2);
    });

    expect(button("2").getAttribute("aria-checked")).toBe("true");
    expect(button("1/2").getAttribute("aria-checked")).toBe("false");
  });
});
