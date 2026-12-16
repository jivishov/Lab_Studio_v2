# The plan

Written 2026-11-09 against branch `claude/lab-studio-3d` at `d77938a`. It comes from `reference/REVIEW_AND_PROPOSAL.md`. I read the code and ran small read-only counting scripts. I built nothing and ran no tests, so every design choice below is a proposal that the first stage to touch it must confirm.

Revised later on 2026-11-09 after a fact-check of every brief against the code. What changed: the order for two sessions (one pairing was impossible), the list of places sessions stop for Emil, what several stages need before they start, and the statements about calculations, about how one part reads another's result, and about the automatic players. The briefs for S02, S06, S08, S09, S16, S17 and S20 changed most. `tools/board.mjs` now also checks the plan against itself (needs, order, answers) each time it runs.

## 1. What has to become true

A teacher opens the Studio, drags parts onto a canvas, connects them, picks equipment and materials, and presses Compile. The Studio says either "students can complete this" or "it stops at this part, for this reason". The teacher shares it. A student opens it and plays it in 3D.

Four things stand between today and that.

1. **The Studio does not compile.** It edits a flat list of steps. The compiler works on a different kind of file that only build scripts produce.
2. **The parts are single-purpose.** Each was written for one experiment: one piece of equipment per job, one material, fixed wording. Across every experiment that ships, 1,125 bench items are assigned to jobs and not one is a different kind of equipment from the one the part was written with. A teacher could rearrange what ships but not build something new.
3. **Parts cannot hand each other results or do new arithmetic.** When one part needs a mass that another measured, a developer types the internal name by hand. And every calculation whose answer a student types is marked by code written for that one calculation: the step names a template (`hardnessMgLAsCaCO3` and the like) and the runtime has one branch per template. So a new quantitative experiment needs new code.
4. **Nothing proves an experiment can be finished.** That is checked by hand-written tests, one per experiment. The code that plays an experiment or a technique without a screen is written out separately in six test files, and seven probe scripts drive the runtime by hand as well.

## 2. The target design

Three things, each existing once.

**One experiment document.** A small JSON file: the bench, the parts in order, which bench item does which job in each part, the values, the wording, the fields the teacher can change before class. This is exactly what a developer writes today as a lab script (`scripts/practice3d/labs/*.mjs`), saved as data instead of code. The Studio edits this document. This document is what gets shared.

**One build function.** Everything between "document" and "playable" lives in one function in the product: turning the document into the compiler's input, applying the teacher's values, calling the compiler, and the repairs the 3D loader applies afterwards. The Studio, the player, the tests and the build script all call it. Today those steps are split between a build script and the loader, so two callers can get two different experiments from one file.

**One check.** The automatic player becomes a module in the product. It plays an experiment, or a single part by itself, from the first step to the last through the same runtime a student uses, typing the answers a student would type. Compile shows its verdict. Tests use it. New parts are accepted by it.

Around those three:

**A catalogue of generic parts.** Each part states the jobs its equipment does and every kind of equipment that can do each job, the values and words it takes with their defaults, the results it needs from earlier parts, and the results it produces. Today's experiment-specific techniques become presets: named sets of choices for a generic part.

**Specialising before compiling.** The compiler is shared code and is not changed. Instead, just before compiling, a small function rewrites a part for the equipment the teacher chose, so the compiler receives a part that was "written for" that equipment. The build script already does exactly this for one case: `twinOf` with `swapEquipment` makes the transfer part use a 25 mL cylinder. The plan moves that idea from build time into the build function and makes it complete (it must also handle attachment points, capacities and wording, which `twinOf` does not).

**The safety net.** Every preset must reproduce today's shipped file byte for byte, and every shipped experiment must compile to exactly what it compiles to today. `node scripts/practice3d/build.mjs --check` proves the first. Stage S00 adds stored fingerprints of the compiled experiments to prove the second.

### How a document becomes a playable experiment

