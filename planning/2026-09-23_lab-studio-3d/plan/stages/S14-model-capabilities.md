# S14 What each 3D model can do

- **Needs:** S03.
- **Seat:** B when S08, S10 or S11 runs in A, otherwise A.
- **Runs beside:** S06, S08, S10, S11. Not beside S15, or an S19 pack that is making a model, while either is running Blender (step 4 here). Not beside S18 while both are adding a finding to `checkExperiment.ts`, unless both status files agree who merges second.
- **Stops for Emil:** only if a model file would have to change.

## Why

Whether a piece of equipment can show a step in 3D is decided today in two ways. The model registry records what each model has (a grip, a pour point, a fill volume, a display). And 22 places in the 3D code ask "is this the balance?" or "is this the wash bottle?" by name. The first way scales to new equipment; the second means every new model needs a developer to find those places.

This stage makes it one way: each model declares what it can do, each kind of step declares what it needs, and code asks the declaration. It is also what lets the catalogue compute which equipment a job may use, instead of someone listing it.

## Read first

- `src/studio3d/equipment3d/types.ts`, `registry.json` and `readiness.ts`.
- `tools/blender/`: how `registry.json` is generated. Each model has its own module in `tools/blender/equipment/`, and the shared building code is in `tools/blender/labeq/`. The Blender build (`build_equipment3d.py`) writes one `<id>.meta.json` per model beside the model under `public/assets/equipment-3d/v1/`, and `pack_models.py` builds the registry from those files. The registry is generated; a hand edit will be overwritten. The worktree's `AGENTS.md`, "Lab Studio 3D Equipment Asset Rules", has the commands and the rules.
- A naming trap: the repository already has a "capability manifest" (`src/platform/capabilities`, `public/capabilities/v2/manifest.json`, `npm run capabilities:check`). It describes domain packs and has nothing to do with this stage. To keep the two apart, this stage's code says "ability", not "capability".
- Run `node "C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan\tools\hardcoded-ids.mjs" "<worktree>"` and open each place it lists. On 2026-11-09 it listed 30: 22 real ones, and 8 that are the word "pencil" as an icon name and are not equipment; skip those.
- From S04 (2026-11-10): `evidence/C3D_S04_GENERIC_PARTS_EVIDENCE.md`, section "Equipment still named in the 3D code", says which of these places matter once a part's equipment can change kind. S04 added none (the tool still listed 30 on 2026-11-10). S04's own test of what a model can do is `offers()` in `src/studio3d/experiment/specialise.ts` (a lip to pour from, a fill, graduations or a calibration mark, a matching zone with an anchor); `allowedKinds` uses it, so `canShow` should replace it there.
- `src/studio3d/adapters/sceneToIntent.ts` (`intentTypeForInteraction`), and the eleven interaction types, defined as `ActionInteractionType` in `src/domain/types.ts` near line 47 and resolved in `src/domain/interactions.ts`.
- `src/studio3d/check/checkExperiment.ts` (the "no-model" finding) and, if S05 has landed, how the catalogue decides allowed kinds.

## What to build

**Abilities.** `src/studio3d/equipment3d/modelAbilities.ts`:

```ts
export type ModelAbility =
  | "carry" | "pour-from" | "pour-into" | "hold-liquid" | "hold-solid"
  | "show-level" | "read-scale" | "show-display" | "weigh-on" | "heat-on"
  | "dispense-drops" | "rinse-with" | "rest-on-support" | "support-other" /* extend as the code shows a need */;

export const abilitiesOf = (entry: Equipment3DEntry): ReadonlySet<ModelAbility>;
```

Derive every ability you can from fields the registry already has (a `pour` entry means pour-from; a `fill` entry means hold-liquid and show-level; graduations mean read-scale; a display means show-display). Only what cannot be derived becomes a new declared field, and that field is written by the model's own Blender module and carried into the registry by the generator, not typed into `registry.json`.

