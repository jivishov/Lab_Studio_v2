# S01 One build function

- **Needs:** S00.
- **Seat:** A.
- **Runs beside:** S02. S02 owns the test files; this stage must not edit them.
- **Stops for Emil:** no.

## Why

Today the steps between "file" and "playable" are split. A build script composes the experiment's source. The 3D loader (`loadLab3D`) applies the teacher's values, calls the compiler under a permission label that only bundled files have, and then repairs the compiler's output before the player sees it: it sets the stop distances, fills the step text, puts the steps in run order, and works out the authored view and the part labels. The Studio can use none of this, because the loader fetches a bundled file by name.

This stage puts the loader's half into one function that takes its inputs as arguments instead of fetching them, and gives it a second way in for a teacher's experiment. Stage S07 adds the compose half in front of it.

## Read first

- `src/studio3d/labs3d.ts` (all), `src/studio3d/labs3dSetup.ts`, `src/studio3d/prepared3d.ts`.
- `src/data/bundledCatalogPolicyBoundary.ts` lines 40 to 137, and its comments near lines 42 to 45 and 76 to 81 about who must not call it.
- `src/data/compileLabComposition.ts` from the export near line 869 to the end.
- `src/studio3d/player/Lab3DRoute.tsx` and `src/studio3d/practice.ts`: how the play route and the practice route load.
- `scripts/practice3d/build.mjs` and `scripts/tsCompositionLoader.mjs`.
- `reference/CODE_MAP.md`, "How a 3D experiment is made today" and "The compiler".

## What to build

A new folder `src/studio3d/experiment/`.

**`repairs.ts`.** Move `authoredLabView`, `fillStepText`, `inRunOrder` and `labPartLabels` here from `labs3d.ts`. `labs3d.ts` re-exports them under the same names so that no test file has to change in this stage. One definition, re-exported, is not a copy. The fifth repair, `withLabStopDistances`, lives in `prepared3d.ts` and stays there; the build function calls it.

**Types without a circle.** `build.ts` and `repairs.ts` need `Lab3DPartLabel` (declared in `labs3d.ts`) and `Lab3DSummary` (declared in `labs3dSetup.ts`), while `labs3d.ts` will import `buildExperiment`. Import the types with `import type`, which leaves nothing behind at run time, or move `Lab3DPartLabel` into `src/studio3d/experiment/types.ts` and re-export it from `labs3d.ts`. Either way, no file in `experiment/` may import a value from `labs3d.ts`.

**`build.ts`.**

```ts
export type ExperimentAuthority = "bundled" | "teacher";

export interface BuildInput {
  source: LabCompositionSourceDefinition;      // as written
  summary: Lab3DSummary;                       // parts, setup fields, rules
  values: Record<string, string>;              // the setup page's strings
  resolveTechnique: (id: string) => Promise<TechniqueDefinition>;
  authority: ExperimentAuthority;
  artifact?: string;                           // file name, for bundled policy messages
}

export interface BuildDiagnostic {
  severity: "error" | "warning";
  message: string;                             // the compiler's or validator's own words
  instanceId?: string;
  nodeId?: string;
  slotId?: string;
}

export interface BuiltExperiment {
  summary: Lab3DSummary;
  source: LabCompositionSourceDefinition;      // as written
  configured: LabCompositionSourceDefinition;  // with the teacher's values
  lab: LabDefinition;
  authored: LabDefinition;
  parts: Map<string, Lab3DPartLabel>;
  techniques: Map<string, TechniqueDefinition>;
}

export type BuildResult =
  | { ok: true; built: BuiltExperiment; diagnostics: BuildDiagnostic[] }
  | { ok: false; diagnostics: BuildDiagnostic[] };

export const buildExperiment = (input: BuildInput): Promise<BuildResult>;
```

- `bundled` does exactly what `loadLab3D` does today, including the policy call. The output must not change by one character.
- `teacher` validates the source, then calls `compileLabComposition` directly (the policy boundary says generic paths must not go through it), requires a compiled manifest, and applies the same repairs. It may only use techniques its resolver returns; the resolver is the curated catalogue.
- The function does no fetching and touches no browser API, so it runs the same in the browser, in tests and under Node.
- Compiler and validator errors are thrown as text today. Catch them and return them as diagnostics. Where the text names an instance (`Instance "x"`) or a node, fill in `instanceId` or `nodeId`. Keep the original words in `message`. The editor in S09 will put these on the canvas.

**`labs3d.ts`.** `loadLab3D(summary, values)` keeps its signature and return type (`{ summary, lab, authored, parts }`, with `parts` a `Map`). It is handed the summary by its caller and fetches only the source, as now, then calls `buildExperiment` with `authority: "bundled"` and throws the first error diagnostic with the same words it throws today.

**Scripts.** Add two npm scripts so the command for the generated-content check never has to change again:

- `practice3d:build`: `node --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs scripts/practice3d/build.mjs`
- `practice3d:check`: the same with `--check`

Confirm the build script still exits 0 when started this way. Later stages will make it import product code; this stage only proves the way in works. Then update the "Generated 3D content" line in `WORKING_RULES.md` and the matching line in `reference/CODE_MAP.md` to the new command.

**Test.** `src/studio3d/__tests__/experimentBuild.test.ts`: for each shipped experiment, building with `authority: "teacher"` gives a `lab` deeply equal to building with `authority: "bundled"`. And a source that names a technique the resolver does not know returns `ok: false` with a diagnostic, not an exception.

## Files this stage owns

`src/studio3d/experiment/build.ts`, `src/studio3d/experiment/repairs.ts`, `src/studio3d/labs3d.ts`, `src/studio3d/__tests__/experimentBuild.test.ts`, the two script lines in `package.json`.

## Checks

- Type-check.
- `goldenLabs.test.ts`: must pass without touching the fingerprints. This is the proof that nothing changed.
- `experimentBuild.test.ts` and `lab3d.test.ts`, each alone.
- `npm run practice3d:check`.
- The 2D-untouched diff.

## Done means

- One function builds a playable experiment from a source, for bundled files and for a teacher's.
- `loadLab3D` is a thin caller of it.
- The fingerprints are unchanged.
- The evidence note `C3D_S01_BUILD_FUNCTION_EVIDENCE.md` says what moved where and what was checked.

## Do not

- Do not change `compileLabComposition.ts`, `bundledCatalogPolicyBoundary.ts` or anything in `src/runtime`.
- Do not edit test files other than the new one. S02 is rewriting them.
- Do not improve the repairs while moving them. Move first; improvements are separate commits and only if a later stage needs them.

## Known unknowns

- Whether the validator used for bundled sources (`validateBundledLabSource`) rejects anything a teacher's source would legitimately contain. If it does, write down what and why, use the compiler's own shape check for the teacher path, and note it in `reference/CODE_MAP.md`. `PLAN.md` section 7 lists this as an open question; add a dated line there with the answer.
- Whether the build script exits 0 today when started plainly, and whether it still does through the loader flags. S00's baseline has the first; this stage finds the second.
- `prepared3d.ts` works out chromatography values and knows two pieces of equipment by name. Leave it as it is and carry it inside the build function. S14 deals with names in code.
