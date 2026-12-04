import { setTrackInstrument } from "@/engine/sync";
import { instrumentOptions } from "@/instruments/catalog";
import type { TrackData } from "@/stores/types";
import { Select } from "@/ui";

interface Props {
  track: TrackData;
}

export function TrackInstrumentSelector({ track }: Props) {
  const onValueChange = (value: string) => {
    setTrackInstrument(track.id, value);
  };
  return (
    <Select
      disabled={instrumentOptions.length === 1}
      placeholder="Select an instrument..."
      items={instrumentOptions}
      value={track.instrumentId}
      onValueChange={onValueChange}
    />
  );
}