```
experiment document  (JSON; the Studio edits it; teachers share it)
        |
   buildExperiment(document, catalogue, teacher's values)
        |   1. resolve each part: generic part + choices -> specialised part
        |   2. compose: bench, parts, connections -> the compiler's input
        |   3. apply the teacher's values
        |   4. compile  (shared compiler, unchanged)
        |   5. the loader's repairs: stop distances, step text, run order, part labels
        v
   built experiment  { lab, parts, diagnostics }
        |
   checkExperiment(built)  -> "completes" or "stops at this node, because ..."
        |
   Player3D  (Studio preview, and the student's play route)
```

### What this plan does not do

- It does not rewrite the runtime's reducer (8,552 lines) or the compiler. It adds to shared code only in the few places listed under B3 in `DECISIONS_FOR_EMIL.md`, and only with Emil's yes.
- It does not ask teachers to build from atoms. Teachers assemble parts.
- It does not build a general chemistry simulator. Stage S17 adds a small rule table.
- It does nothing for 2D and nothing for phones.

## 3. The stages

Each stage has a brief in `stages/` and a status file in `status/`.

**Foundations**

- **S00 Open the work.** Record Emil's decisions, take the baseline of every check, store fingerprints of the three shipped experiments as compiled today, set up the second seat if wanted.
- **S01 One build function.** Wrap the loader's compile-and-repair steps in one function that also accepts a teacher's document, not only bundled files. Prove the build script can import product code.
- **S02 Automatic player.** One player module in the product, replacing the players written out in six test files and the probe that plays an experiment. It plays an experiment or a single part, can play wrongly on purpose for the tests that need a refusal, and can stop at any step, which gives live preview.
- **S03 Acceptance checks.** The experiment verdict (completes, nothing appears or vanishes, every piece of equipment has a 3D model, the bench fits, no branch was left unplayed without saying so), and the checks every part must pass (among them: two copies in one experiment share no name).

**Parts**

- **S04 Generic parts: design and the first two.** The riskiest stage. Work out specialising on the transfer and precipitation parts, including attachment points, capacities and wording. Ends with a short design note.
- **S05 Generic parts: the rest of the chain.** Measuring a volume, filtering, drying, calculating. Presets for everything that ships. A generated catalogue file the Studio reads.
- **S06 Formula calculations.** A calculation the student answers, declared as data (inputs, constants, arithmetic, tolerance) so a new quantitative experiment needs no new code. It is one more template beside the existing ones. Shared code, added to, with Emil's yes. The stage also gives the teacher the place to type the formula in the editor, which is why it comes after S08 and S09.

**Document and editor**

- **S07 Experiment document.** The document's shape and validation, the compose step moved into the product, the three shipped experiments saved as documents and proven to build to identical output.
- **S08 Result connections.** A part's value can point at another part's result instead of holding a typed name. The producer must come first, and the result must be the kind of record the consumer reads.
- **S09 Editor: experiment mode.** In Studio 3D, a new experiment is a document: part nodes on the canvas, the bench, values in the inspector, the Compile verdict on the nodes, preview at any step. Technique authoring and the drafts teachers already have keep working as they do today.
- **S10 Editor: equipment choices and result connections.** Choosing equipment for each job, sharing a bench item between neighbouring parts by default, drawing result connections.

**Milestones**

- **S11 Milestone A.** Rebuild the shipped hard-water experiment in the Studio, by hand, from generic parts. Pass when it is the same experiment as the one that ships, apart from the names the editor makes up, and plays to the same end state. Stops for Emil.
- **S12 Milestone B.** In the same editor, build an experiment that does not ship, changing only materials, equipment choices, wording and a formula. Pass when the automatic player completes it and it plays in 3D with no code change. This is the real test of the vision. Stops for Emil.
- **S13 Share and results.** One self-contained file or link; always rebuilt and checked when opened; a results file the student can hand in. Stops for Emil.

**Scale**

