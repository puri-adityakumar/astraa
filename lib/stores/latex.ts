import { z } from "zod";
import { create } from "zustand";

import { EXAMPLE, type Draft } from "@/lib/latex/document";
import { createZustandStorage } from "./storage";

const KEY = "latex-draft-v1";
const schema = z.object({
  name: z.string().max(260),
  source: z.string(),
  images: z.array(z.object({
    name: z.string().regex(/^[a-zA-Z0-9_-]+\.(png|jpe?g)$/i),
    data: z.string().max(7_000_000),
  })).max(12),
});
const storage = createZustandStorage();
type State = {
  draft: Draft;
  status: "Loading" | "Local only" | "Saving" | "Saved locally" | "Not saved" | "Clear failed";
  revision: number;
};

export const useLatex = create<State>(() => ({
  draft: EXAMPLE, status: "Loading", revision: 0,
}));

export async function recoverDraft(): Promise<void> {
  if (useLatex.getState().status !== "Loading") return;
  const value = await storage.getItem(KEY);
  if (useLatex.getState().status !== "Loading") return;
  if (value) {
    try {
      useLatex.setState({ draft: schema.parse(JSON.parse(value)), status: "Saved locally" });
      return;
    } catch {
      useLatex.setState({ status: "Not saved" });
      return;
    }
  }
  useLatex.setState({ status: "Local only" });
}

let timer: ReturnType<typeof setTimeout> | undefined;

export async function saveDraft(): Promise<void> {
  clearTimeout(timer);
  const { draft, status } = useLatex.getState();
  if (status !== "Saving") return;
  const value = JSON.stringify(draft);
  await storage.setItem(KEY, value);
  const saved = await storage.getItem(KEY);
  if (draft === useLatex.getState().draft) {
    useLatex.setState({ status: value === saved ? "Saved locally" : "Not saved" });
  }
}

export function updateDraft(draft: Draft, replace = false): void {
  useLatex.setState((s) => ({
    draft, status: "Saving", revision: replace ? s.revision + 1 : s.revision,
  }));
  clearTimeout(timer);
  timer = setTimeout(saveDraft, 250);
}

export async function clearDraft(): Promise<void> {
  clearTimeout(timer);
  useLatex.setState((s) => ({ draft: EXAMPLE, revision: s.revision + 1, status: "Local only" }));
  await storage.removeItem(KEY);
  try {
    localStorage.removeItem(KEY);
    if (await storage.getItem(KEY)) throw new Error();
  } catch {
    if (useLatex.getState().draft === EXAMPLE) useLatex.setState({ status: "Clear failed" });
  }
}
