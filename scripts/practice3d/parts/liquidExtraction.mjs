import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, evidenceEffect, item, node, technique, tooSmall } from "../common.mjs";

/**
 * Separate Two Layers in a Separatory Funnel, a generic part (S19 pack 7, extraction and recovery, 2026-11-26, C41-C43).
 * The Quick Ache extraction's funnel steps (`public/techniques/quick-ache-extraction-recovery.json`,
 * `qar-charge-funnel-organic-phase` to `qar-drain-upper-layer`), for one extraction: pour the organic solution into the
 * funnel standing in its ring, add the teacher's aqueous wash from its bottle, read the teacher's mixing and venting
 * instructions, mix, vent and let the layers settle, look at them, confirm which is which from the two densities, drain
 * the lower layer through the stopcock into one receiver and then all of the upper layer into another.
 *
 * The denser layer is the lower one. The student confirms either order, the water layer below a lighter solvent such as
 * ethyl acetate or the organic layer below water for a denser one; the runtime accepts an order only when the two
 * densities agree with it. The lower layer's volume is its own setting: the wash's when water is below, the organic
 * solution's when the solvent is denser (the fidelity review of S00-S20, M13; the shared-code change approved
 * 2026-11-27). Before, only "aqueous below organic" was offered, and the wash always drained as the lower layer.
 *
 * Each layer takes the components the teacher assigns it (`layerSoluteIds`, C42): the shipped 2D route leaves the
 * allocation open, but the 3D bench weighs what each fraction holds, so the part names it. The 2D technique's further
 * planned washes are not steps here; an experiment composes the part again for a second wash.
 */
const SAMPLE = "beaker-250ml-1";
const FUNNEL = "separatory-funnel-1";
const WASH = "reagent-bottle-1";
const LOWER = "beaker-250ml-2";
const UPPER = "erlenmeyer-flask-250ml-1";

// Played alone: 0.20 g of the Quick Ache powder (80% acetaminophen, 15% binder, 5% acidic component, as the S19
// experiment's bottle) in 25 mL of ethyl acetate, the binder still undissolved. Acetaminophen dissolves to 9.45 g per
// kg of ethyl acetate at 25 °C (Granberg and Rasmuson, J. Chem. Eng. Data 1999, 44, 1391), so 25 mL (22.5 g at
// 0.9003 g/mL) holds about 0.21 g: 0.16 g dissolves. It was 1.2 g, about six times too much, until the fidelity review
// of S00-S20 (M13, 2026-11-27).
const sampleSolution = {
  label: "Quick Ache sample in ethyl acetate", kind: "mixture", visualState: "cloudy-liquid",
  solutes: [
    { id: "qar-sucrose-binder", label: "Sucrose binder", amount: 0.03, unit: "g" },
    { id: "qar-acetaminophen", label: "Acetaminophen", amount: 0.16, unit: "g" },
    { id: "qar-unidentified-acidic-component", label: "Unidentified acidic component", amount: 0.01, unit: "g" },
  ],
};
const washSolution = { label: "10% sodium hydrogen carbonate solution", kind: "solution", visualState: "clear-solution", solutes: [] };
const contents = (material, volumeMl) => ({
  ...emptyContents(), kind: material.kind, label: material.label, volumeMl, wetState: "wet", visualState: material.visualState,
  solutes: material.solutes,
});

const equipment = [
  item(SAMPLE, "beaker-250ml", "{{material.sampleSolution}}", contents(sampleSolution, "{{config.sampleVolumeMl}}")),
  item(FUNNEL, "separatory-funnel", "Separatory funnel", undefined, "workbench"),
  item(WASH, "reagent-bottle", "{{material.washSolution}}", contents(washSolution, 250)),
  item(LOWER, "beaker-250ml", "Lower-layer beaker"),
  item(UPPER, "erlenmeyer-flask-250ml", "Upper-layer flask"),
];

