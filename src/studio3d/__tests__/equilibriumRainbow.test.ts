import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";

/**
 * Equilibrium Rainbow Display (stage S19, the qualitative tests pack, 2026-11-25): the shipped equilibrium-rainbow-display
 * lab built from catalogue parts. Four of its six systems (bromothymol blue, iron-thiocyanate, cobalt chloride and soda
 * water with methyl red): each stock made, portions stressed by concentration, removal, temperature and pressure, the
 * lab's predictions, approvals and evidence records between them, then six tubes set out in rainbow order in the display
 * rack (C3D_S19_QUALITATIVE_EVIDENCE.md).
 */
const SAVED = "S19_equilibrium_rainbow.experiment.json";

describe("The equilibrium rainbow display, from the qualitative pack's parts", () => {
  it("builds clean and plays to the end with the six colours in the rack", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const answers = saved.modelAnswers ?? {};
    // The glass thermometer has no scale the 3D bench can show (C58), so the bath step takes the teacher's temperature
    // and its model answer reads no thermometer (M4 of the S00–S20 fidelity review, 2026-11-27).
    expect(answers["check-bath-conditions"]).not.toMatch(/eye level|scale division/);
    expect(saved.steps!.find((group) => group.id === "bath-conditions")!.steps[0]).toMatchObject({
      input: { inputLabel: "The bath temperature your teacher gives and its uncertainty" },
    });
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 86]);
    // The known warnings: a portion of the cobalt stock carries all of the stock's undissolved 2 g of cobalt chloride
    // (the runtime moves a vessel's solid whole), and the bench is past the drawing line with seven dropper bottles.
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId ?? ""}`.trim())).toEqual([
      ...["cobalt-hot", "cobalt-water", "cobalt-chloride"].map((run) => `warning appears ${run}--take-portion-node`),
      "warning heavy-bench",
    ]);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    const slots = played.state.attachments
      .filter((relation) => relation.parentInstanceId === "rack-display")
      .sort((a, b) => a.zoneId.localeCompare(b.zoneId))
      .map((relation) => [relation.zoneId, played.state.equipmentInstances.find((item) => item.id === relation.childInstanceId)?.contents.visualState]);
    expect(slots).toEqual([
      ["sample-rack-slot-1", "equilibrium-red"],
      ["sample-rack-slot-2", "equilibrium-yellow-orange"],
      ["sample-rack-slot-3", "equilibrium-pale-yellow"],
      ["sample-rack-slot-4", "equilibrium-green"],
      ["sample-rack-slot-5", "equilibrium-blue"],
      ["sample-rack-slot-6", "equilibrium-violet"],
    ]);
  });
});
