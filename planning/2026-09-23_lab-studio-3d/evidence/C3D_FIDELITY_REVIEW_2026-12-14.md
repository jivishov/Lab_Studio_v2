# Fidelity review of 2026-12-14: what was fixed

A fidelity review of the day's thirteen package pull requests (#1 to #13 into `claude/lab-studio-3d`) found sixteen
issues, F1 to F16. Emil asked for every issue to be fixed in one consolidated version. This note records that version.

- **Branch:** `claude/c3d-growth-integration`, made from `origin/claude/lab-studio-3d` at `70ebb37`.
- **Merges:** the thirteen package branches in this order: #1 (fast-forward to `90a01e1`), #2, #4, #3, #5, #6, #7,
  #10, #11, #13, #12, #8, #9. The last merge is `3279ace`. No generated file was merged by hand.
- **Fixes:** one commit per issue, or per tightly linked pair, after the merges. Each message starts `[fix F<n>]`.
- **The package branches are unchanged.** They stay open as the review record; this branch replaces them for merging.
- **Not touched:** 2D files (`src/player`, `src/studio`, `src/styles/app.css`, `public/techniques`, `public/labs`) and
  shared code (`src/runtime`, `src/domain`, `src/equipment`). `git diff --name-only 3279ace a87741f` lists none of them.
  (Update 2026-12-15: Emil's answers approved additions to shared code, made after `a87741f`; 2D files are still
  untouched. See the last section.)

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

### F7. The final gas volume is never checked. Fixed on 2026-12-15.

**Update 2026-12-15.** Emil approved the addition below, and it is built as written in `56cf51c`: the record step
refuses a reading farther than 0.5 mL from the series' last point. See "Emil's answers of 2026-12-15" at the end. The
text below is the record of 2026-12-14.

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

- **N1: two more 2D techniques open in 3D since PR #9 (note 2).** *Answered 2026-12-15 (item 3): Beer's Law
  Calibration plays from a 3D version, Titration Curve Analysis is held from 3D, and shelfRoutes.test.ts passes. See
  "Emil's answers of 2026-12-15".* The 3D home now offers Beer's Law Calibration (with teacher setup) and Titration
  Curve Analysis. shelfRoutes.test.ts fails until each has a play, or is held off the 3D home. Beer's Law Calibration
  may not be completable in 3D: its settings have no defaults and its cuvette defects are open (D4 exception 6). Its
  content is 2D, outside this work.
- **N2: the base demos' setup pages.** *Answered 2026-12-15 (item 4): the field is gone, and no fingerprint moved.*
  `hard-water-demo` and `intro-filtration-demo` still show "precipitateMassG (the model's value)" on their setup pages.
  This predates the day's work, and their fingerprints are pinned from S00, so it was left alone.
- **N3: the board's unknown State.** `BOARD.md` reports "unknown State" for `status/S24-build-1.md`, `-2` and `-3`
  ("done, waiting for Emil's review"). The status files are the packages' record, so they were not changed.

## For Emil

*Emil answered items 1 to 4 and 8 on 2026-12-15; see "Emil's answers of 2026-12-15" below. Items 5, 6 and 7 are
unchanged.*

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

## Emil's answers of 2026-12-15

Emil answered the five questions of PR #14's "What you still need to decide" (the numbering below is that list's: 1 F7,
2 the cobalt stock, 3 N1, 4 N2, 5 PR #1's shared-code questions, which are item 8 above). His words:

> "I didn't understand the problem of the F7, so go with your recommendations. For cobalt chloride, it should
> experiments in both experiments, student should use the teacher's stock solution. Number 3, bears low calibration
> and titration curve analysis. If it's possible to fix without fixing the 2D content, go ahead. Make it independent
> from 2d. Items 4 and 5, go with your recommendations."

That is his yes to the shared-code changes below, each as an addition: existing 2D and 3D behaviour is the same unless a
new optional field is set. No 2D content or 2D UI changed: `git diff --name-only a87741f HEAD` lists nothing under
`src/player`, `src/studio`, `src/styles/app.css`, `public/techniques` or `public/labs`. No 2D lab or technique sets any
of the new fields, so none of the new runtime paths can run in 2D.

Every commit message starts `[answers 2026-12-15]`. Every fingerprint named is in
`src/studio3d/__tests__/golden/labs.json`; values are the first eight hex digits.

### 1. F7: the final gas reading is checked

- **Done** in `56cf51c`, as recommended above.
  - `src/runtime/reducer.ts`, the `record` verb: when the action names a recorded series (`sourceDataSeriesId`) and
    gives a number `tolerance`, a supplied value farther than the tolerance from the series' last point is refused
    with the normal error feedback.
  - `src/domain/validation.ts`: with both fields present, the series must be an authored data series and the
    tolerance a non-negative number.
  - `scripts/practice3d/parts/gasCollection.mjs`: 0.5 mL, half the 1 mL reading step. The model's last point is
    40 mL; 41 is refused and 40 accepted.
  - The molar-volume teacher note no longer says the reading is unchecked; the design note has a dated update.
- **Tests:** `src/runtime/__tests__/seriesReadingTolerance.test.ts` (new, 6 tests) and
  `src/studio3d/__tests__/sharedRuntimeAdditions.test.ts` (new).
- **Golden:** molar-volume-of-hydrogen `sha256` c700e902 to 06e1080c (the read action carries the tolerance). The end
  state is unchanged.

### 2. Cobalt chloride: students use the teacher's stock

- **Done** in `438c33a`, with no shared code.
  - In equilibrium-rainbow-display-3d and le-chatelier-cobalt-chloride, students measure from a reagent bottle,
    "Teacher-prepared cobalt-chloride stock", holding 2 g CoCl2·6H2O in 25 mL of 95% ethanol, the same stock the
    removed make-the-stock steps made (the 2D source's numbers). The solid's vial and the weigh and dissolve steps are
    gone.
  - A new 3D-only part, Measure Out a Prepared Stock (`scripts/practice3d/parts/preparedStock.mjs`,
    `prepared-stock-3d`): the measure and pour of Dissolve a Solid for an Equilibrium Mixture, with no solid.
  - Safety notes 1, 3 and 5 and the safety confirmation say students handle cobalt(II) chloride only as the teacher's
    stock, never as the solid, always with gloves. The hazards (H350i, H360F, H341, H317, H334) and the flames-off rule
    for ethanol are kept. The descriptions, model answers, teacher notes, the Le Chatelier design note and its draft
    follow.
  - `0b6759b` (review fixes R1 and R3): the new part no longer offers the 500 mL distilled-water bottle, whose model
    has "Distilled water" written on it, and the Le Chatelier draft's ice-water bath takes the shipped look, so its
    bench matches the shipped one.
- **Golden:**
  - equilibrium-rainbow-display-3d: steps 87 to 85, bench items 35 to 34, `sha256` 7b511f50 to da761a19, `endState`
    1b23e139 to 58df4e14.
  - le-chatelier-cobalt-chloride: steps 23 to 21, bench items 14 to 13, `sha256` ffdba374 to 3787081f, `endState`
    c86917c4 to a8adad3c.
  - Both because the stock-making steps and the solid left the bench. `0b6759b` moved none.

### 3. Beer's Law Calibration and Titration Curve Analysis, independent of 2D

- **Done** in `3ba0a18`, with no 2D content, 2D UI or shared code changed.
  - Beer's Law Calibration plays in 3D from its own 3D version, `beers-law-calibration-practice`
    (`scripts/practice3d/beersLawCalibrationPractice.mjs`, 24 steps, Pack 3). It keeps the 2D steps in order and fixes
    the cuvette defects in the 3D copy: the cuvettes are seated in the spectrophotometer's slot and taken out (D4
    exception 6), filled with a Beral pipette from a beaker (D4 exception 7), and the standard tube is stoppered and
    inverted (D4 exception 11). Its settings have defaults (D4 exception 3): Blue #1's 4 mL stock plus 6 mL water,
    630 nm and 77 %T, the values `parts/photometerTransmittance.mjs` already uses (C22).
  - `src/studio3d/standIns.ts` names the stand-in and the hold. `#/3d/technique/beers-law-calibration` opens the 3D
    version. Neither route reads a 2D file.
  - Titration Curve Analysis is held from 3D: its route shows a 3D-owned reason and an "Open the 2D version" link,
    and the Studio's library marks both 2D versions "Not yet in 3D" (a new optional `notIn3D` field in
    `src/studio3d/studio/techniqueCatalog.ts`).
- **Tests:** `pack3Practice.test.ts` plays the new version to the end and checks the routes read no 2D file.
  `shelfRoutes.test.ts` expects eight practice versions, and passes again (N1).
