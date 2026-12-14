# S12 Milestone B: an experiment nobody wrote code for

- **Needs:** S11, S06, and Emil's answers to B4 (new 3D content) and B5 (which experiment) in `DECISIONS_FOR_EMIL.md`.
- **Seat:** A.
- **Runs beside:** S13.
- **Stops for Emil:** yes, twice: before any number or safety text is fixed, and at the end.

## Why

Milestone A rebuilt something that already existed. The goal is that a teacher builds an experiment that does not exist, and the Studio turns it into a working 3D experiment. This stage is the test: build one new experiment in the Studio and count how many times code had to change. The target is zero. Every time it is not zero is a gap, and each gap is the most useful thing this stage can find.

## Read first

- `DECISIONS_FOR_EMIL.md` B5 and Emil's answer. The recommended experiment is sulfate in a water sample, weighed as barium sulfate. The alternative is separating sand and salt.
- The catalogue (`public/techniques-3d/catalogue.json`) and the part sheets.
- `stages/S06-formula-calculations.md` and what S06 built.
- The S11 friction list.
- How materials get their look: `resolveLiquidStyle`, `resolveSolidStyle`.

## What to build

**A written design first, for Emil.** Before touching the Studio, write one page in the evidence note: the experiment's goal for students, the procedure as a list of parts from the catalogue, the bench, the values with their defaults and limits, the results and how they connect, the calculation as a formula, the expected answer for the default values, and the safety notes. For every number that is science (a molar mass, a conversion factor, a solubility, a typical concentration) give the source. Stop and ask Emil to approve the design, the numbers and the safety text in one message. Barium chloride is toxic; the safety notes must say so and say what a class does about it, and that wording is Emil's to approve.

For sulfate as barium sulfate the outline is: measure the water sample, transfer it, add barium chloride solution to form the solid, filter, dry, weigh, calculate sulfate in milligrams per litre. It reuses every part of the hard-water chain with other materials and another formula, which is what makes it a fair test of "generic".

**The build, in the Studio only.** Build the experiment through the interface. The formula is typed in the inspector section S06 built, and its inputs are connected to earlier results there; if that section cannot express the calculation, that is a gap to log, not a reason to write the step by hand. Keep a log, `C3D_S12_GAPS.md`, with one entry each time something outside the Studio had to change:

- what was needed;
- which layer it belongs to (a part's sheet, a material's look, the catalogue, the document, the editor, the check, shared code);
- whether it is content (needs Emil under B4), shared code (needs Emil under B3) or 3D-only code;
- the commit that fixed it.

Fix each gap in its own commit, in the layer it belongs to, in the general form: if barium sulfate needs a look, the fix is a material entry, not a special case for this experiment. A gap that needs shared code or new content waits for Emil's yes; carry on with the others meanwhile.

**The proof.**

- `checkExperiment` says students can complete it, with no findings.
- `autoPlay` reaches the end, and the calculation it submits equals the expected answer from the design within the tolerance.
- A wrong answer outside the tolerance is marked wrong. A changed setup value (a different sample volume) changes the expected answer accordingly.
- One browser playthrough by hand at 1536 by 864, start to finish, as a student. This is one experiment played once, not a test matrix.
- Save the document as a shipped example only if Emil says so (B4).

**The count.** The evidence note ends with: the number of gaps, by layer; how many were closed; what a second new experiment would probably still hit. Be exact. If the honest answer is "eleven code changes", write eleven.

## Steps

1. The written design. Stop for Emil.
2. Build in the Studio. Log gaps as you meet them. Commit each fix alone.
3. The proof: check, automatic run, wrong-answer and changed-value cases as a test `src/studio3d/__tests__/milestoneB.test.ts` that loads the saved document.
4. The playthrough by hand. Screenshots to `evidence/renders/`.
5. Evidence note `C3D_S12_MILESTONE_B_EVIDENCE.md`. Stop for Emil.

## Files this stage owns

The new document (under `planning/2026-09-23_lab-studio-3d/evidence/` until Emil decides whether it ships), `src/studio3d/__tests__/milestoneB.test.ts`, and whatever each gap's fix touches, one commit per gap.

## Checks

- Type-check.
- `milestoneB.test.ts` alone.
- `goldenLabs.test.ts` and `npm run practice3d:check`: unchanged. A gap fix must not change a shipped experiment.
- `npm run c3d:check`.
- The 3D tests once.
- The content check against its baseline, if any shared data file changed.

## Done means

- A new quantitative experiment was built in the Studio, students can complete it, and its calculation is marked correctly.
- Every code change it needed is logged with its layer and its commit.
- Emil has the count and has approved the numbers and safety text.

## Do not

- Do not write this experiment as a script or a hand-made file "to save time". If the Studio cannot do something, that is the result.
- Do not special-case the experiment's name, its materials or its parts anywhere in code.
- Do not invent a number. No source, no number.
- Do not ship the experiment without Emil's yes.

## Known unknowns

- Whether the catalogue's precipitation part, made for calcium carbonate, is general enough in its sheet to take another reagent and product. S04 designed for this; this stage finds out.
- Whether a new material needs entries in shared style data. If the look tables live in shared code, each new entry is a B4 question.
- Whether the bench has room. S03's bench-full finding will say.
- Where the mass of the solid comes from. In hard water it is a value the teacher sets before class, labelled "the model's value"; nothing works it out from what is in the vessel. The new experiment will have the same kind of setting unless S17 has landed. Put that in the written design, so Emil approves the default value and its label knowingly.