- **S14 What each 3D model can do.** Each 3D model states what it can do, each kind of step states what it needs, and Compile compares them. Also moves equipment names out of the 3D code into that data.
- **S15 Glassware families.** One builder per family driven by a size table, so a new size is a table row.
- **S16 Registries split by family.** The atom and role registries become one file per family, merged by a build step into the same file as today, so parallel sessions stop colliding.
- **S17 Chemistry rules, first step.** A sourced substance table, reaction rules for two precipitations (calcium carbonate, barium sulfate), and a function that works out how much solid forms from amounts the teacher states. The worked-out value becomes the default at build time; a value the teacher types still wins. No shipped experiment changes.
- **S18 Performance budget.** A draw budget per experiment checked at compile time from model data.
- **S19 Part packs.** The repeatable recipe for turning more techniques into generic 3D parts, each accepted by the checks from S03. Run as many times as there are packs.
- **S20 Tidy-up.** The hand-kept mirror of the reducer's decision order written once as an ordered list, with a test that the reducer agrees with it (shared code, needs Emil's separate yes, B3 item 6), and the last helpers copied between 3D test files. An earlier draft also listed one module for the step rules; that is dropped, because the second copy lives in the 2D player, which this work never edits.

**Growth (added 2026-12-14, from `GROWTH_PLAN.md`)**

Every stage above is done. These five stages grow the product, and each is made of packages that several cloud sessions take at once, one package per session and one pull request each. Each package has its own status file, `status/S2x-<package>.md`; the stage's own status file tracks only the stage as a whole. `GROWTH_PLAN.md` holds the reasons and the numbers.

- **S21 Prepare parallel work, then ship the 18 saved experiments.** Wave 0: briefs for S21 to S25, a page of recipes, and trials of the model pipeline and of a browser look in the cloud. Wave 1: the 18 experiments built during S19 and saved as evidence ship, in four packages.
- **S22 The product around a larger library.** The 3D home page lists experiments by topic, time and level; the Studio's "Open…" dialog groups examples by topic; a teacher page for each experiment, generated from its document.
- **S23 Close the last gaps with the 2D labs.** The parts, models and layout changes that hold back the last 2D experiments, and models for the 14 catalogue items that have none.
- **S24 New experiments from parts that exist.** About 25 new experiments: design notes approved by Emil in batches of about six, then built by the S21 recipe.
- **S25 New abilities.** Flame tests, cells, electrolysis, colligative properties, gas laws, distillation and synthesis. Each needs shared code, so each starts with a design note Emil answers.

**Later, not briefed here:** drafting an experiment from a written protocol with an AI model (safe only once Compile is a strict judge); grade passback to school systems; chemistry that responds at run time to what the student actually mixed (S17 describes the first half).

## 4. Order

### What each stage needs

The letters are Emil's answers in `DECISIONS_FOR_EMIL.md`. Each brief's own "Needs" line says the same thing, and `tools/board.mjs` reads those lines.

- S00: Emil's answers to B1 and B2.
- S01: S00.
- S02: S00.
- S03: S01, S02.
- S04: S01, S02, B4 (it adds new 3D content).
- S05: S03, S04, B4.
- S06: S02, S05, S08, S09, B3 (item 2).
- S07: S01, B4.
- S08: S05, S07.
- S09: S03, S07.
- S10: S05, S08, S09.
- S11: S10.
- S12: S11, S06, B4, B5.
- S13: S11, B6.
- S14: S03.
- S15: S00. Easier after S14. Needs Blender on the computer.
- S16: S00, B3 (item 3).
- S17: S05, S07.
- S18: S03.
- S19: S05, S14. Better after S12, so that the recipe it repeats has been proved once, and easier after S16.
- S20: S02, S06. Its first half also needs B3 (item 6); the second half does not.
- S21: S19, S20. Its wave 1 packages also need Emil's yes to shipping the saved experiments, given 2026-12-14 (`GROWTH_PLAN.md`, section 11, question 1).
- S22: S07, S13. Better once wave 1 has begun.
- S23: S19. Its model packages also need the cloud model trial (S21-prep-blender) to have worked, or Emil's laptop.
- S24: S17, S19. Each build package also needs Emil's approval of its batch of designs.
- S25: S16, S17, S19. Each package also needs Emil's yes to its design note.

