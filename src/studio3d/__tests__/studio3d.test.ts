import { describe, expect, it } from "vitest";
import { emptyContents, type EquipmentInstance, type LabDefinition } from "../../domain/types";
import { createRuntimeState } from "../../runtime";
import { createBlankStudioLab, labDraftFromTechnique } from "../../studio/studioArtifact";
import { appendTechniqueToDraft } from "../../studio/studioState";
import { assessStudioReadiness } from "../../studio/studioReadiness";
import { commitStudioTransaction, createInitialStudioRevision, type StudioOperation } from "../../studio/studioTransactions";
import { isFlattenedDraft, neighbourAlongEdges, nodeCards } from "../studio/flowModel";
import { seatingZonesFor, startingState } from "../studio/BenchSetupView";
import { hasIncompleteInboundStep } from "../studio/PreviewView";
import { initialSetupValues, setupComplete, setupSlots } from "../studio/SetupSlotsForm";
import { readStudioUi, STUDIO_UI_KEY } from "../studio/studioUi";
import { describeTechnique, needsTeacherSetup } from "../studio/techniqueCatalog";
import { configurationSlots } from "../../data/techniqueConfiguration";
import { readRepoJson, readTechnique } from "./support/publicFiles";

const apply = (draft: LabDefinition, operations: StudioOperation[]) => {
  const revision = createInitialStudioRevision();
  return commitStudioTransaction(draft, revision, { baseRevision: revision, idempotencyKey: `t-${Math.random()}`, label: "test", operations });
};

describe("the Flow view reads a draft without changing it (handoff §4.4)", () => {
  const draft = labDraftFromTechnique(readTechnique("making-solution"));

  it("shows each step's verb, derived interaction, equipment and input role", () => {
    const cards = nodeCards(draft, assessStudioReadiness(draft).diagnostics);
    expect(cards).toHaveLength(draft.process.nodes.length);
    // Make a Solution, atomized (decided 2026-10-04), starts by placing the flask.
    const first = cards[0];
    expect(first.isStart).toBe(true);
    expect(first.interaction).toBe("dragToZone");
    expect(first.icon).toBe("move");
    expect(first.equipment).toContain("volumetric-flask");
    expect(first.inputRole).toBeUndefined();
    expect(first.eyebrow.startsWith("Action · ")).toBe(true);
    const swirl = cards.find((card) => card.id === "swirl-to-dissolve-node");
    expect(swirl?.interaction).toBe("recordNotebook");
    expect(swirl?.icon).toBe("pencil");
  });

  it("counts the Studio's diagnostics on the step they concern", () => {
    const diagnostics = assessStudioReadiness(draft).diagnostics;
    const anchored = diagnostics.filter((d) => d.severity !== "pass" && (d.anchor?.nodeId || d.anchor?.actionId)).length;
    const total = nodeCards(draft, diagnostics).reduce((sum, card) => sum + card.issues, 0);
    expect(total).toBe(anchored);
  });

  it("moves along connections with the arrow keys (§4.9)", () => {
    const [a, b] = draft.process.nodes;
    expect(neighbourAlongEdges(draft, a.id, "ArrowRight")).toBe(b.id);
    expect(neighbourAlongEdges(draft, b.id, "ArrowLeft")).toBe(a.id);
  });
});

describe("only a draft of copied steps is the older, flattened kind (fidelity review of S00–S20, 2026-11-27)", () => {
  it("calls a draft flattened once a technique's steps are copied into it", () => {
    const copied = appendTechniqueToDraft(createBlankStudioLab(), readTechnique("making-solution")).lab;
    expect(isFlattenedDraft(copied)).toBe(true);
  });

  it("does not call an imported experiment or a technique opened as a draft flattened", () => {
    // The 2D bonding lab carries one technique, but none of its steps is a copy of that technique's.
    expect(isFlattenedDraft(readRepoJson("public/labs/bonding-unknown-solids.json") as LabDefinition)).toBe(false);
    expect(isFlattenedDraft(labDraftFromTechnique(readTechnique("making-solution")))).toBe(false);
    expect(isFlattenedDraft(createBlankStudioLab())).toBe(false);
  });
});

describe("library statuses come from the core's checks (§4.3)", () => {
  it("names measuring-volume host-bound and making-solution needing setup", () => {
    expect(describeTechnique(readTechnique("measuring-volume")).status).toBe("host");
    expect(describeTechnique(readTechnique("making-solution")).status).toBe("setup");
  });

  it("keeps Tablet Separation out of 3D while its oven has no room at the side station (S19 pack 5)", () => {
    // Every model is drawn since the vacuum pack, but the balance and the oven, both started on the shelf, are deeper
    // together than the side station; it also stops where the paper leaves the funnel (C3D_S19_VACUUM_EVIDENCE.md).
    const info = describeTechnique(readTechnique("tablet-separation"));
    expect([info.status, info.missingModels, info.crowded]).toEqual(["no3d", [], ["drying-oven-1"]]);
    expect(describeTechnique(readTechnique("weighing")).crowded).toEqual([]);
  });

  it("asks a teacher for weighing's amount, never for a derived record name", () => {
    const weighing = readTechnique("weighing");
    // The amount of solid has no default (decided 2026-09-25), so weighing needs setup.
    expect(needsTeacherSetup(weighing)).toBe(true);
    expect(describeTechnique(weighing).status).toBe("setup");
    const asked = configurationSlots(weighing).filter((slot) => slot.kind === "classroom-quantity").map((slot) => slot.id);
    expect(asked).toEqual(["reagentStockMassG", "solidMassG", "supportEmptyMassG"]);
  });
});

