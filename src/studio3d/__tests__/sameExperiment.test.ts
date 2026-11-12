import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sameExperiment, type ComparedExperiment } from "../check/sameExperiment";
import { buildFromDocument } from "../experiment/build";
import { loadCatalogue, resolvePart } from "../experiment/catalogue";
import type { ExperimentDocument } from "../experiment/document";

/**
 * The comparison stage S11 uses to say whether a teacher's rebuild of an experiment is the shipped one (2026-11-11).
 * Every case starts from the shipped "Determine Water Hardness", built from its document, and changes one thing.
 */
const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

let shipped: ComparedExperiment;
const copy = (): ComparedExperiment => structuredClone(shipped);

beforeAll(async () => {
  const catalogue = await loadCatalogue(readPublic);
  const document = await readPublic("labs-3d/documents", "hard-water-demo.json") as ExperimentDocument;
  const result = await buildFromDocument({ document, resolvePart: (part, choices) => resolvePart(catalogue, part, choices), authority: "teacher" });
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  shipped = structuredClone({ lab: result.built.lab, summary: result.built.summary });
});

const partIds = (experiment: ComparedExperiment) => experiment.summary.parts.filter((part) => !part.nodeIds).map((part) => part.instanceId);
const itemIds = (experiment: ComparedExperiment) => (experiment.lab.initialState?.equipment ?? []).map((item) => item.id);
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every place a value is a whole string, with the key it sits under. */
const strings = (value: unknown, key = "", out: Array<[string, string]> = []): Array<[string, string]> => {
  if (typeof value === "string") out.push([key, value]);
  else if (Array.isArray(value)) value.forEach((entry) => strings(entry, key, out));
  else if (value && typeof value === "object") for (const [k, entry] of Object.entries(value)) strings(entry, k, out);
  return out;
};

/**
 * The shipped experiment with every part, bench item and setup field given another name, in another alphabetical
 * order. A field's id is renamed only in the setup list and the rules: it is often a slot's id as well
 * ("paperMassG"), and the slot keeps its name.
 */
const renamedEverywhere = (): ComparedExperiment => {
  let text = JSON.stringify(shipped);
  partIds(shipped).forEach((id, index) => {
    const name = `teachers-part-${String.fromCharCode(122 - index)}`;
    text = text
      .replace(new RegExp(`(?<![A-Za-z0-9_-])${escape(id)}--`, "g"), `${name}--`)
      .replaceAll(`"instanceId":"${id}"`, `"instanceId":"${name}"`);
  });
  const items = itemIds(shipped);
  items.forEach((id, index) => { text = text.replaceAll(`"${id}"`, `"bench-thing-${items.length - index}"`); });
  const renamed = JSON.parse(text) as ComparedExperiment;
  const fields = new Map(renamed.summary.setup.map((field, index) => [field.id, `teachers-field-${renamed.summary.setup.length - index}`]));
  renamed.summary.setup = renamed.summary.setup.map((field) => ({ ...field, id: fields.get(field.id)! }));
  renamed.summary.rules = renamed.summary.rules.map((rule) => ({
    ...rule,
    fields: rule.fields.map((id) => fields.get(id)!),
    atMost: typeof rule.atMost === "string" ? fields.get(rule.atMost)! : rule.atMost,
  }));
  return renamed;
};

