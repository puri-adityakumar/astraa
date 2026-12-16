import { describe, expect, it } from "vitest";
import { evaluateExpression, formatFiniteResult } from "./calculator-utils";
import { editExpression, initialKeypad, pressKey, preview } from "./keypad";

function enter(keys: string) {
  return keys.split(" ").reduce(pressKey, initialKeypad);
}

describe("calculator input", () => {
  it.each([
    ["2 π", "2×π", 2 * Math.PI],
    ["2 e", "2×e", 2 * Math.E],
    ["2 . π", "2.×π", 2 * Math.PI],
    ["2 . 5 e", "2.5×e", 2.5 * Math.E],
    ["2 × π", "2×π", 2 * Math.PI],
    ["π 2", "π×2", 2 * Math.PI],
    ["( 1 + 1 ) π", "(1+1)×π", 2 * Math.PI],
  ] as const)("keeps %s as distinct operands", (keys, expression, result) => {
    expect(enter(keys).expression).toBe(expression);
    expect(enter(`${keys} =`).answer).toBe(result);
  });

  it.each(["2 +", "2 ×", "2 ^ -", "( 2 + 7", "2 + ("])("rejects unfinished %s", (keys) => {
    expect(preview(enter(`${keys} =`))).toBeNull();
  });

  it.each([
    ["( 2 + 7 ) √", "3"],
    ["2 5 % √", "0.5"],
    ["9 √", "3"],
    ["9 + 1 6 √", "13"],
    ["9 + ( 2 + 7 ) √", "12"],
    ["2 × ( 2 + 2 ) 1/x", "0.5"],
    ["( 4 + 5 √ )", String(4 + Math.sqrt(5))],
    ["2 5 % 1/x", "4"],
    ["( 2 + 3 ) x!", "120"],
    ["1 0 0 log √", String(Math.sqrt(2))],
    ["- 2 ^ 2", "-4"],
    ["2 ^ - 3", "0.125"],
    ["2 ^ 3 ^ 2", "64"],
    ["2 + 2", "4"],
    ["2 + 3 = =", "5"],
    ["0 . 1 + 0 . 2", "0.3"],
  ])("previews and commits %s consistently", (keys, answer) => {
    expect(preview(enter(keys))).toBe(answer);
    expect(preview(enter(`${keys} =`))).toBe(answer);
  });

  it("chains with the unrounded answer and starts fresh on new digits", () => {
    expect(preview(enter("1 ÷ 3 = × 3 ="))).toBe("1");
    expect(preview(enter("2 - 4 = ^ 2 ="))).toBe("4");
    expect(preview(enter("2 + 3 = 2"))).toBe("2");
  });

  it("applies a typed factorial to the committed answer, not its final operand", () => {
    const result = enter("2 + 3 =");
    const edited = editExpression(result, "2+3!");
    expect(edited).toEqual(pressKey(result, "x!"));
    expect(preview(pressKey(edited, "="))).toBe("120");
    expect(preview(editExpression(result, "2+3%"))).toBe("0.05");
    expect(preview(editExpression(result, "2!+3"))).toBe("5");
    expect(preview(editExpression(initialKeypad, "2+3!"))).toBe("8");
  });

  it.each(["89.99999999999999", "90.00000000000001", "-89.99999999999999"])(
    "keeps the saved and pasted angle %s on the same side of the pole",
    (literal) => {
      const degrees = pressKey(initialKeypad, "DEG");
      const result = pressKey(editExpression(degrees, literal), "=");
      const text = preview(result);
      expect(text).toBe(literal);
      expect(formatFiniteResult(result.answer)).toBe(literal);
      const direct = preview(pressKey(result, "tan"));
      const pasted = preview(pressKey(editExpression(degrees, text ?? ""), "tan"));
      expect(direct).toBe(String(Math.tan(Number(literal) * (Math.PI / 180))));
      expect(pasted).toBe(direct);
    },
  );

  it("keeps decimal arithmetic consistent with saved and copied numbers", () => {
    const sum = enter("0 . 1 + 0 . 2 =");
    expect(sum.answer).toBe(0.3);
    expect(preview(sum)).toBe(String(sum.answer));
    expect(evaluateExpression("0.3-0.1")).toBe(0.2);
    expect(evaluateExpression("0.1*0.2")).toBe(0.02);
    expect(evaluateExpression("90-1e-14")).toBe(89.99999999999999);
    expect(evaluateExpression("1e200*1e50")).toBe(1e250);
  });

  it("preserves the angle selection on clear and error recovery", () => {
    expect(preview(enter("DEG 9 0 tan"))).toBeNull();
    expect(preview(enter("DEG 9 0 tan C 4 5 tan"))).toBe("1");
    expect(preview(enter("DEG 1 ÷ 0 = ⌫ 9 0 sin"))).toBe("1");
    expect(preview(enter("DEG 9 0 sin = RAD"))).toBe("1");
    expect(preview(enter("DEG 9 0 sin RAD ="))).toBe("1");
    expect(enter("DEG 9 0 sin RAD").expression).toBe("1");
    expect(preview(enter("DEG 9 0 tan RAD"))).toBe(String(Math.tan(90)));
    expect(preview(enter("RAD 0 sin"))).toBe("0");
  });

  it.each(["1 7 1 x!", "0 1/x", "- 4 √", "0 ln", "2 + √"])("rejects %s", (keys) => {
    expect(preview(enter(keys))).toBeNull();
    expect(preview(enter(`${keys} 7`))).toBe("7");
  });
});

describe("scientific expressions", () => {
  it.each([90, -90, 270, 450])("rejects tan(%s) in degrees", (degrees) => {
    expect(evaluateExpression(`tan(${degrees})`, "DEG")).toBeNaN();
  });

  it.each([89.999999999, 90.000000001])("keeps nearby tangent %s finite", (degrees) => {
    expect(evaluateExpression(`tan(${degrees})`, "DEG")).toBe(Math.tan(degrees * (Math.PI / 180)));
  });

  it("recognizes exact poles in radians", () => {
    expect(evaluateExpression("tan(pi/2)")).toBeNaN();
    expect(preview(enter("RAD ( 1 1 π ÷ 2 ) tan ="))).toBeNull();
    expect(evaluateExpression("sin(π/2)")).toBe(1);
  });

  it.each([-99, -13, -11, 11, 13, 99])("rejects only the pole at %sπ/2", (multiple) => {
    const pole = multiple * Math.PI / 2;
    expect(evaluateExpression(`tan(${multiple}*pi/2)`)).toBeNaN();
    const step = 2 ** (Math.floor(Math.log2(Math.abs(pole))) - 52);
    for (const offset of [-0.000001, -step, step, 0.000001]) {
      const neighbor = pole + offset;
      expect(evaluateExpression(`tan(${neighbor})`)).toBe(Math.tan(neighbor));
    }
  });

  it.each(["1 2", "2e", "1e+", "pi2", "sqrt()", "cos(0", "constructor(1)", "sqrt(-1)^0"])(
    "does not fabricate operands for %s",
    (input) => expect(evaluateExpression(input)).toBeNaN(),
  );

  it("rejects deeply nested input without overflowing the stack", () => {
    expect(evaluateExpression("(".repeat(5000) + "1" + ")".repeat(5000))).toBeNaN();
  });
});
