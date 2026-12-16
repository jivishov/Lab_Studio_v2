import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, emptyContents, item, node, technique } from "../common.mjs";
import {
  BLANK_CUVETTE, blankingSettings, blankingSlots, blankingSteps, blankMaterialInput, CRYSTAL_VIOLET_NM, insertCuvette, PHOTOMETER,
  photometerItems, removeCuvette, ZERO_TAG,
} from "./photometerSteps.mjs";

/**
 * Read a Sample's Absorbance, a generic part (stage S19, the colour and absorbance pack, 2026-11-22). It reads one
 * sample on a spectrophotometer already zeroed: 3 mL of the sample poured from its tube into a cuvette, the cuvette
 * put in, the absorbance read off the display and recorded, the cuvette taken out. One copy per sample; the shipped
 * crystal violet calibration reads five, each in a cuvette of its own.
 *
 * The steps are the shipped Crystal Violet Spectrophotometer Calibration's (`public/techniques/crystal-violet
 * -spectrophotometer-calibration.json`), one concentration's: fill the cuvette from the standard's tube with 3 mL,
 * insert it, read the absorbance, record it, remove it. That calibration also has a note step before each fill,
 * the teacher's rule for conditioning, wiping and orienting the cuvette, which is left out here: it asks for no
 * action on the bench and its wording is the teacher's. The actions' parameters, interactions and role bindings are
 * Analyze Transmittance of a Dilution's (`public/techniques/transmittance-dilution.json`), which reads percent
 * transmittance the same way and plays in 3D as it is.
 *
 * The display shows the reading the teacher prepared for the sample (`teacherPreparedReading`, decided 2026-09-25),
 * and the student types what it shows; the entry is not marked against it. The default is the crystal violet
 * calibration's 5 micromolar reading, 0.19, from the "teacher-approved simulator calibration profile" the shipped
 * experiment `public/labs/crystal-violet-rate-law.json` carries; the sample is that standard, 10 mL at 5.0
 * micromolar (the micromolar dilution series), so its tube holds 10 mL x 5.0 x 10^-6 mol/L = 5.0 x 10^-8 mol of dye.
 *
 * The reading needs the spectrophotometer set and zeroed at the same wavelength (src/runtime/reducer.ts). The
 * wavelength is a need, connected to Blank the Spectrophotometer's result; the zero's notebook name is a setting both
 * parts hold (`photometerSteps.mjs`). Played alone, the practice version first plays the blanking steps as stand-ins;
 * the preset an experiment composes drops them and the wavelength setting they alone read. The blank cuvette stays
 * a job in the preset, as Calculate Hardness keeps its stand-ins' bench: an experiment gives it the blanking part's.
 *
 * As a part it receives the sample's tube. When the tube arrives stoppered, as Mix a Dilution from Measured Volumes
 * hands its standard on, the part begins by taking the stopper out (C20), with Analyze Transmittance's own step for
 * that ("Remove the stopper"). It hands nothing on: the next reading takes another tube.
 *
 * Read a Sample's Percent Transmittance (`photometerTransmittance.mjs`, 2026-11-23) is the same part reading percent
 * transmittance instead; `readingPart` below builds both from one set of steps.
 */
const TUBE = "sample-tube-1";
const CUVETTE = "sample-cuvette-1";
const TUBE_STOPPER = "sample-stopper-1";
const STAND_INS = ["place-spectrophotometer", "set-wavelength", "insert-blank", "zero-on-blank", "remove-blank"];

// The first step when the tube arrives stoppered (C20): Analyze Transmittance's "Remove the stopper", the stopper
// starting seated in the tube and set on the bench, as Mix a Dilution's own step does for a flask.
const unstopper = {
  label: "the stopper in the sample's tube",
  stopper: { ...item(TUBE_STOPPER, "rubber-stopper-set", "Sample tube stopper", emptyContents(), "snapZone"), snapZoneId: "test-tube-stopper-seat" },
  action: action("unstopper-tube", "place", `Take the stopper out of the {{noun.${TUBE}}}`, {
    equipmentDefinitionId: "rubber-stopper-set",
    sourceDefinitionId: "rubber-stopper-set",
    location: "workbench",
    requiredAttachmentState: "attached",
    attachmentParentDefinitionId: "test-tube",
    attachmentChildDefinitionId: "rubber-stopper-set",
    attachmentSnapZoneId: "test-tube-stopper-seat",
    attachmentParentInstanceId: TUBE,
    attachmentChildInstanceId: TUBE_STOPPER,
    enforceInstanceIdentity: true,
    sourceInstanceId: TUBE_STOPPER,
  }, {
    atomId: "atom.place.remove-stopper",
    interaction: { type: "dragToZone", sourceDefinitionId: "rubber-stopper-set", stationId: "workbench" },
    roles: { "final-volume-vessel": "test-tube", "vessel-stopper": "rubber-stopper-set" },
    success: "The stopper is out and on the bench.",
  }),
  node: node("unstopper-tube", "Take the stopper out",
    // The tube by its kind, not its label: the label is the sample material's, which an experiment that hands the
    // tube on from a dilution never chooses, so "the 5 micromolar crystal violet" named a tube not on its bench
    // (the fidelity review of 2026-12-14, F1).
    `The {{word.sample}} is in its {{noun.${TUBE}}}, still stoppered. Take the stopper out and set it on the bench before you pour from it.`),
};