const FUNNEL_ROLE = { "extraction-funnel": "separatory-funnel" };
const ON_FUNNEL = { sourceInstanceId: FUNNEL, sourceDefinitionId: "separatory-funnel" };
// Each operation follows the one before and needs the instructions read (the runtime's controls, as shipped).
const after = (id, actionId, label) => ({ id: `${id}--${actionId}`, type: "actionEvidence", label, actionId });
const operation = (id, verb, label, success, previous) => ({
  ...action(id, verb, label, ON_FUNNEL, {
    atomId: `atom.${verb}.extraction-funnel`, interaction: { type: "recordNotebook" }, roles: FUNNEL_ROLE, evidence: ["notebook"], success,
    prerequisites: [after(id, previous, "The step before is done."), after(id, "read-controls", "The teacher's instructions were read.")],
  }),
  extractionOperation: { operation: verb, vesselInstanceId: FUNNEL, requiredControlActionIds: ["read-controls"] },
});
const choice = (inputKey, inputLabel, inputOptions) => ({ inputMode: "choice", inputRole: "studentResponse", inputKey, inputLabel, inputOptions, inputRequired: true });
const drain = (id, label, target, kind, extra, success) => ({
  ...action(id, "transfer", label, {
    ...ON_FUNNEL, targetDefinitionId: kind, targetInstanceId: target, ...extra,
  }, {
    atomId: "atom.transfer.drain-separated-phase",
    evidence: ["transfer", "fraction-provenance"],
    interaction: { type: "pourInto", sourceDefinitionId: "separatory-funnel", targetDefinitionId: kind, ...(extra.volumeMl ? { valueParameter: "volumeMl" } : {}) },
    roles: { ...FUNNEL_ROLE, "phase-receiver": kind },
    success,
  }),
  extractionDrain: { vesselInstanceId: FUNNEL },
});

const actions = [
  action("charge-organic", "transfer", `Pour the {{word.organic}} into the {{noun.${FUNNEL}}}`, {
    sourceDefinitionId: "beaker-250ml", sourceInstanceId: SAMPLE, targetDefinitionId: "separatory-funnel", targetInstanceId: FUNNEL,
    requireFullTransfer: true,
  }, {
    atomId: "atom.transfer.charge-extraction-funnel",
    evidence: ["transfer", "fraction-provenance"],
    // With no volume the callout would ask for one; all of it is poured.
    interaction: { type: "pourInto", sourceDefinitionId: "beaker-250ml", targetDefinitionId: "separatory-funnel" },
    roles: { "extraction-phase-source": "beaker-250ml", ...FUNNEL_ROLE },
    success: `The {{word.organic}} is in the {{noun.${FUNNEL}}}.`,
  }),
  action("charge-wash", "transfer", `Add the {{word.wash}} to the {{noun.${FUNNEL}}}`, {
    sourceDefinitionId: "reagent-bottle", sourceInstanceId: WASH, targetDefinitionId: "separatory-funnel", targetInstanceId: FUNNEL,
    volumeMl: "{{config.washVolumeMl}}",
  }, {
    atomId: "atom.transfer.charge-extraction-funnel",
    evidence: ["transfer", "fraction-provenance"],
    interaction: { type: "pourInto", sourceDefinitionId: "reagent-bottle", targetDefinitionId: "separatory-funnel", valueParameter: "volumeMl" },
    roles: { "extraction-phase-source": "reagent-bottle", ...FUNNEL_ROLE },
    success: `The {{word.wash}} is in the {{noun.${FUNNEL}}} with the {{word.organic}}.`,
  }),
  // The runtime's extraction controls are a teacher-configuration step done on the bench (C43): here the student reads
  // the teacher's mixing, venting and settling instructions and says so.
  action("read-controls", "observe", "Read your teacher's mixing and venting instructions", {
    inputMode: "choice", inputRole: "teacherConfiguration", inputKey: "extraction-controls",
    inputLabel: "Your teacher's mixing, venting and settling instructions", inputOptions: ["instructions-read"], inputRequired: true,
    tag: "extraction-controls-read",
  }, { evidence: ["configuration"], interaction: { type: "recordNotebook", valueParameter: "inputKey" }, success: "Instructions read." }),
  // Vented at once after the first inversion, the funnel still inverted, and now and then while mixing, the stem
  // never pointed at anyone: Nichols, Organic Chemistry Laboratory Techniques, 4.6 "Step-by-Step Procedures for
  // Extractions" (LibreTexts), steps 8 and 9 and its safety note. Before, the student vented only once mixing was done,
  // though the sodium hydrogen carbonate wash gives carbon dioxide with the acidic component (the fidelity review of
  // S00-S20, M13, 2026-11-27). The runtime's controls stay one mix and one vent; the steps' words carry the timing.
  operation("mix", "mix", `Stopper the {{noun.${FUNNEL}}}, invert it, vent it at once, and mix gently`, "The two liquids have been mixed, with the gas let out as it formed.", "charge-wash"),
  operation("vent", "vent", `Vent the {{noun.${FUNNEL}}} until no more gas escapes`, "The pressure is released.", "mix"),
  operation("settle", "settle", "Let the layers settle", "The layers have settled.", "vent"),
  {
    ...action("inspect-layers", "observe", "Look at the settled layers", {
      ...ON_FUNNEL, ...choice("layer-observation", "What you see in the funnel", ["layers-observed", "emulsion", "incomplete"]),
      requireSeparatedLayers: true,
    }, {
      atomId: "atom.observe.extraction-layer-state", evidence: ["observe", "settled-layer-observation"],
      interaction: { type: "recordNotebook", valueParameter: "inputKey" }, roles: FUNNEL_ROLE, success: "Two clear layers.",
    }),
    extractionObservation: { vesselInstanceId: FUNNEL },
  },
  {
    ...action("identify-layers", "observe", "Decide which layer is which", {
      sourceInstanceId: FUNNEL,
      organicDensity: "{{config.organicDensity}}",
      aqueousDensity: "{{config.aqueousDensity}}",
      ...choice("layer-identity", "Which layer is below: the water layer or the {{word.organic}}?", ["aqueous-below-organic-confirmed", "organic-below-aqueous-confirmed"]),
    }, {
      atomId: "atom.observe.identify-extraction-layers-from-evidence", evidence: ["notebook", "density-supported-layer-identification"],
      interaction: { type: "recordNotebook", valueParameter: "inputKey" }, roles: FUNNEL_ROLE, success: "The layers are named from their densities: the denser one is below.",
    }),
    extractionIdentity: { vesselInstanceId: FUNNEL },
  },
  drain("drain-lower", `Drain the lower layer into the {{noun.${LOWER}}}`, LOWER, "beaker-250ml",
    { volumeMl: "{{config.lowerLayerVolumeMl}}", layerSoluteIds: "{{config.lowerLayerSoluteIds}}" },
    `The lower layer is in the {{noun.${LOWER}}}; the upper layer stays in the funnel.`),
  drain("drain-upper", `Run the upper layer into the {{noun.${UPPER}}}`, UPPER, "erlenmeyer-flask-250ml",
    { requireFullTransfer: true, layerSoluteIds: "{{config.upperLayerSoluteIds}}" },
    `Each layer is in its own labelled container.`),
];

