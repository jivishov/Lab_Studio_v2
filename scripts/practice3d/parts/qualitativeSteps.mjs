import { asComposable, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, node, printedLabel, printedLabels, technique } from "../common.mjs";

/**
 * The shared steps of the qualitative test parts (stage S19, the qualitative tests pack, 2026-11-25): a small portion
 * of a solid sample tipped from its vial into a test tube, a test liquid poured on, a look at the result, a reading
 * from an instrument, and the tube emptied into its waste. Test a Solid in a Liquid, Test a Solid with a Reagent,
 * Test a Solid in Water and Test a Dry Solid are each a few of these in a row, built by `qualitativePart`.
 *
 * The steps are the shipped bonding tests' (`public/techniques/bonding-solids-tests.json`, one test line each) and
 * the Quick Ache property tests' (`public/techniques/quick-ache-property-evidence.json`), with their atoms and roles.
 * Three things differ, all C38: the shipped steps leave the amounts, the thresholds and every reading to the teacher
 * as words, so the 3D parts take the amounts as teacher settings; an instrument shows the reading the teacher
 * prepared for the sample (the `teacher-prepared-reading` display), in words or as a pH; and the learner records what
 * the instrument showed as a choice, so no number is invented for a conductivity or a melting point.
 */
export const SAMPLE = "sample-vial-1";
export const TUBE = "test-tube-1";
export const SPATULA = "spatula-1";
export const WASTE = "waste-beaker-1";
export const LIQUID = "test-liquid-1";

/** The solid in the sample vial: the shipped bonding lab's vials hold 1 g each. */
export const SAMPLE_SOLID = {
  kind: "solid",
  label: "Known sample K1",
  massG: 1,
  solutes: [],
  contamination: [],
  wetState: "dry",
  visualState: "granular-solid",
};

const liquidContents = (label, volumeMl) => ({ ...emptyContents(), kind: "liquid", label, volumeMl, wetState: "wet", visualState: "clear-liquid" });

const VESSEL = { "bonding-test-vessel": "test-tube" };

/**
 * Tip a small portion of the sample into the test tube: a measured solid portion of the teacher's set mass, as the
 * thermal decomposition part tips its mixture into the crucible. The shipped step asks the teacher for the mass at run
 * time (`mass: configured-input`); in 3D it is a setting, shown in the step's words (C38).
 */
const portion = () => ({
  action: {
    ...action("take-portion", "transfer", "Take a small portion of the sample", {
      sourceDefinitionId: "small-vial",
      sourceInstanceId: SAMPLE,
      targetDefinitionId: "test-tube",
      targetInstanceId: TUBE,
      massG: "{{config.portionMassG}}",
      massIsPlanTargetNotMeasurement: true,
      targetLabel: "Test tube with the sample",
      visualState: "granular-solid",
    }, {
      atomId: "atom.transfer.microsample-portion",
      evidence: ["transfer"],
      interaction: { type: "pourInto", sourceDefinitionId: "small-vial", targetDefinitionId: "test-tube" },
      roles: { "sample-source": "small-vial", ...VESSEL, "solid-transfer-tool": "spatula" },
      success: "A small portion of the sample is in the test tube.",
    }),
    solidTransfer: { mode: "measured-portion", destinationRepresentation: "physical" },
  },
  node: node("take-portion", "Take a small portion of the sample",
    `With the {{item.${SPATULA}}}, tip about {{config.portionMassG}} g of the {{item.${SAMPLE}}} into a clean, dry {{item.${TUBE}}}. Each test gets its own fresh portion.`),
});

