import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";

/**
 * Dilute a Stock Solution, a generic part (stage S19, the weighing and solutions pack, 2026-11-22). The steps are Pack
 * 1's original (`public/techniques/dilution.json`, which plays in 3D as it is and which 2D keeps): a working portion of
 * the stock poured into a beaker, never a pipette in the stock bottle; a pipette pump on the 10 mL graduated pipette,
 * never by mouth; filled to the zero mark and delivered to the aliquot's line; water to just below the flask's mark,
 * then drop by drop to it; a stopper; ten inversions; the dilution factor and the diluted concentration worked out.
 *
 * The stock is a material input (`{{material.stock}}`): the bottle starts holding it and is labelled with it. The
 * original labels the bottle with the concentration too, but a label is filled from a setting only when it is the
 * setting alone, so here the first step names the concentration instead. The original's stock is a blue dye at a concentration the teacher types, with none shipped; here the
 * default is the solution Make a Solution makes with its defaults, 0.100 mol/L sodium carbonate, so the pack's three
 * parts chain with numbers that have a source. A teacher may choose another solution.
 *
 * As a part it receives the stock bottle and hands on the flask of diluted solution. Its preset, the composable twin,
 * changes nothing: every slot is the experiment's to set.
 *
 * When the stock arrives in a flask an earlier part left stoppered (Make a Solution's), the part begins by taking that
 * stopper out (C20, decided 2026-11-22: "Take stopper out"), with the registry's step for it, the one Pack 1's
 * transmittance dilution uses (`atom.place.remove-stopper`). The part has that step only when an experiment says the
 * stock arrives stoppered (`receivesStoppered`), which the Studio works out from the run order.
 */
const FLASK = "volumetric-flask-1";
const STOCK = "stock-bottle-1";
const PORTION = "stock-beaker-1";
const PIPETTE = "graduated-pipette-1";
const PUMP = "pipette-pump-1";
const WASH = "wash-bottle-1";
const WATER = "water-beaker-1";
const DROPPER = "water-pipette-1";
const STOPPER = "flask-stopper-1";
const STOCK_STOPPER = "stock-stopper-1";

// 0.100 mol/L sodium carbonate: 1.060 g (0.0100 mol at 105.9884 g/mol) made up to 100 mL, Make a Solution's defaults.
const stockSolution = {
  label: "Sodium carbonate solution",
  kind: "solution",
  visualState: "clear-solution",
  solutes: [{ id: "sodium-carbonate", label: "Sodium carbonate" }],
};
const stock = {
  ...emptyContents(),
  kind: stockSolution.kind,
  label: stockSolution.label,
  volumeMl: 100,
  solutes: stockSolution.solutes,
  wetState: "wet",
  visualState: stockSolution.visualState,
};
const water = (volumeMl) => ({
  ...emptyContents(), kind: "liquid", label: "Deionized water", volumeMl, wetState: "wet", visualState: "clear-liquid",
});

const equipment = [
  item(FLASK, "volumetric-flask", "100 mL volumetric flask"),
  item(STOCK, "sample-bottle", "{{material.stock}}", stock),
  item(PORTION, "beaker-150ml", "Stock beaker"),
  item(PIPETTE, "graduated-pipette-10ml", "10 mL graduated pipette"),
  item(PUMP, "pipette-pump", "Pipette pump"),
  item(WASH, "wash-bottle", "Wash bottle", water(500)),
  item(WATER, "beaker-150ml", "Deionized water beaker", water(50)),
  item(DROPPER, "beral-pipette", "Water pipette"),
  item(STOPPER, "rubber-stopper-set", "Flask stopper"),
];

