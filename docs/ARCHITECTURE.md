# Web DAW Architecture

## Context

A web-based digital audio workstation (DAW) built as a Turborepo monorepo with two packages:

- **`audio-engine`** — a dual-purpose, framework-agnostic WebAudio abstraction library (publishable eventually)
- **`daw`** — the DAW application, built with React + Vite + Tailwind, powered by `audio-engine`

Current scope: timeline/arrangement view with a per-clip piano-roll editor. Audio model: each track has an instrument (currently a sampler) feeding a linear chain (Instrument → Effects → Volume → Mute → Master), and clips hold note events (`Sound`s) rather than audio regions. State: Zustand. Persistence: IndexedDB/LocalStorage (not yet implemented).

---

## Repo Structure

```
web-daw/
├── packages/
│   ├── audio-engine/        # WebAudio abstraction library (no framework deps)
│   │   ├── src/
│   │   │   ├── engine/      # AudioEngine, AudioContext lifecycle
│   │   │   ├── track/       # Track, Mixer, EffectsChain, sources/, effects/
│   │   │   ├── transport/   # Transport (play/pause/seek/tempo)
│   │   │   ├── timeline/    # Clip, Sound, Scheduler
│   │   │   ├── instruments/ # Instrument interface, InstrumentDefinition, Sampler
│   │   │   ├── types/       # Note, MidiNote
│   │   │   ├── utils/       # note ↔ MIDI conversion
│   │   │   ├── __tests__/   # Vitest unit tests + hand-rolled AudioContext fakes
│   │   │   └── index.ts     # Public API surface
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vite.config.ts   # lib mode build
│   │
│   └── daw/                 # React DAW application
│       ├── src/
│       │   ├── components/  # one folder per area (plus ChannelRack, currently not rendered):
│       │   │                #   layout/ (Quadrants), timeline/ (Timeline, TimeRuler, TimeRulerSpacer, Playhead, constants)
│       │   │                #   track/ (TrackHeader, TrackLane, TrackInstrumentSelector, TrackSettings)
│       │   │                #   clip/ (Clip, ClipContent, ClipEditor, move/resize hooks), piano/, grid/, sound/, transport/
│       │   ├── engine/      # engine singleton, sync.ts adapter (buffer-cache.ts and synth.ts are currently unused)
│       │   ├── hooks/       # usePixels, usePressAndHold
│       │   ├── instruments/ # instrument catalog and bundled samples
│       │   ├── shortcuts/   # keyboard shortcut definitions, key matching and the useShortcuts hook
│       │   ├── stores/      # Zustand stores (useProjectStore, useTransportStore, useUIStore), one kebab-case file each
│       │   ├── util/        # cx, snapToGrid, getGridIntervalBeats, cssVars
│       │   ├── ui/          # Low level UI building blocks (Button, Dialog, Select)
│       │   │   └── icons/   # svg/ is the source; components/ and index.ts are generated (scripts/icons, runs in vite dev or `pnpm --filter daw icons`)
│       │   └── main.tsx
│       ├── package.json
│       ├── tsconfig.json
│       └── vite.config.ts
│
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

---

## Package: `audio-engine`

**No React / framework dependencies.** Pure TypeScript. Built in Vite lib mode to `dist/`.

### Core abstractions (linear chain per track)

```
AudioEngine
  └── Transport          ← global playback clock
  └── Mixer               ← master bus, cross-track solo/mute resolution
  └── Track[]
        └── Instrument   ← e.g. Sampler, built from an InstrumentDefinition
        └── EffectsChain ← ordered AudioEffect[] (Gain, Pan, Filter, …)
  └── Scheduler           ← look-ahead clip scheduling
