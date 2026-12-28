import type { setClipLoop } from "@/engine/sync";
import type { useProjectStore } from "@/stores/use-project-store";

declare global {
  // Dev-only console helpers (see `import.meta.env.DEV` blocks).
  interface Window {
    sync: { setClipLoop: typeof setClipLoop };
    useProjectStore: typeof useProjectStore;
  }
  const sync: Window["sync"];
  const useProjectStore: Window["useProjectStore"];
}