/** Pour the test liquid onto the portion; the tube then looks as the teacher set for this sample (`resultLook`). */
const addLiquid = (kind) => ({
  action: action("add-liquid", "transfer", "Add the test liquid", {
    sourceDefinitionId: kind,
    sourceInstanceId: LIQUID,
    targetDefinitionId: "test-tube",
    targetInstanceId: TUBE,
    volumeMl: "{{config.liquidVolumeMl}}",
    visualState: "{{config.resultLook}}",
  }, {
    atomId: "atom.transfer.apply-test-solvent",
    evidence: ["transfer"],
    interaction: { type: "pourInto", sourceDefinitionId: kind, targetDefinitionId: "test-tube", valueParameter: "volumeMl" },
    roles: { "bonding-test-solvent-source": kind, ...VESSEL },
    success: "The test liquid is on the sample.",
  }),
  node: node("add-liquid", "Add the test liquid",
    `Pour {{config.liquidVolumeMl}} mL of the {{item.${LIQUID}}} onto the portion in the {{item.${TUBE}}}, then flick the tube gently to mix.`),
});

/** Look at the tube and record what happened: a choice, or the learner's own words (`options` left out). */
const observe = (label, description, options) => ({
  action: action("observe-result", "observe", label, {
    sourceDefinitionId: "test-tube",
    sourceInstanceId: TUBE,
    tag: "property-test-result",
    inputMode: options ? "choice" : "text",
    ...(options ? { inputOptions: options } : {}),
    inputRole: "studentResponse",
    inputRequired: true,
    inputLabel: label,
  }, {
    atomId: "atom.observe.record-property-test-result",
    evidence: ["observation"],
    interaction: { type: "recordNotebook" },
    roles: VESSEL,
    success: "Your observation is recorded.",
  }),
  node: node("observe-result", label, description),
});

/**
 * Read an instrument with the tube: the instrument shows the reading the teacher prepared for this sample
 * (`teacherPreparedReading`), and the learner records it.
 */
const read = ({ id, label, description, atomId, instrument, kind, role, reading, unit, input }) => ({
  action: action(id, "observe", label, {
    sourceDefinitionId: "test-tube",
    sourceInstanceId: TUBE,
    targetDefinitionId: kind,
    targetInstanceId: instrument,
    instrumentInstanceId: instrument,
    teacherPreparedReading: reading,
    ...(unit ? { teacherPreparedUnit: unit } : {}),
    measurementId: `${id}-reading`,
    inputRole: "studentResponse",
    inputRequired: true,
    inputLabel: label,
    ...input,
  }, {
    atomId,
    evidence: ["observation"],
    interaction: { type: "readInstrument", sourceDefinitionId: "test-tube", targetDefinitionId: kind, stationId: kind },
    roles: { [role]: kind, ...VESSEL },
    success: "The reading is recorded.",
  }),
  node: node(id, label, description),
});

const CONDUCTIVITY = "conductivity-tester-1";
const PH_PAPER = "ph-paper-1";
const MAGNET = "magnet-1";
const MELTING = "melting-point-apparatus-1";

export const conductivity = () => read({
  id: "read-conductivity",
  label: "Test the solution's conductivity",
  description: `Dip the electrodes of the {{item.${CONDUCTIVITY}}} into the liquid in the {{item.${TUBE}}}. Record whether its lamp lights, then rinse the electrodes.`,
  atomId: "atom.observe.read-aqueous-conductivity",
  instrument: CONDUCTIVITY,
  kind: "conductivity-tester",
  role: "immersed-probe-instrument",
  reading: "{{config.conductivityReading}}",
  input: { inputMode: "choice", inputOptions: ["Lamp lights", "Lamp stays dark"] },
});

export const ph = () => read({
  id: "read-ph",
  label: "Test the solution with pH paper",
  description: `Touch a strip of the {{item.${PH_PAPER}}} to the liquid in the {{item.${TUBE}}}, match its colour on the chart, and record the pH.`,
  atomId: "atom.observe.read-ph-indicator",
  instrument: PH_PAPER,
  kind: "ph-paper",
  role: "ph-indicator-medium",
  reading: "{{config.phReading}}",
  input: { inputMode: "numeric", inputMin: 0, inputMax: 14, inputStep: 1, unit: "pH" },
});

export const magnet = () => read({
  id: "test-magnet",
  label: "Test the solid with the magnet",
  description: `Hold the {{item.${MAGNET}}} against the outside of the {{item.${TUBE}}}, next to the solid. Record whether the solid is pulled toward it.`,
  atomId: "atom.observe.test-magnetic-response",
  instrument: MAGNET,
  kind: "magnet",
  role: "magnetic-response-tool",
  reading: "{{config.magnetReading}}",
  input: { inputMode: "choice", inputOptions: ["Attracted", "Not attracted"] },
});

