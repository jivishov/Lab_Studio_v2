# S10 Editor: equipment choices and result connections

- **Needs:** S05, S08, S09.
- **Seat:** A.
- **Runs beside:** S06 (both add to the inspector under `src/studio3d/studio/experiment/`; S06 adds one section in a file of its own; whoever merges second resolves the one line that mounts it), S14, S15, S16.
- **Stops for Emil:** no. S11 follows directly and stops.

## Why

After S09 a teacher can arrange shipped parts. This stage puts the two things that make an experiment new into the teacher's hands: which equipment and materials each part uses, and which results flow from one part to another.

## Read first

- `UI_UX_HANDOFF.md` sections 3.2 (value provenance chips), 4.4 (flow view) and 4.7 (inspector).
- `src/studio3d/studio/experiment/` as S09 left it.
- `src/studio3d/experiment/catalogue.ts`, `specialise.ts`, `connections.ts`.
- The colour resolvers `resolveLiquidStyle` (`src/equipment/liquidRendering/styles.ts`) and `resolveSolidStyle` (`src/equipment/solidRendering.ts`). Guardrail G-9 names the first: the colour of a liquid comes only from `resolveLiquidStyle`. Treat solids the same way through the second, and say in the evidence note that this goes one step past what the guardrail states. Both files are shared code: read them, do not edit them here.
- `src/studio3d/ui/ProvenanceChip.tsx`: the five kinds of chip that exist.

## What to build

**Choosing equipment.** In the inspector, a section listing each job of the selected part with the catalogue's plain label ("the vessel the solid forms in"). Beside each: the bench item that does it. The choices are, first, bench items already on the bench whose kind the job allows, then one "add a new ..." entry for each allowed kind. Choosing a different kind specialises the part for it; the build and the verdict follow as for any edit. A kind the job does not allow is not offered. If only one kind is allowed, show it without a control and do not pretend there is a choice.

**Sharing by default.** When a part is added after another, and the catalogue says the earlier part hands its product on in a vessel and the new part expects to receive one, map the new part's receiving job to that same bench item, provided its kind is allowed. Otherwise add a new item. Show which items are shared between parts, so the teacher can see how material moves through the experiment.

**Capacity.** When the values a part will put into a vessel exceed what the chosen vessel holds, say so on the part, in a sentence with both numbers. The catalogue's capacity declarations and the model's capacity give the figures.

**Materials.** For a bench item that holds something: what it is, how much, and its label. Offer the materials the colour resolvers know. A material they do not know cannot be chosen here; adding one is content and needs Emil (B4).

**Wording.** A section for the part's wording inputs from the catalogue (the name of the sample, of the reagent, of the product), with the defaults shown. The step text in the preview updates with them.

**Result connections on the canvas.** Each part node shows its results as small labelled points on one side and the results it needs on the other, as the design system's connection handles allow. Dragging from a result to a need connects them. A connection the validator would refuse is not made, and the reason shows as a sentence. Adding a part applies `suggestConnections`; a suggestion marked as a guess is shown as one until the teacher confirms or changes it. The inspector lists the same connections as plain rows for keyboard use: "Mass of the filter paper: from Filter the precipitate".

**Where a value came from.** Use the provenance chips from section 3.2. There are five kinds and this stage adds none: "Teacher setting", "Your entry", "From the bench", "Simulated" and "Calculated". A value the teacher typed, and a default the teacher has not changed, are both "Teacher setting"; show a default as one with the word "default" beside the value, not with a new chip. A value that comes from another part's result takes the chip of that result: "From the bench" for a measurement, "Calculated" for a calculation, "Your entry" for something the student types. If none of the five fits a case you meet, list it for Emil; a new kind of chip is a design-system change and his to decide.

**Formulas are not here.** The section where a teacher types a formula belongs to S06, in its own file.

**Tidy bench.** A bench item no part uses is reported with a button to remove it.

## Steps

1. Edits for remapping a job, changing a kind, sharing, setting materials and words, connecting and disconnecting results, in `experimentEdits.ts`, with tests. Commit.
2. The equipment section. Commit.
3. Sharing by default and the shared-item display. Commit.
4. Capacity messages. Commit.
5. Materials and wording. Commit.
6. Result points, dragging, suggestions and the inspector rows. Commit.
7. One browser look at 1536 by 864: add a precipitation part after a transfer part and confirm they share the vessel; change a cylinder to the other size and confirm the step text and the 3D preview follow; connect and disconnect a result. Screenshots to `evidence/renders/`.
8. Evidence note `C3D_S10_CHOICES_CONNECTIONS_EVIDENCE.md`.

## Files this stage owns

`src/studio3d/studio/experiment/` (additions), `src/studio3d/styles/studio3d-studio.css`, `src/studio3d/__tests__/experimentEdits.test.ts` (additions).

## Checks

- Type-check.
- `experimentEdits.test.ts` alone, then the 3D tests once.
- `goldenLabs.test.ts`.
- One browser look, as in step 7.

## Done means

- A teacher can change which bench item does a job, to any kind the job allows, and the experiment still builds, checks and previews.
- Neighbouring parts share a vessel by default where the catalogue says they should.
- A teacher can connect, see and remove result connections without typing a name.
- A teacher can change materials and wording from the defaults.

## Do not

- Do not offer a kind the catalogue does not allow, even if it "would probably work".
- Do not let a refused connection exist in the document.
- Do not add colours for materials by hand.

## Known unknowns

- How many jobs will show a real choice. If S05 found that most jobs allow one kind, this stage is still right, but its visible effect is small until S15 adds glassware. Say so to Emil in the evidence note rather than leaving him to wonder.
