import { describe, it, expect } from "vitest";
import {
  evaluateExpression,
  formatFiniteResult,
  scientificFunctions,
} from "./calculator-utils";

describe("evaluateExpression", () => {
  it("evaluates basic addition", () => {
    expect(evaluateExpression("2+3")).toBe(5);
  });
  it("evaluates basic subtraction", () => {
    expect(evaluateExpression("10-4")).toBe(6);
  });
  it("evaluates multiplication", () => {
    expect(evaluateExpression("3*4")).toBe(12);
  });
  it("evaluates division", () => {
    expect(evaluateExpression("10/2")).toBe(5);
  });
  it("respects operator precedence", () => {
    expect(evaluateExpression("2+3*4")).toBe(14);
  });
  it("handles exponentiation", () => {
    expect(evaluateExpression("2^3")).toBe(8);
  });
  it("handles chained operations", () => {
    expect(evaluateExpression("1+2+3+4")).toBe(10);
  });
  it("returns 0 for empty string", () => {
    expect(evaluateExpression("")).toBe(0);
  });
  it("handles whitespace", () => {
    expect(evaluateExpression(" 2 + 3 ")).toBe(5);
  });
  it("handles decimal numbers", () => {
    expect(evaluateExpression("1.5+2.5")).toBe(4);
  });
  it("handles division by zero", () => {
    expect(evaluateExpression("5/0")).toBe(Infinity);
  });
  it("handles nested parentheses", () => {
    expect(evaluateExpression("(2+3)*(4-(1+1))")).toBe(10);
  });
  it("treats percent as a postfix division by 100", () => {
    expect(evaluateExpression("50%")).toBe(0.5);
    expect(evaluateExpression("(25+25)%*200")).toBe(100);
    expect(evaluateExpression("50%+25%")).toBe(0.75);
  });
  it("handles unary signs at the start, after operators, and in parentheses", () => {
    expect(evaluateExpression("-2+1")).toBe(-1);
    expect(evaluateExpression("3*-2")).toBe(-6);
    expect(evaluateExpression("3--2")).toBe(5);
    expect(evaluateExpression("(-2+1)*4")).toBe(-4);
    expect(evaluateExpression("-(2+3)")).toBe(-5);
    expect(evaluateExpression("-2^2")).toBe(-4);
    expect(evaluateExpression("2^-2")).toBe(0.25);
  });
  it("handles signed scientific notation", () => {
    expect(evaluateExpression("1e+21+1e+21")).toBe(2e21);
    expect(evaluateExpression("2E-3*1e+3")).toBe(2);
    expect(evaluateExpression("-1e-2+1")).toBe(0.99);
  });
  it.each(["(2+2", "2+2)", "()", "2+", "2a+3", "2(3)", "%2", "1e+"])(
    "rejects malformed expression %s",
    (expression) => {
      expect(evaluateExpression(expression)).toBeNaN();
    },
  );
});

describe("formatFiniteResult", () => {
  it("formats finite results unchanged", () => {
    expect(formatFiniteResult(5)).toBe("5");
    expect(formatFiniteResult(-0.5)).toBe("-0.5");
    expect(formatFiniteResult(0)).toBe("0");
    expect(formatFiniteResult(2.5)).toBe("2.5");
  });
  it.each(["5/0", "-5/0", "0/0"])("rejects zero-division result %s", (expression) => {
    expect(formatFiniteResult(evaluateExpression(expression))).toBeNull();
  });
  it.each(["1e999", "1e308*10", "9^999"])("rejects overflow result %s", (expression) => {
    expect(formatFiniteResult(evaluateExpression(expression))).toBeNull();
  });
  it("rejects domain errors from the scientific functions", () => {
    expect(formatFiniteResult(scientificFunctions.ln(0))).toBeNull();
    expect(formatFiniteResult(scientificFunctions.log(0))).toBeNull();
    expect(formatFiniteResult(scientificFunctions.sqrt(-1))).toBeNull();
    expect(formatFiniteResult(scientificFunctions.fact(171))).toBeNull();
  });
  it("keeps large finite scientific results", () => {
    expect(formatFiniteResult(scientificFunctions.fact(170))).not.toBeNull();
    expect(formatFiniteResult(scientificFunctions.sqrt(9))).toBe("3");
  });
  it("keeps recovering after a rejected result", () => {
    expect(formatFiniteResult(evaluateExpression("5/0"))).toBeNull();
    expect(formatFiniteResult(evaluateExpression("2+3*4"))).toBe("14");
    expect(formatFiniteResult(scientificFunctions.ln(0))).toBeNull();
    expect(formatFiniteResult(evaluateExpression("10/4"))).toBe("2.5");
  });
});

