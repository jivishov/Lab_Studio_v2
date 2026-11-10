import { describe, expect, it } from "vitest";
import type { FormulaNode } from "../../domain/types";
import { evaluateFormula } from "../../runtime/formula";

/**
 * Calculations whose arithmetic is declared as data (composable 3D plan, stage S06, 2026-11-10; B3 item 2): the
 * evaluator works a tree of the four operations out, and refuses in a sentence what it cannot work out.
 */
const n = (value: number): FormulaNode => ({ number: value });
const input = (name: string): FormulaNode => ({ input: name });
const constant = (name: string): FormulaNode => ({ constant: name });

describe("evaluateFormula", () => {
  it("works out the four operations", () => {
    expect(evaluateFormula({ op: "add", args: [n(2), n(3)] }, {}, {})).toEqual({ ok: true, value: 5 });
    expect(evaluateFormula({ op: "sub", args: [n(2), n(3)] }, {}, {})).toEqual({ ok: true, value: -1 });
    expect(evaluateFormula({ op: "mul", args: [n(2), n(3)] }, {}, {})).toEqual({ ok: true, value: 6 });
    expect(evaluateFormula({ op: "div", args: [n(3), n(2)] }, {}, {})).toEqual({ ok: true, value: 1.5 });
  });

  it("works a run of additions or multiplications left to right", () => {
    expect(evaluateFormula({ op: "add", args: [n(0.1), n(0.2), n(0.3)] }, {}, {})).toEqual({ ok: true, value: (0.1 + 0.2) + 0.3 });
    expect(evaluateFormula({ op: "mul", args: [n(0.1), n(3), n(7)] }, {}, {})).toEqual({ ok: true, value: (0.1 * 3) * 7 });
  });

  it("reads inputs and constants by name", () => {
    const hardness: FormulaNode = { op: "div", args: [{ op: "mul", args: [input("mass"), n(1_000_000)] }, input("volume")] };
    expect(evaluateFormula(hardness, { mass: 0.0075, volume: 20 }, {})).toEqual({ ok: true, value: 375 });
    const sulfate: FormulaNode = { op: "mul", args: [input("mass"), constant("factor")] };
    expect(evaluateFormula(sulfate, { mass: 2 }, { factor: 0.5 })).toEqual({ ok: true, value: 1 });
  });

  it("refuses, in a sentence, what it cannot work out", () => {
    expect(evaluateFormula({ op: "div", args: [n(1), { op: "sub", args: [n(2), n(2)] }] }, {}, {}))
      .toEqual({ ok: false, message: "The formula divides by zero." });
    expect(evaluateFormula(input("mass"), {}, {})).toEqual({ ok: false, message: "The formula needs \"mass\", which has no value yet." });
    expect(evaluateFormula(input("mass"), { mass: Number.NaN }, {})).toEqual({ ok: false, message: "The formula needs \"mass\", which has no value yet." });
    expect(evaluateFormula(constant("factor"), {}, {})).toEqual({ ok: false, message: "The formula uses \"factor\", which is not one of its constants." });
    expect(evaluateFormula({ op: "mul", args: [n(1e308), n(10)] }, {}, {}))
      .toEqual({ ok: false, message: "The formula's result is too large to be a number." });
  });

  it("reads only the names it was given, not ones every object has", () => {
    expect(evaluateFormula(input("constructor"), {}, {}).ok).toBe(false);
    expect(evaluateFormula(constant("toString"), {}, {}).ok).toBe(false);
  });

  it("refuses a malformed tree instead of guessing", () => {
    const malformed = { ok: false, message: "This step's formula is not well formed." };
    const cases: unknown[] = [
      null,
      "mass × 2",
      { op: "pow", args: [n(2), n(3)] },
      { op: "add", args: [n(2)] },
      { op: "sub", args: [n(5), n(2), n(1)] },
      { op: "div", args: [n(5)] },
      { op: "mul", args: "2, 3" },
      { number: Number.POSITIVE_INFINITY },
      { number: "2" },
      {},
    ];
    for (const tree of cases) expect(evaluateFormula(tree as FormulaNode, {}, {}), JSON.stringify(tree)).toEqual(malformed);
  });
});