```

A `Clip` holds `Sound`s (a MIDI note, a start time and a duration). For each sound inside the look-ahead window, the `Scheduler` asks the track's instrument for that note's `AudioBuffer`, plays it through a single-use `BufferSource` and connects it into `track.input` — WebAudio source nodes are single-use, so nothing persistent holds them. Live key presses go through `Track.playInstrument()`, where the `Sampler` plays into the same chain via its own output.

### Key classes

| Class          | Responsibility                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `AudioEngine`  | Creates/resumes `AudioContext`, owns transport, mixer, tracks, scheduler                                                 |
| `Transport`    | Play, pause, stop, seek, BPM, loop region; position (in beats) derived from `AudioContext.currentTime`                   |
| `Track`        | Instrument + effects chain + volume/mute gain stages; exposes `input`/`output`                                           |
| `Mixer`        | Owns cross-track solo/mute resolution and the master bus                                                                 |
| `EffectsChain` | Ordered `AudioEffect[]`; rewires on insert/remove with click-safe gain ramping                                           |
| `AudioEffect`  | Abstract one-input/one-output wrapper; concrete: `GainEffect`, `PanEffect`, `FilterEffect`                               |
| `AudioSource`  | Abstract factory for single-use source nodes; concrete: `BufferSource`, `OscillatorSource`                               |
| `Instrument`   | Interface for note players (`play`, `load`, `getAudioBuffer`); concrete: `Sampler`                                       |
| `Clip`         | Timeline region: `{ id, trackId, startTime, duration, offset, sounds, loop }`                                            |
| `Sound`        | A note event inside a clip: `{ id, clipId, startTime, duration, offset, midiNote }`; `startTime` is relative to the clip |
| `Scheduler`    | Look-ahead scheduling loop; fires clips onto tracks at the right time                                                    |

### Scheduling strategy (critical path)

Naive scheduling (`setInterval` calling `source.start()` in real time) drifts and causes audible jitter, and is throttled when the tab backgrounds. `Scheduler` uses the standard look-ahead pattern instead:

- A `setInterval` timer fires every 25ms
- On each tick, it looks ahead 100ms and schedules every sound starting in that window, via `source.start(when)` using `AudioContext.currentTime` (never wall-clock time)
- `Transport.getPosition()` derives position from `AudioContext.currentTime` on every call — position is never accumulated in JS, which is what keeps playback sample-accurate regardless of timer jitter

### Looping

There are two independent kinds of repetition, both over a region in beats:

- _Transport loop_ (`Transport.setLoop`): the position wraps from the region's end to its start. Playback that begins before the region plays into it; at or after its end it carries on unlooped. Because the position repeats, the scheduler tracks its progress on `Transport.getElapsed()`, a clock that never wraps, and `Transport.getSpans()` turns a range of it into the timeline stretches that will be heard, one per pass.
- _Clip loop_ (`Clip.loop`, relative to the clip's start): the clip plays from its start to the region's end, then repeats the region until the clip ends. `Clip.getOccurrences()` returns each time a sound is heard, on the timeline.

Sounds are cut off at the end of either region.

### AudioContext lifecycle

Browsers block `AudioContext` until a user gesture. `AudioEngine.play()` calls `resume()` internally before starting the transport, so the first press of Play (which is a user gesture) unblocks audio. `engine.state` exposes the context state for UI that wants to show it; `daw` doesn't currently.

### Effects chain rewiring

`EffectsChain.insert()`/`.remove()` ramp the chain's own output gain to 0 over 5ms, perform the rewire, then ramp back to 1 — avoiding the audible click that comes from disconnecting/reconnecting live nodes at full signal level.

### Mixer / solo-mute ownership

Solo/mute is cross-track (soloing one track must mute all others), so `Track` doesn't know about other tracks. `Mixer` tracks muted/soloed sets and drives each `Track.muteGain` via `setTargetAtTime` whenever the set changes.

### Public API (`src/index.ts`)

```ts
export { AudioEngine, type EngineOptions } from "./engine/AudioEngine";
export {
  Transport,
  type TransportState,
  type TransportSpan,
  type LoopRegion,
} from "./transport/Transport";
export { Track, type TrackOptions } from "./track/Track";
export { Mixer } from "./track/Mixer";
export { EffectsChain } from "./track/EffectsChain";
export {
  BufferSource,
  OscillatorSource,
  type OscillatorSourceOptions,
  type PlayOptions,
} from "./track/sources";
export { AudioSource } from "./track/sources/AudioSource";
export { AudioEffect, GainEffect, PanEffect, FilterEffect } from "./track/effects";
export { Clip, type ClipOptions, type SoundOccurrence } from "./timeline/Clip";
export { Sound, type SoundOptions } from "./timeline/Sound";
export { Scheduler } from "./timeline/Scheduler";
export type { InstrumentDefinition, SampleURLMap } from "./instruments/types";
export type { Note, MidiNote } from "./types/note";
export { noteToMidiNote, midiNoteToNote } from "./utils/note";
```

### Testing strategy

`AudioContext` doesn't exist in Node/Vitest. Rather than depend on a third-party mock package, `src/__tests__/fakeAudioContext.ts` hand-rolls minimal stand-ins (`FakeAudioContext`, `FakeGainNode`, `FakeBufferSourceNode`, …) with just enough surface area to unit-test graph wiring and time math:

- `Transport` — position derivation, pause/resume, seek, loop wrap and spans
- `Clip` — `endTime`, `overlaps`, occurrences under a clip loop
- `Scheduler` — start times across tempos, loop passes and seeks
- `EffectsChain` — wiring order on insert/remove, gain restored after rewire
- `Mixer` — solo/mute resolution across tracks

Actual node wiring and audible output are verified manually in a browser rather than in Vitest.

---

## Package: `daw`

Depends on `audio-engine` via `"audio-engine": "workspace:*"`.

### Zustand stores

| Store               | State                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `useProjectStore`   | `tracks: TrackData[]`, `clips: ClipData[]` (with `sounds`, `loop`), name, bpm, `loop`                |
| `useTransportStore` | `isPlaying`, `playbackPosition` (snapshot only — see below)                                          |
| `useUIStore`        | `selectedTrackId`, `editingTrackId`, `editingClipId`, `pixelsPerBeat`, `gridDivision`, `gridTriplet` |

Stores hold **plain serializable data only** — no `AudioNode`/`AudioBuffer`. `TrackData.instrumentId` is a key into the instrument catalog (`src/instruments/catalog.ts`), which maps it to an `InstrumentDefinition` that the engine turns into a live `Instrument`. Store actions are immutable (new arrays/objects), and components subscribe with selectors, using `useShallow` when a selector returns a new array or object.

**Time is stored in beats.** `Clip.startTime`/`duration` and `Sound.startTime`/`duration`, the transport position and the loop regions are all in beats, and the UI zoom is `pixelsPerBeat`. Seconds appear only at the Web Audio boundary and in the ruler's labels: `Transport.toContextTime` and `Transport.beatsToSeconds` convert using the current bpm, `Scheduler` converts the 100 ms lookahead into beats, and `TimeRuler` derives pixels per second from bpm and `pixelsPerBeat`. (`Sound.offset`, the offset into a sample buffer, stays in seconds.) Because of this, changing the tempo is O(1): `sync.setBpm` updates `useProjectStore.bpm` and calls `Transport.setBpm`, which re-anchors at the current beat so playback stays continuous. No clip or sound data is rewritten, the engine graph isn't rebuilt, and clips and grid lines keep their pixel positions, while the ruler's time marks move. Notes already queued in the current lookahead window play at the old tempo.

### Store/engine sync layer (`src/engine/sync.ts`)

The **only** module allowed to translate between store state and the live `audio-engine` graph. Every mutation (`addTrack`, `setTrackVolume`, `setTrackInstrument`, `addClipAt`, `addSoundAt`, `play`, …) updates both the Zustand store and the engine in the same call. Components and other stores call these functions instead of reaching into `engine` or the stores' setters.

Ordering: the engine is updated first, then the store, so a failure never leaves the store claiming something the engine didn't do. Clip, sound and loop operations are the exception: they change the store first, then `pushClipsToEngine()` rebuilds the engine's clips from it.

**Loops.** The song loop (`useProjectStore.loop`) and each clip's loop (`ClipData.loop`) are `{ enabled, start, end }`, set with `setSongLoop` and `setClipLoop`; there is no UI for them yet. Sound start times and clip loop regions are relative to the clip's start, so moving a clip changes only its `startTime`; they are anchored to the left edge, so resizing from the left moves them with it, and sounds past the new duration are kept but not played. `applyActiveLoop` adds the clip's start when it hands the region to the transport. An enabled clip loop repeats within the clip. The transport follows the edited clip's loop if enabled, otherwise the song's, so open and close the editor with `setEditingClip` rather than the UI store's setter. Nothing outside `src/engine/` imports the `engine` singleton, which a lint rule (`no-restricted-imports` in `.oxlintrc.json`) enforces. Read-only helpers such as `getTransportPosition()` are exported from `sync.ts` too.

### Playhead rendering

`Playhead.tsx` does **not** read position through Zustand on every frame — that would re-render every store subscriber many times a second. It polls `getTransportPosition()` (a read-only wrapper over `engine.transport.getPosition()` in `sync.ts`) inside a `requestAnimationFrame` loop scoped to just that component, and moves the DOM node via `style.transform`. `useTransportStore.playbackPosition` is only written on pause/stop/seek, as a non-realtime snapshot. The same component is reused inside the clip editor, with an `offset` so the line is relative to the clip's start.

### Component tree

```
<App>                            ← registers keyboard shortcuts (useShortcuts)
  <TransportBar />               ← project title, bpm input, play/pause, stop, grid step, add track
  <div id="main">
    <Quadrants>                  ← scrolling 2×2 grid with a frozen ruler row and header column
      tl: <TimeRulerSpacer />
      tr: <TimeRuler />          ← elapsed time (mm:ss), labels spaced by zoom and bpm
      bl: <TrackHeader />*       ← name, instrument select, mute, solo
      br: <Timeline>
            <Grid>               ← grid step lines
              <GridRow><TrackLane />*  ← click empty lane to place a clip
                <Clip />*        ← click to remove, drag to move, drag an edge to resize, press and hold to edit
              <Playhead />       ← rAF-driven, polls the transport position (not Zustand)
            </Grid>
          </Timeline>
    </Quadrants>
  </div>
  <Dialog />                     ← help button and instructions
