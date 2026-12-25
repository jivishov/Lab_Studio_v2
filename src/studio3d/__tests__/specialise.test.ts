import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { TechniqueDefinition } from "../../domain/types";
import { equipmentById } from "../../equipment/catalog";
import { checkPart, type PartVerdict } from "../check/checkPart";
import type { CatalogueFile } from "../experiment/catalogue";
import type { PartChoices } from "../experiment/partChoices";
import type { PartSheet } from "../experiment/partSheet";
import { allowedKinds, applyPreset, capacityProblems, jobKinds, kindNoun, partFrom, presetOf, specialise } from "../experiment/specialise";

/**
 * The first two generic parts (composable 3D plan, stage S04, 2026-11-10; `proposals/C3D_GENERIC_PARTS_DESIGN.md`):
 * Transfer Liquid and Hard-Water Calcium Carbonate Precipitation, each a part with a sheet of what a teacher may
 * choose. With no choices a part is exactly what shipped and its presets are the shipped twins; every kind of
 * equipment a job allows still completes in the part checks; made-up wording and materials leave none of the
 * defaults in what a student reads, in these two and in the other four parts S05 made generic (since the fidelity
 * review of S00-S20, M6, 2026-11-27); ids are stable; and what cannot work is refused.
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
    "graduated-cylinder-1": ["graduated-cylinder", "graduated-cylinder-10ml", "graduated-cylinder-25ml"],
    "beaker-250ml-1": ["beaker-100ml", "beaker-150ml", "beaker-250ml", "erlenmeyer-flask-125ml", "erlenmeyer-flask-250ml"],
    "wash-bottle-1": ["distilled-water-bottle", "wash-bottle"],
  },
  precipitation: {
    // Only the 250 mL beaker has a rest the stirring rod stands in.
    "beaker-250ml-1": ["beaker-250ml"],
    "reagent-beaker-1": ["beaker-100ml", "beaker-150ml", "beaker-250ml"],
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
    // The rinse is named "Distilled water", not a made-up liquid, because its bottle is the distilled water bottle: a
    // bottle with a contents name written on it holds only that liquid (`printedLabels.ts`, 2026-12-25).
    const { part: transferPart, sheet: transferSheet } = PARTS.transfer;
    const transferChoices: PartChoices = {
      items: { "beaker-250ml-1": "erlenmeyer-flask-250ml", "wash-bottle-1": "distilled-water-bottle" },
      labels: { "beaker-250ml-1": "Flask F", "graduated-cylinder-1": "Cylinder C", "wash-bottle-1": "Bottle B" },
      words: { sample: "zorbleck" },
      materials: { sampleLiquid: { label: "Quorvane fluid" }, rinseWater: { label: "Distilled water" } },
    };
    const transfer = specialise(transferPart, transferSheet, transferChoices);
    const transferText = studentText(transfer);
    for (const gone of [/sample/i, /beaker/i, /hard water/i, /deionized/i, /wash bottle/i, /graduated cylinder/i]) expect(transferText).not.toMatch(gone);
    for (const kept of ["zorbleck", "flask", "Flask F", "Cylinder C", "Bottle B", "Quorvane fluid", "Distilled water"]) expect(transferText).toContain(kept);
    expect(kindNoun("erlenmeyer-flask-250ml")).toBe("flask");
    // "0.100 M NaOH" ends in a formula, so the noun comes from the id, not "naoh" (the fidelity review of S00-S20, M5).
    expect(kindNoun("naoh-bottle")).toBe("bottle");
    expect(kindNoun("sample-bottle-1l")).toBe("bottle");

    const { part: precipitationPart, sheet: precipitationSheet } = PARTS.precipitation;
    const precipitationChoices: PartChoices = {
      items: { "reagent-beaker-1": "beaker-250ml", "wash-bottle-1": "distilled-water-bottle" },
      labels: { "beaker-250ml-1": "Vessel V", "stirring-rod-1": "Rod R", "beral-pipette-1": "Pipette P", "wash-bottle-1": "Bottle B" },
      words: { title: "Glorp Test", sample: "zorbleck", reagent: "quaxium wash", reagentName: "quaxide", analyte: "florium", colour: "mauve" },
      materials: {
        sampleLiquid: { label: "Zorbleck liquid" },
        reagentSolution: { label: "Quaxium wash" },
        rinseWater: { label: "Distilled water" },
        product: { substance: "Florium quaxide", soluteId: "florium-quaxide" },
      },
    };
    const precipitation = specialise(precipitationPart, precipitationSheet, precipitationChoices);
    const precipitationText = studentText(precipitation);
    for (const gone of [/hard.water/i, /calcium/i, /carbonate/i, /sodium/i, /white/i, /deionized/i, /sample/i, /wash bottle/i, /stirring rod/i, /dropping pipette/i]) {
      expect(precipitationText).not.toMatch(gone);
    }
    for (const kept of ["Glorp Test", "zorbleck", "quaxium wash", "quaxide", "florium", "mauve", "Zorbleck liquid", "Distilled water", "Vessel V", "Rod R"]) {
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

  /*
   * The other four parts S05 made generic (the fidelity review of S00-S20, M6, 2026-11-27): until then the proof
   * above covered only Transfer Liquid and the precipitation. These four name their items by kind ("the ring stand"),
   * so a teacher's label renames the bench item and a kind's noun replaces the old one; a step that quotes a label
   * quotes the teacher's (`{{label.x}}`). Each is played as the parts check plays it, its stand-ins' names its own.
   */
  it("leave no default wording, material or old equipment name in the other four S05 parts", async () => {
    const cases: Array<{ id: string; choices: PartChoices; gone: RegExp[]; kept: string[] }> = [
      {
        id: "filtration",
        choices: {
          items: { "beaker-250ml-1": "erlenmeyer-flask-250ml", "wash-bottle-1": "distilled-water-bottle" },
          labels: { "beaker-250ml-1": "Flask F", "filter-paper-1": "Paper P", "wash-bottle-1": "Bottle B" },
          materials: { rinseWater: { label: "Distilled water" } },
        },
        gone: [/beaker/i, /deionized/i, /wash bottle/i],
        kept: ["flask", "Flask F", "Paper P", "Bottle B", "Distilled water"],
      },
      {
        id: "drying",
        choices: {
          items: { "erlenmeyer-flask-250ml-1": "beaker-250ml", "lab-sink-1": "waste-beaker", "scoopula-1": "spatula" },
          labels: { "erlenmeyer-flask-250ml-1": "Vessel V", "lab-sink-1": "Waste W", "scoopula-1": "Spatula S", "drying-oven-1": "Oven O" },
        },
        gone: [/flask/i, /sink/i, /scoop/i, /drying oven/i],
        kept: ["beaker", "spatula", "Vessel V", "Waste W", "Spatula S", "Oven O"],
      },
      {
        id: "thermal-decomposition",
        choices: {
          items: {
            "working-sample-portion-1": "sample-bottle",
            "unused-sample-recovery-1": "erlenmeyer-flask-250ml",
            "heated-product-recovery-1": "erlenmeyer-flask-250ml",
          },
          labels: { "working-sample-portion-1": "Bottle M", "unused-sample-recovery-1": "Flask U", "heated-product-recovery-1": "Flask H" },
        },
        // The recovery steps quoted the default labels ("labelled "Unused Sample"") until 2026-11-27.
        gone: [/vial/i, /beaker/i, /issued to you/i, /unused sample/i, /made from heating/i],
        kept: ["bottle", "flask", 'labelled "Flask U"', 'labelled "Flask H"', "Bottle M"],
      },
      {
        id: "calculation",
        choices: {
          labels: { "graduated-cylinder-1": "Cylinder C" },
          words: { step: "Work out the glorp", question: "Work out the glorp in zorbs per litre, then enter it.", done: "The glorp is within tolerance." },
        },
        gone: [/calculate the hardness/i, /hardness is within/i, /1,000,000/, /25 mL graduated cylinder/i],
        kept: ["Work out the glorp", "zorbs per litre", "The glorp is within tolerance.", "Cylinder C"],
      },
    ];
    for (const { id, choices, gone, kept } of cases) {
      const sheet = sheetOf(id);
      const part = read<TechniqueDefinition>(`techniques-3d/${sheet.techniqueId}.json`);
      const text = studentText(specialise(part, sheet, choices));
      for (const pattern of gone) expect(text, `${id}: ${pattern}`).not.toMatch(pattern);
      for (const phrase of kept) expect(text, `${id}: ${phrase}`).toContain(phrase);
      if (id === "calculation") {
        // What a teacher cannot choose yet (M6, reported): the part's own learning goal, the only text left that
        // names hardness in mg/L as CaCO3. The unit of the result is the template's. The title named hardness too
        // until it became "Calculate from a Precipitate's Mass" (S12 1, Emil's answers of 2026-12-15).
        expect(text.split("\n").filter((line) => /hardness|CaCO3/i.test(line))).toEqual([part.learningGoal]);
      }
      const verdict = await checkPart(presetOf(part, sheet, { id: `check-${id}-made-up`, composable: true, choices }), {
        values: sheet.values,
        ownNames: sheet.needs.filter((need) => need.standIn).map((need) => need.slot),
      });
      expect(errors(verdict), `${id} made up`).toEqual([]);
      expect(verdict.completes, `${id} made up`).toBe(true);
    }
  }, 240_000);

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