export const melting = () => read({
  id: "read-melting",
  label: "Heat the solid in the melting point apparatus",
  description: `Put a little of the solid in the {{item.${MELTING}}} and heat it as your teacher set the apparatus up. Record whether it melts.`,
  atomId: "atom.observe.read-melting-behavior",
  instrument: MELTING,
  kind: "melting-point-apparatus",
  role: "melting-point-instrument",
  reading: "{{config.meltingReading}}",
  input: { inputMode: "choice", inputOptions: ["Melts", "Does not melt"] },
});

/** Empty the tube into its waste beaker, as the teacher labelled it for this test. */
const dispose = () => ({
  action: action("dispose", "transfer", "Empty the test tube into the waste", {
    sourceDefinitionId: "test-tube",
    sourceInstanceId: TUBE,
    targetDefinitionId: "waste-beaker",
    targetInstanceId: WASTE,
    wasteDestination: "{{word.wasteNote}}",
  }, {
    atomId: "atom.transfer.dispose-to-waste-stream",
    evidence: ["transfer"],
    interaction: { type: "pourInto", sourceDefinitionId: "test-tube", targetDefinitionId: "waste-beaker" },
    roles: { ...VESSEL, "waste-receiver": "waste-beaker" },
    success: "The test tube is emptied into the waste.",
  }),
  node: node("dispose", "Empty the test tube into the waste", `Pour the contents of the {{item.${TUBE}}} into the {{item.${WASTE}}}. {{word.wasteNote}}`),
});

/** The instruments' bench items, by step. */
const INSTRUMENTS = {
  "read-conductivity": [CONDUCTIVITY, "conductivity-tester", "Conductivity tester", "the conductivity tester"],
  "read-ph": [PH_PAPER, "ph-paper", "pH paper", "the pH paper"],
  "test-magnet": [MAGNET, "magnet", "Magnet", "the magnet"],
  "read-melting": [MELTING, "melting-point-apparatus", "Melting point apparatus", "the melting point apparatus"],
};

/** The teacher's reading for each instrument step: its slot, setting and the default for the sheet's sample (K1). */
const READING_SLOTS = {
  "read-conductivity": { id: "conductivityReading", label: "What the conductivity tester shows for this sample", defaultValue: "Lamp lights" },
  "read-ph": { id: "phReading", label: "The pH the paper shows for this sample", defaultValue: 7, number: true },
  "test-magnet": { id: "magnetReading", label: "What the magnet shows for this sample", defaultValue: "Not attracted" },
  "read-melting": { id: "meltingReading", label: "What the melting point apparatus shows for this sample", defaultValue: "Does not melt" },
};

/**
 * One qualitative test part. `liquid` is the test liquid's kind and label (left out for the dry tests); `observe`
 * the look at the tube, a choice or the learner's words (left out where nothing is looked at); `reads` the instrument
 * steps after it; `dispose` whether the tube is emptied at the end.
 */
