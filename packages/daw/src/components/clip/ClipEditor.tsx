import { useCallback, useState, type CSSProperties, type MouseEvent } from "react";
import { noteToMidiNote, type MidiNote, type Note } from "audio-engine";
import { Grid } from "@/components/grid/Grid";
import { GridRow } from "@/components/grid/GridRow";
import { KEY_HEIGHT, NOTES_TOP_DOWN } from "@/components/piano/constants";
import { Keyboard } from "@/components/piano/Keyboard";
import { scrollTopForNote } from "@/components/piano/util/key-layout";
import { Sound } from "@/components/sound/Sound";
import { Playhead } from "@/components/timeline/Playhead";
import { TimeRuler } from "@/components/timeline/TimeRuler";
import { TimeRulerSpacer } from "@/components/timeline/TimeRulerSpacer";
import * as Sync from "@/engine/sync";
import { usePixels } from "@/hooks";
import { getInstrumentDef, type InstrumentID } from "@/instruments/catalog";
import type { ClipData, SoundData } from "@/stores/types";
import { Button } from "@/ui";
import { snapToGrid } from "@/util";

interface Props {
  clip: ClipData;
  instrumentId: InstrumentID;
  onCloseClick: () => void;
  style?: CSSProperties;
}
export function ClipEditor({ clip, instrumentId, onCloseClick, style }: Props) {
  const { pixelsPerStep, pixelsPerBeat } = usePixels();

  /** The note to center on, captured once when the editor mounts */
  const [initialNote] = useState(() => {
    const [lowest] = clip.sounds.map((s) => s.midiNote).sort((a, b) => a - b);
    return lowest ?? noteToMidiNote("C3");
  });

  const gridRef = useCallback(
    function centerActiveNote(node: HTMLDivElement | null) {
      node?.scrollTo(0, scrollTopForNote(initialNote, node.clientHeight));
    },
    [initialNote]
  );

  const onPianoKeyPress = (midiNote: MidiNote) => {
    Sync.playTrackInstrument(clip.trackId, midiNote);
  };

  const onGridRowClick = (e: MouseEvent<HTMLDivElement>, rowId: string) => {
    e.stopPropagation();
    const midiNote = parseInt(rowId || "0", 10) as MidiNote;
    const startTime =
      clip.startTime +
      snapToGrid({
        clientX: e.clientX,
        rectLeft: e.currentTarget.getBoundingClientRect().left,
        pixelsPerStep,
        pixelsPerBeat,
        snapMethod: "floor",
      });
    // A new note is one grid step long.
    Sync.addSoundAt(clip.id, midiNote, startTime, pixelsPerStep / pixelsPerBeat);
  };

  const onSoundClick = (e: MouseEvent<HTMLDivElement>, sound: SoundData) => {
    e.stopPropagation();
    Sync.removeSound(clip.id, sound.id);
  };

  const soundsByNote = new Map<MidiNote, SoundData[]>();
  for (const sound of clip.sounds) {
    const list = soundsByNote.get(sound.midiNote);
    if (list) list.push(sound);
    else soundsByNote.set(sound.midiNote, [sound]);
  }

  const instrumentDef = getInstrumentDef(instrumentId);
  const supportedNotes =
    instrumentDef?.kind === "sampler"
      ? Object.keys(instrumentDef.options.sampleURLMap).map((note) => noteToMidiNote(note as Note))
      : NOTES_TOP_DOWN;
  return (
    <div
      style={style}
      className="ease size-full scale-100 border-slate-700 bg-slate-900 opacity-100 transition duration-300 starting:scale-0 starting:opacity-0"
    >
      <div
        ref={gridRef}
        className="grid h-full w-full scrollbar-none grid-cols-[--spacing(36)_1fr] grid-rows-[--h-6_1fr] overflow-auto"
      >
        <Button.Close className="absolute top-8 right-2 z-40" onClick={onCloseClick} />
        {/* <!-- Top Left (0,0): Completely frozen --> */}
        <div className="sticky top-0 left-0 z-30 bg-slate-900">
          <TimeRulerSpacer />
        </div>

        {/* <!-- Top Right (0,1): Sticks vertically, scrolls horizontally --> */}
        <div className="sticky top-0 z-20 bg-slate-900">
          <TimeRuler />
        </div>

        {/* <!-- Bottom Left (1,0): Sticks horizontally, scrolls vertically --> */}
        <div className="sticky left-0 z-20">
          <Keyboard supportedNotes={supportedNotes} onKeyPress={onPianoKeyPress} />
        </div>

        {/* <!-- Bottom Right (1,1): Massive contents, free scrolling on both axes --> */}
        <div className="z-10">
          <Grid className="relative h-full w-full" spacing={pixelsPerStep}>
            {NOTES_TOP_DOWN.map((midiNote) => (
              <GridRow
                id={String(midiNote)}
                key={String(midiNote)}
                style={{ height: `${KEY_HEIGHT}px` }}
                enabled={supportedNotes.includes(midiNote)}
                onGridRowClick={onGridRowClick}
              >
                {soundsByNote.get(midiNote)?.map((sound) => {
                  return (
                    <Sound
                      key={sound.id}
                      sound={sound}
                      pos={{
                        x: (sound.startTime - clip.startTime) * pixelsPerBeat,
                        y: 0,
                      }}
                      size={{
                        width: sound.duration * pixelsPerBeat,
                      }}
                      onClick={onSoundClick}
                    />
                  );
                })}
              </GridRow>
            ))}
            <Playhead offset={clip.startTime} />
          </Grid>
        </div>
      </div>
    </div>
  );
}
