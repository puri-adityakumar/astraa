import { describe, it, expect } from "vitest";
import {
  measuredExportSize,
  selectedExportSize,
  fittedDisplaySize,
  fittedCodePadding,
  fittedCodeScale,
} from "./capture";
import { DEFAULT_STATE } from "./defaults";

describe("measuredExportSize (legacy branch)", () => {
  it("multiplies the measured display bounds by the scale", () => {
    expect(measuredExportSize(400, 225, 1)).toEqual({ width: 400, height: 225 });
    expect(measuredExportSize(400, 225, 2)).toEqual({ width: 800, height: 450 });
  });

  it("keeps the unrounded float math of the current exporter", () => {
    expect(measuredExportSize(888, 499.5, 2)).toEqual({ width: 1776, height: 999 });
    expect(measuredExportSize(719.5, 404.75, 1)).toEqual({
      width: 719.5,
      height: 404.75,
    });
  });
});

describe("code composition fit", () => {
  const aspect = { w: 1200, h: 675 };
  const phone = { width: 256, height: 144 };

  it("preserves selected padding whenever the full composition fits", () => {
    expect(fittedCodePadding(phone, { width: 240, height: 130 }, aspect, 16)).toBe(16);
    expect(fittedCodePadding({ width: 888, height: 499.5 },
      { width: 480, height: 339 }, aspect, 64)).toBe(64);
  });

  it("uses spare space for padding without pushing the code out of the image", () => {
    expect(fittedCodePadding(phone, { width: 445, height: 339 }, aspect, 64)).toBe(15.25);
  });

  it("keeps a larger saved margin distinct on a constrained Web canvas", () => {
    expect(fittedCodePadding(phone, { width: 720, height: 595 }, aspect, 128))
      .toBeCloseTo(128 * 256 / 1200);
  });

  it("keeps absolute padding at canonical Terminal size", () => {
    expect(fittedCodePadding({ width: 100, height: 100 }, { width: 456, height: 580 },
      { w: 100, h: 100 }, 128)).toBe(128);
  });

  it("fits both axes without upscaling and declines an unreadably small capture", () => {
    expect(fittedCodeScale(phone, { width: 210, height: 100 }, 14)).toBe(1);
    expect(fittedCodeScale(phone, { width: 300, height: 180 }, 14)).toBe(0.8);
    expect(fittedCodeScale(phone, { width: 448, height: 130 }, 14)).toBe(8 / 14);
    expect(fittedCodeScale(phone, { width: 449, height: 130 }, 14)).toBeNull();
    expect(fittedCodeScale({ width: 0, height: 0 }, phone, 14)).toBeNull();
  });
});

describe("selectedExportSize (terminal branch)", () => {
  it("uses the selected composition size times the scale", () => {
    expect(selectedExportSize({ w: 1200, h: 675 }, 1)).toEqual({
      width: 1200,
      height: 675,
    });
    expect(selectedExportSize({ w: 1200, h: 675 }, 2)).toEqual({
      width: 2400,
      height: 1350,
    });
  });

  it("is independent of any display/viewport bounds", () => {
    const aspect = { w: 1080, h: 1920 };
    expect(selectedExportSize(aspect, 1)).toEqual({ width: 1080, height: 1920 });
    expect(selectedExportSize(aspect, 2)).toEqual({ width: 2160, height: 3840 });
  });

  it("matches the default snippet selection", () => {
    expect(selectedExportSize(DEFAULT_STATE.aspect, 2)).toEqual({
      width: 2400,
      height: 1350,
    });
  });
});

describe("fittedDisplaySize (terminal display wrapper)", () => {
  const ASPECT = { w: 1200, h: 675 };

  it("fits the composition to the host width", () => {
    expect(fittedDisplaySize(720, 560, ASPECT)).toEqual({
      width: 720,
      height: 405,
      scale: 0.6,
    });
    expect(fittedDisplaySize(343, 560, ASPECT)).toEqual({
      width: 343,
      height: 192.9375,
      scale: 343 / 1200,
    });
  });

  it("caps the display height for tall compositions", () => {
    const fit = fittedDisplaySize(720, 560, { w: 1080, h: 1920 });
    expect(fit.height).toBe(560);
    expect(fit.width).toBeCloseTo((560 / 1920) * 1080, 10);
    expect(fit.scale).toBeCloseTo(560 / 1920, 10);
  });

  it("keeps a tall custom aspect entirely inside a short viewport", () => {
    const fit = fittedDisplaySize(672, 96, { w: 500, h: 2500 });
    expect(fit.height).toBeCloseTo(96);
    expect(fit.width).toBeCloseTo(19.2);
    expect(fit.width / fit.height).toBeCloseTo(1 / 5);
  });

  it("uses whichever axis is tighter without stretching screenshot proportions", () => {
    const portrait = { w: 1080, h: 1920 };
    const narrow = fittedDisplaySize(230, 700, portrait);
    const short = fittedDisplaySize(988, 400, portrait);
    expect(narrow.width).toBe(230);
    expect(narrow.height).toBeCloseTo(230 * 1920 / 1080);
    expect(short).toMatchObject({ width: 225, height: 400 });
    expect(selectedExportSize(portrait, 2)).toEqual({ width: 2160, height: 3840 });
  });

  it("never upscales a small composition past its natural size", () => {
    expect(fittedDisplaySize(720, 560, { w: 400, h: 300 })).toEqual({
      width: 400,
      height: 300,
      scale: 1,
    });
  });

  it("returns a zero fit before the host has been measured", () => {
    expect(fittedDisplaySize(0, 560, ASPECT)).toEqual({
      width: 0,
      height: 0,
      scale: 0,
    });
  });
});