The critical path is S00, S01, S02, S04, S05, S08, S10, S11, S12, with S03 and S07 feeding S05 and S08, S09 feeding S10, and S06 (which waits for S08 and S09) feeding S12. S04 carries the most risk, so it comes as early as its needs allow.

### One session at a time

S00, S01, S02, S04, S03, S05, S07, S09, S08, S06, S10, S11, S12, S13, then S14, S15, S16, S17, S18, S19 and S20 in any order (all done by 2026-11-26), then the growth stages: S21, S22, S24, S23, S25.

The growth stages are not taken one at a time but by package, several at once; `GROWTH_PLAN.md` section 10 gives the rounds. The order above is the order of their first packages.

### Two sessions at a time

Seat A is the main line. Seat B is the second worktree. A pair shares no files except where noted. Every pair below has been checked against the needs above: neither stage of a pair needs the other.

1. S00 in A.
2. S01 in A, S02 in B.
3. S04 in A, S03 in B.
4. S05 in A, S07 in B. Both touch `scripts/practice3d/build.mjs` and may touch `common.mjs`; whoever merges second resolves it. If S03 finishes while S04 is still running, seat B starts S07 beside S04 under the same rule.
5. S08 in A, S09 in B. S09 starts on the parts that ship today and picks up generic ones as they land.
6. S10 in A, S06 in B. Both add to the editor's inspector; S06 adds one section in a file of its own and its brief says how the two stay apart.
7. S11 in A (stops for Emil), S14 in B.
8. S12 in A, S13 in B.
9. S15 to S20 as seats come free. S15, S16 and S18 can be taken earlier whenever seat B would otherwise wait; their briefs say what they must not run beside.

If one seat runs ahead, take the next stage whose needs are done and whose files are free. Each brief lists the files it owns and has a "Runs beside" line.

**Since 2026-12-13, in the cloud.** Seats do not apply (`WORKING_RULES.md`, section 0). For S21 to S25, up to four cloud sessions run at once, each on one package, on packages that own different files (`GROWTH_PLAN.md`, sections 3 and 10, and question 5 of section 11). Packages meet only in the shared lists and generated files that `GROWTH_PLAN.md` section 3 names, and that section says how to merge them.

### Where sessions stop for Emil

Always, at the end of the stage: S09 (he looks at the editor), S11, S12 and S13.

Partway through, as the brief says:

- S00, to get his answers.
- S12, before it writes any number or safety text a student will see.
- S15, between its two halves.
- S17, twice: before it writes any chemistry value, and with a written design before anything a teacher or a student sees changes.
- S18, for the budget figure, and before any measurement on a real device.
- S19, for the order of the packs, and once in each pack before it adds anything to shared code or data.
- S20, before its first half.
- S21, only if a shipped file would change, a number students see has no source, or a saved experiment no longer composes or plays.
- S22, if a shipped document would change beyond the three fields Emil allowed.
- S23, before any addition to shared code or a new glassware size; S23-cv-rate-law to ask whether C21 still stands; S23-green-chemistry with its design note.
- S24, once per batch of designs, and in a build package if a number has no source or shared code turns out to be needed.
- S25, at every package's design note, before anything is built.

Only if something turns up:

- S03, if two copies of a part really share a name.
- S04, S05 or S07, if a shipped file would have to change.
- S06, if the formula needs anything in shared code beyond what B3 item 2 covers.
- S14, if a model file would have to change.
- Any stage that finds shared code needs a change not listed in `DECISIONS_FOR_EMIL.md`, or that the plan is wrong in a way that changes the order.

Every other stage runs on to the next.

## 5. The hard parts, said plainly

