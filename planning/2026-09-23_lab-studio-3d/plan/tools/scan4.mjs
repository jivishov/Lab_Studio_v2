import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const list = (dir) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".json"));
const techniques = (dir) => new Map(list(dir).filter((f) => !["index.json", "twins.json"].includes(f)).map((f) => read(`${dir}/${f}`)).filter((t) => t.actions).map((t) => [t.id, t]));
const t2 = techniques("public/techniques");

// Bindings without sourceInstances: the lab names one item for a role. Is its kind one the technique itself uses for that role?
let single = 0, viaSource = 0, viaAllowed = 0, unresolved = 0, different = 0, roleMissing = 0, widerRole = 0, choseOther = 0;
const examples = [];
let sampleRole;
for (const f of list("public/labs")) {
  if (f === "index.json") continue;
  const lab = read(`public/labs/${f}`);
  for (const inst of lab.techniqueInstances ?? []) {
    const tech = t2.get(inst.techniqueId);
    const techItems = new Map((tech?.initialState?.equipment ?? []).map((e) => [e.id, e.definitionId]));
    for (const [roleId, b] of Object.entries(inst.bindings?.equipment ?? {})) {
      if (b.sourceInstances) continue;
      single++;
      const role = tech?.composition?.equipmentRoles.find((r) => r.roleId === roleId);
      if (!role) { roleMissing++; continue; }
      sampleRole ??= role;
      const native = new Set((role.sourceInstanceIds ?? []).map((id) => techItems.get(id)).filter(Boolean));
      let own = native;
      if (native.size) viaSource++;
      else if (role.allowedDefinitionIds?.length) { own = new Set(role.allowedDefinitionIds); viaAllowed++; }
      else { unresolved++; continue; }
      if ((role.allowedDefinitionIds?.length ?? 0) > 1) { widerRole++; if (role.allowedDefinitionIds[0] !== b.definitionId) choseOther++; }
      if (!own.has(b.definitionId)) { different++; if (examples.length < 8) examples.push(`${lab.id}/${inst.instanceId}:${roleId} ${[...own].join("|")} -> ${b.definitionId}`); }
    }
  }
}
console.log("sample technique role", JSON.stringify(sampleRole));
console.log(`single-item bindings ${single}; compared with the technique's own bench item ${viaSource}; compared with the role's allowed list only ${viaAllowed}; unresolved ${unresolved}; role missing ${roleMissing}`);
console.log(`  different kind from the technique's own ${different}; bindings on a role that allows more than one kind ${widerRole}, of which the lab picked a kind other than the first listed ${choseOther}`);
for (const e of examples) console.log("   ", e);
