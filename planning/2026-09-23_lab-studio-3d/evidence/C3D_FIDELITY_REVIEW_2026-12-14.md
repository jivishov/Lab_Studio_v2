# Fidelity review of 2026-12-14: what was fixed

A fidelity review of the day's thirteen package pull requests (#1 to #13 into `claude/lab-studio-3d`) found sixteen
issues, F1 to F16. Emil asked for every issue to be fixed in one consolidated version. This note records that version.

- **Branch:** `claude/c3d-growth-integration`, made from `origin/claude/lab-studio-3d` at `70ebb37`.
- **Merges:** the thirteen package branches in this order: #1 (fast-forward to `90a01e1`), #2, #4, #3, #5, #6, #7,
  #10, #11, #13, #12, #8, #9. The last merge is `3279ace`. No generated file was merged by hand.
- **Fixes:** one commit per issue, or per tightly linked pair, after the merges. Each message starts `[fix F<n>]`.
- **The package branches are unchanged.** They stay open as the review record; this branch replaces them for merging.
- **Not touched:** 2D files (`src/player`, `src/studio`, `src/styles/app.css`, `public/techniques`, `public/labs`) and
  shared code (`src/runtime`, `src/domain`, `src/equipment`). `git diff --name-only 3279ace HEAD` lists none of them.

## Checks

Under the repository's validation policy, only the checks below were run. Unless an issue says otherwise, they ran on
the last fix commit, `3652bc3`.

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | exit 0 |
| `npm run practice3d:check` | exit 0: every generated file is current |
| `npm run c3d:check` | 29 of 29 experiments complete (exit 0) |
| `npm run c3d:check -- --parts` | 377 ok, 8 FAIL (exit 1). See note 1. |
| `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts` | 4 passed; no fingerprint changed (the golden file was already current) |
| `npm run registries:check`, `npm run capabilities:check` | exit 0, exit 0 |
| `python tools/blender/validate_equipment3d.py --pack <n>`, packs 1 to 9 | PASS, 0 failures in every pack |
| `npx vitest run` on the seventeen listed files | 16 files passed, 1 failed; 299 of 300 tests passed. See note 2. |

The seventeen files are acceptance, catalogue, connections, experimentDocument, goldenLabs, home, lab3d, library,
milestoneB, shelfRoutes, share, formula, chemistry, teacherNotes, experimentEdits, specialise and autoPlayActions. Of
them, only acceptance.test.ts and the golden file were changed by the fixes. No other test was run, and nothing was
looked at in a browser.

**Note 1: the parts check.** The 8 failures are exactly the base's 8: the 10 mL and 25 mL graduated-cylinder offers
of Transfer Liquid, Measure Liquid Volume, the indicator and pH-curve titrations, the calorimeter calibration and the
temperature change. The counts were:
- base `70ebb37`: 337 ok;
- merged `3279ace`: 379 ok;
- now: 377 ok.

The two ok rows that went are the weighed-standard water job's rubbing-alcohol and unknown-acid bottles, which F5
removes on purpose.

**Note 2: shelfRoutes.test.ts, a new finding (N1 below).** It fails "covers the seven practice versions, the four 2D
techniques that open in 3D, and the four first labs". It expected four 2D techniques that open in 3D and found six:
`beers-law-calibration` and `titration-curve-analysis` are new.
- **Cause:** PR #9's models. The `data-collection-interface` model, and for the titration-curve analysis also
  `unknown-acid-bottle`, were the last missing models. A scratch check of `describeTechnique` shows both as `no3d`
  on the base, and now as `setup` and `ready`.
- **Not caused by the fixes:** the test passes on the base (17 of 17). PR #9's own evidence ran the catalogue,
  connections, acceptance and goldenLabs tests, not this one.
- **Not fixed here.** The test's guard is right to fail: a technique that opens in 3D needs a play. Writing the two
  plays is not simple. `beers-law-calibration` has five settings with no default: three measurement ids, a
  wavelength and a notebook tag, which a host lab supplies. It still has the two cuvette defects that `DECISIONS.md`
  D4 exception 6 left for later. Its content is a 2D technique, which this work may not edit.

