# Decisions for Emil

Sessions: read the "Answers" lines. An empty answer means it has not been decided. Do not guess; ask, with the recommendation first. When Emil answers, write his exact words on the answer line with the date, and add a row to the repository's `planning/2026-09-23_lab-studio-3d/DECISIONS.md` quoting him exactly (that file uses Windows line endings).

Emil: every item has my recommendation. If you agree with all of block B, one "yes to all" is enough.

Block B was answered on 2026-11-09 with "yes to all." Each answer line below quotes those words and then says, in brackets, what they mean for that item. The brackets are the planning session's reading, not Emil's words. Stage S00 wrote the rows for A1 and B1 to B8 into the repository's `DECISIONS.md` on 2026-11-09 (commit `3546daa`). A2's row waits for Emil to confirm it.

## A. Already decided by your request of 2026-11-09

These are recorded here so every session reads them the same way. Say so if I have read you wrongly.

**A1. 3D only.** Your words: "3D is the main goal, and 2D never should be considered."

How the plan reads this: teacher-built experiments play in 3D only. Nothing is designed for, tested in, or held back by the 2D player. The earlier idea of a 2D smoke test for compiled 3D experiments is dropped, and so is keeping saved student states loadable in the 2D player. The 2D files are simply left alone. The one practical limit is that 2D and 3D are one app, so the app as a whole must still type-check and build.

Answer: decided 2026-11-09, "3D is the main goal, and 2D never should be considered."

**A2. The Studio's experiment becomes the experiment document.** On 2026-10-10 you chose to keep the Studio on its original mechanism "for now" and to decide again "after the first 3D experiment plays". Three now play. Your request to "fix and build what needed to succeed with the Lab Studio objectives" cannot be met otherwise, so the plan takes it as decided: in Studio 3D an experiment is a document of parts that the Studio compiles. Technique authoring in the Studio stays as it is.

Answer: taken as decided by the 2026-11-09 request. Emil read this file on 2026-11-09 and answered block B with "yes to all." without objecting to this item. He was not asked about it separately, so if he says otherwise later, his later words win.

## B. Needs your yes

**B1. The checks sessions may run.** The repository's standing rule is source review and basic static checks only. On this branch you authorised the 3D tests and the content check on 2026-10-05. The plan has each stage name its checks, all from this list, and run nothing else:

- the type-check;
- the 3D tests only (`src/studio3d`), never the whole suite;
- the generated-content check (`build.mjs --check`);
- the content check, against its accepted baseline of 22;
- the model validator, only when models change;
- the new automatic player, which is a plain function with no browser;
- one browser look per visible change, in the stages that change what you see.

Never without asking you: performance measurements, full playthrough matrices, publishing, webcam runs.

Recommendation: yes.

Answer: 2026-11-09, "yes to all." (He was asked whether he accepts the recommended answers in block B, after reading this file. So: yes.)

**B2. Where sessions stop for your look.** The branch's habit is that every build stops for your look. Most of this plan's stages change nothing you can see. Recommendation: sessions stop for you only in these places, and everything else runs on to the next stage while you read the evidence notes when you like.

- At the end of four stages, for you to look at what was built: S09 (the editor), S11 (milestone A), S12 (milestone B) and S13 (sharing).
- Partway through six stages, for a decision only you can make: S12 before it writes any number or safety text a student will see; S15 between its two halves (existing glassware rebuilt, then new sizes); S17 twice, before it writes any chemistry value and, with a written design, before anything a teacher or a student sees changes; S18 for the size of the budget and before any measurement on a real device; S19 for which pack comes next and once in each pack before it adds anything to shared code or data; S20 before its first half, which touches shared code.
- Whenever a stage finds it would have to change a file that ships today, change shared code in a way not listed in B3, or change the plan itself.

Answer: 2026-11-09, "yes to all." (So: yes, sessions stop only in the places listed above.)

**B3. Additions to shared code.** Your standing rule is to ask before any change to the runtime or the registries. The plan needs these, all additions, none a rewrite:

1. An exported helper so the automatic player can ask the runtime for the expected result of a calculation (S02). Probably not needed: reading the code shows the player can learn the answer by trying the step and reading what the runtime records. It stays on this list only as a fallback, and the session tells you if it uses it.
2. A new kind of calculation whose arithmetic is declared as data: named inputs, constants, the arithmetic, a tolerance (S06). Without it, every new quantitative experiment needs a developer. It is one new branch beside the existing ones in the runtime's reducer (`src/runtime/reducer.ts`), one new file for working the arithmetic out (`src/runtime/formula.ts`), and a shape check in the validator (`src/domain/validation.ts`). No existing branch changes. If the session finds it also needs a line in `src/domain/atomRegistry.ts`, it asks you first.
3. Splitting the atom registry and the role registry into small source files, merged by a build step into the same two files as today, byte for byte (S16). The app keeps reading the same files.
4. New atoms or roles only if a generic part cannot be written without one. The session asks you then, with the reason.
5. A declared table of which step-parameter names get a per-copy name, only if S03 finds two copies of a part actually sharing a name. The session asks you then, with the evidence.
6. The first half of S20: the hand-kept copy of the runtime's decision order (`deriveActionEffectContract` in `src/domain/atomRegistry.ts`) has its ordered part written once as a list, proved by one test file outside the 3D folder, run alone, that compares old and new for every step in the catalogue, plus a test that the runtime agrees with the list. The runtime itself is not edited. Behaviour must not change at all. The session asks you when S20 starts, and may recommend the smaller version (the agreement test only, no edit to shared code) if that turns out to give the same protection.

The compiler and the reducer are otherwise left as they are.

Recommendation: yes to 1, 2 and 3 now; 4, 5 and 6 case by case.

Answer: 2026-11-09, "yes to all." (He accepted the recommendation as written. So: yes to items 1, 2 and 3. Items 4, 5 and 6 are NOT approved in advance; ask him each time, with the reason.)

