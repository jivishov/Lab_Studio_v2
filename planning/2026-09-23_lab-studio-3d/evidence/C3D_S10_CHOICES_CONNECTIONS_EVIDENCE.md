# Composable 3D, stage S10: choosing equipment and connecting results

Built 2026-11-11 on `claude/lab-studio-3d`, starting from `ce967ea` (S08's last commit). Before this stage, experiment
mode showed a part's equipment but could not change it, every part brought its own copy of everything (so the
transfer poured from its own empty cylinder, S09's stop), and a value one part reads from another could be connected
only by editing the file. Now the teacher can choose which bench item does each job, a new part shares the vessel the
part before it hands on, materials and wording can be changed, and results are connected by dragging on the canvas.

Commits: `c012880` (the edits, as pure functions), `718492e` (the Equipment section), `4fa9b02` (sharing by default
and the shared-item display), `874ddd8` (capacity messages), `8a0b3c3` (materials and wording), `7b08af3` (result
connections and the tidy bench), and the commit that adds this note (it also fixes S09's tick boxes, see below).

## What was built

- **Choosing equipment.** A part's inspector has an Equipment section: each job with the parts library's plain label
  ("the measuring cylinder the sample is poured from") and the bench item doing it. Where the job allows more than one
  kind, a list offers the bench items already on the bench of an allowed kind, then "Add a new …" for each allowed
  kind. A job that allows one kind shows its item with no control. A kind the library does not allow is never
  offered, and an edit that names one is refused with the reason (`jobRefusal`). One bench item does one job in a part.
  An item left with no job leaves the bench; Undo brings it back.
- **How many jobs have a real choice: 11 of the library's 34.** Transfer: the cylinder, the receiving vessel and the
  rinse bottle. Precipitation: the reagent beaker and the rinse bottle. Filtration: the vessel poured from and the
  rinse bottle. Drying: the filtrate vessel and the tool that breaks up the solid. Measuring a volume: the sample
  bottle and the small vessel of sample. The other 23 take one kind only.
- **The step text names the item on the bench.** When a job's item is of another kind than the part's own, the build
  also passes that item's label (`documentChoices` in `compose.ts`), so a step says "the 150 mL beaker", not the
  part's own name for it. An item of the part's own kind passes nothing, so every shipped experiment is made exactly
  as before (`practice3d:check` exits 0).
- **Sharing by default.** A part added from the library takes over the item the part before it hands on (the library's
  `handsOn`: what a part passes and what the next receives), and its results are connected as `suggestConnections`
  suggests. Its card says so ("Takes over the 250 mL beaker from “Transfer Liquid”."), its Equipment section says
  "Shared with Transfer Liquid" under the item, and with nothing selected the inspector lists every shared item with
  the parts it goes through ("250 mL beaker: Transfer Liquid → Hard-Water Calcium Carbonate Precipitation").
- **Capacity.** When the values a part puts into a vessel add up to more than it holds, the part says so on its card
  and at the top of its inspector, in one sentence with both numbers: "The 250 mL beaker holds 250 mL, but this part
  puts 270 mL in it (“The sample in the beaker”: 130 mL, “Reagent added”: 140 mL)." The figures are the library's
  capacity list for the part and the capacity of the item's kind in the equipment catalogue.
- **Materials.** For each vessel the part fills: what it holds (a name), its kind where the part accepts more than one,
  and its look. The looks offered are exactly the ones the liquid colour resolver draws (`liquidStyleKeys`), so a
  material it does not know cannot be chosen; a new one is content for the parts library. Each bench item it starts
  in is listed with how much it holds, its label and its colour swatch (from the resolvers). A vessel taken over from
  an earlier part says so, and an empty one says it is filled on the starting bench.
- **Wording.** Each of the part's wording inputs, with the part's own wording shown beside a changed one. The step text
  in the preview follows a change.
- **Result connections.** Each part's card shows the values it reads on its left and the results it records on its
  right. Dragging from a result to a value connects them; a connection the check would refuse is not made, and the
  check's own sentence shows. Connections are dashed lines on the canvas, amber and marked "Guess" while the Studio
  chose one of several that fit. Clicking a line opens the part that reads it. The inspector's Connections section
  lists each as a plain row ("The dry filter paper's mass, weighed before filtering: from Filter a Precipitate"), with
  Confirm for a guess and a list of the results that fit, nearest part first, plus "Not connected". Under Records it
  lists the part's own results and which later parts read them.
- **Provenance chips.** Only the existing five. A connected value takes its result's chip: a measurement is "From the
  bench", a calculation is "Calculated". A value named by hand shows "Teacher setting", with the word "default" when it
  is the library's stand-in name that nobody chose.
- **Tidy bench.** A bench item no part uses stops the build. The run outline lists such items with Remove, and the
  item's inspector says "No part uses it" and offers Remove.
- **Formulas are not here** (S06).

## Things to know, and questions for Emil

1. **Solids go one step past guardrail G-9.** G-9 says the colour of a liquid comes only from `resolveLiquidStyle`.
   The Materials section also shows a swatch for a vessel that holds a solid or a precipitate, and that colour comes
   only from `resolveSolidStyle`. No colour is written by hand anywhere in S10. Both resolver files were read, not
   edited.
2. **What a part makes is shown, not chosen.** The precipitation part makes "the precipitate" (calcium carbonate). The
   colour resolvers know looks, not substances, so there is nothing safe to offer; the section shows it as text. A
   different product would be a new part in the library.
3. **Notebook entries are not points to connect.** No part reads a notebook entry, so the transfer's and the
   precipitate's notes, the drop test's result and "that the mixture was filtered" are not drawn as results on the
   cards. If a need ever reads one, the rule gives it "Your entry". Two of them do not fit that chip: "that the
   mixture was filtered" and "the drop test's result" are recorded by a bench action (pouring through the filter, the
   drop test), not typed by the student, so "From the bench" may suit them better. They never show today. Listed for
   Emil to decide if it ever matters.
4. **An item of a one-kind job cannot be shared from the inspector.** A job that allows one kind has no list (as the
   brief asks), so the teacher cannot point the drying part's balance at the filtration part's balance, for example.
   Sharing by default still shares what the library's `handsOn` says.
5. **Capacity is per part.** The sentence adds up the values this part puts in, from its own capacity list. It does
   not carry over what earlier parts left in a shared vessel, so the sample is not counted twice. The transfer part's
   "sample in the cylinder" applies only when the part plays alone, so its figure may not be what is really poured
   in an experiment. The automatic player checks the real amounts.
6. **A composed precipitation's reagent beaker starts empty.** Its preset drops the stock volume, so the teacher fills
   it on the starting bench (the shipped intro does the same through "Before you start"). A material is therefore
   written only onto a vessel that holds something.
7. **A transfer at the start of an experiment stops at its pour.** Composed as the first part, its cylinder starts
   empty: the cylinder is meant to come from Measure Liquid Volume. The browser look below shows it. With Measure
   Liquid Volume before it (the intro), it plays through.
8. **Edits outside this stage's folder.** In `src/studio3d/experiment/` (S07 and S08's code, not shared code):
   `document.ts` gains the optional `guess` mark on a connection; `connections.ts` gains `connectionProblem`, the
   check's refusal sentence, now used by both the check and the Studio's connect edit (`resolveReference` calls it);
   `compose.ts`'s `documentChoices` passes the bench label of an item of another kind. Nothing outside `src/studio3d`
   changed.
