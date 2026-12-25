import { describe, expect, it } from "vitest";
import type { ActionDefinition } from "../../domain/types";
import {
  DERIVED_MODEL_ABILITIES,
  abilitiesOf,
  canShow,
  hasAbility,
  modelAbilities,
  needWords,
  stepNeeds,
  stripSeatOf,
  unmetNeeds,
} from "../equipment3d/modelAbilities";
import registryJson from "../equipment3d/registry.json";
import { equipment3dEntry, equipment3dRegistry, parseEquipment3DRegistry } from "../equipment3d/readiness";
import { DECLARED_MODEL_ABILITIES, type Equipment3DEntry } from "../equipment3d/types";
import { clone } from "./support/clone";

const entries = equipment3dRegistry.entries;
const holders = (ability: string) =>
  entries.filter((entry) => (abilitiesOf(entry) as string[]).includes(ability)).map((entry) => entry.definitionId);

describe("what each 3D model can do", () => {
  it("lists every model's abilities", () => {
    const table = entries.map((entry) => `${entry.definitionId.padEnd(26)} ${abilitiesOf(entry).join(", ") || "(none)"}`);
    console.info(`Abilities of ${entries.length} models:\n${table.join("\n")}`);
    expect(table).toHaveLength(entries.length);
  });

  it("gives every derived ability to at least one model", () => {
    for (const ability of DERIVED_MODEL_ABILITIES) expect(holders(ability), ability).not.toHaveLength(0);
  });

  it("gives every declared ability to at least one model, from its Blender module", () => {
    for (const ability of DECLARED_MODEL_ABILITIES) expect(holders(ability), ability).not.toHaveLength(0);
    expect(holders("stir-with")).toEqual(["stirring-rod"]);
    expect(holders("back-of-bench").sort()).toEqual(["gas-syringe", "ring-stand", "ring-stand-clamp"]);
    expect(holders("side-station").sort()).toEqual(["bunsen-burner", "gas-syringe", "ring-stand", "ring-stand-clamp"]);
  });

  it("refuses a declared ability or an empty mass the registry contract does not know", () => {
    const withAbility = clone(registryJson) as { entries: Array<Record<string, unknown>> };
    withAbility.entries[0].abilities = ["fly"];
    expect(() => parseEquipment3DRegistry(withAbility)).toThrow(/abilities\[0\]/);
    const withMass = clone(registryJson) as { entries: Array<Record<string, unknown>> };
    withMass.entries[0].emptyMassG = -1;
    expect(() => parseEquipment3DRegistry(withMass)).toThrow(/emptyMassG/);
  });

  it("lets everything but room scenery be carried", () => {
    for (const entry of entries) expect(abilitiesOf(entry).includes("carry"), entry.definitionId).toBe(!entry.scenery);
  });

  it("reads pouring the way the catalogue's specialisation does: any model with a pour lip or jet", () => {
    expect(holders("pour-from").sort()).toEqual(entries.filter((entry) => entry.pour).map((entry) => entry.definitionId).sort());
    expect(holders("rinse-with")).toEqual(["wash-bottle"]);
  });

  it("reads the instruments, droppers and strips from what they draw", () => {
    expect(hasAbility("analytical-balance", "weigh-on")).toBe(true);
    expect(hasAbility("spectrophotometer", "weigh-on")).toBe(false);
    expect(hasAbility("spectrophotometer", "show-display")).toBe(true);
    expect(hasAbility("drying-oven", "heat-in")).toBe(true);
    expect(hasAbility("bunsen-burner", "heat-on")).toBe(true);
    expect(hasAbility("beral-pipette", "dispense-drops")).toBe(true);
    expect(hasAbility("capillary-spotter", "dispense-drops")).toBe(true);
    // The spatula's blade end is marked, so it can break up a solid in the scoop's place (S14, decided 2026-11-16).
    expect(holders("work-by-tip").sort()).toEqual(["crucible-tongs", "pencil", "scoopula", "spatula"]);
    expect(hasAbility("chromatography-paper", "show-spots")).toBe(true);
    expect(holders("hang-strip")).toEqual(["chromatography-chamber"]);
    expect(stripSeatOf(equipment3dEntry("chromatography-chamber")!)).toBe("chromatography-chamber-paper-slot");
    expect(stripSeatOf(equipment3dEntry("funnel-stand")!)).toBeUndefined();
    expect(hasAbility("test-tube", "rest-on-support")).toBe(true);
    expect(hasAbility("volumetric-flask", "measure-volume")).toBe(true);
    expect(hasAbility("volumetric-flask", "read-scale")).toBe(false);
    expect(hasAbility("metric-ruler", "read-scale")).toBe(true);
    expect(hasAbility("metric-ruler", "measure-volume")).toBe(false);
  });

  it("gives the indicator's colour to the strip of pH paper only (the pH paper atom, 2026-12-24)", () => {
    expect(holders("show-indicator")).toEqual(["ph-paper-strip"]);
    expect(hasAbility("ph-paper", "show-indicator")).toBe(false);
  });

  it("has no abilities for a definition with no model", () => {
    expect(modelAbilities("no-such-definition").size).toBe(0);
    expect(hasAbility(undefined, "carry")).toBe(false);
  });

  it("says which needs a model meets", () => {
    expect(canShow("graduated-cylinder", ["measure-volume", "pour-from"])).toBe(true);
    expect(unmetNeeds("funnel", ["carry", "receive"])).toEqual(["receive"]);
    expect(canShow("beral-pipette", [["pour-from", "dispense-drops"]])).toBe(true);
    expect(canShow("no-such-definition", ["carry"])).toBe(false);
    expect(needWords(["pour-from", "dispense-drops"])).toBe("pour or draw up and deliver drops");
  });

  it("takes a new model's declared abilities with no code change", () => {
    const rod = clone(equipment3dEntry("beaker-150ml")) as Equipment3DEntry;
    rod.definitionId = "new-glass-rod";
    rod.abilities = ["stir-with", "back-of-bench"];
    const abilities = abilitiesOf(rod);
    expect(abilities).toContain("stir-with");
    expect(abilities).toContain("back-of-bench");
    expect(abilities).not.toContain("side-station");
  });
});

