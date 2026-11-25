import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { evidenceEffect, technique } from "../common.mjs";
import { dryingBench, dryingSteps, sheet as drying, wasteContainer } from "./drying.mjs";

/**
 * Dry to Constant Mass, a generic part (S19 pack 5, 2026-11-24): the shipped Two-Stage Precipitate Drying, from a
 * Buchner funnel over its filter flask (Filter by Suction), with the manual's constant-mass check.
 *
 * Dry and Weigh's steps (`drying.mjs`): note the paper's mass, weigh the labelled watch glass, lift the paper onto it,
 * pour the filtrate away, set the oven, dry in two timed stages with the solid broken up between them, cool on the pad
 * and weigh. Then once more: back in the oven for 5 minutes, out with tongs, cooled and weighed again; when the two
 * weighings agree the mass is constant, and the precipitate's mass is worked out from it.
 *
 * The 2D technique's teacher-entered tolerance and its loop of up to eight further cycles are not steps here: the
 * simulated solid is dry after the second stage, so one check stage shows the method, as Heat and Reweigh does.
 */
const SUCTION = {
  funnel: { id: "buchner-funnel-1", kind: "buchner-funnel", label: "Buchner funnel", paperSeat: "buchner-funnel-paper-seat" },
  flask: { id: "side-arm-filter-flask-1", kind: "side-arm-filter-flask", label: "Side-arm filter flask", zone: "buchner-funnel-receiver-neck" },
};

const { actions, nodes } = dryingSteps(SUCTION, true);

const template = technique({
  id: "constant-mass-drying-practice",
  title: "Dry to Constant Mass",
  learningGoal: "Dry a collected precipitate in two timed oven stages, then dry, cool and weigh it again until its mass is constant, and find its mass by difference.",
  equipment: dryingBench(SUCTION),
  actions,
  nodes,
  slots: [
    { id: "precipitateMassG", valueType: "number", required: true },
    { id: "paperMassG", valueType: "number", required: true },
    { id: "watchGlassMassG", valueType: "number", required: true, defaultValue: 30 },
    { id: "firstDryingMinutes", valueType: "number", required: true, defaultValue: 12 },
    { id: "filterPaperMassMeasurementId", valueType: "string", required: true, defaultValue: "filter-paper-mass" },
  ],
  evidenceOutputs: [
    { id: "watch-glass-mass", kind: "measurement", actionId: "weigh-glass", referenceId: "watch-glass-mass" },
    { id: "combined-mass", kind: "measurement", actionId: "weigh-combined", referenceId: "combined-mass" },
    { id: "final-combined-mass", kind: "measurement", actionId: "weigh-final", referenceId: "final-combined-mass" },
    { id: "precipitate-mass", kind: "calculation", actionId: "precipitate-by-difference", referenceId: "precipitate-mass" },
  ],
  successActionId: "weigh-final",
  tags: ["drying", "constant-mass", "gravimetry", "hard-water"],
  legacyActionEffects: [evidenceEffect("record-glass"), evidenceEffect("record-combined"), evidenceEffect("record-final"),
    { actionId: "precipitate-by-difference", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } }],
});

const relabel = (itemId, label) => ({ ...drying.jobs.find((job) => job.itemId === itemId), itemId, label });
// Dry and Weigh's sheet as written: `templates` is what `partFrom` worked out from its steps' text.
const { templates: _worked, ...dryingSheet } = drying;

const built = partFrom(template, {
  ...dryingSheet,
  id: "constant-mass-drying",
  techniqueId: "constant-mass-drying-practice",
  description: "Dry the precipitate in two oven stages, check its mass is constant with a third, and weigh it by difference.",
  jobs: drying.jobs.map((job) => {
    if (job.itemId === "funnel-stand-1") return relabel(SUCTION.funnel.id, "the Buchner funnel, holding the paper");
    if (job.itemId === "erlenmeyer-flask-250ml-1") return relabel(SUCTION.flask.id, "the filter flask holding the filtrate");
    if (job.itemId === "lab-sink-1") return { ...job, alternatives: [wasteContainer(SUCTION.flask.id)] };
    return job;
  }),
  values: { precipitateMassG: 1.71, paperMassG: 0.553 },
  results: [
    ...drying.results.filter((result) => result.name !== "precipitate-mass"),
    { name: "final-combined-mass", kind: "measurement", unit: "g", label: "the watch glass, paper and dry solid's mass at constant mass", actionId: "weigh-final" },
    { name: "precipitate-mass", kind: "calculation", unit: "g", label: "the dry solid's mass, by difference from the constant mass", actionId: "precipitate-by-difference" },
  ],
  presets: [{
    // As Dry and Weigh's: the stand-in for Filter by Suction's weighing and the practice bench's precipitate go.
    id: "constant-mass-drying-3d",
    composable: true,
    choices: { dropSteps: ["note-paper-mass"], dropSlots: ["precipitateMassG"] },
  }],
});

/** The practice version: the part with the sheet's defaults. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "constant-mass-drying-3d")];