</App>
```

### Layout

`layout/Quadrants` is the shared scroll container of the arrangement view and the clip editor. It takes four slots (`tl`, `tr`, `bl`, `br`): the top row sticks vertically, the left column sticks horizontally and `br` scrolls both ways, so the ruler and the left column stay aligned with the content without any scroll syncing in JS. Each caller sets the column width and ruler row height through `className`. Scrollbars are hidden.

### Clips and the clip editor

A `Clip` draws a preview of its sounds (`ClipContent`). `useClipMove` and `useClipResize` show the new bounds while the pointer is dragging. Pressing and holding it (`usePressAndHold`) instead opens `ClipEditor` in a Radix dialog portaled into `#main`, and `useClipEditor` handles the open/close choreography: seek the transport to the clip, and restore the position on close unless playback is running.

`ClipEditor` is a piano roll laid out with `Quadrants`: a `Keyboard` that plays the track's instrument, a `TimeRuler` whose labels start at 00:00, and a `Grid` of rows (one per MIDI note) where clicking adds a `Sound` one grid step long and clicking a sound removes it. Clip material is note events played by the track's instrument; audio file import isn't implemented yet.

### Conventions

- Imports across folders use the `@/` alias (`@/*` → `src/*`); imports within the same folder stay relative (`./`).
- Import order is enforced by `@ianvs/prettier-plugin-sort-imports` (configured in the root `.prettierrc.json`): Node built-ins, React, third party, `@/`, then relative. Run `pnpm format`, or save with Prettier as the formatter.
- `oxlint` enforces type-only imports (`import type`), named React imports (no `import React`) and the React hooks rules, including `exhaustive-deps`.
- File names: components are PascalCase (`TrackLane.tsx`); every other module is kebab-case (`use-project-store.ts`, `snap-to-grid.ts`, `cx.ts`). Util files are named after what they export.
- Barrels (`index.ts`) exist for `ui`, `util`, `hooks` and `shortcuts` (the public entry of the shortcuts feature, including `useShortcuts`). Elsewhere, import the file directly. Modules that don't need the engine, such as `shortcuts/use-shortcuts.ts`, are imported by their file path in tests so the barrel doesn't pull the engine singleton in.
- Tests live in `__tests__/` next to the code. They run under Vitest with jsdom; hooks are tested with `react-dom/client` and `act`, not a testing library.

