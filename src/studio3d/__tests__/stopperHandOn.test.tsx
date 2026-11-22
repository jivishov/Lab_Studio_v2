import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ActionDefinition, RuntimeState } from "../../domain/types";
import { runtimeToScene } from "../adapters/runtimeToScene";
import { resolveRelease } from "../adapters/sceneToIntent";
import { playTo } from "../check/autoPlay";
import { buildFromDocument, type BuildResult } from "../experiment/build";
import { catalogueTechnique, loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { declaredIn } from "../experiment/connections";
import type { ExperimentDocument } from "../experiment/document";
import type { PartChoices } from "../experiment/partChoices";
import { seatNeededLater } from "../player/stepRules";
import { usePlayer3D } from "../player/usePlayer3D";
import { addPart, blankExperiment, movePart, removePart, setExperimentInfo, settleStoppers } from "../studio/experiment/experimentEdits";
import { jobRows } from "../studio/experiment/partEquipment";

/**
 * Dilute takes the stopper out of a stock handed on stoppered (C20, decided 2026-11-22: "Take stopper out"). Make a
 * Solution ends with its flask stoppered and inverted; when Dilute takes its stock from that flask, it begins by taking
 * the stopper out, and only then. Against the parts library as it is on disk.
 */
const readPublic = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(join(process.cwd(), "public", folder, file), "utf8"));

const STOCK = "stock-bottle-1";
const STOPPER_JOB = "stock-stopper-1";
const SEAT = "volumetric-flask-stopper-seat";

const library = async () => {
  const catalogue: Catalogue = await loadCatalogue(readPublic);
  const resolve = (part: string, choices: PartChoices) => resolvePart(catalogue, part, choices);
  const toAdd = async (id: string) => ({ entry: catalogueTechnique(catalogue, id)!, technique: await resolve(id, {}) });
  const build = (document: ExperimentDocument) =>
    buildFromDocument({ document, resolvePart: resolve, authority: "teacher", declared: declaredIn(catalogue) });
  /** Weigh, make up the solution, dilute it: the Studio's three adds, each part taking the last one's vessel. */
  const chain = async (): Promise<ExperimentDocument> => {
    let document = setExperimentInfo(blankExperiment(), { description: "Make a sodium carbonate solution and dilute it.", audience: "Grade 10 chemistry" });
    for (const id of ["weighing-3d", "making-solution-3d", "dilution-3d"]) document = addPart(document, await toAdd(id), undefined, catalogue);
    return document;
  };
  return { catalogue, resolve, toAdd, build, chain };
};

const errors = (diagnostics: Array<{ severity: string; message: string }>) => diagnostics.filter((entry) => entry.severity !== "info");
const labOf = (result: BuildResult) => {
  if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
  return result.built.lab;
};
/** The experiment S19 saved: Weigh, Make up the solution and Dilute, the last taking the stopper out (C20). */
const SAVED = "S19_weighing_solutions.experiment.json";

