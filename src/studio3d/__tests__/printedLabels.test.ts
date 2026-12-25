import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { TechniqueDefinition } from "../../domain/types";
import { LIQUIDS, liquidIdentity } from "../chemistry/liquids";
import type { CatalogueFile } from "../experiment/catalogue";
import type { ContentsMaterial } from "../experiment/partChoices";
import type { PartSheet } from "../experiment/partSheet";
import { printedName, printedRefusal } from "../experiment/printedLabels";
import { jobKinds, jobLabelledKinds, specialise } from "../experiment/specialise";
import { readRepoJson } from "./support/publicFiles";

/**
 * The bottle offer that depends on the liquid (2026-12-25, Emil: "Make the bottle offer depend on the liquid"). A
 * bottle whose 3D model has a contents name written on it does a job only when the job's liquid is that liquid, read
 * by substance identity (`chemistry/liquids.ts`), never by loose text; which models print a name comes from the
 * models themselves (`printedName` in the registry, read from each generator's `write_name`).
 */

const sheetOf = (id: string): PartSheet => (readRepoJson("public/techniques-3d/catalogue.json") as CatalogueFile).parts.find((part) => part.id === id)!;
const MIXTURE = { part: readRepoJson("public/techniques-3d/equilibrium-mixture-3d.json") as TechniqueDefinition, sheet: sheetOf("equilibrium-mixture") };
const WATER: ContentsMaterial = { label: "Distilled water", kind: "liquid", solutes: [] };
const KSCN: ContentsMaterial = { label: "0.10 M KSCN", kind: "solution", solutes: [] };

describe("A liquid's identity", () => {
  it("is the curated table's, by the exact name, ignoring case and spacing only", () => {
    for (const label of ["Distilled water", "Deionized water", "Deionised water", "  distilled   WATER ", "DEIONIZED WATER"]) {
      expect(liquidIdentity({ label, kind: "liquid", solutes: [] }), label).toBe("water");
    }
    // Near names are not the liquid: plain "water" may be tap, hard or soda water, and a rinse or a bath is not stock.
    for (const label of ["Water", "Hard water sample", "Rinse water", "Tap water", "Distilled water bath", "Distilled-water"]) {
      expect(liquidIdentity({ label, kind: "liquid", solutes: [] }), label).toBeUndefined();
    }
    expect(liquidIdentity({ label: "2-Propanol", kind: "liquid" })).toBe("2-propanol");
    expect(liquidIdentity({ label: "Unknown acid", kind: "solution", solutes: [] })).toBe("unknown-acid");
    expect(liquidIdentity({ label: "Rubbing alcohol" })).toBe("rubbing-alcohol");
  });

  it("is never given to a solid, an empty vessel, a mixture or nothing", () => {
    expect(liquidIdentity({ label: "Distilled water", kind: "solid" })).toBeUndefined();
    expect(liquidIdentity({ label: "Distilled water", kind: "empty" })).toBeUndefined();
    expect(liquidIdentity({ label: "Distilled water", kind: "liquid", solutes: [{ id: "sodium-chloride", label: "Sodium chloride" }] as never })).toBeUndefined();
    expect(liquidIdentity({ label: "Distilled water", kind: "mixture" })).toBeUndefined();
    expect(liquidIdentity(undefined)).toBeUndefined();
  });

  it("gives every name to one liquid only, with the reason it is that liquid", () => {
    const names = LIQUIDS.flatMap((entry) => entry.names.map((name) => name.toLowerCase()));
    expect(new Set(names).size).toBe(names.length);
    for (const entry of LIQUIDS) expect(entry.why.length, entry.id).toBeGreaterThan(20);
  });
});

