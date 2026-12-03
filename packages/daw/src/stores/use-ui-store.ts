import { create } from "zustand";
import type { GridDivision } from "@/util/grid-interval";

interface UIState {
  selectedTrackId: string | null;
  editingTrackId: string | null;
  editingClipId: string | null;
  /** Horizontal zoom. Layout is in beats, so it is independent of bpm. */
  pixelsPerBeat: number;
  /** Grid step as a multiple of one beat. */
  gridDivision: GridDivision;
  gridTriplet: boolean;
  setSelectedTrackId: (id: string | null) => void;
  setEditingTrackId: (id: string | null) => void;
  setEditingClipId: (id: string | null) => void;
  setPixelsPerBeat: (value: number) => void;
  setGridDivision: (value: GridDivision) => void;
  setGridTriplet: (value: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  selectedTrackId: null,
  editingTrackId: null,
  editingClipId: null,
  pixelsPerBeat: 100,
  gridDivision: 1 / 2,
  gridTriplet: false,
  setSelectedTrackId: (selectedTrackId) => set({ selectedTrackId }),
  setEditingTrackId: (editingTrackId) => set({ editingTrackId }),
  setEditingClipId: (editingClipId) => set({ editingClipId }),
  setPixelsPerBeat: (pixelsPerBeat) => set({ pixelsPerBeat }),
  setGridDivision: (gridDivision) => set({ gridDivision }),
  setGridTriplet: (gridTriplet) => set({ gridTriplet }),
}));
