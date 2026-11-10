import { formulaTakesArgumentCount, isFormulaOperation, type FormulaNode } from "../domain/types";

/**
 * Works out a calculation's arithmetic declared as data (stage S06 of the composable 3D plan; B3 item 2, approved by
 * Emil on 2026-11-09; the declaration is `ActionFormulaContract` in `src/domain/types.ts`). It walks a tree of the four
 * operations whose leaves are numbers, named inputs and named constants. It never evaluates text.
 *
 * `add` and `mul` take two or more arguments and work left to right; `sub` and `div` take exactly two. Dividing by
 * zero, a missing input or constant, a result too large to be a number and a malformed tree each give a plain
 * sentence instead of a number. The validator refuses a malformed tree before it reaches a student; the sentence is
 * the runtime's own guard.
 */
export type FormulaOutcome = { ok: true; value: number } | { ok: false; message: string };

const MALFORMED: FormulaOutcome = { ok: false, message: "This step's formula is not well formed." };
const TOO_LARGE: FormulaOutcome = { ok: false, message: "The formula's result is too large to be a number." };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const named = (table: Readonly<Record<string, number>>, name: unknown): number | undefined => {
  if (typeof name !== "string" || !Object.hasOwn(table, name)) return undefined;
  const value = table[name];
  return Number.isFinite(value) ? value : undefined;
};

const evaluate = (
  node: unknown,
  values: Readonly<Record<string, number>>,
  constants: Readonly<Record<string, number>>,
): FormulaOutcome => {
  if (!isRecord(node)) return MALFORMED;
  if ("number" in node) {
    return typeof node.number === "number" && Number.isFinite(node.number) ? { ok: true, value: node.number } : MALFORMED;
  }
  if ("input" in node) {
    const value = named(values, node.input);
    return value === undefined
      ? { ok: false, message: `The formula needs "${String(node.input)}", which has no value yet.` }
      : { ok: true, value };
  }
  if ("constant" in node) {
    const value = named(constants, node.constant);
    return value === undefined
      ? { ok: false, message: `The formula uses "${String(node.constant)}", which is not one of its constants.` }
      : { ok: true, value };
  }
  const { op, args } = node;
  if (!isFormulaOperation(op) || !Array.isArray(args) || !formulaTakesArgumentCount(op, args.length)) return MALFORMED;
  const operands: number[] = [];
  for (const arg of args) {
    const outcome = evaluate(arg, values, constants);
    if (!outcome.ok) return outcome;
    operands.push(outcome.value);
  }
  let result = operands[0];
  for (const operand of operands.slice(1)) {
    if (op === "div" && operand === 0) return { ok: false, message: "The formula divides by zero." };
    result = op === "add" ? result + operand : op === "sub" ? result - operand : op === "mul" ? result * operand : result / operand;
  }
  return Number.isFinite(result) ? { ok: true, value: result } : TOO_LARGE;
};

export const evaluateFormula = (
  tree: FormulaNode,
  values: Readonly<Record<string, number>>,
  constants: Readonly<Record<string, number>>,
): FormulaOutcome => evaluate(tree, values, constants);
