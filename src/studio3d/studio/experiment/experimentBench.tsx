import { useMemo } from "react";
import type { EquipmentInstance, LabDefinition } from "../../../domain/types";
import { isSetupValue, type DocumentBenchItem, type ExperimentDocument } from "../../experiment/document";
import type { StartingBenchSource } from "../BenchSetupView";
import { exposeBenchVolume, setupValueOf, unexposeBenchVolume, writeBenchItem } from "./experimentEdits";
import type { ExperimentController } from "./useExperimentDraft";

/**
 * The experiment's starting bench (stage S09 of the composable 3D plan, 2026-11-11): the shared starting-bench
 * drawing, fed from the last build's lab with each bench item as the document has it now, so a move shows at once
 * and not only after the next build. A move, a seat, a return to the shelf or a change of contents is one `edit`
 * of the document's bench (`writeBenchItem`). Nothing is added or removed here: each item comes with a part and
 * leaves with the last part that uses it, and which item does a job is chosen in S10.
 */

/**
 * A bench item as the learner starts with it: a starting volume set on the "Before you start" page is the volume
 * the page gives now, as the compiler fills it.
 */
export const startingInstance = (document: ExperimentDocument, item: DocumentBenchItem): EquipmentInstance => {
  const { volumeMl, ...contents } = item.contents;
  const volume = isSetupValue(volumeMl) ? setupValueOf(document, volumeMl) : volumeMl;
  return { ...item, contents: { ...contents, ...(volume !== undefined ? { volumeMl: Number(volume) } : {}) } };
};

/**
 * The lab the starting bench draws: the build's, with its starting items as the document has them now. An item the
 * document has dropped since the build is not drawn, and one it has gained is drawn after the others.
 */
export const benchLab = (document: ExperimentDocument, lab: LabDefinition): LabDefinition => {
  const items = new Map(document.bench.map((item) => [item.id, item]));
  const built = lab.initialState?.equipment ?? [];
  const builtIds = new Set(built.map((instance) => instance.id));
  const equipment = [
    ...built.flatMap((instance) => { const item = items.get(instance.id); return item ? [startingInstance(document, item)] : []; }),
    ...document.bench.filter((item) => !builtIds.has(item.id)).map((item) => startingInstance(document, item)),
  ];
  return { ...lab, initialState: { ...lab.initialState, equipment } };
};

/** Where a starting volume is set, when the "Before you start" page sets it. */
export const setBeforeText = (document: ExperimentDocument, item: DocumentBenchItem | undefined): string | undefined => {
  const value = item?.contents.volumeMl;
  if (!isSetupValue(value)) return undefined;
  const field = document.setup.find((entry) => entry.id === value.setup);
  if (!field) return undefined;
  const unit = field.unit ? ` ${field.unit}` : "";
  return value.offset
    ? `Worked out from “${field.label}” on the “Before you start” page: ${value.offset < 0 ? "minus" : "plus"} ${Math.abs(value.offset)}${unit}.`
    : `Set on the “Before you start” page: “${field.label}”.`;
};

export const useExperimentBench = (experiment: ExperimentController): StartingBenchSource => {
  const { document, good, edit, selection, setSelection } = experiment;
  const lab = useMemo(() => (good ? benchLab(document, good.built.lab) : undefined), [document, good]);
  const itemOf = (id: string) => document.bench.find((entry) => entry.id === id);
  return {
    lab,
    readOnly: false,
    selectedId: selection?.kind === "item" ? selection.id : undefined,
    select: (id) => setSelection({ kind: "item", id }),
    authored: (id) => { const item = itemOf(id); return item ? startingInstance(document, item) : undefined; },
    write: (label, instance, options) => edit(label, (current) => writeBenchItem(current, instance),
      options?.select ? { selection: { kind: "item", id: instance.id } } : {}),
    setBefore: (instance, key) => (key === "volumeMl" ? setBeforeText(document, itemOf(instance.id)) : undefined),
    // The field takes the item's name until the teacher words it on the "Before you start" page.
    volumeBeforeClass: (instance, on) => {
      if (on) edit(`Show the starting volume of ${instance.label} before class`, (current) => exposeBenchVolume(current, instance.id, { label: `Starting volume of ${instance.label}` }));
      else edit(`Keep the starting volume of ${instance.label} fixed`, (current) => unexposeBenchVolume(current, instance.id));
    },
    cannotDraw: "The starting bench is drawn from the experiment once it builds. See Checks.",
  };
};
