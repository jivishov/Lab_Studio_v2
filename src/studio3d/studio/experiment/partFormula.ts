import type { FormulaNode } from "../../../domain/types";
import type { CatalogueFile, CatalogueTechnique } from "../../experiment/catalogue";
import type { DocumentPart, ExperimentDocument } from "../../experiment/document";
import { formulaToText, parseFormula } from "../../experiment/formulaText";
import type { FormulaChoice } from "../../experiment/partChoices";
import { needPoints, type NeedPoint } from "./partConnections";

/**
 * The teacher's formula for a part's calculate step, as the inspector edits it (stage S06 step 6, 2026-11-11). The
 * formula's inputs are the values the part reads from earlier parts: each has a short name to type in the formula,
 * and it is connected as the need is (the Connections section and the canvas), so nobody types an internal name. The
 * section edits a draft; `readFormula` turns the draft into a `FormulaChoice` or one sentence that says what is wrong,
 * and the document changes only by a whole formula.
 */

/** One value the formula can read: the name typed in the formula, and the need it reads. */
export interface FormulaInputRow {
  name: string;
  point: NeedPoint;
}

/** A constant as typed: its fields stay text until the formula is applied. */
export interface ConstantDraft {
  name: string;
  value: string;
  label: string;
  source: string;
}

export interface FormulaDraft {
  text: string;
  unit: string;
  /** The places the expected answer is rounded to, as typed; empty, it is not rounded. */
  places: string;
  constants: ConstantDraft[];
}

export type FormulaField = "formula" | "constants" | "unit" | "places";

export type ReadFormula = { formula: FormulaChoice } | { field: FormulaField; message: string };

const NAME = /^[\p{L}_][\p{L}\p{N}_]*$/u;

/** A short name from a need's label: "the sample's volume, as measured" gives "volume". */
const nameFromLabel = (label: string): string => {
  const noun = /'s\s+([^,(]+)/.exec(label)?.[1] ?? label.replace(/^the\s+/i, "").split(/[,(]/)[0];
  const name = noun.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
  return NAME.test(name) ? name : "value";
};

/**
 * The part's needs as the formula's inputs, each with its name: the one the saved formula gives it, or one made from
 * its label, numbered when two labels give the same word.
 */
export const formulaInputs = (document: ExperimentDocument, instanceId: string, catalogue: Pick<CatalogueFile, "parts">): FormulaInputRow[] => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) return [];
  const saved = Object.entries(part.formula?.inputs ?? {});
  const taken = new Set(saved.map(([name]) => name));
  return needPoints(document, instanceId, catalogue).map((point) => {
    const own = saved.find(([, input]) => input.need === point.need.slot)?.[0];
    if (own !== undefined) return { name: own, point };
    const base = nameFromLabel(point.need.label);
    let name = base;
    for (let count = 2; taken.has(name); count += 1) name = `${base}${count}`;
    taken.add(name);
    return { name, point };
  });
};

/** The draft for a part: its saved formula as text, or an empty one in the unit of the result the step records. */
export const formulaDraft = (part: DocumentPart, entry: CatalogueTechnique): FormulaDraft => {
  const saved = part.formula;
  if (!saved) {
    const actionId = entry.part.formula?.actionId;
    return { text: "", unit: entry.part.results.find((result) => result.actionId === actionId)?.unit ?? "", places: "", constants: [] };
  }
  return {
    text: formulaToText(saved.tree),
    unit: saved.unit,
    places: saved.decimalPlaces === undefined ? "" : String(saved.decimalPlaces),
    constants: Object.entries(saved.constants ?? {}).map(([name, constant]) => ({ name, value: String(constant.value), label: constant.label, source: constant.source })),
  };
};

const namesIn = (tree: FormulaNode, kind: "input" | "constant", names = new Set<string>()): Set<string> => {
  if ("op" in tree) for (const arg of tree.args) namesIn(arg, kind, names);
  else if (kind === "input" && "input" in tree) names.add(tree.input);
  else if (kind === "constant" && "constant" in tree) names.add(tree.constant);
  return names;
};

/**
 * The draft as a formula the part can take, or the first thing wrong with it in one sentence and the field it is
 * about. The rules are the runtime validator's (`validateFormulaContract`) and `specialise`'s, said before the
 * document changes: every input and constant is used, every constant has a value, a label and a source.
 */
export const readFormula = (draft: FormulaDraft, inputs: readonly FormulaInputRow[]): ReadFormula => {
  const inputNames = inputs.map((row) => row.name);
  const constants: NonNullable<FormulaChoice["constants"]> = {};
  for (const constant of draft.constants) {
    const name = constant.name.trim();
    const fail = (message: string): ReadFormula => ({ field: "constants", message });
    if (!NAME.test(name)) return fail(`A constant's name is one word of letters, digits and _, starting with a letter${name ? `: “${name}” is not` : ""}.`);
    if (Object.hasOwn(constants, name)) return fail(`Two constants are called “${name}”.`);
    if (inputNames.includes(name)) return fail(`“${name}” is already the name of an input. Give the constant another name.`);
    const value = Number(constant.value.trim());
    if (!constant.value.trim() || !Number.isFinite(value)) return fail(`The constant “${name}” needs a number as its value.`);
    if (!constant.label.trim() || !constant.source.trim()) return fail(`The constant “${name}” needs a label and a source: what the number is, and where it comes from.`);
    constants[name] = { value, label: constant.label.trim(), source: constant.source.trim() };
  }
  const parsed = parseFormula(draft.text, inputNames, Object.keys(constants));
  if (!parsed.ok) return { field: "formula", message: parsed.message };
  const usedInputs = namesIn(parsed.tree, "input");
  const unused = inputs.find((row) => !usedInputs.has(row.name));
  if (unused) {
    return { field: "formula", message: `The formula does not use “${unused.name}” (${unused.point.need.label}). The part's own calculation reads it, so a formula here reads it too.` };
  }
  const usedConstants = namesIn(parsed.tree, "constant");
  const idle = Object.keys(constants).find((name) => !usedConstants.has(name));
  if (idle) return { field: "constants", message: `The formula does not use the constant “${idle}”. Use it, or remove it.` };
  const unit = draft.unit.trim();
  if (!unit) return { field: "unit", message: "Give the answer's unit, as the student reads it." };
  const places = draft.places.trim();
  const decimalPlaces = places ? Number(places) : undefined;
  if (decimalPlaces !== undefined && !(Number.isInteger(decimalPlaces) && decimalPlaces >= 0 && decimalPlaces <= 12)) {
    return { field: "places", message: "Round to a whole number of decimal places from 0 to 12, or leave it empty." };
  }
  return {
    formula: {
      tree: parsed.tree,
      inputs: Object.fromEntries(inputs.map((row) => [row.name, { need: row.point.need.slot, label: row.point.need.label }])),
      ...(Object.keys(constants).length ? { constants } : {}),
      ...(decimalPlaces !== undefined ? { decimalPlaces } : {}),
      unit,
    },
  };
};
