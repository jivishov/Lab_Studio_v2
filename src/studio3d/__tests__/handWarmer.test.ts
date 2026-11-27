import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";
import { readRepoJson } from "./support/publicFiles";
import { roundedResults } from "./support/runState";

/**
 * Designing an Effective Hand Warmer (stage S19, the temperature-and-time pack, 2026-11-26): the shipped
 * hand-warmer-calorimetry lab's calibration and solids built from catalogue parts. Safety; the foam cup calorimeter's
 * heat capacity from 100 mL of water heated to 50 °C mixed into 100 mL at 20 °C; then 5.00 g each of magnesium
 * sulfate (twice), calcium chloride, ammonium nitrate and sodium acetate weighed and dissolved in 100 mL of water,
 * the highest temperature read (the lowest for ammonium nitrate, which cools the water), and the temperature change
 * and the heat worked out with the measured heat capacity; then the solids compared
 * (C3D_S19_TEMPERATURE_EVIDENCE.md).
 */
const SAVED = "S19_hand_warmer.experiment.json";

describe("The hand warmer, from the temperature-and-time pack's parts", () => {
  it("builds clean and plays to the end: two solids warm the water, one cools it", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const answers = saved.modelAnswers ?? {};
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 128]);
    expect(verdict.findings).toEqual([]);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // The cup takes up 25 J/°C, so the mixture settles at 34.565 °C and the probe shows 34.6; worked from what the
    // probe shows, the heat capacity comes out 22.9 J/°C. Each solid's highest (lowest) temperature is the one worked
    // out from the CRC enthalpy of solution for 5.00 g in 100 mL from 20 °C: 28.2, 27.9, 16.5 and 22.3 °C.
    expect(roundedResults(played.state)).toEqual([
      ["calibrate--cool-water-heat", 6108.64, true],
      ["calibrate--hot-water-heat", 6443.36, true],
      ["calibrate--calorimeter-constant", 22.926, true],
      ["dissolve-mgso4-1--temperature-change", 8.2, true],
      ["dissolve-mgso4-1--dissolving-heat", 3618.87, true],
      ["dissolve-mgso4-2--temperature-change", 8.2, true],
      ["dissolve-mgso4-2--dissolving-heat", 3618.87, true],
      ["dissolve-cacl2--temperature-change", 7.9, true],
      ["dissolve-cacl2--dissolving-heat", 3486.48, true],
      ["dissolve-nh4no3--temperature-change", -3.5, true],
      ["dissolve-nh4no3--dissolving-heat", -1544.64, true],
      ["dissolve-naoac--temperature-change", 2.3, true],
      ["dissolve-naoac--dissolving-heat", 1015.05, true],
    ]);
  });

  it("keeps the 2D lab's safety lines on gloves and on ammonium nitrate near heat (the fidelity review of S00-S20, H8)", async () => {
    const saved = await evidence(SAVED);
    const shipped = (readRepoJson("public/labs/hand-warmer-calorimetry.json") as { safetyNotes: string[] }).safetyNotes;
    expect(shipped).toContain("Keep ammonium nitrate away from heat and ignition sources.");
    expect(saved.safetyNotes.some((line) => /protective gloves/.test(line))).toBe(true);
    expect(saved.safetyNotes.some((line) => line.startsWith("Keep ammonium nitrate away from heat and ignition sources"))).toBe(true);
  });

  it("is played as the step card allows it, and stops where the card's button stays off (fidelity review, Low, 2026-11-27)", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const lab = structuredClone(builtOf(await build(saved)).lab);
    // Without its stirrer setting, the stir step is a bare observation: the runtime would take it, the card would not.
    const stir = lab.actions.find((action) => action.parameters.controlType === "stirrer")!;
    delete stir.parameters.controlType;
    const played = autoPlay(lab, { answers: { ...(saved.modelAnswers ?? {}) } });
    expect(played.completes).toBe(false);
    expect(played.stop).toMatchObject({ kind: "cannot-perform", actionId: stir.id,
      reason: "The step card's button stays off at this step: it has nothing it can record or submit." });
  });
});