/**
 * The steps and sheet shared by the parts that read one sample on a zeroed spectrophotometer: Read a Sample's
 * Absorbance (below) and Read a Sample's Percent Transmittance (`photometerTransmittance.mjs`). They differ only in
 * the quantity read, its wording and setting, the sample they start with and the wavelength played alone; a variant
 * names those, and the steps, hand-ons and preset are the same.
 */
export const readingPart = (variant) => {
  const { reading } = variant;
  const readId = `read-${reading.stepSuffix}`;
  const recordId = `record-${reading.stepSuffix}`;
  const sample = { ...emptyContents(), ...variant.sampleMaterial, volumeMl: 10, wetState: "wet" };
  const blanking = blankingSteps("{{config.wavelengthMeasurementId}}");

  const actions = [
    ...blanking.actions,
    {
      ...action("fill-cuvette", "transfer", "Fill the cuvette with the sample", {
        sourceInstanceId: TUBE,
        targetInstanceId: CUVETTE,
      }, {
        atomId: "atom.transfer.fill-cuvette",
        interaction: { type: "pourInto", sourceDefinitionId: "test-tube", targetDefinitionId: "cuvette" },
        roles: { "sample-source": "test-tube", "photometer-sample-holder": "cuvette" },
        success: "The cuvette holds the sample.",
      }),
      // 3 mL, as the calibration fills each cuvette from its standard's tube.
      volume: { source: "literal", valueMl: 3 },
    },
    insertCuvette("insert-cuvette", CUVETTE, "Put the sample in", "The sample is in the cuvette slot."),
    action(readId, "observe", `Read the ${reading.noun}`, {
      photometerInstanceId: PHOTOMETER,
      cuvetteInstanceId: CUVETTE,
      wavelengthMeasurementId: "{{config.wavelengthMeasurementId}}",
      requiresZeroNotebookTag: "{{config.zeroNotebookTag}}",
      photometerOperation: "read",
      measurementId: reading.measurementId,
      photometricQuantity: reading.quantity,
      teacherPreparedReading: `{{config.${reading.slot}}}`,
      inputMode: "numeric",
      inputRole: "studentResponse",
      inputRequired: true,
      inputLabel: reading.inputLabel,
      inputMin: 0,
      ...(reading.inputMax !== undefined ? { inputMax: reading.inputMax } : {}),
      unit: reading.unit,
    }, {
      atomId: "atom.observe.read-photometer",
      interaction: { type: "readInstrument", sourceDefinitionId: "spectrophotometer", stationId: "spectrophotometer" },
      roles: { "photometer-instrument": "spectrophotometer", "photometer-sample-holder": "cuvette" },
      success: `The ${reading.noun} is read.`,
    }),
    action(recordId, "record", `Record the ${reading.noun}`, {
      measurementId: reading.measurementId,
      unit: reading.unit,
    }, {
      atomId: "atom.record.photometer-reading",
      interaction: { type: "recordNotebook", valueParameter: "measurementId" },
      roles: { "photometer-instrument": "spectrophotometer", "photometer-sample-holder": "cuvette" },
      success: `The ${reading.noun} is in the notebook.`,
    }),
    removeCuvette("remove-cuvette", CUVETTE, "Take the sample out", "The sample cuvette is on the bench."),
  ];

  const nodes = [
    ...blanking.nodes,
    node("fill-cuvette", "Fill the cuvette", `Pour 3 mL of the {{word.sample}} from the {{noun.${TUBE}}} into the {{item.${CUVETTE}}}.`),
    node("insert-cuvette", "Put the sample in", `Put the {{item.${CUVETTE}}} into the {{noun.${PHOTOMETER}}}'s cuvette slot.`),
    node(readId, `Read the ${reading.noun}`, `Read the ${reading.noun} the {{noun.${PHOTOMETER}}} shows for the {{word.sample}}, and enter it.`,
      { measurementId: reading.measurementId }, "observation"),
    node(recordId, `Record the ${reading.noun}`, `Record the ${reading.noun} in your notebook.`, { measurementId: reading.measurementId }, "observation"),
    node("remove-cuvette", "Take the sample out", `Take the {{item.${CUVETTE}}} out of the {{noun.${PHOTOMETER}}} and set it on the bench.`),
  ];

  const template = technique({
    id: variant.techniqueId,
    title: variant.title,
    learningGoal: variant.learningGoal,
    equipment: [
      ...photometerItems(),
      item(TUBE, "test-tube", "{{material.sample}}", sample, "workbench"),
      item(CUVETTE, "cuvette", "Sample cuvette"),
    ],
    actions,
    nodes,
    slots: [
      { id: "wavelengthMeasurementId", valueType: "string", required: true, defaultValue: "wavelength" },
      ...blankingSlots,
      { id: reading.slot, valueType: "number", required: true },
    ],
    evidenceOutputs: [
      { id: "wavelength", kind: "measurement", actionId: "set-wavelength", referenceId: "{{config.wavelengthMeasurementId}}" },
      { id: reading.measurementId, kind: "measurement", actionId: readId, referenceId: reading.measurementId },
    ],
    successActionId: recordId,
    tags: ["technique", "spectrophotometry", reading.tag],
  });

  const built = partFrom(template, {
    schemaVersion: 1,
    id: variant.partId,
    techniqueId: variant.techniqueId,
    description: variant.description,
    family: "spectrophotometry",
    jobs: [
      { itemId: PHOTOMETER, label: "the spectrophotometer, zeroed before" },
      { itemId: BLANK_CUVETTE, label: "the blank cuvette, which only the part played alone uses" },
      { itemId: TUBE, label: "the tube the sample is poured from" },
      { itemId: CUVETTE, label: "the cuvette the sample is read in" },
    ],
    words: [{ id: "sample", label: "the sample, as the steps name it", defaultValue: variant.sampleWord }],
    materials: [
      blankMaterialInput,
      { id: "sample", label: "the sample", type: "contents", accepts: ["solution", "liquid"], defaultValue: variant.sampleMaterial, items: [TUBE] },
    ],
    capacity: [],
    values: { wavelengthNm: variant.wavelengthNm, zeroNotebookTag: ZERO_TAG, [reading.slot]: reading.defaultValue },
    settings: [
      ...blankingSettings.map((setting) => (setting.slot === "wavelengthNm"
        ? { ...setting, help: `Only when the part is played alone; in an experiment Blank the Spectrophotometer sets it. ${setting.help}` }
        : setting)),
      { slot: reading.slot, ...reading.setting },
    ],
    needs: [
      { slot: "wavelengthMeasurementId", kind: "measurement", unit: "nm", label: "the wavelength the spectrophotometer was zeroed at", standIn: "set-wavelength" },
    ],
    results: [
      { name: reading.measurementId, kind: "measurement", unit: reading.unit, label: reading.resultLabel, actionId: readId },
    ],
    handsOn: { receives: TUBE, unstopper },
    presets: [{
      // The composable twin an experiment composes: the reading alone. The blanking stand-ins and the wavelength they
      // alone read go; the wavelength's name, the zero's notebook name and the reading stay.
      id: variant.presetId,
      composable: true,
      choices: { dropSteps: STAND_INS, dropSlots: ["wavelengthNm"] },
    }],
  });
  return { part: built.part, sheet: built.sheet, twins: [applyPreset(built.part, built.sheet, variant.presetId)] };
};

