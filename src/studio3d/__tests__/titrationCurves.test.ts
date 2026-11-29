import { describe, expect, it } from "vitest";
import type { TitrationModelDefinition } from "../../domain/types";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import type { DocumentLabStep } from "../experiment/document";
import type { PartContentsMaterial } from "../experiment/partSheet";
import { addStepGroup, blankExperiment, setContentsMaterial, setExperimentInfo, writeBenchItem } from "../studio/experiment/experimentEdits";
import { changeValue, partValueRows } from "../studio/experiment/partValues";
import { builtOf, errors, evidence as saved, library, studioSession } from "./support/experimentLibrary";
import { readPublic } from "./support/publicFiles";
import { leftIn, readings } from "./support/runState";

/**
 * Exploring Acid-Base Titration Curves (stage S19, the titration pack, 2026-11-24): the pack's parts on one bench, as
 * the shipped titration curves experiment runs them (`public/labs/acid-base-titration-curves.json`): the plan
 * recorded, the burette prepared with the titrant, then one titration of 25 mL of the sample with no indicator, the pH
 * read after every addition until the curve has gone well past its steep change at equivalence and levelled off, and
 * the curve's landmarks, its uncertainty and the waste's disposal written up. The experiment's words, safety notes, bottles,
 * questions and chemistry are that lab's, with all three of its pairings' models; its own description is the pack's.
 * All three of the lab's learning goals are kept: as in the lab, the student works the molarity and the constants out
 * in the written interpretation.
 *
 * It is put together here with the Studio's own controls, as a teacher would, and saved in the evidence folder. The
 * automatic player's answers to the questions the student answers in words are written by hand, as the Studio has
 * no control for them.
 */
const SAVED = "S19_titration_curves.experiment.json";
const evidence = () => saved(SAVED);

interface ShippedLab {
  title: string;
  audience: string;
  learningGoals: string[];
  safetyNotes: string[];
  titrationModels: TitrationModelDefinition[];
  actions: Array<{ id: string; label: string; interaction: { accessibleLabel: string } }>;
  process: { nodes: Array<{ id: string; description: string }> };
  initialState: { equipment: Array<{ id: string; definitionId: string; label: string; contents: { label?: string; volumeMl?: number; concentration?: unknown } }> };
}
const shippedLab = async () => (await readPublic("labs", "acid-base-titration-curves.json")) as ShippedLab;

/** The lab's own steps: the plan before the trial, and the interpretation, the uncertainty and the disposal after it. */
const PLAN = "ACID-PLAN-01";
const AFTER = ["ACID-ANALYSIS-01", "ACID-UNCERTAINTY-01", "ACID-CLEANUP-01"];

/** What the automatic player writes where the student answers in words, by compiled step. */
const ANSWERS: Record<string, string> = {
  [PLAN]: "Question: how does the strength of the acid change the shape of its curve? Hypothesis: the strong acid's curve rises most steeply at equivalence. Strong acid with strong base, a 25 mL aliquot, smaller additions near the steep rise, one trial, approved by the teacher.",
  "ACID-ANALYSIS-01": "The pH stays low and rises slowly, then jumps steeply around the equivalence volume and levels off again; the equivalence point is the middle of the steepest rise, and the aliquot's molarity follows from the titrant's moles there.",
  "ACID-UNCERTAINTY-01": "The burette reads to 0.01 mL and the pH to 0.01; the larger additions far from equivalence hide the curve's exact shape there, and the stability review decided when the curve was finished.",
  "ACID-CLEANUP-01": "The titrated mixture and the rinsings went into the teacher-directed waste receiver, and the waste is disposed of by the teacher's route.",
};