/**
 * A job done another way (stage S12, 2026-11-15; DECISIONS_FOR_EMIL C4): Dry and Weigh's filtrate goes down the sink
 * by default, or into a waste container under the shared action "Collect the filtrate in the designated waste
 * container". Choosing the container changes the step, its role and how it is judged done; the sink stays as shipped.
 */
describe("a job done another way (S12)", () => {
  const part = read<TechniqueDefinition>("techniques-3d/drying-practice.json");
  const sheet = sheetOf("drying");
  const WASTE: PartChoices = { items: { "lab-sink-1": "waste-beaker" }, labels: { "lab-sink-1": "Barium waste" } };
  const step = (technique: TechniqueDefinition) => technique.actions.find((entry) => entry.id === "filtrate-to-sink")!;

  it("offers the waste beaker beside the sink, and leaves the sink as shipped", () => {
    expect(allowedKinds(part, "lab-sink-1")).toEqual(["lab-sink"]);
    expect(jobKinds(part, sheet, "lab-sink-1")).toEqual(["lab-sink", "waste-beaker"]);
    expect(specialise(part, sheet, {})).toEqual(part);
    expect(applyPreset(part, sheet, "drying-3d")).toEqual(read("techniques-3d/drying-3d.json"));
  });

  it("pours into the waste container under the waste action, and says so", () => {
    const technique = specialise(part, sheet, WASTE);
    const action = step(technique);
    expect(action.atomId).toBe("atom.transfer.filtrate-to-waste-container");
    expect(action.parameters).not.toHaveProperty("toDrain");
    expect(action.parameters).not.toHaveProperty("tag");
    expect(action.parameters.targetDefinitionId).toBe("waste-beaker");
    expect(action.interaction?.targetDefinitionId).toBe("waste-beaker");
    expect((action as unknown as { equipmentRoleBindings: Record<string, string> }).equipmentRoleBindings)
      .toEqual({ "filtration-receiver": "erlenmeyer-flask-250ml", "waste-receiver": "waste-beaker" });
    expect(technique.composition!.equipmentRoles.find((role) => role.sourceInstanceIds?.includes("lab-sink-1")))
      .toMatchObject({ roleId: "waste-receiver", allowedDefinitionIds: ["waste-beaker"] });
    expect(technique.requiredEquipment).not.toContain("lab-sink");
    const node = technique.process.nodes.find((entry) => entry.actionId === "filtrate-to-sink")!;
    expect(node.validation).toEqual([{ id: "filtrate-to-sink-node-done", type: "actionEvidence", label: "Action filtrate-to-sink was completed.", actionId: "filtrate-to-sink" }]);
    expect(action.label).toBe("Pour the filtrate into the barium waste");
    expect(node.description).toBe("Pour the filtrate from the flask into the barium waste.");
    expect(studentText(technique)).not.toMatch(/sink|drain/i);
  });

  // Played through in the sulfate experiment (`milestoneB.test.ts`): Dry and Weigh cannot be played alone, as shipped
  // either, since its first step stands in for a weighing another part does.
  it("does the same in the twin experiments compose", () => {
    const twin = applyPreset(part, sheet, "drying-3d", WASTE);
    expect(twin.id).toMatch(/^drying-3d_[0-9a-f]{8}$/);
    expect(step(twin).atomId).toBe("atom.transfer.filtrate-to-waste-container");
    expect(step(twin).parameters).not.toHaveProperty("toDrain");
  });

  it("refuses an alternative that does not fit the part or the atom registry", () => {
    const withAlternative = (change: (alternative: NonNullable<PartSheet["jobs"][number]["alternatives"]>[number]) => void): PartSheet => {
      const changed = structuredClone(sheet);
      change(changed.jobs.find((job) => job.itemId === "lab-sink-1")!.alternatives![0]);
      return changed;
    };
    const { templates: _templates, ...bare } = sheet;
    const rebuild = (changed: PartSheet) => partFrom(part, { ...bare, jobs: changed.jobs });
    expect(() => rebuild(sheet)).not.toThrow();
    expect(() => specialise(part, withAlternative((entry) => { entry.replaces = "filtration-receiver"; }), WASTE)).toThrow(/does not play the role/);
    expect(() => specialise(part, withAlternative((entry) => { entry.drop.push("actions/#no-such-step/parameters/x"); }), WASTE)).toThrow(/does not have/);
    expect(() => rebuild(withAlternative((entry) => { delete entry.set["actions/#filtrate-to-sink/atomId"]; }))).toThrow(/its atom "atom.transfer.filtrate-to-drain" takes/);
    expect(() => rebuild(withAlternative((entry) => { delete entry.set["process/nodes/#filtrate-to-sink-node/validation/#filtrate-to-sink-node-done"]; })))
      .toThrow(/notebook tag "filtrate-disposed"/);
  });
});