**Making a part generic is more than widening a list.** Reading the precipitation part I found: equipment names written into step parameters; attachment points named after one beaker (`beaker-250ml-stirring-rod-rest`); volumes that assume a size; labels and step text that name the material; and a compiler that keeps one map from the original equipment kind to the chosen one, so one kind playing two jobs with different choices is refused. `twinOf` swaps exact names only, which is enough for a cylinder and not for a beaker with a rod resting in it. S04 exists to find out whether specialising handles all of this cleanly. If it does not, S04 stops and says so before anything is built on it.

**Calculations a student answers are one branch of code each.** A calculation step names a template in its parameters (`hardnessMgLAsCaCO3`, `gravimetricPrecipitateMass` and so on). The reducer has one branch per template, which gathers that template's inputs, calls a function such as `calculateHardnessMgLAsCaCO3`, and marks the student's answer within a tolerance. The runtime also has a second, data-declared kind of calculation (an `analysis` on the action: a mass difference, a regression, a logarithm), but it is a closed list of kinds, and it works the value out for the student instead of marking a typed answer. So without S06, milestone B could only be an experiment whose arithmetic already has a branch. I did not see this when I wrote the review; it is the reason S06 is on the path to S12. S06 adds one new template whose arithmetic is data.

**One part reads another's result through a spelling rule.** The compiler gives every name inside a part its copy's prefix. A consumer's value escapes the prefix, and so can name another part's result, only when it arrives through a configuration slot and the parameter's name ends in a capital-letter pattern such as `MeasurementId` or `CalculationId`. A parameter called plain `measurementId` gets the consumer's own prefix and points at nothing. S08 builds on this rule and must check it for every connection it offers.

**The automatic player has to know the right answers.** Readings a student types are not checked against the scene, so the player can type the true value from the state. Calculations are checked with a tolerance, so the player needs the expected result; the runtime writes it into the record of every calculation it marks, so the player can try the step once, read it, and then answer for real, with no change to shared code. Free-text answers need a model answer in the document. S02 handles the first two and S07 gives the document a place for the third.

**The automatic player has to serve the tests that exist.** Four of the six test files play a single technique, not an experiment. One plays wrongly on purpose and expects the runtime's refusal. Four check the shelf layout after every step. If the product's player cannot do those three things, the copies cannot be deleted and the duplication stays. S02's interface is written for them.

**Only about half the jobs have 3D models for every kind of equipment they allow.** 47 of 86, and 19 have none. Generic parts can only offer what has a model. S14 makes that visible per step; S15 and S19 widen it.

**Bench space.** The largest experiment today puts 21 items on the bench. I did not check how many fit. The shelf layout already flags overflow (`shelfSpots.ts:79`) and nothing acts on the flag. S03 makes it a compile-time verdict.

## 6. Risks

- **Specialising cannot reproduce a shipped file.** Then that preset keeps its hand-written module for now, the generic part ships beside it, and Emil is told. Shipped files do not change without his yes.
- **A generic part works with its original equipment and silently misbehaves with another.** S03's part check judges one specialised part at a time. S04 and S05 run it once for every kind of equipment a job allows, not only for the default.
- **The editor grows a second way to build experiments.** From S09 on, "New experiment" in Studio 3D always makes a document. The old flat kind of experiment draft can still be opened, so nobody loses work, but nothing new is started that way. Technique authoring stays as it is.
- **Two sessions collide.** One status file per stage, two seats, files owned per stage, and merges only at commit points.
- **A session is cut off mid-step.** Small commits and an `In flight` note written before long steps.
- **A teacher builds something scientifically wrong.** Curated parts, the conservation check during automatic play, and S17's balance check on reaction rules. Today every product amount is a value the teacher states on the setup page (hard water's precipitate mass is labelled "the model's value"), and nothing checks it against what is in the vessel. S17 offers a worked-out default; the teacher's stated value stays possible and stays labelled.
- **Shared files are untrusted.** S13 never runs compiled content from a file. It rebuilds from the document and checks.
- **School hardware.** S18 checks a budget at compile time. A real measurement on a school device is a performance test and needs Emil's go-ahead.