const actions = [
  action("place-flask", "place", "Place the volumetric flask", {
    equipmentDefinitionId: "volumetric-flask",
    equipmentInstanceId: FLASK,
    location: "workbench",
  }, {
    atomId: "atom.place.select-clean-dry-receiving-vessel",
    interaction: { type: "dragToZone", sourceDefinitionId: "volumetric-flask", stationId: "workbench" },
    roles: { "receiving-vessel": "volumetric-flask" },
    success: "The volumetric flask is on the bench.",
  }),
  {
    ...action("pour-stock-into-beaker", "transfer", "Pour a working portion of the stock into a beaker", {
      sourceInstanceId: STOCK,
      targetInstanceId: PORTION,
    }, {
      atomId: "atom.transfer.working-portion",
      interaction: { type: "pourInto", sourceDefinitionId: "sample-bottle", targetDefinitionId: "beaker-150ml" },
      roles: { "liquid-source": "sample-bottle", "working-portion-vessel": "beaker-150ml" },
      success: "A working portion of the stock is in the beaker.",
    }),
    volume: { source: "literal", valueMl: 20 },
  },
  action("fit-pipette-pump", "place", "Fit the pipette pump", {
    equipmentDefinitionId: "pipette-pump",
    sourceDefinitionId: "pipette-pump",
    targetDefinitionId: "graduated-pipette-10ml",
    snapZoneId: "graduated-pipette-pump-seat",
    enforceInstanceIdentity: true,
    sourceInstanceId: PUMP,
    targetInstanceId: PIPETTE,
  }, {
    atomId: "atom.place.pipette-filler",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "pipette-pump", targetDefinitionId: "graduated-pipette-10ml", snapZoneId: "graduated-pipette-pump-seat" },
    roles: { "variable-volume-measuring-device": "graduated-pipette-10ml", "pipette-filler": "pipette-pump" },
    success: "The pump is fitted on the pipette.",
  }),
  {
    ...action("fill-pipette-to-zero", "transfer", "Fill the pipette to the zero mark", {
      sourceInstanceId: PORTION,
      targetInstanceId: PIPETTE,
      requiredAttachmentState: "attached",
      attachmentParentDefinitionId: "graduated-pipette-10ml",
      attachmentChildDefinitionId: "pipette-pump",
      attachmentSnapZoneId: "graduated-pipette-pump-seat",
      attachmentParentInstanceId: PIPETTE,
      attachmentChildInstanceId: PUMP,
    }, {
      atomId: "atom.transfer.fill-pipette-to-zero-mark",
      interaction: { type: "pourInto", sourceDefinitionId: "beaker-150ml", targetDefinitionId: "graduated-pipette-10ml" },
      roles: { "pipette-liquid-source": "beaker-150ml", "variable-volume-measuring-device": "graduated-pipette-10ml" },
      success: "The pipette is filled to the zero mark.",
    }),
    volume: { source: "target-fill-fraction", fraction: 1 },
  },
  action("deliver-aliquot-to-line", "transfer", "Deliver the aliquot into the flask", {
    sourceInstanceId: PIPETTE,
    targetInstanceId: FLASK,
    sourceDefinitionId: "graduated-pipette-10ml",
    targetDefinitionId: "volumetric-flask",
    markDispense: "source",
    deliverMl: "{{config.aliquotVolumeMl}}",
    dropVolumeMl: 0.05,
    outputMeasurementId: "aliquot-volume",
    outputLabel: "Aliquot delivered",
  }, {
    atomId: "atom.transfer.deliver-pipette-to-line",
    interaction: { type: "dispenseDrops", sourceDefinitionId: "graduated-pipette-10ml", targetDefinitionId: "volumetric-flask" },
    roles: { "variable-volume-measuring-device": "graduated-pipette-10ml", "receiving-vessel": "volumetric-flask" },
    success: "The aliquot is in the flask.",
  }),
  {
    ...action("fill-water-below-mark", "transfer", "Fill with water to just below the mark", {
      sourceInstanceId: WASH,
      targetInstanceId: FLASK,
    }, {
      atomId: "atom.transfer.unmeasured-solvent",
      interaction: { type: "pourInto", sourceDefinitionId: "wash-bottle", targetDefinitionId: "volumetric-flask" },
      roles: { "liquid-source": "wash-bottle", "receiving-vessel": "volumetric-flask" },
      success: "The flask is filled to just below the mark.",
    }),
    volume: { source: "target-fill-fraction", fraction: 0.99 },
  },
  {
    ...action("draw-water-into-pipette", "transfer", "Draw deionized water into a dropping pipette", {
      sourceInstanceId: WATER,
      targetInstanceId: DROPPER,
    }, {
      atomId: "atom.transfer.draw-into-transfer-pipette",
      interaction: { type: "pourInto", sourceDefinitionId: "beaker-150ml", targetDefinitionId: "beral-pipette" },
      roles: { "pipette-liquid-source": "beaker-150ml", "transfer-pipette": "beral-pipette" },
      success: "The dropping pipette holds deionized water.",
    }),
    volume: { source: "target-fill-fraction", fraction: 1 },
  },
  action("bring-to-mark-dropwise", "transfer", "Bring the flask to the mark drop by drop", {
    sourceInstanceId: DROPPER,
    targetInstanceId: FLASK,
    sourceDefinitionId: "beral-pipette",
    targetDefinitionId: "volumetric-flask",
    markDispense: "target",
    markVolumeMl: 100,
    dropVolumeMl: 0.05,
    outputMeasurementId: "final-volume",
    outputLabel: "Final volume",
  }, {
    atomId: "atom.dilute.dropwise-to-mark",
    interaction: { type: "dispenseDrops", sourceDefinitionId: "beral-pipette", targetDefinitionId: "volumetric-flask" },
    roles: { "transfer-pipette": "beral-pipette", "final-volume-vessel": "volumetric-flask" },
    success: "The flask is at the mark.",
  }),
  action("stopper-flask", "place", "Stopper the flask", {
    equipmentDefinitionId: "rubber-stopper-set",
    sourceDefinitionId: "rubber-stopper-set",
    targetDefinitionId: "volumetric-flask",
    snapZoneId: "volumetric-flask-stopper-seat",
    enforceInstanceIdentity: true,
    sourceInstanceId: STOPPER,
    targetInstanceId: FLASK,
  }, {
    atomId: "atom.place.stopper-vessel",
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "rubber-stopper-set", targetDefinitionId: "volumetric-flask", snapZoneId: "volumetric-flask-stopper-seat" },
    roles: { "vessel-stopper": "rubber-stopper-set", "final-volume-vessel": "volumetric-flask" },
    success: "The flask is stoppered.",
  }),
  action("invert-to-mix", "mix", "Invert the flask to mix", {
    mixOperation: "invert",
    vesselInstanceId: FLASK,
    sourceInstanceId: FLASK,
    vesselDefinitionId: "volumetric-flask",
    inversions: 10,
    tag: "mixed-by-inversion",
    requiredAttachmentState: "attached",
    attachmentParentDefinitionId: "volumetric-flask",
    attachmentChildDefinitionId: "rubber-stopper-set",
    attachmentSnapZoneId: "volumetric-flask-stopper-seat",
    attachmentParentInstanceId: FLASK,
    attachmentChildInstanceId: STOPPER,
  }, {
    atomId: "atom.mix.invert-stoppered-vessel",
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "final-volume-vessel": "volumetric-flask", "vessel-stopper": "rubber-stopper-set" },
    success: "The solution is mixed.",
  }),
  action("calculate-dilution-factor", "calculate", "Calculate the dilution factor", {
    calculationId: "dilution-factor",
    template: "dilutionFactorFromVolumes",
    initialVolumeMeasurementId: "aliquot-volume",
    finalVolumeMeasurementId: "final-volume",
  }, {
    evidence: [],
    interaction: { type: "submitCalculation", valueParameter: "calculationId" },
    success: "The dilution factor is calculated.",
  }),
  action("calculate-diluted-concentration", "calculate", "Calculate the diluted concentration", {
    calculationId: "diluted-concentration",
    template: "dilutedConcentration",
    unit: "M",
    stockConcentration: "{{config.stockConcentrationM}}",
    stockVolumeMeasurementId: "aliquot-volume",
    finalVolumeMeasurementId: "final-volume",
  }, {
    evidence: [],
    interaction: { type: "submitCalculation", valueParameter: "calculationId" },
    success: "The diluted concentration is calculated.",
  }),
];