## The issues

The "Golden" line names every fingerprint in `src/studio3d/__tests__/golden/labs.json` that the fix changed, and why.
- An `sha256` change means the composed definition changed (its text, labels or settings).
- An `endState` change means the notebook, measurements, calculations or contents at the end changed.

Every `endState` change below was checked with a scratch test (since deleted). It compared the old and new end states
entry by entry. Each change was only the notebook copy of the changed text, except F11, which adds a marked
calculation.

### F1. Step text named the wrong reagent or stock

**What was wrong.** A part's own item names leaked into an experiment whenever the bench item was of the part's own
kind (`documentChoices` in `src/studio3d/experiment/compose.ts`). The review found this in the Equilibrium Rainbow
Display and Le Chatelier. Composing the node and action texts of all 29 shipped experiments found eleven
experiments that named an item not on their bench:
- the two equilibrium labs: "the 0.10 M HCl" and "the bromothymol blue stock" for cobalt, iron, NaOH, NaCl and water
  trials;
- the marble statue: the 2 M and 6 M runs said "4 M";
- bonding in unknown solids and Quick Ache: every sample was "the known sample K1";
- Blue #1, brass, and crystal violet calibration and fading: "the 0.0800 M standard";
- the fruit juice: beverage B's trials said "beverage A";
- the vinegar: "the unknown acid";
- the hydrate and the sodium hydrogen carbonate: beakers the steps quoted were missing.

A second pass over every word left at its part's default found a case the first check could not catch, because the
wrong name is on the bench. In the limiting reactant and the hard-water analysis, the calcium chloride's steps said
"tap about 2.006 g of sodium carbonate", and the precipitation called the calcium chloride solution "the beaker of
hard-water sample".

**Fix.** Two commits:
- `0729069` gives every equilibrium portion and trial explicit `materials`, as the review suggested. The other
  documents get their own `materials` or `words`. The indicator and pH-curve titration parts take the bottle's name
  as a wording input, so no other experiment changes. The photometer part's unstopper step names the tube by its
  kind. The hydrate and bicarbonate benches carry the beaker labels the steps quote.
  - The acceptance test gains "name only what is on the experiment's bench". Every item a step names must be its
    bench label, its contents, its kind, a chosen material, or one of six listed true names. It fails on the merged
    state and passes now.
- `0b0fa2e` sets `solid = "calcium chloride"` on the two chloride parts, and `sample = "calcium chloride solution"`
  on the precipitation, in both experiments.

The review's alternative, changing `documentChoices` for every experiment, was not used. It is systemic, and it would
move fingerprints that no fault requires.

**Checks.** c3d:check (29 of 29), the acceptance test, the golden update.

**Golden.**
- `0729069`: `sha256` of the 13 experiments whose text or labels changed:
  - beverage-acidity-titration, blue1-calibration;
  - crystal-violet-calibration, crystal-violet-fading;
  - brass-colorimetry-3d, bonding-unknown-solids-3d;
  - equilibrium-rainbow-display-3d, quick-ache-relief-3d, marble-statue-3d;
  - acetic-acid-in-vinegar, le-chatelier-cobalt-chloride;
  - percent-water-in-a-hydrate, heating-sodium-hydrogen-carbonate.

  No end state changed.
- `0b0fa2e`: `sha256` and `endState` of limiting-reactant-calcium-carbonate and hard-water-analysis-3d. The end
  state differs only in the notebook label "Stir until the calcium chloride dissolves".

### F2 and F4. Classroom values the models ignore, and answers, on the setup page

**What was wrong.** The setup page is on the student route and has no teacher-only field. It invited values the
models ignore, so wrong numbers were marked right: KHP, magnesium, the limiting reactant's masses, and the hydrate's
and bicarbonate's sample and residue. Some help sentences promised behaviour that does not happen (KHP "molarity
too", Mg "80.5 mL", the marble statue's "0.4 g"). The hydrate's and bicarbonate's residues on that page are the
answers (F4).

