import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";

/**
 * Measure Liquid Volume, a generic part (stage S05, 2026-11-10; `proposals/C3D_GENERIC_PARTS_DESIGN.md`). It has no
 * practice version: its default is the 3D twin itself, composable, and so it has no preset of its own (D8; you,
 * 2026-10-10: "Build 3D twin of measure liquid volume, ensure to have atomized steps."). Pack 1's original
 * (`public/techniques/measuring-volume.json`, which 2D keeps) pours to the volume in one step and records the
 * cylinder's volume for the student. Here the student:
 * 1. stands the 25 mL cylinder on the bench: the smallest that holds the sample, as in a lab, and one whose
 *    liquid the dropping pipette reaches (you, 2026-10-10; in the 100 mL cylinder a 20 mL level is 209 mm below
 *    the rim, deeper than the 155 mm pipette, and in the 25 mL one 84 mm; both cylinders are DURAN's tall form
 *    since 2026-11-18);
 * 2. pours the sample from its bottle to just below the line (`pourVolumeMl`, set 1 mL under the line by the lab);
 * 3. fills a dropping pipette from a small beaker of the sample, never from the bottle (the teacher's rule of
 *    2026-09-26: a pipette draws from an open vessel);
 * 4. adds drops until the bottom of the meniscus sits on the line, judged within `markToleranceMl`. A drop of
 *    0.05 mL lifts the meniscus about 0.2 mm, about a pixel at the drop view; 0.2 mL (0.75 mm) is under half the
 *    cylinder's 0.5 mL division and can be seen. Past the line, the excess is drawn back up into the pipette
 *    (`markDrawBack`; you, 2026-10-10), as in a lab, and the level brought back a drop at a time;
 * 5. reads the volume at eye level and records it, as typed: the entry is never checked against the level
 *    (teacher-prepared readings, 2026-09-25).
 *
 * The level step records the line's volume under `sample-volume` so it can be judged at acceptance; the
 * reading replaces it.
 *
 * Student text that names the sample or the small beaker is written with placeholders (`{{word.x}}`, `{{noun.x}}`,
 * `{{material.x}}`); with the sheet's defaults it is the text that shipped. The bottle is labelled with what it holds.
 */
const LINE_TOLERANCE_ML = 0.2;

const sampleLiquid = { label: "Hard water sample", kind: "liquid", visualState: "clear-liquid", solutes: [] };
const sample = (volumeMl) => ({
  ...emptyContents(), kind: sampleLiquid.kind, label: sampleLiquid.label, volumeMl, wetState: "wet", visualState: sampleLiquid.visualState,
});

const CYLINDER = "graduated-cylinder-1";
const BOTTLE = "sample-bottle-1";
const PORTION = "sample-portion-1";

const equipment = [
  item("graduated-cylinder-1", "graduated-cylinder-25ml", "25 mL graduated cylinder"),
  item(BOTTLE, "sample-bottle", "{{material.sampleLiquid}}", sample(120), "workbench"),
  item("sample-portion-1", "beaker-150ml", "Sample for the dropper", sample(10), "workbench"),
  item("beral-pipette-1", "beral-pipette", "Dropping pipette"),
];

const actions = [
  action("place-cylinder", "place", "Stand the cylinder on the bench", {
    equipmentDefinitionId: "graduated-cylinder-25ml",
    equipmentInstanceId: "graduated-cylinder-1",
    location: "workbench",
  }, { atomId: "atom.place.variable-volume-device", roles: { "variable-volume-measuring-device": "graduated-cylinder-25ml" },
    success: "The cylinder stands on the bench." }),
  action("pour-below-line", "transfer", "Pour the {{word.sample}} to just below the line", {
    sourceDefinitionId: "sample-bottle",
    sourceInstanceId: "sample-bottle-1",
    targetDefinitionId: "graduated-cylinder-25ml",
    targetInstanceId: "graduated-cylinder-1",
    volumeMl: "{{config.pourVolumeMl}}",
  }, {
    atomId: "atom.transfer.fill-below-graduation",
    // The callout reads "Release to pour the sample to just below the line", not the 1 mL-short volume the
    // runtime pours: the student pours by eye (fidelity review, 2026-10-10).
    interaction: { type: "pourInto", sourceDefinitionId: "sample-bottle", targetDefinitionId: "graduated-cylinder-25ml" },
    roles: { "liquid-source": "sample-bottle", "variable-volume-measuring-device": "graduated-cylinder-25ml" },
    success: "The {{word.sample}} is just below the line.",
  }),
  {
    ...action("fill-pipette", "transfer", "Fill the dropping pipette with {{word.sample}}", {
      sourceDefinitionId: "beaker-150ml",
      sourceInstanceId: "sample-portion-1",
      targetDefinitionId: "beral-pipette",
      targetInstanceId: "beral-pipette-1",
    }, {
      atomId: "atom.transfer.draw-into-transfer-pipette",
      interaction: { type: "pourInto", sourceDefinitionId: "beaker-150ml", targetDefinitionId: "beral-pipette" },
      roles: { "pipette-liquid-source": "beaker-150ml", "transfer-pipette": "beral-pipette" },
      success: "The dropping pipette holds {{word.sample}}.",
    }),
    volume: { source: "target-fill-fraction", fraction: 1 },
  },
  action("drops-to-line", "transfer", "Add {{word.sample}} drop by drop to the line", {
    sourceDefinitionId: "beral-pipette",
    sourceInstanceId: "beral-pipette-1",
    targetDefinitionId: "graduated-cylinder-25ml",
    targetInstanceId: "graduated-cylinder-1",
    markDispense: "target",
    markVolumeMl: "{{config.targetVolumeMl}}",
    dropVolumeMl: 0.05,
    markToleranceMl: LINE_TOLERANCE_ML,
    // Past the line the excess is drawn back up into the pipette, not remade (you, 2026-10-10).
    markDrawBack: true,
    outputMeasurementId: "sample-volume",
    outputLabel: "Sample volume",
  }, {
    atomId: "atom.transfer.dropwise-to-graduation",
    interaction: { type: "dispenseDrops", sourceDefinitionId: "beral-pipette", targetDefinitionId: "graduated-cylinder-25ml" },
    roles: { "transfer-pipette": "beral-pipette", "variable-volume-measuring-device": "graduated-cylinder-25ml" },
    success: "The bottom of the meniscus is on the line.",
  }),
  action("read-volume", "record", "Read and record the volume", {
    measurementId: "sample-volume",
    label: "Sample volume",
    unit: "mL",
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputLabel: "Volume at the bottom of the meniscus (mL)",
    inputMin: 0,
    inputMinExclusive: true,
    inputStep: 0.1,
    inputRequired: true,
    studentValueRequired: true,
  }, { evidence: ["record", "notebook"], success: "Volume recorded." }),
];