### Persistence

Not yet implemented. Planned: `idb` (already a dependency) to save/load project JSON, with audio buffers stored as `ArrayBuffer` blobs. Target schema:

```ts
type Project = {
  id: string;
  name: string;
  bpm: number;
  tracks: TrackData[];
  clips: ClipData[];
  loop: LoopSettings;
};
```

**Deferred decisions worth flagging when this is built:**

- _Tempo map_: there is a single project-wide `bpm` and no time signature. Tempo automation would need a tempo map in `Transport` (beats ↔ seconds becomes piecewise, meaning no single formula would cover the entire timeline), which `TimeRuler` would have to use too; stored beat positions wouldn't change.
- _Undo/redo_: not in scope, but `useProjectStore` is kept flat/normalized so a temporal middleware (e.g. `zundo`) can be added later without a rewrite.

---

## Turborepo config

```json
// turbo.json
{
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "format": {},
    "format:check": {},
    "lint": {},
    "typecheck": { "dependsOn": ["^build"] },
    "test": { "dependsOn": ["^build"] }
  }
}
```

`daw#build` waits for `audio-engine#build` because of `"^build"`. `dev` intentionally has no `dependsOn` — `audio-engine`'s `dev` script (`vite build --watch`) and `daw`'s `dev` script run concurrently under `turbo dev`, so local dev isn't gated on a full library build each change.

