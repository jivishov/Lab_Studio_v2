# A pH paper atom: dip a strip, read its colour

Written 2026-12-24 for Emil's answer of that day to question 2 of `gap-titration-curve-analysis.md` ("Go ahead with the
titration curve analysis pH paper atom"). This is the first half of that item: the atom, the strip, the viewer and a
reusable part. Titration Curve Analysis uses it next, to screen the acid and the base before the curve run.

## What the student does

The student takes a strip of universal indicator paper, dips its end into the solution, and lays it on the white tile.
The end changes colour. The student holds the strip against the colour chart, finds the closest colour, and records
that pH as a whole number. It is a screen: a rough pH before a measurement, not the measurement itself.

## The pieces

1. **A bench operation, `dip-ph-paper`** (`src/domain/benchOperations.ts`), with its own atom,
   `atom.observe.dip-ph-paper-strip`. Bench operations are the existing kind of step in which the student carries a
   tool to a vessel and lets go there (the dropping pipette's drop test is one). The dip is done the same way, with the
   mouse, the hand or the step card's button, through the same release order (`useBenchCarry`, `recordEvidence`).
   The operation and its atom imply each other, as every bench operation's do.

   The step names the strip (`sourceInstanceId`), the vessel (`vesselInstanceId`), the titration model
   (`titrationModelId`) and which of the model's two solutions the vessel holds (`phModelSolution`: `"analyte"` or
   `"titrant"`). The runtime refuses a strip that is already used, a strip still on the shelf, a vessel with no
   liquid in it, and a vessel still on the shelf. It does not change the solution: the drop the paper soaks up is far below what any reading on the
   bench shows, so nothing is taken from the vessel. It records on the strip (`apparatusStates`) the whole pH the
   paper shows, and the vessel it was dipped in. The notebook entry says that the paper changed colour. It does not
   give the number, because reading the colour is the student's step.

2. **The pH comes from the existing model.** In the 3D titrations the contents carry no species of their own: the
   model names the acid and the base, their strength, Ka or Kb and molarity (`FORMAL_SAMPLE` in
   `scripts/practice3d/parts/titrationSteps.mjs`: "identity is supplied by the selected context model"). The dip
   uses the same model and the same function, `initialSpeciesPh` in `src/domain/titrationModels.ts`, which already
   gives the curve's starting pH. One exported helper is added there, `calculateModelSolutionPh(model, solution)`,
   which returns that function's pH for the analyte at its molarity (the same number as
   `calculateAcidBasePh(model, 0)`) or for the titrant at its molarity. No new number. The reading is that pH rounded
   to a whole unit and kept within 0 to 14, the chart's range.

   For Titration Curve Analysis's model, `curve-unknown-acid` (0.099 M CH3COOH, Ka 1.753 × 10⁻⁵; 0.1 M NaOH;
   Kw 1.0 × 10⁻¹⁴): the acid's pH is 2.88, read as 3 (orange), and the base's is 13.00, read as 13 (purple).

3. **The reading step.** A plain `record` step with a numeric entry from 0 to 14 in steps of 1, unit "pH", and two
   new settings: the strip it reads (`phPaperInstanceId`) and a `tolerance` in pH units. The runtime refuses the
   entry when the strip has not been dipped, and when the entered pH is neither within the tolerance of the strip's pH
   nor shown on the chart in the same colour as it. A step without `phPaperInstanceId` is unchanged.

4. **The colour chart**, `src/domain/universalIndicator.ts`, with its sources beside the data. The runtime reads its
   bands (which pH values share a colour) for the marking above; the viewer reads its colours.

5. **A catalogue definition, `ph-paper-strip`** ("pH paper strip", category measurement, 3D only). The catalogue
   already has `ph-paper`, but that is the dispenser box: its 3D model is a 101 × 51 × 22 mm box with the roll inside
   and a display on which the viewer draws only a teacher-prepared reading. The S19 qualitative parts and the shipped
   Bonding in Unknown Solids use it so, and they must not change. A single-use strip that keeps its own colour needs
   one instance per strip, with its own state, so it is a definition of its own. It is 3D only (`{ threeDOnly: true
   }`, as the 100 mL beaker and the 10 mL cylinder are), so the 2D catalogue's pictures and its compatibility
   baseline are untouched.

