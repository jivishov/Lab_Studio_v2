// Probe: the atomized Dilute a Stock Solution through the runtime (Confirm path, drops and inversions),
// plus validation, the composition contract, the evidence audit and the catalogue policy. Not a test run.
// Converted in S02 (2026-11-10): the runs are the automatic player's (src/studio3d/check/autoPlay.ts); the probe
// has no playing loop of its own. The two drop mistakes play up to their step and try it once with the drops off.
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs \
//     planning/2026-09-23_lab-studio-3d/probes/probe-dilution.mts
import { readFile } from "node:fs/promises";
const root = "file:///C:/Users/EmilJivishov/Projects/Lab_studio/tmp/lab-studio-3d/";
const { applyTechniqueConfiguration } = await import(root + "src/data/techniqueConfiguration.ts");
const { resolveInteractionIntent } = await import(root + "src/runtime/interactionIntents.ts");
const { resolveActionInteraction } = await import(root + "src/domain/interactions.ts");
const { intentTypeForInteraction, mergeActionInput } = await import(root + "src/studio3d/adapters/sceneToIntent.ts");
const { resolveActionInput } = await import(root + "src/runtime/actionInputs.ts");
const { attemptStep, autoPlay, playTo } = await import(root + "src/studio3d/check/autoPlay.ts");
const { validateTechniqueDefinition } = await import(root + "src/domain/validation.ts");
const { validateTechniqueCompositionContract } = await import(root + "src/domain/compositionValidation.ts");
const { auditStandaloneEvidence } = await import(root + "src/data/standaloneEvidenceAudit.ts");
const { assessBundledTechniqueCatalogPolicy } = await import(root + "src/data/bundledCatalogPolicyBoundary.ts");

const raw = JSON.parse(await readFile(new URL(root + "public/techniques/dilution.json"), "utf8"));
const v = validateTechniqueDefinition(raw);
console.log("published validates:", v.ok, (v.errors ?? []).slice(0, 6).join(" | "));
const cc = validateTechniqueCompositionContract(raw);
console.log("composition contract:", cc.ok, (cc.errors ?? []).slice(0, 6).join(" | "));
try { await assessBundledTechniqueCatalogPolicy("bundled", "public/techniques/dilution.json", raw); console.log("policy: accepted"); }
catch (e) { console.log("policy: REFUSED", e instanceof Error ? e.message.slice(0, 900) : e); }
for (const bad of [{ aliquotVolumeMl: "12", stockConcentrationM: "0.2" }, { aliquotVolumeMl: "5", stockConcentrationM: "0" }]) {
  try { applyTechniqueConfiguration(raw, bad); console.log("setup accepted", JSON.stringify(bad), "(should refuse)"); }
  catch (e) { console.log("setup refuses", JSON.stringify(bad), "->", e instanceof Error ? e.message.slice(0, 160) : e); }
}
const def = applyTechniqueConfiguration(raw, { aliquotVolumeMl: "5", stockConcentrationM: "0.2" });
const cv = validateTechniqueDefinition(def);
console.log("configured validates:", cv.ok, (cv.errors ?? []).slice(0, 6).join(" | "));
console.log("audit:", JSON.stringify(auditStandaloneEvidence(def)));

const vol = (state: any, id: string) => state.equipmentInstances.find((e: any) => e.id === id)?.contents.volumeMl ?? 0;
const volumes = (state: any) =>
  `flask ${vol(state, "volumetric-flask-1")} pipette ${vol(state, "graduated-pipette-1")} stockBeaker ${vol(state, "stock-beaker-1")} water ${vol(state, "water-pipette-1")}`;
const said = (state: any, nodeId: string) => state.feedbackQueue.filter((f: any) => f.nodeId === nodeId).at(-1)?.message ?? "";

console.log("===== good");
const good = autoPlay(def, { observe: (state: any, node: any) => { if (node) console.log(`   ${node.id}: ${said(state, node.id)} | ${volumes(state)}`); } });
if (good.stop) console.log(`   STOPPED (${good.stop.kind}) at ${good.stop.nodeId}: ${good.stop.reason}`);
console.log("   measurements " + JSON.stringify(good.state.measurements.map((m: any) => [m.id, m.value, m.unit])));
console.log("   calculations " + JSON.stringify(good.state.calculations.map((c: any) => [c.id, c.value, c.unit])));
console.log("   complete " + good.state.completedNodes.length + "/" + def.process.nodes.length);
const flask = good.state.equipmentInstances.find((e: any) => e.id === "volumetric-flask-1")?.contents;
console.log("   flask contents " + JSON.stringify({ kind: flask?.kind, label: flask?.label, volumeMl: flask?.volumeMl, solutes: flask?.solutes?.map((s: any) => s.label) }));

// A drop-to-the-line step tried once with the drops off: past the line, or short of it.
for (const [mode, actionId, extraDrops] of [["overshoot", "bring-to-mark-dropwise", 3], ["early", "deliver-aliquot-to-line", -5]] as const) {
  console.log("=====", mode);
  const tried = attemptStep(def, playTo(def, { actionId }), { mistakes: { extraDrops } });
  console.log(`   ${actionId}: ${extraDrops > 0 ? "+" : ""}${extraDrops} drops -> ${tried.refusal ? "REFUSED " + tried.refusal : "accepted (should refuse)"} | ${volumes(tried.state)}`);
}

// The stopper step skipped: the inversion sent in its place, once, as the 3D player would send it.
console.log("===== nostopper");
const atStopper = playTo(def, { actionId: "stopper-flask" });
const invert = def.actions.find((a: any) => a.id === "invert-to-mix");
const sent = resolveInteractionIntent(def, atStopper, mergeActionInput({ origin: "keyboard", type: intentTypeForInteraction[resolveActionInteraction(invert).type] },
  resolveActionInput(invert, ""), invert));
console.log(`   invert at the stopper step -> ${sent.ok ? "accepted (should refuse)" : "REFUSED " + sent.feedback.message}`);
