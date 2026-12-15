import { applyPreset, partFrom } from "../../../src/studio3d/experiment/specialise.ts";
import { action, evidenceEffect, item, node, technique, zeroEmptyBalance } from "../common.mjs";

/**
 * Heat and Reweigh a Carbonate Mixture, a generic part (stage S19, the heating pack, 2026-11-22). Before, the
 * practice version (PACK2_ATOMIZATION.md, "Heat and Reweigh"; decisions 9 and 10, the renamed warming step, and the
 * heat-safe pad as the cooling surface) was written for one bench.
 *
 * The student chooses one of the two balances and makes every weighing on it (EX-01), checking first that
 * it reads zero with its pan empty; weighs the empty crucible and lid, taps the planned mass of the issued
 * mixture in and weighs it again, then returns what is left to the "Unused Sample" container (EX-08, S-07);
 * builds the support (ring stand, clay triangle, burner beneath); seats the crucible, sets the lid askew,
 * lights the burner and opens its air collar to a blue flame; warms gently, then heats; turns the burner
 * off, moves the crucible with tongs to the heat-safe pad to cool, and weighs it. A second heating
 * (relit, flame set) checks for constant mass. The product goes to its own labelled container, and the mass
 * loss gives the mixture's composition. The plan approval, the master stock and the replicate bookkeeping
 * stay with the lab (the original technique); this part runs one replicate (decided 2026-10-06 in the
 * Pack 2 fidelity review), and an experiment runs a second replicate as a second copy of the part.
 *
 * Student text that names the mixture's container or the two recovery containers is written with placeholders
 * (`{{noun.x}}`, and `{{label.x}}` where a step quotes a container's label, so a teacher's own label is the one the
 * student reads: the fidelity review of S00-S20, M6, 2026-11-27); with the sheet's defaults it is the text that
 * shipped, except that those steps now quote the labels in full. The calculation is the carbonate's own
 * template (`carbonateMassLossComposition`), so the part takes no formula; it works the composition out for the
 * sample the student weighed (the loaded crucible less the empty one), not the planned mass (M11, 2026-11-27). The
 * mixture is a solid, which the sheet's materials cannot offer, so it has none.
 */
const SEAT = "ring-stand-crucible-seat";
const BAY = "ring-stand-burner-bay";
const VIAL = "working-sample-portion-1";
const UNUSED = "unused-sample-recovery-1";
const PRODUCT = "heated-product-recovery-1";
/**
 * The part, made from a variant: Heat and Reweigh a Carbonate Mixture with none. With `general` it is Heat a Solid to
 * Constant Mass (S24-parts-2, 2026-12-14; gap G6 of the second design batch, `plan/designs/percent-water-in-a-hydrate.md`
 * and `heating-sodium-hydrogen-carbonate.md`): the same run for any solid. The experiment's bench holds the solid, a
 * wording input names it in the steps (`{{word.solid}}`, where the carbonate part says "mixture") and another names
 * what the heating leaves (`{{word.product}}`, the runtime's `productLabel`). It works nothing out: it hands on its
 * four weighings, and the experiment works its answer out from them with Calculate from Earlier Results
 * (`result-calculation-3d`), with the formula the experiment's question needs (percent of water, percent left).
 */