const step = (verb: string, parameters: Record<string, unknown>, type?: string, more: Record<string, unknown> = {}) =>
  ({ id: "a1", nodeId: "n1", verb, parameters, ...(type ? { interaction: { type, accessibleLabel: verb, ...more } } : {}) }) as unknown as ActionDefinition;

describe("what a step needs of its models", () => {
  it("asks a pour's source to pour or drop, and its target and receiver to take the liquid in", () => {
    const needs = stepNeeds(step("filter", { sourceInstanceId: "beaker", targetInstanceId: "funnel", receiverInstanceId: "flask" }, "pourInto"));
    expect(needs).toEqual([
      { part: "source", instanceId: "beaker", needs: [["pour-from", "dispense-drops"]] },
      { part: "target", instanceId: "funnel", needs: ["receive"] },
      { part: "receiver", instanceId: "flask", needs: ["receive"] },
    ]);
  });

  it("falls back to the interaction's definition when the step names no instance", () => {
    expect(stepNeeds(step("weigh", {}, "readInstrument", { targetDefinitionId: "analytical-balance" }))).toEqual([
      { part: "target", definitionId: "analytical-balance", needs: [["show-display", "read-scale"]] },
    ]);
  });

  it("asks a bench operation's items for what the operation does", () => {
    expect(stepNeeds(step("mix", { benchOperation: "stir", attachmentChildInstanceId: "rod", vesselInstanceId: "beaker" }, "recordNotebook")))
      .toEqual([
        { part: "stirring rod", instanceId: "rod", needs: ["stir-with"] },
        { part: "vessel", instanceId: "beaker", needs: ["hold-liquid"] },
      ]);
    expect(stepNeeds(step("observe", { benchOperation: "open-oven-door", ovenInstanceId: "oven" }, "recordNotebook")))
      .toEqual([{ part: "oven", instanceId: "oven", needs: ["heat-in"] }]);
    expect(stepNeeds(step("heat", { benchOperation: "heat-crucible", burnerInstanceId: "burner", crucibleInstanceId: "crucible" }, "recordNotebook")))
      .toEqual([{ part: "burner", instanceId: "burner", needs: ["heat-on"] }]);
    // The pH paper atom (2026-12-24): a strip whose end takes the indicator's colour, dipped into a vessel's liquid.
    expect(stepNeeds(step("observe", { benchOperation: "dip-ph-paper", sourceInstanceId: "strip", vesselInstanceId: "beaker" }, "recordNotebook")))
      .toEqual([
        { part: "strip", instanceId: "strip", needs: ["show-indicator"] },
        { part: "vessel", instanceId: "beaker", needs: ["hold-liquid"] },
      ]);
  });

  it("asks a developing strip to show spots and its chamber to hang it", () => {
    expect(stepNeeds(step("developChromatogram", { sourceInstanceId: "paper", targetInstanceId: "chamber" }, "recordNotebook"))).toEqual([
      { part: "strip", instanceId: "paper", needs: ["show-spots"] },
      { part: "chamber", instanceId: "chamber", needs: ["hang-strip"] },
    ]);
  });

  // M3 of the fidelity review of S00–S20 (2026-11-27): the S19 operation kinds are in the same table.
  it("asks the S19 operations' items for what each operation does", () => {
    const titration = { buretteInstanceId: "burette", meterInstanceId: "meter", receiverInstanceId: "flask" };
    expect(stepNeeds(step("transfer", { ...titration, titrationOperation: "deliver" }, "recordNotebook"))).toEqual([
      { part: "receiver", instanceId: "flask", needs: ["receive"] },
      { part: "burette", instanceId: "burette", needs: ["pour-from"] },
    ]);
    expect(stepNeeds(step("observe", { ...titration, titrationOperation: "read-initial" }, "recordNotebook")))
      .toContainEqual({ part: "burette", instanceId: "burette", needs: ["read-scale"] });
    expect(stepNeeds(step("observe", { ...titration, titrationOperation: "read-ph" }, "recordNotebook")))
      .toContainEqual({ part: "pH meter", instanceId: "meter", needs: ["show-display"] });
    expect(stepNeeds(step("transfer", { buretteInstanceId: "bottle", titrationOperation: "practice-deliver" }, "recordNotebook")))
      .toEqual([{ part: "burette", instanceId: "bottle", needs: [["pour-from", "dispense-drops"]] }]);
    expect(stepNeeds(step("record", { ...titration, titrationOperation: "record-final" }, "recordNotebook")))
      .toEqual([{ part: "receiver", instanceId: "flask", needs: ["receive"] }]);
    expect(stepNeeds(step("dissolve", { mixOperation: "stir", attachmentChildInstanceId: "rod", targetInstanceId: "beaker" }, "recordNotebook")))
      .toEqual([
        { part: "stirring rod", instanceId: "rod", needs: ["stir-with"] },
        { part: "vessel", instanceId: "beaker", needs: ["hold-liquid"] },
      ]);
    expect(stepNeeds(step("mix", { mixOperation: "invert", vesselInstanceId: "flask", attachmentParentInstanceId: "flask" }, "recordNotebook")))
      .toEqual([
        { part: "vessel", instanceId: "flask", needs: ["hold-liquid"] },
        { part: "stoppered vessel", instanceId: "flask", needs: ["hold-in-seat"] },
      ]);
    expect(stepNeeds(step("observe", { photometerOperation: "read", photometerInstanceId: "photometer", cuvetteInstanceId: "cuvette" }, "recordNotebook")))
      .toEqual([
        { part: "photometer", instanceId: "photometer", needs: ["show-display"] },
        { part: "cuvette", instanceId: "cuvette", needs: ["hold-liquid"] },
      ]);
    expect(stepNeeds(step("place", { phProbeOperation: "immerse", sourceInstanceId: "meter", targetInstanceId: "flask" }, "snapIntoTarget")))
      .toEqual([
        { part: "source", instanceId: "meter", needs: ["carry"] },
        { part: "target", instanceId: "flask", needs: ["hold-in-seat"] },
        { part: "pH meter", instanceId: "meter", needs: ["show-display"] },
        { part: "vessel", instanceId: "flask", needs: ["hold-liquid"] },
      ]);
  });

  it("asks nothing of a notebook entry or a calculation", () => {
    expect(stepNeeds(step("record", {}, "recordNotebook"))).toEqual([]);
    expect(stepNeeds(step("calculate", {}, "submitCalculation"))).toEqual([]);
  });
});
