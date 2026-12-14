# S05 Generic parts: the rest of the chain, presets and the catalogue

- **Needs:** S03, S04, and Emil's yes to B4 in `DECISIONS_FOR_EMIL.md`, because this stage adds new 3D content.
- **Seat:** A.
- **Runs beside:** S07 (both touch `scripts/practice3d/build.mjs` and may touch `common.mjs`; this stage owns the technique half, S07 the lab half; whoever merges second resolves them), S09.
- **Stops for Emil:** only if a shipped file would have to change.

## Why

S04 proved the design on two parts. The hard-water experiment uses six. This stage converts the other four, turns every part that ships into a preset, and writes the one catalogue file the Studio will read. After it, the Studio has real generic parts to offer.

## Read first

- `planning/2026-09-23_lab-studio-3d/proposals/C3D_GENERIC_PARTS_DESIGN.md` (written by S04) and S04's evidence note. Follow that design. If you must depart from it, add a dated section to the note saying why.
- The remaining modules: `scripts/practice3d/measuringVolumeTwin.mjs`, `filtrationPractice.mjs`, `dryingPractice.mjs`, `hardWaterCalculationPractice.mjs`, and their generated files.
- `scripts/practice3d/labs/hardWaterDemo.mjs` and `introFiltrationDemo.mjs`: which values and which hand-typed result names each part is given.
- `src/studio3d/labs3d.ts`: `resolve3DTechnique` and the twin list.
- `src/studio3d/studio/techniqueCatalog.ts`: what the Studio's library reads today.

## What to build

**The four parts.** Measuring a volume, filtering, drying, and calculating, each as one part module with a sheet, as S04 did. Notes on each:

- *Measuring a volume* has no practice version of its own in 3D; it is a twin based on a 2D technique. Its part module still owns it completely.
- *Filtering* has the most equipment (funnel, stand, paper, receiving vessel, wash bottle) and the most attachment points. Expect the computed allowed lists to be short. That is fine.
- *Drying* uses an instrument. Instruments are chosen less freely than glassware; the sheet may simply offer one.
- *Calculating* today is two calculation steps with fixed templates: the solid's mass by difference (`gravimetricPrecipitateMass`), then the hardness (`hardnessMgLAsCaCO3`). Convert it as a part whose only preset is exactly that. S06 adds a formula a teacher can type; do not start that here.

**Every part declares its results.** In the sheet, for each result a part produces: the name other parts know it by, the kind of record it is, a unit and a plain label ("mass of the filter paper"). For each value a part needs from an earlier part: the slot, the kind of record it reads and the unit it accepts. Today those needs are slots that the experiment fills with a hand-typed name; there are three, all in `hardWaterDemo.mjs` (near lines 62, 71 and 72): `filtration--filter-paper-mass`, `measuring-volume--sample-volume` and `drying--precipitate-mass`. S08 uses these declarations.

Two traps, both found by reading the shipped files:

- The name is the technique's `referenceId` for that result, not the evidence output's own `id`. The two can differ, and a `referenceId` can itself come from a configuration slot.
- Do not copy the kind from the technique file's evidence-output list without checking it. `measuring-volume-3d.json` lists `sample-volume` as kind `notebook` (near lines 598 to 603), while hard water reads it as a measurement, and that works today. Declare the kind of record the reducer actually writes and a consumer actually reads. The test of the sheets is that the three shipped connections all come out as matching.

**Every part declares what it hands on.** In the sheet, mark the job whose vessel holds the part's product when it finishes, and the job that expects to receive the previous part's product. The editor (S10) uses this to offer the same bench item to neighbouring parts by default, which is how the liquid gets from one part to the next today.

**Every input has a default.** A part must build and play alone from its own defaults. S03's warning "has no defaults of its own" must be gone for every part converted here. The defaults live in the sheet and the catalogue. Do not add a default to a slot inside a shipped technique file to achieve this: that changes the file's bytes.

**Presets for everything that ships.** Each shipped `-3d.json` and `-practice.json` in the hard-water chain is regenerated from a part module and a preset, byte for byte. The parts outside the chain (the two paper chromatography twins, their practice version, thermal decomposition) are not converted here. List them in the catalogue as parts that have only their shipped presets, marked "not yet generic", so that one catalogue covers everything the three shipped experiments use.

**The catalogue file.** The build writes `public/techniques-3d/catalogue.json` from the part modules. For each part: id, title, a one-line description for teachers, family, the technique file, the jobs with their labels and computed allowed kinds, the inputs (values, words, materials, results needed) with labels, units, defaults and limits, the results produced, the hand-on marks, and the presets. It also carries a version: a fingerprint of the catalogue's own contents and the part files, which S13 stores in shared experiments.

**The catalogue in the product.** `src/studio3d/experiment/catalogue.ts`:

- `loadCatalogue()`: reads and validates `catalogue.json`.
- `resolvePart(catalogue, partOrPresetId, choices)`: returns the specialised technique. A shipped twin id resolves as its preset and must return exactly the shipped file's content. `choices` is the `PartChoices` type from `src/studio3d/experiment/partChoices.ts`, and with the catalogue bound this function is the `ResolvePart` that `buildFromDocument` (S07) takes. There is one shape and one signature; do not let a second grow.
- `resolve3DTechnique` in `labs3d.ts` calls this, so the three shipped experiments resolve through the catalogue. `twins.json` stays as generated output if anything still reads it; otherwise remove it and its readers together.

## Steps

1. Convert the four parts, one commit each, running `npm run practice3d:check` after each.
2. Add result, hand-on and default declarations to all six sheets.
3. Write the catalogue generator and `catalogue.ts`. Switch `resolve3DTechnique` to it.
4. Run the part checks for every part and every allowed kind of every job, not only the defaults: specialise for each kind, then call `checkPart` on the result. Fix what they find in the part modules. A finding you cannot fix without shared code goes to Emil under B3.
5. Clear S03's list of findings that were assigned to this stage; note each as fixed or still open.
6. Evidence note `C3D_S05_PARTS_CATALOGUE_EVIDENCE.md`: the six parts, the allowed kinds per job, the results each produces and needs, and what is not generic yet.

## Files this stage owns

`scripts/practice3d/parts/` (four more modules), the four old practice and twin modules (removed or reduced to a call), the technique half of `build.mjs`, `public/techniques-3d/catalogue.json` (new, generated), `src/studio3d/experiment/catalogue.ts`, the resolver in `src/studio3d/labs3d.ts`, `src/studio3d/__tests__/catalogue.test.ts`.

## Checks

- Type-check.
- `npm run practice3d:check`: exit 0, with `catalogue.json` the only new file.
- `goldenLabs.test.ts`: unchanged.
- `npm run c3d:check` and `npm run c3d:check -- --parts`.
- `catalogue.test.ts` and `lab3d.test.ts`, each alone. Then the 3D tests once.
- The content check, against its baseline.

## Done means

- Six generic parts, each from one module, each playable alone from its defaults, each passing the part checks for every allowed choice.
- Every shipped technique file is byte for byte what it was.
- One generated catalogue file describes every part the three shipped experiments use.
- The three shipped experiments resolve their parts through the catalogue and their fingerprints have not moved.

## Do not

- Do not write a catalogue entry by hand. It is generated.
- Do not start on formula calculations, the editor, or parts outside the chain.
- Do not edit the lab half of `build.mjs` or anything under `scripts/practice3d/labs/` or `experiments/`. S07 owns those.

## Known unknowns

- How many kinds each job will really allow. If almost every job still allows one kind, the mechanism is right but the choice is thin; say so plainly in the evidence note, because it changes how soon S15 (more glassware) matters.
