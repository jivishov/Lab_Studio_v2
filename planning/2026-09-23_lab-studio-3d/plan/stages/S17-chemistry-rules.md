# S17 Chemistry rules, first step

> **Note added 2026-11-20 by S17 (work, Opus 5.5).** "Using it at build time" below was not enough. The "Before you start" page is filled in by the teacher in the player at class time, and the player builds the lab again from it, so a mass worked out only when the Studio writes the file would not follow a sample volume changed there. With Emil's yes (C16, 2026-11-20; `proposals/C3D_WORKED_OUT_MASS_DESIGN.md`) the same function works the mass out in the Studio and again at class time (`applyLab3DSetup`), and the work also touched `document.ts`, `compose.ts`, `connections.ts`, `labs3dSetup.ts`, `catalogue.ts`, `specialise.ts`, `experimentEdits.ts`, `partValues.ts` and `ExperimentInspector.tsx`, and regenerated `public/techniques-3d/catalogue.json`. The stage is done; see `evidence/C3D_S17_CHEMISTRY_RULES_EVIDENCE.md`.

- **Needs:** S05, S07.
- **Seat:** A or B.
- **Runs beside:** S13, S18, S19.
- **Stops for Emil:** twice. Before any chemistry number is fixed (step 1), and with a written design before anything a teacher or a student sees changes (step 5).

## Why

Revised 2026-11-09. The first draft said the mass of solid is a hidden number typed by a developer. That was wrong, and the test it proposed could not have been written.

What is true: in the hard-water experiment the mass of solid that forms is a value the teacher sets before class. It is a field on the setup page called "Precipitate mass (the model's value)", default 0.0075 g, and the parts read it as `{{config.precipitateMassG}}`. It is visible and honest. But nothing works it out. The vessels on the bench say nothing about what is dissolved in them (every one has an empty list of solutes), so a teacher who doubles the sample volume gets the same mass of solid unless they also do the chemistry on paper and type a new value.

A studio for building new experiments needs the chemistry to follow from what the teacher says is in the vessel. This stage takes the first careful step: a small, sourced table of substances and reactions, a function that works out what forms, and its use at build time to offer the worked-out value as the default. The teacher's own value stays possible. What a student sees during play does not change in this stage.

## Read first

