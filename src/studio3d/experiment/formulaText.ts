import type { FormulaNode, FormulaOperation } from "../../domain/types";

/**
 * A formula as a teacher types it, and back (stage S06 of the composable 3D plan). This is editor code: the runtime
 * only ever sees the tree (`ActionFormulaContract` in `src/domain/types.ts`), and nothing here is evaluated.
 *
 * A formula is numbers (`1000000`, `0.4116`, `6.022e23`), the names of its inputs and constants, `+`, `-` (or `−`),
 * `×` (or `*`), `÷` (or `/`) and brackets. Nothing else: no functions, no powers, no minus sign in front of a value
 * (write `0 - x`). `×` and `÷` go before `+` and `-`, and each works left to right, so `a ÷ b × c` is `(a ÷ b) × c`.
 * A run of `+` or of `×` becomes one operation with every term (`a × b × c` is one `mul` of three), worked left to
 * right as written.
 */
export type ParsedFormula = { ok: true; tree: FormulaNode } | { ok: false; message: string };

type Token =
  | { kind: "number"; value: number; text: string }
  | { kind: "name"; text: string }
  | { kind: "operator"; op: FormulaOperation; text: string }
  | { kind: "open" | "close"; text: string };

const OPERATOR_SYMBOLS: Readonly<Record<string, FormulaOperation>> = {
  "+": "add", "-": "sub", "−": "sub", "×": "mul", "*": "mul", "÷": "div", "/": "div",
};
const NUMBER = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/;
const NAME = /^[\p{L}_][\p{L}\p{N}_]*/u;

class FormulaTextError extends Error {}

const tokenise = (text: string): Token[] => {
  const tokens: Token[] = [];
  let rest = text;
  while ((rest = rest.trimStart()).length > 0) {
    const number = NUMBER.exec(rest)?.[0];
    const name = number === undefined ? NAME.exec(rest)?.[0] : undefined;
    const symbol = [...rest][0];
    if (number !== undefined) {
      if (!Number.isFinite(Number(number))) throw new FormulaTextError(`“${number}” is too large to be a number.`);
      tokens.push({ kind: "number", value: Number(number), text: number });
    } else if (name !== undefined) tokens.push({ kind: "name", text: name });
    else if (Object.hasOwn(OPERATOR_SYMBOLS, symbol)) tokens.push({ kind: "operator", op: OPERATOR_SYMBOLS[symbol], text: symbol });
    else if (symbol === "(") tokens.push({ kind: "open", text: symbol });
    else if (symbol === ")") tokens.push({ kind: "close", text: symbol });
    else {
      throw new FormulaTextError(`“${symbol}” cannot be used in a formula. Use numbers, the names of its inputs and constants, + - × ÷ and brackets.`);
    }
    rest = rest.slice((number ?? name ?? symbol).length);
  }
  return tokens;
};

const PRECEDENCE: Readonly<Record<FormulaOperation, number>> = { add: 1, sub: 1, mul: 2, div: 2 };

/** A run of the same `add` or `mul` gains a term; anything else nests. Either way it is worked left to right. */
const combine = (op: FormulaOperation, left: FormulaNode, right: FormulaNode): FormulaNode =>
  (op === "add" || op === "mul") && "op" in left && left.op === op
    ? { op, args: [...left.args, right] }
    : { op, args: [left, right] };

export const parseFormula = (
  text: string,
  inputNames: readonly string[],
  constantNames: readonly string[],
): ParsedFormula => {
  try {
    const tokens = tokenise(text);
    if (tokens.length === 0) return { ok: false, message: "The formula is empty." };
    let position = 0;

    const leaf = (name: string): FormulaNode => {
      const isInput = inputNames.includes(name);
      const isConstant = constantNames.includes(name);
      if (isInput && isConstant) throw new FormulaTextError(`“${name}” names both an input and a constant. Rename one of them.`);
      if (isInput) return { input: name };
      if (isConstant) return { constant: name };
      const known = [...inputNames, ...constantNames];
      throw new FormulaTextError(known.length > 0
        ? `“${name}” is not one of this formula's inputs or constants (${known.join(", ")}).`
        : `“${name}” is not one of this formula's inputs or constants, and it has none yet.`);
    };

    const value = (): FormulaNode => {
      const token = tokens[position];
      const before = tokens[position - 1];
      if (token === undefined) {
        throw new FormulaTextError(before ? `Something is missing after “${before.text}”.` : "The formula is empty.");
      }
      position += 1;
      if (token.kind === "number") return { number: token.value };
      if (token.kind === "name") return leaf(token.text);
      if (token.kind === "open") {
        const inner = expression(1);
        if (tokens[position]?.kind !== "close") {
          throw new FormulaTextError(tokens[position] === undefined
            ? "A “(” is never closed."
            : `Something is missing between “${tokens[position - 1].text}” and “${tokens[position].text}”.`);
        }
        position += 1;
        return inner;
      }
      throw new FormulaTextError(`Something is missing before “${token.text}”.`);
    };

    /** Values joined by operators that bind at least as tightly as `level` (1: `+ -` and tighter; 2: `× ÷`). */
    const expression = (level: number): FormulaNode => {
      let left = level === 1 ? expression(2) : value();
      for (let token = tokens[position]; token?.kind === "operator" && PRECEDENCE[token.op] === level; token = tokens[position]) {
        position += 1;
        left = combine(token.op, left, level === 1 ? expression(2) : value());
      }
      return left;
    };

    const tree = expression(1);
    const next = tokens[position];
    if (next !== undefined) {
      throw new FormulaTextError(next.kind === "close"
        ? "A “)” has no “(” to close."
        : `Something is missing between “${tokens[position - 1].text}” and “${next.text}”.`);
    }
    return { ok: true, tree };
  } catch (error) {
    if (error instanceof FormulaTextError) return { ok: false, message: error.message };
    throw error;
  }
};

const SYMBOLS: Readonly<Record<FormulaOperation, string>> = { add: "+", sub: "-", mul: "×", div: "÷" };

/**
 * The tree as a teacher would type it, with only the brackets it needs. Reading the text back with `parseFormula`
 * gives a tree that works out to the same number by the same steps. A negative number, which cannot be typed, is
 * written `(0 - n)`.
 */
export const formulaToText = (tree: FormulaNode): string => {
  if ("number" in tree) return tree.number < 0 ? `(0 - ${String(-tree.number)})` : String(tree.number);
  if ("input" in tree) return tree.input;
  if ("constant" in tree) return tree.constant;
  const own = PRECEDENCE[tree.op];
  return tree.args.map((arg, index) => {
    const text = formulaToText(arg);
    if (!("op" in arg)) return text;
    // The first term keeps its brackets only when it binds more loosely; a later term also when it binds alike, so
    // `a - (b - c)` and `a × (b ÷ c)` keep theirs and the steps stay the same.
    const loose = index === 0 ? PRECEDENCE[arg.op] < own : PRECEDENCE[arg.op] <= own;
    return loose ? `(${text})` : text;
  }).join(` ${SYMBOLS[tree.op]} `);
};