describe("sameExperiment", () => {
  it("names a part only where the compiler does: at the front of its names, and in fields called instanceId", () => {
    // A part's id is often an ordinary word: the part "transfer" shares its id with the verb and the evidence of
    // every pouring action. Those are the action's kind of work, not the part, so the renaming leaves them alone.
    const parts = new Set(partIds(shipped));
    const keys = new Set(strings(shipped).filter(([, value]) => parts.has(value)).map(([key]) => key));
    expect([...keys].sort()).toEqual(["evidence", "instanceId", "verb"]);
    const words = new Set(strings(shipped).filter(([key, value]) => parts.has(value) && key !== "instanceId").map(([, value]) => value));
    expect([...words]).toEqual(["transfer"]);
  });

  it("names a bench item only as a whole value", () => {
    const items = itemIds(shipped);
    const inside = strings(shipped).filter(([, value]) => items.some((id) => value !== id && value.includes(id)));
    expect(inside).toEqual([]);
  });

  it("finds an experiment the same as itself, with nothing to report", () => {
    expect(sameExperiment(shipped, copy())).toEqual({ same: true, differences: [], wording: [], benchOrder: [], fieldIds: [] });
  });

  it("finds it the same when every part, bench item and setup field has another name, and names each field apart", () => {
    // A setup field's id shows on the "Before you start" page as a grey tag, so a renamed field is reported, apart.
    const renamed = renamedEverywhere();
    expect(JSON.stringify(renamed)).not.toContain("graduated-cylinder-1\"");
    const fields = shipped.summary.setup;
    expect(sameExperiment(shipped, renamed)).toEqual({
      same: true, differences: [], wording: [], benchOrder: [],
      fieldIds: fields.map((field, index) =>
        `Setup field ${index + 1} (“${field.label}”) is called “${field.id}” in the first experiment and “teachers-field-${fields.length - index}” in the second.`),
    });
  });

  it("finds it the same when the bench holds its items in another order, and says so apart", () => {
    const reordered = copy();
    reordered.lab.initialState!.equipment.reverse();
    const result = sameExperiment(shipped, reordered);
    expect(result.same).toBe(true);
    expect(result.differences).toEqual([]);
    expect(result.benchOrder).toHaveLength(1);
    expect(result.benchOrder[0]).toMatch(/^The starting bench holds the same items in another order, from the 1st place on: /);
  });

  it("names one changed value: the step, the parameter and both values", () => {
    const changed = copy();
    const action = changed.lab.actions.find((entry) => entry.id === "hard-water-precipitation--add-reagent-portion-2")!;
    const [key, value] = Object.entries(action.parameters).find(([, entry]) => typeof entry === "number" && entry !== 0) as [string, number];
    action.parameters[key] = value + 1;
    const result = sameExperiment(shipped, changed);
    expect(result.same).toBe(false);
    expect(result.differences).toEqual([
      `Step 13, “${changed.lab.process.nodes[12].title}” (the 3rd part): the action's parameter “${key}” is ${value} in the first experiment and ${value + 1} in the second.`,
    ]);
    expect(result.wording).toEqual([]);
  });

  it("names one removed step", () => {
    const removed = copy();
    const nodeId = "hard-water-precipitation--add-reagent-portion-2-node";
    const node = removed.lab.process.nodes.find((entry) => entry.id === nodeId)!;
    const after = removed.lab.process.edges.find((edge) => edge.from === nodeId)!.to;
    removed.lab.process.nodes = removed.lab.process.nodes.filter((entry) => entry !== node);
    removed.lab.actions = removed.lab.actions.filter((action) => action.id !== node.actionId);
    removed.lab.process.edges = removed.lab.process.edges
      .filter((edge) => edge.from !== nodeId)
      .map((edge) => edge.to === nodeId ? { ...edge, to: after } : edge);
    const result = sameExperiment(shipped, removed);
    expect(result.same).toBe(false);
    expect(result.differences).toEqual([`Step 13, “${node.title}” (the 3rd part) is in the first experiment only.`]);
    expect(result.wording).toEqual([]);
  });

  it("names one bench item of another size", () => {
    const resized = copy();
    resized.lab.initialState!.equipment.find((item) => item.id === "graduated-cylinder-1")!.definitionId = "graduated-cylinder-100ml";
    const result = sameExperiment(shipped, resized);
    expect(result.same).toBe(false);
    expect(result.differences).toHaveLength(1);
    expect(result.differences[0]).toMatch(/^The starting bench, the \d+(st|nd|rd|th) item the run uses \(graduated-cylinder-25ml\): “definitionId” is “graduated-cylinder-25ml” in the first experiment and “graduated-cylinder-100ml” in the second\.$/);
  });

  it("reports reworded text apart from what the experiment does", () => {
    const reworded = copy();
    reworded.lab.process.nodes[0].title = "Put the cylinder down";
    const result = sameExperiment(shipped, reworded);
    expect(result.same).toBe(true);
    expect(result.differences).toEqual([]);
    expect(result.wording).toEqual([
      `Step 1, “${shipped.lab.process.nodes[0].title}” (the 1st part): the step's “title” is “${shipped.lab.process.nodes[0].title}” in the first experiment and “Put the cylinder down” in the second.`,
    ]);
  });
});
