import { describe, expect, it } from "vitest";
import { autoPlay } from "../check/autoPlay";
import { checkExperiment } from "../check/checkExperiment";
import { KNOWN_GAPS } from "../check/conservation";
import { builtOf, errors, evidence, library } from "./support/experimentLibrary";

/**
 * What's in That Bottle? Bonding in Unknown Solids (stage S19, the qualitative tests pack, 2026-11-25): the shipped
 * bonding-unknown-solids lab built from catalogue parts. Four knowns, one for each bond type, and four blind unknowns,
 * each tested in water (solubility, conductivity, pH), in hexanes and dry (magnet, melting); the lab's protocol,
 * classifier and identity steps between them (C3D_S19_QUALITATIVE_EVIDENCE.md). The instruments show the readings the
 * teacher prepared for each sample, and the automatic player reads them off.
 */
const SAVED = "S19_bonding_unknown_solids.experiment.json";
const SAMPLES = ["k1", "k2", "k3", "k4", "u1", "u2", "u3", "u4"];

describe("The bonding unknown solids lab, from the qualitative pack's parts", () => {
  it("builds clean and plays to the end, reading each sample's prepared results", async () => {
    const { build } = await library();
    const saved = await evidence(SAVED);
    const result = await build(saved);
    expect(errors(result.diagnostics)).toEqual([]);
    const built = builtOf(result);
    const answers = saved.modelAnswers ?? {};
    const verdict = checkExperiment({ lab: built.lab, parts: built.parts }, { answers });
    expect([verdict.completes, verdict.steps]).toEqual([true, 117]);
    // The known warnings: a waste beaker that already holds one sample's mixture takes the next pour's liquid but not
    // its 0.1 g of solid, so every pour after the first into each waste stream loses its solid from the ledger. It is
    // the runtime's own known gap (M14 of the fidelity review of S00-S20, 2026-11-27), so it warns and says why.
    expect(verdict.findings.map((finding) => `${finding.severity} ${finding.kind} ${finding.nodeId ?? ""}`.trim())).toEqual(
      SAMPLES.slice(1).flatMap((sample) => [`warning vanishes water-${sample}--dispose-node`, `warning vanishes hexanes-${sample}--dispose-node`]),
    );
    expect(verdict.findings.every((finding) => finding.message.endsWith(KNOWN_GAPS["waste-drops-solid"].explanation))).toBe(true);

    const played = autoPlay(built.lab, { answers: { ...answers } });
    expect([played.completes, (played as { stop?: unknown }).stop]).toEqual([true, undefined]);
    // What the learner recorded off the conductivity tester and the melting point apparatus, as the notebook holds it.
    const recorded = (sample: string, node: string) =>
      played.state.notebook.find((entry) => entry.nodeId === `${node.split(":")[0]}-${sample}--${node.split(":")[1]}-node`)?.value;
    const reads = (sample: string) => [recorded(sample, "water:read-conductivity"), recorded(sample, "dry:read-melting")];
    expect(SAMPLES.map((sample) => [sample, ...reads(sample)])).toEqual([
      ["k1", "Lamp lights", "Does not melt"],
      ["k2", "Lamp stays dark", "Melts"],
      ["k3", "Lamp stays dark", "Melts"],
      ["k4", "Lamp lights", "Does not melt"],
      ["u1", "Lamp lights", "Does not melt"],
      ["u2", "Lamp lights", "Does not melt"],
      ["u3", "Lamp stays dark", "Melts"],
      ["u4", "Lamp stays dark", "Melts"],
    ]);
  });
});
