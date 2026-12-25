import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { UNIVERSAL_INDICATOR_BANDS, UNIVERSAL_INDICATOR_MAX_PH, UNIVERSAL_INDICATOR_MIN_PH } from "../../domain/universalIndicator";
import viewerMaterials from "../equipment3d/viewerMaterials.json";
import { readRepoJson } from "./support/publicFiles";

/**
 * The pH paper dispenser's lid (the verifiers' C4 of 2026-12-25, remade the same day): its chart is the universal
 * indicator chart the pH paper atom reads (`src/domain/universalIndicator.ts`), so the 3D player has one chart. The
 * generator (`tools/blender/equipment/ph_paper.py`) copies the chart's bands; these tests hold the copy to the chart,
 * and the packed model's swatches to the copy.
 */

const GENERATOR = "tools/blender/equipment/ph_paper.py";

/** The bands the generator copies: `(lowest pH, highest pH, 'colour', '#rrggbb')` rows of its `BANDS`. */
const generatorBands = () => {
  const source = readFileSync(join(process.cwd(), ...GENERATOR.split("/")), "utf8");
  const block = /^BANDS = \(\n([\s\S]*?)^\)$/m.exec(source)?.[1] ?? "";
  return [...block.matchAll(/^\s*\((\d+), (\d+), '([^']+)', '(#[0-9a-f]{6})'\),$/gm)]
    .map(([, fromPh, toPh, colourName, hex]) => ({ fromPh: Number(fromPh), toPh: Number(toPh), colourName, hex }));
};

/** The JSON chunk of a GLB. */
const glbJson = (path: string) => {
  const data = readFileSync(join(process.cwd(), ...path.split("/")));
  expect(data.toString("latin1", 0, 4)).toBe("glTF");
  const length = data.readUInt32LE(12);
  expect(data.readUInt32LE(16)).toBe(0x4e4f534a);
  return JSON.parse(data.toString("utf8", 20, 20 + length)) as {
    nodes: Array<{ name?: string; mesh?: number; translation?: number[] }>;
    meshes: Array<{ primitives: Array<{ material?: number; attributes: { POSITION: number } }> }>;
    accessors: Array<{ min?: number[]; max?: number[] }>;
    materials: Array<{ name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }>;
  };
};

/** A linear channel (glTF's baseColorFactor) as the 8-bit sRGB value it was made from. */
const srgbByte = (linear: number) =>
  Math.round(255 * (linear <= 0.0031308 ? 12.92 * linear : 1.055 * linear ** (1 / 2.4) - 0.055));
const hexOf = (factor: number[]) => `#${factor.slice(0, 3).map((c) => srgbByte(c).toString(16).padStart(2, "0")).join("")}`;

describe("the pH paper dispenser's lid chart", () => {
  it("copies the universal indicator chart's bands exactly", () => {
    expect(generatorBands()).toEqual(UNIVERSAL_INDICATOR_BANDS.map(({ fromPh, toPh, colourName, hex }) => ({ fromPh, toPh, colourName, hex })));
  });

  it("names each band's swatch material in the viewer's list as a print, which keeps the model's shade", () => {
    const roles = viewerMaterials.materials as Record<string, { role: string }>;
    for (const band of UNIVERSAL_INDICATOR_BANDS) expect(roles[`pH chart ${band.colourName}`]?.role, band.colourName).toBe("print");
  });

  it("ships a swatch for each whole pH from 0 to 14, each in its band's shade", () => {
    const gltf = glbJson("public/assets/equipment-3d/v1/ph-paper.glb");
    const shadeByMaterial = new Map(gltf.materials.map((material) => [material.name, hexOf(material.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1, 1])]));
    for (const band of UNIVERSAL_INDICATOR_BANDS) expect(shadeByMaterial.get(`pH chart ${band.colourName}`), band.colourName).toBe(band.hex);
    // Each band is one mesh of its swatches in its one material (`Chart_band_<from>_<to>`), laid left to right in the
    // chart's order on one pitch: a band n swatches wide spans (n - 1) pitches and one swatch, so the 15 swatches run
    // evenly from pH 0 to 14 with no gap or overlap where a band ends.
    const spans = UNIVERSAL_INDICATOR_BANDS.map((band) => {
      const name = `Chart_band_${band.fromPh}_${band.toPh}`;
      const node = gltf.nodes.find((entry) => entry.name === name);
      expect(node?.mesh, name).toBeTypeOf("number");
      expect(node!.translation ?? [0, 0, 0], name).toEqual([0, 0, 0]);
      const primitives = gltf.meshes[node!.mesh!].primitives;
      expect(primitives.map((primitive) => gltf.materials[primitive.material!]?.name), name).toEqual([`pH chart ${band.colourName}`]);
      const position = gltf.accessors[primitives[0].attributes.POSITION];
      return { swatches: band.toPh - band.fromPh + 1, from: position.min![0], to: position.max![0] };
    });
    const swatch = spans[UNIVERSAL_INDICATOR_BANDS.findIndex((band) => band.fromPh === band.toPh)].to
      - spans[UNIVERSAL_INDICATOR_BANDS.findIndex((band) => band.fromPh === band.toPh)].from;
    const pitch = (spans[0].to - spans[0].from - swatch) / (spans[0].swatches - 1);
    expect(swatch).toBeGreaterThan(0);
    expect(pitch).toBeGreaterThan(swatch);
    spans.forEach((span, index) => {
      expect(span.to - span.from, `band ${index}`).toBeCloseTo((span.swatches - 1) * pitch + swatch, 5);
      if (index > 0) expect(span.from - spans[index - 1].from, `band ${index}`).toBeCloseTo(spans[index - 1].swatches * pitch, 5);
    });
    expect(spans.reduce((sum, span) => sum + span.swatches, 0)).toBe(UNIVERSAL_INDICATOR_MAX_PH - UNIVERSAL_INDICATOR_MIN_PH + 1);
    // None of the lid's older, approximate chart is left (pH 1 'Pencil eraser' to pH 11 'Blue print ink').
    for (const old of ["Pencil eraser", "Pencil cedar", "Pipette pump green", "Blue PVC hose", "Blue print ink"]) {
      expect(gltf.materials.map((material) => material.name)).not.toContain(old);
    }
  });

  it("is registered from the same generator, whose meta lists every band's material", () => {
    const meta = readRepoJson("public/assets/equipment-3d/v1/ph-paper.meta.json") as { build: { materials: string[] }; provenance: { generator: string } };
    expect(meta.provenance.generator).toBe(GENERATOR);
    expect(meta.build.materials).toEqual(expect.arrayContaining(UNIVERSAL_INDICATOR_BANDS.map((band) => `pH chart ${band.colourName}`)));
  });
});
