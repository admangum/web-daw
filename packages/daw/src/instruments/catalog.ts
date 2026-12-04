import type { InstrumentDefinition } from "audio-engine";
import { kitA } from "./drum-machine/kit-a";

const INSTRUMENTS: [string, InstrumentDefinition][] = [
  [
    "drum-kit-a",
    {
      name: "Drum Kit",
      kind: "sampler",
      options: {
        sampleURLMap: kitA,
      },
    },
  ],
  // [
  //   "drum-kit-beta",
  //   {
  //     name: "Drum Kit Beta",
  //     kind: "sampler",
  //     options: {
  //       sampleURLMap: {},
  //     },
  //   },
  // ],
  // [
  //   "synth-gamma",
  //   {
  //     name: "Synth Gamma",
  //     kind: "synth",
  //     options: {},
  //   },
  // ],
];

export type InstrumentID = (typeof INSTRUMENTS)[number][0];

export const DEFAULT_INSTRUMENT_ID: InstrumentID = INSTRUMENTS[0][0];
export const INSTRUMENT_MAP: Map<InstrumentID, InstrumentDefinition> = new Map(INSTRUMENTS);

/**
 * List of instruments for use in selectboxes
 */
export const instrumentOptions = INSTRUMENTS.map(([value, meta]) => ({ value, label: meta.name }));

export function getInstrumentDef(id: InstrumentID = DEFAULT_INSTRUMENT_ID) {
  return INSTRUMENT_MAP.get(id) as InstrumentDefinition;
}
