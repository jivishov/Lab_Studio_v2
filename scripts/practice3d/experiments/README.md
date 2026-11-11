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
