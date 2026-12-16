import { decodeToBytes, encodeBytes, encodeText } from "./codec";
import { validateBase64 } from "./validate";
import type { Base64Mode, Base64Options, Base64Status } from "./types";

export type Base64Conversion = Extract<Base64Status, { kind: "idle" | "invalid" }>
  | (Extract<Base64Status, { kind: "valid" }> & {
      text: string;
      decodedBytes: Uint8Array | null;
    });

export function convertBase64(
  mode: Base64Mode,
  source: string | Uint8Array | null,
  options: Base64Options,
): Base64Conversion {
  if (source === null || source === "") return { kind: "idle" };
  if (mode === "encode") {
    const text = typeof source === "string"
      ? encodeText(source, options)
      : encodeBytes(source, options);
    return {
      kind: "valid",
      text,
      decodedBytes: null,
      inputBytes: typeof source === "string" ? new TextEncoder().encode(source).length : source.length,
      outputBytes: text.length,
    };
  }

  const encoded = typeof source === "string" ? source : new TextDecoder().decode(source);
  if (encoded.trim().length === 0) return { kind: "idle" };
  const validation = validateBase64(encoded, { urlSafe: options.urlSafe });
  if (!validation.ok) return { kind: "invalid", reason: validation.reason };

  const decodedBytes = decodeToBytes(encoded, options);
  return {
    kind: "valid",
    text: new TextDecoder().decode(decodedBytes),
    decodedBytes,
    inputBytes: new TextEncoder().encode(encoded).length,
    outputBytes: decodedBytes.length,
  };
}
