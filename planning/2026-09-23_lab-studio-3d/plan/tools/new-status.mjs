// Creates status files. It never overwrites one that exists.
//
//   node new-status.mjs
//       makes status/Sxx.md for every brief in stages/ that has none.
//
//   node new-status.mjs S19-weighing "Weighing and making solutions"
//       makes status/S19-weighing.md for one pack of a stage that repeats.
//
// The fixed fields are the ones WORKING_RULES.md describes and tools/board.mjs reads.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const statusDir = join(root, "status");
mkdirSync(statusDir, { recursive: true });

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const stamp = `${day} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

const body = (heading, brief, firstLog) => `# ${heading}
State: not started
Owner: nobody
Updated: ${stamp}
Seat: not chosen
Base commit: none
Last commit: none
Next step: Step 1 of the brief (${brief})
In flight: nothing
Waiting on: nothing

## Done so far

Nothing yet.

## Questions for Emil

None yet.

## Log

- ${day} ${firstLog}
`;

const create = (key, heading, brief, firstLog) => {
  const path = join(statusDir, `${key}.md`);
  if (existsSync(path)) {
    console.log(`kept     status/${key}.md`);
    return;
  }
  writeFileSync(path, body(heading, brief, firstLog), "utf8");
  console.log(`created  status/${key}.md`);
};

const briefs = readdirSync(join(root, "stages")).filter((name) => /^S\d\d-.*\.md$/.test(name)).sort();
const [key, title] = process.argv.slice(2);

if (key) {
  if (!/^S\d\d-[a-z0-9-]+$/.test(key)) {
    console.error('The name must look like S19-weighing (stage, a dash, then lower-case letters, digits or dashes).');
    process.exit(1);
  }
  const brief = briefs.find((name) => name.startsWith(`${key.slice(0, 3)}-`));
  if (!brief) {
    console.error(`There is no brief for ${key.slice(0, 3)} in stages/.`);
    process.exit(1);
  }
  create(key, `${key} ${title ?? ""}`.trim(), `stages/${brief}`, "Status file created for this pack.");
} else {
  for (const name of briefs) {
    const text = readFileSync(join(root, "stages", name), "utf8");
    const heading = (text.match(/^# (S\d\d .+)$/m) ?? [, name.replace(/\.md$/, "")])[1].trim();
    create(name.slice(0, 3), heading, `stages/${name}`, "(Fable 5.2, planning) Stage written. Nothing built.");
  }
}