// The 5 micromolar crystal violet standard (crystal-violet-micromolar-dilution-series.json): 10 mL, 5.0 x 10^-8 mol.
const sampleMaterial = {
  label: "5 micromolar crystal violet",
  kind: "solution",
  visualState: "purple-solution",
  solutes: [{ id: "crystal-violet", label: "Crystal violet", amount: 0.00000005, unit: "mol" }],
};

const built = readingPart({
  partId: "photometer-reading",
  techniqueId: "photometer-reading-practice",
  presetId: "photometer-reading-3d",
  title: "Read a Sample's Absorbance",
  learningGoal: "Read one sample's absorbance on a zeroed spectrophotometer and record it.",
  description: "Pour a sample into a cuvette, read its absorbance on the zeroed spectrophotometer, and record it.",
  sampleMaterial,
  sampleWord: "5 micromolar standard",
  wavelengthNm: CRYSTAL_VIOLET_NM,
  reading: {
    stepSuffix: "absorbance",
    noun: "absorbance",
    measurementId: "absorbance",
    quantity: "absorbance",
    unit: "absorbance",
    tag: "absorbance",
    inputLabel: "Absorbance shown by the spectrophotometer",
    slot: "absorbanceReading",
    defaultValue: 0.19,
    resultLabel: "the sample's absorbance",
    setting: { label: "The absorbance the display shows", unit: "absorbance", min: 0,
      help: "What the spectrophotometer shows for this sample once it is zeroed; the student types it in, and the entry is not marked against it. The crystal violet calibration's profile gives 0.19 for the 5 micromolar standard. That profile is the teacher's simulator calibration profile, read at 590 nm, crystal violet's peak: it implies about 3.8 x 10^4 L mol^-1 cm^-1, under half the 87,000 usually quoted there, which keeps every standard at or under 0.95." },
  },
});

/** The part with the sheet's defaults, played alone. */
export default built.part;
export const sheet = built.sheet;
export const twins = built.twins;
