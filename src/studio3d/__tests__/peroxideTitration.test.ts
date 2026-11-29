import { describe, expect, it } from "vitest";
import type { TitrationModelDefinition } from "../../domain/types";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import type { ExperimentDocument } from "../experiment/document";
import type { PartContentsMaterial } from "../experiment/partSheet";
import { blankExperiment, setContentsMaterial, setExperimentInfo, writeBenchItem } from "../studio/experiment/experimentEdits";
import { builtOf, errors, evidence as saved, library, studioSession } from "./support/experimentLibrary";
import { readPublic } from "./support/publicFiles";
import { leftIn, results } from "./support/runState";

/**
 * Determine Hydrogen Peroxide by Redox Titration (stage S19, the titration pack, 2026-11-24): the pack's parts on one
 * bench, as the shipped hydrogen peroxide titration runs them (`public/labs/hydrogen-peroxide-redox-titration.json`):
 * the burette prepared, the permanganate standardized three times against the iron(II) standard and averaged, then
 * each of the two assigned samples titrated twice and averaged. One stand, burette, flask, funnel, pipette and its pump,
 * cylinder, wash bottle and waste container serve every trial, as in that lab. The experiment's words, safety notes, sample
 * bottles and chemistry are that lab's; its own description is the pack's.
 *
 * It is put together here with the Studio's own controls, as a teacher would, and saved in the evidence folder. One
 * thing the Studio cannot do: choose which titration chemistry a part uses. Each trial part brings Sample A's, so the
 * two Sample B trials are bound to the lab's `sample-b-peroxide` by hand (`byHand` below).
 */
const SAVED = "S19_peroxide_titration.experiment.json";
const evidence = () => saved(SAVED);

interface ShippedLab {
  title: string;
  audience: string;
  learningGoals: string[];
  safetyNotes: string[];
  titrationModels: TitrationModelDefinition[];
  initialState: { equipment: Array<{ id: string; label: string; contents: { volumeMl?: number; concentration?: unknown } }> };
}
const shippedLab = async () => (await readPublic("labs", "hydrogen-peroxide-redox-titration.json")) as ShippedLab;

/**
 * Every item a trial shares with the standardization before it: all but the bottle it titrates. The pump starts fitted
 * on the pipette, and the pipette's draws need it there (M11, 2026-11-27).
 */
const SHARED = ["ring-stand-1", "titration-flask-1", "titrant-bottle-1", "acid-bottle-1", "funnel-1", "wash-bottle-1", "waste-beaker-1", "graduated-pipette-1",
  "pipette-pump-1"];

/** The experiment, put together in the Studio one control at a time. */
const inTheStudio = async () => {
  const { catalogue, toAdd } = await library();
  const lab = await shippedLab();
  const studio = studioSession({ catalogue, toAdd }, setExperimentInfo(blankExperiment(), {
    title: "Determine Hydrogen Peroxide by Redox Titration",
    description: "Prepare the burette, standardize the permanganate three times against the iron(II) standard, then titrate two hydrogen peroxide samples twice each and report each sample's percent H2O2 by mass.",
    audience: lab.audience,
    // The lab's first three goals: its fourth, the class comparison, has no part here.
    learningGoals: lab.learningGoals.slice(0, 3),
    safetyNotes: lab.safetyNotes,
  }));
  const { add, share, connect } = studio;

  const prepare = await add("burette-preparation-3d", "Prepare the burette");
  const standardizations: string[] = [];
  for (const n of [1, 2, 3]) {
    const trial = await add("permanganate-standardization-3d", `Standardization trial ${n}`);
    if (n === 1) share(trial, prepare, ["ring-stand-1", "titration-flask-1", "funnel-1", "titrant-bottle-1", "waste-beaker-1"]);
    else share(trial, standardizations[0], [...SHARED, "analyte-bottle-1", "graduated-cylinder-1"]);
    standardizations.push(trial);
  }
  const standardized = await add("standardization-mean-of-trials-3d", "Average the standardizations");
  ["first", "second", "third"].forEach((ordinal, index) =>
    connect(standardized, `${ordinal}TrialCalculationId`, standardizations[index], "titrant-molarity"));

  const sample = async (letter: string) => {
    const trials: string[] = [];
    for (const n of [1, 2]) {
      const trial = await add("peroxide-sample-standardized-3d", `Sample ${letter} trial ${n}`);
      // An average hands nothing on, so the first trial of each sample is given the stand's burette by hand.
      share(trial, n === 1 ? standardizations[0] : trials[0], n === 1 ? ["burette-1", ...SHARED] : [...SHARED, "analyte-bottle-1"]);
      connect(trial, "permanganateCalculationId", standardized, "standardized-kmno4-molarity");
      trials.push(trial);
    }
    const mean = await add("sample-mean-of-trials-3d", `Average Sample ${letter}`);
    connect(mean, "firstTrialCalculationId", trials[0], "sample-percent");
    connect(mean, "secondTrialCalculationId", trials[1], "sample-percent");
    return trials;
  };
  await sample("A");
  const sampleB = await sample("B");

  // Sample B's bottle, named and filled as the lab's `peroxide-sample-b`: its name and contents on each trial (the
  // part's material), then its concentration on the bench.
  const input = catalogue.parts.find((entry) => entry.id === "peroxide-sample")!.materials.find((entry) => entry.id === "sample") as PartContentsMaterial;
  for (const trial of sampleB) {
    studio.edit((document) => setContentsMaterial(document, trial, input, {
      label: "Assigned H2O2 Sample B (label claim 6.0%)",
      kind: "solution",
      visualState: "redox-colorless-solution",
      solutes: [{ id: "hydrogen-peroxide-b", label: "H2O2", amount: 0.0528, unit: "mol" }],
    }));
  }
  const bottleB = studio.document.bench.find((item) => item.id === studio.part(sampleB[0]).items["analyte-bottle-1"])!;
  const shippedB = lab.initialState.equipment.find((item) => item.id === "peroxide-sample-b")!;
  studio.edit((document) => writeBenchItem(document, { ...bottleB, contents: { ...bottleB.contents, volumeMl: shippedB.contents.volumeMl, concentration: { value: 1.76, unit: "M" } } } as never));

  // By hand: the Studio has no control for a part's titration chemistry. The two Sample B trials use the lab's own.
  const byHand = (current: ExperimentDocument): ExperimentDocument => ({
    ...current,
    id: "hydrogen-peroxide-titration",
    parts: current.parts.map((part) => (sampleB.includes(part.instanceId) ? { ...part, models: { "peroxide-sample": "sample-b-peroxide" } } : part)),
    titrationModels: [...current.titrationModels!, structuredClone(lab.titrationModels.find((model) => model.id === "sample-b-peroxide")!)],
  });
  return byHand(studio.document);
};