const nodes = [
  node("place-flask", "Place the volumetric flask", "Place the clean 100 mL volumetric flask on the bench."),
  node("pour-stock-into-beaker", "Pour the stock into a beaker",
    `Pour about 20 mL of the {{config.stockConcentrationM}} M {{word.stock}} into the {{noun.${PORTION}}}. Never put a pipette into the stock {{noun.${STOCK}}}.`),
  node("fit-pipette-pump", "Fit the pipette pump", "Fit the pipette pump onto the top of the 10 mL graduated pipette. Never pipette by mouth."),
  node("fill-pipette-to-zero", "Fill the pipette to zero", `With the pump, draw the {{word.stock}} from the {{noun.${PORTION}}} up to the 0 mark of the pipette.`),
  node("deliver-aliquot-to-line", "Deliver the aliquot",
    "Let the {{word.stock}} run into the flask, then drop by drop, until the meniscus reaches the {{config.aliquotVolumeMl}} mL line.",
    { measurementId: "aliquot-volume" }),
  node("fill-water-below-mark", "Fill to below the mark", "Add deionized water from the wash bottle until the level is just below the mark on the neck."),
  node("draw-water-into-pipette", "Fill a dropping pipette", `Draw deionized water from the {{noun.${WATER}}} into the dropping pipette.`),
  node("bring-to-mark-dropwise", "Bring to the mark", "Add water one drop at a time until the bottom of the meniscus touches the mark at eye level.",
    { measurementId: "final-volume" }),
  node("stopper-flask", "Stopper the flask", "Seat the stopper firmly in the neck of the flask."),
  node("invert-to-mix", "Invert to mix", "Holding the stopper in place, turn the flask upside down and back about ten times.", { notebookTag: "mixed-by-inversion" }),
  node("calculate-dilution-factor", "Calculate the dilution factor", "Calculate the dilution factor: the final volume divided by the aliquot volume."),
  node("calculate-diluted-concentration", "Calculate the diluted concentration",
    "Calculate the concentration of the diluted solution from the stock concentration and the dilution."),
];

