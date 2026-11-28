# Composable 3D, stage S11: what got in the way of rebuilding hard water

Found on 2026-11-11 by rebuilding the shipped "Determine Water Hardness" experiment in the Studio, from a new empty
experiment, through the interface only (see `C3D_S11_MILESTONE_A_EVIDENCE.md`). The first pass ran against the Studio
as S10 and S06 left it, and recorded every moment the interface could not do what was needed: 20 of them, in 7
kinds. The seven kinds all blocked a teacher, and each is now fixed in its own commit. A second pass after the fixes
met none of them. The items below the fixed ones were noticed on the way and are left as they are.

The first version of this list said 26. The pass logged a moment for each of the nine fields it tried to reword, but
six of them already had the worksheet's words (item 6). The stage's fidelity review found that, and item 15, when it
traced why the first pass stopped.

How serious each one is uses the brief's three words: **blocks a teacher**, **slows a teacher**, **cosmetic**.

## Fixed (each blocked a teacher)

### 1. An item whose job takes one kind could not be shared with an earlier part

- **What happened.** Six times: the filtration part's stirring rod, the drying part's funnel in the ring stand and its
  analytical balance, and the calculation part's 25 mL cylinder, watch glass and filter paper. Each should be the one
  an earlier part already uses. The Equipment section shows a list only for a job that accepts more than one kind of
  item (S10's rule), so these six jobs had no control, and each part kept its own copy. The bench then held a second
  balance, a second stand and so on, every item after them was numbered one later, and the automatic run stopped at
  the drying part's first weighing ("Read its mass": the balance reading for the empty watch glass was required).
  The stop came from one of the six, the calculation part's filter paper (item 15).
- **How serious.** Blocks a teacher: the experiment cannot be made the same, and it does not play to the end.
- **Where the fix belongs, and the fix.** The Equipment section's list of choices (`partEquipment.ts`). A job now
  shows a list whenever another bench item could do it: the items of an allowed kind already on the bench, with the
  part each is in ("Stirring rod · in Precipitate the calcium"), then "Add a new …". A job with nothing else on the
  bench that could do it still shows its item with no control. Commit `f5d9921`.
- **Note for Emil.** This changes S10's rule that a one-kind job has no list (S10 note, point 4). Sharing by default
  still shares what the parts library says a part hands on; the list is for the rest. Emil kept it on 2026-11-11
  (`DECISIONS.md`).

### 2. A bench item could not be named

- **What happened.** Three times: the two dropping pipettes (one for the sample, one for the carbonate) and the
  transfer's 250 mL beaker ("Sample beaker"). Both pipettes were called "Dropping pipette", so a student could not
  tell them apart. Only the advanced raw JSON box could rename one.
- **How serious.** Blocks a teacher.
- **Where the fix belongs, and the fix.** The starting bench's item inspector (`BenchSetupView.tsx`): a Name box
  under the title. An empty name is refused and the old one comes back. Commit `bac445d`.

### 3. An item could not be given back to the bench's plan

- **What happened.** Four times. The shipped bench lets the bench's plan place the wash bottle, the drying oven, the
  heat-safe pad and the sink, in a free spot. In the rebuild, the wash bottle stood where it was dropped when dragged
  from the shelf, and the drying part brings the oven, the pad and the sink with places of their own. Nothing cleared
  an item's own place while keeping it on the bench: "Return to shelf" clears the place but moves it to the shelf.
- **How serious.** Blocks a teacher: the starting bench cannot be made the same.
- **Where the fix belongs, and the fix.** The item inspector: "Let the bench place it", beside "Return to shelf". It
  is on only for an item on the bench that stands where it was put, and the inspector says which of the two is true.
  Commit `9331489`.

### 4. A vessel filled on the bench kept the look of an empty one

- **What happened.** Once: the sodium carbonate beaker. Starting contents filled it with 50 mL of solution but left its
  look "empty", so the bench drew an empty beaker that holds 50 mL. Only the raw JSON could set the look.
- **How serious.** Blocks a teacher: the student would see the wrong thing.
- **Where the fix belongs, and the fix.** Starting contents: a Look list, offering exactly the looks the liquid
  colour resolver draws (the same list as S10's Materials section). Commit `5187cf9`. Contents with no look say "No
  look set"; before the fidelity review the list showed the palette's first look for them (`5832021`).

### 5. A bench item's starting volume could not go on the "Before you start" page

- **What happened.** Once: the shipped worksheet lets the teacher set the working portion of sodium carbonate, which
  is the beaker's starting volume. There was no change for it at all (found by the scripted rebuild, fixed there as
  `exposeBenchVolume` in `7e3dd5c`), and then no control in the bench inspector.
- **How serious.** Blocks a teacher.
- **Where the fix belongs, and the fix.** Starting contents: a tick, "The teacher can change this before class",
  under the volume. Unticking takes the field off again; the item keeps the volume the page gives it then. Commit
  `5ca4b19`.

### 6. A "Before you start" field kept the parts library's words and limits

- **What happened.** Three times. A value put on the page takes the parts library's label, unit, limits and help, and
  the page could change only the value a field starts at. For three of the nine values the worksheet has other
  words: "Sample volume" for "The line the sample is measured to", with its own help; "Sodium carbonate added" for
  "Reagent added"; and its own help for the precipitate mass. The other six already matched, limits included. The
  first pass logged all nine because the script tried every field without comparing first; the fidelity review
  found that. The working portion, which comes onto the page with no name of its own and no limits, is item 5.
- **How serious.** Blocks a teacher: the teacher before class would read the wrong words, and the working portion
  would have no limits.
- **Where the fix belongs, and the fix.** The "Before you start" page in the Setup tab: under each field, "Name, unit,
  limits and help" folds out a box for each. An empty box takes that word or limit off; the name cannot be emptied.
  A limit that is not a number, a lowest above the highest, and new limits that leave out the value the field starts
  at are refused with the reason. A text field has no unit or limits. Commit `e1c5e0f`. Since the fidelity review
  the starting value is checked only when the limits change, so a field a file brought in with its start outside its
  limits can still be renamed (`7a610ec`).

### 7. The page's rules could not be added

- **What happened.** Twice: the shipped rules (the sample, the reagent and the rinses must fit the 250 mL flask; the
  working portion must hold the reagent and 1 mL more). The page listed rules but had no control to add one. The
  changes themselves were missing too (found by the scripted rebuild, fixed there as `addRule` and `removeRule` in
  `7e3dd5c`).
- **How serious.** Blocks a teacher.
- **Where the fix belongs, and the fix.** The "Before you start" page, under "Checked before class": each rule with
  its sentence, the sum it checks in the page's own names ("Sodium carbonate added + 1 must not pass Sodium carbonate
  working portion."), and Remove; then "Add a rule": tick the fields to add up, an amount added, a number or another
  field the sum must not pass, and the sentence. Commit `eecc0cd`. A field chosen as the limit that then leaves the
  page goes back to "A number"; before the fidelity review the form kept it and refused the rule (`7f2c85a`).

## Left as they are

### 8. The bench holds its items in another order, and nothing reorders them

- **What happened.** The rebuilt bench holds the same items as the shipped one, in another order: each part adds its
  own items when it is added, so the measuring part's cylinder comes first, where the shipped file lists the sample
  bottle first. An item left to the bench's plan takes a slot by that order, so the two starting benches look
  different, though they hold the same things in the same states. The comparison reports this apart from the
  differences, as the brief asks.
- **How serious.** Cosmetic, but a student sees it: the bench is laid out differently.
- **Where the fix belongs.** Either the starting bench (a way to move an item up or down its list) or the bench's plan
  (placing by kind rather than by list order). **Decided 2026-11-11 (`DECISIONS.md`): leave it.** A different layout of
  the same items is fine, and the order does not count toward "the same".

### 9. The fields on the page stay in the order they were put there

- **What happened.** Fields go on the "Before you start" page in the order the teacher ticks them, and there is no way
  to move one. To match the worksheet the teacher must tick them in its order; a field ticked out of turn has to be
  taken off and put back, losing its words and limits.
- **How serious.** Slows a teacher. It also matters for "the same", which compares fields by their place on the page.
- **Where the fix belongs.** The "Before you start" page (move up and down), with a change in `experimentEdits.ts`.

### 10. A part added from the library keeps its own places for the items it brings

- **What happened.** The drying part brings the oven, the pad and the sink with places of their own, which the 3D bench
  keeps. Matching the shipped bench took three clicks of "Let the bench place it".
- **How serious.** Slows a teacher.
- **Where the fix belongs.** Adding a part (`addPart`). **Decided 2026-11-11 (`DECISIONS.md`): keep the part's own
  places.** "Let the bench place it" gives one back when a teacher wants to.

### 11. No button puts a shelf item on the bench

- **What happened.** The wash bottle starts on the bench. The only way to put it there was to switch to the Starting
  bench view and drag its shelf card onto the bench, then (back in the Flow view) let the bench place it.
- **How serious.** Slows a teacher.
- **Where the fix belongs.** The item inspector, beside "Return to shelf": a button that puts the item on the bench in
  a free spot.

### 12. Making two values follow one field needs a trick

- **What happened.** The filtration part and the drying part both read the dry filter paper's mass from one field.
  Ticking "The teacher can change this before class" in the drying part would make a second field, so the rebuild used
  "Work it out from a ‘Before you start’ value" with an amount of 0. Likewise the measuring part's pour is the
  sample's line minus 1 mL; the hint under that control gives this as its example, but the teacher has to know it.
- **How serious.** Slows a teacher, and needs knowledge a teacher may not have.
- **Where the fix belongs.** A part's Values section: offer "Same as a field on the page" beside the tick, listing the
  page's fields of the same kind.

### 13. A part's cards are only in the Flow view

- **What happened.** While the Starting bench view is showing, the parts are not on screen, so opening a part's item
  means switching back to Flow first.
- **How serious.** Cosmetic.
- **Where the fix belongs.** The view switcher, or a part list in the bench view. Not urgent.

### 14. The shipped experiment's own warning

- **What happened.** Both the shipped experiment and the rebuild warn: at step "Wet the paper" of "Filter the
  precipitate", 5 mL of liquid vanished (it left the wash bottle; nothing received it). The warning is the same
  for both, so it is not something the Studio did.
- **How serious.** Not friction for the rebuild. It is about the filtration part: the water squirted to wet the paper
  leaves the bottle, and the check finds nothing on the bench that received it.
- **Where the fix belongs.** Already decided on 2026-11-10, before this stage (`DECISIONS.md`, C2, which S11 missed
  when it asked): a later stage names the flask under the funnel as the step's receiver, since the water drains
  through the paper into it. Not built yet.
- **Since.** Built 2026-11-26 as C63 (`5ab9233`; the flask goes under the funnel before the paper is wetted since `d6c521e`, C65): the water drains into the flask, so the warning is gone from both experiments (noted 2026-11-27 by the fidelity review of S00-S20).

### 15. An unshared item seated on a holder lands on another part's holder

- **What happened.** In the first pass the calculation part kept its own filter paper (item 1). The part's own bench
  seats that paper, with the dried precipitate on it, on a watch glass, and says which kind of item holds it but not
  which item. When a run starts, the runtime puts such an item on the first item of that kind on the bench
  (`deriveLegacyAttachments` in `src/runtime/attachments.ts`). Here that was the drying part's watch glass, the one the
  drying part weighs empty. The balance then held a paper whose mass nothing gives and showed no reading, so the
  automatic run stopped at the drying part's "Read its mass". Traced in the fidelity review on the first pass's saved
  file (`S11_browser_rebuild_before.experiment.json`): sharing the filter paper alone lets it play through; sharing
  the balance alone, or any other one of the six, does not. `milestoneA.test.ts` checks this.
- **How serious.** Slows a teacher, and needs knowledge a teacher would not have: the verdict points at the drying
  part, the cause is in the calculation part, and nothing on screen shows the watch glass starting with the other
  part's paper on it. A teacher who wants the calculation part to keep its own paper on its own watch glass cannot
  have that today. It does not block this rebuild, which shares the paper as the shipped file does.
- **Where the fix belongs.** Putting a part's bench into the experiment's (the composition, `src/studio3d/experiment/`):
  a seated item should be given its holder by name, the item doing that job in the same part, so the run never has
  to guess. Not the shared runtime. It may change how the shipped experiments are built, which
  `npm run practice3d:check` would show, and any change to a shipped file needs Emil's yes. Not fixed in S11.
