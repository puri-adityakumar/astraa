import { describe, expect, it } from "vitest";
import { convertBase64 } from "./convert";

const options = { urlSafe: false, wrap76: false };

describe("Base64 workspace conversion", () => {
  it.each(["77u/", new Uint8Array([0x37, 0x37, 0x75, 0x2f])])(
    "keeps BOM-only bytes when the text preview of %s is empty",
    (source) => {
      expect(convertBase64("decode", source, options)).toEqual({
        kind: "valid",
        text: "",
        decodedBytes: new Uint8Array([0xef, 0xbb, 0xbf]),
        inputBytes: 4,
        outputBytes: 3,
      });
    },
  );

  it("measures the binary result, not UTF-8 replacement characters in the preview", () => {
    expect(convertBase64("decode", "/w==", options)).toMatchObject({
      kind: "valid",
      text: "�",
      decodedBytes: new Uint8Array([0xff]),
      outputBytes: 1,
    });
  });

  it("never returns downloadable bytes for invalid input", () => {
    expect(convertBase64("decode", "not!", options)).toEqual({
      kind: "invalid",
      reason: "non-base64 chars",
    });
  });
});