// The first step when the stock arrives stoppered (C20): the stopper starts seated in the stock's flask and is set on
// the bench, as in transmittance-dilution's "Remove the stopper" (public/techniques/transmittance-dilution.json).
const unstopper = {
  label: "the stopper in the stock's flask",
  stopper: { ...item(STOCK_STOPPER, "rubber-stopper-set", "Stock flask stopper", emptyContents(), "snapZone"), snapZoneId: "volumetric-flask-stopper-seat" },
  action: action("unstopper-stock", "place", `Take the stopper out of the {{noun.${STOCK}}}`, {
    equipmentDefinitionId: "rubber-stopper-set",
    sourceDefinitionId: "rubber-stopper-set",
    location: "workbench",
    requiredAttachmentState: "attached",
    attachmentParentDefinitionId: "volumetric-flask",
    attachmentChildDefinitionId: "rubber-stopper-set",
    attachmentSnapZoneId: "volumetric-flask-stopper-seat",
    attachmentParentInstanceId: STOCK,
    attachmentChildInstanceId: STOCK_STOPPER,
    enforceInstanceIdentity: true,
    sourceInstanceId: STOCK_STOPPER,
  }, {
    atomId: "atom.place.remove-stopper",
    interaction: { type: "dragToZone", sourceDefinitionId: "rubber-stopper-set", stationId: "workbench" },
    roles: { "final-volume-vessel": "volumetric-flask", "vessel-stopper": "rubber-stopper-set" },
    success: "The stopper is out and on the bench.",
  }),
  node: node("unstopper-stock", "Take the stopper out",
    `The {{word.stock}} is in the {{item.${STOCK}}}, still stoppered. Take the stopper out and set it on the bench before you pour from it.`),
};

const template = technique({
  id: "dilution-practice",
  title: "Dilute a Stock Solution",
  learningGoal: "Dilute a stock solution: deliver an aliquot with a graduated pipette into a volumetric flask, make it up to the mark, mix, and work out the dilution.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "aliquotVolumeMl", valueType: "number", required: true },
    { id: "stockConcentrationM", valueType: "number", required: true },
  ],
  evidenceOutputs: [
    { id: "aliquot-volume", kind: "measurement", actionId: "deliver-aliquot-to-line", referenceId: "aliquot-volume" },
    { id: "final-volume", kind: "measurement", actionId: "bring-to-mark-dropwise", referenceId: "final-volume" },
    { id: "dilution-factor", kind: "calculation", actionId: "calculate-dilution-factor", referenceId: "dilution-factor" },
    { id: "diluted-concentration", kind: "calculation", actionId: "calculate-diluted-concentration", referenceId: "diluted-concentration" },
  ],
  successActionId: "calculate-diluted-concentration",
  tags: ["technique", "dilution"],
  legacyActionEffects: ["calculate-dilution-factor", "calculate-diluted-concentration"].map((actionId) => ({
    actionId, effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] },
  })),
});

