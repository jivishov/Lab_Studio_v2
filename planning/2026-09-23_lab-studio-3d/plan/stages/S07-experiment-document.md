# S07 Experiment document

- **Needs:** S01, and Emil's yes to B4 in `DECISIONS_FOR_EMIL.md`, because this stage adds new shipped files.
- **Seat:** B when S04 or S05 runs in A, otherwise A.
- **Runs beside:** S03 (no shared file), S04 and S05 (both touch `scripts/practice3d/build.mjs` and `common.mjs`; this stage owns the lab half, they own the technique half; whoever merges second resolves them).
- **Stops for Emil:** only if a shipped file would have to change.

## Why

An experiment is written today as a JavaScript module by a developer, and a build script turns it into the compiler's input. The Studio needs the same thing as data it can edit and save: one document that holds the bench, the parts, which bench item does which job, the values, and the fields a teacher can change before class.

The information is already there, but it is not all plain data yet. The intro filtration module nearly is. Hard water spreads the intro module's content into its own (`...intro`). Paper chromatography works its bench items, its models and its `preserveIds` out from the technique objects with helper functions (`fromTwin`, `model()`, `readings()`). Each part's `technique` is the whole technique object, not an id. A rule's `plus` is a sum the module computes (32.25, for example). In a document every one of those is written out as its value: an id where there was an object, a number where there was a sum. This stage gives the document a declared shape, moves the compose step from the build script into the product so the browser can run it, and proves the three shipped experiments come out identical.

## Read first

- `scripts/practice3d/composeLab.mjs` (all) and `scripts/practice3d/build.mjs`.
- The three lab modules in `scripts/practice3d/labs/`.
- The lab-step helpers at the end of `scripts/practice3d/common.mjs`: `setup`, `original`, `labRecord`, `labCalculation`, `labApproval`.
- The generated `public/labs-3d/*.json` and `index.json`.
- `src/studio3d/experiment/build.ts` from S01, `src/studio3d/labs3dSetup.ts`.
- `UI_UX_HANDOFF.md` section 3.8 (storage keys).

## What to build

**The document's shape.** `src/studio3d/experiment/document.ts`. It is the lab module's content as data:

```ts
export interface ExperimentDocument {
  format: "lab-studio-experiment";
  formatVersion: 1;
  id: string;
  title: string;
  description: string;
  audience: string;
  learningGoals: string[];
  safetyNotes: string[];
  bench: DocumentBenchItem[];        // id, kind of equipment, label, contents, place
  parts: DocumentPart[];
  steps?: DocumentStepGroup[];       // notes, questions, calculations and teacher checks between parts
  setup: DocumentSetupField[];       // what the teacher can change before class
  rules: DocumentRule[];             // capacity limits across setup fields
  chromatographyModels?: unknown[];  // carried as the lab modules carry them today
  modelAnswers?: Record<string, string>;                  // for free-text steps, used by the automatic player
  layout?: Record<string, { x: number; y: number }>;      // canvas positions; never affects the build
}

export interface DocumentPart {
  instanceId: string;
  title?: string;
  part: string;                                  // a catalogue part or preset id
  items: Record<string, string>;                 // the part's item -> a bench item
  values: Record<string, DocumentValue>;
  words?: Record<string, string>;                // the teacher's wording, by the part's wording inputs (used from S05 on)
  materials?: Record<string, unknown>;           // the teacher's materials, by the part's material inputs (used from S05 on)
  models?: Record<string, string>;
  preserveIds?: unknown;                         // as the compiler defines it
}

export type DocumentValue =
  | string | number | boolean
  | { setup: string; offset?: number };          // S08 adds { from: { part, output } }
```

Match the field names to what the lab modules already use wherever you can, so the conversion is a change of container, not of meaning. Lab steps are stored as short descriptions (a note, a question with choices, a calculation, a teacher check), not as expanded actions; the compose step expands them with the same code the helpers use today.

**Validation.** `validateExperimentDocument(document, techniqueFor) -> BuildDiagnostic[]`, where `techniqueFor(partId)` gives the already resolved technique for a part. It does not take the catalogue: the catalogue does not exist until S05, and this stage may run before it. Each message is one plain sentence a teacher can act on, and names the part or bench item it is about. It covers everything `composeLab.mjs` throws for today, and returns all problems instead of stopping at the first. Go through `composeLab.mjs` and list every `throw`; on 2026-11-09 they include: an unknown item; an item of the wrong kind; a part's own item that no bench item is mapped to; a slot with no value; a value for a slot that does not exist; a bench item nothing uses; a model slot bound to something that is not a model, or to a model the experiment does not have (near lines 85 and 101 to 104); a lab step that is badly formed (near lines 129 to 145); a setup field that goes nowhere, has no default, or has an offset that is not a number (near lines 37 to 42); a rule that names no field.

**Compose, in the product.** `src/studio3d/experiment/compose.ts`: `composeExperiment(document, techniqueFor) -> { source, summary }`. This is `composeLab.mjs` moved into TypeScript and reading a document. The lab-step helpers move to `src/studio3d/experiment/labSteps.ts`. The build script imports both. `composeLab.mjs` and the helper copies in `common.mjs` are deleted: one implementation.

