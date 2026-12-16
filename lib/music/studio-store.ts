import { INITIAL_SESSION, restoreSession, settleTimer } from "./session";
import type { StudioSession } from "./session";

const KEY = "astraa-lofi-studio-v1";
const listeners = new Set<() => void>();
let session = INITIAL_SESSION;
let initialized = false;

export function initialStudio(): StudioSession {
  return INITIAL_SESSION;
}

export function studioSnapshot(): StudioSession {
  return session;
}

function readSession(raw: string | null): StudioSession {
  return raw === null ? INITIAL_SESSION : restoreSession(JSON.parse(raw), Date.now());
}

function initialize(): void {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  try {
    session = readSession(window.localStorage.getItem(KEY));
  } catch {
    session = INITIAL_SESSION;
  }
  window.addEventListener("storage", (event) => {
    try {
      if (event.key !== KEY || event.storageArea !== window.localStorage) return;
      session = readSession(event.newValue);
    } catch {
      return;
    }
    for (const listener of listeners) listener();
  });
}

export function subscribeStudio(listener: () => void): () => void {
  initialize();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function updateStudio(update: (current: StudioSession) => StudioSession): StudioSession {
  initialize();
  if (typeof window === "undefined") return INITIAL_SESSION;
  const next = update(session);
  if (next === session) return session;
  session = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    return notify();
  }
  return notify();
}

function notify(): StudioSession {
  for (const listener of listeners) listener();
  return session;
}

export function currentStudio(now: number): StudioSession {
  return updateStudio((current) => {
    const timer = settleTimer(current.timer, now);
    return timer === current.timer ? current : { ...current, timer };
  });
}
