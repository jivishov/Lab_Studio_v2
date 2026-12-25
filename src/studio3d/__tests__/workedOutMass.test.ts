import { beforeAll, describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { buildFromDocument, type BuiltExperiment, type BuildResult } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { declaredIn } from "../experiment/connections";
import { documentShapeProblems, type ExperimentDocument } from "../experiment/document";
import { lab3DDefaults } from "../labs3dSetup";
import { exposeValue, removePart, setAmount, startWorkingOut, stopWorkingOut, unexposeValue, workOutFrom } from "../studio/experiment/experimentEdits";
import { changeValue, workedOutView } from "../studio/experiment/partValues";
import { readPublic } from "./support/publicFiles";

/**
 * A precipitate's mass worked out from amounts (composable 3D plan, stage S17, step 6, 2026-11-20; Emil's yes to all
 * four parts of `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`). The shipped hard-water experiment types its mass (fixed in
 * the part, off the "Before you start" page, since 2026-12-15) and is not changed; these tests turn the working out on in copies of it, through the Studio's own edits, and build them
 * the way the Studio does (with the parts library's declarations). Since Emil's answers of 2026-12-24 (item 1) its
 * sample volume is fixed and off the page too, so the copies first put it back on the page, as it was, with the
 * Studio's own edits. The shipped sulfate experiment works its mass out
 * since the fidelity review of S00-S20 sourced the barium chloride's strength (M12, 2026-11-27).
 *
 * - The Studio offers the switch on the precipitation part, with the reaction's sourced defaults and the sample
 *   volume the measuring part follows.
 * - Turned on at the defaults, the experiment the student plays is the shipped one, step for step.
 * - The mass follows the "Before you start" page at class time, and the page refuses amounts the drop test would
 *   contradict (the reagent running out).
 * - A typed mass wins; the amounts are kept, unused, and a field that only feeds them gets a warning.
 */
const PART = "hard-water-precipitation";
const MASS = "precipitateMassG";
/** The calculating part's result, as the build names it. */
const RESULT = "hard-water-calculation--hardness-mg-l";
/** The measuring part's line, as the "Before you start" page holds it in the copies: the Studio names it after the slot. */
const SAMPLE = "targetVolumeMl";

let catalogue: Catalogue;
/** The shipped hard-water experiment, with its sample volume fixed. */
let shippedHardWater: ExperimentDocument;
/** A copy with the sample volume on the "Before you start" page, as the shipped one had it until 2026-12-24. */
let hardWater: ExperimentDocument;
let sulfate: ExperimentDocument;
let shipped: BuiltExperiment;

const build = (document: ExperimentDocument, values?: Record<string, string>): Promise<BuildResult> => buildFromDocument({
  document, resolvePart: (part, choices) => resolvePart(catalogue, part, choices), declared: declaredIn(catalogue), authority: "teacher",
  ...(values ? { values } : {}),
});

const built = async (document: ExperimentDocument, values?: Record<string, string>): Promise<BuiltExperiment> => {
  const result = await build(document, values);
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built;
};

const errors = (result: BuildResult) => result.diagnostics.filter((entry) => entry.severity === "error").map((entry) => entry.message);
const warnings = (result: BuildResult) => result.diagnostics.filter((entry) => entry.severity === "warning").map((entry) => entry.message);

/** The mass the precipitation part plays with, as compiled. */
const massIn = (experiment: BuiltExperiment) =>
  experiment.configured.techniqueInstances.find((instance) => instance.instanceId === PART)!.bindings.configuration[MASS];

const viewOf = (document: ExperimentDocument) => {
  const part = document.parts.find((entry) => entry.instanceId === PART)!;
  return workedOutView(document, PART, catalogueTechnique(catalogue, part.part)!)!;
};

/** The experiment with the switch turned on, as the Studio's "Work the mass out from amounts" does it. */
const turnedOn = (document: ExperimentDocument) => startWorkingOut(document, PART, MASS, viewOf(document).starting);

/**
 * The sample volume put on the "Before you start" page with the Studio's own edits: the measuring part's line ticked
 * "The teacher can change this before class", with the words and limits the shipped field had, and the pour worked
 * out from it, 1 mL under the line.
 */
const withSampleOnPage = (document: ExperimentDocument): ExperimentDocument => {
  const shown = exposeValue(document, "measuring-volume", SAMPLE, { label: "Sample volume", unit: "mL", min: 5, max: 25,
    help: "The line the student fills the 25 mL cylinder to: poured to 1 mL below it, then drop by drop." });
  return workOutFrom(shown, "measuring-volume", "pourVolumeMl", SAMPLE, -1);
};

beforeAll(async () => {
  catalogue = await loadCatalogue(readPublic);
  shippedHardWater = await readPublic("labs-3d/documents", "hard-water-demo.json") as ExperimentDocument;
  hardWater = withSampleOnPage(shippedHardWater);
  sulfate = await readPublic("labs-3d/documents", "determine-sulfate-in-water.json") as ExperimentDocument;
  shipped = await built(shippedHardWater);
});

describe("the Studio's switch", () => {
  it("is offered on the precipitation part, off, with the typed mass and the reaction's sourced defaults", () => {
    const view = viewOf(hardWater);
    expect(view).toMatchObject({ slot: MASS, words: "worked out from the amounts above", on: false, held: false, typed: 0.0075 });
    expect(view.reaction.id).toBe("calcium-carbonate-precipitation");
    // The sample volume is the field the measuring part fills the cylinder to.
    expect(view.starting).toEqual({ sampleMgL: 375, reagentMolL: 0.5, sampleVolumeMl: { setup: SAMPLE } });
    expect(view.result).toEqual({ ok: true, massG: 0.0075 });
    // In the shipped experiment the line is a fixed value, not a field, so none is suggested and the teacher types it.
    expect(viewOf(shippedHardWater).starting).toEqual({ sampleMgL: 375, reagentMolL: 0.5 });
    // No other part of the shipped experiment has a mass to work out.
    for (const part of hardWater.parts.filter((entry) => entry.instanceId !== PART)) {
      expect(workedOutView(hardWater, part.instanceId, catalogueTechnique(catalogue, part.part)!), part.instanceId).toBeUndefined();
    }
  });

  it("turns on by taking the typed mass and its field away, and keeps amounts already held", () => {
    const on = turnedOn(hardWater);
    const part = on.parts.find((entry) => entry.instanceId === PART)!;
    expect(MASS in part.values).toBe(false);
    expect(part.amounts).toEqual({ sampleMgL: 375, reagentMolL: 0.5, sampleVolumeMl: { setup: SAMPLE } });
    expect(on.setup.map((field) => field.id)).not.toContain(MASS);
    expect(documentShapeProblems(on)).toEqual([]);
    expect(viewOf(on)).toMatchObject({ on: true, held: true, result: { ok: true, massG: 0.0075 } });
    expect(viewOf(on).typed).toBeUndefined();
    // Off types the last worked-out mass, so nothing jumps; on again keeps the teacher's amounts.
    const off = stopWorkingOut(setAmount(on, PART, "sampleMgL", 400), PART, MASS, 0.0075);
    expect(off.parts.find((entry) => entry.instanceId === PART)!.values[MASS]).toBe(0.0075);
    expect(viewOf(turnedOn(off)).amounts.map((row) => row.value)).toEqual([400, 0.5, 20]);
  });

  it("shows each amount as a value row the 'Before you start' page can take, set or follow", () => {
    const on = turnedOn(hardWater);
    const [hardness, , volume] = viewOf(on).amounts;
    expect(hardness).toMatchObject({ slot: "sampleMgL", place: "amounts", value: 375, text: { label: "Hardness of the sample, as calcium carbonate", unit: "mg/L" } });
    expect(volume).toMatchObject({ slot: "sampleVolumeMl", value: 20, field: { id: SAMPLE }, sharedUses: 2 });
    // On the page, changed there, and off it again with the value it had.
    const shown = exposeValue(on, PART, "sampleMgL", hardness.text, "amounts");
    const field = viewOf(shown).amounts[0].field!;
    expect(field).toMatchObject({ id: "sampleMgL", label: "Hardness of the sample, as calcium carbonate", defaultValue: 375 });
    const changed = changeValue(shown, PART, viewOf(shown).amounts[0], 500);
    expect(changed.setup.find((entry) => entry.id === "sampleMgL")!.defaultValue).toBe(500);
    const kept = unexposeValue(changed, PART, "sampleMgL", "amounts");
    expect(kept.parts.find((entry) => entry.instanceId === PART)!.amounts!.sampleMgL).toBe(500);
    expect(kept.setup.map((entry) => entry.id)).not.toContain("sampleMgL");
    // Following another field, and the field going with the part.
    const followed = workOutFrom(on, PART, "sampleMgL", SAMPLE, 0, "amounts");
    expect(followed.parts.find((entry) => entry.instanceId === PART)!.amounts!.sampleMgL).toEqual({ setup: SAMPLE });
    expect(removePart(shown, PART).setup.map((entry) => entry.id)).not.toContain("sampleMgL");
  });
});

describe("building an experiment that works the mass out", () => {
  it("plays exactly the shipped experiment at the defaults, with the answer 375 mg/L", async () => {
    const worked = await built(turnedOn(hardWater));
    expect(massIn(worked)).toBe(0.0075);
    expect(worked.summary.workedOut).toEqual([{
      instanceId: PART, slotId: MASS, reaction: "calcium-carbonate-precipitation", reagentVolumeSlot: "reagentVolumeMl",
      amounts: { sampleMgL: 375, reagentMolL: 0.5, sampleVolumeMl: 20 }, min: 0.0001, max: 5,
    }]);
    expect(shipped.summary.workedOut).toBeUndefined();
    expect(worked.lab).toEqual(shipped.lab);
    const played = autoPlay(worked.lab);
    expect(played.completes).toBe(true);
    expect(played.state.calculations.find((entry) => entry.id === RESULT)).toMatchObject({ value: 375, passed: true });
  });

  it("follows the sample volume the teacher sets on the 'Before you start' page", async () => {
    const on = turnedOn(hardWater);
    expect(massIn(await built(on, { [SAMPLE]: "10" }))).toBe(0.0038);
    expect(massIn(await built(on, { [SAMPLE]: "25" }))).toBe(0.0094);
    // The typed mass does not: the problem the stage is for, and why the shipped experiment fixes the volume.
    expect(massIn(await built(hardWater, { [SAMPLE]: "10" }))).toBe(0.0075);
  });

  it("refuses when the reagent runs out first, in the Studio and on the 'Before you start' page", async () => {
    const strong = setAmount(turnedOn(hardWater), PART, "sampleMgL", 10000);
    expect(massIn(await built(strong))).toBe(0.2);
    const runsOut = /^With these amounts the sodium carbonate runs out before all the calcium has formed a solid/;
    // At class time: 3 mL of reagent is within its field's limits.
    const page = await build(strong, { reagentVolumeMl: "3" });
    expect(page.ok).toBe(false);
    expect(errors(page)).toEqual([expect.stringMatching(runsOut)]);
    // In the Studio, on the part's mass.
    const studio = await build({ ...strong, setup: strong.setup.map((field) => (field.id === "reagentVolumeMl" ? { ...field, defaultValue: 3 } : field)) });
    expect(studio.ok).toBe(false);
    expect(studio.diagnostics.find((entry) => runsOut.test(entry.message))).toMatchObject({ instanceId: PART, slotId: MASS });
  });

  it("works the shipped sulfate experiment's mass out with the sourced 0.10 mol/L barium chloride: milestone B's 0.0121 g", async () => {
    // The barium chloride's strength had no source until the fidelity review of S00-S20 (M12, 2026-11-27), and the
    // Studio asked for it; the chemistry table now gives 0.10 mol/L from general-chemistry gravimetric sulfate
    // procedures, and the shipped experiment works its mass out at the defaults.
    const view = workedOutView(sulfate, PART, catalogueTechnique(catalogue, sulfate.parts.find((entry) => entry.instanceId === PART)!.part)!)!;
    expect(view.reaction.id).toBe("barium-sulfate-precipitation");
    expect(view.starting).toEqual({ sampleMgL: 250, reagentMolL: 0.1, sampleVolumeMl: { setup: "targetVolumeMl" } });
    expect(view).toMatchObject({ on: true, held: true, result: { ok: true, massG: 0.0121 } });
    const result = await built(sulfate);
    expect(massIn(result)).toBe(0.0121);
    expect(result.summary.workedOut).toEqual([expect.objectContaining({
      instanceId: PART, slotId: MASS, reaction: "barium-sulfate-precipitation", amounts: { sampleMgL: 250, reagentMolL: 0.1, sampleVolumeMl: 20 },
    })]);
    // At class time the mass follows the sample volume (rounded to the balance's 0.0001 g).
    expect(massIn(await built(sulfate, { targetVolumeMl: "25" }))).toBe(0.0152);
    expect(massIn(await built(sulfate, { targetVolumeMl: "10" }))).toBe(0.0061);
  });
});

describe("a typed mass with amounts kept", () => {
  it("uses the typed mass everywhere, and says a field that only feeds the amounts sets nothing", async () => {
    const on = turnedOn(hardWater);
    const shown = exposeValue(on, PART, "sampleMgL", viewOf(on).amounts[0].text, "amounts");
    const typed = stopWorkingOut(shown, PART, MASS, 0.0081);
    expect(viewOf(typed)).toMatchObject({ on: false, held: true, typed: 0.0081, result: { ok: true, massG: 0.0075 } });
    const result = await build(typed, { [SAMPLE]: "10" });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(massIn(result.built)).toBe(0.0081);
    expect(result.built.summary.workedOut).toBeUndefined();
    expect(warnings(result)).toEqual(["The setup field \"Hardness of the sample, as calcium carbonate\" is on the \"Before you start\" page but sets nothing: the precipitate mass is typed."]);
  });

  it("leaves the shipped experiment's list entry without a worked-out mass, and its mass and sample volume fixed off the page", () => {
    // Since Emil's answers of 2026-12-15 (item 4) the precipitate's mass is a fixed value in the part, not a field
    // on the "Before you start" page, which students see; since those of 2026-12-24 (item 1) the sample volume is
    // too, so the fixed mass always gives the same hardness.
    expect("workedOut" in shipped.summary).toBe(false);
    expect(lab3DDefaults(shipped.summary)).not.toHaveProperty(MASS);
    expect(massIn(shipped)).toBe(0.0075);
    expect(shippedHardWater.setup.some((field) => field.unit === "mL" && /sample/i.test(field.label))).toBe(false);
    expect(shippedHardWater.parts.find((entry) => entry.instanceId === "measuring-volume")!.values).toEqual({ targetVolumeMl: 20, pourVolumeMl: 19 });
  });
});
