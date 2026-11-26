import { describe, expect, it } from "vitest";
import type { TitrationModelDefinition } from "../../domain/types";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import type { PartContentsMaterial } from "../experiment/partSheet";
import { blankExperiment, setContentsMaterial, setExperimentInfo, writeBenchItem } from "../studio/experiment/experimentEdits";
import { builtOf, errors, evidence as saved, library, studioSession } from "./support/experimentLibrary";
import { readPublic } from "./support/publicFiles";

/**
 * Acid-Base Titration (stage S19, the titration pack, 2026-11-24): the pack's acid-base parts on one bench, as the
 * shipped acid-base titration runs them (`public/labs/acid-base-titration.json`): the burette prepared with the
 * 0.100 M NaOH, then one titration of 25 mL of the unknown acetic acid to the phenolphthalein endpoint, the pH read
 * there, and the acid's molarity worked out. The experiment's words, safety notes, bottles and chemistry are that
 * lab's; its own description is the pack's. Of the lab's four learning goals the first is left out: it has the funnel
 * used for conditioning, and in 3D Prepare a Burette conditions the burette straight from the bottle.
 *
 * It is put together here with the Studio's own controls, as a teacher would, and saved in the evidence folder.
 */
const SAVED = "S19_acid_base_titration.experiment.json";
const evidence = () => saved(SAVED);

interface ShippedLab {
  title: string;
  audience: string;
  learningGoals: string[];
  safetyNotes: string[];
  titrationModels: TitrationModelDefinition[];
  initialState: { equipment: Array<{ id: string; label: string; contents: { volumeMl?: number; concentration?: unknown } }> };
}
const shippedLab = async () => (await readPublic("labs", "acid-base-titration.json")) as ShippedLab;

/** The experiment, put together in the Studio one control at a time. */
const inTheStudio = async () => {
  const { catalogue, toAdd } = await library();
  const lab = await shippedLab();
  const studio = studioSession({ catalogue, toAdd }, setExperimentInfo(blankExperiment(), {
    title: lab.title,
    description: "Prepare the burette with 0.100 M NaOH, then titrate 25 mL of an unknown acetic acid to the first lasting pink of phenolphthalein, read the pH at that endpoint, and calculate the acid's molarity.",
    audience: lab.audience,
    learningGoals: lab.learningGoals.slice(1),
    safetyNotes: lab.safetyNotes,
  }));
  const prepare = await studio.add("burette-preparation-3d", "Prepare the burette");
  // The burette is prepared with the base: the titrant named and filled as the lab's `naoh-bottle-1`, its name and
  // contents as the titration part gives them, then its amount and concentration on the bench.
  const sheet = (id: string) => catalogue.parts.find((entry) => entry.id === id)!;
  const titrant = (part: string) => sheet(part).materials.find((entry) => entry.id === "titrant") as PartContentsMaterial;
  studio.edit((document) => setContentsMaterial(document, prepare, titrant("burette-preparation"), titrant("indicator-titration").defaultValue));
  const bottle = studio.document.bench.find((item) => item.id === studio.part(prepare).items["titrant-bottle-1"])!;
  const naoh = lab.initialState.equipment.find((item) => item.id === "naoh-bottle-1")!;
  studio.edit((document) => writeBenchItem(document, { ...bottle, contents: { ...bottle.contents, volumeMl: naoh.contents.volumeMl, concentration: naoh.contents.concentration } } as never));

  const trial = await studio.add("indicator-titration-3d", "Titrate the unknown acid");
  studio.share(trial, prepare, ["ring-stand-1", "titration-flask-1", "titrant-bottle-1", "waste-beaker-1"]);
  // The Studio names the saved file from the title and keeps a new experiment's id; it is given one here, as each
  // experiment S19 saved has.
  studio.edit((document) => ({ ...document, id: "acid-base-endpoint-titration" }));
  return studio.document;
};

