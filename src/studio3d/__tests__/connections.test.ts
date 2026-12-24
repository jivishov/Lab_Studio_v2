import { describe, expect, it } from "vitest";
import type { TechniqueDefinition } from "../../domain/types";
import { buildFromDocument, type BuildDiagnostic } from "../experiment/build";
import { loadCatalogue, resolvePart, type Catalogue } from "../experiment/catalogue";
import { checkDocument, resolveDocumentParts } from "../experiment/compose";
import {
  compiledReferenceName,
  compiledResultName,
  declaredIn,
  keepsConfiguredName,
  needLandingProblems,
  slotLandings,
  suggestConnections,
  type Producer,
} from "../experiment/connections";
import { isResultReference, type DocumentPart, type ExperimentDocument, type ResultReference } from "../experiment/document";
import { shippedDocument } from "./support/experimentLibrary";
import { readPublic } from "./support/publicFiles";

/**
 * Result connections (composable 3D plan, stage S08, 2026-11-11). A part's value that comes from an earlier part's
 * result is written `{ from: { part, output } }`, and compose writes the name the compiler gives that result
 * (`connections.ts`). The naming rule is proved against the compiler on every evidence output of the three shipped
 * experiments; a connection that cannot work is refused with one sentence naming both parts; the Studio's default
 * connections are the nearest fitting earlier result.
 */

let catalogue: Promise<Catalogue> | undefined;
const library = () => (catalogue ??= loadCatalogue(readPublic));

const from = (part: string, output: string): ResultReference => ({ from: { part, output } });

const partOf = (document: ExperimentDocument, instanceId: string): DocumentPart => {
  const part = document.parts.find((candidate) => candidate.instanceId === instanceId);
  if (!part) throw new Error(`No part "${instanceId}".`);
  return part;
};

/** Hard water as it ships, changed, checked with the parts library's declarations. */
const hardWater = async (change: (document: ExperimentDocument) => void = () => undefined) => {
  const lib = await library();
  const document = structuredClone(await shippedDocument("hard-water-demo"));
  change(document);
  const { techniques, refusals } = await resolveDocumentParts(document, (part, choices) => resolvePart(lib, part, choices));
  expect([...refusals]).toEqual([]);
  return checkDocument(document, (instanceId) => techniques.get(instanceId), refusals, declaredIn(lib));
};

const errors = (diagnostics: BuildDiagnostic[]) => diagnostics.filter((entry) => entry.severity === "error").map((entry) => entry.message);

