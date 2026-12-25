# Experiment documents

Each JSON file here is one 3D experiment, written as a document (stage S07, 2026-11-10). Its shape is in
`src/studio3d/experiment/document.ts`. `scripts/practice3d/build.mjs` composes each one into
`public/labs-3d/<id>.json` and its entry in `public/labs-3d/index.json`, and ships the document itself as
`public/labs-3d/documents/<id>.json`. After editing a document, run `npm run practice3d:build`; `npm run
practice3d:check` fails while a shipped file is out of date.

Each document also names its `topic`, about how many `minutes` it takes and its `level`, for the 3D home page's
library (S22-library, 2026-12-14). The topic and level come from the fixed lists in `document.ts`. The minutes are
about 20 seconds for each different step the automatic player takes and about 3 seconds for each repeat (such as one
more burette addition), rounded up to the next 5 minutes. They never reach the compiled lab.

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
- The precipitate's mass, 0.0075 g, is fixed in the precipitation part's `values` and is not a setup field (Emil's
  answers of 2026-12-15, item 4, the treatment F2 and F4 of the fidelity review of 2026-12-14 gave the other
  experiments). The "Before you start" page is one students see, and the mass is what they weigh. It stays the same
  whatever sample volume is set; the teacher notes (`src/studio3d/teacherNotes.json`) say so. The default is the one
  the field had, so the run is unchanged.

Numbers worked out by hand:

- Measure Liquid Volume's `pourVolumeMl` is the sample volume less 1 mL (`"offset": -1`). The pour stops 1 mL under
  the line, and the last millilitre goes in drop by drop.
- The first rule's `plus` is 37.25 mL: what the runtime adds to the 250 mL receiving flask besides the sample and the
  reagent. The rule names the flask (`vessel`), so the experiment check plays the run and refuses an amount below what
  the steps put in it (37.05 mL as the automatic player plays it, with no overshoot; M7 of the fidelity review of
  S00-S20, 2026-11-27). It is the sum of:
  - 0.2 mL, how far over the line the cylinder's level is accepted (Measure Liquid Volume);
  - 9 mL, three 3 mL squirts rinsing the cylinder (Transfer Liquid);
  - 5 mL, the rod rinsed back into the beaker (Precipitation);
  - 0.05 mL, one drop at the completeness test;
  - 5 mL, the water that wets the paper, which drains into the flask since decision C2 (Filter a Precipitate);
  - 18 mL, three squirts each into the funnel and onto the solid (Filter a Precipitate).
  It was 32.25 mL until 2026-11-27, written before the wetting water reached the flask.
- The second rule's `plus` is 1 mL, the dropping pipette's fill from the working portion.

## hard-water-demo

Determine Water Hardness (Pack 3a, decided 2026-10-10; `proposals/PACK3_ATOMIZATION.md`, "Calculate Hardness" and
decision 9). It runs the 2D lab's six parts in the 2D lab's order, as 3D parts, under the 2D lab's instance ids. The
2D lab with the same id is not read.

- The first four parts are `intro-filtration-demo`'s, with its bench, setup fields and rules. A document stands on
  its own, so this one repeats them: a fix to any of them is made in both documents. The fixed precipitate mass of
  2026-12-15 is one such fix.
- One fix is made here only. Since Emil's answers of 2026-12-24 (item 1, "Fix the hard-water volume like hard-water
  analysis") the sample volume is fixed in Measure Liquid Volume's `values` (`targetVolumeMl` 20, `pourVolumeMl` 19:
  the pour still stops 1 mL under the line) and is not a setup field, as F2 of the fidelity review of 2026-12-14 fixed
  `hard-water-analysis-3d`'s aliquot. This experiment works out the hardness from the precipitate's fixed mass and
  the sample volume, so a volume the teacher could change gave a different hardness from the same solid.
  `intro-filtration-demo` works nothing out from the two, so its sample volume stays a classroom value. The default
  is the one the field had, so the run is unchanged.
- The first rule therefore adds up the reagent alone, and its `plus` is 57.25 mL: the fixed 20 mL sample and the
  37.25 mL that `intro-filtration-demo`'s first rule adds (worked out in its section above). It still names the
  receiving flask, so the experiment check still compares it with what the run puts in (57.05 mL besides the
  reagent).
- Then come Dry and Weigh and Calculate Hardness. The analytical balance reads to 0.0001 g from Filtration's paper on
  (decision 9), so the default run reaches 375 mg/L.
- Since Emil's answers of 2026-12-15 (S12 1) the parts library calls Precipitation "Precipitate in Portions and Test
  for Completeness" and Calculate Hardness "Calculate from a Precipitate's Mass"; the notes here keep the names they
  were written with. Each part's own title in this document is unchanged.

Results one part reads from another:

- Since S08 (2026-11-11) each is a connection, `{ "from": { "part": <instanceId>, "output": <result name> } }`, and
  compose writes the name the compiler gives that result (`src/studio3d/experiment/connections.ts`). Until then they
  were the compiled names typed out, which composed to the same lab:
  - Dry and Weigh's `filterPaperMassMeasurementId` comes from Filtration's `filter-paper-mass` (was
    `filtration--filter-paper-mass`);
  - Calculate Hardness's `sampleVolumeMeasurementId` comes from Measure Liquid Volume's `sample-volume` (was
    `measuring-volume--sample-volume`);
  - Calculate Hardness's `precipitateMassCalculationId` comes from Dry and Weigh's `precipitate-mass`, which is a
    calculation (was `drying--precipitate-mass`).
  The check refuses a connection to a part or result that is not there, of the wrong kind or unit, or from a part
  that runs later, and the build refuses a shipped experiment that names a result by hand.
- Calculate Hardness's `calculationTolerance` is fixed at 0.5 mg/L as CaCO3, not a setup field.

## paper-chromatography

Paper Chromatography (Pack 3a, decided 2026-10-10; `proposals/PACK3_ATOMIZATION.md`, "Paper Chromatography", "The
lab"). The two trials, water then 2-propanol, are two parts, each with its own chamber, strip, solvent bottle and
waste beaker; the pencil, ruler, cylinder, capillary and dye vial are shared. Seventeen lab steps run around them:
safety and Prelab Part I, the plan up to the teacher's approval, then the comparison, the CER and the Postlab
Assessment. The 2D lab with the same id is not read; its lab step ids are kept where the step is the same.

- The setup page holds the prepared strip: the front's distance and each band's centre, from the baseline. The
  experiment carries the two models (`chromatographyModels`), bound through each trial's model slot. Compose writes
  each band's expected Rf as its distance over the front. The 3D loader (`prepared3d.ts`) works each Rf out again
  from the teacher's distances, and stops each development at the teacher's front.
- `modelAnswers` holds what a student writes in the free-text steps, for the automatic player. The water trial's
  answer records its bands as overlapping, which is what they do; the player's first choice would be "Resolved", which
  the step accepts ungraded.

Copied by hand from the trials' own techniques (`paper-chromatography-water-3d` and
`paper-chromatography-propanol-3d`), so a change there must be made here too:

- The bench items: each is the trial's own starting item, renamed where the two trials each have one (the chambers
  and the strips). Compose checks only that each is the right kind of equipment.
- The two models' ids, band ids, labels and colours.
- Each trial's `preserveIds`: its measurement prefix (`water`, `propanol`) and each reading it records (the front and
  each band). These ids are kept as the technique wrote them. The 3D build gives a prefix a per-copy name as it does a
  reading (B3 item 5, decided 2026-11-10), so keeping one without the other would break the Rf step. The two trials'
  ids differ by solvent, so nothing collides.

Numbers and values written by hand:

- Both trials take the same values; each part repeats them.
- `solventDepthMm` is 5 in both. The 3D loader (`prepared3d.ts`) replaces it with the depth the solvent's volume
  gives, so it is not a setup field.
- The first rule's limit is 100 mm: the front plus the baseline must leave 10 mm at the top of the 110 mm strip.
- The second rule lists `spotVolumeMl` three times: the capillary must hold three touches.
- Each band rule's `plus` is 1 mm: a band's centre lies at least 1 mm under the front.

## determine-sulfate-in-water

