import type { Metadata } from "next";

import { toolsMetadata } from "@/lib/site-metadata";
import { TerminalShell } from "@/components/terminal/terminal-shell";

export const metadata: Metadata = toolsMetadata;

export default function TerminalToolsPage(): React.JSX.Element {
  return <TerminalShell directory />;
}