- `src/runtime/calculations.ts`. Three functions matter. `calculateCalciumCarbonateTheoreticalMassG(sodiumCarbonateMassG, calciumChlorideMassG)` (near line 215) works out the mass of calcium carbonate from two reactant masses, using molar-mass constants defined in the same file. `calculateGravimetricPrecipitateMassG` and `calculateHardnessMgLAsCaCO3` are the two the hard-water experiment actually uses: a mass by difference, and a hardness from a mass and a volume. Hard water does not use the first one.
- How a vessel's contents are stored: open `public/labs-3d/hard-water-demo.json` and look at the bench items' `contents`. On 2026-11-09 every one has `"solutes": []`. Also the plan folder's `reference/CODE_MAP.md` on the difference between solids and liquids.
- The precipitation part's module and sheet (`scripts/practice3d/parts/`), and where the hard-water experiment's precipitate mass comes from: the setup field `precipitateMassG` (in the experiment's document; originally `introFiltrationDemo.mjs` near lines 101 and 134).
- `UI_UX_HANDOFF.md` section 3.2 (provenance chips) and `src/studio3d/ui/ProvenanceChip.tsx`. There are five kinds of chip and this stage adds none.
- `stages/S12-milestone-b-new-experiment.md`, if milestone B has run: its gap log says which numbers had to be typed by hand.

## What to build

Everything is new, 3D-side code under `src/studio3d/chemistry/`. The runtime is not touched.

**Substances.** `substances.json`: for each, an id, a formula, the elements it contains with counts, a molar mass, and the source of that molar mass. Start with only what the two reactions below need. A test recomputes every molar mass from the element counts and a small table of atomic masses (also sourced) and fails on a mismatch beyond rounding.

**Reactions.** `reactions.json`: each with reactants and products as substance ids with whole-number coefficients, the state of each product (dissolved, solid, gas), a plain-language condition if any, and a source. A test checks every reaction is balanced element by element, from the substance table.

First: calcium ions with carbonate to solid calcium carbonate, as the hard-water experiment uses it. Second: barium ions with sulfate to solid barium sulfate, for milestone B. Write them in the form the experiments actually use (which dissolved compounds are mixed), and record spectator ions as staying dissolved.

**Settling a mixture.** `settle.ts`:

```ts
export interface Amounts { [substanceId: string]: number }   // moles
export const settle = (before: Amounts, reactions: Reaction[]) =>
  { after: Amounts; formed: Amounts; limiting?: string; reaction?: string };
```

It finds the reaction whose reactants are all present, runs it to completion on the limiting reactant, and returns what is left and what formed. Completion is a stated simplification: no equilibrium, no solubility limit. Write that sentence in the file and in the evidence note. One reaction per call is enough for now; say so.

A test checks conservation: the count of every element before equals the count after, for a spread of amounts including each reactant limiting and exact stoichiometry.

**Agreement with what exists.** Two tests, both between functions, neither involving a shipped experiment:

- For a spread of pairs of reactant masses, including each reactant limiting, turn the masses into moles with the substance table, run `settle`, and compare the mass of calcium carbonate with `calculateCalciumCarbonateTheoreticalMassG` for the same two masses, after the same rounding (it rounds to five decimal places).
- Compare the substance table's molar masses for sodium carbonate, calcium chloride and calcium carbonate with the constants in `calculations.ts`.

If either differs, find out why before going on, and tell Emil. Do not edit `calculations.ts`: students are marked against it today.

**Where the amounts come from.** Not from the bench: vessels carry no dissolved amounts today. They come from new inputs on the precipitation part's sheet, each with a default and a label a teacher understands: how much of the substance being tested is in the sample (for hard water, the hardness in milligrams per litre as calcium carbonate), and the concentration and volume of the reagent. The sample's volume the part has already. From these `settle` gives the mass of solid.

**Using it at build time.** In a part's sheet, a value may be declared as worked out: "the mass of solid formed, from the amounts above". When the teacher has not typed that value, `buildFromDocument` fills it from `settle` before composing. When the teacher has typed it, the typed value wins and stays. In the Studio's inspector both show the "Teacher setting" chip, because both are settings on the teacher's page; beside the value a few plain words say which it is: "worked out from the amounts above" or "typed". If Emil wants a chip of its own for this, that is a design-system decision for him.

Write this design down and stop for Emil before wiring it into anything visible (step 5): the new inputs, their labels and defaults, what the setup page would show, and what happens to an experiment that has both a typed mass and the new inputs.

**The shipped experiments do not change here.** Hard water keeps its typed 0.0075 g. For the record, work out which hardness that value implies at the default sample volume and put the figure in the evidence note, so Emil can decide later whether the shipped experiment should move to the worked-out form. That would change a shipped file and the setup page, so it is his decision and not part of this stage.

## What this stage leaves out, on purpose

- Chemistry during play. Having the runtime work out what forms when a student pours the wrong amount is the real prize, and it is a change to shared runtime code with consequences for every experiment. Write a short proposal for it at the end of the evidence note (where it would hook in, what it would change, what could break) and stop. It needs Emil's yes as its own decision.
- Equilibrium, solubility limits, acids and bases, gases, heat. Each can be added to the tables and to `settle` later.

## Steps

1. Substances and the molar-mass test. Stop and show Emil the table and its sources.
2. Reactions and the balance test. Commit.
3. `settle` with conservation tests. Commit.
4. The two agreement tests. Commit.
5. The written design for worked-out values (see "Using it at build time"). Stop for Emil.
6. After his yes: worked-out values in the sheet and the build, and the few words in the inspector. Prove with `npm run practice3d:check` and `goldenLabs.test.ts` that nothing shipped moved. Commit.
7. Evidence note `C3D_S17_CHEMISTRY_RULES_EVIDENCE.md`, with the proposal for chemistry during play.

## Files this stage owns

`src/studio3d/chemistry/` (new), the worked-out-value handling in `src/studio3d/experiment/build.ts` and `partSheet.ts`, the precipitation part's sheet under `scripts/practice3d/parts/`, the words beside the value in `src/studio3d/studio/experiment/`, tests `src/studio3d/__tests__/chemistry.test.ts`.

## Checks

- Type-check.
- `chemistry.test.ts` alone.
- `goldenLabs.test.ts` and `npm run practice3d:check`: unchanged.
- `npm run c3d:check`.
- The 3D tests once.

## Done means

- A sourced, self-checking table of substances and reactions exists for the two precipitations.
- `settle` conserves every element and agrees with the runtime's own calcium carbonate function.
- A part's mass of solid can follow from the amounts a teacher sets, and the Studio says in words whether a value was worked out or typed.
- Nothing a student sees during play has changed, and no shipped experiment has changed.

## Do not

- Do not edit `src/runtime/`.
- Do not type a molar mass, an atomic mass or a coefficient without its source beside it.
- Do not let a worked-out number silently replace a number the teacher typed.
- Do not add a kind of provenance chip.
- Do not extend to more reactions here. A third reaction is a row for a later session, after Emil has seen the first two work.

## Known unknowns

- Whether the amounts should one day live on the vessel (as solutes with amounts) instead of on the part's sheet. That is where they belong if the runtime is ever to work out what forms during play, and the filtering part already writes one solute with an amount (`filtrationPractice.mjs` near line 17). Keeping them on the sheet is the smaller step; say in the evidence note what moving them would take.
- Rounding. The runtime's functions round in their own way (five decimal places for a mass, two for a hardness); a worked-out value must be formatted the same way wherever it feeds something a student is marked on.
- Whether the precipitation part's other numbers (the expected readings that follow from the mass) are also teacher settings, or are derived in the part. Read the part before designing.