const nodes = [
  node("place-cylinder", "Stand the cylinder", "Stand the clean, dry 25 mL graduated cylinder upright on the bench."),
  node("pour-below-line", "Pour to below the line",
    "Pour the {{word.sampleName}} from its bottle into the cylinder until the level is just below the {{config.targetVolumeMl}} mL line."),
  node("fill-pipette", "Fill the dropping pipette", `Draw {{word.sample}} from the small {{noun.${PORTION}}} into the dropping pipette.`),
  node("drops-to-line", "Add drops to the line",
    "Hold the pipette over the cylinder and add {{word.sample}} a drop at a time until, at eye level, the bottom of the meniscus sits on the line. If it goes past, draw the excess back up with the pipette.",
    { measurementId: "sample-volume" }),
  node("read-volume", "Read the volume",
    "With your eye level with the meniscus, read the volume at the bottom of the curve to the nearest 0.1 mL and record it.",
    { notebookTag: "sample-volume" }, "observation"),
];

const template = asComposable(technique({
  id: "measuring-volume-3d",
  title: "Measure Liquid Volume",
  learningGoal: "Measure a liquid sample with a graduated cylinder: pour to just below the line, finish drop by drop, and read the bottom of the meniscus at eye level.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "targetVolumeMl", valueType: "number", required: true },
    { id: "pourVolumeMl", valueType: "number", required: true },
  ],
  evidenceOutputs: [{ id: "sample-volume", kind: "notebook", actionId: "read-volume", referenceId: "sample-volume" }],
  successActionId: "read-volume",
  tags: ["measurement", "volume"],
  legacyActionEffects: [evidenceEffect("read-volume")],
}));

const built = partFrom(template, {
  schemaVersion: 1,
  id: "measuring-volume",
  techniqueId: "measuring-volume-3d",
  description: "Pour a sample to just below a cylinder's line, bring it to the line drop by drop, and read the volume.",
  family: "measurement",
  jobs: [
    {
      itemId: CYLINDER,
      label: "the cylinder the sample is measured in",
      excludes: [{
        kind: "graduated-cylinder",
        reason: "in the 100 mL cylinder a 20 mL level is 209 mm below the rim, out of reach of the 155 mm dropping pipette (you, 2026-10-10)",
      }],
    },
    {
      itemId: BOTTLE,
      label: "the bottle the sample is poured from",
      // Their models have a contents name written on the bottle (tools/blender/equipment/), false for a sample.
      excludes: [
        printedLabel("distilled-water-bottle", "Distilled water"),
        printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
        // A liquid source since C19 (2026-11-22), for a solution made up in it.
        tooSmall("volumetric-flask", 100, "the sample bottle starts with 120 mL"),
        // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
        tooSmall("dropper-bottle", 30, "the sample bottle starts with 120 mL"),
      ],
    },
    { itemId: PORTION, label: "the small vessel of sample the pipette draws from" },
    { itemId: "beral-pipette-1", label: "the dropping pipette" },
  ],
  words: [
    { id: "sample", label: "what is measured, as the steps name it", defaultValue: "sample" },
    { id: "sampleName", label: "what is measured, named in full", defaultValue: "hard-water sample" },
  ],
  materials: [
    {
      id: "sampleLiquid", label: "what is measured", type: "contents", accepts: ["liquid", "solution"], defaultValue: sampleLiquid,
      items: [BOTTLE, PORTION],
    },
  ],
  capacity: [{ itemId: CYLINDER, slots: ["targetVolumeMl"] }],
  // The values the experiments' setup page offers first (experiments/intro-filtration-demo.json): a 20 mL line, poured to 1 mL
  // under it.
  values: { targetVolumeMl: 20, pourVolumeMl: 19 },
  // Labels and limits follow the experiments' setup field that fills the slots (experiments/intro-filtration-demo.json).
  settings: [
    { slot: "targetVolumeMl", label: "The line the sample is measured to", unit: "mL", min: 5, max: 25,
      help: "The line the student fills the cylinder to: poured to just below it, then drop by drop." },
    { slot: "pourVolumeMl", label: "Where the pour stops", unit: "mL", help: "Just below the line; the experiments set it 1 mL under it." },
  ],
  needs: [],
  // The level step records the line's volume under the same name for acceptance; the reading replaces it.
  results: [{ name: "sample-volume", kind: "measurement", unit: "mL", label: "the sample's volume, as the student reads it", actionId: "read-volume" }],
  handsOn: { passes: CYLINDER },
  presets: [],
});

/** The part with the sheet's defaults: the composable twin a 3D lab composes, `measuring-volume-3d`. */
export default built.part;
export const sheet = built.sheet;
export const twin = built.part;
