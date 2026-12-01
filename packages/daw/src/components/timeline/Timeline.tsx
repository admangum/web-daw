import { Grid } from "@/components/grid/Grid";
import { GridRow } from "@/components/grid/GridRow";
import { TrackLane } from "@/components/track/TrackLane";
import { usePixels } from "@/hooks";
import { useProjectStore } from "@/stores/use-project-store";
import { Playhead } from "./Playhead";
import { TimeRuler } from "./TimeRuler";

interface Props {
  className?: string;
}

export function Timeline({ ...props }: Props) {
  const tracks = useProjectStore((s) => s.tracks);
  const { pixelsPerBeat } = usePixels();
  return (
    <div {...props}>
      <TimeRuler />
      <Grid spacing={pixelsPerBeat}>
        {tracks.map((track) => (
          <GridRow key={track.id} id={track.id}>
            <TrackLane track={track} />
          </GridRow>
        ))}
        <Playhead />
      </Grid>
    </div>
  );
}
