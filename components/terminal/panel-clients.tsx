"use client";

import { useEffect, useState, type ComponentType } from "react";
import { logError } from "@/lib/error-handler";
import type { ToolSlug } from "@/lib/terminal/types";

/** Props panel variants of tool clients accept. */
export type PanelClientProps = { variant?: "page" | "panel" };

/**
 * Loading placeholder shown while a panel's client chunk downloads. The
 * marker lets checks assert the real client has replaced it.
 */
export function PanelLoading() {
  return (
    <p
      data-term-panel-loading
      role="status"
      className="py-6 font-mono text-sm text-term-muted"
    >
      loading…
    </p>
  );
}

type PanelClient = ComponentType<PanelClientProps>;

function loadPanel(load: () => Promise<PanelClient>): PanelClient {
  let loaded: PanelClient | null = null;

  return function AsyncPanel(props: PanelClientProps) {
    const [Client, setClient] = useState<PanelClient | null>(() => loaded);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
      if (Client) return;
      let active = true;
      load().then(
        (component) => {
          loaded = component;
          if (active) setClient(() => component);
        },
        (error: unknown) => {
          if (!active) return;
          logError(error, { context: "Terminal panel load" });
          setFailed(true);
        },
      );
      return () => {
        active = false;
      };
    }, [Client]);

    if (failed) {
      return (
        <p role="alert" className="py-6 font-mono text-sm text-term-red">
          Could not load this tool. Check your connection and reload, or press Esc to close.
        </p>
      );
    }
    return Client ? <Client {...props} /> : <PanelLoading />;
  };
}

const CalculatorClient = loadPanel(
  () =>
    import("@/components/calculator/calculator-client").then(
      (m) => m.CalculatorClient,
    ),
);

const UnitsClient = loadPanel(
  () =>
    import("@/components/units/unit-converter").then(
      (m) => m.UnitConverterClient,
    ),
);

const Base64ClientPanel = loadPanel(
  () =>
    import("@/components/base64/base64-client").then((m) => m.Base64Client),
);

const HashClient = loadPanel(
  () =>
    import("@/components/hash/hash-generator").then(
      (m) => m.HashGeneratorClient,
    ),
);

const RegexTesterPanel = loadPanel(
  () =>
    import("@/components/regex-tester/regex-tester-client").then(
      (m) => m.RegexTesterClient,
    ),
);

const JsonEditorPanel = loadPanel(
  () =>
    import("@/components/json/json-editor-client").then(
      (m) => m.JsonEditorClient,
    ),
);

const PasswordGeneratorPanel = loadPanel(
  () =>
    import("@/components/password/password-generator").then(
      (m) => m.PasswordGeneratorClient,
    ),
);

const CurrencyConverterPanel = loadPanel(
  () =>
    import("@/components/currency/currency-converter").then(
      (m) => m.CurrencyConverterClient,
    ),
);

const LoremGeneratorPanel = loadPanel(
  () =>
    import("@/components/text/text-generator-client").then(
      (m) => m.TextGeneratorClient,
    ),
);

const ImageResizerPanel = loadPanel(
  () =>
    import("@/components/image/image-resizer").then(
      (m) => m.ImageResizerClient,
    ),
);

const MarkdownEditorPanel = loadPanel(
  () =>
    import("@/components/markdown/markdown-editor-client").then(
      (m) => m.MarkdownEditorClient,
    ),
);

const SnippetGeneratorPanel = loadPanel(
  () =>
    import("@/components/snippet-generator/snippet-generator-client").then(
      (m) => m.SnippetGeneratorClient,
    ),
);

/**
 * Defensive stub for coming-soon slugs: their commands answer instead of
 * opening, so this should never mount — it is mapped only so the Record
 * stays exhaustive over ToolSlug.
 */
function ComingSoonStub() {
  return <p className="py-6 font-mono text-sm text-term-muted">coming soon</p>;
}

/**
 * ToolSlug → dynamically imported tool client (one entry per registered
 * tool). Heavy clients only load when their panel opens; the Record type
 * forces a new slug to add its mapping here.
 */
export const PANEL_CLIENTS: Record<ToolSlug, ComponentType<PanelClientProps>> = {
  calculator: CalculatorClient,
  units: UnitsClient,
  base64: Base64ClientPanel,
  hash: HashClient,
  regex: RegexTesterPanel,
  json: JsonEditorPanel,
  password: PasswordGeneratorPanel,
  currency: CurrencyConverterPanel,
  text: LoremGeneratorPanel,
  image: ImageResizerPanel,
  markdown: MarkdownEditorPanel,
  "snippet-generator": SnippetGeneratorPanel,
  music: ComingSoonStub,
  sql: ComingSoonStub,
};