const nodes = [
  node("charge-organic", "Fill the funnel", `With the stopcock closed, pour all of the {{word.organic}} from the {{item.${SAMPLE}}} into the {{item.${FUNNEL}}}.`),
  node("charge-wash", "Add the wash", `Pour {{config.washVolumeMl}} mL of the {{word.wash}} from the {{item.${WASH}}} into the {{noun.${FUNNEL}}}.`),
  node("read-controls", "Read the instructions", "Read how your teacher wants the funnel mixed, vented and left to settle, and how to recover an emulsion.", { notebookTag: "extraction-controls-read" }),
  node("mix", "Mix and vent",
    `Put the stopper in, hold it with one hand and the stopcock with the other, and invert the {{noun.${FUNNEL}}}. At once, with the stem pointing up and away from everyone, open the stopcock to let the gas out, then close it. Mix by inverting gently a few more times, stopping now and then to vent the same way.`),
  node("vent", "Vent a last time", "With the stem pointing up and away from everyone, open the stopcock again, and close it once no more gas escapes."),
  node("settle", "Let it settle", `Stand the {{noun.${FUNNEL}}} back in its ring, take the stopper out and wait for two layers.`),
  node("inspect-layers", "Look at the layers", "Look at the funnel and record whether there are two clear layers, an emulsion, or no clear boundary yet."),
  node("identify-layers", "Which layer is which?",
    "The {{word.organic}}'s density is {{config.organicDensity}} g/mL and the water layer's is {{config.aqueousDensity}} g/mL. The denser layer sinks: decide which layer is below."),
  node("drain-lower", "Drain the lower layer",
    `Put the {{item.${LOWER}}} under the stem, open the stopcock and let the lower layer, {{config.lowerLayerVolumeMl}} mL, run out, closing it as the boundary reaches the stopcock.`),
  node("drain-upper", "Run off the upper layer", `Put the {{item.${UPPER}}} under the stem and let all of the upper layer run into it.`),
];

const WASH_STARTS = "the wash bottle starts with 250 mL";

