import { describe, expect, it } from "vitest";
import type { TitrationModelDefinition } from "../../domain/types";
import { shelfDealtLongestFirst } from "../adapters/shelfSpots";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import type { DocumentLabStep, ExperimentDocument } from "../experiment/document";
import type { PartContentsMaterial } from "../experiment/partSheet";
import {
  addStepGroup, blankExperiment, setContentsMaterial, setExperimentInfo, setWord, writeBenchItem,
} from "../studio/experiment/experimentEdits";
import { builtOf, errors, evidence as saved, library, studioSession } from "./support/experimentLibrary";
import { readPublic } from "./support/publicFiles";
import { leftIn, readings, results } from "./support/runState";

/**
 * How Much Acid Is in Fruit Juice and Soft Drinks? (stage S19, the titration pack, 2026-11-24): the pack's parts on
 * one bench, as the shipped fruit juice titration runs them (`public/labs/beverage-acidity.json`): drops of base
 * counted to the indicator's colour change in a strong and then a weak practice acid, the investigation planned and
 * approved, the burette prepared with 0.10 M NaOH, then each of the two assigned beverages titrated twice with the pH
 * read after every addition, and the class's data and the postlab reasoning written up. The experiment's words,
 * safety notes, bottles, planning and postlab questions and chemistry are that lab's; its own description is the
 * pack's. All four of the lab's learning goals are kept.
 *
 * It is put together here with the Studio's own controls, as a teacher would, and saved in the evidence folder. Two
 * things the Studio cannot do are done by hand (`byHand` below): choose which titration chemistry a part uses (the
 * acetic acid practice and the two beverage B trials are bound to the lab's own), and write the automatic player's
 * answers to the questions the student answers in words.
 *
 * Left out, as in the acid-base titration: the teacher's approval of the whole setup before the first step (the
 * teacher sets the experiment up), and the bench items no step uses (the test-tube rack, the second indicator, the
 * 0.25 M NaOH, the pipette pump, the pH paper and the stirring rod; C23). The teacher's approval of the plan is a
 * teacher's check, which the teacher confirms rather than types. And two of the lab's items are shared (C26,
 * 2026-11-24): one bottle of its 0.10 M NaOH serves the practices and the burette, where the lab has two of the same
 * base, and the practices share one test tube, which the HCl practice empties and rinses at its end. With both, the
 * bench fits on the 3D shelf, whose two tiers deal their items longest first when the teacher's order would overfill
 * one (`shelfSpots.ts`).
 */
const SAVED = "S19_fruit_juice_titration.experiment.json";
const evidence = () => saved(SAVED);

interface ShippedLab {
  title: string;
  audience: string;
  learningGoals: string[];
  safetyNotes: string[];
  titrationModels: TitrationModelDefinition[];
  initialState: { equipment: Array<{ id: string; definitionId: string; label: string; contents: { label?: string; volumeMl?: number; concentration?: unknown } }> };
}
const shippedLab = async () => (await readPublic("labs", "beverage-acidity.json")) as ShippedLab;

interface ShippedTechnique {
  actions: Array<{ id: string; label: string; parameters: Record<string, unknown> }>;
  process: { nodes: Array<{ id: string; description: string }> };
}
const shippedTechnique = async () => (await readPublic("techniques", "beverage-ph-volume-titration.json")) as ShippedTechnique;

/** The shipped questions the student answers in words, in their order, before the trials and after them. */
const PLANNING = ["submit-research-question-hypothesis", "submit-variables-equipment-plan", "record-three-safety-precautions",
  "submit-acid-models-indicator-justification"];
const APPROVAL = "record-teacher-approval";
const WRAP_UP = ["compare-class-data-with-provenance", "submit-postlab-reasoning"];

