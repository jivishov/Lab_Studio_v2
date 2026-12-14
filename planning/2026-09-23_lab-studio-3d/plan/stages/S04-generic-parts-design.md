# S04 Generic parts: design and the first two

- **Needs:** S01, S02, and Emil's yes to B4 in `DECISIONS_FOR_EMIL.md`, because this stage adds new 3D content. Uses S03's part checks if they exist; if not, uses the player directly.
- **Seat:** A.
- **Runs beside:** S03 (no shared file), S07 (both touch `scripts/practice3d/build.mjs` and `common.mjs`; whoever merges second resolves them), S09 if it has started (no shared file).
- **Stops for Emil:** only if a shipped file would have to change, or the design below cannot work.

## Why

This is the stage the whole plan depends on. Today each 3D part was written for one experiment. A teacher who could compile tomorrow could rearrange what ships and nothing more. For a teacher to build something new, a part has to accept the equipment, materials and wording the teacher chooses.

It is also the riskiest stage, so it is deliberately small: two parts, and a written design. If the design does not hold, this is where we find out, before five more parts and an editor are built on it.

## Read first

- `scripts/practice3d/common.mjs`, all of it. Pay attention to `technique()` (how roles are derived), `swapValues` and `twinOf`.
- `scripts/practice3d/transferPractice.mjs` and `precipitationPractice.mjs`, and the files they generate: `public/techniques-3d/transfer-practice.json`, `transfer-3d.json`, `hard-water-precipitation-practice.json`, `hard-water-precipitation-3d.json`.
- `scripts/practice3d/labs/hardWaterDemo.mjs`: how an experiment binds them.
- `src/domain/interactionZones.ts`: how attachment points are declared per kind of equipment.
- `src/domain/equipmentRoleRegistry.json`: which kinds each job allows.
- `src/studio3d/equipment3d/registry.json` and `types.ts`: what each model offers.
- `src/data/compileLabComposition.ts` lines 186 to 300: what the compiler rewrites and what it does not.
- `reference/CODE_MAP.md`.

## What "generic" has to mean

1. **Equipment.** For each job in the part, the teacher may use any kind of equipment that can really do it here. "Can really do it" is computed, not listed by hand: the kinds the role registry allows, that have a 3D model, whose model offers what the part's steps need (a lip to pour from, a scale to fill to, a display to read), and that have the attachment points the steps use.
2. **Materials.** What is in each vessel, and the names of any dissolved or solid materials a step refers to, are inputs with defaults.
3. **Wording.** Any text a student sees that names a material is an input with a default.
4. **Presets.** Today's experiment-specific parts are named sets of choices for a generic part. A preset must reproduce the shipped file byte for byte.

## The design to try

Constraints the design must meet: shipped files do not change; the compiler does not change; there is one source for each part; the same code runs in the build script and in the browser, because the teacher's choice happens in the browser.

**One part module is the single source.** For each generic part, a module under `scripts/practice3d/parts/`. It holds everything today's practice module holds, plus a sheet that says what may vary:

- `jobs`: for each role, a plain label for teachers ("the vessel the solid forms in") and which of the part's own items it covers.
- `words`: named pieces of wording with defaults ("sample": "hard-water sample"), and the text of every student-visible string that uses them written as a template.
- `materials`: named material inputs with defaults, and the paths where each is used.
- `capacity`: which values must fit in which job's vessel.
- `presets`: named sets of choices, including which steps and slots a composable preset drops (what `twinOf` takes today).