## 7. What I did not verify

- Whether two copies of one 3D part collide today. S03 finds out.
  - 2026-11-10 (S03): Only the chromatography parts. Transfer, precipitation, filtration and measuring volume complete as two copies, each with its own results. Drying and the hardness calculation share no name a copy owns, but cannot play alone yet (they need other parts' results), so their two copies were not played. The two chromatography parts share `measurementPrefix`, which the compiler left unscoped while it scoped the readings made from it; that is B3 item 5. Emil said yes the same day ("Yes, scope it."), and the 3D build now gives the prefix a per-copy name, so the chromatography parts complete as two copies too. Details in `reference/CODE_MAP.md`, "The acceptance checks".
- Whether anything beyond the two-value permission label would reject a teacher's experiment: the validator used for bundled files may refuse content a teacher can legitimately write. S01 finds out.
  - 2026-11-09 (S01): No. For a composition source the bundled validator runs exactly the checks of `validateLabCompositionSource`, the compiler's own first check, and adds only a branch for older `techniqueRefs` labs. The teacher path uses `validateLabCompositionSource` and then `compileLabComposition` directly; the three shipped experiments build to the same lab that way as through the bundled policy. Details in `reference/CODE_MAP.md`, "The compiler".
- Whether the content check's baseline is still 22 and what the build check's exit code is today. Both need the scripts run; S00 records them.
- Whether `Player3D` can be started from a given state, which preview at a chosen step needs. S09 finds out.
- Whether branches exist in any experiment a teacher can build from today's 3D parts. The three shipped experiments are single lines of steps. The automatic player follows one path; S03 reports any branch it did not walk, so that "students can complete this" is never claimed for a path nobody played.
  - 2026-11-10 (S03): Yes, a teacher can build one: Studio 3D's step inspector has "Add branch", with the conditions always, when the step passes, retry and by a calculation's result. No shipped experiment or part has a branch. The checks report every branch and every unreached step as not checked.
- Whether the thirteen id-like parameter names outside the compiler's naming patterns (`snapZoneId`, `attachmentSnapZoneId`, `crucibleSeatZoneId`, `burnerBayZoneId`, `evidenceScopeSlotId`, `displaySlotIds`, `precipitateSoluteSourceId`, `precipitateSoluteId`, `dissolveSoluteId`, `conditionId`, `chromatographyBandId`, `bandIds`, `formalContextId`) need unique names per copy.
  - 2026-11-10 (S03): No. The 3D parts use four of them (`snapZoneId`, `attachmentSnapZoneId`, `chromatographyBandId`, `bandIds`), and each is the same in both copies on purpose: attachment points and a model's bands. The name that does need one is a fourteenth, `measurementPrefix` (see the first question; since 2026-11-10 the 3D build gives it one).
- How many items fit on the bench.
  - 2026-11-10 (S03): Still open. The checks report items the shelf has no room for (none today); the bench has no such flag, because `stableBench.ts` slides an item to the nearest clear spot.
- How long a build plus an automatic play takes in the browser. If it is well under a second it can run on every edit; otherwise on demand or in a worker.
- Whether action labels and success messages, not only step titles and descriptions, get their `{{config.x}}` text filled.
  - 2026-11-10 (S03): Today's content cannot say: the shipped 3D parts put placeholders only in step descriptions and action parameters, never in labels or feedback. All of those are filled; no `{{` is left in the compiled experiments or their runs. The placeholder check would report one left in a label.
- Whether specialised parts need their own technique ids (the compiler resolves parts by id, so two differently specialised copies of one part probably do).
- How much of the runtime tracks what is in each vessel closely enough for S17.
- Any performance figure.
- The current test counts. The last recorded figure (36 files, 392 tests) is from an older commit. S00 records the real one.
- The size of any stage. I have not put durations on them.