/** What the automatic player writes where the student answers in words, by compiled step. */
const ANSWERS: Record<string, string> = {
  "drop-count-practice--indicator-choice": "Phenolphthalein, a few drops, as the teacher approved.",
  "drop-count-practice-2--indicator-choice": "Phenolphthalein: a weak acid with a strong base reaches equivalence above pH 7, where phenolphthalein turns pink.",
  "submit-research-question-hypothesis": "Which beverage, A or B, holds more acid per millilitre? Hypothesis: beverage A needs more NaOH to reach equivalence for the same aliquot.",
  "submit-variables-equipment-plan": "Independent: the beverage. Dependent: the NaOH volume at equivalence. Controlled: the aliquot, the NaOH concentration, the indicator. Burette of 0.10 M NaOH, flask, 10 mL pipette, phenolphthalein, pH meter.",
  "record-three-safety-precautions": "Wear the PPE the teacher requires; treat sodium hydroxide as corrosive and keep it off skin and eyes; pour titrated mixtures only into the teacher-directed waste.",
  "submit-acid-models-indicator-justification": "HA + NaOH -> NaA + H2O, one acid to one NaOH. Phenolphthalein turns pink from pH 8.2, near a weak acid's equivalence point.",
  "compare-class-data-with-provenance": "Our results beside two other groups', each labelled with group, beverage, sample state, replicate, NaOH molarity, aliquot, indicator and acid model.",
  "submit-postlab-reasoning": "Drop counts are not calibrated volumes, so the practices compare indicator behaviour only. Each trial's endpoint was compared with its curve's equivalence; the concentrations hold for the stated acid model only, and support no health claim.",
  ...Object.fromEntries(["", "-2", "-3", "-4"].flatMap((n) => [
    [`ph-curve-titration${n}--justify-equivalence`, "The middle of the steepest rise in pH on my curve."],
    [`ph-curve-titration${n}--equivalence-analysis`, "The first lasting pink came close to the steepest part of the curve, so the endpoint is near equivalence."],
  ])),
};