6. **Two roles**: `dipped-ph-paper-strip` (a tool role, the strip) and `ph-screen-vessel` (a vessel role: the 100,
   150 and 250 mL beakers, the 125 and 250 mL Erlenmeyer flasks and the test tube). A small portion of the solution
   is screened in one of these, never the stock bottle, which the paper would contaminate.

7. **The model**, `tools/blender/equipment/ph_paper_strip.py`: a strip 8 × 65 × 0.18 mm, modelled upright as it is
   held to dip, its lower 20 mm a separate part (`Strip_pad`). Strips torn from a roll are about 7 to 8 mm wide; 8 mm
   is the width of the roll in the repository's own pH paper dispenser (`ph_paper.py`, `PAPER_W`), so the strip is the
   paper torn off that roll, and its thickness is the chromatography strip's paper (`CHROMATOGRAPHY_STRIP`). The paper
   has its own material, `Universal indicator paper`: the dispenser roll's yellow (`Pencil lacquer yellow`'s base
   colour, as the dry paper is) with the filter paper's matt finish, listed in `viewerMaterials.json` with the paper
   role; the viewer's paper role keeps that colour rather than the white of filter paper (`look/materials.ts`). Off the hand it lies flat on a white tile (`benchRest`,
   `restsOn: "white-tile"`), as the chromatography strip does, which is also where its colour is read: against white.
   Nothing about a result is in the model. The registry names the pad (`indicatorPad`), and the viewer draws the pad
   in the chart's colour for the pH the runtime records on the strip.

8. **The viewer.** The bench draws the pad in the colour of the strip's reading (`BenchEngine`), and the step card of
   a reading step shows the chart, 0 to 14 with the colours, beside a swatch of the strip, as the student holds the
   strip against the chart. The dip is drawn as the scoop's and the pipette's dip are: the strip goes down into the
   vessel and back: the end goes 10 mm in, which a 25 mL portion in a 100 mL beaker covers, and the pad takes the
   colour while it is down. The carry does it too: the strip let go over the vessel runs the dip, through the same
   release order as the mouse and the hand (`useBenchCarry`).

