import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const list = (dir) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".json"));
const techniques = (dir) => new Map(list(dir).filter((f) => !["index.json", "twins.json"].includes(f)).map((f) => read(`${dir}/${f}`)).filter((t) => t.actions).map((t) => [t.id, t]));

const t2 = techniques("public/techniques");
const t3 = techniques("public/techniques-3d");

let shown = 0;
const check = (dir, resolve, name) => {
  let labs = 0, bindings = 0, pairs = 0, compared = 0, different = 0, unresolved = 0, noTechnique = 0;
  const examples = [];
  const shapes = new Set();
  for (const f of list(dir)) {
    if (f === "index.json") continue;
    const lab = read(`${dir}/${f}`);
    if (!lab.techniqueInstances) continue;
    labs++;
    const labItems = new Map((lab.initialState?.equipment ?? []).map((e) => [e.id, e.definitionId]));
    for (const inst of lab.techniqueInstances) {
      const tech = resolve(inst.techniqueId);
      if (!tech) noTechnique++;
      const techItems = new Map((tech?.initialState?.equipment ?? []).map((e) => [e.id, e.definitionId]));
      for (const [roleId, b] of Object.entries(inst.bindings?.equipment ?? {})) {
        bindings++;
        shapes.add(Object.keys(b).sort().join("+") + " | " + Object.keys((b.sourceInstances ?? [])[0] ?? {}).sort().join("+"));
        if (shown < 2) { console.log("sample binding", name, roleId, JSON.stringify(b)); shown++; }
        for (const e of b.sourceInstances ?? []) {
          pairs++;
          const from = techItems.get(e.sourceInstanceId);
          const to = labItems.get(e.instanceId);
          if (!from || !to) { unresolved++; continue; }
          compared++;
          if (from !== to) { different++; if (examples.length < 8) examples.push(`${lab.id}/${inst.instanceId}:${roleId} ${from} -> ${to}`); }
        }
      }
    }
  }
  console.log(`[${name}] labs ${labs}; role bindings ${bindings}; item pairs ${pairs}; compared ${compared}; different kind ${different}; unresolved ${unresolved}; instances with no technique file ${noTechnique}`);
  console.log("  binding shapes:", [...shapes].join(" || "));
  for (const e of examples) console.log("   ", e);
};

check("public/labs", (id) => t2.get(id), "2D labs");
check("public/labs-3d", (id) => t3.get(id) ?? t2.get(id), "3D labs");
