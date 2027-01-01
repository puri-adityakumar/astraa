import { z } from "zod";
import { create } from "zustand";

import { EXAMPLE, type Draft } from "@/lib/latex/document";
import { createZustandStorage } from "./storage";

const KEY = "latex-draft-v1";
const PENDING = `${KEY}-pending`;
let documentId = Date.now();
let updated = 0;
const schema = z.object({
  documentId: z.number().optional(),
  updated: z.number().optional(),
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

function readPending(): z.infer<typeof schema> | null {
  try {
    const value = localStorage.getItem(PENDING);
    return value ? schema.parse(JSON.parse(value)) : null;
  } catch {
    return null;
  }
}

export async function recoverDraft(): Promise<void> {
  if (useLatex.getState().status !== "Loading") return;
  const value = await storage.getItem(KEY);
  if (useLatex.getState().status !== "Loading") return;
  const backup = readPending();
  if (value || backup) {
    try {
      const saved = value ? schema.parse(JSON.parse(value)) : null;
      const restore = backup && (backup.updated ?? 0) > (saved?.updated ?? 0);
      const record = restore ? backup : saved;
      if (!record) throw new Error();
      const { name, source, images } = record;
      documentId = record.documentId ?? documentId;
      updated = record.updated ?? 0;
      const reuse = restore && !images.length && saved?.documentId === documentId;
      useLatex.setState({
        draft: { name, source, images: reuse ? saved.images : images },
        status: restore ? "Saving" : "Saved locally",
      });
      if (restore) await saveDraft();
      else if (backup) localStorage.removeItem(PENDING);
      return;
    } catch {
      useLatex.setState({ status: "Not saved" });
      return;
    }
  }
  useLatex.setState({ status: "Local only" });
}

let timer: ReturnType<typeof setTimeout> | undefined;

export function flushDraft(): void {
  const { draft, status } = useLatex.getState();
  if (status !== "Saving") return;
  const size = draft.images.reduce((sum, image) => sum + image.data.length, 0);
  const images = size <= 1_000_000 ? draft.images : [];
  void saveDraft();
  try {
    localStorage.setItem(PENDING, JSON.stringify({ ...draft, images, documentId, updated }));
  } catch {
    return;
  }
}

export async function saveDraft(): Promise<void> {
  clearTimeout(timer);
  const { draft, status } = useLatex.getState();
  if (status !== "Saving") return;
  const value = JSON.stringify({ ...draft, documentId, updated });
  await storage.setItem(KEY, value);
  const saved = await storage.getItem(KEY);
  if (draft === useLatex.getState().draft) {
    useLatex.setState({ status: value === saved ? "Saved locally" : "Not saved" });
    if (value === saved) {
      const pending = readPending();
      if (pending && (pending.updated ?? 0) <= updated) localStorage.removeItem(PENDING);
    }
  }
}

export function updateDraft(draft: Draft, replace = false): void {
  updated = Math.max(updated + 1, Date.now());
  if (replace) documentId = updated;
  const addedImage = draft.images.length > useLatex.getState().draft.images.length;
  useLatex.setState((s) => ({
    draft, status: "Saving", revision: replace ? s.revision + 1 : s.revision,
  }));
  clearTimeout(timer);
  if (addedImage) void saveDraft();
  else timer = setTimeout(saveDraft, 250);
}

export async function clearDraft(): Promise<void> {
  clearTimeout(timer);
  documentId = Date.now();
  useLatex.setState((s) => ({ draft: EXAMPLE, revision: s.revision + 1, status: "Local only" }));
  await storage.removeItem(KEY);
  try {
    localStorage.removeItem(PENDING);
    localStorage.removeItem(KEY);
    if (await storage.getItem(KEY)) throw new Error();
  } catch {
    if (useLatex.getState().draft === EXAMPLE) useLatex.setState({ status: "Clear failed" });
  }
}