describe("compiledResultName", () => {
  it("names every evidence output of every part of the shipped experiments as the compiler does", async () => {
    const lib = await library();
    const index = await readPublic("labs-3d", "index.json") as Array<{ id: string }>;
    expect(index.map(({ id }) => id)).toEqual(expect.arrayContaining(["intro-filtration-demo", "hard-water-demo", "paper-chromatography"]));
    const counts = { named: 0, prefixed: 0, preserved: 0 };
    for (const { id } of index) {
      const result = await buildFromDocument({
        document: await shippedDocument(id),
        resolvePart: (part, choices) => resolvePart(lib, part, choices),
        declared: declaredIn(lib),
        authority: "teacher",
      });
      if (!result.ok) throw new Error(result.diagnostics.map((entry) => entry.message).join("\n"));
      // No warning either: no shipped experiment names a result by hand.
      expect(result.diagnostics, id).toEqual([]);
      const { built } = result;
      for (const instance of built.lab.compositionManifest!.instances) {
        const source = built.configured.techniqueInstances.find((entry) => entry.instanceId === instance.instanceId)!;
        const technique = built.techniques.get(instance.techniqueId)!;
        const producer: Producer = {
          instanceId: source.instanceId,
          technique,
          values: source.bindings.configuration,
          ...(source.preserveIds ? { preserveIds: source.preserveIds } : {}),
        };
        for (const output of instance.evidenceOutputs) {
          expect(compiledResultName(producer, output.sourceId), `${id}: ${instance.instanceId}, ${output.sourceId}`).toBe(output.referenceId);
          const own = technique.composition!.evidenceOutputs.find((entry) => entry.id === output.sourceId)!.referenceId!;
          counts.named += 1;
          if (source.preserveIds?.references?.[own] !== undefined) counts.preserved += 1;
          else if (output.referenceId === `${instance.instanceId}--${own}`) counts.prefixed += 1;
        }
      }
    }
    // Both ways a shipped result is named occur: with the part's prefix, and kept by the part's `preserveIds`.
    expect(counts.prefixed).toBeGreaterThan(0);
    expect(counts.preserved).toBeGreaterThan(0);
    expect(counts.named).toBe(counts.prefixed + counts.preserved);
  });

  it("names a result by a configuration slot's value when the part records it under one", async () => {
    // The calculation part played alone records the dry solid's mass under the name its need holds.
    const technique = await resolvePart(await library(), "hard-water-calculation-practice", {});
    const output = technique.composition!.evidenceOutputs.find((entry) => entry.referenceId === "{{config.precipitateMassCalculationId}}");
    expect(output).toBeDefined();
    const producer = (values: Record<string, unknown>): Producer => ({ instanceId: "calculation", technique, values });
    expect(compiledResultName(producer({ precipitateMassCalculationId: "drying--precipitate-mass" }), output!.id)).toBe("drying--precipitate-mass");
    // Left out, the slot's default.
    expect(compiledResultName(producer({}), output!.id)).toBe("precipitate-mass");
    // An unnamed output, and a name that already carries the prefix, are not prefixed again.
    expect(compiledReferenceName(producer({}), "calculation--hardness")).toBe("calculation--hardness");
  });
});