describe("Dilute's stopper step (C20)", () => {
  it("is made first, only when asked, for a stock in a volumetric flask", async () => {
    const { resolve } = await library();
    const plain = await resolve("dilution", {});
    expect(plain.id).toBe("dilution-practice");
    expect(plain.actions.some((action) => action.id === "unstopper-stock")).toBe(false);

    const flask: PartChoices = { items: { [STOCK]: "volumetric-flask" }, labels: { [STOCK]: "100 mL volumetric flask" } };
    const open = await resolve("dilution", flask);
    const made = await resolve("dilution", { ...flask, receivesStoppered: true });
    expect(made.id).not.toBe(open.id);
    const [first, second] = made.process.nodes;
    expect(first).toMatchObject({ actionId: "unstopper-stock", title: "Take the stopper out",
      description: "The stock solution is in the 100 mL volumetric flask, still stoppered. Take the stopper out and set it on the bench before you pour from it." });
    expect(made.process.startNodeId).toBe(first.id);
    expect(made.process.edges[0]).toMatchObject({ from: first.id, to: second.id });
    expect(made.composition!.ports.find((port) => port.kind === "entry")!.nodeId).toBe(first.id);
    expect(made.actions[0]).toMatchObject({
      id: "unstopper-stock", verb: "place", label: "Take the stopper out of the flask", atomId: "atom.place.remove-stopper",
      parameters: { location: "workbench", requiredAttachmentState: "attached", attachmentParentInstanceId: STOCK, attachmentChildInstanceId: STOPPER_JOB, attachmentSnapZoneId: SEAT },
      interaction: { type: "dragToZone", sourceDefinitionId: "rubber-stopper-set", stationId: "workbench" },
    });
    // The stopper starts seated in the stock's flask, just after it on the bench; the step's roles name both.
    const bench = made.initialState.equipment;
    expect(bench[bench.findIndex((item) => item.id === STOCK) + 1]).toMatchObject({ id: STOPPER_JOB, definitionId: "rubber-stopper-set", location: "snapZone", snapZoneId: SEAT });
    const roles = new Map(made.composition!.equipmentRoles.map((role) => [role.roleId, role.sourceInstanceIds]));
    expect(roles.get("vessel-stopper")).toEqual(["flask-stopper-1", STOPPER_JOB]);
    expect(roles.get("final-volume-vessel")).toEqual(["volumetric-flask-1", STOCK]);
    // Everything after it is the part without it, the pour naming the flask the stock is in.
    expect(made.actions.slice(1)).toEqual(open.actions);
    expect(made.process.nodes.slice(1)).toEqual(open.process.nodes);
    expect(second.id === open.process.nodes[0].id).toBe(true);
    expect(open.process.nodes[1].description).toMatch(/Never put a pipette into the stock flask\.$/);
    expect(plain.process.nodes[1].description).toMatch(/Never put a pipette into the stock bottle\.$/);
  });

  it("is refused for a stock in a bottle, and in a part that has no such step", async () => {
    const { resolve } = await library();
    await expect(resolve("dilution", { receivesStoppered: true })).rejects.toThrow(/only a volumetric flask .*can arrive stoppered as "stock-bottle-1", and here it is a sample bottle/i);
    await expect(resolve("making-solution", { receivesStoppered: true })).rejects.toThrow(/has no step that takes a stopper out of what it receives/);
  });

  it("is switched on by the Studio when Dilute takes the stock from Make a Solution's stoppered flask", async () => {
    const { catalogue, build, chain } = await library();
    const document = await chain();
    const [, make, dilute] = document.parts;
    expect(dilute.items[STOCK]).toBe(make.items["volumetric-flask-1"]);
    expect(dilute.receivesStoppered).toBe(true);
    expect(dilute.items[STOPPER_JOB]).toBe(make.items["flask-stopper-1"]);
    // The inspector names the stopper's job as the library does, and offers nothing else for it.
    const row = jobRows(document, dilute.instanceId, catalogueTechnique(catalogue, dilute.part)!, (id) => id).find((entry) => entry.job.itemId === STOPPER_JOB)!;
    expect(row).toMatchObject({ job: { label: "the stopper in the stock's flask" }, benchId: make.items["flask-stopper-1"] });
    expect(row.choices).toBeUndefined();

    const result = await build(document);
    expect(errors(result.diagnostics)).toEqual([]);
    expect(result.ok).toBe(true);
    const nodes = labOf(result).process.nodes;
    const at = nodes.findIndex((node) => node.id === `${dilute.instanceId}--unstopper-stock-node`);
    expect(nodes[at - 1].id.startsWith(`${make.instanceId}--`)).toBe(true);
    expect(nodes[at + 1].id).toBe(`${dilute.instanceId}--place-flask-node`);
  });

  it("follows the run order when a part moves or leaves, and the check says when a document disagrees", async () => {
    const { catalogue, build, chain } = await library();
    const document = await chain();
    const [weigh, make, dilute] = document.parts;
    const stopper = make.items["flask-stopper-1"];

    // Dilute moved before Make a Solution starts with nothing stoppered; moved back, the step returns.
    const moved = movePart(document, dilute.instanceId, 1, catalogue);
    const early = moved.parts.find((part) => part.instanceId === dilute.instanceId)!;
    expect(early.receivesStoppered).toBeUndefined();
    expect(STOPPER_JOB in early.items).toBe(false);
    expect(moved.bench.some((item) => item.id === stopper)).toBe(true);
    const back = movePart(moved, dilute.instanceId, 2, catalogue).parts[2];
    expect(back).toMatchObject({ receivesStoppered: true, items: { [STOPPER_JOB]: stopper } });

    // Without Make a Solution, nothing seats the stopper: the step and the stopper go.
    const removed = removePart(document, make.instanceId, catalogue);
    expect(removed.parts.map((part) => part.instanceId)).toEqual([weigh.instanceId, dilute.instanceId]);
    expect(removed.parts[1].receivesStoppered).toBeUndefined();
    expect(removed.bench.some((item) => item.id === stopper)).toBe(false);

    // A document written by hand: the step with nothing stoppered is an error; a stoppered stock left in, a warning.
    const handWritten = (patch: Partial<ExperimentDocument["parts"][number]>, order = [weigh, make, dilute]): ExperimentDocument =>
      ({ ...document, parts: order.map((part) => (part.instanceId === dilute.instanceId ? { ...part, ...patch } : part)) });
    const noStep = handWritten({ receivesStoppered: undefined, items: Object.fromEntries(Object.entries(dilute.items).filter(([id]) => id !== STOPPER_JOB)) });
    const left = await build(noStep);
    expect(left.ok).toBe(true);
    expect(errors(left.diagnostics).map((entry) => `${entry.severity}: ${entry.message}`)).toEqual([
      `warning: The part "${dilute.instanceId}" starts with “${document.bench.find((item) => item.id === dilute.items[STOCK])!.label}” still stoppered (the part "${make.instanceId}" leaves it so) and does not take the stopper out first.`,
    ]);
    const tooEarly = await build(handWritten({}, [weigh, dilute, make]));
    expect(tooEarly.ok).toBe(false);
    expect(tooEarly.diagnostics.map((entry) => entry.message)).toContain(
      `The part "${dilute.instanceId}" begins by taking the stopper out of “${document.bench.find((item) => item.id === dilute.items[STOCK])!.label}”, but no part before it leaves a stopper in it.`);
  });

  it("lets the 3D bench lift the stopper off at that step, and not before", async () => {
    // The S19 experiment as saved (weighed sodium carbonate, made up and diluted): the Studio would leave it as it is.
    const { catalogue, build } = await library();
    const document = JSON.parse(await readFile(join(process.cwd(), "planning", "2026-09-23_lab-studio-3d", "evidence", SAVED), "utf8")) as ExperimentDocument;
    expect(settleStoppers(document, catalogue)).toBe(document);
    const [, make, dilute] = document.parts;
    const lab = labOf(await build(document));
    const flask = { instanceId: dilute.items[STOCK], definitionId: "volumetric-flask" };
    const stopper = { instanceId: dilute.items[STOPPER_JOB], definitionId: "rubber-stopper-set" };
    const nodes = lab.process.nodes;
    const step = nodes.findIndex((node) => node.id === `${dilute.instanceId}--unstopper-stock-node`);
    const actionAt = (index: number) => lab.actions.find((action: ActionDefinition) => action.id === nodes[index].actionId);
    const keptSeated = (state: RuntimeState, index: number) =>
      seatNeededLater(lab.actions, nodes, state.completedNodes, actionAt(index), stopper, flask, SEAT);

    // Just before, Make a Solution's last step: the stopper is seated, and a later step needs it there.
    const before = playTo(lab, { nodeId: nodes[step - 1].id });
    expect(nodes[step - 1].id.startsWith(`${make.instanceId}--`)).toBe(true);
    expect(keptSeated(before, step - 1)).toBe(true);

    // At the step: still seated in the flask, and free to lift.
    const start = playTo(lab, { nodeId: nodes[step].id });
    expect(runtimeToScene(start, lab).bench.find((item) => item.instanceId === stopper.instanceId)!.placement)
      .toMatchObject({ kind: "seated", parentInstanceId: flask.instanceId, zoneId: SEAT });
    expect(keptSeated(start, step)).toBe(false);

    // Set down on the bench, as the carry sends it: the step is done and the stopper is off the flask.
    const { result } = renderHook(() => usePlayer3D(lab, "guided", undefined, { state: start }));
    expect(result.current.runtime.expectedAction?.id).toBe(nodes[step].actionId);
    const release = resolveRelease({
      expectedInteraction: result.current.runtime.expectedAction?.interaction,
      expectedActionId: result.current.runtime.expectedAction?.id,
      currentNodeId: result.current.runtime.currentNode.id,
      retryFeedback: result.current.runtime.currentNode.feedback.retry,
      carried: { ...stopper, label: "Flask stopper", kind: "item" },
      releaseStation: "workbench",
      overlap: { kind: "moveOnly", overlapRatio: 0 },
      instances: result.current.runtime.state.equipmentInstances,
      releasePoint: { x: 300, y: 120 },
      nextZIndex: 50,
    });
    expect(release.kind).toBe("dragToZone");
    act(() => { if (release.kind === "dragToZone") result.current.runIntent(release.intent); });
    const after = result.current.runtime.state;
    expect(after.completedNodes).toContain(nodes[step].id);
    expect(after.attachments.some((attachment) => attachment.childInstanceId === stopper.instanceId)).toBe(false);
    expect(after.equipmentInstances.find((item) => item.id === stopper.instanceId)!.location).toBe("workbench");
    expect(result.current.runtime.expectedAction?.id).toBe(nodes[step + 1].actionId);
  });
});
