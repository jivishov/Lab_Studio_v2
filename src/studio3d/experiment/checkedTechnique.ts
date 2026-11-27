import { assessBundledTechniqueCatalogPolicy } from "../../data/bundledCatalogPolicyBoundary";
import type { TechniqueDefinition } from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";

/**
 * A technique for a shipped experiment, checked as a shipped file is: validation, the id it was asked for when one
 * is given, then the bundled catalogue policy under `artifact`. The player's resolver (`labs3d.ts`) and the
 * experiment check's (`check/shipped.ts`) both use it, so the check judges what the player would open. The check
 * took the parts as made, unchecked, until 2026-11-27 (the fidelity review of S00-S20, Low).
 */
export const checkedTechnique = async (raw: TechniqueDefinition, artifact: string, id?: string): Promise<TechniqueDefinition> => {
  const validation = validateTechniqueDefinition(raw);
  if (!validation.ok || !validation.value) throw new Error(validation.errors.join("\n"));
  if (id !== undefined && validation.value.id !== id) throw new Error(`The parts library made "${validation.value.id}" for "${id}".`);
  await assessBundledTechniqueCatalogPolicy("public-bundle", artifact, validation.value);
  return validation.value;
};