describe("the Flow's gestures map onto existing operations (plan §4.6)", () => {
  const draft = labDraftFromTechnique(readTechnique("making-solution"));

  it("inserts a library step after the edge's source (appendTemplateStep with an anchor)", () => {
    const anchor = draft.process.nodes[0].id;
    const result = apply(draft, [{ type: "appendTemplateStep", templateId: "template-observe", options: { anchorNodeId: anchor, placement: "after" } }]);
    expect(result.ok, result.error).toBe(true);
    expect(result.draft.process.nodes[1].title).toBe("Observation");
  });

  it("draws a retry between two steps as a branch whose condition becomes retry, in one transaction", () => {
    const [a, b] = draft.process.nodes;
    const index = draft.process.edges.length;
    const result = apply(draft, [
      { type: "addBranchEdge", from: b.id, to: a.id },
      { type: "updateProcessEdge", index, edge: { from: b.id, to: a.id, label: "Retry", condition: { type: "retry" } } },
    ]);
    expect(result.ok, result.error).toBe(true);
    expect(result.draft.process.edges[index]).toMatchObject({ from: b.id, to: a.id, condition: { type: "retry" } });
  });
});

describe("the Starting bench seats a starting item the way the runtime will (§4.5)", () => {
  const lab = labDraftFromTechnique(readTechnique("weighing"));
  const withBench = (instances: EquipmentInstance[]): LabDefinition => ({ ...lab, initialState: { equipment: instances } });
  const balance: EquipmentInstance = { ...lab.initialState!.equipment.find((i) => i.definitionId === "analytical-balance")!, location: "workbench", x: 200, y: 200 };
  const glass = lab.initialState!.equipment.find((i) => i.definitionId === "watch-glass")!;

  it("offers the balance pan for a watch glass when one balance is on the bench", () => {
    const state = startingState(withBench([balance, glass]));
    expect(seatingZonesFor(state, "watch-glass").map((z) => z.zone.id)).toContain("analytical-balance-pan");
  });

  it("offers no zone when the owner is ambiguous", () => {
    const second = { ...balance, id: `${balance.id}-second` };
    expect(seatingZonesFor(startingState(withBench([balance, second, glass])), "watch-glass")).toHaveLength(0);
  });

  it("is honoured by the runtime: a starting item in a zone starts attached (deriveLegacyAttachments)", () => {
    const seated = { ...glass, location: "snapZone" as const, snapZoneId: "analytical-balance-pan" };
    const state = createRuntimeState(withBench([balance, seated]));
    expect(state.attachments).toEqual(expect.arrayContaining([expect.objectContaining({ parentInstanceId: balance.id, childInstanceId: glass.id, zoneId: "analytical-balance-pan" })]));
  });

  // Decided 2026-11-28 (fidelity review M11): with two holders of one kind, each starting child goes to a holder whose
  // fitting is still free, so a part added twice gets a pump on each pipette, not two on the first.
  it("seats each starting child on a holder whose fitting is free, and on the first when every fitting is full", () => {
    const pipette = (id: string): EquipmentInstance => ({ id, definitionId: "graduated-pipette-10ml", label: "10 mL graduated pipette", location: "workbench", contents: emptyContents() });
    const pump = (id: string): EquipmentInstance => ({ id, definitionId: "pipette-pump", label: "Pipette pump", location: "snapZone", snapZoneId: "graduated-pipette-pump-seat", contents: emptyContents() });
    const parentOf = (state: ReturnType<typeof createRuntimeState>, childId: string) =>
      state.attachments.filter((relation) => relation.childInstanceId === childId).map((relation) => relation.parentInstanceId);
    const state = createRuntimeState(withBench([pipette("graduated-pipette-1"), pump("pipette-pump-1"), pipette("graduated-pipette-2"), pump("pipette-pump-2"), pump("pipette-pump-3")]));
    expect(parentOf(state, "pipette-pump-1")).toEqual(["graduated-pipette-1"]);
    expect(parentOf(state, "pipette-pump-2")).toEqual(["graduated-pipette-2"]);
    expect(parentOf(state, "pipette-pump-3")).toEqual(["graduated-pipette-1"]);
  });
});

describe("the setup form follows the 2D TechniqueSetupForm rules", () => {
  it("does not require a classroom value that has a published default", () => {
    const technique = readTechnique("making-solution");
    const values = initialSetupValues(technique);
    // Every slot with a published default is pre-filled; the rest must be entered.
    expect(setupComplete(technique, {})).toBe(Object.keys(values).length === setupSlots(technique).filter((s) => s.kind === "classroom-quantity").length);
    const all = Object.fromEntries(setupSlots(technique).filter((s) => s.kind === "classroom-quantity").map((s) => [s.id, "1"]));
    expect(setupComplete(technique, all)).toBe(true);
  });
});

describe("Studio UI preferences (§3.8)", () => {
  it("fall back to defaults field by field when storage holds something stale", () => {
    window.localStorage.setItem(STUDIO_UI_KEY, JSON.stringify({ view: "nonsense", flow: { snap: "yes" }, sheet: 5 }));
    const ui = readStudioUi();
    expect(ui.view).toBe("flow");
    expect(ui.flow.snap).toBe(true);
    expect(ui.sheet).toBe(0.4);
    window.localStorage.removeItem(STUDIO_UI_KEY);
  });
});

describe("the preview notice follows StudentPlayer's rule", () => {
  it("shows while an inbound step is not complete", () => {
    const process = { startNodeId: "a", nodes: [], edges: [{ from: "a", to: "b", label: "", condition: { type: "always" as const } }] };
    expect(hasIncompleteInboundStep(process, "b", [])).toBe(true);
    expect(hasIncompleteInboundStep(process, "b", ["a"])).toBe(false);
  });
});