/** The experiment, put together in the Studio one control at a time. */
const inTheStudio = async () => {
  const { catalogue, toAdd } = await library();
  const lab = await shippedLab();
  const technique = await shippedTechnique();
  const studio = studioSession({ catalogue, toAdd }, setExperimentInfo(blankExperiment(), {
    title: lab.title,
    description: "Count drops of base to the indicator's colour change in a strong and a weak practice acid, plan the investigation and have it approved, prepare the burette with 0.10 M NaOH, then titrate two beverages twice each, reading the pH after every addition, and compare the endpoint with the curve's equivalence.",
    audience: lab.audience,
    learningGoals: lab.learningGoals,
    safetyNotes: lab.safetyNotes,
  }));
  const { add, share } = studio;
  const sheet = (id: string) => catalogue.parts.find((entry) => entry.id === id)!;
  const material = (part: string, id: string) => sheet(part).materials.find((entry) => entry.id === id) as PartContentsMaterial;
  /** Names a bench item and gives it its amount (and, `withContents`, its contents' name) as the lab's item `shippedId` has them. */
  const asShipped = (instanceId: string, itemId: string, shippedId: string, withContents = false) => {
    const item = studio.document.bench.find((entry) => entry.id === studio.part(instanceId).items[itemId])!;
    const shipped = lab.initialState.equipment.find((entry) => entry.id === shippedId)!;
    studio.edit((document) => writeBenchItem(document, { ...item, label: shipped.label, contents: { ...item.contents,
      ...(withContents ? { label: shipped.contents.label } : {}),
      ...(shipped.contents.volumeMl === undefined ? {} : { volumeMl: shipped.contents.volumeMl }),
      ...(shipped.contents.concentration === undefined ? {} : { concentration: shipped.contents.concentration }) } } as never));
  };

  // The two practices share the base, the test tube, the pipette, the indicator, the wash bottle and the waste; each
  // has its own acid. The HCl practice ends by emptying and rinsing its tube, so the acetic acid practice uses it (C26).
  // The acetic acid practice's acid and word on the indicator are the lab's.
  const hcl = await add("drop-count-practice-3d", "HCl drop-count practice");
  const acetic = await add("drop-count-practice-3d", "Acetic acid drop-count practice");
  share(acetic, hcl, ["titrant-bottle-1", "test-tube-1", "graduated-pipette-1", "pipette-pump-1", "indicator-dropper-1", "wash-bottle-1", "waste-beaker-1"]);
  studio.edit((document) => setContentsMaterial(document, acetic, material("drop-count-practice", "acid"),
    { label: "0.10 M acetic acid", kind: "solution", visualState: "clear-liquid", solutes: [] }));
  const aceticNote = technique.actions.find((action) => action.id === "practice-acetic-indicator-choice")!.parameters.note as string;
  studio.edit((document) => setWord(document, acetic, sheet("drop-count-practice").words[0], aceticNote));
  for (const [part, itemId, shippedId] of [[hcl, "analyte-bottle-1", "practice-hcl-bottle"], [acetic, "analyte-bottle-1", "practice-acetic-acid-bottle"]]) {
    asShipped(part, itemId, shippedId);
  }

  // The planning questions and the teacher's approval of the plan, in the lab's words.
  const shippedStep = (id: string) => {
    const action = technique.actions.find((entry) => entry.id === id)!;
    const description = technique.process.nodes.find((entry) => entry.id === `${id}-node`)!.description;
    return { action, description };
  };
  const question = (id: string): DocumentLabStep => {
    const { action, description } = shippedStep(id);
    return { kind: "record", id, title: action.label, description, tag: action.parameters.tag as string,
      input: { inputMode: "text", inputLabel: action.parameters.inputLabel as string } };
  };
  const approval = shippedStep(APPROVAL);
  studio.edit((document) => addStepGroup(document, { title: "Plan the investigation", after: acetic, steps: [...PLANNING.map(question),
    { kind: "approval", id: APPROVAL, title: approval.action.label, description: approval.description, option: "Teacher approved",
      tag: approval.action.parameters.tag as string }] }));

  // The burette is prepared from the practices' bottle of base, named and filled as the lab's quantitative 0.10 M
  // NaOH (the lab's second bottle of the same base; C26), and poured to the same waste.
  const prepare = await add("burette-preparation-3d", "Prepare the burette");
  share(prepare, hcl, ["titrant-bottle-1", "waste-beaker-1"]);
  studio.edit((document) => setContentsMaterial(document, prepare, material("burette-preparation", "titrant"),
    material("ph-curve-titration", "titrant").defaultValue));
  for (const [itemId, shippedId] of [["titrant-bottle-1", "quantitative-naoh-010"], ["burette-1", "beverage-burette"],
    ["titration-flask-1", "beverage-flask"]]) asShipped(prepare, itemId, shippedId);

  // Each beverage twice, in the stand, flask and burette Prepare a Burette leaves, with the practices' pipette,
  // indicator and wash bottle. Beverage B's bottle is named and filled as the lab's, on its bench card: the part's
  // control for its acid refuses the beverage's own look, which is not among the liquid colours the Studio offers,
  // and the part's words never name the acid, so the bottle is all that changes.
  const ALL = ["ring-stand-1", "titration-flask-1", "titrant-bottle-1", "graduated-pipette-1", "pipette-pump-1", "indicator-dropper-1", "ph-meter-1",
    "funnel-1", "wash-bottle-1", "waste-beaker-1"];
  const a1 = await add("ph-curve-titration-3d", "Beverage A trial 1");
  share(a1, prepare, ["ring-stand-1", "titration-flask-1", "funnel-1", "titrant-bottle-1", "waste-beaker-1"]);
  share(a1, hcl, ["graduated-pipette-1", "pipette-pump-1", "indicator-dropper-1", "wash-bottle-1"]);
  const a2 = await add("ph-curve-titration-3d", "Beverage A trial 2");
  share(a2, a1, [...ALL, "analyte-bottle-1"]);
  const b1 = await add("ph-curve-titration-3d", "Beverage B trial 1");
  share(b1, a1, ALL);
  const b2 = await add("ph-curve-titration-3d", "Beverage B trial 2");
  share(b2, b1, [...ALL, "analyte-bottle-1"]);
  asShipped(b1, "analyte-bottle-1", "beverage-b-sample", true);

  // The class's data and the postlab reasoning, after the last trial.
  studio.edit((document) => addStepGroup(document, { title: "Compare and conclude", after: b2, steps: WRAP_UP.map(question) }));

  // By hand: the Studio has no control for a part's titration chemistry, nor for the player's answers.
  const own = (id: string) => structuredClone(lab.titrationModels.find((model) => model.id === id)!);
  const byHand = (current: ExperimentDocument): ExperimentDocument => ({
    ...current,
    id: "beverage-acidity-titration",
    parts: current.parts.map((part) => (part.instanceId === acetic ? { ...part, models: { "practice-hcl": "practice-acetic" } }
      : [b1, b2].includes(part.instanceId) ? { ...part, models: { "beverage-a-sample": "beverage-b-sample" } } : part)),
    titrationModels: [...current.titrationModels!, own("practice-acetic"), own("beverage-b-sample")],
    modelAnswers: ANSWERS,
  });
  return byHand(studio.document);
};