describe("connecting a result", () => {
  it("is how hard water reads its three results, and composes to the lab it ships", async () => {
    const document = await shippedDocument("hard-water-demo");
    const connections = document.parts.flatMap((part) => Object.entries(part.values)
      .filter(([, value]) => isResultReference(value)).map(([slot, value]) => [part.instanceId, slot, value]));
    expect(connections).toEqual([
      ["drying", "filterPaperMassMeasurementId", from("filtration", "filter-paper-mass")],
      ["hard-water-calculation", "sampleVolumeMeasurementId", from("measuring-volume", "sample-volume")],
      ["hard-water-calculation", "precipitateMassCalculationId", from("drying", "precipitate-mass")],
    ]);
    const { diagnostics, composed } = await hardWater();
    expect(diagnostics).toEqual([]);
    expect(composed?.source).toEqual(await readPublic("labs-3d", "hard-water-demo.json"));
  });

  it("refuses a result of the wrong kind", async () => {
    const { diagnostics, composed } = await hardWater((document) => {
      partOf(document, "hard-water-calculation").values.precipitateMassCalculationId = from("drying", "combined-mass");
    });
    expect(composed).toBeUndefined();
    expect(diagnostics).toEqual([{
      severity: "error",
      message: "The part \"Calculate the hardness\" reads \"the dry solid's mass, by difference\" (a calculation in g), but the part \"Dry and weigh the solid\" gives \"the watch glass, paper and dry solid's mass\" (a measurement in g).",
      instanceId: "hard-water-calculation",
      slotId: "precipitateMassCalculationId",
    }]);
  });

  it("refuses a result in the wrong unit, and never converts one", async () => {
    const { diagnostics } = await hardWater((document) => {
      partOf(document, "hard-water-calculation").values.sampleVolumeMeasurementId = from("filtration", "filter-paper-mass");
    });
    expect(errors(diagnostics)).toEqual([
      "The part \"Calculate the hardness\" reads \"the sample's volume, as measured\" (a measurement in mL), but the part \"Filter the precipitate\" gives \"the dry filter paper's mass, as the balance shows it\" (a measurement in g).",
    ]);
  });

  it("refuses a part that reads a result before the part that records it runs", async () => {
    const { diagnostics } = await hardWater((document) => {
      const calculation = partOf(document, "hard-water-calculation");
      document.parts = document.parts.filter((part) => part !== calculation);
      document.parts.splice(document.parts.findIndex((part) => part.instanceId === "drying"), 0, calculation);
    });
    expect(errors(diagnostics)).toEqual([
      "The part \"Calculate the hardness\" reads \"the dry solid's mass, by difference\" from the part \"Dry and weigh the solid\", which runs after it. Move that part earlier, or connect a result of a part before it.",
    ]);
  });

  it("refuses a result the part reads with nothing connected", async () => {
    const { diagnostics } = await hardWater((document) => {
      delete partOf(document, "hard-water-calculation").values.sampleVolumeMeasurementId;
    });
    expect(errors(diagnostics)).toEqual([
      "The part \"Calculate the hardness\" reads \"the sample's volume, as measured\" (a measurement in mL), and no result is connected to it. Connect it to a result of a part before it.",
    ]);
  });

  it("refuses a part or a result the experiment does not have, and a result put in a setting", async () => {
    const { diagnostics } = await hardWater((document) => {
      partOf(document, "drying").values.filterPaperMassMeasurementId = from("weighing", "filter-paper-mass");
      partOf(document, "hard-water-calculation").values.sampleVolumeMeasurementId = from("measuring-volume", "sample-mass");
      partOf(document, "hard-water-calculation").values.calculationTolerance = from("drying", "precipitate-mass");
    });
    expect(errors(diagnostics)).toEqual([
      "The part \"Dry and weigh the solid\" reads \"the dry filter paper's mass, weighed before filtering\" from \"weighing\", which is not a part of this experiment.",
      "The part \"Calculate the hardness\" reads \"the sample's volume, as measured\" from the part \"Measure the sample\", which records no result \"sample-mass\".",
      "The part \"Calculate the hardness\" connects a result to \"calculationTolerance\", which is one of its settings, not a result it reads.",
    ]);
  });

  it("still takes a result named by hand, with a warning, and composes the same lab", async () => {
    const { diagnostics, composed } = await hardWater((document) => {
      partOf(document, "drying").values.filterPaperMassMeasurementId = "filtration--filter-paper-mass";
    });
    expect(diagnostics).toEqual([{
      severity: "warning",
      message: "The part \"Dry and weigh the solid\" names a result by hand: it reads \"the dry filter paper's mass, weighed before filtering\" as \"filtration--filter-paper-mass\". Connect it to that part's result instead.",
      instanceId: "drying",
      slotId: "filterPaperMassMeasurementId",
    }]);
    expect(composed?.source).toEqual(await readPublic("labs-3d", "hard-water-demo.json"));
  });

  it("says when a name typed by hand matches nothing a part before it records", async () => {
    const { diagnostics } = await hardWater((document) => {
      partOf(document, "drying").values.filterPaperMassMeasurementId = "filter-paper-mass";
    });
    expect(diagnostics.map(({ severity, message }) => ({ severity, message }))).toEqual([{
      severity: "warning",
      message: "The part \"Dry and weigh the solid\" names a result by hand: it reads \"the dry filter paper's mass, weighed before filtering\" as \"filter-paper-mass\". No part before it records a result by that name, so the experiment may not be finishable. Connect it to a part's result instead.",
    }]);
  });

  it("works for a calculation lab step between parts, which reads the compiled name as written", async () => {
    const step = (after: string, reads: ResultReference) => (document: ExperimentDocument) => {
      document.steps = [{
        id: "check-solid",
        title: "Check the solid",
        after,
        steps: [{
          kind: "calculation",
          id: "solid-check",
          title: "Work out the solid's mass again",
          description: "Work out the dry solid's mass again from the two weighings.",
          parameters: { calculationId: "solid-check-mass", precipitateMassCalculationId: reads },
        }],
      }];
    };
    const { diagnostics, composed } = await hardWater(step("drying", from("drying", "precipitate-mass")));
    expect(diagnostics).toEqual([]);
    const action = composed!.source.actions.find((entry) => entry.id === "solid-check")!;
    expect(action.parameters.precipitateMassCalculationId).toBe("drying--precipitate-mass");
    expect(action.effect?.targets).toEqual(expect.arrayContaining([{ domain: "evidence", reference: "drying--precipitate-mass" }]));

    expect(errors((await hardWater(step("filtration", from("drying", "precipitate-mass")))).diagnostics)).toEqual([
      "The lab step \"Work out the solid's mass again\" reads \"precipitate-mass\" from the part \"Dry and weigh the solid\", which runs after it. Move that part earlier, or connect a result of a part before it.",
    ]);
    expect(errors((await hardWater(step("drying", from("drying", "combined-mass")))).diagnostics)).toEqual([
      "The lab step \"Work out the solid's mass again\" reads \"combined-mass\" (a calculation), but the part \"Dry and weigh the solid\" gives \"the watch glass, paper and dry solid's mass\" (a measurement in g).",
    ]);
  });
});

