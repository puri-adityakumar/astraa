import { describe, it, expect } from "vitest";
import {
  convertUnit,
  convertTemperature,
  evaluateUnitConversion,
  unitCategories,
} from "./unit-conversions";

describe("convertTemperature", () => {
  it("converts Celsius to Fahrenheit", () => {
    expect(convertTemperature(0, "°C", "°F")).toBe(32);
  });
  it("converts Fahrenheit to Celsius", () => {
    expect(convertTemperature(32, "°F", "°C")).toBe(0);
  });
  it("converts Celsius to Kelvin", () => {
    expect(convertTemperature(0, "°C", "K")).toBe(273.15);
  });
  it("converts Kelvin to Celsius", () => {
    expect(convertTemperature(273.15, "K", "°C")).toBe(0);
  });
  it("converts 100°C to 212°F", () => {
    expect(convertTemperature(100, "°C", "°F")).toBe(212);
  });
  it("converts same unit to itself", () => {
    expect(convertTemperature(25, "°C", "°C")).toBe(25);
  });
  it.each([1e308, -1e308])("keeps %s °F finite in both Celsius and Kelvin", (value) => {
    for (const to of ["°C", "K"]) {
      const converted = convertTemperature(value, "°F", to);
      expect(converted / value).toBeCloseTo(5 / 9, 14);
      expect(convertTemperature(converted, to, "°F") / value).toBeCloseTo(1, 14);
    }
  });
  it.each([5e307, -5e307])("keeps %s °C finite in Fahrenheit", (value) => {
    expect(convertTemperature(value, "°C", "°F") / value).toBeCloseTo(9 / 5, 14);
  });
  it("keeps -40 the same in Celsius and Fahrenheit", () => {
    expect(convertTemperature(-40, "°C", "°F")).toBe(-40);
    expect(convertTemperature(-40, "°F", "°C")).toBe(-40);
  });
  it("does not round-trip same-unit values through an offset", () => {
    expect(convertTemperature(1e-15, "K", "K")).toBe(1e-15);
    expect(convertTemperature(-Number.MAX_VALUE, "°F", "°F")).toBe(-Number.MAX_VALUE);
  });
});

