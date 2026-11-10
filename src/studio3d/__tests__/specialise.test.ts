import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { TechniqueDefinition } from "../../domain/types";
import { equipmentById } from "../../equipment/catalog";
import { checkPart, type PartVerdict } from "../check/checkPart";
import type { CatalogueFile } from "../experiment/catalogue";
import type { PartChoices } from "../experiment/partChoices";
import type { PartSheet } from "../experiment/partSheet";
import { allowedKinds, applyPreset, capacityProblems, kindNoun, presetOf, specialise } from "../experiment/specialise";

/**
 * The first two generic parts (composable 3D plan, stage S04, 2026-11-10; `proposals/C3D_GENERIC_PARTS_DESIGN.md`):
 * Transfer Liquid and Hard-Water Calcium Carbonate Precipitation, each a part with a sheet of what a teacher may
 * choose. With no choices a part is exactly what shipped and its presets are the shipped twins; every kind of
 * equipment a job allows still completes in the part checks; made-up wording and materials leave none of the
 * defaults in what a student reads; ids are stable; and what cannot work is refused.
 */
const read = <T>(path: string): T => JSON.parse(readFileSync(join(process.cwd(), "public", ...path.split("/")), "utf8")) as T;

interface Part {
  part: TechniqueDefinition;
  sheet: PartSheet;
}
/** A part's sheet, as the parts library carries it (stage S05). */
const sheetOf = (id: string): PartSheet => read<CatalogueFile>("techniques-3d/catalogue.json").parts.find((part) => part.id === id)!;
const PARTS: Record<string, Part> = {
  transfer: { part: read("techniques-3d/transfer-practice.json"), sheet: sheetOf("transfer") },
  precipitation: { part: read("techniques-3d/hard-water-precipitation-practice.json"), sheet: sheetOf("precipitation") },
};

/** What each job may be, worked out from what the steps ask of the item and what each 3D model offers. */
const ALLOWED: Record<string, Record<string, string[]>> = {
  transfer: {
    "graduated-cylinder-1": ["graduated-cylinder", "graduated-cylinder-25ml"],
    "beaker-250ml-1": ["beaker-150ml", "beaker-250ml", "erlenmeyer-flask-250ml"],
    "wash-bottle-1": ["distilled-water-bottle", "wash-bottle"],
  },
  precipitation: {
    // Only the 250 mL beaker has a rest the stirring rod stands in.
    "beaker-250ml-1": ["beaker-250ml"],
    "reagent-beaker-1": ["beaker-150ml", "beaker-250ml"],
    "stirring-rod-1": ["stirring-rod"],
    "beral-pipette-1": ["beral-pipette"],
    "wash-bottle-1": ["distilled-water-bottle", "wash-bottle"],
  },
};

/** A loose view of the fields a student reads. */
interface Readable {
  title: string;
  learningGoal?: string;
  initialState: { equipment: Array<{ label: string; contents: { label: string } }> };
  actions: Array<{
    id: string;
    label: string;
    stateChanges?: string[];
    feedback?: { success?: string };
    interaction?: { accessibleLabel?: string };
    parameters?: Record<string, unknown>;
  }>;
  process: { nodes: Array<{ id: string; title: string; description?: string; feedback?: { success?: string; retry?: string }; validation?: Array<{ label?: string }> }> };
}

/** Everything a student reads in a technique, with step ids taken out ("Action place-beaker was completed."). */
const studentText = (technique: TechniqueDefinition): string => {
  const t = technique as unknown as Readable;
  const ids = [...t.actions.map((entry) => entry.id), ...t.process.nodes.map((entry) => entry.id)].sort((a, b) => b.length - a.length);
  const texts: string[] = [t.title, t.learningGoal ?? ""];
  for (const item of t.initialState.equipment) texts.push(item.label, item.contents.label);
  for (const entry of t.actions) {
    texts.push(entry.label, ...(entry.stateChanges ?? []), entry.feedback?.success ?? "", entry.interaction?.accessibleLabel ?? "", String(entry.parameters?.note ?? ""));
  }
  for (const entry of t.process.nodes) {
    texts.push(entry.title, entry.description ?? "", entry.feedback?.success ?? "", entry.feedback?.retry ?? "", ...(entry.validation ?? []).map((rule) => rule.label ?? ""));
  }
  return texts.map((text) => ids.reduce((rest, id) => rest.split(id).join(" "), text)).join("\n");
};

/** The part checks on a specialised part, played alone with its own bench and the sheet's values. */
const check = (name: string, sheet: PartSheet, part: TechniqueDefinition, choices: PartChoices): Promise<PartVerdict> =>
  checkPart(presetOf(part, sheet, { id: `check-${name}`, composable: true, choices }), { values: sheet.values });

const errors = (verdict: PartVerdict): string[] =>
  verdict.findings.filter((finding) => finding.severity === "error").map((finding) => `${finding.kind}: ${finding.message}`);

const labelOf = (kind: string): string => equipmentById.get(kind)!.label;