const template = technique({
  id: "liquid-extraction-practice",
  title: "Separate Two Layers in a Separatory Funnel",
  learningGoal: "Extract a solution with an aqueous wash in a separatory funnel: mix and vent it safely, let the layers settle, identify them from their densities, and drain each into its own labelled container.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "sampleVolumeMl", valueType: "number", required: true },
    { id: "washVolumeMl", valueType: "number", required: true },
    { id: "lowerLayerVolumeMl", valueType: "number", required: true },
    { id: "organicDensity", valueType: "number", required: true },
    { id: "aqueousDensity", valueType: "number", required: true },
    { id: "lowerLayerSoluteIds", valueType: "string", required: true },
    { id: "upperLayerSoluteIds", valueType: "string", required: true },
  ],
  evidenceOutputs: [],
  successActionId: "drain-upper",
  tags: ["extraction", "separation", "quick-ache"],
  legacyActionEffects: [evidenceEffect("read-controls")],
});

const built = partFrom(template, {
  schemaVersion: 1,
  id: "liquid-extraction",
  techniqueId: "liquid-extraction-practice",
  description: "Wash a solution in a separatory funnel, let the layers settle, and drain each into its own container.",
  family: "separation",
  jobs: [
    {
      itemId: SAMPLE,
      label: "the beaker holding the solution to extract",
      excludes: [tooSmall("graduated-cylinder-10ml", 10, "the solution starts at 25 mL")],
    },
    { itemId: FUNNEL, label: "the separatory funnel in its stand" },
    {
      itemId: WASH,
      label: "the bottle of aqueous wash",
      excludes: [
        tooSmall("erlenmeyer-flask-125ml", 125, WASH_STARTS),
        tooSmall("graduated-cylinder", 100, WASH_STARTS),
        tooSmall("graduated-cylinder-25ml", 25, WASH_STARTS),
        tooSmall("graduated-cylinder-10ml", 10, WASH_STARTS),
      ],
    },
    { itemId: LOWER, label: "the container the lower layer drains into" },
    { itemId: UPPER, label: "the container the upper layer runs into" },
  ],
  words: [
    { id: "organic", label: "the solution in the organic solvent, as the steps name it", defaultValue: "ethyl acetate solution" },
    { id: "wash", label: "the aqueous wash, as the steps name it", defaultValue: "sodium hydrogen carbonate solution" },
  ],
  materials: [
    { id: "sampleSolution", label: "the solution extracted", type: "contents", accepts: ["mixture", "solution", "liquid"], defaultValue: sampleSolution, items: [SAMPLE] },
    { id: "washSolution", label: "the aqueous wash", type: "contents", accepts: ["solution", "liquid"], defaultValue: washSolution, items: [WASH] },
  ],
  capacity: [{ itemId: LOWER, slots: ["lowerLayerVolumeMl"] }],
  // The Quick Ache figures: ethyl acetate (0.902 g/mL) over 10% sodium hydrogen carbonate (about 1.07 g/mL), so the
  // 20 mL wash is the lower layer.
  values: {
    sampleVolumeMl: 25,
    washVolumeMl: 20,
    lowerLayerVolumeMl: 20,
    organicDensity: 0.902,
    aqueousDensity: 1.07,
    lowerLayerSoluteIds: "qar-sucrose-binder, qar-unidentified-acidic-component",
    upperLayerSoluteIds: "qar-acetaminophen",
  },
  settings: [
    { slot: "sampleVolumeMl", label: "The solution in the beaker", unit: "mL",
      help: "Only when the part is played alone; in an experiment the beaker holds the dissolved sample." },
    { slot: "washVolumeMl", label: "Aqueous wash added", unit: "mL", min: 5, max: 100 },
    { slot: "lowerLayerVolumeMl", label: "Lower layer drained", unit: "mL", min: 5, max: 100,
      help: "The denser layer's volume: the wash's when the solvent is lighter than water, the organic solution's when it is denser." },
    { slot: "organicDensity", label: "Organic solvent's density", unit: "g/mL", min: 0.6, max: 1.6,
      help: "Below the aqueous layer's for a solvent lighter than water, such as ethyl acetate; above it for a denser one, such as dichloromethane." },
    { slot: "aqueousDensity", label: "Aqueous layer's density", unit: "g/mL", min: 1, max: 1.5 },
    { slot: "lowerLayerSoluteIds", label: "Components the lower layer takes",
      help: "The components' names as the bench's contents give them, separated by commas." },
    { slot: "upperLayerSoluteIds", label: "Components the upper layer keeps",
      help: "The components' names as the bench's contents give them, separated by commas." },
  ],
  needs: [],
  results: [],
  handsOn: { receives: SAMPLE, passes: UPPER },
  presets: [{
    // The composable twin: it drops the beaker's volume, which only fills the practice bench.
    id: "liquid-extraction-3d",
    composable: true,
    choices: { dropSlots: ["sampleVolumeMl"] },
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "liquid-extraction-3d")];
