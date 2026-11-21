import { sentenceEquipmentLabel } from "../../domain/equipmentLabels";
import { equipmentById } from "../../equipment/catalog";

/**
 * Words a teacher reads, shared by the Studio's editor (`studio/experiment/*`), the composer's problems
 * (`compose.ts`) and the checks (`check/*`). Before S18 the kind names had a copy in each of the first two, and the
 * list lived in the editor only.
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

/** "a", "a and b", "a, b and c". */
export const listText = (words: string[]): string =>
  words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