describe("generic parts (S04)", () => {
  it("are exactly what shipped with no choices, and their presets are the shipped twins", () => {
    for (const { part, sheet } of Object.values(PARTS)) {
      expect(sheet.techniqueId).toBe(part.id);
      expect(specialise(part, sheet, {})).toEqual(part);
      expect(sheet.presets.length).toBeGreaterThan(0);
      for (const preset of sheet.presets) {
        expect(applyPreset(part, sheet, preset.id)).toEqual(read(`techniques-3d/${preset.id}.json`));
      }
    }
  });

  it("allow each job the kinds the steps and the 3D models agree on", () => {
    for (const [name, { part, sheet }] of Object.entries(PARTS)) {
      expect(sheet.jobs.map((job) => job.itemId).sort()).toEqual(Object.keys(ALLOWED[name]).sort());
      for (const job of sheet.jobs) expect(allowedKinds(part, job.itemId), `${name} ${job.itemId}`).toEqual(ALLOWED[name][job.itemId]);
    }
  });

  it("complete the part checks with every kind each job allows", async () => {
    for (const [name, { part, sheet }] of Object.entries(PARTS)) {
      const own = await check(`${name}-as-shipped`, sheet, part, {});
      expect(errors(own), `${name} as shipped`).toEqual([]);
      expect(own.completes).toBe(true);
      for (const job of sheet.jobs) {
        const current = part.initialState.equipment.find((entry) => entry.id === job.itemId)!.definitionId;
        for (const kind of allowedKinds(part, job.itemId).filter((candidate) => candidate !== current)) {
          const verdict = await check(`${name}-${job.itemId}-${kind}`, sheet, part, { items: { [job.itemId]: kind }, labels: { [job.itemId]: labelOf(kind) } });
          expect(errors(verdict), `${name}: ${job.itemId} as ${kind}`).toEqual([]);
          expect(verdict.completes, `${name}: ${job.itemId} as ${kind}`).toBe(true);
          expect(verdict.twoCopies?.completes, `${name}: two copies with ${job.itemId} as ${kind}`).toBe(true);
        }
      }
    }
  }, 240_000);

  it("leave no default wording, material or old equipment name in what a student reads", async () => {
    const { part: transferPart, sheet: transferSheet } = PARTS.transfer;
    const transferChoices: PartChoices = {
      items: { "beaker-250ml-1": "erlenmeyer-flask-250ml", "wash-bottle-1": "distilled-water-bottle" },
      labels: { "beaker-250ml-1": "Flask F", "graduated-cylinder-1": "Cylinder C", "wash-bottle-1": "Bottle B" },
      words: { sample: "zorbleck" },
      materials: { sampleLiquid: { label: "Quorvane fluid" }, rinseWater: { label: "Plimsoll rinse" } },
    };
    const transfer = specialise(transferPart, transferSheet, transferChoices);
    const transferText = studentText(transfer);
    for (const gone of [/sample/i, /beaker/i, /hard water/i, /deionized/i, /wash bottle/i, /graduated cylinder/i]) expect(transferText).not.toMatch(gone);
    for (const kept of ["zorbleck", "flask", "Flask F", "Cylinder C", "Bottle B", "Quorvane fluid", "Plimsoll rinse"]) expect(transferText).toContain(kept);
    expect(kindNoun("erlenmeyer-flask-250ml")).toBe("flask");

    const { part: precipitationPart, sheet: precipitationSheet } = PARTS.precipitation;
    const precipitationChoices: PartChoices = {
      items: { "reagent-beaker-1": "beaker-250ml", "wash-bottle-1": "distilled-water-bottle" },
      labels: { "beaker-250ml-1": "Vessel V", "stirring-rod-1": "Rod R", "beral-pipette-1": "Pipette P", "wash-bottle-1": "Bottle B" },
      words: { title: "Glorp Test", sample: "zorbleck", reagent: "quaxium wash", reagentName: "quaxide", analyte: "florium", colour: "mauve" },
      materials: {
        sampleLiquid: { label: "Zorbleck liquid" },
        reagentSolution: { label: "Quaxium wash" },
        rinseWater: { label: "Plimsoll rinse" },
        product: { substance: "Florium quaxide", soluteId: "florium-quaxide" },
      },
    };
    const precipitation = specialise(precipitationPart, precipitationSheet, precipitationChoices);
    const precipitationText = studentText(precipitation);
    for (const gone of [/hard.water/i, /calcium/i, /carbonate/i, /sodium/i, /white/i, /deionized/i, /sample/i, /wash bottle/i, /stirring rod/i, /dropping pipette/i]) {
      expect(precipitationText).not.toMatch(gone);
    }
    for (const kept of ["Glorp Test", "zorbleck", "quaxium wash", "quaxide", "florium", "mauve", "Zorbleck liquid", "Plimsoll rinse", "Vessel V", "Rod R"]) {
      expect(precipitationText).toContain(kept);
    }
    // The working beaker is labelled with what it holds.
    expect(precipitation.initialState.equipment.find((entry) => entry.id === "reagent-beaker-1")!.label).toBe("Quaxium wash");
    for (const portion of ["add-reagent-portion-1", "add-reagent-portion-2", "add-reagent-portion-3"]) {
      const parameters = precipitation.actions.find((entry) => entry.id === portion)!.parameters as Record<string, unknown>;
      expect(parameters.precipitateSubstance).toBe("Florium quaxide");
      expect(parameters.precipitateSoluteId).toBe("florium-quaxide");
    }
    // As shipped, the steps name no precipitate: the runtime's default is calcium carbonate.
    expect(precipitationPart.actions.find((entry) => entry.id === "add-reagent-portion-1")!.parameters).not.toHaveProperty("precipitateSubstance");

    // The made-up parts still play.
    for (const [name, sheet, part, choices] of [
      ["transfer-made-up", transferSheet, transferPart, transferChoices],
      ["precipitation-made-up", precipitationSheet, precipitationPart, precipitationChoices],
    ] as const) {
      const verdict = await check(name, sheet, part, choices);
      expect(errors(verdict), name).toEqual([]);
      expect(verdict.completes, name).toBe(true);
    }
  }, 120_000);

  it("name a specialised part by its choices: the same choices give the same id, others another", () => {
    const { part, sheet } = PARTS.transfer;
    const a = specialise(part, sheet, { words: { sample: "brine" }, items: { "beaker-250ml-1": "beaker-150ml" } });
    const b = specialise(part, sheet, { items: { "beaker-250ml-1": "beaker-150ml" }, words: { sample: "brine" } });
    const c = specialise(part, sheet, { items: { "beaker-250ml-1": "beaker-150ml" } });
    expect(a.id).toMatch(/^transfer-practice_[0-9a-f]{8}$/);
    expect(b.id).toBe(a.id);
    expect(c.id).not.toBe(a.id);
    // Choices that change nothing are no choice at all.
    expect(specialise(part, sheet, { items: { "beaker-250ml-1": "beaker-250ml" }, words: { sample: "sample" } }).id).toBe(part.id);
    expect(applyPreset(part, sheet, "transfer-3d").id).toBe("transfer-3d");
    const more = applyPreset(part, sheet, "transfer-3d", { words: { sample: "brine" } });
    expect(more.id).toMatch(/^transfer-3d_[0-9a-f]{8}$/);
    expect(more.composition?.catalogDisposition).toBe("composable");
  });

  it("refuse what cannot work", () => {
    const { part, sheet } = PARTS.precipitation;
    expect(() => specialise(part, sheet, { items: { "beaker-250ml-1": "erlenmeyer-flask-250ml" } })).toThrow(/cannot do the job/);
    expect(() => specialise(part, sheet, { items: { "stirring-rod-1": "glass-funnel" } })).toThrow(/cannot do the job/);
    expect(() => specialise(part, sheet, { items: { "no-such-item": "beaker-250ml" } })).toThrow(/no bench item/);
    expect(() => specialise(part, sheet, { words: { nonsense: "x" } })).toThrow(/no wording input/);
    expect(() => specialise(part, sheet, { materials: { nonsense: { label: "x" } } })).toThrow(/no material input/);
    expect(() => specialise(part, sheet, { materials: { rinseWater: { label: "Rinse", kind: "solution" } } })).toThrow(/can be liquid, not solution/);
    expect(() => specialise(part, sheet, { materials: { sampleLiquid: { label: " " } } })).toThrow(/needs a name/);
    expect(() => specialise(part, sheet, { materials: { product: { substance: "", soluteId: "x" } } })).toThrow(/needs a substance/);
    expect(() => applyPreset(part, sheet, "no-such-preset")).toThrow(/no preset/);
  });

  it("say when a setting would not fit the equipment chosen", () => {
    const { part, sheet } = PARTS.transfer;
    expect(capacityProblems(part, sheet, {})).toEqual([]);
    const small = specialise(part, sheet, { items: { "graduated-cylinder-1": "graduated-cylinder-25ml" } });
    expect(capacityProblems(small, sheet, { transferVolumeMl: 20 })).toEqual([]);
    expect(capacityProblems(small, sheet, { transferVolumeMl: 40 }).length).toBeGreaterThan(0);
    const beaker = specialise(part, sheet, { items: { "beaker-250ml-1": "beaker-150ml" } });
    expect(capacityProblems(beaker, sheet, { transferVolumeMl: 200 }).length).toBeGreaterThan(0);
  });

  it("read setting ids with hyphens and underscores, as the compiler does", () => {
    // 2D slot ids such as `i1-r1-9-concentrationCalculationId` have hyphens; a part with one must drop and check alike.
    const rename = <T>(value: T): T => JSON.parse(JSON.stringify(value).replaceAll("transferVolumeMl", "transfer-volume_ml")) as T;
    const part = rename(PARTS.transfer.part);
    const sheet = rename(PARTS.transfer.sheet);
    expect(applyPreset(part, sheet, "transfer-3d")).toEqual(read("techniques-3d/transfer-3d.json"));
    const small = specialise(part, sheet, { items: { "graduated-cylinder-1": "graduated-cylinder-25ml" } });
    expect(capacityProblems(small, sheet, { "transfer-volume_ml": 20 })).toEqual([]);
    expect(capacityProblems(small, sheet, { "transfer-volume_ml": 40 }).length).toBeGreaterThan(0);
  });
});
