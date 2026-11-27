import type { LabCompositionSourceDefinition, LabDefinition, TechniqueDefinition } from "../../domain/types";
import type { Lab3DSummary } from "../labs3dSetup";
import type { Lab3DPartLabel } from "./types";

/**
 * What the 3D build does to the compiler's output before the player sees it (moved here from `labs3d.ts` by
 * stage S01 of the composable 3D plan, 2026-11-09, unchanged). The fifth step, `withLabStopDistances`, is in
 * `prepared3d.ts`. `labs3d.ts` re-exports these under the same names.
 */

/** Compiled actions with the parameters their techniques authored, matched through the manifest's origins. */
export const authoredLabView = (lab: LabDefinition, techniques: ReadonlyMap<string, TechniqueDefinition>): LabDefinition => {
  const byActionId = new Map((lab.compositionManifest?.origins ?? []).filter((origin) => origin.actionId).map((origin) => [origin.actionId!, origin]));
  return {
    ...lab,
    actions: lab.actions.map((action) => {
      const origin = byActionId.get(action.id);
      const authored = origin && techniques.get(origin.techniqueId)?.actions.find((entry) => entry.id === origin.sourceActionId);
      return authored ? { ...action, parameters: structuredClone(authored.parameters) } : action;
    }),
  };
};

const CONFIG_TEXT = /\{\{\s*config\.([A-Za-z0-9_-]+)\s*\}\}/g;
/** What follows a value written in mol/L: " M" as a word of its own. */
const MOLAR_AFTER = /^\s+M\b/;

/**
 * A value as a step's text shows it. A molar concentration ("{{config.stockConcentrationM}} M") is written to three
 * significant figures, as a stock's label gives it, so 0.1 reads "0.100 M" (fidelity review of S00–S20, 2026-11-27);
 * a value too large or too small for that to stay plain decimal is shown as it is. Everything else is shown as it is.
 */
export const stepTextValue = (value: unknown, molar: boolean): string =>
  molar && typeof value === "number" && Number.isFinite(value) && Math.abs(value) >= 1e-6 && Math.abs(value) < 1000
    ? value.toPrecision(3)
    : String(value);

/**
 * The step text with each part's setup values in place. The compiler binds `{{config.*}}` in the parameters
 * but leaves a node's title and description as its technique wrote them, so "just below the
 * {{config.targetVolumeMl}} mL line" would reach the step card (fidelity review, 2026-10-10). The values are
 * the part's configuration in the configured source; a name the part does not configure is left as written.
 */
export const fillStepText = (lab: LabDefinition, configured: LabCompositionSourceDefinition): LabDefinition => {
  const values = new Map(configured.techniqueInstances.map((instance) => [instance.instanceId, instance.bindings.configuration]));
  const partOf = new Map((lab.compositionManifest?.origins ?? []).map((origin) => [origin.nodeId, origin.instanceId]));
  return {
    ...lab,
    process: {
      ...lab.process,
      nodes: lab.process.nodes.map((node) => {
        const configuration = values.get(partOf.get(node.id) ?? "");
        if (!configuration) return node;
        const fill = (text: string) => text.replace(CONFIG_TEXT, (whole, key: string, at: number) =>
          (key in configuration ? stepTextValue(configuration[key], MOLAR_AFTER.test(text.slice(at + whole.length))) : whole));
        return { ...node, title: fill(node.title), ...(node.description ? { description: fill(node.description) } : {}) };
      }),
    },
  };
};

/**
 * The compiled nodes in the order they run, from the start along the edges (Pack 3, 2026-10-10). The compiler
 * lists a lab's own steps before the parts' nodes, but the step card and the intro number the steps by their
 * place in the list. Nodes no walk reaches keep their order, after the walk.
 */
export const inRunOrder = (lab: LabDefinition): LabDefinition => {
  const byId = new Map(lab.process.nodes.map((node) => [node.id, node]));
  const order: string[] = [];
  for (let id: string | undefined = lab.process.startNodeId; id && byId.has(id) && !order.includes(id);
    id = lab.process.edges.find((edge) => edge.from === id && !order.includes(edge.to))?.to) order.push(id);
  const rest = lab.process.nodes.filter((node) => !order.includes(node.id));
  return { ...lab, process: { ...lab.process, nodes: [...order.map((id) => byId.get(id)!), ...rest] } };
};

/** Each compiled node's part, in the order the parts run: a technique's node by its origin, a lab step by its group. */
export const labPartLabels = (lab: LabDefinition, summary: Lab3DSummary): Map<string, Lab3DPartLabel> => {
  const labels = new Map<string, Lab3DPartLabel>();
  const label = (index: number): Lab3DPartLabel => ({ index: index + 1, count: summary.parts.length, title: summary.parts[index].title });
  for (const origin of lab.compositionManifest?.origins ?? []) {
    const index = summary.parts.findIndex((part) => part.instanceId === origin.instanceId && !part.nodeIds);
    if (index >= 0) labels.set(origin.nodeId, label(index));
  }
  const nodeIds = new Set(lab.process.nodes.map((node) => node.id));
  summary.parts.forEach((part, index) => {
    for (const nodeId of part.nodeIds ?? []) if (nodeIds.has(nodeId)) labels.set(nodeId, label(index));
  });
  return labels;
};
