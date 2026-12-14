# Composable 3D, package S24-parts-2: parts for the second design batch's gaps

Built 2026-12-14 by a cloud session on branch `claude/c3d-s24-parts-2`, from `6cf436a` (`claude/c3d-s24-parts-1`
with `claude/c3d-s24-designs-2` and `claude/charming-goldberg-z0j7tc` merged in; one conflict, in
`plan/designs/README.md`, kept both sides). Nothing was merged or deployed.

The second design batch (`plan/designs/README.md`, "Batch 2") gave this package three gaps the parts library could
close, G6, G9 and G8, and one to write up only, G11. Three new parts and one new wording input were built, each from
an existing part's code without changing that part's files, as S24-parts-1 did. No experiment ships here: a build
package ships them from the updated drafts.

## What was built

**G6, Heat a Solid to Constant Mass** (`heat-to-constant-mass`, preset `heat-to-constant-mass-3d`). The heating part,
Heat and Reweigh a Carbonate Mixture, had no wording inputs, so its steps always said "the mixture", and its
calculation was the carbonate template, which writes a sodium hydrogen carbonate and sodium carbonate composition into
the notebook. `thermalDecomposition.mjs` is now a factory that makes both parts. In the general one:

- the experiment's bench holds the solid (as it already did for the carbonate part's experiments);
- a wording input, `solid`, names it in the steps ("Tap the hydrate into the crucible", "Heat the hydrate");
- a second, `product`, names what the heating leaves, passed to the runtime's existing `productLabel` setting on the
  heating step (`src/runtime/reducer.ts`, `heat-crucible`), which the carbonate part never set;
- there is no calculation. The part hands on its four weighings (empty crucible, loaded, after the first heating, at
  constant mass), and the experiment works its answer out with Calculate from Earlier Results (G1), with whatever
  formula its question needs.

Played alone, its defaults are the carbonate part's mixture and numbers, so it needs no new number. The carbonate
part's two files (`thermal-decomposition-mass-loss-practice.json`, `thermal-decomposition-mass-loss-3d.json`) are byte
for byte as they were.

**G9, the dissolving calorimetry part names its liquid.** Measure a Temperature Change on Dissolving
(`temperature-change-3d`) gains a wording input, `liquid`, "water" by default, used in the steps that named the water
("Measure the hydrochloric acid", "Heat the hydrochloric acid and cup took in"), and the bottle the cylinder is filled
from is named by its own label (`{{item.water-bottle-1}}`, so "Pour 0.500 M hydrochloric acid into the cylinder").
The shared calorimetry helpers (`calorimetrySteps.mjs`) take an optional liquid name; the calibration part passes
none. With the defaults, the part's two files and the shipped hand warmer are byte for byte as they were; only the
part's catalogue entry gains the input and its templates. This is the one change here to an existing part's sheet
rather than a new part: the design asked for the same part to name its liquid, and the default keeps everything that
ships unchanged.

**G8, Cool an Equilibrium Mixture** (`cool-trial-3d`). First the check the package asked for: no catalogue item or 3D
model is an ice bath or a cold bath, and none is needed. The hot bath is not an item either: Heat an Equilibrium
Mixture's bath, and the shipped rainbow display's "Teacher-configured hot-water bath", are 250 mL beakers of hot water.
The shipped 2D Equilibrium Rainbow Inquiry has its ice bath the same way, a 250 mL beaker labelled "Ice-water bath"
holding 180 mL (`public/techniques/equilibrium-rainbow-inquiry.json`). So the cold bath is a 250 mL beaker, which has a
model, and nothing goes to wave 5 as a new item.

The part is the hot trial's three steps (the thermometer by the bath, a portion into a test tube, the tube in the
bath) with the bath named by a wording input, `bath` ("ice-water bath" by default), and pink as the default colour.
`equilibriumSteps.mjs` gains `coolInBath`, and `placeThermometer` takes the bath's item; `heat-trial-3d.json` is
unchanged. As for the hot bath, the runtime's stress takes the colour from the part's settings and sets no
temperature. The notebook line turns the hot trial's round: "Cooling the stated endothermic equilibrium qualitatively
favors the pink hydrated cobalt complex".

## What was not built

- **G11, a blue crystalline solid look**, is data in the shared visual-state registry (`src/equipment/`), so it is
  written up for Emil: `plan/designs/gap-blue-solid-look.md`. The same note checks that the heated residue's look
  (`heated-residue`) is already near white, and asks about a tint that would tell G8's ice-water bath from the hot one
  (today both draw as clear water).
- **What a heated solid leaves, in the crucible's record.** Found while building G6: the runtime's heating writes
  "sodium carbonate" into any residue's hidden list of contents and keeps the original solid there too (for the
  hydrate: 2 g of the pentahydrate and 1.2785 g of sodium carbonate). Students do not see that list and the automatic
  player raises nothing, but the record is false for any solid but the carbonate. It is runtime code, so it is written
  up as an addition (two optional settings on the heating step): `plan/designs/gap-heated-residue-contents.md`.

