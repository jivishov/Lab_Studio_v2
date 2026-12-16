import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, node, printedLabel, printedLabels, technique, tooSmall } from "../common.mjs";

/**
 * Mix a Dilution from Measured Volumes, a generic part (stage S19, the colour and absorbance pack, 2026-11-22). It
 * makes one standard of a dilution series: a measured volume of stock and a measured volume of water in a test tube,
 * stoppered and inverted, and its concentration worked out with M1V1 = M2V2.
 *
 * The steps are the first half of Pack 1's transmittance dilution (`public/techniques/transmittance-dilution.json`,
 * which plays in 3D as it is): the receiver and the variable-volume device placed, the stock measured in the cylinder
 * and poured into the tube, water measured in the same cylinder and poured in to the final volume, the stopper seated
 * and the tube inverted about ten times. The original uses the 25 mL cylinder and a filling funnel; this part uses
 * the 10 mL cylinder, which has no funnel seat, because its volumes are 10 mL or less.
 *
 * The numbers are the Micromolar Crystal Violet Dilution Series' (`public/techniques/crystal-violet-micromolar-dilution
 * -series.json`), its 5 micromolar standard: 2 mL of the 25.0 micromolar stock and 8 mL of water, 10. mL in all. That
 * technique measures with two 10 mL graduated pipettes, one for the dye and one for water; Blue #1 Standard Dilutions
 * does the same with one. On the 3D bench a graduated pipette is filled with its pump and delivered to a line (Dilute
 * a Stock Solution), not poured into, so this part keeps the transmittance dilution's cylinder; a pipette version is
 * a follow-up. C18 expected the standards to be presets of Dilute; they are not, because the shipped series mixes
 * measured volumes in test tubes rather than making up a flask to its mark.
 *
 * The concentration is worked out in micromolar from a stock concentration in mol/L, as the series' sources record
 * it (`dilutedConcentrationMicromolar`, src/runtime/calculations.ts): 2.50 x 10^-5 M x 2 mL / 10 mL = 5.0 micromolar.
 *
 * The measuring steps record their volume under the step's `measurementId`, which the runtime reads when the volume
 * contract names none (src/runtime/reducer.ts, measureVolume), so the parts library sees them as results. The final
 * volume is recorded by the dilute step's volume contract, the only place the runtime takes it from, which the
 * library does not read as a result (src/studio3d/experiment/specialise.ts, recordsOf); the part's own calculation
 * reads it, and a later part does not need it.
 *
 * As a part it receives the stock bottle and hands on the tube, still stoppered. When the stock arrives in a flask an
 * earlier part left stoppered (Make a Solution's), the part begins by taking that stopper out (C20), as Dilute a
 * Stock Solution does. Its preset, the composable twin, changes nothing.
 *
 * Since the brass pack (S19, 2026-11-26) the steps are built by `dilutionPart`, which two more parts use: the same
 * dilution worked out in mol/L (`measuredDilutionMolar.mjs`), and a measured portion poured into a tube with no water
 * added (`measuredPortion.mjs`). This module's part is built exactly as before.
 */
const TUBE = "standard-tube-1";
const CYLINDER = "graduated-cylinder-1";
const STOCK = "stock-bottle-1";
const WASH = "wash-bottle-1";
const STOPPER = "tube-stopper-1";
const STOCK_STOPPER = "stock-stopper-1";

const water = (volumeMl) => ({
  ...emptyContents(), kind: "liquid", label: "Deionized water", volumeMl, wetState: "wet", visualState: "clear-liquid",
});

const WASH_STARTS = "the wash bottle starts with 500 mL of water";

/**
 * One variant of the part. `portion` leaves out the water, the stopper, the inversion and the calculation: the
 * measured stock poured into the tube is the part's result. Otherwise `concentration` names the calculation's
 * template, unit and wording.
 */
