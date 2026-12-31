import { Quadrants } from "./components/layout/Quadrants";
import { Timeline } from "./components/timeline/Timeline";
import { TimeRuler } from "./components/timeline/TimeRuler";
import { TimeRulerSpacer } from "./components/timeline/TimeRulerSpacer";
import { TrackHeader } from "./components/track/TrackHeader";
import { TransportBar } from "./components/transport/TransportBar";
import { defaultShortcuts, useShortcuts } from "./shortcuts";
import { useProjectStore } from "./stores/use-project-store";
import { Dialog } from "./ui";
import { ButtonHelp } from "./ui/Button/ButtonHelp";

function App() {
  const tracks = useProjectStore((s) => s.tracks);
  useShortcuts(defaultShortcuts);

  return (
    <div className="bg-slate-1000 flex h-screen flex-col overflow-hidden text-slate-100">
      <TransportBar />
      <div id="main" className="relative flex-1 overflow-auto">
        <Quadrants
          className="grid-cols-[--spacing(54)_1fr] grid-rows-[--spacing(6)_1fr]"
          tl={<TimeRulerSpacer />}
          tr={<TimeRuler />}
          br={<Timeline className="relative flex-1" />}
          bl={
            <div className="sticky left-0 flex w-54 shrink-0 flex-col border-r border-slate-800">
              {tracks.length === 0 ? (
                <div className="p-3 text-xs text-slate-400">
                  No tracks yet — add one from the transport bar.
                </div>
              ) : (
                tracks.map((track) => <TrackHeader key={track.id} track={track} />)
              )}
            </div>
          }
        />
      </div>

      {/* <ChannelRack /> */}

      {/* <TrackSettings /> */}
      <Dialog.Root>
        <Dialog.Trigger asChild className="absolute right-4 bottom-4">
          <ButtonHelp />
        </Dialog.Trigger>
        <Dialog.Content>
          <div className="w-100 border border-slate-700 p-4 text-xs text-slate-400">
            <h2 className="text-lg">Instructions</h2>
            <ol className="list-inside list-decimal">
              <li>Add a clip by clicking in a track lane.</li>
              <li>Edit the clip by long clicking it.</li>
              <li>Preview sounds by clicking keyboard keys.</li>
              <li>Program notes into the clip by clicking on grid lanes.</li>
              <li>Listen by pressing Play.</li>
            </ol>
          </div>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}

export default App;