describe("scientificFunctions", () => {
  it("calculates factorial of 0", () => {
    expect(scientificFunctions.fact(0)).toBe(1);
  });
  it("calculates factorial of 5", () => {
    expect(scientificFunctions.fact(5)).toBe(120);
  });
  it("returns NaN for negative factorial", () => {
    expect(scientificFunctions.fact(-1)).toBeNaN();
  });
  it("returns Infinity above the largest finite factorial", () => {
    expect(scientificFunctions.fact(170)).toBeLessThan(Infinity);
    expect(scientificFunctions.fact(171)).toBe(Infinity);
    expect(scientificFunctions.fact(1e21)).toBe(Infinity);
  });
  it("rejects fractional and non-finite factorial inputs", () => {
    expect(scientificFunctions.fact(2.5)).toBeNaN();
    expect(scientificFunctions.fact(NaN)).toBeNaN();
    expect(scientificFunctions.fact(Infinity)).toBeNaN();
  });
  it("calculates sqrt", () => {
    expect(scientificFunctions.sqrt(9)).toBe(3);
  });
  it("calculates abs", () => {
    expect(scientificFunctions.abs(-5)).toBe(5);
  });
  it("calculates log10", () => {
    expect(scientificFunctions.log(100)).toBe(2);
  });
  it("calculates natural log", () => {
    expect(scientificFunctions.ln(Math.E)).toBeCloseTo(1);
  });
  it("calculates inverse trig in RAD, DEG, and GRAD", () => {
    expect(evaluateExpression("asin(0.5)", "DEG")).toBe(30);
    expect(evaluateExpression("acos(0.5)", "DEG")).toBe(60);
    expect(evaluateExpression("atan(1)", "DEG")).toBe(45);
    expect(evaluateExpression("asin(1)", "GRAD")).toBe(100);
    expect(evaluateExpression("acos(-1)", "GRAD")).toBe(200);
    expect(evaluateExpression("atan(1)", "GRAD")).toBe(50);
    expect(evaluateExpression("asin(1)", "RAD")).toBeCloseTo(Math.PI / 2);
    expect(evaluateExpression("asin(2)", "DEG")).toBeNaN();
    expect(evaluateExpression("acos(-2)", "DEG")).toBeNaN();
  });
  it("handles exact special angles and poles in DEG and GRAD", () => {
    expect(evaluateExpression("sin(30)", "DEG")).toBe(0.5);
    expect(evaluateExpression("cos(60)", "DEG")).toBe(0.5);
    expect(evaluateExpression("sin(100)", "GRAD")).toBe(1);
    expect(evaluateExpression("cos(100)", "GRAD")).toBe(0);
    expect(evaluateExpression("tan(100)", "GRAD")).toBeNaN();
    expect(evaluateExpression("tan(50)", "GRAD")).toBe(1);
    expect(evaluateExpression("sec(0)", "DEG")).toBe(1);
    expect(evaluateExpression("sec(90)", "DEG")).toBeNaN();
    expect(evaluateExpression("csc(0)", "DEG")).toBeNaN();
    expect(evaluateExpression("cot(45)", "DEG")).toBe(1);
  });
  it("calculates hyperbolic and inverse hyperbolic functions", () => {
    expect(evaluateExpression("sinh(0)")).toBe(0);
    expect(evaluateExpression("cosh(0)")).toBe(1);
    expect(evaluateExpression("tanh(0)")).toBe(0);
    expect(evaluateExpression("asinh(sinh(1.5))")).toBeCloseTo(1.5);
    expect(evaluateExpression("acosh(cosh(2))")).toBeCloseTo(2);
    expect(evaluateExpression("atanh(tanh(0.5))")).toBeCloseTo(0.5);
    expect(evaluateExpression("acosh(0.5)")).toBeNaN();
    expect(formatFiniteResult(evaluateExpression("atanh(1)"))).toBeNull();
  });
  it("calculates powers, roots, logs, and rounding", () => {
    expect(evaluateExpression("sq(0.1)")).toBe(0.01);
    expect(evaluateExpression("cube(3)")).toBe(27);
    expect(evaluateExpression("cbrt(-8)")).toBe(-2);
    expect(evaluateExpression("∛(27)")).toBe(3);
    expect(evaluateExpression("log2(8)")).toBe(3);
    expect(evaluateExpression("pow10(3)")).toBe(1000);
    expect(evaluateExpression("pow2(10)")).toBe(1024);
    expect(evaluateExpression("exp(0)")).toBe(1);
    expect(evaluateExpression("floor(3.9)")).toBe(3);
    expect(evaluateExpression("ceil(3.1)")).toBe(4);
    expect(evaluateExpression("round(3.5)")).toBe(4);
  });
  it("calculates binary scientific operators (mod, yroot, logbase, nCr, nPr)", () => {
    expect(evaluateExpression("10 mod 3")).toBe(1);
    expect(evaluateExpression("0.3 mod 0.1")).toBe(0);
    expect(evaluateExpression("10 mod 0")).toBeNaN();
    expect(evaluateExpression("27 ʸ√ 3")).toBe(3);
    expect(evaluateExpression("64 yroot 3")).toBe(4);
    expect(evaluateExpression("(-8) yroot 3")).toBe(-2);
    expect(evaluateExpression("-16 yroot 4")).toBe(-2);
    expect(evaluateExpression("(-16) yroot 4")).toBeNaN();
    expect(evaluateExpression("8 logᵧ 2")).toBe(3);
    expect(evaluateExpression("1000 logbase 10")).toBe(3);
    expect(evaluateExpression("8 logbase 1")).toBeNaN();
    expect(evaluateExpression("5 nCr 2")).toBe(10);
    expect(evaluateExpression("5 nPr 2")).toBe(20);
    expect(evaluateExpression("1000 nCr 2")).toBe(499500);
    expect(evaluateExpression("3 nCr 5")).toBeNaN();
  });
  it("supports constants tau, phi, and Ans", () => {
    expect(evaluateExpression("τ")).toBe(2 * Math.PI);
    expect(evaluateExpression("tau/2")).toBeCloseTo(Math.PI);
    expect(evaluateExpression("φ")).toBeCloseTo(1.618033988749895);
    expect(evaluateExpression("2*Ans+3", "RAD", 5)).toBe(13);
  });
});
