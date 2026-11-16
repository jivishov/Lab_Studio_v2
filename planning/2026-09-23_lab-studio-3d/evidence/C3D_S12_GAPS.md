# Stage S12 gaps: what the Studio could not do for the sulfate experiment

This log lists what the Studio could not do while I built "Determine Sulfate in Water" through its controls only
(`S12_browser_build.mjs` drives them, as S11's build did). The design is in `C3D_S12_MILESTONE_B_EVIDENCE.md`.

Each gap says:

- what the experiment needed;
- which layer had to change: a part's sheet, a material's look, the catalogue, the document, the editor, the check,
  or shared code;
- whether the change is new content (decision B4), shared code (decision B3), or code that only the 3D Studio uses;
- the commit that closed it, or why it is still open.

After the gaps come the frictions. Those are things the Studio could do, at a cost a teacher would notice.

The first build pass, before any fix, already reached "Students can complete this: 59 steps". It had no problems
and one known warning (the wet-paper rinse, decision C2, left for later). Every gap below was found by reading what
the saved experiment shows a student or a teacher. That means the compiled steps, the bench labels, the notebook
and the inspector's words. The check found none of them, because none of them stops a student finishing.

## Gaps

### 1. The precipitate could not be named. Closed in `78d40fe`.

The sulfate precipitation makes barium sulfate. The Studio showed the precipitation part's product as fixed text,
"The precipitate: Calcium carbonate". So the experiment still made calcium carbonate, and a student would have
read "Calcium carbonate" on the filter paper and in the beaker.

- Layer: the editor. The document format and the part already took a product choice; only the Materials section
  had no control for it. S10 had chosen to show the product and not offer it.
- Kind of change: 3D-only code.
- The fix: the Materials section has a Name field for each product. The substance id comes from the name, the way
  the shipped one does ("Barium sulfate" is "barium-sulfate"). The look stays the steps' own, since the runtime
  draws every precipitate the same way.

### 2. The filtrate could only go down the sink. Open: waiting on Emil.

The drying part's step "Pour the filtrate down the sink" can only pour into a sink. The approved safety notes say
nothing that held barium chloride goes down the sink, and the design (approved 2026-11-15) asked for a waste beaker
labelled "Barium waste". As built, the experiment's own step contradicts its own safety note.

What I found when I looked for the fix:

- The step's action, `atom.transfer.filtrate-to-drain` in the shared action list (`src/domain/atomRegistry.json`),
  needs the role "waste-drain". That role allows only a lab sink. So the Studio cannot offer the waste beaker for
  the job.
- The role "waste-receiver" already allows the waste beaker. The runtime's ordinary pour already empties a flask into
  a beaker when no volume is given. So neither the runtime nor the role list needs to change.
- No existing action fits the filtrate going to a waste container. The nearest ones are about treating waste, or
  about titration and chromatography waste.
- A part's sheet has no way to let the kind of item doing a job change the step itself.

So the fix has two halves:

- Shared code (decision B3, item 4, which is asked each time): one new action in the shared action list. It would
  read "Collect the filtrate in the designated waste container", with the receiving flask and the waste receiver as
  its roles.
- 3D-only code: the drying part offers the waste beaker for the filtrate's job. When it is chosen, the step pours
  into it under the new action, and the step's words follow. The sink stays the default, so every shipped
  technique and experiment stays byte-identical. Only the generated parts library changes.

### 3. The calculation's tolerance spoke of hardness. Closed in `2976e6a`.

Once the formula replaced the calculating part's own hardness step, two sections still described the tolerance in
the part's old terms. The Values and Formula sections called it "How far the student's hardness may be from the
computed one", in "mg/L as CaCO3". The design expected this one.

- Layer: the editor, which showed the part's sheet's words as they are.
- Kind of change: 3D-only code.
- The fix: the tolerance a teacher's formula is marked with names no quantity and reads in the formula's unit.
  Without a formula, the part's own words stay.

### 4. The bench labels kept the hard-water names. Closed in `1988acb`.

Naming the materials changed what the vessels hold, but not the vessels' own labels. A student would have read:

- "Hard water sample" on the bottle of water sample;
- "Sodium carbonate solution" on the beaker of barium chloride.

The reagent beaker starts empty in a composed experiment. So its contents were rightly left alone, but its label
was left with them.

- Layer: the editor.
- Kind of change: 3D-only code.
- The fix: a vessel of the part's own whose label is the material's old name takes the new name, empty or not. A
  vessel the teacher named otherwise keeps its name.

### 5. The calculation's result kept the hardness name and unit. Closed in `11795b6`.

The calculating part's result was still listed as "the water's hardness" in "mg/L as CaCO3". Nothing in this
experiment reads the result after it. But the teacher saw that name in the part's connections, and a later part
reading the result would have been checked against the wrong unit.

- Layer: the check and the editor. Both read the parts library's declarations as they are.
- Kind of change: 3D-only code.
- The fix: a part's results are read through one place. There, the result of the step a teacher's formula replaces
  is "the answer to the formula", in the formula's unit.

## Frictions: the Studio could do it, at a cost

1. **The parts library lists the generic parts under their hard-water names.** They are "Hard-Water Calcium
   Carbonate Precipitation" and "Calculate Hardness". A teacher looking for a sulfate precipitation would not guess
   that the first one is the part to take.
   - What the student sees is not affected: the part's title is one of its words, and each part in an experiment
     has its own title.
   - Layer: the catalogue. Renaming the entries changes the shipped parts library's names, so it is content (B4).
     Not changed.
2. **The parts' ids in the document keep the library's names,** for example "hard-water-precipitation". Students
   never see an id. Layer: the editor. Not changed.
3. **The sample has to be named three times,** in the measuring, the transfer and the precipitation, as S11's
   friction 12 found. Layer: the editor. Not changed.
4. **The mass by difference has no unit in the notebook.** The notebook reads "0.0121 " with a trailing space, and
   the check's message reads "(0.0121 )". The drying part's sheet already says why: the runtime writes no unit for
   that template. The shipped hard-water experiment does the same. Layer: shared runtime code. Not changed.
5. **The sink step's notebook entry shows a long decimal.** The entry reads "Poured 72.0500000001 mL of filtrate +
   deionized water down the sink". The runtime rounds that volume to ten places, not to what a student could read.
   Layer: shared runtime code. Not changed. If gap 2 is closed, the step no longer writes it.