/** What a run leaves in each bottle, the burette and the waste, to 0.01 mL. */
const LEFT = ["titrant-bottle-1", "analyte-bottle-1", "indicator-dropper-1", "wash-bottle-1", "burette-1", "waste-beaker-1"];
const leftIn = (state: { equipmentInstances: Array<{ id: string; contents: { volumeMl?: number } }> }) =>
  Object.fromEntries(LEFT.map((id) => [id, Math.round((state.equipmentInstances.find((item) => item.id === id)!.contents.volumeMl ?? 0) * 100) / 100]));
const readings = (state: { measurements: Array<{ id: string; value?: unknown }> }) => state.measurements.map((entry) => [entry.id, entry.value]);
/**
 * The trial's readings and result, as the lab's chemistry gives them: the burette read at 0.20 mL after the 0.2 mL
 * purge, 25 mL of the 0.0992 M acid, the first lasting pink at 24.80 mL of 0.100 M NaOH (25.00 on the burette), pH 8.73
 * there, and 0.0992 M worked back.
 */
const READINGS = [
  ["indicator-titration--initial-reading", 0.2],
  ["indicator-titration--aliquot", 25],
  ["indicator-titration--final-reading", 25],
  ["indicator-titration--endpoint-ph", 8.73],
];
const RESULT = [["indicator-titration--acid-molarity", 0.0992, true]];
const results = (state: { calculations: Array<{ id: string; value?: unknown; passed?: unknown }> }) =>
  state.calculations.map((entry) => [entry.id, entry.value, entry.passed]);
/** The steps of the titration part a run took, by their own names. */
const trialSteps = (done: string[]) =>
  done.filter((id) => id.startsWith("indicator-titration--")).map((id) => id.slice("indicator-titration--".length).replace(/-node$/, ""));

