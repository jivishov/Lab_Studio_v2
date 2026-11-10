import { describe, expect, it } from "vitest";
import type { FormulaNode } from "../../domain/types";
import { evaluateFormula } from "../../runtime/formula";
import { formulaToText, parseFormula } from "../experiment/formulaText";

/**
 * A formula as a teacher types it (composable 3D plan, stage S06, 2026-11-10): `parseFormula` turns the text into the
 * tree the runtime works out, and `formulaToText` writes a tree back. Only numbers, the formula's own names, the four
 * operations and brackets are accepted; every refusal is a sentence; and text written from a tree reads back as a tree
 * that works out to the same number by the same steps.
 */
const INPUTS = ["mass", "volume"];
const CONSTANTS = ["sulfatePerBariumSulfate"];

const tree = (text: string, inputs = INPUTS, constants = CONSTANTS): FormulaNode => {
  const parsed = parseFormula(text, inputs, constants);
  if (!parsed.ok) throw new Error(`"${text}" did not parse: ${parsed.message}`);
  return parsed.tree;
};
const refusal = (text: string, inputs = INPUTS, constants = CONSTANTS): string => {
  const parsed = parseFormula(text, inputs, constants);
  if (parsed.ok) throw new Error(`"${text}" parsed, but should not have`);
  return parsed.message;
};

const mass = { input: "mass" };
const volume = { input: "volume" };
const factor = { constant: "sulfatePerBariumSulfate" };

describe("parseFormula", () => {
  it("reads the formula a teacher types for a gravimetric result", () => {
    expect(tree("mass × sulfatePerBariumSulfate × 1000000 ÷ volume")).toEqual({
      op: "div",
      args: [{ op: "mul", args: [mass, factor, { number: 1000000 }] }, volume],
    });
  });

  it("puts × and ÷ before + and -, and works each level left to right", () => {
    expect(tree("mass + volume × 2")).toEqual({ op: "add", args: [mass, { op: "mul", args: [volume, { number: 2 }] }] });
    expect(tree("mass ÷ volume × 2")).toEqual({ op: "mul", args: [{ op: "div", args: [mass, volume] }, { number: 2 }] });
    expect(tree("mass - volume - 1")).toEqual({ op: "sub", args: [{ op: "sub", args: [mass, volume] }, { number: 1 }] });
    expect(tree("mass + volume - 1 + 2")).toEqual({
      op: "add",
      args: [{ op: "sub", args: [{ op: "add", args: [mass, volume] }, { number: 1 }] }, { number: 2 }],
    });
  });

  it("follows brackets", () => {
    expect(tree("(mass + volume) × 2")).toEqual({ op: "mul", args: [{ op: "add", args: [mass, volume] }, { number: 2 }] });
    expect(tree("mass × (volume × 2)")).toEqual({ op: "mul", args: [mass, { op: "mul", args: [volume, { number: 2 }] }] });
    expect(tree("((mass))")).toEqual(mass);
  });

  it("accepts the keyboard's operators and the typographic minus as the same operations", () => {
    expect(tree("mass*sulfatePerBariumSulfate/volume")).toEqual(tree("mass × sulfatePerBariumSulfate ÷ volume"));
    expect(tree("mass − volume")).toEqual(tree("mass - volume"));
  });

  it("reads decimals and powers of ten as numbers", () => {
    expect(tree(".5")).toEqual({ number: 0.5 });
    expect(tree("0.4116")).toEqual({ number: 0.4116 });
    expect(tree("6.022e23")).toEqual({ number: 6.022e23 });
    expect(tree("1E-7")).toEqual({ number: 1e-7 });
  });

  it("refuses what it cannot read, in a sentence", () => {
    expect(refusal("")).toBe("The formula is empty.");
    expect(refusal("   ")).toBe("The formula is empty.");
    expect(refusal("mass ×")).toBe("Something is missing after “×”.");
    expect(refusal("× mass")).toBe("Something is missing before “×”.");
    expect(refusal("mass × × volume")).toBe("Something is missing before “×”.");
    expect(refusal("()")).toBe("Something is missing before “)”.");
    expect(refusal("(mass + volume")).toBe("A “(” is never closed.");
    expect(refusal("mass + volume)")).toBe("A “)” has no “(” to close.");
    expect(refusal("2 mass")).toBe("Something is missing between “2” and “mass”.");
    expect(refusal("2(mass)")).toBe("Something is missing between “2” and “(”.");
    expect(refusal("(mass volume)")).toBe("Something is missing between “mass” and “volume”.");
    expect(refusal("mass ^ 2")).toBe("“^” cannot be used in a formula. Use numbers, the names of its inputs and constants, + - × ÷ and brackets.");
    expect(refusal("-mass")).toBe("Something is missing before “-”.");
    expect(refusal("1e999")).toBe("“1e999” is too large to be a number.");
  });

  it("accepts only the formula's own names", () => {
    expect(refusal("masss ÷ volume")).toBe("“masss” is not one of this formula's inputs or constants (mass, volume, sulfatePerBariumSulfate).");
    expect(refusal("mass", [], [])).toBe("“mass” is not one of this formula's inputs or constants, and it has none yet.");
    expect(refusal("mass", ["mass"], ["mass"])).toBe("“mass” names both an input and a constant. Rename one of them.");
    expect(tree("Masse × 2", ["Masse"], [])).toEqual({ op: "mul", args: [{ input: "Masse" }, { number: 2 }] });
  });
});