export const qualitativePart = ({ id, techniqueId, title, learningGoal, description, liquid, observation, reads = [], dispose: emptied = true, liquidVolumeMl = 3, resultLook = "clear-solution", wasteNote, tags }) => {
  const steps = [
    portion(),
    ...(liquid ? [addLiquid(liquid.kind)] : []),
    ...(observation ? [observe(observation.label, observation.description, observation.options)] : []),
    ...reads.map((make) => make()),
    ...(emptied ? [dispose()] : []),
  ];
  const readIds = steps.map((step) => step.action.id).filter((stepId) => INSTRUMENTS[stepId]);
  const definition = technique({
    id: techniqueId,
    title,
    learningGoal,
    equipment: [
      item(SAMPLE, "small-vial", "{{material.sample}}", { ...SAMPLE_SOLID }),
      item(TUBE, "test-tube", "Test tube"),
      item(SPATULA, "spatula", "Spatula"),
      ...(liquid ? [item(LIQUID, liquid.kind, "{{material.liquid}}", liquidContents(liquid.label, liquid.stockMl ?? 250))] : []),
      ...readIds.map((stepId) => item(INSTRUMENTS[stepId][0], INSTRUMENTS[stepId][1], INSTRUMENTS[stepId][2])),
      ...(emptied ? [item(WASTE, "waste-beaker", "Waste beaker")] : []),
    ],
    actions: steps.map((step) => step.action),
    nodes: steps.map((step) => step.node),
    slots: [
      { id: "portionMassG", valueType: "number", required: true, defaultValue: 0.1 },
      ...(liquid ? [
        { id: "liquidVolumeMl", valueType: "number", required: true, defaultValue: liquidVolumeMl },
        { id: "resultLook", valueType: "string", required: true, defaultValue: resultLook },
      ] : []),
      ...readIds.map((stepId) => ({ id: READING_SLOTS[stepId].id, valueType: READING_SLOTS[stepId].number ? "number" : "string", required: true,
        defaultValue: READING_SLOTS[stepId].defaultValue })),
    ],
    evidenceOutputs: [],
    successActionId: steps.at(-1).action.id,
    tags: ["qualitative-analysis", ...tags],
  });
  const template = asComposable(definition);
  return partFrom(template, {
    schemaVersion: 1,
    id,
    techniqueId,
    description,
    family: "qualitative-analysis",
    jobs: [
      { itemId: SAMPLE, label: "the vial of solid sample", excludes: [printedLabel("distilled-water-bottle", "Distilled water"),
        ...printedLabels("distilled-water-bottle-1l", "distilled-water-bottle-2l")] },
      { itemId: TUBE, label: "the test tube the test is done in" },
      { itemId: SPATULA, label: "the spatula" },
      ...(liquid ? [{ itemId: LIQUID, label: "the bottle of test liquid", ...(liquid.excludes ? { excludes: liquid.excludes } : {}) }] : []),
      ...readIds.map((stepId) => ({ itemId: INSTRUMENTS[stepId][0], label: INSTRUMENTS[stepId][3] })),
      ...(emptied ? [{ itemId: WASTE, label: "the waste beaker" }] : []),
    ],
    words: emptied ? [{ id: "wasteNote", label: "where the spent test goes", defaultValue: wasteNote ?? "Use the waste beaker your teacher labelled for this test." }] : [],
    materials: [
      { id: "sample", label: "the solid sample", type: "contents", accepts: ["solid"], defaultValue: SAMPLE_SOLID, items: [SAMPLE] },
      ...(liquid ? [{ id: "liquid", label: "the test liquid", type: "contents", accepts: ["liquid", "solution"],
        defaultValue: liquidContents(liquid.label, liquid.stockMl ?? 250), items: [LIQUID] }] : []),
    ],
    capacity: liquid ? [{ itemId: TUBE, slots: ["liquidVolumeMl"] }] : [],
    values: {},
    settings: [
      { slot: "portionMassG", label: "Sample in each test", unit: "g", min: 0,
        help: "A small portion on the spatula's tip. The shipped lab leaves the amount to the teacher; 0.1 g is the 3D default (C38)." },
      ...(liquid ? [
        { slot: "liquidVolumeMl", label: "Test liquid on each portion", unit: "mL", min: 0,
          help: `The shipped lab leaves the amount to the teacher; ${liquidVolumeMl} mL is the 3D default (C38).` },
        { slot: "resultLook", label: "How the tube looks once the liquid is on",
          help: "clear-solution if the sample dissolves, dissolving-solid if solid is left (C38)." },
      ] : []),
      ...readIds.map((stepId) => ({ slot: READING_SLOTS[stepId].id, label: READING_SLOTS[stepId].label,
        ...(READING_SLOTS[stepId].number ? { unit: "pH", min: 0, max: 14 } : {}),
        help: "The instrument shows this once the sample is with it; the learner records it (C38)." })),
    ],
    needs: [],
    results: [],
    handsOn: {},
    presets: [],
  });
};