describe("convertUnit", () => {
  it("converts meters to kilometers", () => {
    const length = unitCategories.find((c) => c.name === "Length");
    const meter = length!.units.find((u) => u.symbol === "m")!;
    const km = length!.units.find((u) => u.symbol === "km")!;
    expect(convertUnit(1000, meter, km, "Length")).toBeCloseTo(1);
  });
  it("converts kg to grams", () => {
    const mass = unitCategories.find((c) => c.name === "Mass")!;
    const kg = mass.units.find((u) => u.symbol === "kg")!;
    const g = mass.units.find((u) => u.symbol === "g")!;
    expect(convertUnit(1, kg, g, "Mass")).toBeCloseTo(1000);
  });
  it("converts same unit to itself", () => {
    const length = unitCategories.find((c) => c.name === "Length")!;
    const meter = length.units.find((u) => u.symbol === "m")!;
    expect(convertUnit(5, meter, meter, "Length")).toBeCloseTo(5);
  });
  it("delegates temperature to convertTemperature", () => {
    const temp = unitCategories.find((c) => c.name === "Temperature")!;
    const celsius = temp.units.find((u) => u.symbol === "°C")!;
    const fahrenheit = temp.units.find((u) => u.symbol === "°F")!;
    expect(convertUnit(100, celsius, fahrenheit, "Temperature")).toBe(212);
  });
  it("converts bytes to kilobytes", () => {
    const bits = unitCategories.find((c) => c.name === "Bits & Bytes")!;
    const byte = bits.units.find((u) => u.symbol === "B")!;
    const kb = bits.units.find((u) => u.symbol === "KB")!;
    expect(convertUnit(1000, byte, kb, "Bits & Bytes")).toBeCloseTo(1);
  });

  it.each([
    ["KiB", 1024],
    ["MiB", 1048576],
    ["GiB", 1073741824],
    ["TiB", 1099511627776],
    ["KB", 1000],
    ["MB", 1000000],
    ["GB", 1000000000],
    ["TB", 1000000000000],
  ])("converts %s to and from the exact byte count %d", (symbol, count) => {
    const category = unitCategories.find((c) => c.name === "Bits & Bytes")!;
    const unit = category.units.find((u) => u.symbol === symbol)!;
    const byte = category.units.find((u) => u.symbol === "B")!;
    expect(convertUnit(1, unit, byte, category.name)).toBe(count);
    expect(convertUnit(count, byte, unit, category.name)).toBe(1);
  });

  it.each(unitCategories)("round-trips every unit pair in $name", ({ name, units }) => {
    for (const from of units) {
      for (const to of units) {
        const value = 123.456789;
        const converted = convertUnit(value, from, to, name);
        expect(convertUnit(converted, to, from, name)).toBeCloseTo(value, 10);
      }
    }
  });

  it("avoids an overflow in the linear base unit when the final value is finite", () => {
    const length = unitCategories.find((c) => c.name === "Length")!;
    const km = length.units.find((u) => u.symbol === "km")!;
    const mi = length.units.find((u) => u.symbol === "mi")!;
    expect(convertUnit(1e308, km, mi, length.name) / 1e308).toBeCloseTo(1000 / 1609.34, 14);
  });

  it("preserves a representable subnormal result", () => {
    const length = unitCategories.find((c) => c.name === "Length")!;
    const cm = length.units.find((u) => u.symbol === "cm")!;
    const mm = length.units.find((u) => u.symbol === "mm")!;
    expect(convertUnit(Number.MIN_VALUE, cm, mm, length.name)).toBe(5e-323);
  });
});

describe("evaluateUnitConversion", () => {
  const temperature = unitCategories.find((category) => category.name === "Temperature")!;
  const [celsius, fahrenheit] = temperature.units;

  function cToF(input: string) {
    return evaluateUnitConversion(input, celsius!, fahrenheit!, temperature.name);
  }

  it.each(["", "   "])("recognizes %j as empty", (input) => {
    expect(cToF(input)).toEqual({ type: "empty" });
  });

  it.each(["ten", "NaN", "1e"])("recognizes %j as invalid", (input) => {
    expect(cToF(input)).toEqual({ type: "invalid" });
  });

  it.each(["1e308", "-1e308", "1e309", "Infinity"])("rejects %j as out of range", (input) => {
    expect(cToF(input)).toEqual({ type: "range" });
  });

  it("returns a successful result for zero and recovers on a supported value", () => {
    expect(cToF("0")).toEqual({ type: "result", amount: 0, value: 32 });
    expect(cToF("100")).toEqual({ type: "result", amount: 100, value: 212 });
  });

  it("rejects a linear result that underflows to zero", () => {
    const length = unitCategories.find((category) => category.name === "Length")!;
    const mm = length.units.find((u) => u.symbol === "mm")!;
    const km = length.units.find((u) => u.symbol === "km")!;
    expect(evaluateUnitConversion("5e-324", mm, km, length.name)).toEqual({ type: "range" });
  });
});

describe("unitCategories", () => {
  it("has at least 5 categories", () => {
    expect(unitCategories.length).toBeGreaterThanOrEqual(5);
  });
  it("each category has units", () => {
    for (const category of unitCategories) {
      expect(category.units.length).toBeGreaterThan(0);
    }
  });
  it("each unit has name, symbol, and ratio", () => {
    for (const category of unitCategories) {
      for (const unit of category.units) {
        expect(unit.name).toBeTruthy();
        expect(unit.symbol).toBeTruthy();
        expect(typeof unit.ratio).toBe("number");
      }
    }
  });
});
