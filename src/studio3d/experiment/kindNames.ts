import { sentenceEquipmentLabel } from "../../domain/equipmentLabels";
import { equipmentById } from "../../equipment/catalog";

/**
 * A kind of equipment in a teacher's words, from the catalogue's name. One place for the Studio's edits
 * (`studio/experiment/experimentEdits.ts`), the composer's problems (`compose.ts`) and the bench's weight
 * (`check/benchCost.ts`); before S18 the first two each had a copy.
 */

/** A kind of equipment by the catalogue's name, as a sentence uses it: "250 mL beaker", "Erlenmeyer flask". */
export const kindName = (definitionId: string): string => {
  const label = equipmentById.get(definitionId)?.label;
  return label ? sentenceEquipmentLabel(label) : definitionId;
};

/** A kind of equipment as a teacher reads it, with its article: "a 250 mL beaker", "an Erlenmeyer flask". */
export const kindText = (definitionId: string): string => {
  const noun = kindName(definitionId);
  return `${/^[aeiou8]/i.test(noun) ? "an" : "a"} ${noun}`;
};
