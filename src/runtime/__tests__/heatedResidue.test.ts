/**
 * What a heated solid leaves, in the crucible's record (Lab Studio 3D's heated-residue settings, approved by Emil on
 * 2026-12-15; `planning/2026-09-23_lab-studio-3d/plan/designs/gap-heated-residue-contents.md`). The `heat-crucible`
 * bench operation with `residueMassG` rewrites the crucible's contents. With `residueSoluteId` and
 * `residueSoluteLabel` the crucible then holds that substance alone, at the residue's mass. Without them, the list is
 * written as it always was: any sodium hydrogen carbonate and sodium carbonate go, and sodium carbonate is added.
 *
 * The fixture starts where the heating starts: the crucible seated in the clay triangle, its lid askew and the flame
 * blue, as the steps before it leave them.
 */
import { describe, expect, it } from "vitest";
import { emptyContents } from "../../domain/types";
import type { ActionDefinition, ContentState, RuntimeState, TechniqueDefinition } from "../../domain/types";
import { validateTechniqueDefinition } from "../../domain/validation";
import { createRuntimeState, performRuntimeAction } from "../index";

const hydrate = (): ContentState => ({
  ...emptyContents(),
  kind: "solid",
  label: "Copper(II) sulfate pentahydrate",
  massG: 2,
  solutes: [{ id: "copper-sulfate-pentahydrate", label: "Copper(II) sulfate pentahydrate", amount: 2, unit: "g" }],
  wetState: "dry",
  visualState: "granular-solid",
});

const heat = (extra: ActionDefinition["parameters"]): ActionDefinition => ({
  id: "heat-sample",
  verb: "heat",
  label: "Heat the sample",
  atomId: "atom.heat.crucible-over-burner",
  parameters: {
    benchOperation: "heat-crucible",
    sourceDefinitionId: "crucible-with-lid",
    targetDefinitionId: "bunsen-burner",
    burnerInstanceId: "burner-1",
    burnerDefinitionId: "bunsen-burner",
    crucibleInstanceId: "crucible-1",
    crucibleDefinitionId: "crucible-with-lid",
    crucibleSeatZoneId: "ring-stand-crucible-seat",
    heatIntensity: "moderate",
    residueMassG: 1.2785,
    productLabel: "Anhydrous copper(II) sulfate",
    tag: "heat-sample-done",
    ...extra,
  },
  prerequisites: [],
  stateChanges: [],
  invalidCases: [],
  feedback: { success: "Heated.", invalid: "Not heated." },
  evidence: ["heat", "notebook"],
});

const technique = (action: ActionDefinition): TechniqueDefinition => ({
  id: "heated-residue-fixture",
  title: "Heated residue fixture",
  learningGoal: "Heat a hydrate to its anhydrous salt.",
  requiredEquipment: ["crucible-with-lid", "bunsen-burner", "ring-stand"],
  initialState: {
    equipment: [
      { id: "crucible-1", definitionId: "crucible-with-lid", label: "Crucible with lid", location: "workbench", contents: hydrate() },
      { id: "burner-1", definitionId: "bunsen-burner", label: "Bunsen burner", location: "workbench", contents: emptyContents() },
      { id: "stand-1", definitionId: "ring-stand", label: "Ring stand", location: "workbench", contents: emptyContents() },
    ],
  },
  actions: [action],
  process: {
    startNodeId: "heat-sample-node",
    nodes: [{
      id: "heat-sample-node", type: "action", title: "Heat", description: "Heat", actionId: "heat-sample",
      config: {}, validation: [], hints: [], feedback: { success: "ok", retry: "retry" },
    }],
    edges: [],
  },
  successCriteria: [],
  commonMistakes: [],
  resetBehavior: "resetTechnique",
  metadata: { version: "1.0.0", author: "fixture", updatedAt: "2026-12-15T00:00:00.000Z", tags: [] },
});

/** The bench as the steps before the heating leave it: seated, lid askew, flame blue. */
const readyToHeat = (definition: TechniqueDefinition): RuntimeState => {
  const state = createRuntimeState(definition);
  return {
    ...state,
    attachments: [{ id: "seat", parentInstanceId: "stand-1", childInstanceId: "crucible-1", zoneId: "ring-stand-crucible-seat",
      relationType: "placedOn", renderMode: "independent" }],
    apparatusStates: { ...state.apparatusStates, "crucible-1": { lid: "askew" }, "burner-1": { gas: "on", flame: "blue" } },
  };
};

const heated = (definition: TechniqueDefinition) =>
  performRuntimeAction(definition, readyToHeat(definition), { actionId: "heat-sample", verb: "heat" });

const crucible = (state: RuntimeState) => state.equipmentInstances.find((instance) => instance.id === "crucible-1")!;

describe("heat-crucible with the residue's substance named", () => {
  const named = technique(heat({ residueSoluteId: "copper-sulfate", residueSoluteLabel: "Copper(II) sulfate" }));

  it("validates", () => {
    expect(validateTechniqueDefinition(named).errors).toEqual([]);
  });

  it("leaves the crucible holding that substance alone, at the residue's mass", () => {
    const state = heated(named);
    expect(state.completedNodes).toContain("heat-sample-node");
    expect(crucible(state).contents).toMatchObject({
      kind: "solid",
      label: "Anhydrous copper(II) sulfate",
      massG: 1.2785,
      solutes: [{ id: "copper-sulfate", label: "Copper(II) sulfate", amount: 1.2785, unit: "g" }],
      visualState: "heated-residue",
    });
  });
});

describe("heat-crucible without the settings", () => {
  it("writes the list as before: the hydrate stays listed and sodium carbonate is added", () => {
    const state = heated(technique(heat({})));
    expect(crucible(state).contents.massG).toBe(1.2785);
    expect(crucible(state).contents.solutes).toEqual([
      { id: "copper-sulfate-pentahydrate", label: "Copper(II) sulfate pentahydrate", amount: 2, unit: "g" },
      { id: "sodium-carbonate", label: "Sodium carbonate", amount: 1.2785, unit: "g" },
    ]);
  });
});

describe("the validation of the settings", () => {
  it("asks for both names, and a residue mass for them to name", () => {
    const { residueMassG: _mass, ...withoutMass } = heat({ residueSoluteId: "copper-sulfate" }).parameters;
    const errors = validateTechniqueDefinition(technique({ ...heat({}), parameters: withoutMass })).errors;
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining("parameters.residueSoluteLabel must be a non-empty string"),
      expect.stringContaining("names a residue only where residueMassG sets its mass"),
    ]));
  });
});
