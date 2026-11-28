import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { KNOWN_GAPS } from "../check/conservation";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";
import { results } from "./support/runState";

/**
 * What Makes Hard Water Hard? (stage S19, the vacuum filtration and drying pack, 2026-11-24): the shipped
 * hard-water-analysis lab built from catalogue parts. A practice run (weigh and dissolve sodium carbonate and calcium
 * chloride, precipitate, filter by suction, dry to constant mass), the plan and its approval, then for each of samples
 * C and D: measure 20 mL, precipitate with 12 mL of 0.50 M sodium carbonate, filter by suction, dry to constant mass
 * and work out the hardness; then the lab's comparison and report questions. One Büchner funnel and flask, one weigh
 * boat and one sample pipette serve every run, so the shelf holds the bench (C3D_S19_VACUUM_EVIDENCE.md).
 *
 * It also covers the automatic player lifting the last weighing's boat off the balance pan before the next item goes
 * on (`movesFor` in autoPlay.ts): the experiment weighs twice on one balance.
 */
const SAVED = "S19_hard_water_analysis.experiment.json";

describe("The hard water analysis, from the vacuum pack's parts", () => {
  it("builds clean and plays to the end: both samples' hardness passes", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    // The written questions take the experiment's model answers, as the Studio's check gives them.
    const answers = saved.modelAnswers ?? {};
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 240]);
    // The ledger's one known warning: filling the dropping pipette copies the carbonate reagent's dissolved salt
    // instead of sharing it out by volume, the runtime's own known gap since M14 of the fidelity review of S00-S20
    // (2026-11-27), so it warns and says why. (Wetting each paper drains into the side-arm flask since C2.)
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId}`)).toEqual([
      "warning appears precipitate-practice--fill-dropping-pipette-node",
    ]);
    expect(verdict.findings[0].message.endsWith(KNOWN_GAPS["copied-whole"].explanation)).toBe(true);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // 0.32 g and 0.56 g of calcium carbonate from 20 mL of each sample, concentrated 200-fold as the lab's samples are.
    expect(results(played.state).filter(([id]) => String(id).startsWith("hardness-"))).toEqual([
      ["hardness-c--hardness-mg-l", 80, true],
      ["hardness-d--hardness-mg-l", 140, true],
    ]);
  });
});