describe("suggestConnections", () => {
  it("connects each part's needs as hard water does, from the parts' starting values", async () => {
    const lib = await library();
    const document = structuredClone(await shippedDocument("hard-water-demo"));
    expect(suggestConnections(document, lib)).toEqual([]);
    // What adding the parts in the Studio gives: each need's starting name.
    partOf(document, "drying").values.filterPaperMassMeasurementId = "filter-paper-mass";
    partOf(document, "hard-water-calculation").values.sampleVolumeMeasurementId = "sample-volume";
    partOf(document, "hard-water-calculation").values.precipitateMassCalculationId = "precipitate-mass";
    expect(suggestConnections(document, lib)).toEqual([
      { part: "drying", slot: "filterPaperMassMeasurementId", from: { part: "filtration", output: "filter-paper-mass" }, guess: false },
      { part: "hard-water-calculation", slot: "sampleVolumeMeasurementId", from: { part: "measuring-volume", output: "sample-volume" }, guess: false },
      { part: "hard-water-calculation", slot: "precipitateMassCalculationId", from: { part: "drying", output: "precipitate-mass" }, guess: false },
    ]);
  });

  it("suggests the nearest of several fitting results, marked as a guess, and nothing when none fits", async () => {
    const lib = await library();
    const part = (instanceId: string, id: string): DocumentPart => ({ instanceId, part: id, items: {}, values: {} });
    expect(suggestConnections({ parts: [part("filtration", "filtration-3d"), part("drying", "drying-3d"), part("drying-2", "drying-3d")] }, lib)).toEqual([
      { part: "drying", slot: "filterPaperMassMeasurementId", from: { part: "filtration", output: "filter-paper-mass" }, guess: false },
      // The first drying weighed two masses in g after the filter paper: the nearest is suggested, and the teacher should look.
      { part: "drying-2", slot: "filterPaperMassMeasurementId", from: { part: "drying", output: "watch-glass-mass" }, guess: true },
    ]);
    expect(suggestConnections({ parts: [part("drying", "drying-3d")] }, lib)).toEqual([]);
  });
});

