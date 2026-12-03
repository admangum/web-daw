import { ChannelRack } from "./components/ChannelRack";
import { Timeline } from "./components/timeline/Timeline";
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
    <div className="bg-slate-1000 flex h-screen flex-col text-slate-100">
      <TransportBar />
      <div id="main" className="relative flex flex-1 overflow-y-scroll">
        <div className="flex w-54 shrink-0 flex-col border-r border-slate-800">
          <TimeRulerSpacer />
          {tracks.length === 0 ? (
            <div className="p-3 text-xs text-slate-400">
              No tracks yet — add one from the transport bar.
            </div>
          ) : (
            tracks.map((track) => <TrackHeader key={track.id} track={track} />)
          )}
        </div>
        <Timeline className="relative flex-1" />
      </div>

      <ChannelRack />

      {/* <TrackSettings /> */}
      <Dialog.Root>
        <Dialog.Trigger asChild className="absolute right-4 bottom-4">
          <ButtonHelp />
        </Dialog.Trigger>
        <Dialog.Content>
          <div className="w-100 border border-slate-700 p-4 text-xs text-slate-400">
            <h2 className="text-lg">Instructions</h2>
            <ol className="list-inside list-decimal">
              <li>Add a track from the transport bar.</li>
              <li>Add a clip by clicking in a track.</li>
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