**Fix.** Two commits:
- `c833add` removes each such field from setup and writes its default into the part's values, so the value is fixed
  and no student sees it. The defaults the review named are kept:
  - KHP 0.5106 g;
  - Mg 0.0400 g;
  - Na2CO3 2.037 g and CaCl2 2.006 g, with the practice reagent 19 mL and the precipitate 1.71 g;
  - hydrate 2.000 g to 1.2785 g, and its setup rules dropped;
  - NaHCO3 2.000 g to 1.2617 g, and its setup rules dropped.

  The same check found more values to fix:
  - marble 0.29 g;
  - heat-carbonate-replicates 2.000 g to 1.557 g;
  - Quick Ache 0.25 g and 0.0125 g;
  - the hard-water analysis's carbonate, chloride, practice values, sample volume and precipitates;
  - brass 1.5 g and 635 nm;
  - the hand warmer's calorimeter constant, 25 J/°C. Its field was labelled "The cup's true heat capacity", which is
    the calibration's answer.
  - weigh-make-dilute 1.06 g and 0.100 M.

  Two ranges were narrowed so that every allowed value is one the chemistry supports: Quick Ache's wash at most
  40 mL and acid at least 9 mL, and the hard-water sample reagent at least 12 mL. The vinegar aliquot's help no
  longer names the endpoint. The false help sentences went with their fields.
- `321d0ba` drops the same false sentences from two design drafts: the molar volume draft's 80.5 mL and the KHP
  draft's "molarity too".

**Checks.** c3d:check (29 of 29), practice3d:check, the golden update, `compose-check` on `plan/designs/`
(0 problems).

**Golden.** None changed: every default is the same, only where it lives moved.

### F3. No teacher notes for the seven new experiments

**What was wrong.** The teacher-notes test failed once the branches were combined: seven of the 29 experiments had
no note.

**Fix.** `3652bc3` writes the seven notes in the existing form, after F2, so they describe the fixed values. Each
draws only on the repository, and each `leftOut` item comes from a file in its `sources`:
- the design note in `plan/designs`;
- the S24 build evidence;
- the experiment's document or part.

Two existing notes that F2 made false are corrected, and each now cites its experiment document. The hand warmer's
cup heat capacity is no longer a classroom value. The weigh-make-dilute stock is the planned 0.100 M. The "about" text
names the new kinds of source.

**Checks.** teacherNotes.test.tsx, 9 of 9 passed.

**Golden.** None changed.

### F5. The KHP water job offered bottles with the wrong contents printed on them

**What was wrong.** After PR #9's models were merged, the water job of "Standardize a Titrant against a Weighed Solid"
offered the rubbing-alcohol and unknown-acid bottles.

**Fix.** `8cbffa2` adds `...printedLabels("rubbing-alcohol-bottle", "unknown-acid-bottle")` to the WATER job's
excludes in `weighedStandardTitration.mjs`. The catalogue was rebuilt with `practice3d:build`. The acceptance test's
pinned pairings for the part now include the 2 L distilled-water bottle, a correct offer.

**Checks.** c3d:check `--parts`: the two offers are gone and nothing else changed (note 1). The acceptance test passes.

**Golden.** None changed: the shipped bench is unchanged.

### F6. The KHP endpoint followed the measured water

**What was wrong.** The runtime's endpoint is the model's molarity times the measured aliquot, which here is the water
the KHP is dissolved in. With a 0.5 mL tolerance, 29.5 mL moved the endpoint to 24.59 mL. The molarity then marked
right was 0.1017 M for a 0.1000 M base.

**Fix.** `3be7f94` sets the water's tolerance to 0. The step already says "Measure 30 mL", and the endpoint now
follows the weighed KHP alone. A tolerance of 0.1 mL would still have left a 0.33 % shift. Making the endpoint
independent of the water would need a change in `src/runtime`, which is shared code.

