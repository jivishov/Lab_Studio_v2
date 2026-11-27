# Composable 3D, stage S19: the brass pack (dissolving a metal for colorimetry)

Built 2026-11-26 on `claude/lab-studio-3d`, starting from `08c48ad`. Nothing was pushed, merged or deployed. The pack
remakes the shipped 2D experiment "How Can Color Determine the Copper Content of Brass?"
(`public/labs/brass-colorimetry.json`, with its technique `public/techniques/brass-spectrophotometry.json`) as a 3D
experiment put together from catalogue parts. Every choice the brief would have stopped for was taken on the
session's own recommendation under Emil's instruction of 2026-11-24 ("Do not ask questions for new 3d model, go ahead
with it. For other changes, go with the best recommendation without asking."); each is written up as C46 to C50 in
the plan's DECISIONS_FOR_EMIL.md for him to review.

No new 3D model was needed: the brass sample, the reagent bottle, the volumetric flask, the test tubes, the cuvettes
and the spectrophotometer are all drawn already.

## What now works

- **Four new parts**, all generic and composable, in the parts library:
  - **Dissolve a Metal in Acid** (`dissolving-in-acid-3d`, 9 steps): tip the weighed metal into a beaker and rinse
    the boat in, measure the acid and pour it on, stir until no metal is left, record what the solution looks like,
    rinse the rod in and lift it out. It is the Dissolve a Solid part with a metal, an acid and a reagent bottle, plus
    two settings that part does not have: the solution's name ("Brass digest") and its look (the copper blue). The
    defaults are the 2D lab's: 1.500 g of brass in about 6 mL of 15.8 M nitric acid (C46).
  - **Rinse a Solution into a Volumetric Flask** (`quantitative-transfer-3d`, 12 steps): seat a funnel in a 100 mL
    volumetric flask, pour the solution in, rinse the beaker and the funnel in with four 5 mL squirts, lift the
    funnel out, fill to just below the mark, bring it to the mark drop by drop, stopper and invert (C47).
  - **Pour a Measured Portion into a Test Tube** (`measured-portion-3d`, 4 steps): measure 10 mL of a solution in the
    10 mL cylinder and pour all of it into a test tube, ready to be read. When the solution arrives in a stoppered
    flask, the part first takes the stopper out (C49).
  - **Mix a Dilution from Measured Volumes (mol/L)** (`measured-dilution-molar-3d`, 9 steps): the existing dilution
    part with the concentration worked out in mol/L instead of micromolar (C48).
- **Copper in Brass by Colorimetry**, `evidence/S19_brass_colorimetry.experiment.json` (id `brass-colorimetry-3d`),
  checked by `src/studio3d/__tests__/brassColorimetry.test.ts`:
  - Safety: the protective equipment, the hazards, the fume hood, then the wavelength proposed (635 nm) and approved.
  - 1.5 g of brass weighed; the least nitric acid it needs worked out (3.98 mL) and the acid volume approved.
  - The brass dissolved in 6 mL of 15.8 M nitric acid with the new part; the solution turns copper blue.
  - The solution rinsed into the 100 mL volumetric flask and made up to the mark.
  - 10 mL of it poured into the unknown's tube; 10 mL of the 0.400 M copper(II) standard poured into its own tube;
    four more standards (0.200, 0.100, 0.050 and 0.025 M) mixed and worked out with the mol/L dilution part.
  - The spectrophotometer zeroed with a water blank at 635 nm, then the five standards and the unknown read with the
    existing reading part: 0.055, 0.110, 0.222, 0.442 and 0.887 for the standards and 0.366 for the unknown, the
    figures of Emil's copper-in-brass app and the 2D lab.
  - The analysis as the experiment's own steps: the calibration line's slope (2.218), intercept and R squared from
    the runtime's linear regression; the unknown's molarity (0.1653 M), the copper's mass in 100 mL (1.050 g), its
    percent in the brass (70.0%), the accuracy, the waste and the teacher's approval of the disposal. Model answers
    are included.
  - 16 parts and 34 bench items; plays to the end in 129 steps with no stop and no warning from the check.

## Shared code changed

Nothing in the runtime, the player or the 3D engine. Only the part builders under `scripts/practice3d/parts/`:

- `volumetricSteps.mjs` (new): the flask, funnel, mark, stopper and inversion steps that Make a Solution and the new
  transfer part share. Make a Solution now builds from it; its published file is byte for byte as before.
- `measuredDilution.mjs`: now a builder that the micromolar part, the mol/L part and the portion part all use. The
  micromolar part's published file is byte for byte as before.
- `dissolving.mjs`: now a builder that Dissolve a Solid and Dissolve a Metal in Acid both use. Dissolve a Solid's
  published files are byte for byte as before, so the experiments saved with it keep every setting.

## Checks run

- `npm run typecheck` (`tsc -b`): clean.
- `npm run practice3d:check`: clean (every published part file matches its builder).
- `npm run c3d:check`: the four shipped 3D experiments as before.
- `npm run c3d:check -- --parts`: exits 1 on purpose with the same 14 known failures as before. The four new parts
  play in every variant their jobs allow.
- Vitest, narrowly, with `--pool=forks`: brassColorimetry, acceptance, catalogue, experimentEdits, lab3d,
  shelfRoutes, connections, measuredDilution, makingSolutionScene, hardWaterAnalysis and quickAcheRelief: 124 tests,
  all pass.
- `scripts/practice3d/coverage.mts` regenerated the plan's `reference/COVERAGE.md`; the "metal-colorimetry" pack has
  left its list of candidate packs.

Not run, under the repository's validation policy: the full Vitest suite, Playwright and any browser look at the
experiment.

`shelfRoutes.test.ts` also needed a line for pack 7: Quick Ache Relief's shelf is dealt longest first, as the fruit
juice titration's is (C26). That was pack 7's own experiment, not brass, and is committed on its own.

## Known limits and follow-ups

- **Cylinders, not pipettes.** The 2D lab measures the standards with 10 mL graduated pipettes; the 3D parts use the
  10 mL graduated cylinder, as the micromolar dilution part already did. There is no pipette model that holds a
  measured volume.
- **No wavelength scan and no colour comparison.** The 2D lab offers a scan to find the best wavelength and a visual
  method that compares colour depth by eye. The 3D experiment proposes and approves 635 nm and reads at it; the scan
  and the visual method are left out (C50).
- **No 50 mL of water before the transfer, and no watch glass.** In the 2D lab the digest is diluted with about
  50 mL of water and the beaker covered with a watch glass while it dissolves. Here the digest goes straight into the
  flask and is made up there, which gives the same 100 mL; nothing is covered.
- **The student does the teacher's hood steps.** In the 2D lab the teacher adds the acid in the hood; here the
  student does, after the hood step and the acid approval.
- **No brown gas.** The nitrogen dioxide that comes off is in the student's observation only, not drawn.
- **The transfer part uses the brass atom.** The pour into the flask carries the brass technique's atom, the only
  atom for pouring a whole solution into a volumetric flask. Its text names no brass, but a teacher reading atoms
  would see it (C47).
- **The solution is the "Brass digest".** The runtime tracks it by that name and holds the 1.5 g as dissolved brass,
  not as copper(II) nitrate; the readings come from the experiment's prepared values, as in the other absorbance
  experiments, not from the copper in the tube.
- **Not looked at in a browser.**

## Changed 2026-11-27: H7 of the fidelity review of S00–S20

Taken under Emil's words of 2026-11-27, "Go with your recommendations and ask if only you can't decide confidently"
(recorded in `DECISIONS.md`). The limits above that say otherwise are superseded by this section.

- **The teacher dissolves the brass.** The Dissolve a Metal in Acid part is gone from the experiment, and with it the
  15.8 M nitric acid bottle, its 25 mL cylinder, the stirring rod and the acid-volume setting. The student weighs the
  brass and works out the acid the teacher needs; the teacher's step ("Your teacher dissolves the brass") is an
  approval. The digestion beaker starts on the bench with the teacher's digest, diluted with 50 mL of water as in the
  2D technique: 56 mL holding 1.05 g of copper, the same contents Rinse a Solution into a Volumetric Flask has on its
  own practice bench. The safety note, the hazards and the hood step now say only the teacher handles the
  concentrated acid. Left as it is: the weighed brass stays in its boat on the bench, since no part hands it to the
  teacher.
- **Standards a 10 mL cylinder can measure.** The parts library has no graduated pipette or burette that delivers a
  measured volume into a test tube, so the standards are 8.0, 6.0, 4.0 and 2.0 mL of the 0.400 M standard made up to
  10.0 mL: 0.320, 0.240, 0.160 and 0.0800 M, on the cylinder's 0.2 mL lines. The old series (0.625, 1.25, 2.50 and
  5.00 mL) could not be measured with it. The ids follow the concentrations (`standard-0320`, `read-0320` and so on).
