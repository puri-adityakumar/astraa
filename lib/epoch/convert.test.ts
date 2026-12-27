import { describe, expect, it } from "vitest";

import { convertEpoch, epochEntries } from "./convert";

describe("Unix time", () => {
  it.each([
    ["1700000000", "s", 1700000000000],
    ["1700000000123", "ms", 1700000000123],
    ["-1700000000123", "ms", -1700000000123],
    ["+1700000000.123", "s", 1700000000123],
    ["-0.001", "s", -1],
    ["1.001", "s", 1001],
  ])("shows the inferred unit for %s", (value, source, milliseconds) => {
    expect(convertEpoch(value, "auto")).toMatchObject({
      milliseconds, source, hint: expect.stringContaining("inferred"),
    });
  });

  it.each(["-1", "42", "123456789", "12345678901", "123456789012", "0000000001"])(
    "asks for a unit for %s and respects either override",
    (value) => {
      expect(convertEpoch(value, "auto")).toEqual({ error: expect.stringMatching(/ambiguous/i) });
      expect(convertEpoch(value, "s")).toMatchObject({ milliseconds: Number(value) * 1000 });
      expect(convertEpoch(value, "ms")).toMatchObject({ milliseconds: Number(value) });
    },
  );

  it("lets the explicit unit override the digit count", () => {
    expect(convertEpoch("1700000000", "ms")).toMatchObject({
      milliseconds: 1700000000, hint: "10 digits · milliseconds selected",
    });
    expect(convertEpoch("1700000000123", "s")).toMatchObject({
      milliseconds: 1700000000123000, hint: "13 digits · seconds selected",
    });
  });

  it.each(["auto", "s", "ms"] as const)("converts epoch zero with %s", (unit) => {
    expect(convertEpoch("0", unit)).toMatchObject({
      milliseconds: 0, seconds: "0", iso: "1970-01-01T00:00:00.000Z",
    });
  });

  it("preserves the sign of subsecond timestamps before the epoch", () => {
    expect(convertEpoch(" -1 ", "ms")).toMatchObject({
      milliseconds: -1, seconds: "-0.001", iso: "1969-12-31T23:59:59.999Z",
    });
  });

  it.each([
    "-8640000000000000", "-1010", "-100", "0", "1", "999", "8640000000000000",
    "8639999999999999", "-8639999999999999",
  ])("round trips %s ms through ISO and decimal seconds", (value) => {
    const result = convertEpoch(value, "ms");
    if ("error" in result) throw new Error(result.error);
    expect(convertEpoch(result.seconds, "s")).toMatchObject({ milliseconds: Number(value) });
    expect(convertEpoch(result.iso, "iso")).toMatchObject({ milliseconds: Number(value) });
  });

  it.each([
    ["", "auto"], ["1e3", "s"], ["0x10", "ms"], ["1.5", "ms"], ["-0.0009", "s"],
    ["8640000000000001", "ms"], ["-8640000000000.001", "s"], ["9".repeat(1000), "auto"],
  ] as const)("rejects malformed, imprecise or out-of-range %s %s", (value, unit) => {
    expect(convertEpoch(value, unit)).toEqual({ error: expect.any(String) });
  });
});

describe("ISO 8601", () => {
  it.each([
    ["2023-11-15T03:43:20.123+05:30", "2023-11-14T22:13:20.123Z"],
    ["2024-02-29T23:15:00-02:00", "2024-03-01T01:15:00.000Z"],
    ["2000-02-29T00:00Z", "2000-02-29T00:00:00.000Z"],
    ["0000-02-29T01:02:03.4Z", "0000-02-29T01:02:03.400Z"],
    ["0099-01-01T01:02:03.04Z", "0099-01-01T01:02:03.040Z"],
  ])("converts %s without treating the wall clock as local", (value, iso) => {
    expect(convertEpoch(value, "iso")).toMatchObject({ iso, source: "iso" });
  });

  it.each([
    "1900-02-29T12:13:14Z", "2023-02-29T12:13:14Z", "2024-04-31T12:13:14+05:30",
    "2023-00-01T12:13:14Z", "2023-01-00T12:13:14Z", "2023-01-01T24:00:00Z",
    "2023-01-01T00:59:60Z", "2023-01-01T00:00:00.0001Z", "2023-01-01T00:00:00+24:00",
    "2023-01-01T00:00:00-02:60", "+275760-09-13T00:00:00.001Z", "-000000-01-01T00:00Z",
  ])("rejects invalid or unrepresentable dates: %s", (value) => {
    expect(convertEpoch(value, "iso")).toEqual({ error: expect.any(String) });
  });

  it.each(["2024-02-29", "2024-02-29T01:23:45.678"])("requires a zone on %s", (value) => {
    expect(convertEpoch(value, "iso")).toEqual({ error: expect.stringMatching(/offset/) });
  });

  it("preserves the local era across the start of year one", () => {
    const result = convertEpoch("0001-01-01T00:00:00Z", "iso");
    if ("error" in result) throw new Error(result.error);
    expect(epochEntries(result, "Etc/GMT+1")[1]?.value).toContain("1 BC");
  });

  it("shows local time in the requested zone without losing the instant", () => {
    const result = convertEpoch("2023-11-15T03:43:20.123+05:30", "iso");
    if ("error" in result) throw new Error(result.error);
    expect(epochEntries(result, "Asia/Kolkata").map((entry) => entry.copyText)).toEqual([
      "2023-11-14T22:13:20.123Z",
      "15 Nov 2023, 03:43:20.123 Asia/Kolkata",
      "1700000000.123",
      "1700000000123",
    ]);
    expect(epochEntries(result, "America/New_York")[1]?.value).toBe("14 Nov 2023, 17:13:20.123");
    expect(epochEntries(result, null)[1]?.copyText).toBe("");
    expect(epochEntries(null).every(({ value, copyText }) => !value && !copyText)).toBe(true);
  });
});
