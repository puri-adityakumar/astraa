import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getModifier = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? "⌘" : "Ctrl";
const getServerModifier = () => "Ctrl";

export function useSearchModifier(): string {
  return useSyncExternalStore(subscribe, getModifier, getServerModifier);
}