/** What a run leaves in each bottle, the test tube, the burette and the waste, to 0.01 mL. */
const LEFT = ["titrant-bottle-1", "analyte-bottle-1", "analyte-bottle-2", "analyte-bottle-3", "analyte-bottle-4", "indicator-dropper-1",
  "wash-bottle-1", "test-tube-1", "burette-1", "waste-beaker-1"];
const trials = (state: unknown) =>
  (state as { titrationTrials: Record<string, { attempt: number; initial: number; delivered: number; accepted: boolean }> }).titrationTrials;
const tubeOf = (state: { equipmentInstances: Array<{ id: string; contents: unknown }> }) =>
  state.equipmentInstances.find((item) => item.id === "test-tube-1")!.contents;

const PRACTICES = ["drop-count-practice", "drop-count-practice-2"];
const TRIALS = ["ph-curve-titration", "ph-curve-titration-2", "ph-curve-titration-3", "ph-curve-titration-4"];
/**
 * The readings, as the lab's chemistry gives them: each practice's 5 mL of acid; in each trial 10 mL of the beverage
 * (both are the lab's 0.0992 M acetic acid), the burette read at 0.20 mL after the purge and at 10.12 mL at the
 * endpoint (9.92 mL of the 0.10 M NaOH), and the pH 10.40 at the drop past it, where the curve is finished.
 */
const READINGS = [...PRACTICES.map((part) => [`${part}--aliquot`, 5]), ...TRIALS.flatMap((part) => [[`${part}--initial-reading`, 0.2],
  [`${part}--aliquot`, 10], [`${part}--final-reading`, 10.12], [`${part}--ph-reading`, 10.4]])];
/**
 * Each trial's acid concentration, worked back from its equivalence volume. The equivalence volume is picked from the
 * curve to the field's 0.05 mL step (M11, `fd0e610`; kept at 0.05 mL by the 0.01 mL deliveries' decision, `322d5b3`):
 * the 9.92 mL endpoint is picked as 9.90 mL, so 0.10 M × 9.90 mL ÷ 10 mL = 0.0990 M, 0.2% under the lab's 0.0992 M,
 * and the calculation still passes (test triage, 2026-11-28).
 */
const RESULTS = TRIALS.map((part) => [`${part}--acid-concentration`, 0.099, true]);
/** The branches no default answer takes, in every practice and trial, as the 3D check reports them. */
const UNCHECKED = [
  ...PRACTICES.map((part) => `${part}--deliver-decide`),
  ...TRIALS.flatMap((part) => ["check-tip", "deliver-decide", "finish-curve"].map((step) => `${part}--${step}`)),
  ...PRACTICES.flatMap((part) => ["retry-dispose", "retry-dispose-rinse", "retry-dispose-discard-rinse", "retry-reset"].map((step) => `${part}--${step}`)),
  ...TRIALS.flatMap((part) => ["deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse", "deliver-retry-reset"]
    .map((step) => `${part}--${step}`)),
].map((step) => `unchecked-path ${step}-node`);
/** The part (or the experiment's own step) each step a run took belongs to, once for each stretch of steps in it. */
const partsIn = (done: string[]) => done.map((id) => id.split("--")[0].replace(/-node$/, "")).filter((part, i, all) => part !== all[i - 1]);
/** The steps a run took in one part, by their own names. */
const stepsIn = (part: string, done: string[]) =>
  done.filter((id) => id.startsWith(`${part}--`)).map((id) => id.slice(part.length + 2).replace(/-node$/, ""));

