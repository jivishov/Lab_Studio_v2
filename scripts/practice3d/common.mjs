/**
 * Shared builders for the Pack 2 3D practice techniques (decided 2026-10-05,
 * `planning/2026-09-23_lab-studio-3d/proposals/PACK2_ATOMIZATION.md`, decision 1).
 *
 * A practice version is a technique of its own: its own id, starting bench and teacher settings,
 * listed in `public/techniques-3d/index.json` and never in `public/techniques/index.json`, so the
 * 2D catalogue, its pack order and the three 2D labs that compose the lab-bound originals are
 * untouched. Each module in this folder describes one practice version; `build.mjs` writes them.
 */

import { presetOf } from "../../src/studio3d/experiment/specialise.ts";
import { action, INVALID_CASES, node } from "../../src/studio3d/experiment/labSteps.ts";

/** The step builders, shared with the experiments' lab steps since stage S07 (2026-11-10): one implementation, in `labSteps.ts`. */
export { action, INVALID_CASES, node };

export const emptyContents = () => ({
  kind: "empty",
  label: "empty",
  solutes: [],
  contamination: [],
  wetState: "dry",
  visualState: "empty",
});

/** One starting item. `contents` defaults to empty; the location defaults to the tray ("shelf"). */
export const item = (id, definitionId, label, contents = emptyContents(), location = "shelf") => ({
  id,
  definitionId,
  label,
  location,
  contents,
});

/**
 * The whole technique. Process edges run node to node in order; the composition's roles come from
 * the actions' role bindings, matched to the starting items of the bound definitions.
 */
export const technique = ({ id, title, learningGoal, equipment, actions, nodes, slots, evidenceOutputs, successActionId, tags, legacyActionEffects = [], requiredEquipment }) => {
  const roles = new Map();
  for (const entry of actions) {
    for (const [roleId, definitionId] of Object.entries(entry.equipmentRoleBindings ?? {})) {
      const role = roles.get(roleId) ?? { roleId, required: true, allowedDefinitionIds: [], sourceInstanceIds: [] };
      if (!role.allowedDefinitionIds.includes(definitionId)) role.allowedDefinitionIds.push(definitionId);
      const named = [entry.parameters.sourceInstanceId, entry.parameters.targetInstanceId, entry.parameters.equipmentInstanceId,
        entry.parameters.instrumentInstanceId, entry.parameters.washingsReceiverInstanceId, entry.parameters.toolInstanceId,
        entry.parameters.vesselInstanceId, entry.parameters.attachmentChildInstanceId, entry.parameters.attachmentParentInstanceId]
        .filter((value) => typeof value === "string");
      const instances = equipment.filter((e) => e.definitionId === definitionId);
      // Where an action names the instance, that one; where it names none, every instance of the kind.
      const chosen = instances.filter((e) => named.includes(e.id));
      for (const instance of chosen.length ? chosen : instances) {
        if (!role.sourceInstanceIds.includes(instance.id)) role.sourceInstanceIds.push(instance.id);
      }
      roles.set(roleId, role);
    }
  }
  const first = nodes[0];
  const last = nodes.at(-1);
  return {
    id,
    title,
    learningGoal,
    requiredEquipment: requiredEquipment ?? [...new Set(equipment.map((e) => e.definitionId))],
    initialState: { equipment },
    actions,
    process: {
      startNodeId: first.id,
      nodes,
      edges: nodes.slice(1).map((next, i) => ({ from: nodes[i].id, to: next.id, label: "Next", condition: { type: "validationPassed" } })),
    },
    successCriteria: [{ id: `${id}-success`, type: "actionEvidence", label: `Action ${successActionId} was completed.`, actionId: successActionId }],
    commonMistakes: INVALID_CASES,
    resetBehavior: "resetTechnique",
    metadata: { version: "1.0.0", author: "Lab Studio", updatedAt: "2026-10-05T00:00:00.000Z", tags: ["technique", "practice-3d", ...tags] },
    composition: {
      schemaVersion: 1,
      ports: [
        { id: "entry", kind: "entry", nodeId: first.id, label: "Entry" },
        { id: "exit", kind: "exit", nodeId: last.id, label: "Exit" },
      ],
      equipmentRoles: [...roles.values()],
      modelSlots: [],
      configurationSlots: slots,
      approvalGates: [],
      variants: [],
      evidenceOutputs,
      completion: {
        exitPortIds: ["exit"],
        requiredEvidenceOutputIds: evidenceOutputs.map((output) => output.id),
        requiredValidationRuleIds: [`${id}-success`],
      },
      // A practice version plays alone in 3D; no lab composes it (decision 1A).
      catalogDisposition: "standalone-practice",
      legacyActionEffects,
    },
  };
};