Root `package.json` requires a `packageManager` field (`pnpm@11.17.0`) — Turborepo 2.x refuses to resolve the workspace without it.

Formatting is handled by Prettier (`format`/`format:check` scripts, root `.prettierrc.json`); linting by `oxlint`, kept separate from formatting concerns.

---

## Iteration strategy

1. Develop `audio-engine` API in `packages/audio-engine/src/` with unit tests (Vitest)
2. Run `turbo dev` to watch both packages simultaneously
3. `daw` imports `audio-engine` as a built package via the pnpm workspace symlink — clean boundary enforced by the build
4. When the library API stabilizes, it can be extracted to its own repo with no changes needed

---

## Verification

- `pnpm turbo build` — both packages build cleanly, no type errors
- `pnpm turbo lint typecheck test` — clean across the workspace
- `pnpm turbo dev` — `audio-engine` watch-rebuilds; `daw` hot-reloads
- Manual, in a browser: open `daw`, click a lane in the initial track (or add another) to place a clip, press and hold the clip to open its editor, click grid rows to add notes, close it and press **Play** — notes sound at the correct position, the playhead moves smoothly, no console errors
- Known-fixed bug: `TrackLane`'s Zustand selector (`s.clips.filter(...)`) returned a new array reference every render, causing an infinite re-render loop ("Maximum update depth exceeded"). Fixed with `useShallow` from `zustand/react/shallow`.