const heatingPart = ({ general = false } = {}) => {
// The solid as the steps name it, and the carbonate part's own words for it.
const solid = general ? "{{word.solid}}" : "mixture";
const mixture = {
  kind: "solid",
  label: "NaHCO3 / Na2CO3 mixture",
  massG: "{{config.issuedMassG}}",
  solutes: [],
  contamination: [],
  wetState: "dry",
  visualState: "powder",
};
const at = (instance, x, y) => ({ ...instance, x, y });

const equipment = [
  at(item("heat-safe-pad-1", "heat-safe-pad", "Heat-safe pad", undefined, "workbench"), 212, 300),
  item("analytical-balance-a", "analytical-balance", "Analytical balance A"),
  item("analytical-balance-b", "analytical-balance", "Analytical balance B"),
  item("crucible-with-lid-1", "crucible-with-lid", "Crucible with lid"),
  item(VIAL, "small-vial", general ? "Sample issued to you" : "Mixture issued to you", mixture),
  item("ring-stand-1", "ring-stand", "Ring stand"),
  item("clay-triangle-1", "clay-triangle", "Clay triangle"),
  item("bunsen-burner-1", "bunsen-burner", "Bunsen burner"),
  item("crucible-tongs-1", "crucible-tongs", "Crucible tongs"),
  item(UNUSED, "beaker-250ml", "Unused Sample — unheated"),
  item(PRODUCT, "beaker-250ml", "Product Made from Heating Samples"),
];

const BURNER = { burnerInstanceId: "bunsen-burner-1", burnerDefinitionId: "bunsen-burner" };
const CRUCIBLE = { crucibleInstanceId: "crucible-with-lid-1", crucibleDefinitionId: "crucible-with-lid" };
const crucibleTo = (id, label, target, zoneId, options, extra = {}) => action(id, "place", label, {
  equipmentDefinitionId: "crucible-with-lid",
  equipmentInstanceId: "crucible-with-lid-1",
  targetDefinitionId: target.definitionId,
  targetInstanceId: target.instanceId,
  location: "snapZone",
  snapZoneId: zoneId,
  moveFromHolder: true,
  ...extra,
}, options);
const BALANCE = { definitionId: "analytical-balance", instanceId: "analytical-balance-a" };
const STAND = { definitionId: "ring-stand", instanceId: "ring-stand-1" };
const PAD = { definitionId: "heat-safe-pad", instanceId: "heat-safe-pad-1" };

const bench = (id, operation, atomId, label, parameters, roles, success, verb = "observe") => action(id, verb, label,
  { benchOperation: operation, ...parameters, tag: `${id}-done` },
  { atomId, evidence: [verb, "notebook"], interaction: { type: "recordNotebook", valueParameter: "note" }, roles, success });
const light = (id) => bench(id, "light-burner", "atom.control.light-burner", "Light the burner", { ...BURNER, ...CRUCIBLE },
  { "thermal-heating-instrument": "bunsen-burner", "weighed-vessel": "crucible-with-lid" }, "The burner is lit: a yellow flame.");
const setFlame = (id) => bench(id, "set-flame", "atom.control.set-burner-flame", "Open the air collar to a blue flame", { ...BURNER },
  { "thermal-heating-instrument": "bunsen-burner" }, "The flame is blue, with an inner cone.");
const heat = (id, label, minutes, intensity, extra, success) => bench(id, "heat-crucible", "atom.heat.crucible-over-burner", label,
  { sourceDefinitionId: "crucible-with-lid", targetDefinitionId: "bunsen-burner", ...BURNER, ...CRUCIBLE, burnerBayZoneId: BAY, crucibleSeatZoneId: SEAT, heatMinutes: minutes, heatIntensity: intensity, ...extra },
  { "thermal-heating-instrument": "bunsen-burner", "weighed-vessel": "crucible-with-lid", "thermal-support": "ring-stand" }, success, "heat");
const turnOff = (id) => bench(id, "turn-off-burner", "atom.control.turn-off-burner", "Turn off the burner", { ...BURNER, ...CRUCIBLE },
  { "thermal-heating-instrument": "bunsen-burner" }, "The gas is off.");
const toPad = (id) => crucibleTo(id, "Move the crucible with tongs onto the pad", PAD, "heat-safe-pad-surface", {
  atomId: "atom.place.hot-assembly-onto-pad",
  roles: { "dried-assembly": "crucible-with-lid", "cooling-surface": "heat-safe-pad", "cooling-tool": "crucible-tongs" },
  success: "The hot crucible is on the pad.",
}, { handledWithDefinitionId: "crucible-tongs", requireBurnerOffInstanceId: "bunsen-burner-1" });
const cool = (id) => action(id, "cool", "Let it cool", {
  benchOperation: "cool-on-pad",
  sourceDefinitionId: "crucible-with-lid",
  targetDefinitionId: "heat-safe-pad",
  vesselInstanceId: "crucible-with-lid-1",
  padInstanceId: "heat-safe-pad-1",
  coolMinutes: 10,
  cooledTemperatureC: 25,
  tag: `${id}-done`,
}, {
  atomId: "atom.cool.on-heat-safe-pad",
  interaction: { type: "recordNotebook", valueParameter: "note" },
  roles: { "dried-assembly": "crucible-with-lid", "cooling-surface": "heat-safe-pad" },
  success: "It is cool enough to weigh.",
});
// Every weighing is made on balance A (EX-01): balance B, a free move away on the tray, is refused.
const onBalance = (id, label, extra = {}) => crucibleTo(id, label, BALANCE, "analytical-balance-pan", {
  atomId: "atom.place.weighed-vessel", roles: { "weighed-vessel": "crucible-with-lid" }, success: "The crucible is on the pan.",
}, {
  requireNamedTarget: true,
  namedTargetMessage: "Every weighing in this run is made on balance A.",
  namedTargetRecovery: "Put the crucible on balance A's pan: two balances never read exactly alike.",
  ...extra,
});
const read = (id, label, inputLabel, measurementId, extra = {}) => ({
  ...action(id, "weigh", label, {
    sourceDefinitionId: "crucible-with-lid",
    sourceInstanceId: "crucible-with-lid-1",
    targetDefinitionId: "analytical-balance",
    targetInstanceId: "analytical-balance-a",
    instrumentDefinitionId: "analytical-balance",
    maxSafeTemperatureC: 40,
    inputMode: "numeric",
    inputRole: "studentResponse",
    inputLabel,
    inputMin: 0,
    inputMinExclusive: true,
    // The analytical balance reads to 0.1 mg, as Pack 2's other weighings do (the fidelity review of S00-S20, 2026-11-27).
    inputStep: 0.0001,
    inputRequired: true,
    unit: "g",
    ...extra,
  }, { atomId: "atom.weigh.vessel-supported-balance-display", roles: { "balance-instrument": "analytical-balance", "weighed-vessel": "crucible-with-lid" },
    success: "Reading taken." }),
  mass: { source: "action-input", outputMeasurementId: measurementId, continuity: { version: 1, quantityKind: "balance-display", measuredSupportInstanceId: "crucible-with-lid-1" } },
});
const record = (id, label, measurementId, measurementLabel) => action(id, "record", label, {
  measurementId, label: measurementLabel, unit: "g", copyExistingMeasurementOnly: true,
}, { evidence: ["record", "notebook"], success: "Mass recorded.", interaction: { type: "recordNotebook", valueParameter: "measurementId" } });
const onTriangle = (id, label, extra = {}) => crucibleTo(id, label, STAND, SEAT, {
  atomId: "atom.place.thermal-crucible-assembly", roles: { "weighed-vessel": "crucible-with-lid", "thermal-support": "ring-stand" },
  success: "The crucible stands in the clay triangle.",
}, extra);

const [zeroAction, zeroNode] = zeroEmptyBalance("zero-balance", "analytical-balance-a", 4);

const actions = [
  action("place-balance", "place", "Put balance A on the bench", {
    equipmentDefinitionId: "analytical-balance",
    equipmentInstanceId: "analytical-balance-a",
    location: "workbench",
  }, { atomId: "atom.place.balance-instrument", roles: { "balance-instrument": "analytical-balance" },
    success: "Balance A is on the bench; every weighing in this run is made on it." }),
  zeroAction,
  onBalance("crucible-on-balance", "Put the crucible and lid on the balance pan", { supportEmptyMassG: "{{config.crucibleMassG}}" }),
  read("read-empty-crucible", "Read the empty crucible and lid mass", "Balance display for the empty crucible and lid (g)", "empty-crucible-mass"),
  record("record-empty-crucible", "Record the empty crucible and lid mass", "empty-crucible-mass", "Empty crucible and lid"),
  { ...action("add-sample", "transfer", `Tap the ${solid} into the crucible`, {
    sourceDefinitionId: "small-vial",
    sourceInstanceId: VIAL,
    targetDefinitionId: "crucible-with-lid",
    targetInstanceId: "crucible-with-lid-1",
    massG: "{{config.sampleMassG}}",
    massIsPlanTargetNotMeasurement: true,
    targetLabel: general ? "Crucible containing the {{word.solid}}" : "Crucible containing the carbonate mixture",
    // The general part leaves the look to the runtime, which gives the crucible the sample's own look (gap G11,
    // answers of 2026-12-15: the hydrate stays blue in the crucible until it is heated); the carbonate part keeps
    // its powder.
    ...(general ? {} : { visualState: "powder" }),
  }, { atomId: "atom.transfer.solid-portion", roles: { "solid-reagent-source": "small-vial", "receiving-vessel": "crucible-with-lid" },
    interaction: { type: "pourInto", sourceDefinitionId: "small-vial", targetDefinitionId: "crucible-with-lid" },
    success: `The ${solid} is in the crucible.` }),
  solidTransfer: { mode: "measured-portion", destinationRepresentation: "physical" } },
  read("read-loaded-crucible", "Read the loaded crucible and lid mass", `Balance display for the crucible, lid and ${solid} (g)`, "loaded-crucible-mass"),
  record("record-loaded-crucible", "Record the loaded crucible and lid mass", "loaded-crucible-mass", `Crucible, lid and ${solid}`),
  // EX-08 and S-07: the unheated mixture left over has a labelled container of its own, never the product's.
  { ...action("return-unused-mixture", "transfer", `Return the rest to its labelled {{noun.${UNUSED}}}`, {
    sourceInstanceId: VIAL,
    sourceDefinitionId: "small-vial",
    targetInstanceId: UNUSED,
    targetDefinitionId: "beaker-250ml",
    targetLabel: "Unused Sample — unheated",
  }, { atomId: "atom.transfer.unheated-mixture-to-labeled-recovery", roles: { "solid-reagent-source": "small-vial", "recovery-vessel": "beaker-250ml" },
    interaction: { type: "pourInto", sourceDefinitionId: "small-vial", targetDefinitionId: "beaker-250ml" },
    success: `The unheated ${solid} left over is in its labelled {{noun.${UNUSED}}}.` }),
  solidTransfer: { mode: "whole-remaining", destinationRepresentation: "physical", requireNonEmptySource: false } },
  action("place-ring-stand", "place", "Stand the ring stand on the bench", {
    equipmentDefinitionId: "ring-stand", equipmentInstanceId: "ring-stand-1", location: "workbench",
  }, { atomId: "atom.place.thermal-support", roles: { "thermal-support": "ring-stand" }, success: "The ring stand is on the bench." }),
  action("seat-triangle", "place", "Seat the clay triangle on the ring", {
    equipmentDefinitionId: "clay-triangle",
    equipmentInstanceId: "clay-triangle-1",
    targetDefinitionId: "ring-stand",
    targetInstanceId: "ring-stand-1",
    location: "snapZone",
    snapZoneId: "ring-stand-clay-triangle-seat",
  }, { atomId: "atom.place.thermal-support", roles: { "thermal-support": "clay-triangle" }, success: "The triangle rests on the ring." }),
  action("place-burner", "place", "Stand the burner beneath the ring", {
    equipmentDefinitionId: "bunsen-burner",
    equipmentInstanceId: "bunsen-burner-1",
    targetDefinitionId: "ring-stand",
    targetInstanceId: "ring-stand-1",
    location: "snapZone",
    snapZoneId: BAY,
  }, { atomId: "atom.place.thermal-heating-instrument", roles: { "thermal-heating-instrument": "bunsen-burner" },
    interaction: { type: "snapIntoTarget", sourceDefinitionId: "bunsen-burner", targetDefinitionId: "ring-stand" },
    success: "The burner stands under the ring." }),
  onTriangle("crucible-on-triangle", "Set the crucible in the clay triangle"),
  bench("set-lid-askew", "set-crucible-lid", "atom.observe.set-crucible-lid-askew", "Set the lid askew", { ...CRUCIBLE, crucibleSeatZoneId: SEAT },
    { "weighed-vessel": "crucible-with-lid", "thermal-support": "ring-stand" }, "The lid is askew; the gap is open."),
  light("light-burner-1"),
  setFlame("set-flame-1"),
  heat("warm-gently", `Warm the ${solid} gently with the lid askew`, "{{config.warmMinutes}}", "gentle", {}, `The ${solid} is warm.`),
  // The general part names what the heating leaves (the runtime's `productLabel`), and the substance it is
  // (`residueSoluteId` and `residueSoluteLabel`, the runtime's heated-residue settings approved by Emil on 2026-12-15),
  // so the crucible's record holds that substance alone; the carbonate part leaves the runtime's own name, "Sodium
  // carbonate residue", and its own list.
  heat("heat-mixture", `Heat the ${solid}`, "{{config.heatingMinutes}}", "{{config.heatingIntensity}}",
    { residueMassG: "{{config.residueMassG}}",
      ...(general ? { productLabel: "{{word.product}}", residueSoluteId: "{{word.residueId}}", residueSoluteLabel: "{{word.residue}}" } : {}) },
    "The first heating is done."),
  turnOff("turn-off-1"),
  toPad("first-to-pad"),
  cool("cool-1"),
  onBalance("first-on-balance", "Put the crucible on the balance pan", { refuseHotByHand: true }),
  read("read-first-cycle", "Read the first cooled mass", "Balance display after the first heating (g)", "cooled-cycle-mass"),
  record("record-first-cycle", "Record the first cooled mass", "cooled-cycle-mass", "Crucible, lid and residue after the first heating"),
  onTriangle("crucible-back-on-triangle", "Set the crucible back in the clay triangle"),
  light("light-burner-2"),
  setFlame("set-flame-2"),
  // The second heating sets no mass (M11 of the fidelity review of S00–S20, 2026-11-27): the residue is what the
  // first heating left, so the second cooled weighing reads the bench as it is. When it agrees with the first, the
  // mass is constant because nothing more was lost, not because the same value was set twice.
  heat("heat-again", "Heat it again", "{{config.heatingMinutes}}", "{{config.heatingIntensity}}", {},
    "The second heating is done."),
  turnOff("turn-off-2"),
  toPad("second-to-pad"),
  cool("cool-2"),
  onBalance("second-on-balance", "Put the crucible on the balance pan", { refuseHotByHand: true }),
  read("read-final", "Read the second cooled mass", "Balance display after the second heating (g)", "final-cooled-crucible-mass"),
  record("record-final", "Record the constant final mass", "final-cooled-crucible-mass", "Crucible, lid and residue at constant mass"),
  action("recover-product", "transfer", `Tip the product into its labelled {{noun.${PRODUCT}}}`, {
    sourceInstanceId: "crucible-with-lid-1",
    sourceDefinitionId: "crucible-with-lid",
    targetInstanceId: PRODUCT,
    targetDefinitionId: "beaker-250ml",
    targetLabel: "Product Made from Heating Samples",
    massG: "{{config.residueMassG}}",
    massIsPlanTargetNotMeasurement: true,
  }, { atomId: "atom.transfer.heated-product-to-labeled-recovery", roles: { "weighed-vessel": "crucible-with-lid", "recovery-vessel": "beaker-250ml" },
    interaction: { type: "pourInto", sourceDefinitionId: "crucible-with-lid", targetDefinitionId: "beaker-250ml" },
    success: `The product is in its labelled {{noun.${PRODUCT}}}.` }),
  // The general part works nothing out: the experiment's own calculation reads its weighings.
  ...(general ? [] : [action("calculate-composition", "calculate", "Work out the mixture's composition", {
    calculationId: "composition-analysis",
    template: "carbonateMassLossComposition",
    // The sample mass is the one weighed, the loaded crucible less the empty one, not the planned one (M11 of the
    // fidelity review of S00–S20; the shared reducer's opt-in `sampleMassFrom`, approved 2026-11-27).
    sampleMassFrom: "weighings",
    emptyMassMeasurementId: "empty-crucible-mass",
    initialMassMeasurementId: "loaded-crucible-mass",
    finalMassMeasurementId: "final-cooled-crucible-mass",
    tolerance: 0.002,
    reactionEquation: "2 NaHCO3(s) -> Na2CO3(s) + CO2(g) + H2O(g)",
  }, { evidence: ["calculate"], success: "Composition worked out." })]),
];

const nodes = [
  node("place-balance", "Choose a balance", "Put balance A on the bench and make every weighing in this run on it: two balances never read exactly alike."),
  zeroNode,
  node("crucible-on-balance", "Put the crucible on the balance", "Put the clean, dry, cool crucible with its lid on balance A's pan."),
  node("read-empty-crucible", "Read its mass", "Read the balance and enter the empty crucible and lid's mass.", { measurementId: "empty-crucible-mass" }),
  node("record-empty-crucible", "Record the mass", "Record the empty crucible and lid's mass in your notebook.", { measurementId: "empty-crucible-mass" }),
  node("add-sample", `Add the ${solid}`, `With the crucible on the pan, tap about {{config.sampleMassG}} g of the ${solid} from its {{noun.${VIAL}}} into the crucible.`),
  node("read-loaded-crucible", "Read the loaded mass", `Read the balance and enter the crucible, lid and ${solid}'s mass.`, { measurementId: "loaded-crucible-mass" }),
  node("record-loaded-crucible", "Record the loaded mass", "Record the loaded mass in your notebook.", { measurementId: "loaded-crucible-mass" }),
  // With two recovery containers of different kinds, the plural names the first's kind.
  node("return-unused-mixture", `Return the unused ${solid}`,
    `Tip what is left in the {{noun.${VIAL}}} into the {{noun.${UNUSED}}} labelled "{{label.${UNUSED}}}". Unheated ${solid} and heated product go to separate labelled {{noun.${UNUSED}}}s.`),
  node("place-ring-stand", "Stand the ring stand", "Stand the ring stand on the bench."),
  node("seat-triangle", "Seat the clay triangle", "Rest the clay triangle on the iron ring."),
  node("place-burner", "Place the burner", "Stand the Bunsen burner on the base beneath the ring."),
  node("crucible-on-triangle", "Set the crucible on the support", "Take the crucible off the balance and stand it in the clay triangle."),
  node("set-lid-askew", "Set the lid askew", "Set the lid askew, leaving a gap. Never heat a fully covered crucible.", { notebookTag: "set-lid-askew-done" }),
  node("light-burner-1", "Light the burner", "Close the air collar almost fully, turn on the gas, and light it with the striker at the top of the barrel.", { notebookTag: "light-burner-1-done" }),
  node("set-flame-1", "Set the flame", "Open the air collar until the flame is blue, with an inner cone.", { notebookTag: "set-flame-1-done" }),
  node("warm-gently", `Warm the ${solid} gently with the lid askew`, "Warm the crucible gently first.", { notebookTag: "warm-gently-done" }),
  node("heat-mixture", `Heat the ${solid}`, "Heat the crucible for the set time.", { notebookTag: "heat-mixture-done" }),
  node("turn-off-1", "Turn off the burner", "Turn the gas off before you move the crucible.", { notebookTag: "turn-off-1-done" }),
  node("first-to-pad", "Move it with tongs", "Lift the hot crucible with the crucible tongs onto the heat-safe pad."),
  node("cool-1", "Let it cool", "Leave it on the pad until it is cool enough to weigh.", { notebookTag: "cool-1-done" }),
  node("first-on-balance", "Put it on the balance", "Put the cool crucible on balance A's pan."),
  node("read-first-cycle", "Read the cooled mass", "Read the balance and enter the mass.", { measurementId: "cooled-cycle-mass" }),
  node("record-first-cycle", "Record the cooled mass", "Record the mass in your notebook.", { measurementId: "cooled-cycle-mass" }),
  node("crucible-back-on-triangle", "Set it back on the support", "Stand the crucible back in the clay triangle, the lid still askew."),
  node("light-burner-2", "Light the burner", "Light the burner again, the air collar almost closed.", { notebookTag: "light-burner-2-done" }),
  node("set-flame-2", "Set the flame", "Open the air collar to a blue flame.", { notebookTag: "set-flame-2-done" }),
  node("heat-again", "Heat it again", "Heat the crucible again for the same time.", { notebookTag: "heat-again-done" }),
  node("turn-off-2", "Turn off the burner", "Turn the gas off.", { notebookTag: "turn-off-2-done" }),
  node("second-to-pad", "Move it with tongs", "Lift the crucible with the tongs onto the heat-safe pad."),
  node("cool-2", "Let it cool", "Leave it on the pad until it is cool enough to weigh.", { notebookTag: "cool-2-done" }),
  node("second-on-balance", "Put it on the balance", "Put the cool crucible on balance A's pan."),
  node("read-final", "Read the mass again", "Read the balance and enter the mass, then compare it with the first cooled mass. When the two agree, the mass is constant.", { measurementId: "final-cooled-crucible-mass" }),
  node("record-final", "Record the final mass", "Record the constant final mass in your notebook.", { measurementId: "final-cooled-crucible-mass" }),
  node("recover-product", "Recover the product", `Tip the cool product into the {{noun.${PRODUCT}}} labelled "{{label.${PRODUCT}}}".`),
  ...(general ? [] : [node("calculate-composition", "Work out the composition",
    "From the mass lost, work out the masses of sodium hydrogen carbonate and sodium carbonate in the mixture.", { calculationId: "composition-analysis" }, "calculation")]),
];

const template = technique({
  id: general ? "heat-to-constant-mass-practice" : "thermal-decomposition-mass-loss-practice",
  title: general ? "Heat a Solid to Constant Mass" : "Heat and Reweigh a Carbonate Mixture",
  learningGoal: general
    ? "Heat a weighed solid in a vented crucible over a Bunsen flame, then cool and reweigh it until its mass is constant."
    : "Heat a carbonate mixture in a vented crucible over a Bunsen flame, cool and reweigh it to constant mass, and find its composition from the mass lost.",
  equipment,
  actions,
  nodes,
  slots: [
    { id: "crucibleMassG", valueType: "number", required: true, defaultValue: 25 },
    { id: "issuedMassG", valueType: "number", required: true, defaultValue: 2.5 },
    { id: "sampleMassG", valueType: "number", required: true, defaultValue: 2 },
    { id: "residueMassG", valueType: "number", required: true, defaultValue: 1.557 },
    { id: "warmMinutes", valueType: "number", required: true, defaultValue: 2 },
    { id: "heatingMinutes", valueType: "number", required: true, defaultValue: 10 },
    { id: "heatingIntensity", valueType: "string", required: true, defaultValue: "strong", allowedValues: ["moderate", "strong"] },
  ],
  evidenceOutputs: [
    { id: "empty-crucible-mass", kind: "measurement", actionId: "read-empty-crucible", referenceId: "empty-crucible-mass" },
    { id: "loaded-crucible-mass", kind: "measurement", actionId: "read-loaded-crucible", referenceId: "loaded-crucible-mass" },
    ...(general ? [{ id: "cooled-cycle-mass", kind: "measurement", actionId: "read-first-cycle", referenceId: "cooled-cycle-mass" }] : []),
    { id: "final-cooled-crucible-mass", kind: "measurement", actionId: "read-final", referenceId: "final-cooled-crucible-mass" },
    ...(general ? [] : [{ id: "composition-analysis", kind: "calculation", actionId: "calculate-composition", referenceId: "composition-analysis" }]),
  ],
  successActionId: "read-final",
  tags: ["thermal-decomposition", "constant-mass", "gravimetry"],
  legacyActionEffects: [evidenceEffect("record-empty-crucible"), evidenceEffect("record-loaded-crucible"), evidenceEffect("record-first-cycle"),
    evidenceEffect("record-final"),
    ...(general ? [] : [{ actionId: "calculate-composition", effect: { classes: ["calculation-analysis"], targets: [{ domain: "analysis" }, { domain: "evidence" }] } }])],
});

// The unheated mixture and the product are kept for reuse (EX-08, S-07), so neither goes into a container for waste.
const NOT_WASTE = { kind: "waste-beaker", reason: "A waste beaker holds what is thrown away; this container keeps material for reuse." };
// S19 pack 5 (2026-11-24): the filter flask's model made it a choice; its open side arm leaves it no container to keep a solid in.
const NOT_FILTER_FLASK = { kind: "side-arm-filter-flask", reason: "A filter flask's side arm stays open; it is not a container to keep a solid in." };

return partFrom(template, {
  schemaVersion: 1,
  id: general ? "heat-to-constant-mass" : "thermal-decomposition",
  techniqueId: template.id,
  description: general
    ? "Heat any weighed solid over a blue flame, lid askew, then cool and reweigh it to constant mass; it hands on its weighings."
    : "Heat a carbonate mixture over a blue flame, lid askew, then cool and reweigh it to constant mass.",
  family: "thermal-decomposition",
  jobs: [
    { itemId: "heat-safe-pad-1", label: "the pad the hot crucible cools on" },
    { itemId: "analytical-balance-a", label: "the balance every weighing is made on" },
    { itemId: "analytical-balance-b", label: "the second balance, which the student leaves alone" },
    { itemId: "crucible-with-lid-1", label: `the crucible and lid the ${general ? "solid" : "mixture"} is heated in` },
    { itemId: VIAL, label: `the container of ${general ? "solid" : "mixture"} issued to the student` },
    { itemId: "ring-stand-1", label: "the ring stand that holds the crucible over the flame" },
    { itemId: "clay-triangle-1", label: "the clay triangle the crucible stands in" },
    { itemId: "bunsen-burner-1", label: "the burner" },
    { itemId: "crucible-tongs-1", label: "the tongs for the hot crucible" },
    { itemId: UNUSED, label: `the labelled container for the unheated ${general ? "solid" : "mixture"} left over`, excludes: [NOT_WASTE, NOT_FILTER_FLASK] },
    { itemId: PRODUCT, label: "the labelled container for the heated product", excludes: [NOT_WASTE, NOT_FILTER_FLASK] },
  ],
  words: general ? [
    { id: "solid", label: "the solid heated, as the steps name it (\"the hydrate\")", defaultValue: "carbonate mixture" },
    { id: "product", label: "what the crucible holds once heated, as its label names it", defaultValue: "Sodium carbonate residue" },
    // The substance the residue is, for the crucible's record (not shown to the student): the chemistry table's id
    // (`src/studio3d/chemistry/substances.json`) and its name. The defaults are the carbonate mixture's product.
    { id: "residueId", label: "the substance the heating leaves, by its id in the chemistry table (\"copper-sulfate\")", defaultValue: "sodium-carbonate" },
    { id: "residue", label: "the substance the heating leaves, by name (\"Copper(II) sulfate\")", defaultValue: "Sodium carbonate" },
  ] : [],
  // The mixture is a solid; a sheet's materials offer liquids and solutions only. The experiment's bench holds the
  // general part's solid.
  materials: [],
  capacity: [],
  // Every setting has a default in the technique file.
  values: {},
  // The defaults are the ones confirmed on 2026-10-06 (DECISIONS.md, "Pack 2 interpretations"). The source names no
  // range for any of them and no experiment fills them yet, so none has limits.
  settings: [
    { slot: "crucibleMassG", label: "Empty crucible and lid's mass", unit: "g",
      help: "What the balance shows for the clean, dry, cool crucible with its lid." },
    { slot: "issuedMassG", label: general ? "Solid issued (the model's value)" : "Mixture issued (the model's value)", unit: "g",
      help: `Only when the part is played alone: the ${general ? "solid" : "mixture"} the container starts with. The planned sample must not be more.` },
    { slot: "sampleMassG", label: "Planned sample mass", unit: "g",
      help: general
        ? "About this much solid is tapped into the crucible; the student's own weighings are what any calculation reads."
        : "About this much mixture is tapped into the crucible; the composition is worked out for the mass the student weighs." },
    { slot: "residueMassG", label: "Residue after heating (the model's value)", unit: "g",
      help: general
        ? "What the sample weighs once heating has driven off all it loses; both cooled weighings show it. Work it out from the planned sample and the equation. The default, 1.557 g from 2.000 g, is the carbonate part's mixture of 60 % sodium hydrogen carbonate."
        : "What the sample leaves once its sodium hydrogen carbonate has decomposed. 1.557 g from 2.000 g is a mixture of 60 % sodium hydrogen carbonate." },
    { slot: "warmMinutes", label: "Gentle warming", unit: "min", help: "How long the crucible is warmed gently, lid askew, before the heating." },
    { slot: "heatingMinutes", label: "Each heating", unit: "min", help: "The two heatings last the same time." },
    { slot: "heatingIntensity", label: "Heating strength", help: "Moderate or strong; only a strong heating makes the crucible glow." },
  ],
  needs: [],
  // The calculation's record is the mass lost, in grams (`carbonateMassLossComposition`); its other results are the
  // two carbonates' masses and percentages.
  results: [
    { name: "empty-crucible-mass", kind: "measurement", unit: "g", label: "the empty crucible and lid's mass", actionId: "read-empty-crucible" },
    { name: "loaded-crucible-mass", kind: "measurement", unit: "g", label: `the crucible, lid and ${general ? "solid" : "mixture"}'s mass`, actionId: "read-loaded-crucible" },
    ...(general ? [{ name: "cooled-cycle-mass", kind: "measurement", unit: "g", label: "the crucible, lid and residue's mass after the first heating", actionId: "read-first-cycle" }] : []),
    { name: "final-cooled-crucible-mass", kind: "measurement", unit: "g", label: "the crucible, lid and residue's mass at constant mass", actionId: "read-final" },
    ...(general ? [] : [{ name: "composition-analysis", kind: "calculation", unit: "g", label: "the mass lost on heating, with the mixture's composition", actionId: "calculate-composition" }]),
  ],
  handsOn: { receives: VIAL, passes: PRODUCT },
  presets: [{
    // The composable twin a 3D lab composes: it drops the issued mass, which only fills the practice bench; the
    // lab's bench holds the mixture. One copy is one replicate.
    id: general ? "heat-to-constant-mass-3d" : "thermal-decomposition-mass-loss-3d",
    composable: true,
    choices: { dropSlots: ["issuedMassG"] },
  }],
});
};

/** Heat a Solid to Constant Mass (S24-parts-2), made by `heatToConstantMass.mjs`. */
export const heatToConstantMassPart = () => heatingPart({ general: true });

const built = heatingPart();

/** The practice version: the part with the sheet's defaults. */
export default built.part;
export const sheet = built.sheet;
export const twin = applyPreset(built.part, built.sheet, "thermal-decomposition-mass-loss-3d");