Item 5, asked 2026-11-10 from S03 (status/S03.md, question 1): "Yes, scope it." (So: the 3D build gives `measurementPrefix` a per-copy name, its table being `PER_COPY_PARAMETER_NAMES` in `src/domain/compositionValidation.ts`. The 2D paths pass nothing and compile as before, because the 2D paper chromatography lab goes through the same compiler with prefixes it does not keep. The shipped chromatography experiment keeps its two prefixes and compiles to the same lab. Built the same day; recorded in the repository's DECISIONS.md.)

**B4. New 3D content.** The plan adds generic 3D parts, presets and a generated catalogue file under `public/techniques-3d/`, the three shipped experiments saved a second time as editable documents under `public/labs-3d/documents/` (so the Studio can open them as examples), and one new experiment for milestone B. Every 3D file that ships today stays byte for byte the same, and the build check proves it. If a stage finds a shipped file would have to change, it stops and asks. New sizes of glassware (S15) and new materials are asked about one by one when they come up.

Recommendation: yes.

Answer: 2026-11-09, "yes to all." (So: yes to the new 3D content listed above. New glassware sizes, new materials and any change to a shipped file are still asked about one by one.)

**B5. The experiment for milestone B.** It must be new, and buildable from the hard-water chain's parts by changing only materials, equipment choices, wording and the formula.

- Recommended: sulfate in a water sample, weighed as barium sulfate. Same shape as hard water (measure, transfer, precipitate, filter, dry, calculate), different reagents, a different formula. It tests exactly what the vision needs and nothing else.
- Alternative: separating sand and salt. It reorders parts, which is a good test, but needs an evaporation part that does not exist in 3D yet.
- Or one you name.

Answer: 2026-11-09, "yes to all." (So: the recommended one, sulfate in a water sample, weighed as barium sulfate.)

**B6. How an experiment is shared.** Recommended: both a file the teacher can send or upload anywhere, and a link that carries the whole experiment inside it when the experiment is small enough, so no server is needed. Where shared experiments are hosted for a real class is a later decision of yours; S13 only builds the mechanism.

Answer: 2026-11-09, "yes to all." (So: the recommended form, both a file and a link that carries the experiment inside it. Hosting is not decided.)

**B7. Two sessions at once.** The plan supports two sessions working at the same time, each in its own working copy of the branch, with a written rule for merging. Recommendation: yes, at most two. If you prefer one at a time, the plan works unchanged in single file.

Answer: 2026-11-09, "yes to all." (So: yes, at most two sessions at once.)

**B8. Pushing.** The standing rule is to commit locally and push only when you ask. All work stays on this computer until then, which is fine for handing over between your two accounts here. Recommendation: keep the rule; ask sessions to push the branch when you want a backup.

Answer: 2026-11-09, "yes to all." (So: the rule stays. Commit locally; push only when he asks.) Changed 2026-12-13, when the work moved to cloud sessions: "PR per session" (each cloud session pushes its own branch and opens a pull request into `claude/lab-studio-3d`; Emil merges). The rule above still holds on the laptop.

## C. Raised later by sessions

Sessions: add new questions here only after asking Emil in the conversation and writing them in your own status file. Date each one.

### C1. The oven door with two ovens (S05, 2026-11-10; shared runtime, B3 does not cover it)

When a step puts something into an oven or takes it out, the runtime checks the door of the first oven on the bench, not the oven the step names (`src/runtime/reducer.ts`, the `ovenOf` lookup near line 2774). So an experiment with two ovens fails at the second one: "The oven door is closed", with its door open. The part checks found it with two copies of the drying part. Every shipped experiment has one oven, so nothing shipped is affected.

The fix is to look up the oven the step names. It changes an existing branch of the reducer.

My recommendation: yes, as a small runtime fix in whichever stage first composes two ovens (or before S12, so a new experiment cannot hit it). It would also clear the one error `c3d:check -- --parts` reports today.

Answer: 2026-11-10, "Yes, fix it later" (asked in the S05 session: should a later stage fix the two-oven door check in the runtime?). So: a later stage may change the reducer's `ovenOf` lookup to use the oven the step names, as recommended above, and then remove the drying line from `acceptance.test.ts`. No stage has it yet; recorded in the repository's DECISIONS.md.

### C2. The 5 mL lost when wetting the filter paper (S03's finding, left open by S05, 2026-11-10; shipped-file change)

"Wet the paper" in the filtering part rinses 5 mL onto the paper but names nothing to catch it, so the runtime drops the water. Fixing it means naming a receiver in that step. The water drains through the paper, so the receiver would be the flask under the funnel. It changes `filtration-practice.json` and `filtration-3d.json`, and the end state of the two experiments that use them (their fingerprints would move).

My recommendation: yes, with the flask under the funnel as the receiver, in a stage that may change shipped files with your yes.

Answer: 2026-11-10, "Yes, use the flask" (asked in the S05 session: should a later stage send the wet-paper rinse into the flask under the funnel?). So: a later stage names `erlenmeyer-flask-250ml-1` as the receiver of the "Wet the paper" step in the filtering part, rebuilds `filtration-practice.json` and `filtration-3d.json` from `scripts/practice3d/parts/filtration.mjs`, updates the two experiments' fingerprints in `golden/labs.json` (the question said they would move), and removes the wet-paper warning from `acceptance.test.ts`. No stage has it yet; recorded in the repository's DECISIONS.md.

### C3. Approving the sulfate experiment's design (S12, 2026-11-15; numbers, safety text, new materials)

S12 stops after its written design. The design is the first section of `planning/2026-09-23_lab-studio-3d/evidence/C3D_S12_MILESTONE_B_EVIDENCE.md` (commit a7e7f70). It covers:

- the hard-water chain of six parts, with new words;
- the shipped bench, plus a waste beaker labelled "Barium waste";
- molar masses of 96.06 and 233.39 g/mol, from the CIAAW abridged table;
- a teacher-set barium sulfate mass of 0.0121 g, labelled "Barium sulfate mass (the model's value)". It is what a 20 mL sample at the EPA's 250 mg/L sulfate level gives;
- an expected answer of 249.01 mg/L, with a tolerance of 0.5 mg/L;
- five safety notes for barium chloride, toxic if swallowed and harmful if inhaled, from a 2024 supplier SDS;
- three new materials (Water sample, Barium chloride solution, Barium sulfate);
- one expected fix: the drying part may send the filtrate to a waste beaker instead of the sink. Its default stays the sink, so shipped files do not change.

My recommendation: approve it as written.

Answer: 2026-11-15, "Approve as written" (asked in the S12 session: approve the sulfate design, numbers and safety text as written?). So: S12 builds the experiment from the design as it stands, with the three new materials in its own document and the drying part's waste-beaker choice; shipping it is asked at the end of S12. Recorded in the repository's DECISIONS.md.

### C4. Letting the filtrate go to a waste beaker: one new shared action (S12, 2026-11-15; shared code, B3 item 4)

The drying part's step "Pour the filtrate down the sink" can pour only into a sink. Its action in the shared action list (`atom.transfer.filtrate-to-drain` in `src/domain/atomRegistry.json`) needs the role "waste-drain", and that role allows only a lab sink. The sulfate design you approved (C3) sends the barium filtrate to a beaker labelled "Barium waste". As built, the experiment's own step pours barium down the sink, against its own safety note. This is gap 2 in `planning/2026-09-23_lab-studio-3d/evidence/C3D_S12_GAPS.md`.

The fix has two halves:

- Shared code: one new action in the shared action list, "Collect the filtrate in the designated waste container". Its roles are the receiving flask and the existing role "waste-receiver", which already allows the waste beaker.
- 3D-only code: the drying part offers the waste beaker for the filtrate's job. When a teacher chooses it, the step pours into it under the new action, and the step's words follow.

The sink stays the default, so every shipped technique and experiment stays byte-identical. The generated parts library changes. The runtime and the role list do not.

My recommendation: yes. Without it, the sulfate experiment cannot ship.

Answer: 2026-11-15, "Yes, add it" (asked in the S12 session: may I add the shared "collect the filtrate in a waste container" action?). So: S12 adds the one action to the shared action list and the waste-beaker choice to the drying part, with the sink as the default, then rebuilds the sulfate experiment in the Studio with the "Barium waste" beaker and reruns its test and playthrough. Shipping it (C5) is still to be answered. Recorded in the repository's DECISIONS.md.

### C5. Shipping the sulfate experiment (S12, 2026-11-15; new content, B4)

"Determine Sulfate in Water" is built, tested and played through. For now it lives only as evidence, under `planning/2026-09-23_lab-studio-3d/evidence/`. Shipping it would add it to the 3D experiments students can open, beside hard water, filtration and paper chromatography in `public/labs-3d/`.

My recommendation: ship it once C4 is closed. It would be rebuilt in the Studio with the waste beaker, and its test and playthrough rerun on that build. Shipped as it is now, it would pour barium down the sink.

Update, 2026-11-15: C4 is closed (`4d7fce5`) and the rebuild is done (`58c8c86`). The Studio rebuilt it with the "Barium waste" beaker and no sink, and said "Students can complete this: 59 steps" with the one known warning. Its test passes 8 of 8 on that build, and the rerun playthrough finished all 59 steps. So the recommendation stands with nothing left before it: ship the rebuilt experiment (`S12_browser_build_waste.experiment.json`).

Answer: 2026-11-16, "Yes, ship it" (asked in the S12 session: should "Determine Sulfate in Water" ship to the 3D experiments students can open?). So: S12 ships the rebuilt experiment as the fourth 3D experiment, its document in `scripts/practice3d/experiments/` and its built files in `public/labs-3d/`, with its id set at shipping to `determine-sulfate-in-water`, the name the Studio gave its file. Recorded in the repository's DECISIONS.md.

### C6. When Share tells the teacher to use the file instead of the link (S13, 2026-11-16)

Share shows the link and warns, above a set length, that some tools cut links that long and the file is safer. The brief left the number to Emil. Measured with a 41-character address: intro filtration 2,490 characters, hard water 3,175, sulfate 4,263, paper chromatography 6,647. The file always works.

My recommendation: keep the warning at 8,000 characters for now, and lower it if a class finds a link cut short in the tools its students use.

Answer: 2026-11-16, "Yes, all three" (asked at the end of the S13 session: accept the three S13 recommendations as written?). So: the Share dialog keeps its warning at 8,000 characters; lower it if a class finds a link cut short. Nothing to change. Recorded in the repository's DECISIONS.md.

### C7. Model answers travel inside the share (S13, 2026-11-16)

The link and the file carry the whole experiment document, model answers included, because the student's browser checks that the experiment plays to the end before it offers Start. A student who opens the file in a text editor, or unpacks the link, can read them. The Share dialog says so to the teacher.

My recommendation: accept it for now. Hiding the answers needs a server or a signed check, which is the same kind of decision as hosting.

Answer: 2026-11-16, "Yes, all three" (asked at the end of the S13 session: accept the three S13 recommendations as written?). So: shared experiments keep carrying their model answers, and the Share dialog keeps saying so. Hiding them would be a new decision, like hosting. Nothing to change. Recorded in the repository's DECISIONS.md.

### C8. Results download only in shared experiments (S13, 2026-11-16)

The results sheet gains "Your name (optional)" and "Download results" beside Print only in an experiment opened from a share. In the shipped-experiment list and the Studio's preview the sheet is as it was, with Print.

My recommendation: keep it so. A results file means something when a teacher handed out the experiment and reads the file against it.

Answer: 2026-11-16, "Yes, all three" (asked at the end of the S13 session: accept the three S13 recommendations as written?). So: the results download stays in experiments opened from a share; the shipped-experiment list keeps Print only. Nothing to change. Recorded in the repository's DECISIONS.md.

### C9. The spatula in the scoop's place (S14, 2026-11-16; one Blender module's data, no model file)

The drying part lets a teacher swap the metal scoop for the spatula (S05). The spatula's model did not say which end does the work, so the player would aim it, and dip it into the solid, by its middle; S14's new check said so in `c3d:check -- --parts`. The choices were to mark its working end in `tools/blender/equipment/spatula.py`, or to have the catalogue stop offering the spatula for that job.

My recommendation: mark its blade end. It is a fact about the real spatula, and it keeps the teacher's choice.

Answer: 2026-11-16, "Mark its blade end" (asked at the end of the S14 session: "For the spatula in the scoop's place, which fix should a later stage make?"). So: `spatula.py` gives its working end (`tipMm`) at the flat blade, rebuilt into the registry with no model file change, and the spatula finding goes from `acceptance.test.ts`. Done in S14 the same day; recorded in the repository's DECISIONS.md.

### C10. New glassware sizes (S15, 2026-11-16; new 3D content and shipped-file changes, B4; shared code and roles, B3 item 4)

Beakers, graduated cylinders and Erlenmeyer flasks now each have one builder driven by a table of sizes, and every existing model was proved unchanged (evidence: `C3D_S15_GLASSWARE_FAMILIES_EVIDENCE.md`). A new size is now a row taken from a named glassware catalogue, plus a few lines. Asked at the end of S15's first half, in five parts:

1. Which sizes first. Suggested order, by my judgement of school use (the shipped experiments only name sizes that already exist, so they cannot rank new ones): 100 mL beaker, 10 mL graduated cylinder, 125 mL Erlenmeyer flask, then 50 mL beaker, 50 mL graduated cylinder, 400 mL beaker.
2. A shared test insists every kind of equipment has a 2D picture. My recommendation: let that check skip kinds marked 3D-only (a small change to `src/equipment/visualCatalog.ts`). The alternatives are borrowing the nearest size's 2D picture, which would show the wrong capacity in 2D, or a separate 3D-only equipment list, which is a much larger change.
3. For each size, these additions, none changing an existing entry: a definition in `src/equipment/catalog.ts`; its id in the same roles as its nearest sibling (`src/domain/equipmentRoleRegistry.json`); its id in the attachment points that accept that sibling (`src/domain/interactionZones.ts`); and the two generated shipped lists that then change (`public/capabilities/v2/manifest.json`, `public/techniques-3d/catalogue.json`).
4. Which pack each size joins, so the model check looks at it. My recommendation: its family's pack (beakers and flasks pack 2, cylinders pack 1), through a small addition to `tools/blender/inventory_pack.ts`.
5. A model's recorded source hash, which is also the browser's cache key, covers its own module and the shared library but not the family builders, so editing a size's row would not change it. My recommendation: include the builders in the hash (`tools/blender/labeq/export.py`). Shipped files keep their current hashes until they are next rebuilt.

Answer: 2026-11-16, "Top three, all yes" (asked at the end of S15's first half: "Which new glassware sizes should S15 build first?", with the buttons "Top three, all yes" and "100 mL beaker only"). So: the 100 mL beaker, the 10 mL graduated cylinder and the 125 mL Erlenmeyer flask, and the recommendation in parts 2 to 5: the 2D picture check skips kinds marked 3D-only; each size gets the listed additions; each joins its family's pack; the source hash covers the family builders. Recorded in the repository's DECISIONS.md.

### C11. Each attachment spot is listed twice (S15, 2026-11-16; shared code, B3 item 4)

While the 125 mL flask was being added, the parts check refused it under the funnel, although C10's additions had put it in `src/domain/interactionZones.ts`. An attachment spot's list of what it accepts is kept in two places: `src/domain/interactionZones.ts`, read by the 3D bench and by the Studio's list of choices for a job, and the owning item's own entry in `src/equipment/catalog.ts` (its `snapZones`), read by the runtime when a student sets something down and by the technique validator. C10 part 3 named only the first. The 100 mL beaker, already committed, had the same gap on the hot plate's deck; no part uses that spot yet, so nothing failed.

My recommendation: add each new size to the same spots in `catalog.ts` too, three additions inside existing entries (the funnel stand's receiving spot, the ring stand's burette receiver, the hot plate's deck). The alternative was to take the new sizes off those spots in `interactionZones.ts` instead, so the flask would be offered only as Transfer Liquid's beaker and Filter a Precipitate's mixture beaker.

Answer: 2026-11-16, "Add to both lists". So: `a0a8110` adds the 100 mL beaker to the hot plate deck's catalogue entry, and `9b83e15` adds the 125 mL flask to the funnel stand's and the ring stand's. Two lists that must agree stay a trap for the next size; S15's evidence suggests building one from the other, or a test that they agree. Recorded in the repository's DECISIONS.md.

Follow-up, 2026-11-18: Emil asked to carry on with the recommendations "while considering sustainable development of lab_studio". `b11eb8a` makes `src/domain/interactionZones.ts` the one list: the catalogue copies each spot's kinds from it, so a new size goes there only. A test checks the two agree; the catalogue as loaded is byte-identical. Recorded in the repository's DECISIONS.md.

### C12. The older cylinders' heights (S15, 2026-11-18; shipped-file change, B4)

S15's evidence found the 25 mL and 100 mL graduated cylinders shorter than DURAN's, with no source for their sizes: 150 mm and 212 mm tall, against 167 mm and 256 mm for DURAN's tall form, while the new 10 mL cylinder follows DURAN at 137 mm. Asked in the conversation as "Move the older 25 mL and 100 mL cylinders to DURAN's tall-form heights?". It changes two shipped models, the registry and one sentence in the parts library.

Answer: 2026-11-18, "Yes, move both". `8261225`: the 25 mL cylinder is 167 mm high (cat. no. 21 396 14) and the 100 mL one 256 mm high with a 29 mm tube (cat. no. 21 396 24); the funnel seat in the 25 mL cylinder rose with its rim, and the funnel's stem now ends above the 25 mL line instead of below it. Recorded in the repository's DECISIONS.md.

### C13. Rebuilding the capability manifest (S15, 2026-11-18; shipped-file change, B4)

S15's evidence found the capability manifest (`public/capabilities/v2/manifest.json`) six kinds behind, from work before S15: the 1 L reagent and sample bottles, the 1 L and 2 L distilled water bottles, the heat-safe pad and the sink were in the equipment catalogue but not in this generated list, so `npm run capabilities:check` reported drift. It lists only items with a 2D picture, so S15's 3D-only sizes do not enter it. Asked in the conversation as "Rebuild the capability manifest to add the six older items it is missing?".

Answer: 2026-11-18, "Yes, rebuild it". `fadde4e` adds exactly those six entries; nothing else in the file changed. Recorded in the repository's DECISIONS.md.

### C14. Regenerating the atom and role documentation page (S16, 2026-11-20; generated documentation)

S16's evidence found `docs/atomic-steps.md` out of date since S15: the 100 mL beaker, the 10 mL graduated cylinder and the 125 mL Erlenmeyer flask had been added to roles in the registry without regenerating the page, so the content check printed "STALE" for it. Asked in the conversation as "Regenerate the stale docs/atomic-steps.md as its own commit?".

Answer: 2026-11-20, "Yes, regenerate it". `56688b9` regenerates the page with `npm run content:docs`; the 23 changed lines are all role-table rows, each gaining only those three sizes. Recorded in the repository's DECISIONS.md.

### C15. Which atomic masses the chemistry table uses (S17, 2026-11-20; a chemistry number, B2)

S17 starts a small table of substances under `src/studio3d/chemistry/`. The repository already used two atomic-mass tables: the runtime's molar masses (`src/runtime/calculations.ts`: calcium carbonate 100.0869, sodium carbonate 105.9884, calcium chloride 110.984) follow exactly from IUPAC's 2007 table, and the sulfate experiment's formula constants (96.06, 233.39) cite the current CIAAW table. Asked in the conversation as "Which atomic masses should the chemistry table use?", recommending IUPAC 2007, with the current CIAAW table as the alternative (calcium chloride would become 110.978, and step 4's agreement with the runtime would fail).

Answer: 2026-11-20, "IUPAC 2007, as built". So: `atomicMasses.json` keeps IUPAC's 2007 values (Pure Appl. Chem. 81, 2131-2156 (2009)) and `substances.json` its eight molar masses as committed in `b0aa3ff`. The sulfate experiment's 96.06 and 233.39 are unchanged; the table's 96.0626 and 233.3896 round to them. Recorded in the repository's DECISIONS.md.

### C16. Working out the precipitate's mass from amounts (S17, 2026-11-20; what teachers see, B3)

S17's step 5 design, `planning/2026-09-23_lab-studio-3d/proposals/C3D_WORKED_OUT_MASS_DESIGN.md` (dae4cc4). Three amounts on the precipitation part (how much of the tested substance the sample holds in mg/L, the reagent's strength in mol/L, the sample's volume) would give the mass of solid through the new chemistry table; a typed mass always wins, and no shipped experiment changes. Asked in the conversation with four recommendations: work the mass out in the shared build step so it follows the "Before you start" page at class time (the brief had the Studio fill it once, which would not follow that page); let `catalogue.json` gain one line on the precipitation part; default sodium carbonate to 0.50 mol/L from the 2D inquiry and give barium chloride no default; refuse when the reagent runs out first.

Answer: 2026-11-20, "Yes, all four". So step 6 builds the design as recommended: worked out in the shared build step, the one added line in `catalogue.json`, sodium carbonate 0.50 mol/L and no barium chloride default, and a refusal when the reagent runs out first. Recorded in the repository's DECISIONS.md.

### C17. The provisional lines for a heavy bench (S18, 2026-11-21; a number that decides when the Studio warns)

S18 counts what each 3D model costs to draw (triangles and draws, read from the model files; nothing was measured) and adds the costs up for an experiment's starting bench. The heaviest shipped benches are sulfate's 147,960 triangles and hard water's 150 draws. The Studio now warns, and never blocks, when a bench passes twice that, 295,920 triangles or 300 draws ("This bench is heavy to draw"), and says it "will probably be slow" past four times, 591,840 triangles or 600 draws. Both lines are guesses, marked provisional in `src/studio3d/check/benchBudget.ts`. To make them real, someone opens three benches on the weakest device students use (the shipped sulfate experiment, and share links with its wet work repeated 3 and 5 times) and reads the frame rate while turning the view. The ten-minute recipe is in `planning/2026-09-23_lab-studio-3d/evidence/C3D_S18_PERFORMANCE_BUDGET_EVIDENCE.md`. It is a performance measurement, so it needs your go-ahead.

Recommendation: keep the lines as they are, still marked provisional, and run the measurement when the weakest device is to hand. The warning never stops anyone, so a line that is somewhat off costs little meanwhile. Alternatives: run the measurement before relying on the lines at all, or set other multiples now.

Answer: 2026-11-21, "Measure first". Measure on the weakest student device before relying on the lines; this is the go-ahead for the evidence note's measurement only. The lines stay provisional until the readings come in. Recorded in the repository's DECISIONS.md.

Update 2026-11-21: not measured. Asked to switch this computer's Wi-Fi to Private, Emil answered "Can't change it", and then "I don't have any student laptop to check." He asked to continue, so S18 is done with the lines as they are, still marked provisional. The measuring page stays ready for a later run, and the go-ahead still covers that one measurement. Recorded in the repository's DECISIONS.md.

### C18. The order of the new part packs (S19, 2026-11-21; the order of work)

S19's first part is done. `scripts/practice3d/coverage.mts` (commit `3710447`) wrote `reference/COVERAGE.md` in this folder. Of the 42 techniques the 2D catalogue lists, 7 are Studio parts and 5 more play in 3D without being parts; 30 do not play in 3D. Of the 17 shipped 2D experiments, 3 are already remade in 3D, so 14 remain. Every atom and role the 2D techniques use is already in the shared registries, so a part that keeps them adds none. The weighing refusal the brief warned about no longer happens: it was fixed on 2026-09-24 (the D4 exception in the repository's DECISIONS.md), and weighing set up alone now plays to the end. The 3D player performs ten of the eleven step types; it has no control for readings over time (`recordTimeSeries`), which one step in the whole catalogue uses. By a rough measure (techniques sharing at least 60 per cent of their atoms count as one), the 42 come to about 27 distinct bench techniques and 6 that are records and calculations only.

The report puts the techniques that are not parts into nine packs and ranks them by experiments unlocked per unit of work. A unit is one model to make, one ability a model lacks, one step kind the 3D bench has never shown, or one technique to make into a part. Each pack is counted after the ones above it, so a shared model counts once; the figure in brackets is its cost if it went first. In the report's order:

1. **Heating and mass change** unlocks Purifying a Mixture with Green Chemistry for 1 unit. The 3D practice "Heat and Reweigh a Carbonate Mixture" already plays; it only has to become a generic part. No models, no new step kinds, nothing asked of shared code. One caution: the 2D experiment plays in a route of its own with its own model, so remaking it in 3D may need more than this part.

2. **Temperature and time** (hand warmer, gas syringe with marble chips) unlocks the Hand Warmer and Marble Statue experiments for 17 units: 11 new models (calorimeter assembly, hot plate stirrer, polystyrene cup and its cover, probe thermometer, stir bar, 2 L water bottle, stopwatch, stopper with delivery tube, gas syringe, marble chips) and 4 step kinds. One of them is readings over time, which needs a new control in the 3D player, the largest kind of addition the brief names.

3. **Titration** (indicator endpoint, redox, beverage, formal pH-volume, curve analysis) unlocks four experiments (Acid-Base Titration, fruit juice and soft drinks, hydrogen peroxide, titration curves) for 36 units: 10 models (burette, ring stand with clamp, pH meter, the acid, base and indicator bottles, sample rack, dropper bottle, pH paper, data collection interface), a reading on the 250 mL beaker, and 20 step kinds. Most of those are titration operations the runtime already performs but the 3D bench has never shown: read the burette, deliver, swirl, record a point, judge the endpoint, immerse and read a pH probe. For shared code: the runtime keeps each titration trial in a record of its own beside the vessels' contents, which is the brief's open question, so this pack would begin with a proposal to you, not a part. The curves experiment also plays in its own 2D route. Four of the five techniques share most of their steps, so one titration part with presets looks possible.

4. **Qualitative tests** (bonding in unknown solids, Quick Ache property evidence, equilibrium rainbow) unlocks Equilibrium Rainbow and Bonding in Unknown Solids for 15 units (20 first): 8 models (conductivity tester, magnet, melting point apparatus, 1 L reagent bottle, thermometer, reagent tray, Luer Lock syringe and its locking nail) and 4 step kinds, three of them the rainbow's "stress the equilibrium" steps. New models and bench work; no player change.

5. **Colour and absorbance** (the Blue #1 and crystal violet techniques, Beer's law, transmittance) unlocks Blue #1 Spectroscopy and Crystal Violet Rate Law for 16 units (22 first): 2 models (permanent marker, 1 L water bottle) and 4 step kinds, all of types the player already performs (a repeated photometer reading, a dilution that reports its factor, a stock check, an analysis calculation). The spectrophotometer and cuvette have models already, and Analyze Transmittance already plays. Its ten techniques fold into fewer parts: one calibration group, one dilution-series group, and two that are calculations only. No player change.

6. **Dissolving a metal for colorimetry** (brass) unlocks the Brass experiment for 8 units once the packs above are done (11 first): 1 model (the paired colour-depth comparison), 3 abilities on shipped models (the watch glass and the cuvette must pour or deliver drops), and 3 step kinds. Changing shipped models needs your yes (B4). It is best done after absorbance, as presets of those parts plus a dissolving step.

7. **Extraction and recovery** (Quick Ache extraction, design approval, analysis) unlocks Quick Ache Relief, with pack 4's property evidence, for 17 units (21 first): 4 models (separatory funnel, Büchner funnel, side-arm flask, vacuum source) and 10 step kinds (shaking, venting and settling the funnel, draining a layer, handling the fractions).

8. **Weighing and making solutions** (weigh, make a solution, dilute, hard-water practice preparation) unlocks nothing alone, for 5 units (6 first). Three of them already play in 3D; no models; one step kind (dissolving). It makes the generic parts other packs can build on: absorbance's dilution series and standard solutions could be presets of these, and the practice preparation is one of the five techniques What Makes Hard Water Hard? needs.

9. **Vacuum filtration and drying to constant mass** (hard-water gravimetry, tablet separation, vacuum filtration, two-stage drying, the two-sample inquiry, plan approval) completes What Makes Hard Water Hard? for 10 units once the packs above are done (18 first): a rubbing alcohol bottle, 3 step kinds (into and out of the oven as instrument steps, and rinsing a fraction) and 6 parts; going first it would also make the Büchner funnel, flask and vacuum source. Vacuum filtration shares most of its steps with the Filter part, so it may be a preset of it.

Recommendation: start with the packs that need no player change and few models, because the count treats a model (Blender, a review render and your yes) and a player control as one unit each, the same as writing a part. The order: heating and mass change; weighing and making solutions; colour and absorbance; titration, begun with the proposal on its trial record (a session in seat B could write that proposal while seat A does the first three); vacuum filtration and drying; qualitative tests; extraction and recovery; dissolving a metal; temperature and time last, for its eleven models and the new player control. The first four packs then unlock seven experiments with no change to the player. Alternative: the report's order as printed, which reaches nine experiments in its first four packs but begins with eleven models and a player change.

Answer: 2026-11-22, "Recommended order". So the packs go: heating and mass change; weighing and making solutions; colour and absorbance; titration, begun with the proposal on its trial record; vacuum filtration and drying; qualitative tests; extraction and recovery; dissolving a metal; temperature and time last. Each pack still stops once before it adds anything to shared code or data. Recorded in the repository's DECISIONS.md.

### C19. Stirring a solid until it dissolves, and pouring from a volumetric flask (S19, 2026-11-22; shared registry data and shared validation)

The weighing and solutions pack has made three of its four techniques into Studio parts: Weigh a Solid, Make a Solution and Dilute a Stock Solution (commit `bc3fe94`). An experiment composing all three plays to the end with the right chemistry: 1.060 g of sodium carbonate made up to 100 mL, then a 0.100 mol/L stock diluted tenfold to 0.0100 mol/L (`planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_WEIGHING_EVIDENCE.md`). Two things need your yes before the pack can go further.

**1. The stirring step in Hard-Water Practice Preparation.** This is the fourth technique, the practice run for What Makes Hard Water Hard?. The student weighs about 2 g each of sodium carbonate and calcium chloride into two beakers, adds 20 mL of water to each, and is told "Stir until sodium carbonate dissolves" (and the same for calcium chloride). The 2D technique writes that step as a pour of water from the distilled-water bottle, with the stirring rod named only in the instruction. In 3D it would play as just that: a second pour of water while the card tells the student to stir. Making it honest needs two small changes to shared code and data:

- the shared validation (`src/domain/validation.ts`) accepts only "swirl" as the way a solid is dissolved through the step card; it would also accept "stir";
- the registry's dissolving step for a beaker (`atom.dissolve.solid-in-solvent`) allows only a pour; it would also allow the step card, as the swirl in Make a Solution does.

The runtime already dissolves a named solid in its vessel, and the 3D player already shows a stirring rod moving in a beaker, so nothing else outside 3D changes. The 3D-only work is to show the stir for this step and then write the part.

Recommendation: yes, let a solid be dissolved by stirring, with the two changes above. Alternatives: build the part as 2D wrote it, with no shared change, accepting that the bench shows a pour of water where the student should be stirring; or leave the technique for now, so the pack ends at three parts and What Makes Hard Water Hard? waits on it as well as on the vacuum filtration pack.

**2. A volumetric flask as a source to pour from.** Dilute takes its stock from a bottle, because the shared "liquid source" role does not list a volumetric flask. So in the test experiment, Dilute starts from a bench bottle of the same 0.100 mol/L solution instead of the flask Make a Solution has just made. Adding the volumetric flask to that role (after checking that its 3D model can pour) would let the two parts chain directly. The colour and absorbance pack's standard solutions and dilution series would chain the same way.

Recommendation: yes, add the volumetric flask to the liquid source role. Alternative: keep the bench bottle; it works, but the made solution and the diluted one are not linked.

Answer: 2026-11-22, "yes to both, go with the recommendations" (given in the session that started the pack, which relayed it). So: a solid may be dissolved by stirring, with the two shared changes above, and the volumetric flask joins the liquid source role once its model is checked to pour. Recorded in the repository's DECISIONS.md.

### C20. The stopper on the flask Dilute pours from (S19, 2026-11-22; a design choice in 3D code, no shared change)

With C19's yes, Dilute now takes its stock from the flask Make a Solution has just filled, and the test experiment plays to the end with the right chemistry (`planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_WEIGHING_EVIDENCE.md`). One thing is wrong on the bench. Make a Solution ends, rightly, with its flask stoppered and turned over ten times. Dilute then begins by pouring a working portion out of that flask, and nothing takes the stopper out first. The runtime does not stop a pour from a stoppered vessel, so the experiment plays and its numbers are right, but on the 3D bench the student would tip the flask with the stopper still in it.

A part cannot add a step only when its stock happens to arrive stoppered, and an experiment's own steps between parts can only be records, calculations or teacher approvals. The shared registry already has the right step, "Remove the stopper from a vessel" (`atom.place.remove-stopper`, written for the 2D transmittance dilution), and its roles fit a volumetric flask and its stopper. So whichever way is chosen, nothing outside 3D changes. The ways to fix it:

- **Dilute takes the stopper out when its stock arrives stoppered.** Make a Solution's hand-on would say it passes its flask stoppered, and Dilute would carry one extra first step, "Take the stopper out of the stock flask", that the Studio includes only when the stock is handed on stoppered. The student does it on the bench, and the teacher has nothing to remember. It needs a small new feature in how parts are written and composed, all of it 3D code.
- **The teacher can put a bench step between two parts.** An experiment could hold "Take the stopper out" (and perhaps other single steps) between parts. It is more general, but the teacher has to remember it, and the experiment format grows a new kind of step.
- **The 3D player lifts the stopper by itself for the pour.** The quickest, but the student never learns the step, and the bench would show something the record does not.
- **Leave it** until the colour and absorbance pack, whose standards and dilution series will chain from flasks the same way, and decide then.

Recommendation: the first, Dilute takes the stopper out when its stock arrives stoppered. It keeps the step honest for the student at no cost to the teacher, and the absorbance pack's chains get it for free. This does not hold up the weighing pack, which is done; it would be built as a small follow-up.

Answer: 2026-11-22, "Take stopper out" (Emil, in the session that built the pack). So Dilute gets one extra first step, taking the stopper out of its stock, which the Studio includes only when the stock is handed on stoppered. Built in 3D code only; if it turns out to need shared code or data, the work stops and asks again. Recorded in the repository's DECISIONS.md. Built 2026-11-22 in `f56e9a5`, 3D code only, with no shared change: the test experiment now takes the stopper out and completes in 33 steps (`C3D_S19_WEIGHING_EVIDENCE.md`, "The stopper on the stock flask (C20)").

### C21. The colour and absorbance pack: the numbers and safety steps no shipped file gives, and two models (S19, 2026-11-22; chemistry numbers and safety text a student sees)

The pack's first part is done: Mix a Dilution from Measured Volumes (commits `004d068` and `17e2789`). It mixes one standard of a dilution series in a test tube: the student measures stock and then water in a 10 mL cylinder, pours each into the tube, stoppers it, turns it over to mix, and works out the concentration in micromolar. A saved experiment of four copies makes the shipped crystal violet series' four standards (5, 10, 15 and 20 micromolar from the 25.0 micromolar stock) and plays to the end in 36 steps with the right numbers (`planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_ABSORBANCE_EVIDENCE.md`). Placed after Make a Solution, it takes the stopper out of the flask first, as C20 made Dilute do.

A correction to C18, which guessed the standards would be presets of the weighing pack's Make a Solution and Dilute. They are not. The shipped series mixes measured volumes of stock and water straight into test tubes, with no volumetric flask, so it became a part of its own. Its steps are the ones Analyze Transmittance of a Dilution already plays in 3D. The shipped crystal violet and Blue #1 series measure with a 10 mL graduated pipette, not a cylinder; a pipette version is a follow-up, not a question.

The rest of the pack needs a number or a safety instruction that no shipped file gives, so the pack stops here. There are four questions, each with a recommendation.

**1. The wavelength the photometer is set to.** One reading part would cover Beer's Law Calibration, Blue #1 Percent-Transmittance Measurement and Crystal Violet Spectrophotometer Calibration, and Crystal Violet Kinetics would build on it. The readings themselves have a source. The shipped crystal violet experiment gives absorbances of 0.19, 0.381, 0.57, 0.762 and 0.95 for 5, 10, 15, 20 and 25 micromolar. It also gives eight kinetics readings, from 0.397 at 15 s down to 0.032 at 225 s, taken every 30 s after 5 mL of the stock is mixed with 5 mL of 0.200 M sodium hydroxide. All of these are marked as a "teacher-approved simulator profile". The wavelength has no source. The crystal violet experiment has the student choose one and the teacher approve it, and the Blue #1 experiment records one with no number. The 3D photometer shows its wavelength on its display, so the part needs a default that students will see. The only wavelength in the repository is 630 nm, in a 3D test of Analyze Transmittance, and that is test data.

Recommendation: give the wavelength for each dye from your own lab handouts. The values usually quoted are about 590 nm for crystal violet and about 630 nm for Blue #1. If your handouts agree, say so and those become the defaults, with a teacher setting to change them. Alternatives: the student picks the wavelength and the teacher approves it, as the shipped crystal violet experiment does (closer to the original, but the part then carries an approval step, and the automatic check needs a model answer); or the setting starts empty, and a teacher must type a wavelength before the experiment plays.

**2. Treating the crystal violet waste.** The shipped Crystal Violet Waste Treatment has the student pour 10 mL of leftover crystal violet into a waste beaker and bleach it with 10 mL of 0.200 M sodium hydroxide. The student then neutralises the excess base with 1 mL of "teacher-approved neutralizing acid" and follows "the local disposal rule". The technique itself marks the acid, the pH target and the disposal rule as unresolved ("Investigation 11 confirmation point 6"). Students would read these instructions on the bench. The pH check is a notebook record, so no pH paper model is needed.

Recommendation: from your school's procedure, name the acid and its concentration, the pH the student checks for, and one line of disposal rule. Alternatives: build it with the shipped wording as it stands, so the teacher names the acid aloud; or leave waste treatment out of 3D for now, so the crystal violet experiment ends after the readings.

**3. The Blue #1 stock concentration.** Blue #1 Standard Dilutions mixes eight ratios of stock to water in 10 mL test tubes, from 10 mL of stock with no water down to no stock with 10 mL of water. The new part already covers the six mixed ratios. The shipped technique leaves the stock's concentration "not authored": the teacher types it in. A Blue #1 preset needs a default, and a saved example experiment needs a number to check against. Recommendation: give the concentration of the Blue #1 stock you use, and I add a Blue #1 preset to the part. The two end tubes, all stock and all water, need the part to be able to skip its water or stock step. That is 3D work and needs no answer. Alternative: no default, so the teacher types the concentration before the experiment plays.

**4. The two models C18 counted.** C18 costed a permanent marker and a 1 L distilled water bottle. Recommendation: make neither. The marker sits on the Blue #1 bench and on three hard-water benches, but no step in any technique uses it, because the tubes are labelled through notebook records. The 1 L bottle appears only in Blue #1 Percent-Transmittance Measurement, as its water bottle. The distilled water bottle that already has a model can do that job, as it does in the new part's saved experiment. The same goes for the stopwatch on the kinetics bench and the pH paper on the waste bench: no step names either, so the 3D bench leaves them off. One consequence: the 3D bench has no clock, so the reading "at 45 s" plays simply as the next reading. Alternative: make the marker and the 1 L bottle, so the bench looks like the 2D one.

For the record, two things need no answer. The two techniques that are only calculations, Class-Pooled Blue #1 Calibration and Integrated Rate-Law Comparison, will become the experiment's own calculation steps between parts, which the experiment format already allows, once the readings exist. And nothing in this pack has needed shared code or data so far.

Answer: 2026-11-22, "1. go with recommended default wavelength values. 2. leave the waste treatment out of 3d for now 3. teacher types it in before the experiment plays. 4. go with recommendation of making neither." (given in the session that started the pack, which relayed it). So: (1) the photometer defaults to 590 nm for crystal violet and 630 nm for Blue #1, as teacher settings that can be changed; these are the commonly quoted values, which Emil accepted, not figures from his handouts. (2) Crystal Violet Waste Treatment stays out of 3D for now, by his choice, so the crystal violet experiment ends after the readings. (3) The Blue #1 stock concentration has no default; the teacher types it in before the experiment plays. (4) No new models: the existing distilled water bottle stands in for the 1 L one, and the marker, stopwatch and pH paper stay off the 3D bench. Recorded in the repository's DECISIONS.md.

### C22. The colour and absorbance pack, second stop: Blue #1's numbers, the timed readings' display, and two unused bench items (S19, 2026-11-22; chemistry numbers a student sees, and one change to shared 3D display code)

Since C21, the crystal violet experiment plays in 3D, with C21's answers built in. Four new parts were added: Blank the Spectrophotometer, Read a Sample's Absorbance, Start a Timed Reaction and Read Absorbance at a Set Time. A saved experiment, `evidence/S19_cv_fading.experiment.json`, puts them together:
- it makes the four standards and fits the calibration line;
- it mixes 5 mL of crystal violet with 5 mL of 0.200 M sodium hydroxide;
- it reads the mixture at the shipped eight times, from 15 s to 225 s;
- it then runs the shipped rate-law steps.

It plays to the end in 108 steps, with nothing for the 3D check to report. The ln[CV+] plot is the straight one, so the order comes out 1 and k* 0.0119 per second, all inside the shipped tolerances. It leaves out the 25 micromolar point, which the shipped lab reads straight from the stock bottle; that is 3D work, not a question. The commits are `9c99f31`, `b875140`, `43a729c` and `0a24b2e`; the details are in `planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_ABSORBANCE_EVIDENCE.md`.

The rest of the pack is Blue #1. It needs numbers no shipped file gives, and one fix needs shared code, so the pack stops again. There are four questions, each with a recommendation.

**1. The Blue #1 readings.** The shipped Blue #1 experiment reads percent transmittance for eight standards, and then for the sports drink. In every one of those steps, the student types the number shown on the instrument. No file holds a value, and Beer's Law Calibration is the same. That works in 2D, where the teacher's real instrument shows the number. In 3D, the spectrophotometer's display has nothing to show, so the student would be typing a number they cannot see. The crystal violet readings work only because the shipped lab gives them.

Recommendation: give the eight percent-transmittance readings, 10 mL stock down to 0 mL stock, from your handout or class data. Give the sports drink's reading too. They become teacher settings with these as defaults, and the evidence note will say they are yours. Alternative: leave Blue #1 out of 3D for now; crystal violet already covers calibration and kinetics. Or the student types a value as in 2D, with the 3D display left blank, which I do not recommend.

**2. The Blue #1 stock concentration.** C21 said: no default, the teacher types it in before the experiment plays. That cannot be built as it stands. Every setting in the Studio, and every field on the setup page before an experiment plays, starts with a value; there is no "empty, must be filled" setting. A saved experiment also needs a number to build and check. Making a setting start empty, with play refused until the teacher fills it, means changing shared 3D code: the setup page and the Studio's settings.

Recommendation: give the stock concentration together with the readings in question 1, as a default the teacher can change, like the wavelength. That needs no shared change. Alternative: make the shared change so the setting starts empty, which is a small piece of 3D work, with tests, needing your yes. Or leave Blue #1 out for now, as in question 1.

**3. The timed readings show no number on the instrument.** The 3D spectrophotometer's display shows the reading the teacher prepared for the cuvette in its slot. It takes that reading from the first read step that names the cuvette (`src/studio3d/adapters/instrumentDisplay.ts`). In the fading, one cuvette is read eight times, so all eight would show 0.397. For now, the timed reading part shows no number, and the student reads each value in the notebook.

Recommendation: let me change the display so it shows the reading of the next read step not yet done, not the first one. In every shipped 3D experiment each cuvette is read once, so nothing they show changes; tests would prove it. The timed part would then show each reading. It is 3D code only, but every 3D experiment shares it, hence this question. Alternative: leave the display blank for timed readings.

**4. The sample rack and the data collection interface.** These are two more items that sit on a shipped bench, but no step uses them, like the marker in C21. The sample rack is on the Blue #1 dilution bench and the data collection interface on Beer's Law Calibration's. They show up in the coverage report because the pack now goes first in its suggested order. The report charges the first pack for models it shares with later ones, which is why the pack's count of models went from 2 to 5. The pH paper is the fifth, already off the bench by C21. Recommendation: make neither, as with the marker. Alternative: make both.

For the record, two things need no answer. Nothing in the pack has changed shared code or data, no shipped 3D file has changed, and no new model was made. And question 3's display fix, if you say yes, would not touch the runtime.

Answer: 2026-11-23, "C:\Users\EmilJivishov\Projects\virtual_lab\experiments\spectrophotometry_3D\v2-studio For the blue stock concentration and the ratings refer to the app in this path. And for the other ones, for the items 3 and 4, go with the recommendations." (given in the session that started the pack, which relayed it; "ratings" means the readings). So: (1) and (2) the Blue #1 stock concentration and the percent-transmittance readings, for the eight standards and the sports drink, come from Emil's own Blue #1 spectrophotometry app (`virtual_lab\experiments\spectrophotometry_3D\v2-studio`, read only), as defaults a teacher can change, like the wavelength, so no shared change is needed; the evidence note gives each figure's file and line there. (3) Yes: the 3D spectrophotometer display shows the reading of the next read step not yet done, with tests proving every shipped 3D experiment shows what it showed before. (4) Neither the sample rack nor the data collection interface is made. Recorded in the repository's DECISIONS.md.

### C23. Titration: the trial record, the models, and how the student adds titrant (S19, 2026-11-23; a proposal on shared runtime code, four new models, and one design choice)

C18 put titration fourth and said the pack begins with a proposal on the runtime's titration trial record, not with a part. This is that proposal. To write it I read the runtime's titration code and the five titration techniques. Then I played the four shipped titration experiments through the 3D player's own step path with a script, which changed no file. Nothing has been built or changed yet.

**How a titration trial works today.** One function in the shared runtime performs every titration step: read the burette, add titrant, swirl, watch the colour, read the pH, record a point, and decide whether to go on (`executeTitrationStep`, `src/runtime/titrationProcedure.ts:29`). It keeps a short record for each trial: how much titrant has gone in, the points recorded, the colour last seen, and whether the endpoint was accepted. That record is not a second world beside the bench. Every step also changes the vessels themselves:

- adding titrant moves real liquid from the burette into the flask (lines 145 to 165), so the burette's level falls and the flask's rises;
- the burette readings are worked out from what is in the burette: 50 mL less what is left in it (lines 120 and 255);
- swirling writes the flask's colour onto the flask's contents: clear, pale pink or dark pink, or for permanganate faint pink, purple or colourless (lines 166 to 184);
- reading the pH writes the number onto the pH meter's own contents, marked as worked out by the simulator (lines 191 to 200).

The 3D bench already draws each vessel's liquid from its contents (`src/studio3d/adapters/runtimeToScene.ts:211`), and a colour the runtime sets wins (`src/equipment/liquidRendering/styles.ts:19`). Every one of those titration colours is in the shared palette already (`src/equipment/visualStateRegistry.json`, for example line 1764). The 3D instrument display already has a way to show a pH the runtime worked out (`src/studio3d/adapters/instrumentDisplay.ts:263`), written in advance for this pack.

**Your four questions, answered.**

*Can the burette's delivered volume, the flask's colour and the pH come from the vessels' contents?* The volume already does. The colour and the pH are shown from the vessels' contents too, but which colour and which pH is decided from the trial record and the titration's chemistry settings. The colour depends on how much has gone in compared with the equivalence volume, and the pH is worked out from the acid's and base's concentrations and the volume added (`calculateAcidBasePh`, lines 176 and 196), not from what is dissolved in the flask. For the student this makes no difference: what they see always matches what they did. Working the colour out from the flask's dissolved substances instead would mean rewriting the runtime's acid-base chemistry for both players, a large change that buys nothing a student would notice.

*What would a 3D titration part need that the shared runtime does not give it?* Very little. My script played Acid-Base Titration to the end: 24.8 mL of 0.100 M NaOH to a faint pink, a pH of 8.73 at the endpoint, and the acid worked out as 0.0992 M, which the experiment marks correct. That is 34 of its 38 steps; the other four are the start-again path, which was not needed. Determining Hydrogen Peroxide Concentration played to the end too, with three standardisations at 9.8 mL and then the two samples. So did the fruit juice experiment, including its pH curves and the choice of equivalence point. Exploring Acid-Base Titration Curves played its trial to the end and then stopped at its own analysis questions, which only its 2D page answers. In 3D they would become the experiment's own notebook steps, which the 3D experiment format allows.

One step snagged in shared code, the same one in all four experiments. The burette's first step is "Drain any residual titrant to the approved waste receiver": a pour out of a burette that is empty at the start. The runtime means to allow it, and answers "The receiver is already empty; no material was transferred" (`src/runtime/reducer.ts:3402` to `3409`). But the check every bench action passes first, in both players, refuses a pour from an empty vessel before the runtime sees it (`src/runtime/interactionIntents.ts:383` to `395`). My script did that one step directly to get past it.

Three smaller limits stop nothing now. The burette readings assume a 50 mL burette (lines 120 and 255). The flask counts as under the burette only in the spot named for it on the ring stand with clamp (line 103). And the check that the filling funnel is out of the burette names the funnel (line 109). All three are fine while the 50 mL burette is the only one.

One more limit affects only the automatic check, not students. To accept the endpoint, the colour must have been watched for the teacher's persistence time, 5 seconds by default, and the runtime measures that with the computer's clock (lines 188 and 248). A student simply waits. The automatic check plays every step at once, so it needs a clock of its own that it can move forward. That is 3D check code.

Everything else is already there. When a part is copied into an experiment, the composition step gives every titration name a copy of its own: the trial, the burette, the flask, and the steps the loop goes back to (`src/data/compileLabComposition.ts:233` to `236`). Three standardisations can therefore be three copies of one part. The Studio's part check already accepts titration chemistry settings (`src/studio3d/check/checkPart.ts:43`). And the 3D step card already performs titration steps, with their number boxes and choices (`src/studio3d/player/stepRules.ts:244`).

*Can one part with presets cover the four similar techniques, as the coverage report guessed?* Yes. Acid-Base Titration to an Indicator Endpoint, Redox Titration, Beverage pH-Volume Titration and the formal pH-volume trial all run on the same function and share most of their steps. One part, "Titrate to an Endpoint", could have a preset for each: the indicator endpoint, the permanganate endpoint, a pH curve where the student picks the equivalence point, and the formal curve with no indicator. Preparing the burette (rinse it, fill it, clear the tip, check for bubbles) would be a part of its own, so an experiment does it once and its titrations use the filled burette. The long experiments then become several copies of the titration part, with their own calculation steps between them. The fifth technique, Titration Curve Analysis, uses an older drop-by-drop mechanism and a data collection interface, and no shipped experiment uses it, so I would leave it out. That also takes two items off C18's count: the data collection interface and a reading on the 250 mL beaker.

*What is the smallest shared change that would let it work?* None is needed. Leave the "drain any residual titrant" step out of the 3D part. In 3D the burette always starts empty, so the step would do nothing, as the runtime itself says.

**Question 1: the trial record.** Recommendation: keep the runtime's titration trial record as it is and change no shared code. The 3D bench shows the trial through the vessels, which already works, and the part leaves out the drain step, which could only ever drain an empty burette. Alternative: change one condition in the shared check (`src/runtime/interactionIntents.ts:383` to `395`) so that a pour the technique marks as allowed to be empty goes through when the vessel is empty, as the runtime intends. The drain step could then stay in 3D, where the student would see it do nothing. The change is in code both players share, so it would come with a test. Either way the same four experiments are unlocked once their models exist: the models are the real gate.

**Question 2: which models to make.** The coverage report counts seven: the unknown acid bottle, the 0.100 M NaOH bottle, the phenolphthalein dropper, the 50 mL burette, the ring stand with clamp, the pH meter and the indicator dropper bottle. Four are enough:

- the 50 mL burette. Nothing can stand in for it: it is the only kind the shared burette role allows;
- the ring stand with burette clamp. The shared role for the burette's support does allow our existing ring stand, but the spots where the burette mounts and where the flask sits under it exist only on the clamp version (`src/domain/interactionZones.ts:125` to `127`). The new model could reuse most of the existing ring stand;
- the pH meter, for the pH readings in three of the four experiments;
- the phenolphthalein dropper. The shared indicator role allows only it and the indicator dropper bottle, and neither has a model. No step in any technique uses the fruit juice bench's indicator dropper bottle, so that one needs no model.

The acid and NaOH bottles need no models. Our existing reagent bottle and sample bottle can stand in for them, as the shared roles already allow, each with its label (for example "0.100 M NaOH"). As in C21 and C22, items on a shipped bench that no step names stay off the 3D bench: the fruit juice bench's sample rack, pH paper and indicator dropper bottle, and the pipette pump and stirring rod on two of the benches.

What each set of models unlocks:

- the burette and the ring stand with clamp alone: Determining Hydrogen Peroxide Concentration, which uses no indicator and no pH meter;
- adding the pH meter: Exploring Acid-Base Titration Curves as well;
- adding the phenolphthalein dropper: Acid-Base Titration and the fruit juice experiment as well, so all four.

Recommendation: make all four, one at a time in that order, so the hydrogen peroxide experiment can be built and checked first. Alternatives: instead of the ring stand with clamp, add the burette's and flask's spots to the existing ring stand, which saves one model but changes shared data (`src/domain/interactionZones.ts`). Or, instead of the phenolphthalein dropper, add the existing Beral pipette to the shared indicator role, which changes shared registry data and needs a source note. I do not recommend that one: students add indicator from a dropper bottle.

**Question 3: how the student adds titrant.** The runtime adds titrant in amounts: the student says how much, from 0.01 mL up to the teacher's largest addition (1 mL by default). In 2D the student types the amount. In 3D the first version would do the same on the step card, while the bench shows the burette's level fall and the flask's colour change. A stopcock the student holds open, turning time into volume, would be a new control in the 3D player, which is the largest kind of addition (C18). Recommendation: the amount on the step card first, and a stopcock control later as its own question, if you want one. Alternative: build the stopcock control as part of this pack.

**Numbers and safety text.** Nothing here needs a figure from you. Every number a student would see comes from a shipped file: the concentrations and volumes, the endpoint window of 0.05 mL, the 5 second wait, the largest addition, the indicator's colour-change pHs of 8.2 and 10, and the acetic acid constant with its NIST source. The safety notes would come word for word from the four shipped experiments, which all carry them, including the hydrogen peroxide experiment's warnings on permanganate and 6 M sulfuric acid. The shipped techniques leave the waste route and the preparation steps to the teacher, as settings that read "Instructor-defined ... required before running". In 2D the teacher must fill them in on a setup form before the experiment runs. In 3D they would be teacher settings that no step shows the student, so they raise no question now.

While waiting, I build only what needs no answer: teaching the automatic check to play a titration's add-swirl-decide loop, with a clock of its own for the 5 second wait. Every titration part needs that whatever you decide, and it is 3D check code only.

Answer: 2026-11-23, "Yes, all three" (asked "Go with all three of C23's recommendations?"; given in the session that started the pack, which relayed it). So: (1) the runtime's titration trial record stays as it is and no shared code changes; the 3D part leaves out the "drain any residual titrant" step. (2) Four models, one at a time, in this order: the 50 mL burette, the ring stand with burette clamp, the pH meter, the phenolphthalein dropper. The acid and NaOH use the existing reagent and sample bottles with their labels; no indicator dropper bottle is made, no burette spots go on the existing ring stand, and the Beral pipette does not join the indicator role. (3) The student types the amount of titrant on the step card; a stopcock control is a separate question for later, not part of this pack. The pack still stops again for a new role, an attachment point, any change to an existing shared entry, or a number or safety text with no source. Recorded in the repository's DECISIONS.md.

### C24. The burette's scale: a line every 0.1 mL, as real 50 mL burettes have (S19, 2026-11-23; a question on one rule of the model check)

Making the 50 mL burette (C23) runs into one rule. The model check requires a scale's smallest step to equal the catalogue's precision (`tools/blender/validate_equipment3d.py:186`, following "Graduation steps follow the catalogue precision" in AGENTS.md's asset rules, from decision U9). For the burette that precision is 0.05 mL (`src/equipment/catalog.ts`, `burette-50ml`). But real 50 mL burettes are marked every 0.1 mL and read to half a line. DURAN's 50 mL class AS burette has 0.1 mL lines and a tolerance of ±0.05 mL, 750 mm tall (Buch & Holm item 7022044), with a scale about 500 mm long (Hirschmann's DURAN 50:0.1 mL class AS, part 9.270 163). The shipped 2D burette says the same: its scale has 0.1 mL lines, and its comment calls the 0.05 mL "the simulator's 0.05 mL reading resolution", kept separate (`src/player/BuretteReadout.tsx:31` to `33`). So the catalogue's 0.05 mL is how finely a student reads the burette, not how far apart its lines are.

Recommendation: draw the real 0.1 mL lines, and give the model check one named exception for the burette, worded like its two existing exceptions for the funnel stand and the capillary spotter (`TRANSIENT_FILL`, line 50 of the same file): the burette's lines are 0.1 mL apart and its catalogue 0.05 mL is the reading resolution. The catalogue stays as it is, and the check still holds every other model to the rule.

Alternatives: draw a line every 0.05 mL, 1,000 lines half a millimetre apart, which no real 50 mL burette has and which would blur together on screen; or draw 0.1 mL lines but tell the check 0.05 mL, which would make the model's record say something untrue.

Meanwhile I build the burette's shape and the ring stand with burette clamp, which need no answer. The burette is committed once you answer, because the check must pass before a model is committed.

Answer: 2026-11-23, "Yes, both" (asked "Go with the recommendations for both C24 and C25?"; given in the session that started the pack, which relayed it). So the 50 mL burette is drawn with real 0.1 mL lines, and the model check (`tools/blender/validate_equipment3d.py`) gets one named exception for the burette, worded like its two existing exceptions: its lines are 0.1 mL apart and the catalogue's 0.05 mL is the reading resolution. The catalogue stays as it is, and every other model still follows the rule. Recorded in the repository's DECISIONS.md.

### C25. Dragging the pH meter: carry it at the height it rests at (S19, 2026-11-23; a question on a small change to the 3D bench's code)

The pH meter (C23) is one model: a benchtop meter's case, with the electrode hanging from a holder arm beside it. Its sizes come from Sper Scientific's benchtop meter 860031 (216 x 178 x 57 mm) and Sensorex's pH1400 electrode (12 mm across, 150 mm long). Its origin has to be the top of the electrode, because that is the point the 250 mL flask seats it by (`erlenmeyer-ph-probe-zone`, 10 mm above the rim), and from there the case reaches 167 mm down to the bench beside the burette stand. Seated in the flask it stands right, and resting on the bench it is lifted by those 167 mm (`benchRest`, which the funnel and the pipettes already use), so it stands on its case.

While it is being dragged, though, the bench draws every carried item with its origin 16 mm above the surface under the pointer (`LIFT_MM`, `src/studio3d/bench/input/useBenchCarry.ts:112`, applied in `previewCarry`, `src/studio3d/bench/BenchEngine.ts:1895`). For the meter that puts the case and the electrode about 150 mm under the bench top until it is let go, so the student drags a meter that has mostly vanished into the bench. Every titration technique that uses the meter drags it at least twice: from the shelf to the bench, then into the flask.

Recommendation: one small change in `previewCarry`: an item that rests upright and lifted (a `benchRest` with no turn, which only the pH meter has) is carried raised by its resting lift, so it is dragged as it stands, with its case just above the surface. The funnel (turned over) and the pipettes, pencil, rod and paper (lying flat) are carried exactly as now, and resting, seating and the shelf are untouched. A unit test pins it.

Alternative: change nothing and accept the dip while it is dragged; the meter is drawn right again as soon as it is let go.

The meter model is the same either way, so I commit it now; the change waits for your answer, and the titration parts that drag the meter come after it.

Answer: 2026-11-23, "Yes, both" (asked "Go with the recommendations for both C24 and C25?"; given in the session that started the pack, which relayed it). So `previewCarry` (`src/studio3d/bench/BenchEngine.ts`) carries an item that rests upright and lifted (a `benchRest` with no turn, today only the pH meter) raised by its resting lift, so it is dragged standing on its case; everything else is carried as now, and a unit test pins it. The change is its own commit, before any part that drags the meter. Recorded in the repository's DECISIONS.md.

### C26. The fruit juice bench does not fit on the shelf (S19, 2026-11-24; a change to how the 3D shelf places items, and two bench items the shipped lab keeps apart)

The fruit juice experiment ("How Much Acid Is in Fruit Juice and Soft Drinks?") is put together from the pack's parts and plays to the end: both drop-count practices, the planning questions, the burette, two trials of each beverage with the pH read after every addition, and every result passing (0.0992 M acid in each trial). But the automatic check refuses it with one error: "Quantitative NaOH burette does not fit on the shelf at the start."

The reason is room. The experiment keeps every bench item the shipped lab's steps use: 17 of them. The ring stand and the pH meter stand at the side station; the other 15 go on the shelf's two tiers. Each tier has 1,132 mm of room, 2,264 mm in all. The 15 items take 2,350 mm with the gaps between them, and the 50 mL burette alone takes 750 mm, because it lies along a tier. So they cannot all fit, however they are arranged. The shelf also places items in the order the teacher added them, so the burette, which comes after the two practices' items, finds both tiers already partly filled, even on a bench where a better arrangement would fit. A teacher building this experiment in the Studio would get the same refusal, with no clear way out.

Two bench items can be shared without changing what the student does. The shipped lab has two bottles of the same 0.10 M NaOH, one for the practices and one for the burette; one bottle can serve both. And it has two fresh test tubes for the two practices; the HCl practice ends by emptying and rinsing its tube, so the acetic acid practice can use that tube. That brings the shelf down to 2,136 mm.

Recommendation: share those two items, and change the shelf so that, when the items in the teacher's order would not fit, it places the longest items first and then the rest where there is most room, keeping each tier's left-to-right order as before. No experiment that fits today moves, because none of them overflows; the change is in 3D code only (`src/studio3d/adapters/shelfSpots.ts`), with a test.

Alternatives: share the two items and change no code, adding the burette's part first and moving it after the practices, so the burette is placed on the shelf before the small items (this fits; a teacher would not know to do it). Or keep the shipped lab's 17 items and make the shelf longer or give it a third tier: a change to the shelf model and to every experiment's shelf layout, a larger piece of work for later with its own look; until then the fruit juice experiment would not ship as a checked experiment.

Answer: 2026-11-24, "Recommended" (his answer to C26; given in the session that started the pack, which relayed it). So the fruit juice experiment uses one bottle of the lab's 0.10 M NaOH for both practices and the burette, and one test tube for both practices, which the HCl practice empties and rinses before the acetic acid practice uses it. The 3D shelf (`src/studio3d/adapters/shelfSpots.ts`) places the items longest first, each on the tier with more room left, when the teacher's order would overfill a tier, and each tier still runs left to right in the teacher's order. A test pins that no shelf that fits today moves: of the 51 shelves the 3D labs, parts and saved experiments start with, only the fruit juice one changes. Recorded in the repository's DECISIONS.md.

### C27. The pH curve's stability review can finish a weak acid's curve before its steep rise (S19, 2026-11-24; shared runtime code, not urgent)

The titration curves experiment's trial ends when the student picks "Finish after stability review", and the runtime (`src/runtime/titrationProcedure.ts`, shared with the 2D player) accepts that once three things hold: some recorded addition moved the pH more than 0.12, the last two additions each moved it 0.12 or less, and at least 6 mL has been added since the addition that moved it most. It judges "moved it most" by the change in pH per recorded addition, not per millilitre. So with the weak acid (0.08 M acetic acid against 0.1 M NaOH), a first addition of 5 mL moves the pH by 1.35 and counts as the steep part; small additions just before equivalence at 20 mL move it by 0.05 each and count as levelled off; and by 19.2 mL more than 6 mL has been added since the first addition. The runtime then accepts a curve that never reached its steep rise. The weak base pairing does the same at 17.95 mL (equivalence 18.75 mL). The strong acid pairing, the one the shipped lab uses, is not affected: its largest change before equivalence comes from the last large addition (20 to 24 mL), just before the small ones, so 6 mL past it already lies beyond the jump at 25 mL.

I found this when the 3D automatic player, which finishes as soon as the runtime allows, stopped short of equivalence with the weak pairings. I changed only the 3D player (commit 532f145): it now finishes a formal curve only once it is a millilitre past equivalence, as a student would, and both weak pairings now run through their steep rise. A student in either player can still finish early.

Recommendation: judge the steep part by the pH change per millilitre (each change divided by the volume of its addition) instead of per addition, in the runtime's stability review. A large first addition then no longer counts as the steep part, and the student must carry on through the real jump and 6 mL past it. It needs no chemistry number and does not reveal the equivalence volume. It is a change to shared code that the 2D player uses too, so it is yours to decide; nothing in the pack waits on it.

Alternative: leave the runtime as it is and note the limit in the lab's teacher notes, since the shipped lab's default pairing is not affected.

Answer: 2026-11-24, "Recommended" (his answer to C27; given in the session that started the pack, which relayed it). So the runtime's stability review (`src/runtime/titrationProcedure.ts`) takes as the steep part the recorded change with the largest pH change per millilitre added, instead of per addition; the rest of the review is unchanged. Committed in eb9cca4 with runtime tests, and recorded in the repository's DECISIONS.md. Measuring it before the commit showed it does more than this question said for the strong acid and less for the weak pairings: see C28.

### C28. What judging the steep part per millilitre does, measured: all of the strong acid's early finishes closed, the weak pairings' only partly (S19, 2026-11-24; shared runtime code, not urgent)

Before committing C27's change, I measured where the stability review first lets a curve finish, under the old rule and the new one, for the shipped titration curves lab's three pairings with its settings (a 25 mL sample, additions of 0.1 to 5 mL, two changes in a row of 0.12 pH or less, 6 mL after the steep part). I tried a few regular ways of adding titrant, and 20,000 random ways mixing additions of 0.1 to 5 mL. The pH values are the runtime's own model.

- **C27's own case is fixed.** Adding 5 mL portions to a millilitre short of equivalence, then 0.1 mL: the acetic acid curve now finishes at 26.10 mL instead of 19.20 (equivalence 20.00), and the ammonia curve at 24.85 instead of 17.95 (equivalence 18.75).
- **The strong acid was affected after all, and is now fixed.** C27 said the shipped lab's default pairing was not affected. It was, for some ways of adding: 5 mL first and then 0.5 mL or 1 mL at a time finished the hydrochloric acid curve at 11 mL of 25, because the first 5 mL (0.18 pH) counted as the steep part. In the random runs the old rule finished it before equivalence about a quarter of the time; the new rule never did. Where the old rule finished it after equivalence, the new one finishes at the same volume, as in the shipped run (31.10 mL).
- **The weak pairings can still finish early.** Adding 1 mL or 0.5 mL at a time from the start, both rules finish the acetic acid and ammonia curves at 7 mL, long before equivalence. The start of a weak acid's curve rises about 0.5 pH per mL, faster than its buffer region's 0.1, so the start passes for the steep part and the buffer region for the levelled-off part. In the random runs the weak pairings finished before equivalence a little over half the time under either rule, slightly more often under the new one.
- **One new, rare way to get stuck.** In under half a percent of the random weak-pairing runs, and in none of the strong acid's or of any regular way of adding, the review can no longer accept the curve: a tiny addition just past the jump is steeper per mL than the jump itself was, yet moves the pH 0.12 or less, and nothing later is steeper. The student must choose "Dispose and restart trial". The old rule never did this.

What changes in 2D: the 2D player's route for the formal pH curve technique, and any 2D lab a teacher composes with it, use this runtime code and change the same way. The shipped titration curves lab is played on its own 2D page, which works the steep part out per addition in its own code and never reaches this review, so it is unchanged; it now judges the steep part differently from the runtime. The 3D automatic player's runs are unchanged.

Recommendation: keep C27's change and change nothing more now. Closing the weak pairings' early finish needs the review to know how steep a real jump is: a smallest pH change per mL for the steep part, a chemistry number no shipped file gives, which would need a source. I tried one rule that needs no new number (a flatter interval must come before the steep part). It stops every regular early finish, but in the random runs it left 6 to 8% of the weak-pairing trials unable to finish, so I do not recommend it.

Alternatives: give a source or a number for how steep a real jump must be, and it becomes a teacher setting with a test; or undo C27's change (one revert of eb9cca4) if the rare stuck trial matters more than the strong acid's early finishes.

Answer: 2026-11-24, "Recommended" (his answer to C28; given in the session that started the pack, which relayed it). So C27's change (eb9cca4) stays and no code changes. The weak pairings' early finish with steady small additions and the rare stuck trial stay as known limits in the titration evidence note, open until someone has a sourced figure for how steep a real jump is. Recorded in the repository's DECISIONS.md in 86836fe.

## The vacuum filtration and drying pack (S19 pack 5, 2026-11-24)

Emil said on 2026-11-24, when this pack started: "Do not ask questions for new 3d model, go ahead with it. For other changes, go with the best recommendation without asking. Ensure to have fast and high quality work. Do not waste tokens/limits during your work. Avoid unnecessary work." So the pack asked nothing. Each choice it would have stopped for under the stage brief is written below with what was done; none waits for an answer, but any can be undone or changed. The pack's evidence note is `planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_VACUUM_EVIDENCE.md`.

### C29. Three new models: the Büchner funnel, the side-arm filter flask and the vacuum pump

The 2D experiment's suction filtration needs all three. The Büchner funnel is glazed porcelain for 90 mm paper, with a perforated plate and a black rubber adapter on its stem; off the flask it lies rim-down, as a funnel is set down. The filter flask is the 250 mL Erlenmeyer's shape with a heavier wall and a glass hose olive, made by the same builder (which now takes a size override; the Erlenmeyers rebuild unchanged). The pump is a small grey benchtop pump, 200 × 140 × 150 mm, with no maker's name, and a black hose that drops to the bench; the hose is not drawn joined to the flask, because the step card confirms the connection, as the 2D technique does. The rubbing-alcohol bottle and the permanent marker the 2D bench lists were not drawn: no step of the experiment uses them.

Answer: decided under Emil's 2026-11-24 instruction (no question asked). Models committed with the pack.

### C30. The Büchner funnel stands upright while it sits in a flask (shared 3D bench code)

A funnel off the flask lies rim-down. Once a flask is seated under it, it must stand in its working pose, or the student sees an upside-down funnel on the flask. `runtimeToScene.ts` marks an item that holds a receiving child at one of its model's seats as in use, and `BenchEngine.ts` draws an in-use item in its working pose instead of its resting pose. Only the Büchner funnel does this today.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C31. How Filter by Suction runs

Fourteen steps, in the 2D technique's order: funnel, flask under it, weigh and record the paper, paper in the funnel, pump out, hose on, wet the paper, pour, rinse the beaker and rod, wash the solid, release the vacuum. Switching the pump on and releasing the vacuum are step-card confirmations, as in 2D. Two small things were needed: the paper goes straight from the balance pan into the funnel in one move (`moveFromHolder`), as Dry and Weigh lifts the paper onto the watch glass; and the shared rinse step names no receiving vessel for a Büchner funnel, since neither the registry nor the 2D vacuum technique gives one.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C32. Dry to Constant Mass adds one more heating and weighing, and the drying and filtration builders were split to share steps

The 2D technique dries, weighs, dries again and weighs again until two weighings agree. The part does Dry and Weigh's steps (lifted off the Büchner funnel instead of the gravity funnel), then one more heating, cooling and weighing, and works out the precipitate's mass from the last weighing. It does not loop: the automatic check and the model answers need a fixed run, and one extra stage is what a lab period does. To share steps without copying them, `filtration.mjs` and `drying.mjs` now build their steps from functions both funnels use; the gravity parts' published files are byte-identical.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C33. The filter flask is not offered as a container for the heating part's solids

Once drawn, the filter flask would have become a choice for the heating part's two "keep the solid" containers, which allow any flask. Its side arm stays open, so it is not a container to keep a solid in. `thermalDecomposition.mjs` excludes it, with that reason; the heating part's files are unchanged.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C34. The automatic check clears a full seat before placing (shared 3D check code)

The experiment weighs twice on one balance. The second weighing's boat could not go on the pan, because the first one's was still there, and the runtime refuses a full seat. A student would lift the first boat off. The automatic player (`autoPlay.ts`) now does the same: before a placement, it lifts off whatever fills the seat it aims at. Nothing that played before reached this; the parts check's output is identical before and after the change.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C35. How the hard-water experiment is put together

The 2D lab has more equipment than the 3D shelf holds, and three of its techniques (the plan approval, the two-sample inquiry and the hardness report) are questions rather than bench work. The 3D experiment:

- shares one Büchner funnel and flask, one weigh boat and one sample pipette across all three runs, lets a spatula do the scoopula's job, and starts the balance, oven, pump, funnel, flask and water bottle on the bench, so everything else fits the shelf;
- asks the plan, its approval and the lab's questions as the experiment's own steps, and works out each sample's hardness with Calculate Hardness, using the 2D inquiry technique's preconcentration factor of 200;
- uses these numbers, chosen to give the lab's own results: 19 mL of carbonate in the practice (1.71 g of precipitate), 12 mL for each sample from a 30 mL working portion, 20 mL samples, three watch glasses of 30.214, 29.876 and 30.531 g, a 0.553 g paper, and the four other class samples at 35, 70, 160 and 210 mg/L. Sample C comes out at 80 and sample D at 140 mg/L as CaCO3.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C36. Tablet Separation is kept out of 3D for now (shared 3D Studio code)

With the three models drawn, the 2D catalogue's Tablet Separation had every model and would have been listed as 3D-ready. It does not work in 3D yet: it starts the balance and the oven on the shelf, both go to the side station, and together they are 42 mm deeper than the station; and when played, it stops where the paper is lifted out of the funnel, because its 2D step does not take the paper out first. The Studio's technique list (`techniqueCatalog.ts`) now says "Not yet in 3D" for a technique whose start items the shelf and side station cannot hold, and names them. Only Tablet Separation is affected. Opening it properly needs a deeper side station (or one that turns the balance) and a runtime place that lifts an item out of its holder: a later piece of work.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C37. Three known limits are left as they are

- The second oven (C1): the oven door check finds the first oven on the bench. Dry to Constant Mass's second copy in the parts check stops there, as Dry and Weigh's does. The experiment has one oven and is not affected.
- The carbonate's dissolved salt: the precipitation step moves the reagent's volume but not what is dissolved in it, so the ledger reports 0.8987 g of sodium carbonate appearing. A fix belongs in the shared runtime.
- The wet paper's water: wetting each paper loses 5 mL with nothing receiving it, as in the gravity filter.

Each is a warning or a known failure in the checks, written in the evidence note.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

## The qualitative tests pack (S19 pack 6, 2026-11-25)

Emil said on 2026-11-24: "Do not ask questions for new 3d model, go ahead with it. For other changes, go with the best recommendation without asking. Ensure to have fast and high quality work. Do not waste tokens/limits during your work. Avoid unnecessary work." So this pack, started on 2026-11-25 ("Start pack 6"), asked nothing. Each choice it would have stopped for is written below with what was done; none waits for an answer, but any can be undone or changed. The pack's evidence note is `planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_QUALITATIVE_EVIDENCE.md`. Twelve models were made without asking: a 250 mL polyethylene NaOH bottle, a 1 L reagent bottle, a 30 mL dropper bottle, a conductivity tester, a magnet, a melting point apparatus, a thermometer, a reagent tray, a 60 mL Luer Lock syringe and its locking nail, a six-place sample rack and a box of pH paper (commit `70c1ecd`).

### C38. How the bonding experiment is put together, and instruments that show the teacher's readings (shared 3D code)

The 2D lab names no samples and leaves the amounts to the student's protocol. The 3D experiment:

- uses four knowns, one for each bond type (sodium chloride, ionic; sucrose, polar covalent; paraffin wax, nonpolar covalent; iron filings, metallic), and four blind unknowns that the teacher's release names as potassium chloride, copper, glucose and paraffin wax;
- gives each test the result the bond type predicts: in water the ionic and polar solids dissolve and only the ionic solution lights the conductivity tester's lamp; a metal does not dissolve, but the lamp lights where the electrodes touch it; the pH paper reads 7 each time; only the nonpolar solid dissolves in hexanes; only iron is pulled by the magnet; the two molecular solids melt in the melting point apparatus and the others do not;
- tests 0.1 g of each solid with 3 mL of liquid, the spatula taking each portion as a set amount, and leaves the dry test's solid in its own tube;
- keeps six tests: solubility in water, the solution's conductivity and pH, solubility in hexanes, the magnet and melting. The ethanol, hydrochloric acid and sodium hydroxide tests the 2D bench sets up are left out; they add three bottles to a full bench, and the six already separate the four bond types;
- shares one water tube and one hexanes tube across the eight samples, each emptied into the aqueous or organic waste after its test, and starts the two liquid bottles, the conductivity tester, the melting point apparatus and the two waste beakers on the bench, so everything else fits the shelf.

The conductivity tester, pH paper, magnet and melting point apparatus show the reading the teacher prepared for each sample once the sample is with them: a new display policy, "teacher-prepared-reading" (`instrumentDisplay.ts`, `displayPolicies.json`). The learner reads it and records it; nothing marks the entry against it. The automatic check picks the option an instrument shows (`answers.ts`); no earlier experiment is affected.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C39. How the equilibrium rainbow is put together

- Four of the lab's six systems: bromothymol blue, iron-thiocyanate, cobalt chloride in ethanol and soda water with methyl red. The two copper systems are left out: they need ammonia, the bench is already past its drawing line, and the four systems give all six colours. The learning goal says "four of the source-stated stock systems", and the ammonia safety notes are dropped.
- Each stress takes a 3 mL portion of its stock into its own tube; the 2D technique gives no portion size. The stocks' quantities, the stresses and the colours are the 2D technique's.
- The cobalt chloride is not weighed on a balance first: its vial holds the solid and the step adds the set 2 g, which keeps the balance off a full bench. The iron(III) chloride and phosphate are small spatula portions, as the source says.
- The iron stock is made in two steps: the thiocyanate and water are stirred together (a mixing note written for 3D), then five drops of iron(III) nitrate go in as their own step. The cobalt water stress uses a dropper bottle of distilled water.
- The syringe shows the 2D technique's colours: red, orange once the plunger is pulled back and locked, yellow-orange after shaking.
- The display uses six tubes from the evidence: red (iron with more iron(III)), orange (the soda sample), yellow (iron with phosphate), green (the bromothymol blue control), blue (bromothymol blue with base) and violet (cobalt with sodium chloride). The hot cobalt tube is blue only while hot, so the base tube stands for blue. The 2D lab's six separate selection records are one record, "Choose a tube for each colour".
- The 2D bench's reagent trays are left out (they only carry the bottles), and the large items start on the bench. With seven dropper bottles the bench draws 339,197 triangles, past the provisional line of 295,920; the check's "heavy-bench" warning is accepted.
- In the parts library, the first liquid's bottle starts with 100 mL, so the 30 mL dropper bottle is not offered for it.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C40. The new bottles in older parts' jobs (shared parts code)

The 30 mL dropper bottle and the 250 mL NaOH bottle became possible stand-ins wherever an older part's job takes a bottle. Where they hold less than the job's item starts with (the dilution and measured-dilution wash bottles, the dissolving water, the measuring-volume sample, the timed-reaction solutions and seven titration bottles), the job sheet now leaves them out with its reason, through a shared helper (`tooSmall` in `common.mjs`). Where they fit, they are a new choice: the titrant's bottle in six titration parts may be the NaOH bottle, and the indicator's bottle in three may be the dropper bottle, so nine older jobs gained a choice. The written-out "its model has ... written on it" exclusions now share one helper too (`printedLabel`); the catalogue is byte for byte the same after that change.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

## The extraction and recovery pack (S19 pack 7, 2026-11-26)

Taken under the same instruction of 2026-11-24, with no question asked. Each choice below says what was done; none waits for an answer, but any can be undone or changed. The pack's evidence note is `planning/2026-09-23_lab-studio-3d/evidence/C3D_S19_EXTRACTION_EVIDENCE.md`; commits `f5184c7`, `44f22f5` and `ba87f42`.

### C41. The separatory funnel model, and how it drains

A new model: a 250 mL pear-shaped funnel with a white stopper and a PTFE stopcock, standing in the shared support stand's iron ring (155 KB, 23,800 triangles). The ring sits higher than the ring stand's so a 250 mL Erlenmeyer flask fits under the stem. Funnel and stand are one item, as the filter funnel's stand is: the funnel never leaves its ring, and mixing and venting are steps the student records rather than hand movements. Draining leaves the funnel where it stands and carries the receiving flask under the stem's tip and back (a new pour style, "stopcock"). No falling stream is drawn.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C42. A drained layer takes its own components, and evaporation leaves a residue (shared runtime)

Two new settings in the runtime, used only by 3D parts, so no 2D lab changes:

- When a layer is drained, the teacher's setting names which components leave with it; the others stay in the funnel. Solid still suspended in the organic layer goes with the components named, since in a real funnel it dissolves into the wash when shaken.
- When the solvent is evaporated, the student says whether any is left. "No solvent left" leaves the dissolved solids behind as a wet residue whose mass is their total.

The automatic conservation check was told about both, so it does not report the drained solid as lost or the residue as appearing from nothing.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C43. The Separate Two Layers part

Ten steps: fill the funnel, add the wash, read the instructions, mix, vent, let it settle, look at the layers, say which is which, drain the lower layer, run off the upper. Bottles and cylinders that hold less than the solution or the wash starts with are left out of its jobs, with the reason written.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C44. The Recover a Solid by Evaporating part

Sixteen steps: dry the solution over a drying agent, pour it off, evaporate, say whether any solvent is left, look for a residue, then weigh the watch glass, collect the residue on it, weigh again and work out the mass by difference. The evaporation is a choice question ("Has all of the solvent gone?") rather than a volume to type, since a student cannot read 0 mL off a beaker.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C45. How the Quick Ache experiment is put together

- 1.5 g of tablet, half the 2D lab's 3.0 g, which keeps the volumes inside the 250 mL funnel and the 25 mL cylinder.
- One bicarbonate wash, not the repeated washes the 2D lab allows; that one wash takes all of the acidic component.
- The water layer is acidified with a set 9 mL of 6 M acid using the existing precipitation part, with no pH-paper end point and no cooling; the acidic solid is filtered by suction and dried in the oven with the existing parts.
- The sucrose binder goes into the wash and is not recovered, so the total recovery is 85% by design.
- The plan, its approval and the analysis are the experiment's own steps, as in the hard-water experiment. The two percentages are calculated by the runtime's existing mass-percent calculation.
- The dissolving part gained a "solvent" word (default water) so the sample can be dissolved in ethyl acetate.
- A separate 250 mL bicarbonate bottle feeds the wash, because the 1 L bottle used for the property tests cannot fill a 250 mL bottle's job. The magnesium sulfate starts on the bench so everything fits on the shelf.
- The bench draws 313,643 triangles, past the provisional line of 295,920, so the check's "heavy-bench" warning is accepted.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C46. Dissolve a Metal in Acid is its own part, not a new setting on Dissolve a Solid

The brass is dissolved by a new part made from the same builder as Dissolve a Solid: the weighed metal tipped into a beaker and rinsed in, the acid measured and poured on, stirring until no metal is left. It has two settings Dissolve a Solid does not: the solution's name ("Brass digest") and how it looks (the copper blue). Adding those settings to Dissolve a Solid itself would have broken every experiment already saved with it, because a saved experiment must hold a value for every setting, so the new part is a separate one. The defaults are the 2D lab's: 1.500 g of brass in about 6 mL of 15.8 M nitric acid. The student adds the acid (in the 2D lab the teacher does, in the hood), nothing is covered with a watch glass, and the brown gas is in the observation text only.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C47. The Rinse into a Volumetric Flask part uses the brass technique's atom

A new generic part pours a solution through a funnel into a 100 mL volumetric flask, rinses the beaker and funnel in with four 5 mL squirts, and makes it up to the mark drop by drop, then stoppers and inverts it. The flask, funnel, mark and stopper steps are Make a Solution's, now shared through one builder. The pour carries the brass technique's atom, the only one there is for pouring a whole solution into a volumetric flask; the student's text does not mention brass, but a teacher looking at atoms would see the name. The 2D lab first dilutes the digest with about 50 mL of water in the beaker; here it goes straight to the flask, which gives the same 100 mL.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C48. A mol/L version of the dilution part

The existing dilution part works its answer out in micromolar, which would read 200,000 for the 0.200 M standard. A sibling part does the same steps and works the answer out in mol/L. Both come from one builder; the micromolar part is byte for byte as before. Both measure with the 10 mL cylinder rather than the 2D lab's graduated pipettes.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C49. A Pour a Measured Portion part

The reading part pours its cuvette from a test tube, so the 0.400 M standard used as it is, and the unknown made up in the flask, each need a step that pours 10 mL into a tube first. A small new part does that (4 steps), and takes a stopper out first when the solution arrives in a stoppered flask.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C50. How the brass experiment is put together

Safety and the hood first, then the wavelength proposed and approved (635 nm), the brass weighed (1.5 g), the least acid worked out (3.98 mL) and the 6 mL approved, the brass dissolved, transferred and made up to 100 mL, the unknown and the 0.400 M standard poured, four more standards mixed, the blank zeroed and six tubes read, then the calibration line, the unknown's molarity, the copper's mass and percent (70.0%), accuracy, waste and the teacher's approval of the disposal. The readings (0.055 to 0.887 for the standards, 0.366 for the unknown) are those of Emil's copper-in-brass app and the 2D lab. The 2D lab's wavelength scan and its by-eye colour comparison are left out. 16 parts, 34 bench items, 129 steps, no warning.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C51. The gas syringe model

A 100 mL glass gas syringe clamped level on a support stand, its scale every 1 mL and numbered every 10, the plunger at zero. It is one item that stays put, as the separatory funnel is, and the reaction flask stands at a new place beside it. The 28 mm bore follows from 100 mL in about 162 mm; the barrel, wall, nozzle and clamp sizes are drawn, not from a catalogue. The plunger does not move: the readings come from the run's rate model and go in the notebook. It holds gas, not liquid, so the model checker no longer asks it for a fill shape. Commit `ee5ef39`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C52. The stopper with delivery tube model

A No. 6 one-hole rubber stopper (sizes from stopper charts) with a glass tube and polyethylene tubing, one item. The tubing bends over to the syringe's nozzle once the stopper is seated in a flask at the syringe. The tube's sizes and bend are drawn. Commit `ee5ef39`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C53. The Collect a Gas in a Syringe part

A generic part, 11 steps: the flask to the syringe, the acid measured and poured in, the gas path checked, the weighed solid tipped in, the stopper seated, the series recorded, the initial rate worked out, then the stopper out and the flask moved off. The rate model is a slot the experiment fills, so one part serves every acid. Commit `368d861`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C54. Experiment documents carry rate models

A saved experiment had nowhere to keep the gas-volume series a timed step reads. Documents now carry `kineticsModels`: the document check checks each one, the composer hands them to the lab, and sharing keeps them. Commit `1fc4683`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C55. What the marble statue leaves out

The 2, 4 and 6 M runs are kept (54 steps; initial rates 1.70, 2.62 and 3.25 mL/s from the shipped lab's rate models). Left out: the practice run (the 4 M run again), the stopwatch and its arm step (the series comes whole from the model), the connect and baseline steps (the tube meets the nozzle when the stopper is seated), scaling the series by the weighed mass (the models are for 1.3 g, about what is weighed), and the watch glass (the marble comes on its weighing boat). Commit `1fc4683`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C56. The hand warmer models

A foam cup calorimeter: two nested 8 oz polystyrene cups under a hardboard cover with a probe hole, one item holding 237 mL. A hot plate stirrer: grey housing, white ceramic top, heat and stir knobs that do not move. Sizes drawn. The catalogue's unused foam-cup-calorimeter now has a capacity, can be poured and has the probe hole; the hot plate's top also takes the calorimeter (both 3D only). The stir bar is not drawn: stirring is a step on the card. Commit `bd432f8`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C57. The hand warmer parts and experiment

Two generic parts: Find a Calorimeter's Heat Capacity (hot and cool water mixed in the cup, 20 steps) and Measure a Temperature Change on Dissolving (a weighed solid dissolved, the start and the highest or lowest temperature, the change and the heat, 17 steps); the heat capacity reaches each trial from the calibration. A shared runtime change: a "lowest" reading for a solid that cools the water, and a highest or lowest reading that names its curve is taken from that curve alone, so the calibration's readings no longer leak into a solid's. The foam cup can be a receiving vessel. Used water goes down the bench sink (the waste beaker cannot hold six runs). The experiment (128 steps): one calibration, 5.00 g each of magnesium sulfate (twice), calcium chloride, ammonium nitrate and sodium acetate; ideal temperatures 28.2, 27.9, 16.5 and 22.3 °C from CRC enthalpies of solution. Left out: the other calibration runs, the timed 15 s reading, the stir bar, the dilution before disposal and the clean-up checklists. The parts check gains 10 FAILs, all swaps to a cylinder or bottle too small for 100 mL, like the baseline's 10 mL cylinder swaps (24, was 14). Commit `400b26b and bcc0be7`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C58. A probe thermometer model with a reading window

The shipped lab reads its cup to 0.1 °C with a probe thermometer, and the glass thermometer's model has no scale the viewer can read, so the parts checker refused every read step. A new model: a pocket digital thermometer (4 mm steel probe, plastic head, reading window; sizes drawn). A new display policy, `probe-temperature`, shows the temperature the runtime recorded at the last read step done with the probe; it fits the cup's cover hole. The glass thermometer still cannot be read; a part that needs it would need its scale drawn to a readable column. Commit `400b26b`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C59. S20 takes the smaller version: an agreement test, no table

The stage brief asked for the checker's ordered chain of step kinds to be written once as a list, the checker rebuilt to read it, and the reducer checked against it, and it stopped for you before starting. The session took the smaller version: a test that plays every 3D experiment to the end (27, about 4,980 steps) and compares what each step changed with what the checker says it may change. It lists 28 kinds of step where the two disagree, each with a reason, and fails on a new one or on a listed one that stops happening. The checker and the reducer are unchanged. Two of the 28 are a runtime bug: an item in a fitting is also attached to the first item of its parent's kind on the bench (the marble statue's stopper sits in two flasks). Making the reducer dispatch from a list is left to you; the session does not recommend it now, as the test already catches a branch added to one side only. Commit `8c8f58a`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C60. Atoms for the temperature and time pack's last steps

Nine steps in the temperature and time pack's four parts had no registry atom, so the bundled catalogue policy refused each of those parts loaded on its own; `lab3d.test.ts` showed it while S20 moved test helpers. Four atoms, citing no dated plan, as the earlier 3D-only atoms do: recording a gas-volume series from the run's rate model, taking down the gas-collection apparatus, taking the probe out of the calorimeter, and pouring a used calorimeter's solution down the sink where the teacher directs it there. The parts now name them, and their hand-written effects for those steps are gone. Commit `13ec01a`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C61. One attachment per item; the first-oven bug stays

A shared runtime fix. An item seated in a fitting was also attached to the first item of its holder's kind on the bench, beside the holder it was really in: the marble statue's stopper sat in two flasks, and the brass and weighing experiments' second crucible also sat on the first balance. `resolveAttachments` (`src/runtime/attachments.ts`) now keeps one attachment per item, the item's own first. The 2D labs never have two holders of one kind, so nothing changes there. The 3D player's workaround (`heldRelations`) is gone, and so are the agreement test's two lines for the bug. The drying oven's door check still looks at the first oven on the bench (C1): it touches no shipped experiment, only a teacher's experiment with two drying parts and two ovens, and fixing it needs the runtime to remember which oven holds an item, which the 3D view would need too. Left for a later stage. Commit `8d323ee`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C63. The wetting water drains into the flask (C2 built)

C2 built, and the suction filter's wetting step catches its water too. The "Wet the paper" step that both filtering parts share now names the flask under the funnel as where its 5 mL goes: the receiving flask for the gravity filter (as you approved for C2 on 2026-11-10, "Yes, use the flask"), and the side-arm flask for Filter by Suction, which was built later from the same step and lost its water the same way. The runtime now keeps that water, so the wet-paper warning is gone from every experiment that filters, and the flask ends 5 mL fuller. The three experiments that filter by gravity (calcium carbonate, water hardness, sulfate) have new fingerprints; the four shipped filtering files and the parts list were rebuilt from the part scripts. Commit `5ab9233`.

Answer: the gravity filter's half approved 2026-11-10 (C2); the suction filter's half decided under Emil's 2026-11-24 instruction (no question asked).

### C62. Each oven step uses its own oven (C1 built)

A shared runtime fix, the one you approved on 2026-11-10 as C1. When a step puts something into an oven, the runtime now checks the door of the oven the step names, not the first oven on the bench. The runtime also remembers which oven holds the item (a new optional field on the item, `instrumentInstanceId`, cleared when it comes out; older saved runs without it fall back to the first oven, as before), so taking it out checks that oven's door, drying checks the sample is in that oven, and the 3D view draws it in that oven. A new test puts a second oven on Dry and Weigh's bench, does every step in it with the first oven shut, and checks the glass goes in, is drawn and comes out there; it fails without the fix. The two drying parts now pass as two copies, each with its own oven, and their line in the acceptance test is gone. `npm run c3d:check -- --parts` still exits 1, and is meant to: since C57 it also reports cylinders and bottles too small for a part's volume, which the acceptance test expects. No shipped experiment changes (they have one oven each). Commit `9f64993`.

Answer: approved by Emil 2026-11-10 as C1 ("Yes, fix it later"); built under Emil's 2026-11-24 instruction (no question asked).

### C64. The agreement test's leftovers: the syringe fixed, two general rules, six left

The agreement test (C59) plays every 3D experiment and compares what each step changed with what the checker says it may change; it listed 26 kinds of step where the two disagreed. One was a real miss: the five syringe steps of Lower the Pressure on a Gas Equilibrium (turn, expel, close, pull, shake) change the look and label of the soda in the syringe, and the syringe's atom said they only write a notebook line. The atom now allows the syringe and its mixture to change, and the checker treats a syringe handling step as the stress step it is. The 2D rainbow lab uses the same atom for the same five steps; it still passes, now with the truer account. The other 25 were the checker being narrower than the runtime. Widening the checker's own answer would have broken the effects that 2D labs write down by hand, which must match it exactly, so the checker's answer is unchanged. Instead a small addition beside it, `incidentalEffectDomains`, says what any step may also change: a line in the notebook, and a measurement the step itself names. Those two rules explain 19 lines, which are gone. Six remain, each an oddity of the runtime rather than of the checker: tipping a weighed solid into the calorimeter starts the temperature curve, and five steps keep a reading or a lid's state inside an item's contents (the pH meter's readout, the developing chamber's lid when closed and when opened, and the separating funnel's layers, seen and identified). Each has its reason in the test. Commit `f0735a0`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).

### C65. Two corrections after reviewing the scheduled run

A review of the scheduled run's work (C62 to C64) found two things to put right. First, the gravity filter wetted the paper before the flask was under the funnel, an order kept from the 2D lab, where the water was simply lost. Since C63 sends that water into the flask, the 5 mL went into a flask still standing elsewhere on the bench. The flask now goes under the funnel first; the suction filter already did this. The three experiments that filter by gravity were rebuilt and have new fingerprints, and a new test checks that the flask is in place and empty at "Wet the paper" and holds 5 mL after it. Second, C64's rule that any step may write a notebook line sat in shared code that only the test used, and it hid 12 kinds of physical step (the rinses, pouring through the filter, emptying to the drain, the two equilibrium stress steps, placing the pH probe) whose notebook lines the checker does not describe. A step that started writing in the notebook by mistake would have passed unseen. The rule is gone from shared code; the test keeps C64's other rule (a step that names the measurement it produces may keep it) as its own and lists the 12 kinds again, all of which still happen. The oven fix (C62) and the syringe fix stand as built. The content check gives the same 22 findings as before the scheduled run. Commits `d6c521e` and `bd6b65e`.

Answer: decided under Emil's 2026-11-24 instruction (no question asked).