**Checks.** c3d:check (KHP completes in 634 steps), the golden update.

**Golden.** `sha256` of standardize-naoh-with-khp: the action's tolerance changed. The end state is unchanged.

### F7. The final gas volume is never checked. NOT FIXED.

**What was wrong.** In the molar volume experiment, `read-final-volume` is a free typed reading. The molar volume
calculation marks the arithmetic on whatever the student typed.

**Why it is not fixed.** No 3D-owned mechanism can check it:
- A `record` action does not compare a typed value with a recorded data series.
- A validation rule's `statePath` checks equality only.
- The formula template reads measurements and calculations, not series points.

The only workaround is a formula calculation with the series' last volume copied in as a constant. That would not
read the series, would turn a reading into a calculation, and would change the result's kind. It would hide the gap,
not close it.

**The exact addition needed (shared code, Emil's decision):**
- In `src/runtime/reducer.ts`, in the `record` verb: when `params.sourceDataSeriesId` names a recorded series and
  `params.tolerance` is a number, refuse a supplied value farther than the tolerance from that series' last point's y.
- In `src/domain/validation.ts`: accept `tolerance` on such record actions.
- Then in `scripts/practice3d/parts/gasCollection.mjs`, `read-final-volume`: set the tolerance to 0.5 mL, and
  rebuild.

The molar-volume design note's update already asks for the same small addition. The new teacher note says the reading
is not checked.

**Golden.** None.

### F8 and F9. Le Chatelier's heating notes gave the answer; the cobalt chloride hazard was incomplete

**What was wrong.**
- F8: the hot and cold trials' notes said "Heating (Cooling) the stated endothermic equilibrium…", but the
  experiment never states the heat change, and its last question asks the student to work it out.
- F9: the cobalt chloride safety note named cancer and skin allergy only.

**Fix.** `1494611`:
- **The notes.** Le Chatelier's `cobalt-hot` and `cobalt-cold` notes, and the hot and cool trial parts' defaults, are
  now observation-only: "The colour in the hot water bath is the evidence; the last step asks what it tells you
  about the reaction's heat change." The Equilibrium Rainbow Display keeps "stated endothermic", because its predict
  step does state that the reaction is endothermic.
- **The hazard.** Both experiments now say that cobalt(II) chloride may cause cancer, may damage fertility and is
  suspected of causing genetic damage. It may cause an allergic skin reaction, and asthma or breathing difficulty if
  its dust is breathed in. Students wear gloves whenever they handle it, and tip the solid in gently so no dust
  rises. Gloves are mandatory for cobalt and optional, as the source procedure says, for the other solutions.
  - **Source:** EU CLP Annex VI, cobalt dichloride: H350i, H341, H360F, H317, H334. The S24-build-2 evidence
    already cites the Sigma-Aldrich SDS.
  - **Le Chatelier:** this replaces note 5, which keeps its disposal sentence.
  - **Rainbow display:** this is a new note 5.
- **Not used:** the review's "handle only the teacher-prepared stock". In both experiments the students make the
  stock from the solid. Whether they should is a new question for Emil (below).

**Checks.** c3d:check (Le Chatelier 23 steps, rainbow display 87 steps), the golden update.

**Golden.**
- equilibrium-rainbow-display-3d: `sha256`, from its two safety notes only. It sets its own heating note, so the
  parts' new defaults do not reach it.
- le-chatelier-cobalt-chloride: `sha256` and `endState`. The end state differs only in the two trials' notebook
  notes.

### F10. The KHP retry text pointed to the wrong step

**What was wrong.** A rejected KHP trial said "The trial starts again by filling the burette", but its edge goes back
to the weighing.

**Fix.** `e4c98c6`: in `weighedStandardTitration.mjs` only, the part overrides the reset step's text after it builds
the trial: "The trial starts again by weighing a fresh portion of {{word.solid}}". It throws if the reset step is ever
missing. The shared `titrationSteps.mjs` is unchanged, so no other titration's text or fingerprint moves. This is
safer than a new shared word input, which every titration would carry.

**Checks.** c3d:check, the golden update.

**Golden.** `sha256` of standardize-naoh-with-khp. The end state is unchanged, because the automatic player never
rejects a trial.

### F11. The vinegar shipped without its percent-acidity marking

**What was wrong.** The draft's `acidity` calculation was never copied into the shipped vinegar experiment.
"Percent acidity" was unmarked text.

**Fix.** `3dfabf4` copies in the draft's `result-calculation-3d` part: grams of acetic acid per 100 mL, tolerance
0.01, with 60.05 g/mol. Its source now names `substances.json` and `atomicMasses.json`. A new "compare" group holds
the comparison with the label's 5 % and the clean-up. The model answer gives 5.00 g per 100 mL. The acceptance pin
moves from 824 to 825 steps.

**Checks.** c3d:check (825 steps), the acceptance test, the golden update.

**Golden.** acetic-acid-in-vinegar:
- `sha256`;
- `steps` 104 to 105;
- `completedSteps` 824 to 825;
- `endState`: the new calculation.

### F12. NaOH hazard wording was wrong in both directions

**What was wrong.** The vinegar and KHP experiments called 0.100 M sodium hydroxide "corrosive to the eyes"; at
0.4 % it is an irritant. Two design notes said 1.00 M sodium hydroxide can "irritate skin"; at 4 % it is corrosive.

**Fix.** `2a1dc47`:
- **Vinegar and KHP:** "Sodium hydroxide solution at 0.100 M (about 0.1 M) can irritate the eyes and skin". The
  goggles steps match.
- **The neutralization and Hess's law design notes and drafts:** "Sodium hydroxide at 1.00 M is corrosive: it can
  burn skin and damage eyes". Their goggles steps match.
- The vinegar and KHP design notes and drafts are aligned too.
- **Sources:** CLEAPSS Hazcard 91 (irritant at 0.1 M), and the CLP Annex VI concentration limits for sodium hydroxide
  (Skin Corr. 1B, H314, from 2 % to 5 %).

**Checks.** c3d:check, the golden update, `compose-check` on `plan/designs/` (0 problems).

**Golden.** `sha256` and `endState` of acetic-acid-in-vinegar and standardize-naoh-with-khp. Each end state differs
only in the notebook copy of the goggles step.

### F13. The batch 2 drafts did not compose with the library's words

**What was wrong.** The README said all six drafts compose, but the magnesium oxide and sand/salt/iron drafts used
words outside the library's vocabulary. The density and neutralization drafts had no topic, minutes or level.

**Fix.** `2a4e8c1`:
- **Magnesium oxide:** "Stoichiometry and gravimetry", level "Introductory".
- **Sand, salt and iron:** level "Introductory". Its topic was already "Separation".
- **Density:** "Measurement", 5 minutes, "Introductory".
- **Neutralization:** "Thermochemistry", 15 minutes, "Introductory".
- **The levels** follow the drafts' audience, "Introductory chemistry students".
- **The new minutes** are the S22 rule applied to the 12 and 38 steps those drafts compose to today.
- **The README** now says "When written, all six drafts composed…". A dated update says what changed, and that the
  other drafts' minutes (magnesium oxide 50, sand/salt/iron 60, Hess 60) are the designers' estimates.

**Checks.** `compose-check` on `plan/designs/`: all 12 drafts, 0 problems.

**Golden.** None: drafts are not shipped.

### F14. Minutes did not follow the library's own estimate

**What was wrong.** The new experiments' minutes did not follow the S22-library method, which allows about 20 s per
different step and 3 s per repeat, rounded up to the next 5 minutes. A scratch count with this method reproduces all
22 of S22's own table values.

**Fix.** `762e58b` recomputes them by that method:

| Experiment | Steps (different) | Minutes |
|---|---|---|
| Limiting reactant | 97 (97) | 60 to 35 |
| Acetic acid in vinegar | 825 (93) | 70, unchanged |
| KHP standardization | 634 (118) | 75 to 70 |
| Molar volume of hydrogen | 21 (21) | 30 to 10 |
| Le Chatelier | 23 (23) | 40 to 10 |
| Percent water in a hydrate | 41 (41) | 45 to 15 |
| Heating sodium hydrogen carbonate | 41 (41) | 45 to 15 |

**Checks.** practice3d:check, the golden update.

**Golden.** None: minutes are left out of the fingerprint.

### F15. The molar volume model answer quoted the wrong volume

**What was wrong.** The model answer said "40.2 mL", but the model's series peaks at 40.26 mL, and the help says
40.3 mL.

**Fix.** `575cdb1` writes "so 40.3 mL of hydrogen was read as 40 mL". Both values round to the 40 mL the reading takes.

**Checks.** c3d:check, the golden update.

**Golden.** `endState` of molar-volume-of-hydrogen: the model answer is in the notebook. The `sha256` is unchanged.

### F16. Text merge conflicts

**What was wrong.** Merging in the requested order conflicts in text files. `git show --remerge-diff` on the merges
shows these resolutions:
- `plan/designs/README.md` at #7 (`4e84f76`) and #11 (`03213a8`). The review also expected conflicts at #10 and
  #13; here those merged cleanly.
- `plan/BOARD.md` at #10 (`628d0d2`), #13 (`c9086fa`) and #9 (`3279ace`).
- `public/techniques-3d/catalogue.json` at #9 (`3279ace`).

**Fix.** Resolved in the merges themselves:
- the README's batch tables and the board's rows keep both sides;
- `catalogue.json` and `BOARD.md` were regenerated, not merged by hand.

`practice3d:check` shows every generated file current.

**Golden.** None.

## New findings

- **N1: two more 2D techniques open in 3D since PR #9 (note 2).** The 3D home now offers Beer's Law Calibration
  (with teacher setup) and Titration Curve Analysis. shelfRoutes.test.ts fails until each has a play, or is held off
  the 3D home. Beer's Law Calibration may not be completable in 3D: its settings have no defaults and its cuvette
  defects are open (D4 exception 6). Its content is 2D, outside this work.
- **N2: the base demos' setup pages.** `hard-water-demo` and `intro-filtration-demo` still show "precipitateMassG
  (the model's value)" on their setup pages. This predates the day's work, and their fingerprints are pinned from
  S00, so it was left alone.
- **N3: the board's unknown State.** `BOARD.md` reports "unknown State" for `status/S24-build-1.md`, `-2` and `-3`
  ("done, waiting for Emil's review"). The status files are the packages' record, so they were not changed.

## For Emil

1. **F7: the `record` check against a series**, in `src/runtime/reducer.ts` and `src/domain/validation.ts`, as
   written above. Until then the final gas reading is unchecked.
2. **F9: should students make the cobalt(II) chloride stock from the solid?** Both experiments have them do it now.
   The note now warns about the dust and requires gloves. The review suggested a teacher-prepared stock instead,
   which would change the steps.
3. **N1:** write plays for the two 2D techniques now open in 3D (Beer's Law Calibration also needs its 2D content
   fixed), or keep them off the 3D home.
4. **N2:** take the precipitate mass off the two base demos' setup pages, which would move their S00 fingerprints.
5. **The marble statue's acid volume** is still a classroom value. The model ignores it, but no answer depends on
   it, because the acid is in excess.
6. **The vinegar aliquot** stays a classroom value (3 to 5 mL). The runtime honours it: the endpoint follows the
   measured vinegar.
7. **The draft minutes** for magnesium oxide, sand/salt/iron and Hess's law are designers' estimates, to recompute
   when those drafts compose to their final steps.
8. **The shared-code questions from PR #1's body** are unchanged: G4, G11, the two heating settings, the wave 5
   runtime additions, and S12 1 and S12 4.
