import { describe, expect, it } from "vitest";
import {
  DERIVED_MODEL_ABILITIES,
  abilitiesOf,
  hasAbility,
  modelAbilities,
} from "../equipment3d/modelAbilities";
import { equipment3dEntry, equipment3dRegistry } from "../equipment3d/readiness";
import type { Equipment3DEntry } from "../equipment3d/types";

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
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
    expect(hasAbility("chromatography-paper", "show-spots")).toBe(true);
    expect(holders("hang-strip")).toEqual(["chromatography-chamber"]);
    expect(hasAbility("test-tube", "rest-on-support")).toBe(true);
    expect(hasAbility("volumetric-flask", "measure-volume")).toBe(true);
    expect(hasAbility("volumetric-flask", "read-scale")).toBe(false);
    expect(hasAbility("metric-ruler", "read-scale")).toBe(true);
    expect(hasAbility("metric-ruler", "measure-volume")).toBe(false);
  });

  it("has no abilities for a definition with no model", () => {
    expect(modelAbilities("no-such-definition").size).toBe(0);
    expect(hasAbility(undefined, "carry")).toBe(false);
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
