// Probe: play transmittance-dilution through its first N steps (default 14) as the 3D Confirm path does, and report
// the photometer's attachments and the volumes after each step. Not a test run.
// Converted in S02 (2026-11-10): the run is the automatic player's (src/studio3d/check/autoPlay.ts), which reads the
// photometer, picks the choices and makes the inversions; the probe has no playing loop of its own. The old "patch"
// mode is gone: the insert-cuvette snap zone and the remove-cuvette source it patched in are in the technique file.
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs //     planning/2026-09-23_lab-studio-3d/probes/probe-transmittance-steps.mts [N]
import { readFile } from "node:fs/promises";
const root = "file:///C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d/";
const { applyTechniqueConfiguration } = await import(root + "src/data/techniqueConfiguration.ts");
const { autoPlay } = await import(root + "src/studio3d/check/autoPlay.ts");

const raw = JSON.parse(await readFile(new URL(root + "public/techniques/transmittance-dilution.json"), "utf8"));
const values = { stockConcentrationM: "0.2", wavelengthNm: "630", stockAliquotVolumeMl: "5", waterVolumeMl: "10", finalVolumeMl: "15", samplePercentTransmittance: "42.5" };
const def = applyTechniqueConfiguration(raw, values);
const upTo = Number(process.argv[2] ?? 14);
const wiped = "Held by the frosted faces; clear faces in the light path.";
const played = autoPlay(def, {
  untilNodeId: def.process.nodes[upTo]?.id,
  answers: { "transmittance-dilution-wipe-blank-cuvette": wiped, "transmittance-dilution-wipe-orient-sample-cuvette": wiped },
  observe: (state: any, node: any) => {
    if (!node) return;
    const att = state.attachments.filter((a: any) => a.parentInstanceId === "spectrophotometer-1" || a.childInstanceId?.includes("cuvette") || a.childInstanceId === "funnel-1" || a.childInstanceId === "rubber-stopper-set-1").map((a: any) => a.childInstanceId + ">" + a.parentInstanceId);
    const vol = (id: string) => state.equipmentInstances.find((e: any) => e.id === id)?.contents.volumeMl ?? 0;
    const v = `cyl ${vol("graduated-cylinder-1")} tube ${vol("prepared-receiver-1")} beaker ${vol("blank-beaker-1")} bp ${vol("blank-pipette-1")} sp ${vol("sample-pipette-1")} bc ${vol("blank-cuvette-1")} sc ${vol("sample-cuvette-1")}`;
    console.log(def.process.nodes.findIndex((n: any) => n.id === node.id) + 1, node.id, "ok", "", "| att", att.join(","), "|", v);
  },
});
if (played.stop) console.log(`STOPPED (${played.stop.kind}) at ${played.stop.nodeId}: ${played.stop.reason}`);
