import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ContentState, RuntimeState } from "../../domain/types";
import { checkExperiment, FINDING_KINDS, formatVerdict } from "../check/checkExperiment";
import { checkPart } from "../check/checkPart";
import { isDeclaredChange, ledgerChanges, ledgerOf } from "../check/conservation";
import { buildShippedExperiment, judgeExperiments, judgeParts, report, type JudgedSubject } from "../check/shipped";
import { modelAnswers } from "./support/modelAnswers";

/**
 * The acceptance checks of stage S03 (composable 3D plan, 2026-11-10) on the shipped content: what
 * `npm run c3d:check` and `npm run c3d:check -- --parts` print. Every finding today's content raises is listed
 * below by subject, severity, kind and step, with the stage that removes it. A new finding, or one of these
 * going away, fails the test: change this list only with the change that causes it.
 */
const read = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

const listed = (subject: JudgedSubject): string[] =>
  subject.verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId ?? "-"}`);

// The filtration part's "Wet the paper" rinse names nothing to catch the water, so the runtime drops it (its rinse
// branch keeps washings only where a receiver is named). Removed when the filtration part says where the wetting
// water goes: S05's generic filtration part (the shipped twin file changes only with Emil's yes).
const WET_PAPER = "warning vanishes filtration--wet-paper-node";
// The chromatography parts' "Fill the capillary": the dye vial is written as a "mixture", which the runtime's
// transfer copies whole instead of sharing out, so the vial's 1 mg of dye appears again in the capillary. Its
// "Spot 1 to 3": the runtime's spot takes 0.005 mL from the capillary and records no amount on the paper. No stage
// owns either yet (S05 does not convert the chromatography parts; the spot is a runtime rule); see the S03 evidence note.
const chromatographyMaterial = (instanceId: string) => [
  `warning appears ${instanceId}--load-capillary-node`,
  `warning vanishes ${instanceId}--spot-1-node`,
  `warning vanishes ${instanceId}--spot-2-node`,
  `warning vanishes ${instanceId}--spot-3-node`,
];

const EXPERIMENTS: Record<string, { line: string; findings: string[] }> = {
  "intro-filtration-demo": {
    line: "ok   Precipitate and Filter Calcium Carbonate (intro-filtration-demo): completes in 33 steps; 1 warning",
    findings: [WET_PAPER],
  },
  "hard-water-demo": {
    line: "ok   Determine Water Hardness (hard-water-demo): completes in 59 steps; 1 warning",
    findings: [WET_PAPER],
  },
  "paper-chromatography": {
    line: "ok   Paper Chromatography (paper-chromatography): completes in 81 steps; 8 warnings",
    findings: [...chromatographyMaterial("trial-water"), ...chromatographyMaterial("trial-propanol")],
  },
};

// Today's parts have no defaults of their own, so each is checked with its bench and values in the first shipped
// experiment that uses it. S05 makes defaults compulsory and removes every "no-defaults" warning.
const NO_DEFAULTS = "warning no-defaults -";
// The chromatography part played alone stops at its Rf step, and two copies share their reading names: the Rf step
// finds each reading by `measurementPrefix`, which the compiler does not give a per-copy name, while it does give
// one to the readings themselves. That is B3 item 5, asked of Emil on 2026-11-10; it stays until his answer is built.
const CHROMATOGRAPHY_NAMES = ["error stops part--calculate-rf-node", "error shared-name copy-1--develop-node"];

const PARTS: Record<string, { line: string; findings: string[] }> = {
  "transfer-3d": {
    line: "ok   Transfer Liquid (transfer-3d): completes in 4 steps; 1 warning",
    findings: [NO_DEFAULTS],
  },
  "hard-water-precipitation-3d": {
    line: "ok   Hard-Water Calcium Carbonate Precipitation (hard-water-precipitation-3d): completes in 11 steps; 1 warning",
    findings: [NO_DEFAULTS],
  },
  "filtration-3d": {
    line: "ok   Filter a Precipitate (filtration-3d): completes in 13 steps; 2 warnings",
    findings: [NO_DEFAULTS, "warning vanishes part--wet-paper-node"],
  },
  // Alone, nothing records the filter paper's mass, which the filtration part records in an experiment. S05 gives
  // a part's needed results defaults; S08 connects them between parts.
  "drying-3d": {
    line: "FAIL Dry and Weigh a Precipitate (drying-3d): stops after 24 steps; 1 error, 1 warning",
    findings: [NO_DEFAULTS, "error stops part--precipitate-by-difference-node"],
  },
  "paper-chromatography-water-3d": {
    line: "FAIL Paper Chromatography (paper-chromatography-water-3d): stops after 28 steps; 2 errors, 4 warnings",
    findings: [...chromatographyMaterial("part"), ...CHROMATOGRAPHY_NAMES],
  },
  "paper-chromatography-propanol-3d": {
    line: "FAIL Paper Chromatography (2-propanol) (paper-chromatography-propanol-3d): stops after 30 steps; 2 errors, 4 warnings",
    findings: [...chromatographyMaterial("part"), ...CHROMATOGRAPHY_NAMES],
  },
  // Alone, there is no sample volume or precipitate mass to work from (measured by other parts in an experiment),
  // so the player cannot work out the answer. S05 gives a part's needed results defaults; S08 connects them.
  "hard-water-calculation-3d": {
    line: "FAIL Calculate Hardness (hard-water-calculation-3d): stops after 0 steps; 1 error",
    findings: ["error stops part--calculate-hardness-node"],
  },
  "measuring-volume-3d": {
    line: "ok   Measure Liquid Volume (measuring-volume-3d): completes in 5 steps; 1 warning",
    findings: [NO_DEFAULTS],
  },
};

const idOf = (subject: JudgedSubject): string => /\(([^()]+)\)$/.exec(subject.name)![1];

describe("S03 acceptance checks on the shipped 3D content", () => {
  it("judges each shipped experiment as the command prints it, with only the known findings", async () => {
    const subjects = await judgeExperiments(read, modelAnswers);
    expect(subjects.map(idOf)).toEqual(Object.keys(EXPERIMENTS));
    for (const subject of subjects) {
      const expected = EXPERIMENTS[idOf(subject)];
      expect(formatVerdict(subject.name, subject.verdict)[0], subject.name).toBe(expected.line);
      expect(listed(subject), subject.name).toEqual(expected.findings);
    }
    const printed = report(subjects);
    expect(printed.failed).toBe(false);
    expect(printed.lines.filter((line) => !line.startsWith(" "))).toEqual(Object.values(EXPERIMENTS).map((entry) => entry.line));
  }, 120_000);

  it("judges each shipped part as the command prints it, with only the known findings", async () => {
    const subjects = await judgeParts(read, modelAnswers);
    expect(subjects.map(idOf)).toEqual(Object.keys(PARTS));
    for (const subject of subjects) {
      const expected = PARTS[idOf(subject)];
      expect(formatVerdict(subject.name, subject.verdict)[0], subject.name).toBe(expected.line);
      expect(listed(subject), subject.name).toEqual(expected.findings);
      // A part that completes alone was also played as two copies, and both completed with their own results.
      if (subject.verdict.completes) expect(subject.verdict.twoCopies?.completes, subject.name).toBe(true);
    }
    expect(report(subjects).failed).toBe(true);
  }, 120_000);
});

describe("S03 checks on made-up cases", () => {
  const contents = (fields: Partial<ContentState>): ContentState =>
    ({ kind: "empty", label: "", solutes: [], contamination: [], wetState: "dry", visualState: "", ...fields }) as ContentState;
  const stateOf = (...items: Array<[string, ContentState]>): RuntimeState =>
    ({ equipmentInstances: items.map(([id, held]) => ({ id, definitionId: "beaker-250ml", label: id, location: "workbench", contents: held })) }) as unknown as RuntimeState;

  it("counts a precipitate once, a waste container by its packets, and reports material from nowhere", () => {
    const precipitate = { substance: "Calcium carbonate", massG: 0.0075, rinsed: false, dryness: "wet" as const };
    const before = ledgerOf(stateOf(
      ["beaker", contents({ kind: "mixture", volumeMl: 54, precipitate, solutes: [{ id: "calcium-carbonate", label: "Calcium carbonate", amount: 0.0075, unit: "g" }] })],
      ["waste", contents({ kind: "mixture", volumeMl: 10, wasteContents: [contents({ kind: "liquid", volumeMl: 10 })] })],
    ));
    expect(before.get("liquid")?.total).toBe(64);
    expect(before.get("precipitate:Calcium carbonate")?.total).toBe(0.0075);
    expect(before.has("dissolved:calcium-carbonate:g")).toBe(false);

    const after = ledgerOf(stateOf(
      ["beaker", contents({ kind: "mixture", volumeMl: 54, precipitate: { ...precipitate, massG: 0.01 } })],
      ["waste", contents({ kind: "mixture", volumeMl: 10, wasteContents: [contents({ kind: "liquid", volumeMl: 10 })] })],
    ));
    const [change] = ledgerChanges(before, after);
    expect(change).toMatchObject({ key: "precipitate:Calcium carbonate", gainedBy: ["beaker"], lostBy: [] });
    expect(change.amount).toBeCloseTo(0.0025, 9);
    expect(isDeclaredChange({ verb: "precipitate", parameters: {} } as never, change)).toBe(true);
    expect(isDeclaredChange({ verb: "transfer", parameters: {} } as never, change)).toBe(false);
  });

  it("reports a placeholder left in a step's text and a branch the player did not take", async () => {
    const result = await buildShippedExperiment(read, "intro-filtration-demo");
    if (!result.ok) throw new Error(result.diagnostics[0]?.message);
    const lab = structuredClone(result.built.lab);
    const [first, second, , fourth] = lab.process.nodes;
    first.title = "Measure {{config.sampleVolumeMl}} mL";
    lab.process.edges.push({ ...lab.process.edges.find((edge) => edge.from === second.id)!, to: fourth.id });
    const verdict = checkExperiment({ lab, parts: result.built.parts }, {});
    expect(verdict.findings.filter((finding) => finding.kind === "placeholder").map((finding) => finding.nodeId)).toEqual([first.id]);
    expect(verdict.findings.filter((finding) => finding.kind === "unchecked-path" && finding.nodeId === second.id)).toHaveLength(1);
  }, 60_000);

  it("refuses a part that is not a technique, and one with no defaults and nowhere to borrow them", async () => {
    expect((await checkPart({ id: "nothing" })).findings.map((finding) => finding.kind)).toEqual(["invalid"]);
    const transfer = await read("techniques-3d", "transfer-3d.json");
    const verdict = await checkPart(transfer);
    expect(verdict.completes).toBe(false);
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind}`)).toEqual(["error no-defaults"]);
  });

  it("keeps every kind of finding in one list", () => {
    expect(new Set(FINDING_KINDS).size).toBe(FINDING_KINDS.length);
  });
});
