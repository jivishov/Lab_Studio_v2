# Experiment documents

Each JSON file here is one 3D experiment, written as a document (stage S07, 2026-11-10). Its shape is in
`src/studio3d/experiment/document.ts`. `scripts/practice3d/build.mjs` composes each one into
`public/labs-3d/<id>.json` and its entry in `public/labs-3d/index.json`, and ships the document itself as
`public/labs-3d/documents/<id>.json`. After editing a document, run `npm run practice3d:build`; `npm run
practice3d:check` fails while a shipped file is out of date.

JSON has no comments, so the notes the old lab modules kept beside their values are kept here. Where a number was
worked out from others, it is written in the document as the result. If one of the others changes, work the number
out again by hand.

## intro-filtration-demo

Precipitate and Filter Calcium Carbonate (D8, decided 2026-10-10; `proposals/D8_EXPERIMENT_ASSEMBLY.md`, "E0
design"). It puts Measure Liquid Volume, Transfer Liquid, Precipitation and Filter a Precipitate on one bench. The 2D
lab with the same id is not read.

- Every item a part starts with is matched by hand to a bench item (`items`). The build works out the role bindings
  from that.
- An item that a step places starts on the tray. An item that no step places starts on the bench, as in the
  practice versions.
- The reagent is the precipitation's working portion, in a 150 mL beaker, so the dropping pipette never goes into a
  stock bottle (the teacher's rule of 2026-09-26).
- The sample has its own small beaker and pipette for the drops up to the line, so neither liquid carries into the
  other.
- The sample is measured in the 25 mL cylinder, the smallest that holds it, so the pipette can reach the liquid to
  draw back an overshoot (2026-10-10). The sample volume can be set from 5 to 25 mL.
- Each part has a short title for the step card and the intro (2026-10-10).
- Every setup field has a proposed default that the teacher approves or changes (E0 choice B, 2026-10-10).

Numbers worked out by hand:

- Measure Liquid Volume's `pourVolumeMl` is the sample volume less 1 mL (`"offset": -1`). The pour stops 1 mL under
  the line, and the last millilitre goes in drop by drop.
- The first rule's `plus` is 32.25 mL: what the runtime adds to the 250 mL vessel besides the sample and the reagent.
  It is the sum of:
  - 0.2 mL, how far over the line the cylinder's level is accepted (Measure Liquid Volume);
  - 9 mL, three 3 mL squirts rinsing the cylinder (Transfer Liquid);
  - 5 mL, the rod rinsed back into the beaker (Precipitation);
  - 0.05 mL, one drop at the completeness test;
  - 18 mL, three squirts each into the funnel and onto the solid (Filter a Precipitate).
- The second rule's `plus` is 1 mL, the dropping pipette's fill from the working portion.

## hard-water-demo

Determine Water Hardness (Pack 3a, decided 2026-10-10; `proposals/PACK3_ATOMIZATION.md`, "Calculate Hardness" and
decision 9). It runs the 2D lab's six parts in the 2D lab's order, as 3D parts, under the 2D lab's instance ids. The
2D lab with the same id is not read.

- The first four parts are `intro-filtration-demo`'s, with its bench, setup fields and rules. A document stands on
  its own, so this one repeats them: a fix to any of them is made in both documents.
- Then come Dry and Weigh and Calculate Hardness. The analytical balance reads to 0.0001 g from Filtration's paper on
  (decision 9), so the default run reaches 375 mg/L.

Names written by hand:

- The parts meet through plain values. A text value under a slot whose name ends in `MeasurementId` or
  `CalculationId` passes through the compiler unchanged, so each names another part's result by its compiled name,
  `<part's instanceId>--<result id>`:
  - Dry and Weigh's `filterPaperMassMeasurementId` is `filtration--filter-paper-mass`, Filtration's paper mass;
  - Calculate Hardness's `sampleVolumeMeasurementId` is `measuring-volume--sample-volume`, Measure Liquid Volume's
    sample volume;
  - Calculate Hardness's `precipitateMassCalculationId` is `drying--precipitate-mass`, Dry and Weigh's precipitate
    mass, which is a calculation.
  Renaming one of those parts, or the result in its technique, means changing the name here too. Nothing checks it
  yet.
- Calculate Hardness's `calculationTolerance` is fixed at 0.5 mg/L as CaCO3, not a setup field.