describe("The acid-base titration, from the titration pack's parts", () => {
  it("goes together in the Studio as saved, with the lab's own chemistry, bottles and words", async () => {
    const saved = await evidence();
    expect(await inTheStudio()).toEqual(saved);
    const lab = await shippedLab();
    expect(saved.titrationModels).toEqual(lab.titrationModels);
    expect(saved.safetyNotes).toEqual(lab.safetyNotes);
    expect(saved.learningGoals).toEqual(lab.learningGoals.slice(1));
    expect(saved.parts.map((part) => part.title)).toEqual(["Prepare the burette", "Titrate the unknown acid"]);
    // One item for each of the lab's eleven; the acid and the base are in the bench's sample and reagent bottles (C23).
    expect(saved.bench.map((item) => item.definitionId)).toEqual(["ring-stand-clamp", "burette-50ml", "erlenmeyer-flask-250ml", "reagent-bottle",
      "waste-beaker", "sample-bottle", "graduated-cylinder", "phenolphthalein-dropper", "ph-meter", "funnel", "wash-bottle"]);
    const BOTTLES = [["titrant-bottle-1", "naoh-bottle-1"], ["analyte-bottle-1", "unknown-acid-bottle-1"], ["indicator-dropper-1", "phenolphthalein-dropper-1"],
      ["wash-bottle-1", "titration-rinse-water"]];
    for (const [benchId, shippedId] of BOTTLES) {
      const item = saved.bench.find((entry) => entry.id === benchId)!;
      const shipped = lab.initialState.equipment.find((entry) => entry.id === shippedId)!;
      expect([item.label, item.contents.volumeMl, item.contents.concentration], benchId).toEqual([shipped.label, shipped.contents.volumeMl, shipped.contents.concentration]);
    }
  });

  it("builds clean and plays to the end: the acid's molarity passes", async () => {
    const { build } = await library();
    const result = await build(await evidence());
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    expect(built.lab.process.nodes).toHaveLength(36);
    // The 3D check plays every step; what it leaves are the six branches no default answer takes, as in every trial.
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers: {} });
    expect([verdict.completes, verdict.steps]).toEqual([true, 208]);
    expect(verdict.findings.map((finding) => `${finding.kind} ${finding.nodeId}`)).toEqual([
      "check-tip", "deliver-decide", "deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse", "deliver-retry-reset",
    ].map((step) => `unchecked-path indicator-titration--${step}-node`));

    const done: string[] = [];
    const played = autoPlay(built.lab, { answers: {}, observe: (_state, node) => { if (node) done.push(node.id); } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    expect(readings(played.state)).toEqual(READINGS);
    expect(results(played.state)).toEqual(RESULT);
    // Once the endpoint is accepted: the burette read, the pink confirmed, the pH meter placed, readied, dipped and read,
    // the burette's reading recorded, the molarity worked out, and the flask emptied and rinsed to waste.
    expect(trialSteps(done).slice(-13)).toEqual(["deliver-decide", "deliver-read-final", "observe-endpoint", "place-ph-meter",
      "confirm-ph-meter-ready", "immerse-probe", "read-endpoint-ph", "record-endpoint-ph", "record-final-burette", "calculate", "discard-mixture",
      "discard-mixture-rinse", "discard-mixture-discard-rinse"]);
    // 1 mL conditions the burette and 50 fill it; the waste takes the rinsate, the purge, the titrated mixture and its rinse.
    expect(leftIn(played.state)).toEqual({ "titrant-bottle-1": 69, "analyte-bottle-1": 95, "indicator-dropper-1": 29.9, "wash-bottle-1": 498,
      "burette-1": 25, "waste-beaker-1": 53.1 });
  });

  it("plays the branches the 3D check leaves: a second purge, and the trial thrown out and done again", async () => {
    const { build } = await library();
    const built = builtOf(await build(await evidence()));
    // Each answer is given once, then left to the player, as in the hydrogen peroxide experiment's test.
    const answers: Record<string, string> = {
      "indicator-titration--check-tip": "Bubbles remain: purge again",
      "indicator-titration--deliver-decide": "Dispose and restart trial",
    };
    const done: string[] = [];
    const played = autoPlay(built.lab, { answers, observe: (_state, node) => {
      if (!node) return;
      done.push(node.id);
      if (done.filter((id) => id === "indicator-titration--purge-tip-node").length === 2) delete answers["indicator-titration--check-tip"];
      if (node.id === "indicator-titration--deliver-retry-dispose-node") delete answers["indicator-titration--deliver-decide"];
    } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // The thrown-out trial starts again from seating the funnel: the burette is refilled and purged before it is read.
    expect(trialSteps(done).slice(0, 25)).toEqual(["seat-funnel", "refill-burette", "purge-tip", "purge-tip", "check-tip", "remove-funnel",
      "read-initial-burette", "record-initial-burette", "measure-aliquot", "transfer-aliquot", "add-indicator", "deliver", "deliver-mix",
      "deliver-observe", "deliver-record-point", "deliver-retry-dispose", "deliver-retry-dispose-rinse", "deliver-retry-dispose-discard-rinse",
      "seat-funnel", "refill-burette", "purge-tip", "check-tip", "remove-funnel", "read-initial-burette", "record-initial-burette"]);
    const record = (played.state as unknown as { titrationTrials: Record<string, { attempt?: number; initial?: number; delivered?: number }> }).titrationTrials;
    expect(record["indicator-titration--deliver"]).toMatchObject({ attempt: 2, initial: 0.2, delivered: 24.8 });
    expect(Object.keys((played.state as unknown as { titrationRejectedTrials?: object }).titrationRejectedTrials ?? {})).toEqual(["indicator-titration--deliver"]);
    expect(readings(played.state)).toEqual(READINGS);
    expect(results(played.state)).toEqual(RESULT);
    // A second 25 mL of acid, 0.1 mL more indicator, the extra purge and the first 0.05 mL, and the rejected trial's
    // mixture and rinse.
    expect(leftIn(played.state)).toEqual({ "titrant-bottle-1": 68.55, "analyte-bottle-1": 70, "indicator-dropper-1": 29.8, "wash-bottle-1": 496,
      "burette-1": 25, "waste-beaker-1": 80.65 });
  });
});
