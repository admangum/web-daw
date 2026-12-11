import { create } from "zustand";

interface TransportState {
  isPlaying: boolean;
  /** Snapshot only, written on pause/seek/stop — never on every tick. The
   *  live playhead reads AudioContext.currentTime directly instead, so
   *  playback doesn't push a store update dozens of times a second. */
  playbackPosition: number;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackPosition: (position: number) => void;
}

export const useTransportStore = create<TransportState>((set) => ({
  isPlaying: false,
  playbackPosition: 0,
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setPlaybackPosition: (playbackPosition) => set({ playbackPosition }),
}));
