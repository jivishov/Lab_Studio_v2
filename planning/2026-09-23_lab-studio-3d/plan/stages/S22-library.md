# S22 The product around a larger library

- **Needs:** S07 and S13. Better once wave 1 (the S21 packages) has begun, because a list by topic only pays off with more than four experiments; S22-teacher-notes also needs the three new fields that S22-library adds.
- **Seat:** one cloud session per package, each on its own branch, each with one pull request into `claude/lab-studio-3d` (`WORKING_RULES.md`, section 0).
- **Runs beside:** the S21 packages, the S24 design packages, and the other S22 packages, which own different files.
- **Stops for Emil:** if a shipped file would change by more than the three fields Emil allowed (question 6 below), or if the fingerprint of a shipped experiment changes.

Written 2026-12-14 by S21-prep-board, from `GROWTH_PLAN.md` section 6. Where this brief and the growth plan disagree, the growth plan wins; fix this brief with a dated note.

This stage repeats. Each package has its own status file, `status/S22-<package>.md`, made with `node tools/new-status.mjs S22-<package> "<title>"` from the plan folder. `status/S22.md` tracks only the stage as a whole.

## Why

With 22 experiments a flat list stops working. A teacher or a student has to find an experiment by topic and by how long it takes, and a teacher building a new one wants to start from the nearest example. A teacher also needs to know, before class, what the 3D version leaves out compared with a wet lab.

## Read first

- `GROWTH_PLAN.md`, sections 2, 3 and 6, and question 6 in section 11 (answered yes on 2026-12-14, "Implement the plan with your best judgement.").
- `src/studio3d/labs3d.ts` and the component that draws the 3D home page's list.
- The experiment document type in `src/studio3d/experiment/` and `stages/S07-experiment-document.md`.
- The index writer in `scripts/practice3d/build.mjs` (it writes `public/labs-3d/index.json`).
- The Studio's "Open…" dialog, `src/studio3d/studio/experiment/ExperimentOpenDialog.tsx`.
- `planning/2026-09-23_lab-studio-3d/UI_UX_HANDOFF.md`, guardrails G-1 to G-13. They win over this brief on how anything looks.

## The packages

| Package | What it builds | Owns | Needs first |
|---|---|---|---|
| S22-library | The page students and teachers open first lists experiments by topic. Each card shows the time it takes and its level; the list can be searched and filtered. The experiment document gains three optional fields, `topic`, `minutes` and `level`, and the four shipped documents gain them (Emil's yes, question 6). | `src/studio3d/labs3d.ts` and the component that draws the list; the document type in `src/studio3d/experiment/`; the build's index writer | nothing |
| S22-examples | The Studio's "Open…" dialog groups the shipped experiments as examples by topic, so a teacher can start from the nearest one. | `src/studio3d/studio/experiment/ExperimentOpenDialog.tsx` | S22-library's fields |
| S22-teacher-notes | Each shipped experiment gets a short teacher page: what students do, what is left out compared with a wet lab, the expected results and the safety text. It is generated from the document, so it cannot drift. | a new generator under `scripts/practice3d/` and its output | S22-library's fields |

## How to work, per package

1. Read the files the package owns, and how they are used today.
2. Make the change as an addition. Optional fields stay optional: a document without them still validates, builds and opens.
3. For S22-library: add the fields to the four shipped documents and the saved experiments already shipped by S21 packages. Each field's value comes from the document's own content or its 2D original; a topic or level that is a judgement is listed in the evidence note for Emil to read. Confirm that every fingerprint in `golden/labs.json` is unchanged (the fields must not reach the compiled experiment).
4. One browser look at 1536 by 864 of what changed, by the commands in S21-prep-look's evidence note.
5. Evidence note `../evidence/C3D_S22_<PACKAGE>_EVIDENCE.md`: what was built, what was checked, what was not.

## Checks, per package

- Type-check: `npx tsc -p tsconfig.app.json --noEmit`.
- `npm run practice3d:check`, exit 0.
- The 3D test files the package touches, each alone, and no others.
- `goldenLabs.test.ts` for S22-library: no fingerprint changes.
- One browser look.

## Done means

- S22-library: the home page lists every shipped experiment by topic with its time and level, search and filters work, and no fingerprint changed.
- S22-examples: the "Open…" dialog shows the shipped experiments grouped by topic.
- S22-teacher-notes: a teacher page exists for every shipped experiment, and running the generator again changes nothing.

## Do not

- Do not change any shipped document beyond the three fields.
- Do not lay out for phones (`WORKING_RULES.md`, "Interface").
- Do not invent a teacher page's expected results or safety text. They come from the document, its 2D original, or Emil.

## Known unknowns

- Whether the build's index writer can carry the new fields without changing `index.json` lines for experiments that lack them. S22-library checks with `git diff`.
- How many topics the list needs. Start from the topics in `GROWTH_PLAN.md` section 2.