**What a step needs.** `stepNeeds(interactionType, parameters) -> { actor: ModelAbility[]; target: ModelAbility[] }` for the eleven interaction types. One table, in one file.

**Asking the declaration.** Replace each real equipment-name test in `src/studio3d` with a question about an ability or a declared field. Go one file at a time; for each, write down what the name test was really asking. Where the answer is "this exact apparatus has unique behaviour" (an instrument's display format, for example), move that behaviour into data on the model's entry, keyed by a behaviour name, not an equipment name. The target for `hardcoded-ids.mjs` over `src/studio3d` is the icon names only.

**In the check.** `checkExperiment` gains a finding, "cannot-show": a step whose equipment lacks an ability the step needs, in a sentence that names the step, the equipment and what is missing. It replaces guessing from "has a model".

**In the catalogue.** `canShow(definitionId, needs)` is the test the catalogue uses for "this kind is allowed for this job" (together with the role list and the attachment points, as S04 designed). If S05 has landed, switch it over; if not, leave the function ready and note it in the status file for S05.

## Steps

1. `abilitiesOf` from existing fields, with a test that prints the set of abilities of all 47 models; read the list for sense. Commit.
2. `stepNeeds`. Commit.
3. Replace name tests, one file per commit, running that file's tests and `goldenLabs.test.ts` each time.
4. Any ability that needs a declared field. This step needs Blender on the computer, because the field has to come from the model's own module through its `meta.json`. Add the field to the module, run the Blender build for those models only (`--only <id>,<id>`), then rebuild the registry with `py -3.13 tools/blender/pack_models.py --registry-only`, which reads the `meta.json` files and does not repack any model. Confirm with `git diff --stat` that no `.glb` changed. If one did, the build re-exported it: put that one file back with `git checkout -- <that file>` and note it. If Blender is not there, skip this step, keep the derived abilities, and record what is waiting. Commit.
5. The "cannot-show" finding and the catalogue hook. Commit.
6. Evidence note `C3D_S14_MODEL_ABILITIES_EVIDENCE.md`: the before and after counts from `hardcoded-ids.mjs`, the table of abilities, and any name test left in place with the reason.

## Files this stage owns

`src/studio3d/equipment3d/modelAbilities.ts`, `types.ts` and `readiness.ts`; the files `hardcoded-ids.mjs` lists under `src/studio3d` (not `src/runtime`); the generator and Blender modules under `tools/blender/` for added fields; `src/studio3d/equipment3d/registry.json` (generated); one finding in `checkExperiment.ts`; tests `src/studio3d/__tests__/modelAbilities.test.ts`.

## Checks

- Type-check.
- `modelAbilities.test.ts` alone; the tests of each file you changed.
- `goldenLabs.test.ts`: unchanged. Behaviour must not move.
- `npm run practice3d:check` and `npm run c3d:check`.
- `py -3.13 tools/blender/validate_equipment3d.py --pack <n> --only <id>,<id>` if the generator or any Blender module changed, once for each pack a changed model belongs to. The packs are defined in `tools/blender/inventory_pack.ts`; with no `--pack` the validator checks pack 1 only.
- `git diff --stat` shows no `.glb` file.
- The 3D tests once.

## Done means

- No file under `src/studio3d` decides behaviour by an equipment's name, apart from documented exceptions.
- A new model that declares its abilities works in every place the old name tests guarded, with no code change.
- The check can say why a step cannot be shown, not only that a model is missing.

## Do not

- Do not touch the 22 name tests in `src/runtime`. That is shared code; list them in the evidence note as later work needing Emil's yes.
- Do not edit `registry.json` by hand.
- Do not re-export or change any model.

## Known unknowns

- Whether the Blender build re-exports a model's file when it rewrites the `meta.json`, and whether that export is byte for byte repeatable on this computer. S15's first step tests the same thing; if S15 has run, its status file has the answer.
- Some name tests may be guarding a real difference in how one model was built. Those are model defects to list, not to paper over.
