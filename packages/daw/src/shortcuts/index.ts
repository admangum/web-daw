import { transportShortcuts } from "./transport-shortcuts";
import type { Shortcut } from "./types";

export const defaultShortcuts: Shortcut[] = [...transportShortcuts];
export type { Shortcut } from "./types";
export { useShortcuts } from "./use-shortcuts";
