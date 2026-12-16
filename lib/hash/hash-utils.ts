import { md5, sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha512 } from "@noble/hashes/sha2.js";
import { sha3_256, sha3_512 } from "@noble/hashes/sha3.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import type { HashAlgorithm } from "./types";

const HASH_FUNCTIONS: Record<string, (input: Uint8Array) => Uint8Array> = {
  md5,
  sha1,
  sha256,
  sha512,
  "sha3-256": sha3_256,
  "sha3-512": sha3_512,
};

export const MAX_HASH_FILE_BYTES = 32 * 1024 * 1024;

export interface HashResult {
  algorithm: HashAlgorithm;
  source: "text" | "file";
  byteLength: number;
  digest: string;
}

export function generateHash(input: string | Uint8Array, algorithm: string): string {
  const hash = Object.hasOwn(HASH_FUNCTIONS, algorithm) ? HASH_FUNCTIONS[algorithm] : undefined;
  if (!hash) throw new Error("Unsupported hash algorithm");
  return bytesToHex(hash(typeof input === "string" ? utf8ToBytes(input) : input));
}

export function createHashResult(input: string | Uint8Array, algorithm: HashAlgorithm): HashResult {
  const isText = typeof input === "string";
  const bytes = isText ? utf8ToBytes(input) : input;
  if (isText && bytes.length === 0) throw new Error("Enter text to hash.");
  if (!isText && bytes.length > MAX_HASH_FILE_BYTES) {
    throw new Error("Choose a file of 32 MiB or less.");
  }
  return {
    algorithm,
    source: isText ? "text" : "file",
    byteLength: bytes.length,
    digest: generateHash(bytes, algorithm.id),
  };
}