9. **The test helpers' check now has the parts library.** The Studio checks with the library's declarations; the test
   helper did not, so a new `checkDeclared` helper checks as the Studio does.
10. **S09's tick boxes were drawn as text boxes.** "The teacher can change this before class" sat under a 283-pixel
    grey box: the inspector's field rule gave the tick box a text field's width and height. One rule in
    `studio3d-studio.css` gives it back its own size.

## What the browser look showed

One look in Chromium at 1536 by 864 (software WebGL), on a new experiment built from the library in the Studio,
with the dev server. The screenshots are in `evidence/renders/`. No page error and no console error appeared.

- **A precipitation after a transfer shares the vessel** (`S10_shared_vessel.jpg`). Adding Transfer Liquid and then
  Hard-Water Calcium Carbonate Precipitation, the precipitation's card says "Takes over the 250 mL beaker from
  “Transfer Liquid”.", its Equipment section shows the beaker with "Shared with Transfer Liquid" under it (2 of its 5
  jobs offer a choice), and with nothing selected the run outline lists "250 mL beaker: Transfer Liquid → Hard-Water
  Calcium Carbonate Precipitation". The cards do not overlap and the page does not scroll sideways. The tick box under
  "The teacher can change this before class" measures 13 by 13 pixels after the fix.
- **The transfer's cylinder, the other size** (`S10_cylinder_before_preview.jpg`, `S10_cylinder_100ml_preview.jpg`).
  The transfer's own cylinder is the 25 mL kind. Its list offered the bench's 25 mL cylinder and "Add a new graduated
  cylinder" (the 100 mL kind); choosing the new one built and checked as before, and the old cylinder left the bench.
  In the 3D preview the cylinder on the bench is the taller, wider 100 mL model after the change and the slim 25 mL
  model before it. The step text reads the same both times, and rightly: both kinds are labelled "Graduated cylinder"
  in the catalogue, so the step that names the cylinder has the same words. That the step text follows a change of
  kind is shown by the edit tests instead (the transfer pours into a flask, and its steps then name the flask).
  "Preview from here" opened in 17 seconds before the change and 33 seconds after it, on software WebGL.