const WASH_STARTS = "the wash bottle starts with 500 mL of water";

const built = partFrom(template, {
  schemaVersion: 1,
  id: "dilution",
  techniqueId: "dilution-practice",
  description: "Deliver an aliquot of a stock solution into a volumetric flask, make it up to the mark, mix, and work out the dilution.",
  family: "measurement",
  jobs: [
    { itemId: FLASK, label: "the volumetric flask the stock is diluted in" },
    {
      itemId: STOCK,
      label: "the bottle of stock solution",
      excludes: [
        printedLabel("distilled-water-bottle", "Distilled water"),
        printedLabel("propanol-bottle", "2-Propanol"),
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
        // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
        tooSmall("dropper-bottle", 30, "the bottle of stock starts with 100 mL"),
      ],
    },
    { itemId: PORTION, label: "the beaker the working portion is poured into" },
    { itemId: PIPETTE, label: "the graduated pipette the aliquot is measured with" },
    { itemId: PUMP, label: "the pipette pump" },
    {
      itemId: WASH,
      label: "the wash bottle of water for filling",
      excludes: [
        printedLabel("propanol-bottle", "2-Propanol"),
        // The water itself may come in the 2 L bottle of distilled water (S23-models-1).
        ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle"),
        tooSmall("reagent-bottle", 250, WASH_STARTS),
        tooSmall("sample-bottle", 125, WASH_STARTS),
        // A liquid source since C19 (2026-11-22), for a solution made up in it.
        tooSmall("volumetric-flask", 100, WASH_STARTS),
        // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
        tooSmall("dropper-bottle", 30, WASH_STARTS),
        tooSmall("naoh-bottle", 250, WASH_STARTS),
      ],
    },
    { itemId: WATER, label: "the beaker of water the dropping pipette draws from" },
    { itemId: DROPPER, label: "the dropping pipette" },
    { itemId: STOPPER, label: "the flask's stopper" },
  ],
  words: [{ id: "stock", label: "the stock, as the steps name it", defaultValue: "stock solution" }],
  materials: [
    { id: "stock", label: "the stock solution", type: "contents", accepts: ["solution"], defaultValue: stockSolution, items: [STOCK] },
  ],
  capacity: [],
  values: {
    // 10 mL: the graduated pipette's full volume and the shipped setup rule's largest aliquot
    // (src/data/standaloneConfigurationSemantics.ts), a tenfold dilution in the 100 mL flask.
    aliquotVolumeMl: 10,
    // 0.100 mol/L: what Make a Solution makes with its defaults (1.060 g of sodium carbonate in 100 mL).
    stockConcentrationM: 0.1,
  },
  settings: [
    // At most 10 mL, the pipette's full volume (the shipped setup rule); at least one drop, the step's 0.05 mL.
    { slot: "aliquotVolumeMl", label: "Aliquot of stock delivered", unit: "mL", min: 0.05, max: 10,
      help: "The line the pipette delivers to, from its zero mark; the 10 mL pipette holds at most 10 mL." },
    { slot: "stockConcentrationM", label: "The stock's concentration", unit: "M",
      help: "Named in the first step and used in the last calculation. More than 0." },
  ],
  needs: [],
  results: [
    { name: "aliquot-volume", kind: "measurement", unit: "mL", label: "the aliquot delivered, at the pipette's line", actionId: "deliver-aliquot-to-line" },
    { name: "final-volume", kind: "measurement", unit: "mL", label: "the diluted solution's volume, at the flask's mark", actionId: "bring-to-mark-dropwise" },
    // "x": the unit the runtime records a dilution factor under (src/runtime/reducer.ts, dilutionFactorFromVolumes).
    { name: "dilution-factor", kind: "calculation", unit: "x", label: "the dilution factor", actionId: "calculate-dilution-factor" },
    { name: "diluted-concentration", kind: "calculation", unit: "M", label: "the diluted solution's concentration", actionId: "calculate-diluted-concentration" },
  ],
  handsOn: { receives: STOCK, passes: FLASK, unstopper },
  presets: [{
    // The composable twin a 3D lab composes: every slot is the experiment's, so it changes nothing.
    id: "dilution-3d",
    composable: true,
    choices: {},
  }],
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = [applyPreset(built.part, built.sheet, "dilution-3d")];