describe("which inputs can take another part's result", () => {
  it("follows the compiler: a configured name is kept under a capitalised id ending or a fixed name, and renamed under a plain one", () => {
    const kept = ["filterPaperMassMeasurementId", "precipitateMassCalculationId", "sourceMeasurementId", "sourceMeasurementIds", "measurementPrefix",
      "studentNotebookTag", "tag", "repeatGroupId", "note", "label"];
    const renamed = ["measurementId", "calculationId", "measurementIds", "referenceId", "outputId", "evidenceId", "actionId", "nodeId", "timerId"];
    expect(kept.filter((key) => !keepsConfiguredName(key))).toEqual([]);
    expect(renamed.filter((key) => keepsConfiguredName(key))).toEqual([]);
  });

  it("judges a nested value by its own key, as the compiler does, so a formula's inputs pass through", () => {
    const technique = {
      title: "A formula",
      actions: [{ id: "work-out", label: "Work it out", parameters: { formula: { inputs: {
        mass: { sourceMeasurementId: "{{config.massId}}" },
        volume: { measurementId: "{{config.volumeId}}" },
      } } } }],
      process: { nodes: [], edges: [] },
      successCriteria: [],
      composition: { evidenceOutputs: [] },
    } as unknown as TechniqueDefinition;
    expect(slotLandings(technique, "massId")).toEqual([
      { path: "actions/work-out/parameters/formula/inputs/mass/sourceMeasurementId", key: "sourceMeasurementId", step: "Work it out", kept: true },
    ]);
    expect(needLandingProblems(technique, "massId")).toEqual([]);
    expect(needLandingProblems(technique, "volumeId")).toEqual([
      "The part \"A formula\" cannot read another part's result through \"volumeId\": its step \"Work it out\" puts the name in \"measurementId\" (actions/work-out/parameters/formula/inputs/volume/measurementId), where the compiler does not keep it as written. This is a fault in the part, not in the experiment.",
    ]);
  });

  it("passes over the stand-in step, which records the need when the part is played alone", async () => {
    const lib = await library();
    const drying = lib.parts.find((part) => part.id === "drying")!;
    const [need] = drying.needs;
    const technique = await resolvePart(lib, "drying", {});
    // The stand-in records under its own copy's name; that is a record, not a read.
    expect(need.standIn).toBe("note-paper-mass");
    expect(slotLandings(technique, need.slot).filter((landing) => !landing.kept).map((landing) => landing.path))
      .toEqual(["actions/note-paper-mass/parameters/measurementId"]);
    expect(needLandingProblems(technique, need.slot, need.standIn)).toEqual([]);
    expect(needLandingProblems(technique, need.slot)).toHaveLength(1);
  });

  it("finds every need of every part offered for experiments carried through as written", async () => {
    const lib = await library();
    const offered = lib.parts.flatMap((part) => [
      ...(part.composable ? [{ id: part.techniqueId, needs: part.needs }] : []),
      ...part.presets.filter((preset) => preset.composable).map((preset) => ({ id: preset.id, needs: part.needs.filter((need) => preset.needs.includes(need.slot)) })),
    ]).filter((entry) => entry.needs.length);
    // The colour and absorbance pack (S19, 2026-11-22) adds the reading parts, each reading the wavelength the
    // spectrophotometer was zeroed at: absorbance, percent transmittance (2026-11-23) and absorbance at a set time. The
    // titration pack (2026-11-24) adds the hydrogen peroxide sample, reading the permanganate's standardized molarity,
    // and the two averages, reading their trials' results. The vacuum pack (2026-11-24) adds drying to constant mass,
    // reading the filter paper's mass as Dry and Weigh does. The temperature and time pack (2026-11-26) adds the
    // temperature change on dissolving, in both forms, reading the calorimeter's heat capacity.
    expect(offered.map((entry) => entry.id)).toEqual(["drying-3d", "hard-water-calculation-3d", "photometer-reading-3d",
      "photometer-transmittance-3d", "timed-reading-3d", "peroxide-sample-3d", "peroxide-sample-standardized-3d",
      "standardization-mean-3d", "standardization-mean-of-trials-3d", "sample-mean-3d", "sample-mean-of-trials-3d",
      "constant-mass-drying-3d", "temperature-change-practice", "temperature-change-3d",
      // S24-parts-1 (2026-12-14): Calculate from Earlier Results' preset, whose six inputs take any earlier result.
      "result-calculation-3d",
      // The answers of 2026-12-24 (item 3): Mix Two Solutions in a Calorimeter, in both forms, reading the calorimeter's
      // heat capacity as the temperature change on dissolving does.
      "solution-mixing-practice", "solution-mixing-3d"]);
    for (const { id, needs } of offered) {
      const technique = await resolvePart(lib, id, {});
      for (const need of needs) {
        expect(slotLandings(technique, need.slot).length, `${id}: ${need.slot}`).toBeGreaterThan(0);
        expect(needLandingProblems(technique, need.slot, need.standIn), `${id}: ${need.slot}`).toEqual([]);
      }
    }
  });
});
