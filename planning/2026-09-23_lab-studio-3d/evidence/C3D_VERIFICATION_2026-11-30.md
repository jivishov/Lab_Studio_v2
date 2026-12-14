# C3D verification, 2026-11-30: the 3D tests and five browser looks

## Request

On 2026-11-30 Emil handed over `OPUS_VERIFICATION_INSTRUCTIONS_2026-11-29.md` (plan folder) with "Check this and
implement it". That file was written at his request of 2026-11-29: "Write the clear instructions for the Opus model to
perform the intended tests and save them in the local folder." It asks for two report-only checks. Nothing in the
product, the tests or the goldens was changed.

## Start state

HEAD `5589976` ("[S20 follow-up] Seated pour location: fix A, a seated source is not parked after a pour"). The
working tree was clean (`git status --short` printed nothing), so the other session's two files of 2026-11-29 had
already been committed (`af76320`). Node 24.18.0 was present through fnm.

## Part A: the 3D tests, once

Command, from the worktree, run once at 08:40 CST:

```
fnm exec --using=24.18.0 node node_modules/vitest/vitest.mjs run --config vite.config.ts --maxWorkers=3 --reporter=default --reporter=json --outputFile.json="<out>/vitest-3d-results.json" src/studio3d
```

Result: 88 test files passed, 0 failed; 784 tests passed, 0 failed. Duration 109 s (116 s wall), exit 0. No file
failed to start, so nothing was re-run.

`src/studio3d` holds 88 test files, not 89 as the instructions say; the run of 2026-11-28 counted 88 too (781 tests
then, 784 now). None of the 12 groups that failed before the triage's fixes fails now, so no fix has regressed.

| File | Test | Kind | Cause | Proposed fix |
|---|---|---|---|---|
| (none) | | | | |

## Part B: five looks

One Chromium page at 1536 by 864, driven by `C3D_SPOT_CHECK_2026-11-30.mjs` in this folder, guided mode, the step
card and the Bench list only; the mouse touched the 3D view only for look 5. The graphics card drew the bench (ANGLE,
Intel Arc, Direct3D 11). Three things differ from the instructions:

- The route `#/3d/technique/<id>` does not open these four parts. It answers "Bundled technique not found in public
  index", because `load3DTechnique` (`src/studio3d/practice.ts`, lines 94-100) knows only the practice list and the
  2D catalogue, and these are library parts. Each part was opened as a teacher previews it instead: Studio 3D, the
  saved S19 experiment that uses it, "Preview from here" on that part (the automatic player does the earlier parts),
  "Open full player", Guided.
- Playwright here expects Chromium build 1255, which is not installed. The installed build 1243 (Chrome
  153.0.8010.12) was passed as `executablePath` through `SPOT_CHROMIUM`. Nothing was installed.
- The Studio preview hides the player's top bar and its Notebook button, so the Notebook was opened with the N key
  after giving the 3D view keyboard focus.

Look 2 took three script attempts and look 3 two; the earlier attempts failed on the script, not the page, and
their logs are kept in the raw output.

