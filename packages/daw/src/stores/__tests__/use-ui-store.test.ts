import { beforeEach, describe, expect, it } from "vitest";
import { useUIStore } from "@/stores/use-ui-store";

describe("useUIStore grid interval", () => {
  beforeEach(() => {
    useUIStore.setState({ gridDivision: 1, gridTriplet: false });
  });

  it("defaults to a one-beat, non-triplet grid", () => {
    const { gridDivision, gridTriplet } = useUIStore.getInitialState();
    expect(gridDivision).toBe(1 / 2);
    expect(gridTriplet).toBe(false);
  });

  it("sets the grid division", () => {
    useUIStore.getState().setGridDivision(1 / 8);
    expect(useUIStore.getState().gridDivision).toBe(1 / 8);
  });

  it("sets triplet mode independently of the division", () => {
    useUIStore.getState().setGridDivision(4);
    useUIStore.getState().setGridTriplet(true);
    expect(useUIStore.getState()).toMatchObject({ gridDivision: 4, gridTriplet: true });
  });
});