export const dilutionPart = (variant) => {
  const portion = variant.portion === true;
  const stockSolution = variant.stockSolution;
  const stock = {
    ...emptyContents(),
    kind: stockSolution.kind,
    label: stockSolution.label,
    volumeMl: variant.stockVolumeMl,
    solutes: stockSolution.solutes,
    wetState: "wet",
    visualState: stockSolution.visualState,
  };

  const equipment = [
    item(TUBE, "test-tube", portion ? "Sample tube" : "Standard tube"),
    item(CYLINDER, "graduated-cylinder-10ml", "10 mL graduated cylinder"),
    item(STOCK, "sample-bottle", "{{material.stock}}", stock),
    ...(portion ? [] : [
      item(WASH, "wash-bottle", "Wash bottle", water(500)),
      item(STOPPER, "rubber-stopper-set", "Tube stopper"),
    ]),
  ];

  const measured = [
    action("place-tube", "place", "Place the test tube", {
      equipmentDefinitionId: "test-tube",
      equipmentInstanceId: TUBE,
      location: "workbench",
    }, {
      atomId: "atom.place.select-clean-dry-receiving-vessel",
      interaction: { type: "dragToZone", sourceDefinitionId: "test-tube", stationId: "workbench" },
      roles: { "receiving-vessel": "test-tube" },
      success: "The test tube is on the bench.",
    }),
    action("place-cylinder", "place", "Place the graduated cylinder", {
      equipmentDefinitionId: "graduated-cylinder-10ml",
      equipmentInstanceId: CYLINDER,
      location: "workbench",
    }, {
      atomId: "atom.place.variable-volume-device",
      interaction: { type: "dragToZone", sourceDefinitionId: "graduated-cylinder-10ml", stationId: "workbench" },
      roles: { "variable-volume-measuring-device": "graduated-cylinder-10ml" },
      success: "The graduated cylinder is on the bench.",
    }),
    {
      ...action("measure-stock", "measureVolume", portion ? "Measure the {{word.stock}} in the cylinder" : "Measure the stock in the cylinder", {
        sourceInstanceId: STOCK,
        targetInstanceId: CYLINDER,
        measurementId: "stock-volume",
      }, {
        atomId: "atom.measure.variable-volume",
        interaction: { type: "pourInto", sourceDefinitionId: "sample-bottle", targetDefinitionId: "graduated-cylinder-10ml" },
        roles: { "variable-volume-measuring-device": "graduated-cylinder-10ml", "liquid-source": "sample-bottle" },
        success: portion ? "The {{word.stock}} is measured in the cylinder." : "The stock is measured in the cylinder.",
      }),
      volume: { source: "literal", valueMl: "{{config.stockVolumeMl}}" },
    },
    {
      ...action("transfer-stock", "transfer", portion ? "Pour the measured {{word.stock}} into the test tube" : "Pour the measured stock into the test tube", {
        sourceInstanceId: CYLINDER,
        targetInstanceId: TUBE,
      }, {
        atomId: "atom.transfer.measured-liquid",
        interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder-10ml", targetDefinitionId: "test-tube" },
        roles: { "measured-solvent-source": "graduated-cylinder-10ml", "receiving-vessel": "test-tube" },
        success: portion ? "The measured {{word.stock}} is in the test tube." : "The measured stock is in the test tube.",
      }),
      volume: { source: "measurement", referenceId: "stock-volume" },
    },
  ];
  const diluted = portion ? [] : [
    {
      ...action("measure-water", "measureVolume", "Measure the water in the cylinder", {
        sourceInstanceId: WASH,
        targetInstanceId: CYLINDER,
        measurementId: "water-volume",
      }, {
        atomId: "atom.measure.variable-volume",
        interaction: { type: "pourInto", sourceDefinitionId: "wash-bottle", targetDefinitionId: "graduated-cylinder-10ml" },
        roles: { "variable-volume-measuring-device": "graduated-cylinder-10ml", "liquid-source": "wash-bottle" },
        success: "The water is measured in the cylinder.",
      }),
      volume: { source: "literal", valueMl: "{{config.waterVolumeMl}}" },
    },
    {
      ...action("add-water", "dilute", "Pour the water into the test tube", {
        sourceInstanceId: CYLINDER,
        targetInstanceId: TUBE,
        sourceDefinitionId: "graduated-cylinder-10ml",
        // The standard keeps the stock's look (the fidelity review of S00-S20, H4): without it the runtime draws a
        // dilution clear, and a crystal violet or Blue #1 standard came out colourless. The look is the stock's own,
        // not lighter: no look scales with concentration, and the photometer reads the model, not the look.
        keepVisualState: true,
      }, {
        atomId: "atom.dilute.record-resulting-final-volume",
        interaction: { type: "pourInto", sourceDefinitionId: "graduated-cylinder-10ml", targetDefinitionId: "test-tube" },
        roles: { "measured-solvent-source": "graduated-cylinder-10ml", "receiving-vessel": "test-tube" },
        success: "The dilution is at its final volume.",
      }),
      volume: { source: "literal", valueMl: "{{config.finalVolumeMl}}", outputMeasurementId: "final-volume" },
    },
    action("stopper-tube", "place", "Stopper the test tube", {
      equipmentDefinitionId: "rubber-stopper-set",
      sourceDefinitionId: "rubber-stopper-set",
      targetDefinitionId: "test-tube",
      snapZoneId: "test-tube-stopper-seat",
      enforceInstanceIdentity: true,
      sourceInstanceId: STOPPER,
      targetInstanceId: TUBE,
    }, {
      atomId: "atom.place.stopper-vessel",
      interaction: { type: "snapIntoTarget", sourceDefinitionId: "rubber-stopper-set", targetDefinitionId: "test-tube", snapZoneId: "test-tube-stopper-seat" },
      roles: { "vessel-stopper": "rubber-stopper-set", "final-volume-vessel": "test-tube" },
      success: "The test tube is stoppered.",
    }),
    action("invert-to-mix", "mix", "Invert the test tube to mix", {
      mixOperation: "invert",
      vesselInstanceId: TUBE,
      sourceInstanceId: TUBE,
      vesselDefinitionId: "test-tube",
      inversions: 10,
      tag: "dilution-mixed-by-inversion",
      requiredAttachmentState: "attached",
      attachmentParentDefinitionId: "test-tube",
      attachmentChildDefinitionId: "rubber-stopper-set",
      attachmentSnapZoneId: "test-tube-stopper-seat",
      attachmentParentInstanceId: TUBE,
      attachmentChildInstanceId: STOPPER,
    }, {
      atomId: "atom.mix.invert-stoppered-vessel",
      interaction: { type: "recordNotebook", valueParameter: "tag" },
      roles: { "final-volume-vessel": "test-tube", "vessel-stopper": "rubber-stopper-set" },
      success: "The dilution is mixed.",
    }),
    action("calculate-diluted-concentration", "calculate", "Calculate the diluted concentration", {
      calculationId: "diluted-concentration",
      template: variant.concentration.template,
      unit: variant.concentration.unit,
      stockConcentration: "{{config.stockConcentrationM}}",
      stockVolumeMeasurementId: "stock-volume",
      finalVolumeMeasurementId: "final-volume",
    }, {
      evidence: [],
      interaction: { type: "submitCalculation", valueParameter: "calculationId" },
      success: "The diluted concentration is calculated.",
    }),
  ];
  const actions = [...measured, ...diluted];

  const nodes = [
    node("place-tube", "Place the test tube", `Place a clean, dry {{noun.${TUBE}}} on the bench.`),
    node("place-cylinder", "Place the graduated cylinder", `Place the {{noun.${CYLINDER}}} on the bench.`),
    node("measure-stock", portion ? "Measure the portion" : "Measure the stock",
      portion
        ? `Pour the {{word.stock}} into the {{noun.${CYLINDER}}} up to the {{config.stockVolumeMl}} mL line.`
        : `Pour the {{config.stockConcentrationM}} M {{word.stock}} into the {{noun.${CYLINDER}}} up to the {{config.stockVolumeMl}} mL line.`,
      { measurementId: "stock-volume" }),
    node("transfer-stock", portion ? "Pour in the portion" : "Pour in the stock",
      `Pour all of the measured {{word.stock}} from the {{noun.${CYLINDER}}} into the {{noun.${TUBE}}}.`),
    ...(portion ? [] : [
      node("measure-water", "Measure the water",
        `Measure {{config.waterVolumeMl}} mL of deionized water in the same {{noun.${CYLINDER}}}.`,
        { measurementId: "water-volume" }),
      node("add-water", "Pour in the water",
        `Pour the water into the {{noun.${TUBE}}}, to a total of {{config.finalVolumeMl}} mL.`,
        { measurementId: "final-volume" }),
      node("stopper-tube", "Stopper the test tube", `Twist the rubber stopper gently into the mouth of the {{noun.${TUBE}}}.`),
      node("invert-to-mix", "Invert to mix",
        `Holding the stopper in place, turn the {{noun.${TUBE}}} upside down and back about ten times, so the dilution is uniform.`,
        { notebookTag: "dilution-mixed-by-inversion" }),
      node("calculate-diluted-concentration", "Calculate the diluted concentration", variant.concentration.text),
    ]),
  ];

  // The first step when the stock arrives stoppered (C20): the stopper starts seated in the stock's flask and is set on
  // the bench, as in Dilute a Stock Solution (parts/dilution.mjs) and transmittance-dilution's "Remove the stopper".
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
    id: variant.techniqueId,
    title: variant.title,
    learningGoal: variant.learningGoal,
    equipment,
    actions,
    nodes,
    slots: portion ? [{ id: "stockVolumeMl", valueType: "number", required: true }] : [
      { id: "stockVolumeMl", valueType: "number", required: true },
      { id: "waterVolumeMl", valueType: "number", required: true },
      { id: "finalVolumeMl", valueType: "number", required: true },
      { id: "stockConcentrationM", valueType: "number", required: true },
    ],
    evidenceOutputs: portion ? [{ id: "stock-volume", kind: "measurement", actionId: "measure-stock", referenceId: "stock-volume" }] : [
      { id: "stock-volume", kind: "measurement", actionId: "measure-stock", referenceId: "stock-volume" },
      { id: "water-volume", kind: "measurement", actionId: "measure-water", referenceId: "water-volume" },
      { id: "final-volume", kind: "measurement", actionId: "add-water", referenceId: "final-volume" },
      { id: "diluted-concentration", kind: "calculation", actionId: "calculate-diluted-concentration", referenceId: "diluted-concentration" },
    ],
    successActionId: portion ? "transfer-stock" : "calculate-diluted-concentration",
    tags: variant.tags,
    legacyActionEffects: portion ? [] : [{
      actionId: "calculate-diluted-concentration",
      effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] },
    }],
  });

  const stockJob = {
    itemId: STOCK,
    label: variant.stockJobLabel,
    excludes: [
      printedLabel("distilled-water-bottle", "Distilled water"),
      printedLabel("propanol-bottle", "2-Propanol"),
      ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle", "distilled-water-bottle-2l"),
      // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
      tooSmall("dropper-bottle", 30, "the bottle of stock starts with 40 mL"),
    ],
  };
  const built = partFrom(template, {
    schemaVersion: 1,
    id: variant.partId,
    techniqueId: variant.techniqueId,
    description: variant.description,
    family: "measurement",
    jobs: portion ? [
      { itemId: TUBE, label: "the test tube the portion is poured into" },
      { itemId: CYLINDER, label: "the graduated cylinder the portion is measured in" },
      stockJob,
    ] : [
      { itemId: TUBE, label: "the test tube the standard is mixed in" },
      { itemId: CYLINDER, label: "the graduated cylinder the stock and water are measured in" },
      stockJob,
      {
        itemId: WASH,
        label: "the wash bottle of water",
        excludes: [
          printedLabel("propanol-bottle", "2-Propanol"),
          // The water itself may come in the 2 L bottle of distilled water (S23-models-1).
          ...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle"),
          tooSmall("reagent-bottle", 250, WASH_STARTS),
          tooSmall("sample-bottle", 125, WASH_STARTS),
          tooSmall("volumetric-flask", 100, WASH_STARTS),
          // The 30 mL dropper bottle and 250 mL NaOH bottle (S19, the qualitative pack, 2026-11-25) are too small here.
          tooSmall("dropper-bottle", 30, WASH_STARTS),
          tooSmall("naoh-bottle", 250, WASH_STARTS),
        ],
      },
      { itemId: STOPPER, label: "the test tube's stopper" },
    ],
    words: [{ id: "stock", label: variant.stockWordLabel, defaultValue: variant.stockWord }],
    materials: [
      { id: "stock", label: "the stock solution", type: "contents", accepts: ["solution"], defaultValue: stockSolution, items: [STOCK] },
    ],
    capacity: portion ? [
      { itemId: CYLINDER, slots: ["stockVolumeMl"] },
      { itemId: TUBE, slots: ["stockVolumeMl"] },
    ] : [
      { itemId: CYLINDER, slots: ["stockVolumeMl"] },
      { itemId: CYLINDER, slots: ["waterVolumeMl"] },
      { itemId: TUBE, slots: ["finalVolumeMl"] },
    ],
    values: variant.values,
    settings: portion ? [
      { slot: "stockVolumeMl", label: "Portion measured", unit: "mL", min: 0,
        help: "The line the solution is poured to in the graduated cylinder, all of which goes into the tube; it must fit in the cylinder and the tube." },
    ] : [
      { slot: "stockVolumeMl", label: "Stock measured", unit: "mL", min: 0,
        help: "The line the stock is poured to in the graduated cylinder; it must fit in the cylinder." },
      { slot: "waterVolumeMl", label: "Water measured", unit: "mL", min: 0,
        help: "The line the water is poured to in the same cylinder; it must fit in the cylinder." },
      { slot: "finalVolumeMl", label: "Final volume in the tube", unit: "mL",
        help: "The stock and the water together, which the step names and the calculation divides by. More than 0." },
      { slot: "stockConcentrationM", label: "The stock's concentration", unit: "M", help: variant.concentration.help },
    ],
    needs: [],
    results: portion ? [
      { name: "stock-volume", kind: "measurement", unit: "mL", label: "the portion measured in the cylinder", actionId: "measure-stock" },
    ] : [
      { name: "stock-volume", kind: "measurement", unit: "mL", label: "the stock measured in the cylinder", actionId: "measure-stock" },
      { name: "water-volume", kind: "measurement", unit: "mL", label: "the water measured in the cylinder", actionId: "measure-water" },
      { name: "diluted-concentration", kind: "calculation", unit: variant.concentration.unit, label: variant.concentration.resultLabel,
        actionId: "calculate-diluted-concentration" },
    ],
    handsOn: portion ? { receives: STOCK, passes: TUBE, unstopper } : { receives: STOCK, passes: TUBE, passesStoppered: STOPPER, unstopper },
    presets: [{
      // The composable twin a 3D lab composes: every slot is the experiment's, so it changes nothing.
      id: variant.presetId,
      composable: true,
      choices: {},
    }],
  });
  return { part: built.part, sheet: built.sheet, twins: [applyPreset(built.part, built.sheet, variant.presetId)] };
};