describe("Bottles with a contents name written on them", () => {
  it("are the models whose generators write one, with the words they write", () => {
    const folder = join(process.cwd(), "tools", "blender", "equipment");
    const written = new Map<string, string>();
    for (const file of readdirSync(folder).filter((name) => name.endsWith(".py") && !name.startsWith("_"))) {
      const source = readFileSync(join(folder, file), "utf8");
      const call = /write_name\(\s*'[^']*',\s*\w+,\s*\[(.*?)\]\s*,/s.exec(source);
      if (!call) continue;
      const id = /^DEFINITION_ID\s*=\s*'([^']+)'/m.exec(source)![1];
      written.set(id, [...call[1].matchAll(/\(\s*'([^']*)'\s*,/g)].map((line) => line[1]).join(" "));
    }
    expect([...written.keys()].sort()).toEqual([
      "distilled-water-bottle", "distilled-water-bottle-1l", "distilled-water-bottle-2l", "propanol-bottle", "rubbing-alcohol-bottle", "unknown-acid-bottle",
    ]);
    const registry = readRepoJson("src/studio3d/equipment3d/registry.json") as { entries: Array<{ definitionId: string; printedName?: string }> };
    const printed = registry.entries.filter((entry) => entry.printedName !== undefined);
    expect(Object.fromEntries(printed.map((entry) => [entry.definitionId, entry.printedName]))).toEqual(Object.fromEntries(written));
    for (const [id, name] of written) expect(printedName(id)).toBe(name);
    // A bottle whose definition holds whatever a lab puts in it prints nothing.
    for (const id of ["reagent-bottle", "dropper-bottle", "wash-bottle", "naoh-bottle"]) expect(printedName(id), id).toBeUndefined();
  });

  it("hold only the liquid the name is, and every name written is a liquid the table knows", () => {
    for (const id of ["distilled-water-bottle", "distilled-water-bottle-1l", "distilled-water-bottle-2l", "propanol-bottle", "rubbing-alcohol-bottle", "unknown-acid-bottle"]) {
      expect(liquidIdentity({ label: printedName(id)!, kind: "liquid", solutes: [] }), id).toBeDefined();
    }
    expect(printedRefusal("distilled-water-bottle", WATER)).toBeUndefined();
    expect(printedRefusal("distilled-water-bottle-2l", { ...WATER, label: "Deionized water" })).toBeUndefined();
    expect(printedRefusal("distilled-water-bottle", KSCN)).toBe("its model has “Distilled water” written on it, and what it holds here, “0.10 M KSCN”, is not known to be that");
    expect(printedRefusal("distilled-water-bottle", { label: "2-Propanol", kind: "liquid" })).toBe("its model has “Distilled water” written on it, and what it holds here, “2-Propanol”, is not that");
    expect(printedRefusal("propanol-bottle", WATER)).toBe("its model has “2-Propanol” written on it, and what it holds here, “Distilled water”, is not that");
    expect(printedRefusal("distilled-water-bottle", undefined)).toBe("its model has “Distilled water” written on it, and nothing says what it holds here");
    expect(printedRefusal("distilled-water-bottle", { label: "Empty", kind: "empty" })).toBe("its model has “Distilled water” written on it, and nothing says what it holds here");
    expect(printedRefusal("reagent-bottle", KSCN)).toBeUndefined();
  });
});

describe("A job's kinds with the liquid it holds", () => {
  const { part, sheet } = MIXTURE;
  const second = (label: string) => ({ second: { ...WATER, label } });

  it("offer the distilled water bottle for the second liquid only while that liquid is water", () => {
    expect(jobLabelledKinds(part, sheet, "second-liquid-1")).toEqual(expect.arrayContaining(["distilled-water-bottle", "propanol-bottle"]));
    // The part's own second liquid is bromothymol blue indicator.
    expect(jobKinds(part, sheet, "second-liquid-1")).not.toContain("distilled-water-bottle");
    expect(jobKinds(part, sheet, "second-liquid-1")).toContain("reagent-bottle");
    expect(jobKinds(part, sheet, "second-liquid-1", second("Distilled water"))).toContain("distilled-water-bottle");
    expect(jobKinds(part, sheet, "second-liquid-1", second("Deionised water"))).toContain("distilled-water-bottle");
    expect(jobKinds(part, sheet, "second-liquid-1", second("Deionised water"))).not.toContain("propanol-bottle");
    expect(jobKinds(part, sheet, "second-liquid-1", second("Rinse water"))).not.toContain("distilled-water-bottle");
    expect(jobKinds(part, sheet, "second-liquid-1", { second: { label: "2-Propanol", kind: "liquid" } })).toContain("propanol-bottle");
  });

  it("make a part with the bottle for water, and refuse it for another liquid with the reason", () => {
    const made = specialise(part, sheet, { items: { "second-liquid-1": "distilled-water-bottle" }, materials: second("Distilled water") });
    expect(made.initialState.equipment.find((item) => item.definitionId === "distilled-water-bottle")?.contents.label).toBe("Distilled water");
    expect(() => specialise(part, sheet, { items: { "second-liquid-1": "distilled-water-bottle" } })).toThrow(
      /a distilled-water-bottle cannot do the job of "second-liquid-1" here \(its model has “Distilled water” written on it, and what it holds here, “Bromothymol blue indicator”, is not known to be that\)/,
    );
    expect(() => specialise(part, sheet, { items: { "second-liquid-1": "distilled-water-bottle" }, materials: { second: KSCN } })).toThrow(/“0\.10 M KSCN”, is not known to be that/);
  });

  it("refuse a liquid that would make the name on a part's own bottle false", () => {
    // The part's own first liquid is distilled water, in the distilled water bottle: it may become deionised water,
    // and becomes anything else only with another bottle.
    expect(jobKinds(part, sheet, "first-liquid-1")).toContain("distilled-water-bottle");
    expect(() => specialise(part, sheet, { materials: { first: { ...WATER, label: "Deionised water" } } })).not.toThrow();
    expect(() => specialise(part, sheet, { materials: { first: KSCN } })).toThrow(
      'equilibrium-mixture: the distilled-water-bottle doing the job of "first-liquid-1" cannot stay (its model has “Distilled water” written on it, and what it holds here, “0.10 M KSCN”, is not known to be that); choose another kind for it.',
    );
    expect(() => specialise(part, sheet, { items: { "first-liquid-1": "reagent-bottle" }, materials: { first: KSCN } })).not.toThrow();
  });
});
