"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

/**
 * Shared state for the hybrid terminal frame. Only the architect writes this
 * file; implementation threads request changes in CONTRACT-CHANGES.md.
 */
export type JsonTerminalContextValue = {
  /** Whether the md stacked tree pane is expanded (collapsed by default). */
  panesOpen: boolean;
  setPanesOpen: (open: boolean) => void;
  togglePanes: () => void;
  /**
   * Last command/action feedback. The command bar writes it; the status line
   * mirrors it through its aria-live region.
   */
  lastMessage: string;
  setLastMessage: (message: string) => void;
};

const JsonTerminalContext = createContext<JsonTerminalContextValue | null>(null);

export function JsonTerminalProvider({ children }: { children: ReactNode }) {
  const [panesOpen, setPanesOpen] = useState(false);
  const [lastMessage, setLastMessage] = useState("");
  const togglePanes = useCallback(() => {
    setPanesOpen((open) => !open);
  }, []);
  const value = useMemo(
    () => ({ panesOpen, setPanesOpen, togglePanes, lastMessage, setLastMessage }),
    [panesOpen, togglePanes, lastMessage],
  );
  return (
    <JsonTerminalContext.Provider value={value}>
      {children}
    </JsonTerminalContext.Provider>
  );
}

export function useJsonTerminal(): JsonTerminalContextValue {
  const value = useContext(JsonTerminalContext);
  if (!value) {
    throw new Error("useJsonTerminal must be used inside JsonTerminalProvider");
  }
  return value;
}
