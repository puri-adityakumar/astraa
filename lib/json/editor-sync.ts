import { isolateHistory } from "@codemirror/commands";
import { Transaction, type EditorState, type TransactionSpec } from "@codemirror/state";
import type { ViewUpdate } from "@codemirror/view";
import type { useJsonEditor } from "@/lib/stores/json-editor";

type DocumentView = {
  readonly state: EditorState;
  dispatch: (spec: TransactionSpec) => void;
};

export function bindJsonDocument(store: Pick<typeof useJsonEditor, "getState" | "subscribe">) {
  const { draftReady, text, setText } = store.getState();
  let sending: { doc: EditorState["doc"]; text: string } | undefined;
  return {
    doc: draftReady ? text : "",
    onUpdate(update: Pick<ViewUpdate, "docChanged" | "transactions" | "state">) {
      if (!update.docChanged) return;
      if (update.transactions.some((tr) => tr.annotation(Transaction.remote))) return;
      const previous = sending;
      const doc = update.state.doc;
      sending = { doc, text: doc.toString() };
      try {
        setText(sending.text);
      } finally {
        sending = previous;
      }
    },
    subscribe(view: DocumentView) {
      return store.subscribe((next, previous) => {
        if (!next.draftReady || (previous.draftReady && next.text === previous.text)) return;
        if (sending?.doc === view.state.doc && sending.text === next.text) return;
        if (view.state.doc.length === next.text.length && view.state.doc.toString() === next.text) {
          return;
        }
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: next.text },
          annotations: [
            Transaction.remote.of(true),
            previous.draftReady ? isolateHistory.of("full") : Transaction.addToHistory.of(false),
          ],
        });
      });
    },
  };
}