describe("The fruit juice titration, from the titration pack's parts", () => {
  it("goes together in the Studio as saved, with the lab's own chemistry, bottles and words", async () => {
    const saved = await evidence();
    expect(await inTheStudio()).toEqual(saved);
    const lab = await shippedLab();
    const technique = await shippedTechnique();
    // The lab's four acid models: the two practice acids and the two beverages, each part bound to its own.
    const byId = <T extends { id: string }>(list: T[]) => [...list].sort((a, b) => a.id.localeCompare(b.id));
    expect(byId(saved.titrationModels!)).toEqual(byId(lab.titrationModels));
    expect(saved.safetyNotes).toEqual(lab.safetyNotes);
    expect(saved.learningGoals).toEqual(lab.learningGoals);
    expect(saved.parts.map((part) => part.title)).toEqual(["HCl drop-count practice", "Acetic acid drop-count practice", "Prepare the burette",
      "Beverage A trial 1", "Beverage A trial 2", "Beverage B trial 1", "Beverage B trial 2"]);
    // The lab's planning questions and the teacher's approval after the practices, and its write-up after the last trial.
    const label = (id: string) => technique.actions.find((action) => action.id === id)!.label;
    expect(saved.steps?.map((group) => [group.title, group.after, group.steps.map((step) => [step.id, step.title])])).toEqual([
      ["Plan the investigation", "drop-count-practice-2", [...PLANNING, APPROVAL].map((id) => [id, label(id)])],
      ["Compare and conclude", "ph-curve-titration-4", WRAP_UP.map((id) => [id, label(id)])],
    ]);
    // One item for each of the lab's that a step uses, named and filled as the lab's, but for the second bottle of
    // 0.10 M NaOH and the second practice test tube (C26); the acids and the base are in the bench's reagent and sample
    // bottles (C23). The one test tube keeps the part's own name, since it serves both practices. The lab's pump lies on
    // its shelf; here it starts fitted on the pipette, whose draws need it (M11, 2026-11-27).
    const SHIPPED = [["test-tube-1", "practice-hcl-tube"], ["analyte-bottle-1", "practice-hcl-bottle"], ["titrant-bottle-1", "quantitative-naoh-010"],
      ["graduated-pipette-1", "quantitative-pipette"], ["pipette-pump-1", "pipette-pump"], ["indicator-dropper-1", "phenolphthalein-practice-dropper"],
      ["wash-bottle-1", "rinse-wash-bottle"],
      ["waste-beaker-1", "teacher-directed-waste"], ["analyte-bottle-2", "practice-acetic-acid-bottle"], ["ring-stand-1", "beverage-ring-stand"],
      ["burette-1", "beverage-burette"], ["titration-flask-1", "beverage-flask"], ["funnel-1", "funnel-1"], ["analyte-bottle-3", "beverage-a-sample"],
      ["ph-meter-1", "beverage-ph-meter"], ["analyte-bottle-4", "beverage-b-sample"]];
    expect(saved.bench.map((item) => item.id)).toEqual(SHIPPED.map(([benchId]) => benchId));
    for (const [benchId, shippedId] of SHIPPED) {
      const item = saved.bench.find((entry) => entry.id === benchId)!;
      const shipped = lab.initialState.equipment.find((entry) => entry.id === shippedId)!;
      expect([benchId === "test-tube-1" ? shipped.label : item.label, item.contents.volumeMl, item.contents.concentration], benchId)
        .toEqual([shipped.label, shipped.contents.volumeMl, shipped.contents.concentration]);
    }
    expect(saved.bench[0].label).toBe("Fresh practice test tube");
    const pump = saved.bench.find((item) => item.id === "pipette-pump-1")!;
    expect([pump.location, pump.snapZoneId]).toEqual(["snapZone", "graduated-pipette-pump-seat"]);
    expect(saved.bench.find((item) => item.id === "graduated-pipette-1")!.location).toBe("workbench");
  });

  it("builds clean, fits the shelf and plays to the end: every trial's acid concentration passes", async () => {
    const { build } = await library();
    const document = await evidence();
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    expect(built.lab.process.nodes).toHaveLength(216);
    // The shelf fits in the teacher's order, so it is dealt in start order, as before C26. Until M11's pipette pump
    // (the fidelity review of S00-S20, 33aa6c7) the 10 mL graduated pipette started on the shelf, lying along a tier
    // (330 mm), and the burette (750 mm) then overfilled the upper tier (1160.8 mm of 1132), so the shelf was dealt
    // longest first. The pipette now starts on the bench with its pump; in start order the tiers hold 680.1 mm and
    // 1104.5 mm (test triage, 2026-11-28, group 10).
    expect(shelfDealtLongestFirst(document.bench.filter((item) => item.location === "shelf")
      .map((item) => ({ instanceId: item.id, definitionId: item.definitionId })))).toBe(false);
    // The 3D check plays every step with every item on the shelf (no "does not fit" error); what it leaves are the
    // branches no default answer takes, as in every practice and trial. Prepare a Burette's two new steps, seating and
    // removing the filling funnel (M11, `fd0e610`), make 1548 (test triage, 2026-11-28, as group 6).
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers: document.modelAnswers ?? {} });
    expect([verdict.completes, verdict.steps]).toEqual([true, 1548]);
    expect(verdict.findings.map((finding) => `${finding.kind} ${finding.nodeId}`)).toEqual(UNCHECKED);

    const done: string[] = [];
    let tubeAfterHcl: unknown;
    const played = autoPlay(built.lab, { answers: document.modelAnswers ?? {}, observe: (state, node) => {
      if (!node) return;
      done.push(node.id);
      if (node.id.startsWith("drop-count-practice--")) tubeAfterHcl = tubeOf(state);
    } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    expect(readings(played.state)).toEqual(READINGS);
    expect(results(played.state)).toEqual(RESULTS);
    // The practices, the plan and its approval, the burette, the four trials, then the write-up.
    expect(partsIn(done)).toEqual([...PRACTICES, ...PLANNING, APPROVAL, "burette-preparation", ...TRIALS, ...WRAP_UP]);
    // The HCl practice ends with its test tube emptied and rinsed to waste, so the acetic acid practice starts in it empty.
    expect(stepsIn("drop-count-practice", done).slice(-4)).toEqual(["deliver-decide", "discard-mixture", "discard-mixture-rinse",
      "discard-mixture-discard-rinse"]);
    expect(tubeAfterHcl).toMatchObject({ kind: "empty", solutes: [] });
    // The first lasting pink: 101 drops (5.05 mL) in the HCl, 100 (5.00 mL) in the acetic acid.
    const record = trials(played.state);
    expect(PRACTICES.map((part) => [record[`${part}--practice`].delivered, record[`${part}--practice`].accepted])).toEqual([[5.05, true], [5, true]]);
    // The one bottle of base gave the practices 10.05 mL and the burette 81.51 (1 mL to condition it, 50 to fill it, and
    // its refills before the later trials); each beverage gave two 10 mL portions.
    expect(leftIn(played.state, LEFT)).toEqual({ "titrant-bottle-1": 158.44, "analyte-bottle-1": 45, "analyte-bottle-2": 45, "analyte-bottle-3": 80,
      "analyte-bottle-4": 80, "indicator-dropper-1": 9.4, "wash-bottle-1": 488, "test-tube-1": 0, "burette-1": 39.83, "waste-beaker-1": 114.33 });
  });

  it("plays the branches the 3D check leaves: the HCl practice and a beverage trial thrown out and done again, a second purge, and a curve carried on", async () => {
    const { build } = await library();
    const document = await evidence();
    const built = builtOf(await build(document));
    // Each answer is given once, then left to the player, as in the acid-base titration's test. Carrying a curve on is
    // not reported as a step of its own, so that answer is withdrawn at the addition it brings.
    const answers: Record<string, string> = { ...document.modelAnswers,
      "drop-count-practice--deliver-decide": "Dispose and restart trial",
      "ph-curve-titration--check-tip": "Bubbles remain: purge again",
      "ph-curve-titration--deliver-decide": "Dispose and restart trial",
      "ph-curve-titration--finish-curve": "Continue delivery",
    };
    const done: string[] = [];
    let tubeAfterHcl: unknown;
    const played = autoPlay(built.lab, { answers, observe: (state, node) => {
      if (!node) return;
      done.push(node.id);
      const count = (id: string) => done.filter((entry) => entry === id).length;
      if (node.id.startsWith("drop-count-practice--")) tubeAfterHcl = tubeOf(state);
      if (node.id === "drop-count-practice--retry-dispose-node") delete answers["drop-count-practice--deliver-decide"];
      if (count("ph-curve-titration--purge-tip-node") === 2) delete answers["ph-curve-titration--check-tip"];
      if (node.id === "ph-curve-titration--deliver-retry-dispose-node") delete answers["ph-curve-titration--deliver-decide"];
      if (count("ph-curve-titration--deliver-post-node") === 2) delete answers["ph-curve-titration--finish-curve"];
    } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // The thrown-out practice is emptied and rinsed to waste and begun again in the same tube, which ends empty again.
    expect(stepsIn("drop-count-practice", done).slice(0, 14)).toEqual(["measure-aliquot", "transfer-aliquot", "indicator-choice", "add-indicator",
      "start-count", "deliver", "deliver-mix", "deliver-observe", "deliver-record-point", "retry-dispose", "retry-dispose-rinse",
      "retry-dispose-discard-rinse", "measure-aliquot", "transfer-aliquot"]);
    expect(tubeAfterHcl).toMatchObject({ kind: "empty", solutes: [] });
    // The thrown-out trial starts again from seating the funnel: the burette is refilled and purged before it is read.
    expect(stepsIn("ph-curve-titration", done).slice(0, 31)).toEqual(["seat-funnel", "refill-burette", "purge-tip", "purge-tip", "check-tip",
      "remove-funnel", "read-initial-burette", "record-initial-burette", "measure-aliquot", "transfer-aliquot", "add-indicator", "confirm-ph-meter-ready",
      "place-ph-meter", "immerse-probe", "initial-observe", "initial-read-ph", "initial-record-point", "deliver", "deliver-mix", "deliver-observe",
      "deliver-read-ph", "deliver-record-point", "deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse",
      "seat-funnel", "refill-burette", "purge-tip", "check-tip", "remove-funnel", "read-initial-burette"]);
    // Past the endpoint the curve is carried on one addition more than the player would, then finished.
    expect(stepsIn("ph-curve-titration", done).filter((step) => step === "deliver-post")).toHaveLength(2);
    const record = trials(played.state);
    expect([record["drop-count-practice--practice"], record["ph-curve-titration--deliver"]]
      .map((trial) => [trial.attempt, trial.initial, trial.delivered, trial.accepted])).toEqual([[2, 0, 5.05, true], [2, 0.2, 10.02, true]]);
    expect(Object.keys((played.state as unknown as { titrationRejectedTrials?: object }).titrationRejectedTrials ?? {}))
      .toEqual(["drop-count-practice--practice", "ph-curve-titration--deliver"]);
    // The carried-on curve ends a drop further on, at pH 10.70; every other reading is as in a straight run.
    expect(readings(played.state)).toEqual(READINGS.map(([id, value]) => [id, id === "ph-curve-titration--ph-reading" ? 10.7 : value]));
    expect(results(played.state)).toEqual(RESULTS);
    // A second 5 mL of HCl and 10 mL of beverage A, more indicator and rinse water, the base the thrown-out trial, the
    // second purge and the extra drop took, and the two thrown-out mixtures and their rinses in the waste.
    expect(leftIn(played.state, LEFT)).toEqual({ "titrant-bottle-1": 156.94, "analyte-bottle-1": 40, "analyte-bottle-2": 45, "analyte-bottle-3": 70,
      "analyte-bottle-4": 80, "indicator-dropper-1": 9.2, "wash-bottle-1": 484, "test-tube-1": 0, "burette-1": 39.83, "waste-beaker-1": 135.03 });
  });
});