/**
 * Checking the empty balance reads zero before a technique's first weighing (decided 2026-10-06, the Pack 2
 * fidelity review): nothing is on the pan, so the item weighed next is itself the mass read. The action and
 * its process node; the 3D player lights the balance's TARE key for it. `decimals` is the balance's resolution: Pack 2's
 * 3D weighings on the analytical balance read to 0.0001 g (Pack 3 decision 9, 2026-10-10), Heat and Reweigh's to 0.001 g.
 */
export const zeroEmptyBalance = (id, balanceInstanceId, decimals = 3) => [
  action(id, "observe", "Zero the balance", {
    instrumentInstanceId: balanceInstanceId,
    instrumentDefinitionId: "analytical-balance",
    balanceOperation: "zero",
    tag: `${id}-done`,
    note: `The empty balance reads ${(0).toFixed(decimals)} g.`,
  }, {
    atomId: "atom.observe.zero-empty-balance",
    evidence: [],
    interaction: { type: "recordNotebook", valueParameter: "tag" },
    roles: { "balance-instrument": "analytical-balance" },
    success: "The empty balance reads zero.",
  }),
  node(id, "Zero the balance",
    `With the pan empty and the draft-shield doors closed, check that the balance reads ${(0).toFixed(decimals)} g, and press TARE if it does not.`,
    { notebookTag: `${id}-done` }),
];

/** The legacy effect of a record or observation that writes only evidence (the policy allows these for records). */
export const evidenceEffect = (actionId) => ({
  actionId,
  effect: { classes: ["evidence-recording"], targets: [{ domain: "evidence" }] },
});

/**
 * The composable twin of a practice version (D8, decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`,
 * "E0 design"): the same steps for a 3D lab to compose, without the steps that stand in for a technique
 * played before it (`dropSteps`, action ids) and without the slots that only fill the practice bench
 * (`dropSlots`). The starting items stay as the roles' source instances; a lab binds each to its own item
 * and the compiler drops the technique's bench, so contents that name a dropped slot are emptied.
 * Throws when a dropped slot is used anywhere but the bench or a dropped step, or a reference is undeclared.
 *
 * Since stage S04 (2026-11-10) this is a preset of the part with no sheet: the generic parts' code
 * (`presetOf` in `src/studio3d/experiment/specialise.ts`) leaves the steps and slots out, the same code the
 * browser specialises a part with. A twin that puts other equipment in place is a generic part's preset now
 * (`parts/transfer.mjs`), so the old `swapEquipment` option is gone.
 */
export const twinOf = (practice, { id, dropSteps = [], dropSlots = [] }) =>
  presetOf(practice, undefined, { id, composable: true, choices: { dropSteps, dropSlots } });

/**
 * A setup field's value in a 3D lab module: a part's slot or a bench volume filled from the setup page.
 * `offset` is added to a number field's value: Measure Liquid Volume's pour stops 1 mL under the sample's line.
 */
export const setup = (fieldId, offset) => ({ setup: fieldId, ...(offset ? { offset } : {}) });

/**
 * A 3D lab module's content as an experiment document (`src/studio3d/experiment/document.ts`, stage S07,
 * 2026-11-10): each part names its technique by id and gives its slots' `values`. The modules go once the
 * documents under `experiments/` replace them.
 */
export const experiment = (module) => ({
  format: "lab-studio-experiment",
  formatVersion: 1,
  ...module,
  // A part already in the document's shape (hard water spreads intro's) stays as it is.
  parts: module.parts.map((part) => {
    if (!part.technique) return part;
    const { instanceId, title, technique, items, configuration, models, preserveIds } = part;
    return { instanceId, ...(title ? { title } : {}), part: technique.id, items, values: configuration, ...(models ? { models } : {}),
      ...(preserveIds ? { preserveIds } : {}) };
  }),
});

/**
 * Lab steps, as the experiment document describes them (`DocumentLabStep`); `expandLabStep` in
 * `src/studio3d/experiment/labSteps.ts` turns each into its action and node when the experiment is composed.
 */
export const labRecord = (id, title, description, options = {}) => ({ kind: "record", id, title, description, ...options });
export const labCalculation = (id, title, description, parameters) => ({ kind: "calculation", id, title, description, parameters });
export const labApproval = (id, title, description, options = {}) => ({ kind: "approval", id, title, description, ...options });