| Look | What was done | What was seen | Verdict |
|---|---|---|---|
| 1. Prepare a Burette (S19 acid-base titration, "Prepare the burette") | Played steps 1-7 from the step card; Examine on the funnel and the burette; 24 frames during the drain | The four steps came in the expected order and each completed from Confirm. Seated: Bench list "empty · seated", Examine "Seated on 50 mL burette", funnel drawn in the burette top (1a). Removed: funnel "middle right", burette Examine shows no funnel (1b). Drain: the liquid leaves through the tip into the waste beaker, which then holds "1 mL retained rinse washings" (1c). The clamped burette is carried out of its clamp to the beaker and back | As expected (see "For Emil", item 5, on the carry) |
| 2. Titrate an Acid and Record its pH Curve (S19 fruit juice, "Beverage A trial 1") | Played steps 39-71 from the step card: 1.00 mL additions to 9.00 mL, then 0.50, 0.30, 0.10, then 0.01 mL at a time; read the colour from the Notebook after each; accepted the faint pink after 6 s; one 0.30 mL addition past it; "Finish curve"; equivalence 9.92 mL; stopped at "Calculate acid concentration from the recorded curve" | Pump: Bench list "Pipette pump · empty · seated", Examine "Seated on 10 mL graduated quantitative pipette"; the pipette on the bench. Step 46: "...with its pump. Never pipette by mouth." Delivery field: a text box, decimal keyboard, no step attribute (authored step 0.01); 0.01 mL additions accepted. **Faint pink: 9.90 clear (pH 7.45), 9.91 clear (7.75), 9.92 faint pink (8.73), accepted at 9.92 mL; no addition refused** (2a). Readings: see below. Equivalence: a text box with no step attribute (authored step 0.05); 9.92 mL, the Notebook's volume, was accepted ("Equivalence volume selected."); not judged, as asked | Faint pink: as expected. Notebook readings: not as expected (fault F2) |
| 3. Weigh a Solid (S19 weigh and dissolve, "Weigh the sodium carbonate") | Look 5's carry put the balance on the bench (below); steps 2-6 from the step card; the reading typed from Examine | Examine on the balance: "2.0370 g"; the balance's own window "2.0370 g"; Notebook "Solid mass 2.0370 g" in Measurements and in the entries (3) | As expected |
| 4. Measure a Temperature Change on Dissolving (S19 hand warmer, "Dissolve the magnesium sulfate, trial 1") | Played steps 29-39 from the step card (11 steps); typed the two temperatures from Examine on the probe; stopped at step 40, "The temperature change" | Step 32 "Stir gently": the one button reads "Switch the stirrer on" (4a); pressing it completed the step ("The water is stirring gently, without splashing."). Step 37 "Find the highest or lowest temperature" has a "Record" button on the card; pressing it completed the step ("The probe is read."). The probe's display in Examine read 20.0 °C at the start and 28.2 °C at the highest; the Notebook holds "The starting temperature 20.0 °C" and "The highest or lowest temperature 28.2 °C". Step 39: the button reads "Switch the stirrer off" (4b); pressing it completed the step ("The stirrer is off.") | As expected |
| 5. Carrying and Examine (commit `44d20fb`) | In look 3, Reset view, a screenshot, press on the balance on the side station, drag to (700, 600) on the bench, wait, second screenshot, let go. In look 1, Examine on the waste beaker, measured in the page | During the drag: the callout "Release to place", step 1 of 15 still open (0 done), the step card dimmed. Shelves, bench and windows stand in the same place in 5a and 5b; only the balance and the dimmed card changed. After letting go: "The balance is on the bench.", 1 of 15 done, Bench list "front left". Examine card: left 1181, right 1521; "Eye level" right edge 1506; the path `tools/blender/equipment/waste_beaker.py` ends at 1443; no sideways overflow (5c) | Carry: as expected. Examine fit: as expected (but see fault F1) |

Burette readings in look 2, exactly as the page shows them:

| Where | Initial | Final |
|---|---|---|
| Step card and message | "Initial burette level read." then "Initial burette reading recorded."; no value | "Final burette level read." then "Final burette reading recorded."; no value |
| Examine on the burette | No reading; "Precision 0.05 mL", "Contents 49.8 mL 0.10 M NaOH" | No reading; "Contents 39.9 mL 0.10 M NaOH" |
| Notebook, Measurements | "Read the initial burette level 0.2 mL" | "Read the final burette level 10.1 mL" |
| Notebook, entries | "Record the initial burette reading 0.20 mL" | "Record the final burette reading 10.12 mL" |

Faults and observations seen on the way:

- **F1. The Examine card in the Studio preview wraps its values one letter per line** ("2 5 0 m L", "e m p t y";
  screenshots 1a and 2a). `src/studio3d/styles/studio3d-studio.css:253`, `.s3d-studio .s3d-kv` (a 110 px grid, and
  line 255's `overflow-wrap: anywhere`), meant for the Studio's inspector, also reaches the player's Examine card,
  whose own layout is `studio3d.css:91-94`. Student routes are not under `.s3d-studio`. Proposed fix: scope the rule
  to the inspector, for example `.s3d-studio .s3d-inspector .s3d-kv`. Emil approved a fix on 2026-12-13 ("Fix F1 and
  F3 per your recommendations"). It stops the rule at the player instead (`:not(.s3d-player .s3d-kv)`), because the
  Studio's Equipment dialog also uses the rule and is not in the inspector. Typecheck passes. Spot-checked on
  2026-12-13 (built-in browser, 1536x864, Studio preview of Precipitate and Filter Calcium Carbonate and of the
  S19 fruit-juice experiment): the Examine card's rows use the player's 96 px column and "250 mL" sits on one line;
  the Studio inspector's own list keeps its 110 px column. The Equipment dialog was not opened.
- **F2. The Notebook shows a burette reading with fewer decimals than it was read to**: 0.2 mL and 10.1 mL, beside
  entries of 0.20 mL and 10.12 mL. `measurementPlaces` (`src/studio3d/player/readingText.ts:44-58`) takes the places
  only from an input field on the step that took the reading; "Read the initial/final burette level" has a Record
  button and no field, so the 2D formatter's one place is used. H5's fix covered the balance, not the burette.
  Proposed fix (3D only): when no field sets it, take the places from the reading instrument's catalogue precision
  (the burette's 0.05 mL gives two). Emil approved it the same day ("Yes, fix F2"); it is in `readingText.ts`, with
  a case in `readingText.test.ts` that was written and not run, and it has not been seen in a browser.
- **F3. A vessel's contents name grows by one part for every addition.** At the faint pink the flask reads "...
  Phenolphthalein indicator + 0.10 M NaOH + 0.10 M NaOH + ..." (14 times, 2a), and the waste receiver lists
  "0.10 M NaOH" about 190 times in the Bench list. The name is built by `src/runtime/reducer.ts:641`
  (`${target.label} + ${source.label}`; shared with 2D) and shown through `formatContentLabel` in
  `src/studio3d/adapters/runtimeToScene.ts:431`, `466` and `500`. Proposed fix: name each part once for display in
  the 3D adapter; changing the runtime's merge would also change 2D. Emil approved it on 2026-12-13. It is
  `contentsTextOf` in `runtimeToScene.ts`, used at the three places, and the runtime's name is not changed. A case
  in `adapters.test.ts` was written and not run; typecheck passes. Spot-checked on 2026-12-13 in the Studio
  preview of the S19 fruit-juice experiment from Beverage A trial 2: the waste receiver's stored name holds
  "0.10 M NaOH" 232 times (3,526 characters), and the Bench list and Examine card show it once.
- **F4. The step card's text is cut off at its left edge** in the fruit-juice experiment (steps 60 and 72,
  screenshots 2a and 2b), not in looks 1 and 3. The cause was not established; content wider than the card's 340 px
  is likely. Emil asked for the fix on 2026-12-13 ("Now fix F4, the clipped step card"). Measured that day in the
  Studio preview of the S19 fruit-juice experiment (built-in browser, 1536x864), there were two causes. First, the
  progress bar has one segment a step with a fixed 2 px gap (3 px outside the HUD look); 216 steps made 430 px of
  gaps, and the card body's one grid column grew to 430 px, so every row was wider than the 338 px body and was
  clipped, at any step, step 1 included. A row this wide shows only part of its text, and the body can be scrolled
  sideways to a focused field, which is the likely reason the text looked cut at the left; that exact look was not
  reproduced. Second, in the Studio preview only, the Studio's button rule (`studio3d-studio.css`,
  `.s3d-studio .s3d-button`, `white-space: nowrap`) reached the player's buttons, as F1's rule did: a long button
  label (tried with "Submit acid concentration from the recorded curve calculation") stayed on one line at 420 px
  and widened the body to 475 px. The fixes, 3D only: the body's column is `minmax(0, 1fr)` and the bar's gap is
  `min(3px, 25% / steps)` (2 px in the HUD look, `stepHud.css`), with the step count passed by `StepCard.tsx` as
  `--s3d-steps`; and the Studio's nowrap now stops at the player (`:not(.s3d-player .s3d-button)`). Typecheck
  passes. Spot-checked the same day: the column is 314 px, the body's scroll width equals its width (338 px), the
  216 segments fit, and the long label wraps to two lines inside the card (249 px wide); Studio buttons outside
  the preview still keep to one line. No console errors. No test was written: the fault is layout, which the 3D
  tests (jsdom) do not measure.
- The burette in look 1 is carried out of its clamp to drain, because its pour style is "pour"
  (`tools/blender/equipment/burette_50ml.py:94`). The separatory funnel's "stopcock" style
  (`separatory_funnel.py:96`) brings the receiver under the tip instead. Changed on 2026-12-13 at Emil's request
  ("Fix the burette pour style next"): the burette's style is now "stopcock", and the titration flask standing under
  its tip is set aside while the waste beaker is held there (`DECISIONS.md`, row of that date).
- Neither the step card nor the runtime uses an authored `inputStep`: the fields are free decimal text boxes, and
  `resolveActionInput` (`src/runtime/actionInputs.ts`, lines 147-182) checks only minimum and maximum.

Screenshots (renders/): `SPOT_2026-11-30_1a_funnel_seated.jpg`, `1b_funnel_removed`, `1c_drain`, `2a_faint_pink`,
`2b_notebook`, `3_balance_and_notebook`, `5a_before_press`, `5b_during_drag`, `5c_examine_fit`, `4a_stirrer_on_button`, `4b_stirrer_off_button` (11 in all).

Page and console errors: none, in every attempt of every look.

## Not run

Intentionally not run: the whole test suite, test files outside `src/studio3d`, watch mode, `UPDATE_GOLDEN`,
`npm run c3d:check`, `npm run smoke:e2e`, a second browser, another screen size or a phone layout, performance or
frame-time measures, the webcam or hand control, publishing (G2, G3, G4), any experiment played from start to
finish, and anything in 2D.

## For Emil

Most important first. Each needed your yes; what has been done since is noted on the item.

1. **F2, the Notebook's burette decimals.** A student who copies the Notebook's Measurements gets 10.1 mL for a
   reading made to 10.12 mL. Recommendation: the 3D-only fix in `readingText.ts` (fall back to the instrument's
   catalogue precision), with one narrow test for the burette. Fixed on 2026-11-30 at Emil's request; see F2 above.
2. **Item 9, the burette-reading rule (facts only, not judged).** The final reading recorded is 10.12 mL, not on
   the 0.05 mL grid of the `DECISIONS.md` row. The equivalence field accepted 9.92 mL although its authored step is
   0.05 mL, because no step is drawn or checked anywhere (`actionInputs.ts`, lines 147-182). Recommendation: decide
   item 9 knowing that today the step is only a hint to the author; if a grid matters, checking it belongs in the
   runtime, which 2D shares. Decided on 2026-12-13 by Emil ("0.01 mL in that part"): in Titrate an Acid and Record
   its pH Curve, which adds 0.01 mL at a time, the burette is read and the equivalence volume picked to 0.01 mL; the
   other titration parts keep 0.05 mL, and the runtime is unchanged (`DECISIONS.md`, row of that date).
3. **F1, the Examine card in the Studio preview.** Teachers previewing see values one letter per line.
   Recommendation: scope the rule in `studio3d-studio.css`, line 253, to the inspector. One CSS selector, no 2D
   effect. Fixed on 2026-12-13 at Emil's request; see F1 above.
4. **F3, contents names that repeat "+ 0.10 M NaOH".** Recommendation: collapse repeated parts for display in
   `runtimeToScene.ts`'s `formatContentLabel`, and leave the runtime's merge (`reducer.ts`, line 641) alone, since
   2D shares it. Fixed on 2026-12-13 at Emil's request; see F3 above.
5. **The burette is carried out of its clamp to drain.** A real burette drains through its stopcock while clamped.
   Recommendation: give `burette_50ml` the "stopcock" pour style the separatory funnel uses, through the Blender
   pipeline, and look at the drain again. Done on 2026-12-13 at Emil's request; see the observation above.
6. **F4, the step card clipped at its left edge** in the fruit-juice experiment. Recommendation: a short look at
   the card's widest content at steps 60 and 72 before choosing a fix. Fixed on 2026-12-13 at Emil's request; see
   F4 above.
7. **The instructions file.** Its route `#/3d/technique/<id>` does not open library parts, and `src/studio3d` has
   88 test files, not 89. Recommendation: correct both before the instructions are reused. Corrected on
   2026-12-14 by the first cloud session (`NEXT_SESSION.md`, "Work a session may take without Emil", item 2). Part B
   now opens each part from its S19 experiment with "Preview from here", as this run did. Looks 1 and 2 now expect
   what items 1, 2 and 5 above changed.