/** What a run leaves in each bottle, the burette and the waste, to 0.01 mL. */
const LEFT = ["titrant-bottle-1", "analyte-bottle-1", "acid-bottle-1", "analyte-bottle-2", "analyte-bottle-3", "wash-bottle-1", "burette-1", "waste-beaker-1"];
/** Each result, as the lab's chemistry gives it: 0.020408 M permanganate; Sample A 0.88 M and Sample B 1.76 M H2O2. */
const EXPECTED = [
  ["permanganate-standardization--titrant-molarity", 0.020408, true],
  ["permanganate-standardization-2--titrant-molarity", 0.020408, true],
  ["permanganate-standardization-3--titrant-molarity", 0.020408, true],
  ["standardization-mean-of-trials--standardized-kmno4-molarity", 0.020408, true],
  ["peroxide-sample-standardized--sample-percent", 2.9936, true],
  ["peroxide-sample-standardized-2--sample-percent", 2.9936, true],
  ["sample-mean-of-trials--sample-mean-percent", 2.9936, true],
  ["peroxide-sample-standardized-3--sample-percent", 5.9872, true],
  ["peroxide-sample-standardized-4--sample-percent", 5.9872, true],
  ["sample-mean-of-trials-2--sample-mean-percent", 5.9872, true],
];
const TRIALS = ["permanganate-standardization", "permanganate-standardization-2", "permanganate-standardization-3", "peroxide-sample-standardized",
  "peroxide-sample-standardized-2", "peroxide-sample-standardized-3", "peroxide-sample-standardized-4"];

