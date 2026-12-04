import { useEffect, useState } from "react";
import { addTrack, MAX_BPM, MIN_BPM, pause, play, setBpm, stop } from "@/engine/sync";
import { useProjectStore } from "@/stores/use-project-store";
import { useTransportStore } from "@/stores/use-transport-store";
import { ButtonAddTrack } from "@/ui/Button/ButtonAddTrack";
import { ButtonPause } from "@/ui/Button/ButtonPause";
import { ButtonPlay } from "@/ui/Button/ButtonPlay";
import { ButtonStop } from "@/ui/Button/ButtonStop";
import { GridStepToggle } from "./GridStepToggle";

function BpmInput() {
  const bpm = useProjectStore((s) => s.bpm);
  // While editing, hold the raw text so partial entries like "1" aren't clamped mid-typing.
  const [draft, setDraft] = useState<string | null>(null);

  // Create an initial track if none exists
  useEffect(() => {
    if (useProjectStore.getState().tracks.length === 0) addTrack();
  }, []);

  const commit = () => {
    const value = Number(draft);
    if (draft !== null && draft.trim() !== "" && Number.isFinite(value)) setBpm(value);
    setDraft(null);
  };

  return (
    <label className="flex items-center gap-1 text-sm font-light text-slate-300">
      <input
        type="number"
        aria-label="BPM"
        min={MIN_BPM}
        max={MAX_BPM}
        value={draft ?? bpm}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setDraft(null);
        }}
        className="w-16 rounded bg-slate-800 px-1.5 py-0.5 text-slate-200"
      />
      bpm
    </label>
  );
}

export function TransportBar() {
  const isPlaying = useTransportStore((s) => s.isPlaying);
  return (
    <div className="flex h-22 shrink-0 items-center border-b border-slate-800 px-4">
      <div className="flex flex-1/3 flex-col">
        <h1 className="flex-1/3 text-2xl font-light text-slate-300">Untitled</h1>
        <BpmInput />
      </div>
      <div className="flex flex-1/3 justify-center gap-2">
        {isPlaying ? (
          <ButtonPause
            title="Pause"
            style={isPlaying ? { backgroundColor: "var(--color-emerald-600)" } : {}}
            onClick={() => {
              return pause();
            }}
          />
        ) : (
          <ButtonPlay
            title="Play"
            style={{ backgroundColor: "var(--color-emerald-600)" }}
            onClick={() => {
              return play();
            }}
          />
        )}
        <ButtonStop title="Stop" onClick={() => stop()} />
      </div>
      <div className="flex flex-1/3">
        <div className="flex flex-none justify-start">
          <GridStepToggle />
        </div>
        <div className="flex flex-1/2 justify-end">
          <ButtonAddTrack
            title="Add track"
            onClick={() => {
              addTrack();
            }}
          />
        </div>
      </div>
    </div>
  );
}