**Build from a document.** Add to `build.ts`:

```ts
export const buildFromDocument = (input: {
  document: ExperimentDocument;
  resolvePart: ResolvePart;             // (partOrPresetId, choices) => Promise<TechniqueDefinition>
  values?: Record<string, string>;      // the setup page's strings; defaults when absent
  authority: ExperimentAuthority;
}): Promise<BuildResult>;
```

It resolves each part (through the catalogue once S05 has landed; until then through the shipped twins, ignoring the choices), validates against the resolved techniques, composes, and calls `buildExperiment`. A problem at any step comes back as diagnostics.

`PartChoices` and `ResolvePart` are shared with S04, S05 and S10 and live in `src/studio3d/experiment/partChoices.ts`. If S04 has already created that file, import from it. If not, create it with exactly this content, which S04's brief also gives:

```ts
export interface PartChoices {
  items?: Record<string, string>;        // the part's own item id -> the kind of equipment of the teacher's bench item
  words?: Record<string, string>;        // wording input -> the teacher's text
  materials?: Record<string, unknown>;   // material input -> what it is; S04 settles the inner shape
  dropSteps?: string[];                  // presets only
  dropSlots?: string[];                  // presets only
}
export type ResolvePart = (partOrPresetId: string, choices: PartChoices) => Promise<TechniqueDefinition>;
```

For each part, the build makes the choices from the document: `items` from the kind of each bench item the part's items are mapped to, `words` and `materials` from the part's own fields.

**The shipped experiments as documents.** Convert the three lab modules to JSON documents under `scripts/practice3d/experiments/` and have the build script read those. The build also copies them to `public/labs-3d/documents/<id>.json` so the Studio can open a shipped experiment as an example. The generated `public/labs-3d/<id>.json` and `index.json` must come out byte for byte as they are today. When they do, delete the three `.mjs` lab modules: the documents are now the source.

The new files under `public/labs-3d/documents/` are new shipped content and fall under B4 in `DECISIONS_FOR_EMIL.md`.

**Saving a draft.** One storage key for an experiment draft, named by the rules in `UI_UX_HANDOFF.md` section 3.8, with `saveExperimentDraft` and `loadExperimentDraft` in `src/studio3d/experiment/draftStore.ts`. Reads and writes are wrapped so a blocked or full store never breaks the page. S09 uses these.

## Steps

1. Write the types and the validator.
2. Move compose and the lab-step helpers into `src/studio3d/experiment/`. Point the build script at them. `npm run practice3d:check` must exit 0 before you go on. Commit.
3. Convert the simplest lab module (intro filtration) to a document. Check. Commit. Then hard water. Then paper chromatography, which has lab-step groups and models and is the real test of the shape.
4. Add `buildFromDocument`. Test: each shipped document builds to the fingerprint stored in `golden/labs.json`.
5. Add the draft store.
6. Delete the old modules and helper copies. Check again.
7. Evidence note `C3D_S07_EXPERIMENT_DOCUMENT_EVIDENCE.md`, with the document shape as built.

## Files this stage owns

`src/studio3d/experiment/document.ts`, `compose.ts`, `labSteps.ts`, `draftStore.ts`, `partChoices.ts` (shared with S04; see above), `build.ts` (one added function), `scripts/practice3d/composeLab.mjs` (deleted), `scripts/practice3d/labs/` (deleted when replaced), `scripts/practice3d/experiments/` (new), the lab half of `build.mjs` and of `common.mjs`, `public/labs-3d/documents/` (new, generated), `src/studio3d/__tests__/experimentDocument.test.ts`.

## Checks

- Type-check.
- `npm run practice3d:check`: exit 0, with the `documents/` files the only new ones.
- `goldenLabs.test.ts`: unchanged.
- `experimentDocument.test.ts` and `lab3d.test.ts`, each alone.
- `npm run c3d:check` if S03 has landed.

## Done means

- An experiment is one JSON document with a declared shape and a validator that speaks plainly.
- The product can build a playable experiment from a document, in the browser and under Node, with one compose implementation.
- The three shipped experiments are documents, and everything generated from them is byte for byte what it was.

## Do not

- Do not put compiled output, layout or anything else derived into the fields the build reads. `layout` is the only field the build ignores.
- Do not design for branches yet. Parts run in the order written, as today. Leave room for an explicit connection list later; do not build it.

## Known unknowns

- Whether paper chromatography's models and `preserveIds` fit the shape cleanly once they are written out as values. If they do not, carry them as the opaque fields shown above and say so; do not redesign chromatography here.
- Whether writing computed values out by hand hides a rule a teacher will need. A rule's `plus` of 32.25 is a sum of other numbers in the module; in a document it is just 32.25, and nothing updates it if those numbers change. Note each such case in the evidence note so S09 and S10 know which fields a teacher must not be left to keep in step by hand.
- The storage key for an experiment draft. `UI_UX_HANDOFF.md` section 3.8 names the keys; Studio 3D keeps one draft today under `lab-studio:3d:v1:draft`, which holds either a technique or an experiment. S09 decides how the two kinds of draft live side by side; this stage only provides the two functions and must not write to the existing key.