Determine Sulfate in Water (stage S12, Milestone B of the composable 3D plan, 2026-11-15; shipped on Emil's "Yes,
ship it", decision C5). Nobody wrote this document: it was built in the Studio from an empty experiment, using only
the Studio's controls, and saved with "Save to file"
(`planning/2026-09-23_lab-studio-3d/evidence/S12_browser_build_waste.experiment.json`). The written design, its
sources and the build are in `planning/2026-09-23_lab-studio-3d/evidence/C3D_S12_MILESTONE_B_EVIDENCE.md`; what the
Studio could not do at first is in `C3D_S12_GAPS.md`.

- It uses hard water's six parts in hard water's order, with the sulfate words, materials and settings chosen in the
  Studio (decision C3, "Approve as written"). The parts keep the parts library's instance ids and step ids.
- The filtrate goes into a waste beaker labelled "Barium waste", not down the sink (decision C4). The bench has 21
  items and no sink.
- Its id is the one change made by hand: the Studio gives every new experiment the id "untitled-experiment", so the
  id was set at shipping to the name the Studio gave its file. Nothing else differs from the saved file.
- Five of its six parts (all but Filter a Precipitate) are specialised by the document's choices, so their
  techniques have no file of their own. The 3D player makes them from the parts library with this document's choices
  (`src/studio3d/labs3d.ts`).

Numbers worked out by hand (the design's):

- The molar masses are 96.06 g/mol for sulfate and 233.39 g/mol for barium sulfate, from the CIAAW abridged
  atomic weights.
- "Barium sulfate mass (the model's value)", 0.0121 g, is what 250 mg/L of sulfate (the EPA's secondary level, 40 CFR
  143.3) in a 20 mL sample gives: 5 mg of sulfate × 233.39 ÷ 96.06 = 12.15 mg. It is the model's value and does not
  follow the sample volume.
- The expected answer at the defaults is 0.0121 × 96.06 ÷ 233.39 × 1,000,000 ÷ 20 = 249.01 mg/L, with a tolerance of
  0.5 mg/L.

## enthalpy-of-neutralization

Enthalpy of Neutralization (Emil's answers of 2026-12-24, item 3; candidate 11 of the growth plan, design
`planning/2026-09-23_lab-studio-3d/plan/designs/enthalpy-of-neutralization.md`). Find a Calorimeter's Heat Capacity,
then Mix Two Solutions in a Calorimeter (gap G4), then Calculate from Earlier Results (G1). The document is the
design's draft as it composes on the parts library, with one change: a second 100 mL graduated cylinder
(`graduated-cylinder-2`, "Second graduated cylinder") measures the base, so the base is never measured in the acid's
unrinsed cylinder (the verifiers' C3 of 2026-12-25; the mixing part's second solution has a cylinder of its own).

- Nothing is on the "Before you start" page (F2 and F4 of the fidelity review of 2026-12-14): the volumes, the starting
  temperature and the cup's true heat capacity are fixed in the parts' `values`, because the rise is set for them, and
  the cup's heat capacity and where the temperature heads are what the students work out.
- The base's temperature is not read: both solutions start at 20 °C, as the design leaves out averaging two.

Numbers worked out by hand (the design's):

- `idealExtremeC` is 26.3 °C: 20 °C plus 0.0500 mol × 55,815 J/mol ÷ (100 g × 4.184 J/(g·°C) + 25 J/°C) = 6.29 °C.
  55.815 kJ/mol is the enthalpy of neutralization from the CODATA Key Values for Thermodynamics (Cox, Wagman and
  Medvedev, 1989): ΔfH° of H2O(l) −285.830 kJ/mol less that of OH⁻(aq), −230.015 kJ/mol, with H⁺(aq) 0 by convention.
  25 J/°C is the calibration's own value (drawn, not from a source, as in `hand-warmer-3d`).
- 0.0500 mol of water, the formula's constant: 50.0 mL × 1.00 mol/L of either reactant, which react one to one. A
  change to either volume or concentration needs this and `idealExtremeC` worked out again.
- The answer's tolerance is 0.5 kJ/mol, judged from the student's own heat. The automatic player's run reads 26.3 °C
  from 20.0 °C and works out −55.7 kJ/mol.

## titration-curve-analysis-3d

Titration Curve Analysis in 3D (Emil, 2026-12-25, option A of
`planning/2026-09-23_lab-studio-3d/plan/designs/gap-titration-curve-analysis.md`), which the 3D routes play in place of
the 2D technique `titration-curve-analysis` (`src/studio3d/standIns.ts`, `PLAYED_AS_EXPERIMENT_3D`). Screen a Solution
with pH Paper for the acid and Screen the Titrant with pH Paper for the base, Prepare a Burette, Record an
Indicator-Free pH Curve on the runtime's pairing `curve-unknown-acid-strong-base`, Read the Equivalence Volume off a pH
Curve, then Calculate from Earlier Results for the acid's molarity. The chemistry is the 2D technique's model
`curve-unknown-acid` (0.099 M CH3COOH, Ka 1.753 × 10⁻⁵ from the NIST source it names, 0.1 M NaOH), read from
`public/techniques/titration-curve-analysis.json` when the document was written; every model slot of every part is bound
to the document's one copy of it.

- The titration is in the 250 mL Erlenmeyer flask, the burette's receiving spot as it is, not in the 2D technique's
  beaker (the design note's question 1, taken as recommended).
- Nothing is on the "Before you start" page (F2 and F4 of the fidelity review of 2026-12-14): the acid, its 25 mL
  portion and the titrant are fixed, because the formula's constants and the model are set for them.
- The bench labels of the cylinder and the waste beaker are Record an Indicator-Free pH Curve's own, as in the titration
  curves experiment, because its steps name those items by their part labels. The sample bottle is named by the part's
  word `sample`, "Unknown acid".
- The equivalence volume is the student's reading and is not marked, as in the 2D technique; the molarity is. The
  document's model answer for it, 24.75 mL, is what the automatic player types.

Numbers worked out by hand:

- The equivalence volume: 0.099 mol/L × 25.0 mL ÷ 0.100 mol/L = 24.75 mL, one to one (the model's stoichiometric ratio).
  The curve may be finished only past 1.2 × 24.75 = 29.7 mL, within the 50 mL burette.
- The formula: molarity = the equivalence volume × 0.100 M ÷ 25 mL. Its constants are the model's titrant molarity
  (and the 2D bottle's 0.100 M NaOH) and the formal part's 25 mL sample (the 2D technique's `analyteVolumeMl`), since
  Record an Indicator-Free pH Curve declares no results. 24.75 mL gives 0.099 M, marked within 0.005 M, the 2D
  technique's tolerance. A change to the sample volume needs the constant changed with it.
- The strips: the model's pH of the acid, 2.88 (the curve's first point), reads as 3 (orange); of the 0.100 M base, 13
  (purple).
