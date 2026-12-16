import { createHash } from "node:crypto";
import { describe, it, expect } from "vitest";
import { createHashResult, generateHash, MAX_HASH_FILE_BYTES } from "./hash-utils";
import { hashAlgorithms } from "./types";

describe("generateHash", () => {
  it("generates MD5 hash", () => {
    expect(generateHash("hello", "md5")).toBe("5d41402abc4b2a76b9719d911017c592");
  });
  it("generates SHA-1 hash", () => {
    expect(generateHash("hello", "sha1")).toBe("aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d");
  });
  it("generates SHA-256 hash", () => {
    expect(generateHash("hello", "sha256")).toBe(
      "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824"
    );
  });
  it("generates SHA-512 hash", () => {
    const hash = generateHash("hello", "sha512");
    expect(hash).toHaveLength(128);
    expect(hash).toMatch(/^[0-9a-f]+$/);
  });
  it("returns different hashes for different inputs", () => {
    const hash1 = generateHash("hello", "sha256");
    const hash2 = generateHash("world", "sha256");
    expect(hash1).not.toBe(hash2);
  });
  it("returns same hash for same input (deterministic)", () => {
    const hash1 = generateHash("test", "sha256");
    const hash2 = generateHash("test", "sha256");
    expect(hash1).toBe(hash2);
  });
  it("handles empty string", () => {
    const hash = generateHash("", "sha256");
    expect(hash).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("generates SHA3-256 using the standard abc test vector", () => {
    expect(generateHash("abc", "sha3-256")).toBe(
      "3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532",
    );
  });
  it("generates SHA3-512 using the standard abc test vector", () => {
    expect(generateHash("abc", "sha3-512")).toBe(
      "b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e" +
      "10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0",
    );
  });
  it("rejects unsupported algorithms", () => {
    expect(() => generateHash("abc", "unsupported")).toThrow("Unsupported hash algorithm");
    expect(() => generateHash("abc", "constructor")).toThrow("Unsupported hash algorithm");
  });
});

describe("createHashResult", () => {
  const text = " é🛠\n";
  const bytes = Uint8Array.of(0xff, 0x00, 0x0d, 0x0a, 0x80, 0x20);

  it.each(hashAlgorithms)("confirms text provenance and exact UTF-8 bytes for $name", (algorithm) => {
    expect(createHashResult(text, algorithm)).toEqual({
      algorithm,
      source: "text",
      byteLength: Buffer.byteLength(text),
      digest: createHash(algorithm.id).update(text).digest("hex"),
    });
  });

  it.each(hashAlgorithms)("hashes raw file bytes without decoding for $name", (algorithm) => {
    expect(createHashResult(bytes, algorithm)).toEqual({
      algorithm,
      source: "file",
      byteLength: bytes.length,
      digest: createHash(algorithm.id).update(bytes).digest("hex"),
    });
  });

  it("rejects missing text but preserves whitespace and empty files", () => {
    const algorithm = hashAlgorithms[0];
    expect(() => createHashResult("", algorithm)).toThrow("Enter text to hash.");
    expect(createHashResult(" ", algorithm).digest).toBe("7215ee9c7d9dc229d2921a40e899ec5f");
    expect(createHashResult(new Uint8Array(0), algorithm)).toEqual({
      algorithm,
      source: "file",
      byteLength: 0,
      digest: "d41d8cd98f00b204e9800998ecf8427e",
    });
  });

  it("accepts the file size limit and rejects the next byte", () => {
    const algorithm = hashAlgorithms[0];
    const atLimit = new Uint8Array(MAX_HASH_FILE_BYTES);
    expect(createHashResult(atLimit, algorithm).digest).toBe(
      createHash(algorithm.id).update(atLimit).digest("hex"),
    );
    expect(() => createHashResult(new Uint8Array(MAX_HASH_FILE_BYTES + 1), algorithm))
      .toThrow("Choose a file of 32 MiB or less.");
  });
});