describe("The hydrogen peroxide titration, from the titration pack's parts", () => {
  it("goes together in the Studio as saved, with the lab's own chemistry, bottles and words", async () => {
    const saved = await evidence();
    expect(await inTheStudio()).toEqual(saved);
    const lab = await shippedLab();
    // The three chemistries are the lab's, number for number: two came with the parts, one by hand.
    expect(saved.titrationModels).toEqual(lab.titrationModels);
    expect(saved.safetyNotes).toEqual(lab.safetyNotes);
    // One of each item serves every trial; each sample bottle is labelled and filled as the lab's.
    // The funnel follows the flask: Prepare a Burette conditions the burette through it (M11, 2026-11-27).
    expect(saved.bench.map((item) => item.definitionId)).toEqual(["ring-stand-clamp", "burette-50ml", "erlenmeyer-flask-250ml", "funnel",
      "reagent-bottle", "waste-beaker", "reagent-bottle", "reagent-bottle", "wash-bottle", "graduated-cylinder", "graduated-pipette-10ml", "pipette-pump",
      "sample-bottle", "sample-bottle"]);
    // The pipette lies on the bench with the pump fitted, and every draw into it and delivery from it needs the pump (M11, 2026-11-27).
    const pump = saved.bench.find((item) => item.id === "pipette-pump-1")!;
    expect([pump.label, pump.location, pump.snapZoneId]).toEqual(["Pipette pump", "snapZone", "graduated-pipette-pump-seat"]);
    expect(saved.bench.find((item) => item.id === "graduated-pipette-1")!.location).toBe("workbench");
    expect(saved.parts.filter((part) => part.items["graduated-pipette-1"]).every((part) => part.items["pipette-pump-1"] === "pipette-pump-1")).toBe(true);
    for (const [benchId, shippedId] of [["analyte-bottle-2", "peroxide-sample-a"], ["analyte-bottle-3", "peroxide-sample-b"]]) {
      const item = saved.bench.find((entry) => entry.id === benchId)!;
      const shipped = lab.initialState.equipment.find((entry) => entry.id === shippedId)!;
      expect([item.label, item.contents.volumeMl, item.contents.concentration]).toEqual([shipped.label, shipped.contents.volumeMl, shipped.contents.concentration]);
    }
    expect(saved.parts.filter((part) => part.models?.["peroxide-sample"] === "sample-b-peroxide").map((part) => part.title)).toEqual(["Sample B trial 1", "Sample B trial 2"]);
  });

  it("builds clean and plays to the end: every trial passes, and so do the three averages", async () => {
    const { build } = await library();
    const result = await build(await evidence());
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    expect(built.lab.process.nodes).toHaveLength(206);
    // The 3D check plays every step; what it leaves are the branches no default answer takes, six in each trial
    // (both choices that send the student back, and the four steps of a restart).
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers: {} });
    // Prepare a Burette's seat-funnel and remove-funnel (M11 of the fidelity review of S00-S20) are two more steps, each
    // played once (test triage, 2026-11-28, group 6).
    expect([verdict.completes, verdict.steps]).toEqual([true, 1226]);
    expect(verdict.findings.every((finding) => finding.severity === "warning" && finding.kind === "unchecked-path")).toBe(true);
    expect(TRIALS.map((trial) => verdict.findings.filter((finding) => finding.instanceId === trial).length)).toEqual(TRIALS.map(() => 6));

    const played = autoPlay(built.lab, { answers: {} });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    expect(results(played.state)).toEqual(EXPECTED);
    // Each standardization takes 9.8 mL; Sample A 17.25 mL, Sample B 34.5 mL. The 250 mL waste container ends 218.3 mL
    // full, so it holds at most one more restarted trial: worth knowing before a class restarts several.
    expect(leftIn(played.state, LEFT)).toEqual({ "titrant-bottle-1": 89.4, "analyte-bottle-1": 70, "acid-bottle-1": 65, "analyte-bottle-2": 28,
      "analyte-bottle-3": 28, "wash-bottle-1": 236, "burette-1": 15.3, "waste-beaker-1": 218.3 });
  });

  it("plays the branches the 3D check leaves: a second purge, and a trial thrown out and done again", async () => {
    const { build } = await library();
    const built = builtOf(await build(await evidence()));
    // Each answer is given once, then left to the player: a step that sends the student back is never completed, so
    // the purge's answer goes after the second purge and the decision's once the rejected trial is in the waste.
    const answers: Record<string, string> = {
      "permanganate-standardization-2--check-tip": "Bubbles remain: purge again",
      "peroxide-sample-standardized-3--deliver-decide": "Dispose and restart trial",
    };
    const done: string[] = [];
    const played = autoPlay(built.lab, { answers, observe: (_state, node) => {
      if (!node) return;
      done.push(node.id);
      if (done.filter((id) => id === "permanganate-standardization-2--purge-tip-node").length === 2) delete answers["permanganate-standardization-2--check-tip"];
      if (node.id === "peroxide-sample-standardized-3--deliver-retry-dispose-node") delete answers["peroxide-sample-standardized-3--deliver-decide"];
    } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    const steps = (prefix: string) => done.filter((id) => id.startsWith(prefix)).map((id) => id.slice(prefix.length).replace(/-node$/, ""));
    expect(steps("permanganate-standardization-2--").slice(7, 11)).toEqual(["remove-funnel", "purge-tip", "purge-tip", "check-tip"]);
    const sampleB = steps("peroxide-sample-standardized-3--");
    expect(sampleB.slice(11, 20)).toEqual(["record-initial-burette", "deliver", "deliver-mix", "deliver-observe", "deliver-record-point",
      "deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse", "measure-aliquot"]);
    expect(sampleB.at(-1)).toBe("discard-mixture-discard-rinse");
    // The restarted trial is its second attempt, the first set aside; the second purge starts trial 2 at 0.40 mL.
    const record = (played.state as unknown as { titrationTrials: Record<string, { attempt?: number; initial?: number; delivered?: number }> }).titrationTrials;
    expect(record["peroxide-sample-standardized-3--deliver"]).toMatchObject({ attempt: 2, delivered: 34.5 });
    expect(record["permanganate-standardization-2--deliver"]).toMatchObject({ attempt: 1, initial: 0.4, delivered: 9.8 });
    expect(Object.keys((played.state as unknown as { titrationRejectedTrials?: object }).titrationRejectedTrials ?? {})).not.toHaveLength(0);
    expect(results(played.state)).toEqual(EXPECTED);
    // One more Sample B aliquot and its acid, one more 0.2 mL purge, and the rejected trial's mixture and rinse.
    expect(leftIn(played.state, LEFT)).toEqual({ "titrant-bottle-1": 88, "analyte-bottle-1": 70, "acid-bottle-1": 60, "analyte-bottle-2": 28,
      "analyte-bottle-3": 27, "wash-bottle-1": 234, "burette-1": 15.3, "waste-beaker-1": 227.7 });
  });
});
