import { Grid } from "@/components/grid/Grid";
import { GridRow } from "@/components/grid/GridRow";
import { TrackLane } from "@/components/track/TrackLane";
import { usePixels } from "@/hooks";
import { useProjectStore } from "@/stores/use-project-store";
import { TIMELINE_WIDTH_BEATS } from "./constants";
import { Playhead } from "./Playhead";

interface Props {
  className?: string;
}

export function Timeline({ ...props }: Props) {
  const tracks = useProjectStore((s) => s.tracks);
  const { pixelsPerStep, pixelsPerBeat } = usePixels();
  return (
    <div {...props}>
      <div style={{ width: TIMELINE_WIDTH_BEATS * pixelsPerBeat }}>
        <Grid spacing={pixelsPerStep}>
          {tracks.map((track) => (
            <GridRow key={track.id} id={track.id} enabled={true}>
              <TrackLane track={track} />
            </GridRow>
          ))}
          <Playhead />
        </Grid>
      </div>
    </div>
  );
}