- **The run stops at the transfer's pour, before and after.** Composed as the first part, the transfer's cylinder
  starts empty, so the automatic player stops at "Pour in the sample" ("The source does not contain enough material
  for this interaction."). This is item 7 above, not a fault of the change.
- **Disconnecting and connecting a result** (`S10_result_disconnected.jpg`, `S10_result_connected_by_drag.jpg`).
  Adding Filter a Precipitate and Dry and Weigh a Precipitate drew one dashed line: the dry filter paper's mass, from
  the filtration part, read by the drying part, with the chip "From the bench". Choosing "Not connected" in the drying
  part's Connections section removed the line; the drying card then showed "Not connected" beside the value and "Does
  not build" with the reason ("… and no result is connected to it. Connect it to a result of a part before it.").
  Dragging from the filtration card's result to the drying card's value drew the line again and the row read "from
  Filter a Precipitate" once more. No name was typed at any point.
- **A connection the check refuses** (`S10_refused_connection.jpg`). Adding Calculate Hardness connected its
  precipitate mass to the drying part by itself (two lines). Dragging the filter paper's mass (grams) onto the
  calculation's sample volume (mL) made no line, and a message at the foot of the canvas gave the check's sentence:
  "… reads “the sample's volume, as measured” (a measurement in mL), but the part “filtration” gives “the dry filter
  paper's mass, as the balance shows it” (a measurement in g)." The sample volume's row says "named by hand
  (sample-volume)", with the chips "Teacher setting" and "default", and "No part before this one records a
  measurement in mL. Add one earlier in the run, or move this part later."

## Checks run

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): clean.
- `experimentEdits.test.ts` alone: 31 tests pass.
- The 3D tests once (`npx vitest run --config vite.config.ts --maxWorkers=3 src/studio3d`): 48 files, 537 tests,
  all pass. All 48 test files in `src/studio3d/__tests__` ran, so none was skipped (the earlier note's count was 46
  files and 504 tests).
- `goldenLabs.test.ts`: 4 tests pass.
- `npm run practice3d:check`: exit 0, every generated file matches.
- One browser look at 1536 by 864, above.

Not run, as the brief says: the whole test suite, playthrough matrices, performance measurements, publishing, webcam
runs, and mobile widths.
