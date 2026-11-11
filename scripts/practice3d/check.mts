// npm run c3d:check             judges each shipped 3D experiment
// npm run c3d:check -- --parts  judges each part in the parts library, from its defaults, with every kind each job allows (S05)
//
// One line per experiment or part, its findings under it. Exits 1 if any finding is an error.
// Stage S03 of the composable 3D plan (2026-11-10); the checks are in src/studio3d/check/.
import { readFile } from "node:fs/promises";
import { modelAnswers } from "../../src/studio3d/__tests__/support/modelAnswers.ts";
import { judgeExperiments, judgeParts, report } from "../../src/studio3d/check/shipped.ts";

const args = process.argv.slice(2);
if (args.some((arg) => arg !== "--parts")) {
  console.error("Usage: npm run c3d:check [-- --parts]");
  process.exit(2);
}

const read = async (folder: string, file: string): Promise<unknown> =>
  JSON.parse(await readFile(new URL(`../../public/${folder}/${file}`, import.meta.url), "utf8"));

// The free-text answers are each experiment document's own (S07); the tests' support file reads them from the shipped documents.
const subjects = args.includes("--parts") ? await judgeParts(read, modelAnswers) : await judgeExperiments(read, modelAnswers);
const { lines, failed } = report(subjects);
console.log(lines.join("\n"));
process.exitCode = failed ? 1 : 0;