/** The experiment, put together in the Studio one control at a time. */
const inTheStudio = async () => {
  const { catalogue, toAdd } = await library();
  const lab = await shippedLab();
  const studio = studioSession({ catalogue, toAdd }, setExperimentInfo(blankExperiment(), {
    title: lab.title,
    description: "Record the approved plan, prepare the burette with the titrant, then titrate 25 mL of the sample with no indicator, reading the pH after every addition until the curve has gone well past its steep change at equivalence and levelled off, and interpret the curve.",
    audience: lab.audience,
    learningGoals: lab.learningGoals,
    safetyNotes: lab.safetyNotes,
  }));
  const { add, share } = studio;
  const sheet = (id: string) => catalogue.parts.find((entry) => entry.id === id)!;
  const titrant = (part: string) => sheet(part).materials.find((entry) => entry.id === "titrant") as PartContentsMaterial;
  /** Names a bench item and gives it its amount as the lab's item `shippedId` has them. */
  const asShipped = (instanceId: string, itemId: string, shippedId: string) => {
    const item = studio.document.bench.find((entry) => entry.id === studio.part(instanceId).items[itemId])!;
    const shipped = lab.initialState.equipment.find((entry) => entry.id === shippedId)!;
    studio.edit((document) => writeBenchItem(document, { ...item, label: shipped.label, contents: { ...item.contents,
      ...(shipped.contents.volumeMl === undefined ? {} : { volumeMl: shipped.contents.volumeMl }),
      ...(shipped.contents.concentration === undefined ? {} : { concentration: shipped.contents.concentration }) } } as never));
  };
  /** One of the lab's own steps, a question the student answers in words, in the lab's words. */
  const question = (id: string): DocumentLabStep => {
    const action = lab.actions.find((entry) => entry.id === id)!;
    const description = lab.process.nodes.find((entry) => entry.id === `${id}-node`)!.description;
    return { kind: "record", id, title: action.label, description, input: { inputMode: "text", inputLabel: action.interaction.accessibleLabel } };
  };

  // The burette is prepared with the curve experiment's titrant.
  const prepare = await add("burette-preparation-3d", "Prepare the burette");
  studio.edit((document) => setContentsMaterial(document, prepare, titrant("burette-preparation"), titrant("formal-ph-curve").defaultValue));
  const trial = await add("formal-ph-curve-3d", "Record the pH curve");
  share(trial, prepare, ["ring-stand-1", "titration-flask-1", "funnel-1", "titrant-bottle-1", "waste-beaker-1"]);
  for (const [part, itemId, shippedId] of [[prepare, "ring-stand-1", "formal-ring-stand"], [prepare, "burette-1", "formal-burette"],
    [prepare, "titration-flask-1", "formal-receiver"], [prepare, "titrant-bottle-1", "formal-titrant-stock"], [prepare, "waste-beaker-1", "formal-waste"],
    [trial, "analyte-bottle-1", "formal-analyte-stock"], [trial, "graduated-cylinder-1", "formal-aliquot-cylinder"], [trial, "ph-meter-1", "formal-ph-meter"],
    [trial, "funnel-1", "formal-funnel"], [trial, "wash-bottle-1", "formal-rinse-water"]]) asShipped(part, itemId, shippedId);

  // The plan before the burette, and the write-up after the trial, in the lab's words.
  studio.edit((document) => addStepGroup(document, { title: "Plan the titration", steps: [question(PLAN)] }));
  studio.edit((document) => addStepGroup(document, { title: "Interpret the curve", after: trial, steps: AFTER.map(question) }));
  // The Studio names the saved file from the title and keeps a new experiment's id; it is given one here, as each
  // experiment S19 saved has. The player's answers are written by hand.
  studio.edit((document) => ({ ...document, id: "acid-base-titration-curves", modelAnswers: ANSWERS }));
  return studio.document;
};

/** What a run leaves in each bottle, the burette and the waste, to 0.01 mL. */
const LEFT = ["titrant-bottle-1", "analyte-bottle-1", "wash-bottle-1", "burette-1", "waste-beaker-1"];
interface Point { volumeMl: number; ph: number }
const TRIAL = "formal-ph-curve--deliver";
const trialRecord = (state: unknown) =>
  (state as { titrationTrials: Record<string, { attempt: number; initial: number; delivered: number; accepted: boolean; points: Point[] }> }).titrationTrials[TRIAL];
