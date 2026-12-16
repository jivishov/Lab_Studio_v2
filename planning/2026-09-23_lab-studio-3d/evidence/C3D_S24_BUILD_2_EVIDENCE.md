# S24-build-2 evidence: KHP, the molar volume of hydrogen, Le Chatelier, and the limiting reactant's percent yield

Written 2026-12-14 by the cloud session on branch `claude/c3d-s24-build-2`. The branch starts from
`claude/c3d-s24-parts-1` (#7) with `claude/c3d-s24-build-1` (#5), `claude/c3d-s24-designs-2` (#6) and
`claude/charming-goldberg-z0j7tc` merged in. The one merge conflict was `plan/designs/README.md`, where #7 and #6
each added a section; both are kept.

## What was built

Three experiments from design batches 1 and 2, by the wave 1 recipe S24-build-1 used, and one change to an
experiment #5 ships:

| Experiment | Topic | Minutes | Level | Steps | Findings |
|---|---|---|---|---|---|
| Standardize Sodium Hydroxide with KHP | Acids and bases | 75 | Standard | 634 | 18, branches not taken |
| Molar Volume of Hydrogen | Stoichiometry and gravimetry | 30 | Standard | 21 | none |
| Le Chatelier's Principle with Cobalt Chloride | Equilibrium | 40 | Standard | 20 | 4, known gap M14 |
| Limiting Reactant (changed) | as before | 60 | Standard | 97 (was 96) | 1, known gap M14 |

What changed from each draft, and why:

- **KHP.** The description still said "Draft: only the weighing, dissolving and burette steps compose today"; it now
  says what the experiment does (three trials, a molarity after each, the mean). The setup help divided by 0.050 L,
  but the draft now dissolves the KHP in 30 mL; it says 0.030 L. The titration model's source line claimed the CRC
  Handbook's 5.41 for the hydrogen phthalate pKa; it now names the source a web search found and says the value is
  unchecked (see "Values").
- **Molar volume.** The magnesium jar's look was `metal-ribbon`, which is not in the visual-state registry
  (`src/equipment/visualStateRegistry.json`, shared code). It is now `solid`, the registry's generic grey massive
  solid. One model answer for the free-text comparison; without it the automatic player stopped at that step.
- **Le Chatelier.** The draft's level, "general chemistry", is not one of the library's levels (Introductory,
  Standard, Advanced); Standard, since it is three short qualitative trials (the full rainbow display is Advanced).
  Safety note 5 said "Cobalt compounds are toxic" from memory; it now says cobalt(II) chloride may cause cancer and an
  allergic skin reaction, as supplier safety data sheets for the hexahydrate do (Sigma-Aldrich 202185 and C8661,
  Harper College's copy: H317, H341, H350, H360). Model answers for the written steps.
- **Limiting reactant.** Taken from its updated draft: Calculate from Earlier Results marks the percent yield within
  0.5 percentage points (a tolerance proposed by S24-parts-1, not sourced); the reason it is below 100% stays written.
  The shipped file's reworded setup help (no repository path) is kept. The "results" group, which no longer holds
  the percent yield, is renamed "Theoretical yield and the limiting reactant". **Its fingerprint changes** (96 to 97
  steps, new hashes). #5 is not merged, so no merged shipped file changes.

The vinegar draft also gained a G1 calculation in #7 (grams per 100 mL); it was not in this package and is not
shipped here.

## Chemistry added (`src/studio3d/chemistry/`)

- **Atomic masses**, IUPAC 2007 (Wieser and Berglund, Pure Appl. Chem. 81, 2131-2156, 2009; the table's existing
  source): hydrogen 1.00794(7), magnesium 24.3050(6), potassium 39.0983(1). The table's own page could not be opened
  from the cloud session; a web search returned the three figures from copies of that table.
- **Substances**, each worked out from those masses, as the table's rule says: potassium hydrogen phthalate
  204.2212, sodium hydroxide 39.9971, potassium sodium phthalate 226.2030, water 18.0153, magnesium 24.3050,
  hydrogen chloride 36.4609, magnesium chloride 95.2110, hydrogen 2.0159, acetic acid 60.0520 g/mol. Acetic acid's
  60.05 g/mol, which #5's vinegar shows and S24-build-1 left unchecked, now follows from the table.
- **Reactions:** KHC8H4O4 + NaOH → KNaC8H4O4 + H2O (Truman State CHEM 222 and Mercer CHM 111 lab manuals) and
  Mg + 2 HCl → MgCl2 + H2 (University of Colorado Boulder lecture demonstration S115). Both pages were found by web
  search; neither could be opened from the cloud session, so each equation was checked against the search's summary.
  Neither experiment plays from these rules (each plays from its own titration or gas model); they record the ratios
  the experiments' formulas use.
- `SubstanceState` gains `"liquid"`, for the water the neutralization makes. The chemistry test keeps its
  precipitation checks to the two precipitations, and adds a test that settles each new reaction and conserves every
  element.

## Commands, as run

All from the repository folder, with `export PATH=/opt/node24/bin:$PATH` (Node 24.22.3).

```
npm install                       # no lockfile; package-lock.json is not committed
npm run practice3d:build          # after each experiment
npm run c3d:check                 # exit 0 after each
UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts
npx tsc -p tsconfig.app.json --noEmit                       # clean
npm run practice3d:check                                    # exit 0
npm run registries:check; npm run capabilities:check        # current
npx vitest run --config vite.config.ts src/studio3d/__tests__/{acceptance,catalogue,connections,experimentDocument,goldenLabs,home,lab3d,library,milestoneB,shelfRoutes,share,formula,chemistry}.test.ts
                                                            # 13 files, 226 tests, all pass
VITE_STUDIO_3D_V1=true npx vite --host 127.0.0.1 --port 5182 --strictPort
node planning/2026-09-23_lab-studio-3d/plan/tools/look.cjs <scratch> standardize-naoh-with-khp molar-volume-of-hydrogen le-chatelier-cobalt-chloride limiting-reactant-calcium-carbonate
```

Fingerprints: three entries added to `golden/labs.json`, and the limiting reactant's changed. No other entry changed.

On the base, `lab3d.test.ts` and `shelfRoutes.test.ts` failed: #7 added three parts and did not run those files. Their
pinned lists (the twins in order, the parts allowed out of the practice list, the shelves that start empty) now
include the three parts. No other test changed except `acceptance.test.ts` (four entries) and `chemistry.test.ts`.

No file changed in `src/runtime`, `src/domain`, `src/equipment`, `src/player`, `src/studio`, `src/styles/app.css`,
`public/techniques` or `public/labs`.

## The automatic player's findings

- KHP: 18 unchecked-path, six branches ("Inspect the liquid-filled tip", "Decide whether to continue, accept, or
  restart") and twelve unreached steps (discarding a rejected trial), per trial, as in the shipped vinegar.
- Le Chatelier: four "appears" at "Pour a small portion of the stock into the test tube": 2 g of solid copied into
  each tube. This is the runtime's known transfer gap (M14, `KNOWN_GAPS`); the shipped Equilibrium Rainbow Display
  shows the same four, from the same parts. Fixing it is shared runtime code.
- Limiting reactant: one "appears" at the dropping pipette, the same known gap, as before.
- Every other shipped experiment prints the same line as on the base.

## Browser look

Playwright's preinstalled Chromium at 1536 by 864, software rendering. Text and layout only. No page or console
errors.

- **KHP:** "10 parts, 130 steps"; the description reads as the new one; the setup page shows the one classroom value
  with its corrected help; the bench draws with the balance, ring stand, pH meter and the glassware on the shelf; the
  step card reads "Part 1 of 10 · Safety first · Step 1 of 130", "Put on goggles".
- **Molar volume:** "5 parts, 21 steps", Part 4 "Work out the molar volume", Part 5 "Compare and clean up"; one
  classroom value; the bench draws with the balance and the gas syringe on its stand.
- **Le Chatelier:** "8 parts, 20 steps"; the parts in the draft's order (water, chloride, then the hot bath); no setup
  page; the step card shows the safety choice.
- **Limiting reactant:** "11 parts, 97 steps". Its long title in the top bar reaches the left edge of the intro card
  at 1536 px wide; it did so before this change, and is not changed here.

## Values and their sources

- KHP 204.22 g/mol, magnesium 24.305 g/mol: the table above.
- 24.47 L/mol in "Compare with the ideal gas": R = 8.314462618 J/(mol·K) (exact in the 2019 SI) × 298.15 K ÷ 101.325
  kPa = 24.465 L/mol.
- **Unchecked:** the hydrogen phthalate ion's pKa 5.41 (Ka 3.89 × 10⁻⁶). A web search traces 5.41 to Hamer and Acree
  (1945), as the OECD SIDS report on phthalic anhydride cites it; a listing of the CRC Handbook's table gives 5.43.
  Neither was read at first hand. It sets the pH the meter shows, not any marked answer.
- **No source:** the molar volume model's rate (the marble model's constant, doubled), as its design note says.

## Not run

The whole test suite, any other test file, and full browser playthroughs (gate G1), under the repository's
validation policy.