- **Golden:** none changed; no 3D lab changed.
- **Not done: Titration Curve Analysis does not play in 3D.** A version true to the 2D needs a pH paper atom and a
  beaker in the burette's receiving spot (`ring-stand-burette-receiver`, a shared zone), neither of which this answer
  approved, and its titrant goes in one drop at a time where the 3D bench has the student type each addition (C23).
  `plan/designs/gap-titration-curve-analysis.md` asks Emil three questions; it recommends a 3D experiment of Record an
  Indicator-Free pH Curve and Calculate from Earlier Results, in the 250 mL Erlenmeyer flask, with no shared change.

### 4. The precipitate mass leaves the two base demos' setup pages

- **Done** in `389b70a`. hard-water-demo and intro-filtration-demo lose "Precipitate mass (the model's value)" and its
  help. The precipitation part holds the fixed 0.0075 g, the old default. The teacher notes say the mass is a fixed
  model value that does not follow the sample volume, without giving the number (the notes are on the student route).
  `0b6759b` (R2) makes the teacher-notes test check a default still on the page (the dry paper's 0.553 g).
- **Golden:** none changed. The fixed value equals the old default, and the composed labs are byte-identical.
- **Not done** then: hard-water-demo still let the teacher set the sample volume while the precipitate mass is fixed,
  so a different volume gave a different hardness; the teacher note said so. Fixing the volume (as F2 did for
  hard-water-analysis-3d) or using the S17 worked-out mass would change the experiment, and neither was asked.
  *Answered 2026-12-24 (Emil: "Fix the hard-water volume like hard-water analysis"): the volume is fixed as F2 did,
  in `567f53f`. See "Emil's answers of 2026-12-24".*

### 5. PR #1's shared-code questions (item 8 above)

- **G4, the liquid pour that reacts.** Runtime built in `d43c6dc`: with `thermalResponseMode: "reaction"`, the pour
  averages the two temperatures, makes the calorimeter's curve from that temperature, and leaves the cup at the
  curve's last point; it is refused if the starting or peak temperature is missing. The curve-writing lines are one
  helper, `withTemperatureResponse`, which the dissolution path calls with exactly its old output. Tests:
  `src/runtime/__tests__/reactionPour.test.ts` (new, 4 tests). Golden: none changed. **Not done:** the parts-library
  variant Mix Two Solutions in a Calorimeter, and moving the enthalpy-of-neutralization draft onto it; it is a new
  catalogue part with its own files and tests, left as the next build package's first job (`389f301`, dated notes in
  `gap-mix-solutions-calorimeter.md` and `enthalpy-of-neutralization.md`). *Answered 2026-12-24 (Emil: "Also build the
  calorimeter mixing part"): built in `d9e0b19`, and the draft ships on it in `52c300d`. See "Emil's answers of
  2026-12-24", item 3.*
- **The two heating settings.** Built in `596f51e`: `heat-crucible` takes optional `residueSoluteId` and
  `residueSoluteLabel`, so the residue holds that substance alone at `residueMassG`; validation requires both to be
  non-empty and `residueMassG` present. The general Heat a Solid to Constant Mass passes them. The hydrate records
  1.2785 g of copper(II) sulfate, the bicarbonate 1.2617 g of sodium carbonate; `src/studio3d/check/conservation.ts`
  declares the change. Tests: `src/runtime/__tests__/heatedResidue.test.ts` (new, 4 tests). Golden:
  percent-water-in-a-hydrate `sha256` 0f354287 to d292f7de and `endState` f4ed780b to dd871e74 (the residue);
  heating-sodium-hydrogen-carbonate `sha256` 3a374a40 to 6d4f93db (it names its residue).
- **G11, a blue solid look and an ice-bath tint.** Built in `0973893`: `blue-crystalline-solid` and `ice-water-bath`
  added to `src/equipment/visualStateRegistry.json` (97 to 99 states), each colour taken from an existing entry. The
  hydrate is blue until heated; Cool an Equilibrium Mixture and Le Chatelier's bath draw paler than the hot bath. No
  existing state changed, and no 2D file uses either id as a look. Golden: percent-water-in-a-hydrate `sha256`
  d292f7de to 234f0bea and `endState` dd871e74 to 6cb343cc; heating-sodium-hydrogen-carbonate `sha256` 6d4f93db to
  b3790a48; le-chatelier-cobalt-chloride `sha256` 94dec991 to ffdba374 and `endState` 20a91da2 to c86917c4.
- **The wave 5 runtime additions.** Recorded in `77dc88e`, documents only: `plan/designs/README.md` has a Wave 5 table
  giving, for each candidate, the note it has and the design note it waits for. **Not done:** nothing is built, as
  recommended: each wave 5 package first writes a design note listing its shared-code additions, for Emil's answer
  (stage S25).
- **S12 1 and S12 4.** Done in `1bd4851`: the precipitation part is "Precipitate in Portions and Test for
  Completeness" and the calculation part "Calculate from a Precipitate's Mass"; the drying part's by-difference step
  has `unit: "g"`. Golden (the unit; the renames move no fingerprint), `sha256` and `endState`:
  hard-water-demo 5c37b0ab to 8cde13f6 and cc9c5eed to 93363087; hard-water-analysis-3d d2d7576a to ee374aa0 and
  4c223af7 to b0810bbf; determine-sulfate-in-water 5eb3c56e to 153dc6c0 and c3f9b6ef to f589a82a;
  limiting-reactant-calcium-carbonate 241bd1a0 to 09c3572b and 67419ea8 to 0948f58f; quick-ache-relief-3d 3f202b48
  to 709f4d88 and 551c5c45 to d43c3c36.

### The review fixes

A verifier read the ten commits above and found four points, fixed in `0b6759b`:
- R1: the prepared-stock part offered the "Distilled water" bottle (see item 2).
- R2: the teacher-notes test no longer checked a default still on the page (see item 4).
- R3: the Le Chatelier draft's bath look (see item 2).
- R4: `plan/NEXT_SESSION.md` still said G4, G11, the heated residue and wave 5 waited on Emil. It now lists what is
  open: G4's mixing part and the wave 5 design notes.

### Checks

Run on `0b6759b`, under the repository's validation policy:

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | exit 0 |
| `npm run practice3d:check` | exit 0 |
| `npm run c3d:check` | 29 of 29 experiments complete (exit 0) |
| `npm run c3d:check -- --parts` | 391 ok, 8 FAIL: the base's 8 small-cylinder offers (note 1). R1 removed one ok row. |
| `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts` | 4 passed; no fingerprint changed by `0b6759b` |
| `npm run registries:check`, `npm run capabilities:check` | exit 0, exit 0 |
| `compose-check.mjs` on `plan/designs/` | 12 drafts, 0 problems |
| `npx vitest run` on 34 named files | 34 passed, 492 tests |
| `src/runtime/__tests__/runtime.test.ts` | 6 failed, 42 passed: the same 6 fail on `a87741f` |

The 34 files are the seventeen listed above, plus sharedRuntimeAdditions, pack2Practice, pack3Practice, milestoneA and
workedOutMass (src/studio3d); seriesReadingTolerance, reactionPour, heatedResidue, handWarmerRuntime,
handWarmerInquiry, handWarmerCalculations and cycle11Kinetics (src/runtime); validation (src/domain); and
f07VisualStateRegistry, registries, cycle06VisualPrecedence and runtimeAssignedStates (src/equipment). The six
runtime.test.ts failures (configuration gates, dilution final volume, photometric results, open chamber,
percent-transmittance evidence, photometric operations after Studio prefixes) predate this work: the same six fail with
the base `reducer.ts` and `validation.ts`. Item 3 had one browser look (its setup page and the held route); nothing else
was looked at in a browser.

### Still open after these answers

- Titration Curve Analysis in 3D: `plan/designs/gap-titration-curve-analysis.md`, three questions for Emil. *Question
  2 answered 2026-12-24 ("Go ahead with the titration curve analysis pH paper atom"): the atom and its part are built
  (`52cf5ea`, `36aaecf`, `b59c42c`; "Emil's answers of 2026-12-24", item 2). Questions 1 and 3 taken as recommended
  under Emil's standing instruction: titrate in the 250 mL Erlenmeyer flask, with no change to
  `ring-stand-burette-receiver`; build an experiment from parts. The experiment is not built: the formal trial checks
  its model against `formalPhVolumeContexts` (`src/runtime/titrationProcedure.ts`), which refuses CH3COOH at
  0.099 M with Ka 1.753 × 10⁻⁵. Question for Emil: A, add that one pairing (recommended), or B, titrate the trial's
  own 0.08 M acid (the note's "Checked 2026-12-25" section).*
- ~~G4's Mix Two Solutions in a Calorimeter part, the next build package's first job.~~ Done 2026-12-24 in `d9e0b19`,
  and the enthalpy of neutralization ships on it in `52c300d` (Emil's answers of 2026-12-24, item 3).
- Each wave 5 candidate's design note (`plan/designs/README.md`, Wave 5).
- ~~hard-water-demo's sample volume against its fixed precipitate (item 4).~~ Done 2026-12-24 in `567f53f` (Emil's
  answers of 2026-12-24, item 1).
- Pre-existing, outside these answers: Dissolve a Solid for an Equilibrium Mixture (`solidMixture.mjs`, its liquid's
  bottle) and Make an Equilibrium Mixture (`equilibriumMixture.mjs`, its second bottle) still offer the 500 mL
  distilled-water bottle. In the first the liquid can be water (the copper chloride stock), so the offer can be true.
  The second's default is the bromothymol blue indicator, so its offer may be the R1 fault. Left for a parts-library
  package, since it changes catalogue offers that no answer covered. *Tried 2026-12-24 and not changed: the shipped
  Equilibrium Rainbow Display's iron-thiocyanate stock pours distilled water from that bottle as its second liquid,
  so R1's fix cannot be copied. See "Emil's answers of 2026-12-24".* *Corrected 2026-12-25 (the verifiers' C5): three
  more parts offer that bottle for a default liquid that is not water, as `npm run c3d:check -- --parts` lists: Test a
  Solid in a Liquid (`solvent-test-3d`, its test liquid, default hexanes), Add a Reagent to an Equilibrium Mixture
  (`equilibrium-addition-3d`, its reagent, default 0.20 M Fe(NO3)3) and Stress an Equilibrium Mixture
  (`equilibrium-trial-3d`, its reagent, default 0.10 M HCl); the first one's default is 95% ethanol. So five parts in
  all. No shipped document binds the bottle in the last three, so R1's static exclusion would build there, but water
  can fairly be a test liquid or a stress reagent, so it would also remove an offer that is sometimes true. The
  question is a liquid-aware exclusion for all five.* *Done 2026-12-25 in `27e9f7c` (Emil: "Make the bottle offer depend on the liquid"): the
  offer now depends on the liquid in all five, by one rule. See "Emil's request of 2026-12-25".*
- Items 5, 6 and 7 of "For Emil" above are unchanged.

## Emil's answers of 2026-12-24

Emil, 2026-12-24: "Fix the hard-water volume like hard-water analysis", "Go ahead with the titration curve analysis pH
paper atom" and "Also build the calorimeter mixing part". This section records items 1 to 3, and a check made beside
item 1 on the review's last pre-existing point. Every commit message starts `[answers 2026-12-24]`. The summary of all
three, with the verifiers' fixes of 2026-12-25 and the final checks, is the next section, "Emil's requests of
2026-12-24".

### 1. hard-water-demo's sample volume is fixed

- **Done** in `567f53f`, as F2 did for hard-water-analysis-3d (`c833add`), with no shared code.
  - The "Sample volume" field leaves the "Before you start" page. Its default goes into Measure Liquid Volume's
    values: `targetVolumeMl` 20 and `pourVolumeMl` 19, the pour still 1 mL under the line. The precipitate's mass
    (0.0075 g) and the sample volume are both fixed, so every run gives the same hardness, 375 mg/L as CaCO3.
  - The receiving-flask rule adds up the reagent alone, plus 57.25 mL: the fixed 20 mL sample and the 37.25 mL it
    added before. It still names the flask, and the experiment check finds it enough (the run puts 57.05 mL in the
    flask besides the reagent). Its message no longer tells the teacher to lower the sample.
  - intro-filtration-demo keeps its sample volume as a classroom value: it works nothing out from the volume and the
    mass. `scripts/practice3d/experiments/README.md` records why the two documents differ here, and the new rule
    amount.
  - The teacher note says the sample volume is fixed too, without giving the number, as the notes do.
- **Tests:** lab3d, ruleLimits, milestoneA, workedOutMass, experimentEdits, experimentSetup and teacherNotes follow.
  Milestone A's rebuild keeps the part's 20 mL line and 19 mL pour; its saved S11 record has the sample volume taken
  off the page with the Studio's own change, which takes the record's flask rule with it, so the record is compared
  with the shipped experiment less that rule. The worked-out-mass tests put the sample volume back on the page in
  their copies with the Studio's edits. The field examples of experimentEdits and experimentSetup read
  intro-filtration-demo, which still has the field.
- **Golden:** none changed. The composed lab is byte-identical; only the document and the index changed.
- **Browser:** one look at 1536 x 864: the setup page lists no sample volume, the intro's teacher note reads as
  written, and no page or console error.

### Make an Equilibrium Mixture's second bottle: not changed

- R1's fix (`0b6759b`) added `printedLabel("distilled-water-bottle", "Distilled water")` to the stock job's excludes
  in `preparedStock.mjs`, since that part's stock is never water. The same line in the second liquid's job of
  `equilibriumMixture.mjs` stops `npm run practice3d:build`: the shipped Equilibrium Rainbow Display's "Make the
  thiocyanate solution" binds the part's second liquid to the distilled-water bottle, because that stock is 20 mL of
  0.10 M KSCN and then 20 mL of water. There the label is true.
- A part's excludes cannot depend on what the item holds (`PartExclusion` in `src/studio3d/experiment/partSheet.ts`
  is a kind and a reason). So the offer stays, and the acceptance pin is unchanged. Removing it only where the liquid
  is not water needs an exclusion that knows the liquid, in 3D code (`partSheet.ts`, `specialise.ts` and the Studio's
  offers), and the rainbow document naming its second liquid as water. That is a larger change than R1's, so it is
  left as a question. *Done 2026-12-25 in `27e9f7c`, as described here: see "Emil's request of 2026-12-25".*

### 2. The pH paper atom: dip a strip, read its colour

Emil: "Go ahead with the titration curve analysis pH paper atom" (question 2 of
`plan/designs/gap-titration-curve-analysis.md`). This item is recorded here too. It is the first half of the item:
the atom, its model and a part that plays it. Titration Curve Analysis itself, which screens its acid and base with
it, is the second half, and is not built here. The design note is `plan/designs/gap-ph-paper-atom.md`.

- **Done** in `52cf5ea` (shared code), `36aaecf` (the 3D model, the bench's colour and the dip), `b59c42c` (the part)
  and `fadf8d9` (a test correction). No 2D content or 2D UI changed.
  - **Shared code, each an addition** (Emil's yes covers this atom and what it strictly needs): the bench operation
    `dip-ph-paper` and its atom `atom.observe.dip-ph-paper-strip`, with two roles (`dipped-ph-paper-strip`,
    `ph-screen-vessel`) and the regenerated registries and `docs/atomic-steps.md`; `calculateModelSolutionPh` in
    `src/domain/titrationModels.ts`; the chart, `src/domain/universalIndicator.ts`; the dip's and the reading's
    settings in `src/domain/validation.ts`; the dip and the reading check in `src/runtime/reducer.ts`; and the
    catalogue's `ph-paper-strip`, 3D only. A step without the new settings reaches none of the new code, and the
    runtime test reads every shipped 2D and 3D technique and lab to show that none names them. *Moved 2026-12-25
    (the verifiers' S2, `27456d1`): the strip is now defined outside `v1EquipmentCatalog`, the list 2D reads, and
    only `equipmentById` adds it. See "The verifiers' S2 of 2026-12-25".*
  - **Chemistry.** The pH is the runtime's own: the titration model's pH for the analyte (the curve's starting point)
    or for the titrant, rounded to a whole unit and kept within 0 to 14. No new number. The strip is single-use (a
    second dip is refused), keeps its colour, and does not change the solution. The chart's bands (red 0-2, orange
    3-4, yellow 5-6, green 7, blue-green 8-9, blue 10-12, purple 13-14) are from Save My Exams, the RSC and
    Wikipedia, and its shades are measured from the repository's 2D pH paper picture; the note records both. The
    reading step accepts any pH the chart shows in the strip's colour, or one within 1 pH unit, the chart's
    resolution; the note says why no wider.
  - **The model**, `tools/blender/equipment/ph_paper_strip.py`: 8 x 65 x 0.18 mm, its lower 20 mm a separate pad,
    in a new material, `Universal indicator paper` (the dispenser roll's yellow, matt). No colour of a result is in
    it: the registry names the pad (`indicatorPad`), and the bench tints it from `phPaperReading`. 3,376 bytes, 24
    triangles; the `--review` Cycles render was inspected (a matt pale-yellow strip).
  - **The viewer.** The bench draws the pad in the chart's colour for the strip's reading; the dip is drawn as the
    pipette's is, the strip held over the vessel and lowered 10 mm; the carry dips it when the strip is let go over the
    vessel (`useBenchCarry`, the same release order as the mouse and the hand); the step card of the reading step
    shows the chart, 0 to 14, beside the strip's pad and its colour's name.
  - **The part**, Screen a Solution with pH Paper (`ph-paper-screen-3d`, titration family): a fresh strip on the shelf
    and a 25 mL portion of Titration Curve Analysis's unknown acid in a 100 mL beaker on the bench, with a copy of
    that technique's model, `curve-unknown-acid`. (*Changed 2026-12-25, the verifiers' S1, S3 and C2: the setting
    below is gone; the part is made in two forms, the second Screen the Titrant with pH Paper,
    `ph-paper-screen-titrant-3d`, so the solution read and the beaker's contents are chosen together. See "Emil's
    requests of 2026-12-24".*) The setting `phModelSolution` said whether the vessel holds the
    analyte or the titrant. With the defaults the strip reads 3 (orange); with the titrant, 13 (purple). The vessel is
    offered as each beaker and Erlenmeyer flask of the role; the test tube, which holds 20 mL, is not.
- **Tests:** a new runtime test, `src/runtime/__tests__/phPaperScreen.test.ts` (19 cases: the pH from the model, the
  dip and its refusals, the reading and its tolerance, the chart, unchanged steps and labs, the validation); the 3D
  registry test (the strip's entry) and the model abilities test (`show-indicator`, the dip's needs); and the parts
  library's pins (catalogue, lab3d, experimentEdits, acceptance).
- **Golden:** none changed (`golden/labs.json` is byte-identical): no shipped lab uses the atom. Other generated
  files that changed, each by its script: the atom and role registries and `docs/atomic-steps.md` (one atom, two
  roles added), `src/studio3d/equipment3d/registry.json` and `modelCosts.json` (one entry each added, nothing else
  changed), and `public/techniques-3d/catalogue.json` with the new `ph-paper-screen-3d.json`. The capabilities
  manifest is unchanged, since it leaves out 3D-only equipment.
- **Browser:** one look at 1536 x 864 on port 5185, the part alone in a one-part experiment opened by a share link (a
  library part has no route of its own). The strip waits on the shelf with the guide's beacon; "Dip the strip" with
  the strip still there is refused ("The strip is still on the shelf."); carried from the shelf it is set down on its
  white tile; "Dip the strip" then holds it over the beaker and lowers its end into the acid, the pad turns orange,
  and the reading step shows the chart and "The strip: orange". No page or console error. The second press of "Dip
  the strip" was made as a click on the button itself, since Playwright's wait for the button to stand still timed out
  under the software renderer; the first press, and the carry, used the mouse.
- **Checks** (Emil's list B1): `npx tsc -p tsconfig.app.json --noEmit` exit 0; `npm run practice3d:check` exit 0;
  `npm run c3d:check` 30 of 30 experiments complete; `npm run c3d:check -- --parts` 403 ok (the 5 new rows all ok)
  and the base's same 8 FAIL (the small-cylinder offers); the golden update as above; `npm run registries:check`,
  `npm run capabilities:check` and `npm run c3d:costs:check` current; `validate_equipment3d.py --pack 5` PASS (39
  definitions, 2,580,800 bytes). `npx vitest run` on 18 named files (phPaperScreen, runtime, seriesReadingTolerance,
  cycle09Titration and endpointPhRuntime in `src/runtime`; validation, titrationModels, atomRegistry and
  bundledCatalogPolicy in `src/domain`; registries and visualCatalog in `src/equipment`; modelAbilities,
  equipment3dRegistry, catalogue, experimentEdits, lab3d, acceptance and connections in `src/studio3d`): 376 tests,
  10 failures, the same 10 as on the base (runtime 6, modelAbilities 2, atomRegistry 1, visualCatalog 1).
- **Not done:**
  - Titration Curve Analysis in 3D, the second half of the item, which will screen its acid and base with this part.
    Questions 1 and 3 of its note are taken as recommended under Emil's standing instruction: titrate in the 250 mL
    Erlenmeyer flask, with no change to `ring-stand-burette-receiver`; build an experiment from parts. It is not
    built: `formal-ph-curve-3d` checks its model against `formalPhVolumeContexts` (`src/runtime/
    titrationProcedure.ts`), which refuses CH3COOH at 0.099 M with Ka 1.753 × 10⁻⁵. Emil's question: A, add that one
    pairing (recommended), or B, titrate the trial's own 0.08 M acid (`plan/designs/gap-titration-curve-analysis.md`,
    "Checked 2026-12-25"; `6ae8334`).
  - The chart's bands were read from search summaries of the three pages, not the pages: Save My Exams could not be
    reached from this session, and Wikipedia and Science Notes are not allowed by its network settings. The note asks
    for them to be checked against the pages.
  - The bench's hover tag names the strip "pH paper strip · empty", as it names any item by its contents; the strip's
    reading is apparatus state, not contents, so the tag does not show its colour. The step card and the pad do.

### 3. Mix Two Solutions in a Calorimeter, and the Enthalpy of Neutralization ships

Emil: "Also build the calorimeter mixing part" (G4's part, `plan/designs/gap-mix-solutions-calorimeter.md`). This
item is recorded here too.

- **Done** in `d9e0b19` (the part) and `52c300d` (the experiment), with no further shared code: the part uses the
  runtime's `thermalResponseMode` "reaction" of `d43c6dc`, approved on 2026-12-15. No 2D content or 2D UI changed.
  - Mix Two Solutions in a Calorimeter (`solution-mixing-practice`, and its preset `solution-mixing-3d`) is a variant
    of Measure a Temperature Change on Dissolving, made by the same code, as Collect a Gas and Read its Volume is made
    from Collect a Gas in a Syringe: `temperatureChange.mjs` is a factory, and `solutionMixing.mjs` makes the
    variant. The first solution is measured and poured into the cup and read; the second is measured in the same
    cylinder (*a cylinder of its own since 2026-12-25, the verifiers' C3*) and poured in at once, which starts the
    calorimeter's curve; the student reads the highest (or lowest)
    temperature and works out the heat from both volumes. Its defaults, played alone, are the enthalpy of
    neutralization's. `measureWater` in `calorimetrySteps.mjs` takes an optional bottle and line, and writes what it
    wrote before without them; Measure a Temperature Change on Dissolving's two files are unchanged.
  - The enthalpy draft moves onto it: the base no longer goes through the weighing boat's job, and the heat counts
    both volumes (100 g). Calculate from Earlier Results reads the heat: ΔH = −(the heat) ÷ 0.0500 mol ÷ 1000, within
    0.5 kJ/mol. The automatic player finishes it in 39 steps with no findings, at ΔH −55.7 kJ/mol, so it ships as
    `scripts/practice3d/experiments/enthalpy-of-neutralization.json`, with a teacher note and an acceptance entry.
  - F2 and F4: its "Before you start" page is empty. The draft's two fields were the cup's true heat capacity (the
    calibration's answer) and where the temperature heads (whose help gave ΔH away); both are fixed in the parts'
    values, as in `hand-warmer-3d`. The volumes, the starting temperature and the cup's heat capacity are fixed
    because the rise is set for them; the teacher note says so without the numbers.
  - The design's four decisions are taken as recommended, under Emil's standing instruction: ΔH −55.82 kJ/mol (the
    CODATA key values) behind the rise, the cup's 25 J/°C kept and said to be drawn, the mixing part built in the
    parts library, and the safety text with F12's correction.
- **Tests:** the parts catalogue, acceptance, experiment-edits and lab3d pins for the part; connections, for the
  part's two forms with a need (the part commit left it unchanged, and `52c300d` corrects it); acceptance and teacher
  notes for the experiment; and a new case in `sharedRuntimeAdditions.test.ts`: the base's pour starts the curve from
  the acid's 20 °C, and ΔH follows the student's heat.
- **Golden:** one new entry, enthalpy-of-neutralization (`sha256` d1a19379, `endState` 58c94298, 39 steps, 9 bench
  items). No other fingerprint changed.
- **Browser:** one look at 1536 x 864 on the experiment: the intro page and its teacher note read as written, there is
  no setup page, the bench shows the cup, the stirrer and the sink on the bench and the three bottles and the cylinder
  on the shelf, and no page or console error.
- **Checks** (Emil's list B1), on `52c300d`: `npx tsc -p tsconfig.app.json --noEmit` exit 0; `npm run practice3d:check`
  exit 0; `npm run c3d:check` 30 of 30 experiments complete; `npm run c3d:check -- --parts` 398 ok and the base's same
  8 FAIL (the small-cylinder offers), the 7 new rows all ok; the golden update as above; `npm run registries:check` and
  `npm run capabilities:check` exit 0; `npx vitest run` on 16 named files (catalogue, acceptance, connections,
  teacherNotes, lab3d, home, library, experimentEdits, handWarmer, goldenLabs, sharedRuntimeAdditions and formula in
  `src/studio3d`; reactionPour, handWarmerRuntime, handWarmerInquiry and handWarmerCalculations in `src/runtime`):
  16 passed, 200 tests. No shared code changed, so no other runtime, domain or equipment test file was run.
- **Not done:**
  - After mixing, the bench lists the cup as holding the acid and the base ("1.00 M hydrochloric acid + 1.00 M sodium
    hydroxide"), not sodium chloride solution: the runtime's liquid pour does not rename what it makes. Naming it
    would need the pour to read a label setting in `src/runtime`, which no answer approved. The teacher note lists it.
  - The CODATA values behind the rise (−285.830 and −230.015 kJ/mol) are still cited from memory: the NIST WebBook
    could not be reached from this session.
  - The Hess's law draft's reaction 3 can now use the mixing part; it was not moved.

## Emil's requests of 2026-12-24

Emil, 2026-12-24, three requests: "Fix the hard-water volume like hard-water analysis", "Go ahead with the titration
curve analysis pH paper atom" and "Also build the calorimeter mixing part". With them, his standing instruction: "Do
not ask questions for new 3d model, go ahead with it. For other changes, go with the best recommendation without
asking." His yes to shared code (`src/runtime`, `src/domain`, `src/equipment`) covers only the pH paper atom and what
it strictly needs. This section sums up all three, including the verifiers' findings of 2026-12-25 (S1 to S3, C1 to
C5) and the final checks; the previous section, "Emil's answers of 2026-12-24", has each item's detail. Every commit
message starts `[answers 2026-12-24]`. No 2D content or 2D UI was edited (`src/player`, `src/studio`,
`src/styles/app.css`, `public/techniques`, `public/labs` are unchanged from `07191f4`), and none of the never-commit
files is in the diff.

### 1. "Fix the hard-water volume like hard-water analysis"

- **Done:** hard-water-demo's "Sample volume" leaves the "Before you start" page and its 20 mL default goes into
  Measure Liquid Volume's values (`targetVolumeMl` 20, `pourVolumeMl` 19), as F2 did for hard-water-analysis-3d, so
  the fixed 0.0075 g precipitate always gives 375 mg/L as CaCO3. The receiving-flask rule adds the reagent alone plus
  57.25 mL. intro-filtration-demo keeps its sample volume (it works nothing out from it). Teacher note, README and
  tests follow. No shared code.
- **Commits:** `567f53f` (the fix), `0cbaf7c` (records).
- **Fingerprints changed:** none (the composed lab is byte-identical; only the document and the index changed).
- **Browser looks** (1536 x 864): the setup page lists no sample volume, and the intro's teacher note reads as
  written; no page or console error. `renders/ANSWERS_2026-12-24_1a_hard_water_setup.jpg`,
  `renders/ANSWERS_2026-12-24_1b_hard_water_intro.jpg`.
- **Not done:** nothing of the request. Beside it, Make an Equilibrium Mixture's offer of the 500 mL "Distilled water"
  bottle was tried and left (the shipped rainbow pours water from it); the verifiers' C5 found four more parts with
  the same kind of offer, so the open question now covers five parts (see "Still open" above and `NEXT_SESSION.md`).

### 2. "Go ahead with the titration curve analysis pH paper atom"

- **Done, the atom:** a bench operation `dip-ph-paper` and its atom `atom.observe.dip-ph-paper-strip`: dip a fresh
  strip of universal indicator paper into a solution; the strip keeps the colour of the whole pH the titration model
  gives that solution; a record step that names the strip accepts a pH in the strip's colour band or within 1 pH unit.
  The strip's 3D model (`tools/blender/equipment/ph_paper_strip.py`, no baked colour), the bench's tint and dip, the
  chart on the step card, and the part in two forms: Screen a Solution with pH Paper (`ph-paper-screen-3d`, the
  analyte, the unknown acid, reads 3, orange) and Screen the Titrant with pH Paper (`ph-paper-screen-titrant-3d`, the
  titrant, 0.100 M sodium hydroxide, reads 13, purple).
- **Shared-code additions the atom brought** (each an addition; a step without the new settings reaches none of it):
  the `dip-ph-paper` entry in `src/domain/benchOperations.ts`; the atom and two roles (`dipped-ph-paper-strip`,
  `ph-screen-vessel`) in `src/domain/registry-src`, with the regenerated registries and `docs/atomic-steps.md`;
  `calculateModelSolutionPh` in `src/domain/titrationModels.ts`; the chart `src/domain/universalIndicator.ts`; the
  dip's and the reading's validation in `src/domain/validation.ts`; the dip and the reading check in
  `src/runtime/reducer.ts`; the 3D-only catalogue item `ph-paper-strip` in `src/equipment/catalog.ts`; and the
  runtime test `src/runtime/__tests__/phPaperScreen.test.ts`. *Since `27456d1` (2026-12-25) the strip is in
  `threeDOnlyEquipmentExtension`, outside `v1EquipmentCatalog`; see "The verifiers' S2 of 2026-12-25".*
- **Titration Curve Analysis, questions 1 and 3 of its note,** taken as recommended under the standing instruction:
  titrate in the 250 mL Erlenmeyer flask, with no change to the shared zone `ring-stand-burette-receiver`; and build
  it as a 3D experiment from parts, not a practice stand-in.
- **The verifiers' fixes (2026-12-25):**
  - S1, S3, C2: the part's free-text setting `phModelSolution` is gone. It took any text, and nothing tied it to the
    beaker's contents, so "titrant" gave a purple strip in a beaker labelled "Unknown acid". The part is now made in
    two forms by `phPaperScreenPart`, each fixing the solution read and the beaker's starting contents together; each
    form's material label and description say the vessel must hold that solution of the bound model.
  - C4: the chart's header and the design note now say the dispenser's lid has an older, approximate chart (pH 9 blue,
    not blue-green), and that the blue-green shade is derived (the mean of two swatches of the 2D picture). A test
    checks that no shipped 3D bench has both the dispenser and a strip. *Remade 2026-12-25 in `24436f2`: the lid prints
    the chart, and that test is gone; see "The verifiers' C4 of 2026-12-25".*
  - S2, recorded as a question: the 2D Teacher Studio's equipment list and the Studio assistant's search list 3D-only
    catalogue items, now the strip too; filtering them is a 2D change. *Fixed for the strip 2026-12-25 in `27456d1`,
    with no 2D edit: the strip left `v1EquipmentCatalog`, so those lists are as they were before it. The three S15
    sizes are still listed there. See "The verifiers' S2 of 2026-12-25".*
  - C1: the records now say questions 1 and 3 are settled, and name the real blocker below.
- **Commits:** `52cf5ea` (shared code), `36aaecf` (model, viewer, dip), `b59c42c` (the part), `fadf8d9` (a test
  correction), `1561cff` (records), `6ae8334` (Titration Curve Analysis checked, not built), `e1623d7` (S1, S3, C2,
  C4), `44b4caa` (C1, C5 records).
- **Fingerprints changed:** none. No shipped lab uses the atom; `golden/labs.json` kept every entry. Generated files
  changed by their scripts, each by addition: the atom and role registries, `docs/atomic-steps.md`,
  `src/studio3d/equipment3d/registry.json` and `modelCosts.json` (the strip), `public/techniques-3d/catalogue.json`,
  `ph-paper-screen-3d.json` and `ph-paper-screen-titrant-3d.json`.
- **Browser looks** (1536 x 864, each part opened alone as a one-part shared experiment, since a library part has no
  route of its own): the acid's strip carried from the shelf to its white tile, then dipped, turns orange, and the
  reading step shows the chart and "The strip: orange" (`renders/ANSWERS_2026-12-24_2a_ph_strip_on_tile.jpg`,
  `renders/ANSWERS_2026-12-24_2b_ph_acid_read_orange.jpg`); the titrant's step names "the 0.100 M sodium hydroxide in
  the beaker", and its strip, carried and dipped, turns purple, "The strip: purple"
  (`renders/ANSWERS_2026-12-24_2c_ph_titrant_step.jpg`, `renders/ANSWERS_2026-12-24_2d_ph_titrant_read_purple.jpg`).
  No page or console error. The titrant's dip was pressed on the step card's button.
- **Not done:**
  - Titration Curve Analysis in 3D, the second half of the request. `formal-ph-curve-3d` checks its model against
    `formalPhVolumeContexts` (`src/runtime/titrationProcedure.ts`), which refuses `curve-unknown-acid` (CH3COOH at
    0.099 M, Ka 1.753 × 10⁻⁵); its only weak-acid pairing is 0.08 M with Ka 1.8 × 10⁻⁵. Adding a pairing is shared
    code outside the atom, so it is a question for Emil: A, add that one pairing (recommended; the 2D numbers,
    equivalence 24.75 mL), or B, titrate the trial's own 0.08 M acid (equivalence 20.00 mL, numbers unlike the 2D
    technique's). `plan/designs/gap-titration-curve-analysis.md`, "Checked 2026-12-25". It stays in `HELD_FROM_3D`.
  - The chart's bands were read from search summaries of Save My Exams, the RSC and Wikipedia, not the pages, which
    the session could not reach.
  - The dispenser lid's swatches are not remade from the chart (no Blender in the session, and new swatch materials
    are needed); the dispenser is kept off benches with a strip meanwhile. *Done 2026-12-25 in `24436f2`; see "The
    verifiers' C4 of 2026-12-25".*
  - The hover tag reads "pH paper strip · empty" (the reading is apparatus state, not contents); the pad and the step
    card show the colour.

### 3. "Also build the calorimeter mixing part"

- **Done:** Mix Two Solutions in a Calorimeter (`solution-mixing-practice`, preset `solution-mixing-3d`; G4), a variant
  of Measure a Temperature Change on Dissolving made by the same code, on the runtime's reaction pour approved on
  2026-12-15: the first solution measured and poured into the cup and read, the second measured in a cylinder of its
  own and poured in to react, the highest temperature read, and the heat from both volumes. The Enthalpy of
  Neutralization ships on it (39 steps, ΔH −55.7 kJ/mol from the automatic player), with nothing on its setup page,
  a teacher note and an acceptance entry. No further shared code.
- **The verifiers' fix (2026-12-25), C3:** the part told students to measure the base in the same cylinder that had
  just held the acid, unrinsed; the film of acid would neutralise some base outside the cup. The second solution now
  has its own cylinder job (`second-cylinder-1`), the step reads "Pour 1.00 M sodium hydroxide into the second
  graduated cylinder up to the 50 mL line", the experiment's shelf has a second 100 mL graduated cylinder
  (`graduated-cylinder-2`), and the teacher note's line about the unrinsed cylinder is gone.
- **Commits:** `d9e0b19` (the part), `52c300d` (the experiment), `96a87fc` (records), `195e477` (C3).
- **Fingerprints changed:** enthalpy-of-neutralization, new in `52c300d` (sha256 `d1a19379…`, endState `58c94298…`,
  39 steps, 9 bench items), then changed by `195e477` because the bench gained the second cylinder: sha256
  `5fad8f19…`, endState `c49812cd…`, 10 bench items, still 39 steps. No other fingerprint changed.
- **Browser looks** (1536 x 864): the intro page and its teacher note, and the bench with the cup, stirrer and sink
  (`renders/ANSWERS_2026-12-24_3a_enthalpy_intro_teacher.jpg`, `renders/ANSWERS_2026-12-24_3b_enthalpy_bench.jpg`,
  taken before C3); after C3, the bench list shows "Graduated cylinder" and "Second graduated cylinder" on the upper
  shelf (`renders/ANSWERS_2026-12-24_3c_enthalpy_second_cylinder.jpg`). No page or console error.
- **Not done:** after mixing, the bench lists the cup as holding the acid and the base, not sodium chloride solution
  (renaming the product needs the liquid pour to read a label, shared code not approved); the CODATA values behind the
  rise are cited from memory (the NIST WebBook could not be reached); the Hess's law draft is not moved onto the part.

### Checks (Emil's list B1), on `44b4caa`

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | exit 0 |
| `npm run practice3d:check` | exit 0 |
| `npm run c3d:check` | 30 of 30 experiments complete (exit 0) |
| `npm run c3d:check -- --parts` | 408 ok, 8 FAIL: the base's same 8 small-cylinder offers; the titrant form's 5 rows ok |
| `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts` | 4 passed; nothing changed after `195e477` |
| `npm run registries:check`, `npm run capabilities:check`, `npm run c3d:costs:check` | exit 0 each |
| `npx vitest run` on the 18 named 3D files | 18 passed, 312 tests |
| `npx vitest run` on 18 files for what changed | 245 passed, 4 failed: the base's known 4 (below) |
| `src/runtime/__tests__/runtime.test.ts` | 6 failed, 42 passed: the 6 known failures only |
| `validate_equipment3d.py --pack 5` | PASS, 39 definitions, 2,580,800 bytes; `--only ph-paper-strip` PASS |
| `compose-check.mjs` on `plan/designs/` | every draft, 0 problems |

The 18 named 3D files: acceptance, catalogue, connections, experimentDocument, goldenLabs, home, lab3d, library,
milestoneB, shelfRoutes, share, formula, chemistry, teacherNotes, experimentEdits, specialise, autoPlayActions and
sharedRuntimeAdditions (`src/studio3d/__tests__`). The 18 for what changed: phPaperScreen (new), cycle09Titration,
endpointPhRuntime, titrationProcedure, seriesReadingTolerance, reactionPour, handWarmerRuntime, handWarmerInquiry and
handWarmerCalculations (`src/runtime`); atomRegistry, bundledCatalogPolicy, titrationModels and validation
(`src/domain`); registries and visualCatalog (`src/equipment`); modelAbilities, equipment3dRegistry and handWarmer
(`src/studio3d`). Their 4 failures are the ones the verifiers' runs found on the base, `07191f4`, too, and none
touches the changed code: atomRegistry 1 (the liquid-inventory
owner `sample-bottle-1l`), visualCatalog 1 (`chromatography-chamber-open.svg`), modelAbilities 2 (the fume hood's and
the permanent marker's abilities). The new and changed test files this round: `phPaperScreen.test.ts`,
`sharedRuntimeAdditions.test.ts`, catalogue, acceptance, lab3d and experimentEdits, all passing.

## Emil's request of 2026-12-25

Emil, 2026-12-25: "Make the bottle offer depend on the liquid". Taken under his standing instruction ("For other
changes, go with the best recommendation without asking"). Done in `27e9f7c`, all in 3D code: no shared code, no 2D
content or 2D UI.

### The rule

- A bottle whose 3D model has a contents name written on it does a job only when the job's liquid is that liquid. Six
  models print one: the three distilled water bottles ("Distilled water"), the 2-propanol bottle ("2-Propanol"), the
  rubbing alcohol bottle ("RUBBING ALCOHOL") and the unknown acid bottle ("Unknown acid").
- **The list comes from the models.** The pack step reads each generator's `write_name` call and writes the words into
  the registry as `printedName` (`tools/blender/pack_models.py`, regenerated with `--registry-only`). The validator
  checks that each entry matches its generator (`validate_equipment3d.py`, check 8). No generator was edited, so no
  source hash changed. `validate_equipment3d.py` passes for the five bottles that are in a pack: packs 3, 4, 5 and 6.
  The 2-propanol bottle is in no pack's inventory.
- **Identity, not loose text** (`src/studio3d/chemistry/liquidNames.json`, `liquids.ts`). A liquid's name must match an
  entry exactly, ignoring only case and spacing. Only a liquid or solution with no solutes can match a substance
  entry. "Distilled water", "Deionized water" and "Deionised water" are the chemistry table's `water`. Plain
  "Water" is not, because it can be tap, hard or soda water. Rinse water, hard water and a water bath are not
  either. The unknown acid entry also takes the name 2D gives the acid in `unknown-acid-bottle-1`, "Acetic acid of
  unknown learner-facing concentration". An unknown liquid, an empty item or a missing liquid is never offered a
  printed bottle.
- **One mechanism.** The sheets' fixed `printedLabel` exclusions are gone from `common.mjs` and the 22 part modules
  that used them, R1's in `preparedStock.mjs` included. The rule does that work now. The catalogue keeps, beside each
  such job, `labelledKinds` and `holds` (the default liquid) so that the Studio can decide again for another
  liquid.
- **Where it is checked:**
  - `jobKinds` reads the teacher's materials. `specialise` refuses a printed bottle for another liquid, and refuses a
    part's own printed bottle when the teacher's liquid would make its name false.
  - The experiment check refuses any bench item whose printed name is not what it holds.
  - In the Studio, a job's list follows the part's liquid as the document has it (`jobInDocument`). Renaming a liquid
    that a printed bottle holds is refused, with the reason and what to do: "Choose another bottle for the second
    liquid first, then change the liquid."
- **The rainbow** (step 2 of the request): its thiocyanate stock now states its second liquid as distilled water
  (`materials.second`), so it keeps the bottle. The S19 evidence copy, which `equilibriumRainbow.test.ts` builds,
  states it too.

### What changed in the offers

`npm run c3d:check -- --parts`: 401 ok and the base's 8 FAIL, down from 408 ok. Exactly 7 rows went, each the 500 mL
distilled water bottle, and nothing was added:

- the five parts this review left open: Make an Equilibrium Mixture's second liquid (bromothymol blue), Dissolve a
  Solid for an Equilibrium Mixture's liquid (95% ethanol), Test a Solid in a Liquid's test liquid (hexanes), and the
  reagents of Add a Reagent to and Stress an Equilibrium Mixture (0.20 M Fe(NO3)3 and 0.10 M HCl). Each is offered
  again once the teacher names that liquid as distilled or deionised water.
- the wash bottles of Titrate an Acid to an Indicator Endpoint and Standardize a Titrant against a Weighed Solid. Both
  hold "Rinse water", which 2D calls "Approved rinse water" without saying it is distilled water. These parts have no
  material input for it, so the teacher cannot restore this offer. Saying that rinse water is distilled water would
  be new chemistry.

The unknown acid bottle is still offered for the indicator titration's analyte, and preparedStock's offers are
unchanged. `jobsWithChoice` is 130 of 339 jobs, down from 132: the two wash bottles now have one kind each.

### Checks (Emil's list B1), on `27e9f7c`

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | exit 0 *(corrected 2026-12-25: it reported 9 errors in `printedLabels.test.ts`, at `27e9f7c` and at `c080af9`; fixed in `34508d6`)* |
| `npm run practice3d:check` | exit 0 |
| `npm run c3d:check` | 30 of 30 experiments complete (exit 0) |
| `npm run c3d:check -- --parts` | 401 ok, 8 FAIL: the base's same 8 small-cylinder offers; the 7 rows above gone |
| `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts` | 4 passed; only equilibrium-rainbow-display-3d's sha256 changed (`da761a19…` to `40023a70…`), its 85 steps, 34 bench items and end state unchanged |
| `npm run registries:check`, `npm run capabilities:check` | exit 0 each |
| `validate_equipment3d.py` for the five packed printed bottles | PASS (packs 3, 4, 5, 6) |
| `npx vitest run` on 17 files | 17 passed, 227 tests (the rainbow's failed once, on the S19 evidence copy, and passed once that copy stated its water) |
| every experiment document (`evidence/`, `plan/designs/`, `scripts/practice3d/experiments/`) | 65 built with no printed-name refusal (a scratch scan, not kept) |

The 17 files are printedLabels (new), specialise, acceptance, experimentEdits, catalogue, experimentDocument,
experimentBuild, equilibriumRainbow, connections, chemistry, library, sameExperiment, experimentExamples, lab3d,
startingItemInspector, experimentSetup and equipment3dRegistry (`src/studio3d/__tests__`). The registry test ran in a
batch by mistake: under CLAUDE.md it runs only when Emil asks. It passed.

**Browser:** one look at 1536 x 864 on port 5191, in the 3D Studio, with a new experiment and Make an Equilibrium
Mixture (`evidence/renders/ANSWERS_2026-12-25_1a` to `1c`). The renders open the job's list in place so that every
choice shows.

- With bromothymol blue, the second liquid's list has no distilled water bottle.
- Named "Distilled water", the list offers the distilled water bottle and its 2 L size.
- With that bottle chosen, renaming the liquid "0.10 M KSCN" is refused with the message above.
- There was no page or console error.
- The name field keeps the refused text until it is changed again. The swatch, the bottle and the document do not
  change. That is how the Studio's text fields treat every refused edit; it is not new.

## The verifiers' S2 of 2026-12-25: the strip leaves the 2D lists

The verifiers' S2 (recorded under "Emil's requests of 2026-12-24", item 2): adding the 3D-only `ph-paper-strip` to
`v1EquipmentCatalog` put it in the 2D Teacher Studio's "Equipment catalog" list and in the Studio assistant's catalogue
search (`studio_query_catalog`), which list that array as it is. That changed 2D, and filtering those lists would be a
2D edit. Taken under Emil's standing instruction ("For other changes, go with the best recommendation without asking").
Done in `27456d1`, with no 2D file edited and no shared code beyond the pH paper approval's catalogue entry; a type
fix to a 3D test came first, in `34508d6`.

### No mechanism to follow

- `threeDOnly: true` (S15, `7072fbc`, 2026-11-16) marks a kind with no 2D picture. It keeps the kind out of the visual
  catalogue's check, the compatibility baseline's counts and the capabilities manifest (which lists only kinds with a 2D
  profile), but not out of `v1EquipmentCatalog`, so not out of the 2D lists. The 10 mL cylinder, the 125 mL Erlenmeyer
  flask and the 100 mL beaker of S15 have been in the 2D Teacher Studio's list since then.
- The 1 L and 2 L distilled water bottles are not 3D-only: they are stock sizes
  (`src/equipment/stockBottleVariants.json`) that 2D lists and uses too.

### The fix

- **Who reads what.** 2D's lists read `v1EquipmentCatalog` (the Teacher Studio's "Equipment catalog", the assistant's
  search, the node inspector's snap-zone list) or `groupedEquipment`, made from it (the 2D shelf). The runtime
  (`reducer.ts`, `attachments.ts`, `interactionIntents.ts`, `titrationProcedure.ts`), its validation, the 3D player and
  the parts library look kinds up in `equipmentById`. In 3D code, only the 3D Studio's library and its "Add equipment"
  list read `v1EquipmentCatalog`.
- **Why not a 3D-side file.** Shared code imports nothing from `src/studio3d`, and registering the strip into
  `equipmentById` from 3D code when it loads would depend on import order: a runtime test or a build script that did
  not load that file would refuse the strip. So the definition stays in `src/equipment/catalog.ts`, moved out of the
  array into `threeDOnlyEquipmentExtension`, after the literal catalogue and its stock sizes, and `equipmentById` is
  built from both. This is the small addition that takes the extra definitions, within the pH paper approval.
- **What 2D sees.** `v1EquipmentCatalog` is byte-identical to 07191f4's, the base before the strip: 87 kinds, and the
  JSON of the whole array is the same (sha256 `8eeb441e…` at both, in a scratch run). `groupedEquipment` is identical
  too. `equipmentById` is the base's 87 keys in order, then the strip. 2D code that looks a kind up by id still
  resolves the strip, as since `52cf5ea`; no 2D list is made from `equipmentById`, and no 2D content names the strip
  (the runtime test reads every shipped technique and lab).
- **The 3D Studio.** `src/studio3d/equipment3d/catalogue3d.ts` exports `studio3dEquipmentCatalog`, the catalogue then
  the extension, which the library and the "Add equipment" list read. They still offer the strip, now last rather
  than after "pH paper". The 3D bench, the runtime's dip and the two Screen parts are unchanged.
- **The content scripts.** `checkContentConsistency.mjs` and `auditContentInventory.mjs` read the catalogue's source
  between `export const v1EquipmentCatalog` and `export const equipmentById`. The extension sits in that span, so they
  still resolve the strip's role binding: `npm run content:check` still reports the baseline's 22 violations.
- **Left as it was:** the three S15 sizes stay in `v1EquipmentCatalog`, and so in the 2D lists. Moving them would
  change 2D's list from the base, which no approval covers. That part of the question stays open (`NEXT_SESSION.md`).

### Tests

- `src/runtime/__tests__/phPaperScreen.test.ts`, a new block, "the strip is kept out of the 2D catalogue":
  `v1EquipmentCatalog`'s ids, in order, are the base's 87 (listed in the test); `groupedEquipment` holds the same set;
  `threeDOnlyEquipmentExtension` is the strip alone; `equipmentById` is the base's keys, then the strip.
- `sharedRuntimeAdditions.test.ts`: the 3D Studio's list offers the strip, last, and `v1EquipmentCatalog` does not.
- `equipment3dRegistry.test.ts`: the 3D-only readiness case reads the merged list and names the strip. Written, not
  run: under CLAUDE.md it runs only when Emil asks.
- `printedLabels.test.ts` (`34508d6`): its two fixture liquids typed as `ContentsMaterial`, so `tsc` passes. Its cases
  are unchanged.

### Checks (Emil's list B1), on `27456d1`

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | exit 0 (9 errors in `printedLabels.test.ts` before `34508d6`, there since `27e9f7c`) |
| `npm run practice3d:check` | exit 0 |
| `npm run c3d:check` | 30 of 30 experiments complete (exit 0) |
| `npm run c3d:check -- --parts` | 401 ok, 8 FAIL: the base's same 8 small-cylinder offers; the two Screen parts' 10 rows ok |
| `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts` | 4 passed; `golden/labs.json` unchanged |
| `npm run registries:check`, `npm run capabilities:check`, `npm run c3d:costs:check` | exit 0 each; the manifest unchanged |
| `npm run content:check` | 22 violations, the baseline |
| `npx vitest run` on 7 shared-code files | 126 passed, 2 failed, 1 file did not load: the base's known failures only (below) |
| `npx vitest run` on 7 3D files | 101 passed, 2 failed: modelAbilities' known 2 |

The shared-code files: phPaperScreen (`src/runtime`, all passed), validation and atomRegistry (`src/domain`),
attachmentSpots, visualCatalog and registries (`src/equipment`), and compatibilityBaseline (`src/test`). Their
failures are the ones the base has: atomRegistry 1 (the liquid-inventory owner `sample-bottle-1l`), visualCatalog 1
(`chromatography-chamber-open.svg`), and compatibilityBaseline, which does not load in this session ("The URL must be
of scheme file", in `bundledLabHarness.ts`). The 3D files: sharedRuntimeAdditions, acceptance, lab3d, catalogue,
printedLabels and modelAbilities (`src/studio3d`), with phPaperScreen again; modelAbilities' 2 are the fume hood's and
the permanent marker's abilities, as on the base.

**Browser:** one look at 1536 x 864 on port 5193, with the same script run against `c080af9` on port 5194 to compare
(`evidence/renders/ANSWERS_2026-12-25_2a_2d_catalog_no_strip.jpg`, `ANSWERS_2026-12-25_2b_3d_library_strip.jpg`).

- The 2D Teacher Studio's "Equipment catalog" list, on its Setup stage, has 87 kinds and no strip: "pH paper" is
  followed by "Permanent marker". At `c080af9` it had 88, with "pH paper strip" after "pH paper". The render opens the
  list in place.
- In the 3D Studio, the library's Equipment tab finds seven kinds for "pH", the strip last, and lists 88 in all, the
  strip last. The "Add equipment" list ends with the strip.
- No page error. The 2D Studio's Setup stage logs about 60 console errors for an SVG circle and pattern given NaN; it
  logs the same at `c080af9`, so they do not come from this change (2D UI, not touched). The 3D Studio logged nothing.

**Fingerprints changed:** none.

**Not done:**

- The three S15 sizes are still in the 2D lists (above).
- The 3D registry test was not run (CLAUDE.md).

## The verifiers' C4 of 2026-12-25: the dispenser's lid prints the chart

The verifiers' C4 (recorded under "Emil's requests of 2026-12-24", item 2): the 3D pH paper dispenser (`ph-paper`,
`tools/blender/equipment/ph_paper.py`, S19) printed an older, approximate chart on its lid. It had six swatches, for
pH 1, 3, 5, 7, 9 and 11, in the viewer's nearest library colours, and showed pH 9 blue. The chart that the strip takes
its colour from and the step card shows, `UNIVERSAL_INDICATOR_BANDS` in `src/domain/universalIndicator.ts`, has
blue-green for 8 to 9. Until now no shipped bench had both charts. Remade under Emil's standing instruction ("Do not
ask questions for new 3d model, go ahead with it."), in `24436f2`. The model rules allow the chart: it is a printed fact
of the dispenser, as a maker prints its own reference chart on the box, not contents.

### The model

- **The lid's chart.** A swatch for each whole pH from 0 to 14, with its number below it, as the step card lays them
  out: 15 swatches, 3.6 mm wide on a 4 mm pitch and 8 mm tall, from 4.5 mm inside the lid's left edge to 2.9 mm short
  of the blank face's bezel, with "pH" above them. The box, the roll, the slot and the blank face are unchanged, and so
  are all the sizes.
- **The colours come from the chart's data.** `BANDS` in the generator copies each band's pH range, colour name and
  sRGB shade, with a comment naming `UNIVERSAL_INDICATOR_BANDS`, and a test holds the copy to the chart. Each band's
  swatches are one mesh (`Chart_band_<from>_<to>`) in one material, `pH chart <colour>`, so the chart costs seven
  draws, not fifteen.
- **Seven new materials,** `pH chart red` to `pH chart purple`, listed in `viewerMaterials.json` with the role `print`,
  so the viewer keeps the model's colour. `chart_swatch(name, hex)` in `tools/blender/labeq/materials.py` makes them.
  It refuses a name that is not listed there as a print, or that is a library material. It converts the sRGB shade to
  linear, which is what Principled Base Color and glTF's `baseColorFactor` hold. It refuses a second shade under the
  same name.
- **The old colours are gone from the model** (`Pencil eraser`, `Pencil cedar`, `Pipette pump green`, `Blue PVC hose`,
  `Blue print ink`). `Pencil lacquer yellow` stays, for the roll.
- **Build.** bpy 5.2.2 in a scratch venv: `build_equipment3d.py -- --only ph-paper --review`, exit 0. The Cycles review
  render was inspected (`evidence/renders/C4_ph_paper_lid_review.jpg`, cropped). It shows 15 swatches in the chart's
  order, red, orange, yellow, green, blue-green, blue and purple, with the numbers 0 to 14 under them and "pH" above.
  Under the review's light the swatches read lighter than their shades, as the old ones did.
- **Pack and validate.** `pack_models.py --only ph-paper`: 39,012 bytes (25,728 before), 4,213 triangles (1,881),
  12 materials (10), 15 draws (14). `validate_equipment3d.py` passes for packs 4, 5, 7 and 8, the packs that list the
  dispenser, with 0 failures. The dispenser is far under the 600,000-byte instrument budget. The packs' models total
  2,622,120, 2,594,084, 1,635,732 and 2,140,432 bytes. `modelCosts.json` was regenerated with `npm run c3d:costs`. The
  bench-cost test's yardstick (the heaviest shipped bench) and its warning line still hold.
- **Source hashes.** The dispenser's `sourceHash` is current. Because `labeq/materials.py` changed, every other model's
  hash is now older than the library. Before this change the strip's was the only current one, and it is now stale like
  the other 90, as `plan/START_HERE.md` expects. The strip's GLB is unchanged.

### Tests and records

- **New, `src/studio3d/__tests__/phPaperLid.test.ts`.** It checks that:
  - the generator's `BANDS` equals `UNIVERSAL_INDICATOR_BANDS` (ranges, names and shades);
  - each band's material is a print in the viewer's list;
  - the packed GLB carries each band's shade, read back from linear to sRGB;
  - each band is one node and one mesh in its own material, and the 15 swatches lie on one pitch, with no gap or
    overlap where a band ends;
  - none of the old library colours is left;
  - the meta lists every band's material.

  A change to the chart fails it until the generator is updated and the model rebuilt.
- **Removed, from `sharedRuntimeAdditions.test.ts`:** the temporary test from `e1623d7` ("puts no strip on a bench
  with the dispenser…"). It existed only because the two charts disagreed. Nothing else in `e1623d7` kept the
  dispenser off a bench, and no part or experiment changes. The dispenser is still on the shelf in What's in That
  Bottle? Bonding in Unknown Solids and in `water-test-3d`, and on no bench with a strip.
- **Records.** The design note's "The colour chart and its sources" (`plan/designs/gap-ph-paper-atom.md`) and the
  chart's header comment in `universalIndicator.ts` now say the lid prints the chart. The header change is a comment
  only, in the pH paper atom's own file, where `e1623d7` wrote the old note. Also this section, a `DECISIONS.md` row
  and `NEXT_SESSION.md`.

### Checks (Emil's list B1), on `24436f2`

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | exit 0 |
| `npm run practice3d:check` | exit 0 |
| `npm run c3d:check` | 30 of 30 experiments complete (exit 0) |
| `npm run c3d:check -- --parts` | 401 ok, 8 FAIL: the base's same 8 small-cylinder offers; rows identical to before |
| `UPDATE_GOLDEN=1 npx vitest run ... goldenLabs.test.ts` | 4 passed; `golden/labs.json` unchanged |
| `npm run registries:check`, `npm run capabilities:check`, `npm run c3d:costs:check` | exit 0 each (costs after `npm run c3d:costs`) |
| `validate_equipment3d.py --pack 4`, `5`, `7`, `8` | PASS each, 0 failures; `ph-paper` 39,012 bytes |
| `npx vitest run` on phPaperLid, sharedRuntimeAdditions, benchCost | 24 passed, 1 failed: benchCost's known "reads the triangles Blender counted" (it names `data-collection-interface` and `stopwatch`, not the dispenser) |
| `npx vitest run` on `src/runtime/__tests__/phPaperScreen.test.ts` | 21 passed |

**Browser:** one look at 1536 x 864 on port 5195 (`evidence/renders/ANSWERS_2026-12-25_3a_ph_paper_lid_chart.jpg`), in
What's in That Bottle? Bonding in Unknown Solids, the shipped lab that keeps the dispenser on its shelf. A
double-click put it on the bench and a second double-click examined it.

- The lid shows 15 swatches, red to purple in the chart's order, with the blank face beside them. The Examine card
  names "pH paper" and its display policy.
- Lit on the bench, the swatches read lighter than the step card's flat swatches: red `#cd1e33` samples about
  `#e3868e`. The dipped strip's pad looks the same way under the same light, while the step card draws its chart flat.
- The numbers, 2.2 mm high, are clear in the review render but not legible in the software-rendered look.
- No page or console error.

**Fingerprints changed:** none.

**Not done:**

- The strip was not rebuilt to refresh its stale `sourceHash`. Its model did not change, and a rebuild would only
  reorder its GLB's triangles.
- The 3D registry test was not run (CLAUDE.md).
- PR #14's description still names C4 as open. Like the other changes of 2026-12-25, it is left for the session that
  updates that description.