## The drafts, as they now stand

Each affected note has an "Update (S24-parts-2)" paragraph, and the designs README has one for batch 2. The drafts
were played by the automatic player with a scratch script (not committed) that composes a draft the way the build
composes the shipped experiments, builds it as `loadLab3D` does with the setup page's first values, and plays it with
`checkExperiment`, giving a stock answer to any free-text step that has no model answer.

| Draft | What changed | compose-check | Played |
|---|---|---|---|
| Percent water in a hydrate | G6 heats the "hydrate"; two G1 parts mark the percent of water (tolerance 0.1 %) and the waters per formula unit (0.05) | 0 problems | finishes, 41 steps: 36.08 %, ratio 5.00 |
| Heating sodium hydrogen carbonate | G6 heats the "sodium hydrogen carbonate", product labelled "White solid left after heating"; G1 marks the percent left (0.1 %) | 0 problems | finishes, 41 steps: 63.08 % |
| Hess's law with sodium hydroxide | reaction 2 reads "hydrochloric acid" (G9) | 0 problems | plays to the reaction 3 placeholder (G4), 66 steps, as expected |
| Le Chatelier with cobalt chloride | the cold trial after the hot one: an ice-water bath and a fifth test tube; the prediction, the bath step and the heat-direction question name cooling | 0 problems | finishes, 23 steps; 5 warnings, the runtime's known accounting gap (M14) at each portion, as in the shipped rainbow display |

All four drafts' `topic` and `level` were changed to the library's words, fixed by S22-library after batch 2 was
written ("Stoichiometry" to "Stoichiometry and gravimetry"; "introductory" to "Introductory"; "general chemistry" to
"Standard", the level the shipped "General chemistry students" experiment has). Without that, compose-check refused
all four. The two batch 2 drafts not touched here (magnesium oxide, sand, salt and iron) still fail on those fields
only. The hydrate and baking soda drafts gained model answers for their free-text steps.

## Things a build package or Emil should know

- **The waters per formula unit use 159.61 g/mol for CuSO4**, which rests on copper 63.546 cited from memory (the
  hydrate note's decision 4). The G1 constant says so in its source line.
- **Three tolerances are proposals with no source**: 0.1 % on the percent of water and on the percent left (the
  designs' own proposals), and 0.05 on the water ratio. Each is wider than the 0.0001 g weighings allow.
- **The Le Chatelier draft now has a trial S24-build-2 does not ship.** That package builds the experiment from the
  draft without the cold trial, as decided; if it merges first, a later build adds the trial from this draft.
- **G9's heat is still water's**: 1.00 g/mL and 4.184 J/(g·°C) for hydrochloric acid, as the Hess note already says.
  The step's words show it ("the hydrochloric acid's mass, 1.00 g per mL").
- **G6's general part has no practice experiment of its own**: played alone it is the carbonate mixture, words and all
  ("carbonate mixture", "Sodium carbonate residue").

## Checks (B1)

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): clean.
- `npm run practice3d:build`, then `npm run practice3d:check`: exit 0. The only new or changed generated files are the
  three new technique files (`heat-to-constant-mass-practice.json`, `heat-to-constant-mass-3d.json`,
  `cool-trial-3d.json`) and the catalogue. No file under `public/labs-3d` changed.
- `npm run c3d:check`: exit 0; its output is the same, line for line, as on the base commit, so all 22 shipped
  experiments keep their verdicts.
- `npm run c3d:check -- --parts`: the new parts complete, Heat a Solid to Constant Mass with every kind its jobs offer
  (35 steps) and Cool an Equilibrium Mixture (3 steps); every other line is as on the base commit, including its exit
  code 1, from failing lines that were already there (small cylinders in other parts).
- `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts`: passes and writes nothing; no fingerprint changed.
- `npm run registries:check` and `npm run capabilities:check`: current.
- Tests, 9 files, 148 tests, all pass: `catalogue`, `connections`, `experimentDocument`, `goldenLabs`, `acceptance`,
  `formula`, `experimentEdits`, `specialise` and `autoPlayActions`. The pinned lists and counts now include the new
  parts: the generic parts list, the technique count (87), the families in experiment mode, the jobs with a choice
  ({ choice: 125, all: 324 }) and two new acceptance entries.
- `compose-check.mjs` on the whole designs folder: the four drafts here, 0 problems (see above).
- No file changed in `src/runtime`, `src/domain`, `src/equipment`, `src/player`, `src/studio`, `src/styles/app.css`,
  `public/techniques`, `public/labs` or `public/labs-3d` (`git diff --stat 6cf436a` on those paths prints nothing).

Not run: a browser look (no experiment ships here and nothing students see in a shipped experiment changed), the whole
test suite, and the Studio's editor with the new parts and words.
