import type { EquipmentDefinition } from "../../domain/types";
import { threeDOnlyEquipmentExtension, v1EquipmentCatalog } from "../../equipment/catalog";

/**
 * Every kind the 3D Studio offers in its lists: the shared catalogue, which 2D lists too, then the kinds made for the 3D
 * player that 2D never lists (`threeDOnlyEquipmentExtension`, the pH paper strip; the verifiers' S2 of 2026-12-25). The
 * runtime and the 3D bench find both through `equipmentById`.
 */
export const studio3dEquipmentCatalog: readonly EquipmentDefinition[] = [
  ...v1EquipmentCatalog,
  ...threeDOnlyEquipmentExtension,
];
