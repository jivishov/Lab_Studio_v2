import { describe, expect, it } from "vitest";
import type { TechniqueDefinition } from "../../domain/types";
import { buildShippedExperiment } from "../check/shipped";
import { loadCatalogue, resolvePart } from "../experiment/catalogue";
import { checkedTechnique } from "../experiment/checkedTechnique";
import { readPublic } from "./support/publicFiles";

/**
 * The fidelity review of S00-S20 (Low, 2026-11-27): the experiment check's resolver took the parts as made, where
 * the player's checks each one as a shipped file. Both now use `checkedTechnique`.
 */
describe("checkedTechnique", () => {
  it("passes a part the library makes, under the file it ships as", async () => {
    const catalogue = await loadCatalogue(readPublic);
    const made = await resolvePart(catalogue, "filtration-3d", {});
    expect((await checkedTechnique(made, "public/techniques-3d/filtration-3d.json", "filtration-3d")).id).toBe("filtration-3d");
  });

  it("refuses a technique made under another id, and one that fails validation", async () => {
    const catalogue = await loadCatalogue(readPublic);
    const made = await resolvePart(catalogue, "filtration-3d", {});
    await expect(checkedTechnique(made, "public/techniques-3d/filtration-3d.json", "drying-3d"))
      .rejects.toThrow(`The parts library made "filtration-3d" for "drying-3d".`);
    await expect(checkedTechnique({ ...made, actions: undefined } as unknown as TechniqueDefinition, "public/techniques-3d/filtration-3d.json"))
      .rejects.toThrow();
  });

  it("lets the experiment check build each shipped experiment through it", async () => {
    for (const id of ["determine-sulfate-in-water", "hard-water-demo", "intro-filtration-demo"]) {
      expect((await buildShippedExperiment(readPublic, id)).ok).toBe(true);
    }
  });
});