**The build writes three things from it:** the part's technique file with the sheet's default choices (its original equipment, words and materials) filled in, which for the two parts in this stage must be today's `-practice.json`, byte for byte; each preset's technique file (today's `-3d.json`, byte for byte); and the sheet, as data the product can read (S05 gathers the sheets into one catalogue file).

"Filled in" is about the sheet's choices only. The technique's configuration slots keep their `{{config.x}}` placeholders exactly as today, and a slot that has no default in the shipped file (for example `transferObservation`) must not gain one there, because that would change the file. Where a part needs a default so that it can be played alone, the default lives in the sheet.

**One function specialises a part.** `src/studio3d/experiment/specialise.ts`:

```ts
export const specialise = (part: TechniqueDefinition, sheet: PartSheet, choices: PartChoices): TechniqueDefinition;
```

`choices` says, for each of the part's items, which kind of equipment the teacher's bench item is, plus any words, materials, dropped steps and dropped slots. The result is a technique that reads as if it had been written for those choices, so the unchanged compiler accepts it. `twinOf` becomes a call to this function; there must not be two implementations.

The shape of `choices` is used by S05, S07 and S10 as well, so it is fixed here and lives in its own small file, `src/studio3d/experiment/partChoices.ts`. If S07 got there first, the file exists already; use it, and change it only together with S07's status file.

```ts
export interface PartChoices {
  items?: Record<string, string>;        // the part's own item id -> the kind of equipment of the teacher's bench item
  words?: Record<string, string>;        // wording input -> the teacher's text
  materials?: Record<string, unknown>;   // material input -> what it is; this stage settles the inner shape
  dropSteps?: string[];                  // presets only: steps that stand in for an earlier part
  dropSlots?: string[];                  // presets only: slots that only fill the practice bench
}
export type ResolvePart = (partOrPresetId: string, choices: PartChoices) => Promise<TechniqueDefinition>;
```

What it has to rewrite when one item's kind changes:

- that item's kind on the part's own bench, in the equipment list, and in the role's allowed list;
- the kind named beside that item in each action's parameters. Parameters come in pairs (`sourceInstanceId` with `sourceDefinitionId`, `targetInstanceId` with `targetDefinitionId`, and so on). Rewrite by item, not by name: `twinOf` swaps every string equal to the old name, which is wrong as soon as a part has two items of the same kind and only one changes;
- attachment points that belong to that item (`snapZoneId`, `attachmentSnapZoneId` and the like). Look up the matching point on the new kind: same child, same relation. If there is none, that kind cannot do this job, and that is how the allowed list is computed;
- the role bindings on each action;
- each action's `interaction` object and its `requiredEquipment` list. These name a kind of equipment with no item beside it (see `transferPractice.mjs` near lines 56 and 73), so "rewrite by item" cannot be applied to them directly. Work out which item each one means from the action's role bindings, and say in the design note how.

What it must leave alone: an item's label, unless the choices give a new one. The shipped `transfer-3d` uses the 25 mL cylinder and still calls it "Graduated cylinder"; a preset has to reproduce that.

And for words and materials: fill the templates and the material paths. Step text names sizes today ("Place the 250 mL beaker", `transferPractice.mjs` near line 40), so the sheet needs a placeholder for "the name of the item doing this job", filled from the chosen bench item.

**A specialised part needs its own name.** The compiler fetches parts by id. Two copies of one part with different choices must therefore have different ids. A preset keeps the shipped id (`transfer-3d`). Any other set of choices gets the part's id plus a short stable suffix made from the choices. Confirm this against the compiler before relying on it.

**What a teacher chooses is the bench item.** In an experiment, the teacher says which bench item does each job. The kind of that item is the choice. So the compose step's present refusal of "an item of another kind" stays correct: by the time it runs, the part has been specialised to that kind.

## Steps

1. Read. Then write down, for transfer and for precipitation: every place an equipment name, an attachment point name, a material name or a size appears, in the practice module and in the generated files. Use `tools/hardcoded-ids.mjs` for names in code. This list is the test of the design.
2. Decide whether the design above covers every item on the list. Where it does not, change the design and say why. Write the result as `planning/2026-09-23_lab-studio-3d/proposals/C3D_GENERIC_PARTS_DESIGN.md` in the repository: what a part module contains, what `specialise` does, how allowed kinds are computed, how ids are made, and what is left out. Plain words, a page or two. Do not quote the two local-only files.
3. Write the sheet types (`src/studio3d/experiment/partSheet.ts`) and `specialise.ts`. Make the build script import them through the loader flags S01 set up.
4. Convert transfer: a part module under `parts/`, with presets that regenerate `transfer-practice.json` and `transfer-3d.json`. Run `npm run practice3d:check`. It must exit 0 with no file changed.
5. Convert precipitation the same way. This is the hard one: two vessels, a rod that rests in one of them, a reagent, a product.
6. Prove the parts are generic, not only reproducible:
   - Specialise each part for every kind its computed allowed list offers for each job, and play each result with the automatic player (through S03's `checkPart` if it has landed, which takes one finished technique at a time). Transfer must work with both cylinders that ship. If precipitation's vessel has only one allowed kind today because only one beaker has a rod rest, that is an honest result; say so. The list is computed, so it widens by itself when S15 adds a beaker.
   - Specialise each part with a made-up word for each wording input and assert that the default word appears nowhere a student can see. That catches text that was not made into a template.
7. Remove `twinOf`'s own swapping code. It calls `specialise`.
8. Evidence note `C3D_S04_GENERIC_PARTS_EVIDENCE.md`: what was converted, the allowed kinds found for each job, what still names equipment in code (hand that list to S14), and what the design could not do.

## Files this stage owns

`scripts/practice3d/parts/` (new), `scripts/practice3d/common.mjs` (the technique and twin half), `transferPractice.mjs`, `precipitationPractice.mjs`, the technique half of `build.mjs`, `src/studio3d/experiment/specialise.ts`, `partSheet.ts`, `partChoices.ts` (shared with S07; see above), `src/studio3d/__tests__/specialise.test.ts`, the design note.

## Checks

- Type-check.
- `npm run practice3d:check`: exit 0. The proof that no shipped file changed.
- `goldenLabs.test.ts`: fingerprints and end states unchanged.
- `specialise.test.ts` alone.
- `npm run c3d:check -- --parts` if S03 has landed.

## Done means

- Transfer and precipitation each come from one part module.
- Every shipped file they produce is byte for byte what it was.
- Each plays with every kind its computed list allows, and with changed wording.
- The design note exists and S05 can follow it without asking.

## Stop and ask Emil if

- A shipped file cannot be reproduced exactly. Say which bytes differ and why. Do not change the shipped file.
- Making a part generic needs a new attachment point, a new atom or a new role. Those are additions to shared code (B3 item 4).
- The compiler would have to change.

## Do not

- Do not convert more than these two parts here.
- Do not widen an allowed list by hand to make a demonstration work.
- Do not touch the 2D technique files. Reading them is fine.

## Known unknowns

- Whether action labels and success messages need their own templates, or only step titles and descriptions do.
- Whether solids and liquids need different handling as material inputs. They use different transfer helpers in the runtime.
- Whether a kind of equipment named only in an `interaction` object or in `requiredEquipment` can always be traced back to one item. If an action names a kind that two of the part's items share, the sheet has to say which is meant.
