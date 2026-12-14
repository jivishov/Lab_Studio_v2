# S19 More parts, one pack at a time

- **Needs:** S05, S14. Better after S12, because milestone B shows what a new experiment really lacks. Easier after S16, because then a new atom or role is an edit to one small family file.
- **Seat:** A or B. Two packs can run at once in the two seats if they do not share a part module.
- **Runs beside:** S13, S17, S18, and another S19 pack. While a pack is making models or adding to the registries, not beside S16, S15's second half or S14 step 4, unless both status files agree who goes first.
- **Stops for Emil:** yes. Once to choose the order of packs, and once in each pack, before it makes any addition to shared code or data (step 4 of the recipe).

This stage repeats. Each pack is its own piece of work with its own status file, `status/S19-<pack>.md`, made with `node tools/new-status.mjs S19-<pack> "<title>"` from the plan folder. `status/S19.md` itself tracks only the coverage report and the order Emil chose.

## Why

After milestone B the Studio can build experiments out of six kinds of part: measure a volume, transfer, precipitate, filter, dry, calculate. High-school chemistry needs more: weighing, dissolving and making a solution to volume, diluting, heating, titrating, measuring temperature over time, measuring absorbance, testing with indicators. The 2D catalogue already describes 43 techniques; the 3D side has 15 files covering a handful of them.

The way to grow is not to port all 43. It is to add the parts that unlock the most experiments first, each one generic from the start, each one proven by the checks.

## Read first

- `PLAN.md` section 2 and `stages/S04-generic-parts-design.md`: what a generic part is (one module, a sheet, presets).
- The catalogue and two finished part modules under `scripts/practice3d/parts/`, as the pattern.
- `public/techniques/` (the 2D techniques). Read them for what a technique's steps and results are. Never write to them.
- The plan folder's `reference/CODE_MAP.md`, "Measured facts": 47 of 86 roles have a 3D model for every kind they allow; 19 have none.
- If a pack will make a model: the worktree's `AGENTS.md`, "Lab Studio 3D Equipment Asset Rules", and `stages/S15-glassware-families.md` for how a model is built, packed and validated on this computer.
- If S16 has landed: `src/domain/registry-src/README.md`. Atoms and roles are then added in the small family files and the two registry files are rebuilt with `npm run registries:build`. If S16 has not landed, an addition is a hand edit at the end of the registry file, as it is today.
- A warning about weighing: an earlier session found that a weighing setup played alone is refused by the core in both players (it reports a duplicate structured output). Check whether that still holds before planning a weighing part, and if it does, the pack begins by reporting it to Emil.

## Part one: the coverage report (do this once)

`scripts/practice3d/coverage.mts`, run with the loader, prints the report, and writes it to a file when given `--out <path>`. The script lives in the repository and must not contain the plan folder's path; the session passes it, so that the report lands at `reference/COVERAGE.md` in the plan folder. For every 2D technique:

- the kinds of step it uses (the eleven interaction types), and whether the 3D player can perform each;
- the equipment it needs, and for each kind whether a 3D model exists and has the abilities the steps need (from S14);
- the atoms and roles it uses, and whether a 3D part already uses them;
- how many shipped 2D experiments use the technique.

Then group the techniques into candidate packs, each a family that shares equipment and steps, and rank the packs by experiments unlocked per unit of missing work (models to make, step kinds to add). A likely shape, to be corrected by the data: weighing and making solutions; heating and mass change; titration; temperature and time; colour and absorbance; qualitative tests.

Stop and give Emil the ranked list with one paragraph per pack: what it unlocks, what it needs, what it would ask of shared code. He chooses the order.

## Part two: the recipe for one pack

For each part in the pack:

1. **Design the part as generic.** Its jobs, its values with units and limits, its results (id, kind, unit, label), what it hands on and what it expects to receive, its wording templates, its capacity facts. Start from the 2D technique's steps, but do not copy its equipment names into the steps: jobs, not names.
2. **Write the part module and sheet** under `scripts/practice3d/parts/`, with at least one preset that corresponds to a familiar experiment.
3. **Models.** If a job has no kind with a 3D model, the model comes first (a Blender module under `tools/blender/equipment/`, or a size row if S15 has landed). This needs Blender on the computer; without it, the part is designed around the kinds that already have models, and the missing model is listed for a later session. A model is new content and belongs in the list for Emil in step 4. Build, pack and validate it the way S15's second half does, look at its review render before committing, and never run this while another session is running Blender: both would rewrite the generated `registry.json`.
4. **Additions to shared code or data** (an atom, a role, an attachment point, a model, a step kind the player cannot perform). List them all for the pack in one message to Emil before making any, and wait for his yes. Each is an addition, never a change to an existing entry, and each goes in its own commit. A step kind the player cannot perform is the largest of these: it changes the 3D player, and if it would also need a change to the shared runtime, say so plainly in the message.
5. **Check.** `checkPart` for the part alone and for two copies of it, for every kind each job allows. `npm run c3d:check -- --parts`.
6. **Compose.** Build one small experiment in the Studio that uses the new part with existing ones. It must check clean. Save its document in the evidence folder.
7. **One look** in the browser at 1536 by 864, playing the part once.
8. **Evidence note** `C3D_S19_<PACK>_EVIDENCE.md`, and regenerate `reference/COVERAGE.md`.

A pack is finished when every part in it passes steps 5 to 7. A part that cannot be made generic within the pack is finished as "works with one equipment choice", listed as such in the catalogue with the reason, and not hidden.

## Files a pack owns

Its part modules under `scripts/practice3d/parts/`, the files generated from them under `public/techniques-3d/`, its new models, its additions to shared data (with Emil's yes), its tests under `src/studio3d/__tests__/`, and its own status file. Two packs running at once must not share a part module; the catalogue file is generated, so the second to merge rebuilds it.

## Checks, per pack

- Type-check.
- `npm run practice3d:check`: existing generated files unchanged; only the pack's new files are new.
- `goldenLabs.test.ts`: unchanged.
- `npm run c3d:check -- --parts`.
- The pack's own tests, each alone; the 3D tests once.
- The content check against its baseline, after any shared data addition.
- `npm run registries:check`, if S16 has landed.
- `npm run capabilities:check`, exit 0. A catalogue change that alters the capability manifest regenerates it with `npm run capabilities:generate` in the same change (fidelity review of S00–S20, H1, 2026-11-27).
- For any new model: `py -3.13 tools/blender/validate_equipment3d.py --pack <n> --only <id>`, exit 0.

## Done means, per pack

- Each new part is in the catalogue with a sheet, at least one preset, and a clean `checkPart` for every choice it offers.
- One experiment that mixes the new parts with existing ones was built in the Studio and checks clean.
- Every addition outside 3D code had Emil's yes and is listed in the evidence note.
- The coverage report is regenerated.

## Do not

- Do not edit any file under `public/techniques/` or `public/labs/`, or anything in the 2D player or the original Studio.
- Do not port a 2D technique step for step with its equipment names fixed. That recreates the problem this plan exists to solve.
- Do not add a part that only its own experiment can use. If it cannot be described without naming the experiment, it is a preset of something more general.
- Do not start a second pack in the same seat before the first is merged.

## Known unknowns

- How many of the 43 techniques are really distinct once named-experiment variants are folded into presets. The coverage report should say.
- Whether titration can be made a generic part at all on the current runtime: an earlier review found the titration and green-chemistry routes keep their own state outside the shared material model. If so, a titration pack begins with a proposal to Emil, not with a part.
- 2026-11-22 (colour and absorbance pack): C18 expected the dilution series and standards to be presets of the weighing pack's Make a Solution and Dilute. They are not: the shipped series mixes measured volumes of stock and water straight into test tubes, with no volumetric flask, so they became a part of their own, Mix a Dilution from Measured Volumes (`measured-dilution`). Read the shipped technique's steps before assuming a preset of an earlier part.
- 2026-11-23 (titration pack): titration can be a generic part on the current runtime. The trial record (`state.titrationTrials`) keeps the vessels in step rather than standing in for them: adding titrant moves real liquid, the burette readings come from its contents, and the flask's colour and the pH meter's number are written onto their contents, which the 3D bench already draws. Which colour and which pH is decided from the trial and the titration model, not from the flask's dissolved substances. The one shared snag is the first "drain any residual titrant" pour from an empty burette, which the intent check refuses; models are the real gate. Details and the questions for Emil in C23.
