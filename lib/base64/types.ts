export type Base64Mode = "encode" | "decode";
export type Base64InputType = "text" | "file";
export interface Base64Options {
  urlSafe: boolean;
  wrap76: boolean;
}
export type Base64Status =
  | { kind: "idle" }
  | { kind: "pending"; message: "Converting…" | "Reading file…" }
  | { kind: "valid"; inputBytes: number; outputBytes: number }
  | { kind: "invalid"; reason: string }
  | { kind: "error"; message: string };
export const MAX_FILE_MIB = 25;
export const MAX_FILE_BYTES = MAX_FILE_MIB * 1024 * 1024;