const built = dilutionPart({
  partId: "measured-dilution",
  techniqueId: "measured-dilution-practice",
  presetId: "measured-dilution-3d",
  title: "Mix a Dilution from Measured Volumes",
  learningGoal: "Make one standard of a dilution series: measure stock and water with a graduated cylinder into a test tube, mix it, and work out its concentration.",
  description: "Measure stock and water with a graduated cylinder into a test tube, stopper and invert it to mix, and work out the dilution's concentration.",
  tags: ["technique", "dilution", "absorbance"],
  // 25.0 micromolar crystal violet, 40 mL in a sample bottle, as the shipped dilution series starts with it; the
  // registry's look for crystal violet in solution is "purple-solution" (src/equipment/visualStateRegistry.json). The
  // bottle holds 40 mL x 2.50 x 10^-5 mol/L = 1.00 x 10^-6 mol of dye, so each portion poured carries its share;
  // without an amount the runtime splits nothing and shows "NaN". The amount stays as it is when a teacher changes the
  // concentration setting, which only the steps and the calculation read.
  stockSolution: {
    label: "Crystal violet solution",
    kind: "solution",
    visualState: "purple-solution",
    solutes: [{ id: "crystal-violet", label: "Crystal violet", amount: 0.000001, unit: "mol" }],
  },
  stockVolumeMl: 40,
  stockJobLabel: "the bottle of stock solution",
  stockWordLabel: "the stock, as the steps name it",
  stockWord: "crystal violet solution",
  // The shipped series' 5 micromolar standard (crystal-violet-micromolar-dilution-series.json): 2 mL of stock and
  // 8 mL of water, 10. mL in all, from 25.0 micromolar crystal violet, which is 2.50 x 10^-5 mol/L.
  values: {
    stockVolumeMl: 2,
    waterVolumeMl: 8,
    finalVolumeMl: 10,
    stockConcentrationM: 0.000025,
  },
  concentration: {
    template: "dilutedConcentrationMicromolar",
    // "uM": the unit the runtime records this template under, whatever the step says (src/runtime/reducer.ts).
    unit: "uM",
    text: "Calculate the concentration of the dilution in micromolar from the stock's concentration, the stock volume and the final volume.",
    resultLabel: "the dilution's concentration, in micromolar",
    help: "Named in the measuring step and used in the calculation, in mol/L: 25.0 micromolar is 0.000025 M. More than 0.",
  },
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = built.twins;