- **Where the numbers come from.** The first readings (0.055, 0.110, 0.222, 0.442 and 0.887 for the standards, 0.366
  for the unknown) are from Emil's copper-in-brass app (C50). Neither that app nor the 2D lab's files
  (`public/labs/brass-colorimetry.json`, `public/techniques/brass-spectrophotometry.json`) hold them in this
  repository, so they stay unsourced here. The new standards' readings are worked out from the line through those
  first readings (slope 2.21823 per M, intercept -0.000625) and rounded to 0.001: 0.177, 0.354, 0.532, 0.709 and
  0.887. The line through them has slope 2.21875, intercept -0.0007
  and R squared 0.999999, and gives 0.165273 M, 1.05025 g and 70.0164% copper. That a slope of about 2.2 per M fits
  copper(II) at 635 nm, on the side of a band whose molar absorptivity is about 12 per M per cm near 800 nm, is an
  inference, not a sourced value.
- **The wavelength stays 635 nm, with a note.** At about 800 nm, copper(II)'s maximum, the 0.400 M standard would read
  near 4.8, far above what the photometer can read well, so moving there would mean diluting every standard and the
  unknown. The proposal step and the wavelength setting's help now say so.
- Composed with the parts library (no play): no warnings, 120 steps. `brassColorimetry.test.ts` expects 120 steps and
  the new results; written, not run.
