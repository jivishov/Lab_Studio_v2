// Probe: the atomized Make a Solution through the runtime (Confirm path, rinses, the swirl, drops and
// inversions), plus validation, the composition contract, the evidence audit, the setup rules and the
// catalogue policy. Not a test run.
// Converted in S02 (2026-11-10): the runs are the automatic player's (src/studio3d/check/autoPlay.ts); the probe
// has no playing loop of its own. The overshoot plays up to its step and tries it once three drops past the line.
//   node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs \
//     planning/2026-09-23_lab-studio-3d/probes/probe-making-solution.mts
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
const { deriveActionEffectContract } = await import(root + "src/domain/atomRegistry.ts");
const { auditStandaloneEvidence } = await import(root + "src/data/standaloneEvidenceAudit.ts");
const { assessBundledTechniqueCatalogPolicy } = await import(root + "src/data/bundledCatalogPolicyBoundary.ts");

const raw = JSON.parse(await readFile(new URL(root + "public/techniques/making-solution.json"), "utf8"));
const v = validateTechniqueDefinition(raw);
console.log("published validates:", v.ok, (v.errors ?? []).slice(0, 8).join(" | "));
const cc = validateTechniqueCompositionContract(raw);
console.log("composition contract:", cc.ok, (cc.errors ?? []).slice(0, 8).join(" | "));
for (const action of raw.actions) {
  const effect = deriveActionEffectContract(action);
  if (effect.errors.length) console.log("effect errors", action.id, effect.errors.join(" | "));
}
try { await assessBundledTechniqueCatalogPolicy("bundled", "public/techniques/making-solution.json", raw); console.log("policy: accepted"); }
catch (e) { console.log("policy: REFUSED", e instanceof Error ? e.message.slice(0, 900) : e); }
for (const bad of [{ soluteMassG: "0", solutionObservation: "Clear" }, { soluteMassG: "12", solutionObservation: "Clear" }]) {
  try { applyTechniqueConfiguration(raw, bad); console.log("setup accepted", JSON.stringify(bad), "(should refuse)"); }
  catch (e) { console.log("setup refuses", JSON.stringify(bad), "->", e instanceof Error ? e.message.slice(0, 160) : e); }
}
const def = applyTechniqueConfiguration(raw, { soluteMassG: "2.5", solutionObservation: "Clear, colourless solution; no solid left" });
const cv = validateTechniqueDefinition(def);
console.log("configured validates:", cv.ok, (cv.errors ?? []).slice(0, 6).join(" | "));
console.log("audit:", JSON.stringify(auditStandaloneEvidence(def)));

const describe = (c: any) => c ? `${c.kind} "${c.label}" vol ${c.volumeMl} mass ${c.massG} solutes ${JSON.stringify(c.solutes?.map((s: any) => [s.id, s.amount, s.unit]))}${c.concentration ? ` conc ${c.concentration.value.toFixed(3)} ${c.concentration.unit}` : ""} ${c.visualState}/${c.wetState}` : "-";

const of = (state: any, id: string) => state.equipmentInstances.find((e: any) => e.id === id);
const items = (state: any) =>
  `      flask ${describe(of(state, "volumetric-flask-1")?.contents)} | boat ${describe(of(state, "weigh-boat-1")?.contents)} | funnel ${of(state, "funnel-1")?.contents.wetState} | wash ${of(state, "wash-bottle-1")?.contents.volumeMl}`;
const said = (state: any, nodeId: string) => state.feedbackQueue.filter((f: any) => f.nodeId === nodeId).at(-1)?.message ?? "";

console.log("===== good");
const good = autoPlay(def, { observe: (state: any, node: any) => { if (node) console.log(`   ${node.id}: ${said(state, node.id)}
${items(state)}`); } });
if (good.stop) console.log(`   STOPPED (${good.stop.kind}) at ${good.stop.nodeId}: ${good.stop.reason}`);
console.log("   attachments " + JSON.stringify(good.state.attachments.map((a: any) => [a.childInstanceId, a.parentInstanceId, a.zoneId])));
console.log("   measurements " + JSON.stringify(good.state.measurements.map((m: any) => [m.id, m.value, m.unit])));
console.log("   notebook tags " + JSON.stringify(good.state.notebook.map((n: any) => n.tags)));
console.log("   complete " + good.state.completedNodes.length + "/" + def.process.nodes.length);

// The drops to the mark tried once three past the line; the runtime's message and what it says to do about it.
console.log("===== overshoot");
const tried = attemptStep(def, playTo(def, { actionId: "bring-to-mark-dropwise" }), { mistakes: { extraDrops: 3 } });
const error = tried.state.feedbackQueue.filter((f: any) => f.severity === "error").at(-1);
console.log(`   bring-to-mark-dropwise: +3 drops -> ${tried.refusal ? `REFUSED ${tried.refusal} / ${error?.recovery ?? ""}` : "accepted (should refuse)"}`);
console.log(items(tried.state));

// A swirl sent before its step (the flask is not yet half full), once, as the 3D player would send it. A refused
// intent changes nothing, so the run would go on as the good run does.
console.log("===== swirl-out-of-sequence");
const atHalf = playTo(def, { actionId: "fill-water-half" });
const swirl = def.actions.find((a: any) => a.id === "swirl-to-dissolve");
const sent = resolveInteractionIntent(def, atHalf, mergeActionInput({ origin: "keyboard", type: intentTypeForInteraction[resolveActionInteraction(swirl).type] },
  resolveActionInput(swirl, ""), swirl));
console.log(`   swirl before its step -> ${sent.ok ? "accepted (should refuse)" : "REFUSED " + sent.feedback.message}`);