/** The recorded curve's pH at the given volumes, as [mL, pH]. */
const at = (points: Point[], volumes: number[]) => volumes.map((volume) => [volume, points.find((entry) => Math.abs(entry.volumeMl - volume) < 1e-6)?.ph]);
/** The steps a run took: the trial part's by their own names, and the experiment's own steps by theirs. */
const steps = (done: string[]) => done.map((id) => id.replace(/^formal-ph-curve--/, "").replace(/-node$/, ""));
const UNCHECKED = ["check-tip", "deliver-decide", "deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse",
  "deliver-retry-reset"].map((step) => `unchecked-path formal-ph-curve--${step}-node`);

describe("The titration curves experiment, from the titration pack's parts", () => {
  it("goes together in the Studio as saved, with the lab's own chemistry, bottles and words", async () => {
    const saved = await evidence();
    expect(await inTheStudio()).toEqual(saved);
    const lab = await shippedLab();
    // All three pairings' models, as the lab has them; the trial binds each slot to its own.
    expect(saved.titrationModels).toEqual(lab.titrationModels);
    expect(saved.safetyNotes).toEqual(lab.safetyNotes);
    expect(saved.learningGoals).toEqual(lab.learningGoals);
    expect(saved.parts.map((part) => part.title)).toEqual(["Prepare the burette", "Record the pH curve"]);
    // One item for each of the lab's ten, named and filled as the lab's.
    // The funnel follows the receiver: Prepare a Burette conditions the burette through it (M11, 2026-11-27).
    const SHIPPED = ["formal-ring-stand", "formal-burette", "formal-receiver", "formal-funnel", "formal-titrant-stock", "formal-waste",
      "formal-analyte-stock", "formal-aliquot-cylinder", "formal-ph-meter", "formal-rinse-water"];
    const shipped = SHIPPED.map((id) => lab.initialState.equipment.find((entry) => entry.id === id)!);
    expect(saved.bench.map((item) => [item.definitionId, item.label, item.contents.volumeMl, item.contents.concentration]))
      .toEqual(shipped.map((item) => [item.definitionId, item.label, item.contents.volumeMl, item.contents.concentration]));
    // The lab's own steps: the plan before the burette, and the interpretation, uncertainty and disposal after the trial.
    expect(saved.steps?.map((group) => [group.title, group.after, group.steps.map((step) => [step.id, step.title])])).toEqual([
      ["Plan the titration", undefined, [[PLAN, "Record the approved comparative titration plan"]]],
      ["Interpret the curve", "formal-ph-curve", [["ACID-ANALYSIS-01", "Record curve landmarks and comparison interpretation"],
        ["ACID-UNCERTAINTY-01", "Record uncertainty and provenance limits"], ["ACID-CLEANUP-01", "Confirm configured neutralization and disposal"]]],
    ]);
  });

  it("builds clean and plays to the end: the curve is recorded through its steep rise and levels off", async () => {
    const { build } = await library();
    const document = await evidence();
    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    expect(built.lab.process.nodes).toHaveLength(41);
    // The 3D check plays every step; what it leaves are the six branches no default answer takes, as in every trial.
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers: document.modelAnswers ?? {} });
    // Prepare a Burette's seat-funnel and remove-funnel (M11 of the fidelity review of S00-S20) are two more steps, each
    // played once (test triage, 2026-11-28, group 6).
    expect([verdict.completes, verdict.steps]).toEqual([true, 187]);
    expect(verdict.findings.map((finding) => `${finding.kind} ${finding.nodeId}`)).toEqual(UNCHECKED);

    const done: string[] = [];
    const played = autoPlay(built.lab, { answers: document.modelAnswers ?? {}, observe: (_state, node) => { if (node) done.push(node.id); } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // 25 mL of the 0.1 M HCl, the burette read at 0.20 mL after the purge; the pH jumps from 3.70 to 7.00 to 10.30 across
    // the equivalence volume, 25.00 mL of the 0.1 M NaOH, and the curve is finished 6 mL past its steepest change.
    expect(readings(played.state)).toEqual([["formal-ph-curve--initial-reading", 0.2], ["formal-ph-curve--aliquot", 25],
      ["formal-ph-curve--ph-reading", 12.04], ["formal-ph-curve--final-reading", 31.3]]);
    const trial = trialRecord(played.state);
    expect([trial.accepted, trial.delivered, trial.points.length]).toEqual([true, 31.1, 32]);
    expect(at(trial.points, [0, 24.9, 25, 25.1, 31.1])).toEqual([[0, 1], [24.9, 3.7], [25, 7], [25.1, 10.3], [31.1, 12.04]]);
    // The plan first; once the stability review lets the curve finish: the burette read and recorded, the flask
    // emptied and rinsed to waste, and the curve interpreted.
    expect(steps(done)[0]).toBe(PLAN);
    expect(steps(done).slice(-9)).toEqual(["deliver-decide", "deliver-read-final", "record-final-burette", "discard-mixture", "discard-mixture-rinse",
      "discard-mixture-discard-rinse", ...AFTER]);
    // 1 mL conditions the burette and 50 fill it; the waste takes the rinsate, the purge, the titrated mixture and its rinse.
    expect(leftIn(played.state, LEFT)).toEqual({ "titrant-bottle-1": 199, "analyte-bottle-1": 100, "wash-bottle-1": 498, "burette-1": 18.7, "waste-beaker-1": 59.3 });
  });

  it("titrates the lab's other two pairings when the teacher picks both settings, and refuses a pairing given the wrong model", async () => {
    const { build, toAdd } = await library();
    const document = await evidence();
    const { entry, technique } = await toAdd("formal-ph-curve-3d");
    const PART = "formal-ph-curve";
    const choose = (context: string, model: string) => ([["contextId", context], ["formalContextModelId", model]] as const).reduce((current, [slot, value]) =>
      changeValue(current, PART, partValueRows(current, PART, entry, technique).find((row) => row.slot === slot)!, value), document);
    const run = async (context: string, model: string) => {
      const built = builtOf(await build(choose(context, model)));
      const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers: document.modelAnswers ?? {} });
      return { verdict, errors: verdict.findings.filter((finding) => finding.severity === "error").map((finding) => `${finding.kind} ${finding.nodeId}`),
        played: autoPlay(built.lab, { answers: document.modelAnswers ?? {} }) };
    };

    // 25 mL of the 0.08 M acetic acid: pH 4.74 at half-equivalence (the pKa of its Ka, 1.8e-5), the jump across 20.00 mL.
    // The part's equivalence multiple, 1.2, holds the curve open to at least 24 mL (H6, 2026-11-27); the player's run
    // already went on to 26.1 mL, so its points are unchanged.
    const acid = await run("weak-acid-strong-base", "formal-weak-acid-strong-base-model");
    // 182 steps: Prepare a Burette's seat-funnel and remove-funnel (M11) are played once (test triage, 2026-11-28, group 6).
    expect([acid.verdict.completes, acid.verdict.steps, acid.errors]).toEqual([true, 182, []]);
    expect(at(trialRecord(acid.played.state).points, [0, 10, 19.9, 20, 20.1, 26.1])).toEqual([[0, 2.92], [10, 4.74], [19.9, 7.04], [20, 8.7], [20.1, 10.35], [26.1, 12.08]]);
    // 25 mL of the 0.075 M ammonia with the 0.1 M HCl: the fall across 18.75 mL.
    const base = await run("weak-base-strong-acid", "formal-weak-base-strong-acid-model");
    expect([base.verdict.completes, base.verdict.steps, base.errors]).toEqual([true, 182, []]);
    expect(at(trialRecord(base.played.state).points, [0, 18.65, 18.75, 18.85, 24.85])).toEqual([[0, 11.06], [18.65, 6.98], [18.75, 5.31], [18.85, 3.64], [24.85, 1.91]]);
    // A pairing with another pairing's model: the runtime refuses the trial's first reading, so the check stops there.
    const wrong = await run("weak-acid-strong-base", "formal-strong-acid-strong-base-model");
    expect([wrong.verdict.completes, wrong.errors]).toEqual([false, ["stops formal-ph-curve--read-initial-burette-node"]]);
  }, 120_000);

  it("plays the branches the 3D check leaves: a second purge, and the trial thrown out and done again", async () => {
    const { build } = await library();
    const document = await evidence();
    const built = builtOf(await build(document));
    // Each answer is given once, then left to the player, as in the acid-base titration's test.
    const answers: Record<string, string> = { ...document.modelAnswers,
      "formal-ph-curve--check-tip": "Bubbles remain: purge again",
      "formal-ph-curve--deliver-decide": "Dispose and restart trial",
    };
    const done: string[] = [];
    const played = autoPlay(built.lab, { answers, observe: (_state, node) => {
      if (!node) return;
      done.push(node.id);
      if (done.filter((id) => id === "formal-ph-curve--purge-tip-node").length === 2) delete answers["formal-ph-curve--check-tip"];
      if (node.id === "formal-ph-curve--deliver-retry-dispose-node") delete answers["formal-ph-curve--deliver-decide"];
    } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // The thrown-out trial starts again from seating the funnel: the burette is refilled and purged before it is read,
    // and the meter readied and dipped again before the first row. The trial's own steps start at 8: the plan, then
    // Prepare a Burette's seven (place-stand, mount-burette, position-flask, seat-funnel, condition-burette,
    // remove-funnel, discard-rinsate; seat-funnel and remove-funnel since M11, test triage, 2026-11-28, group 6).
    expect(steps(done).slice(8, 42)).toEqual(["seat-funnel", "refill-burette", "purge-tip", "purge-tip", "check-tip", "remove-funnel",
      "read-initial-burette", "record-initial-burette", "measure-aliquot", "transfer-aliquot", "confirm-ph-meter-ready", "place-ph-meter",
      "immerse-probe", "initial-observe", "initial-read-ph", "initial-record-point", "deliver", "deliver-mix", "deliver-observe", "deliver-read-ph",
      "deliver-record-point", "deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse", "seat-funnel",
      "refill-burette", "purge-tip", "check-tip", "remove-funnel", "read-initial-burette", "record-initial-burette", "measure-aliquot",
      "transfer-aliquot", "confirm-ph-meter-ready"]);
    const trial = trialRecord(played.state);
    expect([trial.attempt, trial.initial, trial.delivered, trial.accepted, trial.points.length]).toEqual([2, 0.2, 31.1, true, 32]);
    expect(Object.keys((played.state as unknown as { titrationRejectedTrials?: object }).titrationRejectedTrials ?? {})).toEqual([TRIAL]);
    expect(readings(played.state)).toEqual([["formal-ph-curve--initial-reading", 0.2], ["formal-ph-curve--aliquot", 25],
      ["formal-ph-curve--ph-reading", 12.04], ["formal-ph-curve--final-reading", 31.3]]);
    // A second 25 mL of sample, the extra purge, the 5 mL first addition refilled and purged again, and the rejected
    // trial's mixture and rinse.
    expect(leftIn(played.state, LEFT)).toEqual({ "titrant-bottle-1": 193.6, "analyte-bottle-1": 75, "wash-bottle-1": 496, "burette-1": 18.7, "waste-beaker-1": 91.7 });
  }, 120_000);
});
