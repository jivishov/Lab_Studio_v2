import type { Equipment3DEntry } from "./types";

/**
 * Parts a model switches on and off: the ones its apparatus state picks (`stateObjects`, Pack 2's Heat and Reweigh:
 * a crucible's lid on or askew, a burner's flame and air ports) and the ones its form picks (`forms`: a filter paper
 * flat, folded, as a cone or dished). `listed` is every part the switch names and `shown` the ones drawn now. The bench
 * hides the others (`BenchEngine.applyForm`), and the bench's cost (S18, `check/benchCost.ts`) leaves them out, so
 * both read the rule from here.
 */
export interface SwitchedParts {
  shown: Set<string>;
  listed: Set<string>;
}

type Apparatus = Readonly<Record<string, string | number | boolean>>;

/**
 * The parts an item's apparatus state shows, and every part those states name; undefined when the model has none.
 * The values of a group's `stateKeys`, joined by "/", pick its parts; a value not listed falls back to its first key's
 * value alone, then to the group's `default`.
 */
export const stateParts = (
  model: Pick<Equipment3DEntry, "stateObjects"> | undefined,
  apparatus: Apparatus | undefined,
): SwitchedParts | undefined => {
  const groups = model?.stateObjects;
  if (!groups?.length) return undefined;
  const shown = new Set<string>();
  const listed = new Set<string>();
  for (const group of groups) {
    for (const names of Object.values(group.objects)) names.forEach((name) => listed.add(name));
    const values = group.stateKeys.map((stateKey) => String(apparatus?.[stateKey] ?? ""));
    const parts = group.objects[values.join("/")] ?? group.objects[values[0]] ?? group.objects[group.default] ?? [];
    parts.forEach((name) => shown.add(name));
  }
  return { shown, listed };
};

/** The parts an item's form shows, and every part the model's forms name; undefined when the model has no forms. */
export const formParts = (
  model: Pick<Equipment3DEntry, "forms"> | undefined,
  form: string | undefined,
): SwitchedParts | undefined => {
  const forms = model?.forms;
  if (!forms) return undefined;
  return { shown: new Set(forms[form ?? ""] ?? []), listed: new Set(Object.values(forms).flat()) };
};

/** Every part an item's model hides now: the parts its state and its form name but do not show. */
export const hiddenParts = (
  model: Pick<Equipment3DEntry, "stateObjects" | "forms"> | undefined,
  apparatus: Apparatus | undefined,
  form: string | undefined,
): string[] => {
  const hidden = new Set<string>();
  for (const parts of [stateParts(model, apparatus), formParts(model, form)]) {
    parts?.listed.forEach((name) => { if (!parts.shown.has(name)) hidden.add(name); });
  }
  return [...hidden].sort();
};