9. **A reusable part**, Screen a Solution with pH Paper (`ph-paper-screen-3d`, part `ph-paper-screen`, in the
   titration family; `scripts/practice3d/parts/phPaperScreen.mjs`): a fresh strip on the shelf and a 100 mL beaker on
   the bench with a 25 mL portion of the solution (Titration Curve Analysis's `analyteVolumeMl`); dip, then read and
   record. Its defaults are Titration Curve Analysis's acid, with a copy of that technique's model,
   `curve-unknown-acid`. The vessel can be any of the role's beakers and Erlenmeyer flasks; the test tube is in the
   role but not offered here, since it holds 20 mL and the portion is 25 mL.

   *Changed 2026-12-25 (the verifiers' S1, S3 and C2).* The part first had a teacher's setting, `phModelSolution`,
   for which of the model's solutions the vessel holds, apart from the vessel's contents. It took any text, though
   only "analyte" and "titrant" build (S1), and nothing tied it to what the beaker holds: set to "titrant" with the
   default contents, the strip turned purple (pH 13) in a beaker labelled "Unknown acid" (S3, C2). The strip shows the
   model's pH for one of its solutions, never the pH of the contents' label, so the two are now chosen together: the
   part is made in two forms by one function, `phPaperScreenPart` in `phPaperScreen.mjs`, and neither has the
   setting. Screen a Solution with pH Paper (`ph-paper-screen-3d`) reads the model's analyte, its beaker starting
   with the unknown acid; Screen the Titrant with pH Paper (`ph-paper-screen-titrant-3d`, part
   `ph-paper-screen-titrant`, `phPaperScreenTitrant.mjs`) reads its titrant, its beaker starting with 0.100 M sodium
   hydroxide (the model's `titrantMolarityM`; the 2D technique's bottle, "0.100 M NaOH", 0.1 M). A teacher can still
   rename a beaker's contents, so each form's material label and description say that the vessel must hold that
   solution of the bound model. Titration Curve Analysis screens its acid with the first and its base with the
   second. No shared code changed for this: the dip's `phModelSolution` is now a fixed word in each form's step,
   which the validation already took.

## The colour chart and its sources

Universal indicator paper's colours vary between makers, and every chart is the maker's. The bands below are the ones
school references give for universal indicator. The band names were taken from search summaries of these pages, not
from the pages themselves: the session that wrote this could not open them (the hosts `en.wikipedia.org` and
`sciencenotes.org` are not allowed by its network settings, and the others were not tried after that). They should be
checked against the pages:

- Save My Exams, IGCSE Chemistry (Edexcel) revision notes, 2.6.1 "Indicators": red pH 0–2, orange 3–4, yellow 5–6,
  green 7, blue-green 8–9, blue 10–12.
  https://www.savemyexams.com/igcse/chemistry/edexcel/19/revision-notes/2-inorganic-chemistry/2-6-acids-alkalis-and-titrations/2-6-1-indicators/
- Royal Society of Chemistry, Education, "Colour by pH": red for the strongest acid, purple for the strongest
  alkali. https://edu.rsc.org/primary-science/colour-by-ph/4013417.article
- Wikipedia, "Universal indicator": red for strong acid, yellow to red acidic, green neutral, blue to violet
  alkaline. https://en.wikipedia.org/wiki/Universal_indicator

A second search, on 2026-12-25, gave the same bands in its summaries (Save My Exams's table to pH 12, violet for the
strongest alkali), and added that the colours vary slightly between makers and that the paper reads to about ±1 pH
unit; `www.savemyexams.com` could not be reached from that session either.

So the chart is: red 0–2, orange 3–4, yellow 5–6, green 7, blue-green 8–9, blue 10–12, purple 13–14 (the last from
the RSC and Wikipedia, since the Save My Exams table ends at 12).

The repository had no table of indicator colours, but it had two charts (corrected 2026-12-25, the verifiers' C4;
this paragraph first said the 2D picture was the only one). One is the 2D pH paper picture,
`public/assets/equipment-realistic/v1/ph-paper.png`: seven unnumbered swatches, red, orange, yellow, green, blue,
indigo and purple. The shades are taken from it, so the 3D chart looks like the 2D one: each the mean colour of a
40 × 60 pixel box in the middle of its swatch (x centres 138, 251, 366, 481, 596, 711 and 826, y 240 to 300). Red
`#cd1e33`, orange `#ec740c`, yellow `#f4c40c`, green `#4fa92b`, blue `#295497`, purple `#663e76`. The picture has no
blue-green, so that band's shade, `#3c7f61`, is derived, not taken from any source: it is the mean of the picture's
green and blue swatches. Its indigo swatch is not used.

The other was the lid of the 3D pH paper dispenser (`ph-paper`, `tools/blender/equipment/ph_paper.py`, S19): six
numbered swatches for pH 1, 3, 5, 7, 9 and 11, in the nearest colours the viewer's materials had (`Pencil eraser`,
`Pencil cedar`, `Pencil lacquer yellow`, `Pipette pump green`, `Blue PVC hose`, `Blue print ink`). It was an
approximation, and it differed from this chart at pH 9: blue on the lid, blue-green here. Until the lid was remade,
no shipped bench had both the dispenser and a strip (a test in `sharedRuntimeAdditions.test.ts`).

**Remade 2026-12-25 (the verifiers' C4).** The lid now prints this chart: a swatch for each whole pH from 0 to 14
with its number, as the step card lays it out, each in its band's shade. The generator copies the bands
(`BANDS` in `ph_paper.py`, with a comment naming `UNIVERSAL_INDICATOR_BANDS`); each band's swatches are one mesh in
its own print material, `pH chart red` to `pH chart purple` (`viewerMaterials.json`, role `print`, which keeps the
model's shade), made by `chart_swatch` in `tools/blender/labeq/materials.py` from the sRGB shade converted to linear.
`src/studio3d/__tests__/phPaperLid.test.ts` holds the copy to `UNIVERSAL_INDICATOR_BANDS` and the packed model's
swatch colours and layout to the copy, so a change to the chart fails that test until the model is rebuilt. The
chart is a printed fact of the dispenser, not contents. With one chart in the 3D player, the test that kept the
dispenser and a strip off the same bench is gone.

## The tolerance

The chart reads to whole pH units, and its colours come in bands up to three units wide. A strip is read correctly when
the entered pH is shown on the chart in the strip's colour: a strip at pH 1 is red, and so are 0 and 2, so all three
are right. The step also accepts a pH within its `tolerance` of the strip's, so that a colour at the edge of a band,
which a student may fairly match to the next band's swatch, is not marked wrong. The part's tolerance is 1 pH unit,
the chart's resolution. Wider would accept a colour two bands away, which is a wrong reading, not a rough one.

For Titration Curve Analysis this accepts 2, 3 or 4 for the acid (orange; 2 is the next swatch down) and 12, 13 or 14
for the base (purple; 12 is the blue swatch next to it).

## What changes in shared code (each an addition)

1. `src/domain/benchOperations.ts`: the `dip-ph-paper` entry.
2. `src/domain/registry-src/atoms/qualitative-analysis.json`: the atom; `roles/tool.json` and `roles/vessel.json`: the
   two roles; the generated registries and `docs/atomic-steps.md` rebuilt.
3. `src/domain/titrationModels.ts`: `calculateModelSolutionPh`.
4. `src/domain/universalIndicator.ts`: the chart.
5. `src/domain/validation.ts`: the dip's settings (the strip, the vessel and `phModelSolution`; `titrationModelId` is
   already checked against the experiment's models) and the reading step's (`phPaperInstanceId` only on a record step,
   with a non-negative `tolerance`, and not with `sourceDataSeriesId`).
6. `src/runtime/reducer.ts`: the dip in the bench-operation handler (which is now also given the definition, to find
   the model), and the reading check in the record handler.
7. `src/equipment/catalog.ts`: `ph-paper-strip`, 3D only.

   *Found 2026-12-25 (the verifiers' S2).* "3D only" keeps the strip out of the 2D catalogue's pictures and its
   compatibility baseline, but not out of every 2D list. The 2D Teacher Studio's "Equipment catalog" list
   (`src/studio/TeacherStudio.tsx`) and the Studio assistant's equipment search (`src/assistant/studioPageAdapter.ts`)
   list every catalogue entry without reading `threeDOnly`, so they now offer "pH paper strip", which has no 2D
   picture. (The 2D node inspector's snap-zone list, `src/studio/NodeInspector.tsx`, also reads the whole catalogue
   when no target is set, but the strip has no snap zone, so it adds nothing there.) The earlier 3D-only items, the
   10 mL cylinder (`9d816dd`), the 125 mL Erlenmeyer flask (`9b83e15`) and the 100 mL beaker, are offered there
   already, so this extends a known exposure rather than starting one. Filtering `threeDOnly` there is a 2D change,
   which is not approved, so it is a question for Emil: should those lists leave out 3D-only items? That would hide
   the earlier three too.

   *Fixed for the strip 2026-12-25 (`27456d1`), with no 2D edit.* The strip is defined outside `v1EquipmentCatalog`,
   in `threeDOnlyEquipmentExtension` in the same file, and `equipmentById` is built from both. The 2D lists, which
   read `v1EquipmentCatalog` or `groupedEquipment`, are as they were at 07191f4, the base before the strip; the
   runtime, its validation and the 3D player find the strip through `equipmentById`; and the 3D Studio's lists read
   `studio3dEquipmentCatalog` (`src/studio3d/equipment3d/catalogue3d.ts`), the catalogue then the extension. A test in
   `phPaperScreen.test.ts` holds `v1EquipmentCatalog`'s ids to the base's. The earlier three are unchanged, still in
   the 2D lists: moving them would change 2D's list from the base, so that stays a question.

Nothing changes for a step without these settings: the bench operations already shipped do what they did, and every
record step without `phPaperInstanceId` is checked as before.
