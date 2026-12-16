import { createZustandStorage } from "@/lib/stores/storage";
import { DEFAULT_STATE } from "./defaults";
import type { JsonEditorState } from "@/lib/stores/json-editor";
import type { PersistStorage, StorageValue } from "zustand/middleware";

const RECOVERY_KEY = "json-editor:pending";
const MAX_RECOVERY_CHARS = 8 * 1024;

type Snapshot = StorageValue<JsonEditorState> & { savedAt?: number };
type Draft = JsonEditorState & { draftReady?: boolean };

function draftBackend() {
  try {
    return createZustandStorage();
  } catch {
    return null;
  }
}

function takeRecovery(): Snapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(RECOVERY_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(RECOVERY_KEY);
    if (raw.length > MAX_RECOVERY_CHARS) return null;
    const snapshot: Snapshot = JSON.parse(raw);
    if (
      snapshot.version !== 1 ||
      snapshot.state?.schemaVersion !== 1 ||
      typeof snapshot.state.text !== "string" ||
      !Number.isFinite(snapshot.savedAt)
    ) return null;
    return snapshot;
  } catch {
    return null;
  }
}

export function createJsonDraftStorage(
  storage = draftBackend(),
): PersistStorage<Draft> {
  let pending: string | null = null;
  let lastWrite: number | null = null;

  const onPageHide = () => {
    if (pending === null) return;
    try {
      window.sessionStorage.setItem(RECOVERY_KEY, pending);
    } catch {
      return;
    }
  };

  const setPending = (raw: string | null) => {
    if (typeof window === "undefined") return;
    pending = raw && raw.length <= MAX_RECOVERY_CHARS ? raw : null;
    if (pending) window.addEventListener("pagehide", onPageHide);
    else window.removeEventListener("pagehide", onPageHide);
  };

  const write = async (name: string, snapshot: Snapshot) => {
    const raw = JSON.stringify(snapshot);
    setPending(raw);
    try {
      await storage?.setItem(name, raw);
    } finally {
      if (lastWrite === snapshot.savedAt) setPending(null);
    }
  };

  return {
    async getItem(name) {
      const atStart = lastWrite;
      const raw = await storage?.getItem(name) ?? null;
      const recovery = takeRecovery();
      if (lastWrite !== atStart) return null;
      let saved: Snapshot | null;
      try {
        saved = raw === null ? null : JSON.parse(raw);
      } catch {
        saved = null;
      }
      lastWrite = typeof saved?.savedAt === "number" ? saved.savedAt : 0;
      if (recovery?.savedAt && recovery.savedAt > lastWrite) {
        lastWrite = recovery.savedAt;
        void write(name, recovery);
        return recovery;
      }
      return saved;
    },
    setItem(name, value) {
      const { draftReady, ...state } = value.state;
      const ready = draftReady ?? (lastWrite !== null || state.text !== DEFAULT_STATE.text);
      if (!ready) return;
      lastWrite = Math.max(Date.now(), (lastWrite ?? 0) + 1);
      return write(name, { ...value, state, savedAt: lastWrite });
    },
    removeItem(name) {
      lastWrite = (lastWrite ?? 0) + 1;
      setPending(null);
      takeRecovery();
      return storage?.removeItem(name);
    },
  };
}