describe("formulaToText", () => {
  it("writes a tree as a teacher would type it, with only the brackets it needs", () => {
    expect(formulaToText(tree("mass × sulfatePerBariumSulfate × 1000000 ÷ volume"))).toBe("mass × sulfatePerBariumSulfate × 1000000 ÷ volume");
    expect(formulaToText(tree("(mass + volume) × 2"))).toBe("(mass + volume) × 2");
    expect(formulaToText(tree("mass - (volume - 1)"))).toBe("mass - (volume - 1)");
    expect(formulaToText(tree("mass × (volume ÷ 2)"))).toBe("mass × (volume ÷ 2)");
    expect(formulaToText(tree("mass ÷ volume × 2"))).toBe("mass ÷ volume × 2");
    expect(formulaToText({ op: "add", args: [mass, { number: -3 }] })).toBe("mass + (0 - 3)");
    expect(formulaToText({ number: 1e21 })).toBe("1e+21");
  });

  it("reads back as a tree that works out to the same number by the same steps", () => {
    // A fixed pseudo-random sequence, so a failure always reproduces.
    let seed = 20261110;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const ops = ["add", "sub", "mul", "div"] as const;
    const leaf = (): FormulaNode => {
      const pick = random();
      if (pick < 0.35) return { input: random() < 0.5 ? "mass" : "volume" };
      if (pick < 0.5) return factor;
      return { number: Number(((random() - 0.3) * 1000).toFixed(Math.floor(random() * 4))) || 7 };
    };
    const node = (depth: number): FormulaNode => {
      if (depth === 0 || random() < 0.3) return leaf();
      const op = ops[Math.floor(random() * ops.length)];
      const count = op === "add" || op === "mul" ? 2 + Math.floor(random() * 2) : 2;
      return { op, args: Array.from({ length: count }, () => node(depth - 1)) };
    };
    const values = { mass: 0.0075, volume: 20 };
    const constants = { sulfatePerBariumSulfate: 0.4116 };
    for (let index = 0; index < 400; index += 1) {
      const original = node(4);
      const text = formulaToText(original);
      const readBack = tree(text);
      expect(evaluateFormula(readBack, values, constants), text).toEqual(evaluateFormula(original, values, constants));
      // A tree the parser made comes back exactly; a hand-made one may differ in shape only (`mul(mul(a, b), c)` reads
      // back as `mul(a, b, c)`, and a negative number as `0 - n`), never in its steps.
      expect(tree(formulaToText(readBack)), text).toEqual(readBack);
    }
  });
});
