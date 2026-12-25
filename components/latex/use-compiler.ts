import { useEffect, useRef, useState } from "react";

import { diagnostic, SOURCE_LIMIT, type Diagnostic, type Draft } from "@/lib/latex/document";

export type Compiled = { bytes: Uint8Array<ArrayBuffer>; draft: Draft };
type Result = { pdf: Uint8Array<ArrayBuffer> } | { log: string } | { error: string };
type Status = "Loading compiler" | "Editing" | "Compiling" | "Compiled" | "Stopped" | "Error";

export function useCompiler(draft: Draft): {
  pdf: Compiled | undefined;
  issue: Diagnostic | undefined;
  status: Status;
  compileNow: () => void;
  stop: () => void;
} {
  const [pdf, setPdf] = useState<Compiled>();
  const [issue, setIssue] = useState<Diagnostic>();
  const [status, setStatus] = useState<Status>("Loading compiler");
  const [run, setRun] = useState(0);
  const starter = useRef<Promise<Blob> | null>(null);
  const worker = useRef<Worker | null>(null);
  const cancel = useRef<() => void>(() => {});
  const immediate = useRef(true);

  useEffect(() => () => worker.current?.terminate(), []);

  useEffect(() => {
    let active = true;
    let busy = false;
    let timeout: ReturnType<typeof setTimeout>;
    const stop = () => {
      active = false;
      clearTimeout(timeout);
      if (busy) {
        worker.current?.terminate();
        worker.current = null;
      }
    };
    const fail = (message: string) => {
      if (!active) return;
      stop();
      setStatus("Error");
      setIssue({ message });
    };
    async function compile() {
      if (new TextEncoder().encode(draft.source).length > SOURCE_LIMIT) {
        return fail("Source exceeds 256 KB. Shorten the document to resume compilation.");
      }
      try {
        if (!starter.current) {
          setStatus("Loading compiler");
          starter.current = fetch("/tools/latex/starter.bin", {
            signal: AbortSignal.timeout(60000),
          })
            .then((r) => {
              if (!r.ok) throw new Error();
              return r.blob();
            });
        }
        const bundle = await starter.current;
        if (!active) return;
        setStatus("Compiling");
        const first = !worker.current;
        const instance = worker.current ??= new Worker("/tools/latex/runtime/compiler.js");
        busy = true;
        timeout = setTimeout(() => fail("Stopped after 15 seconds. Check for loops."), 15000);
        instance.onerror = (event) => {
          event.preventDefault();
          fail("Compiler unavailable. Reconnect and retry, or simplify the document.");
        };
        instance.onmessage = ({ data }: MessageEvent<Result>) => {
          if (!active) return;
          clearTimeout(timeout);
          busy = false;
          if ("pdf" in data) {
            setPdf({ bytes: data.pdf, draft });
            setStatus("Compiled");
          } else if ("log" in data) {
            setIssue(diagnostic(data.log, draft.source));
            setStatus("Error");
          } else {
            busy = true;
            fail(data.error);
          }
        };
        instance.postMessage({
          source: draft.source, images: draft.images, starter: first ? bundle : undefined,
        });
      } catch {
        if (active) {
          starter.current = null;
          fail("Could not load the compiler. Reconnect and retry.");
        }
      }
    }
    setIssue(undefined);
    setStatus("Editing");
    timeout = setTimeout(compile, immediate.current ? 0 : 650);
    immediate.current = false;
    cancel.current = () => {
      stop();
      setStatus("Stopped");
    };
    return stop;
  }, [draft, run]);

  function compileNow(): void {
    immediate.current = true;
    setRun((n) => n + 1);
  }

  return { pdf, issue, status, compileNow, stop: () => cancel.current() };
}
