# Design: Le Chatelier's Principle with Cobalt Chloride

Candidate 18 of `GROWTH_PLAN.md` section 8. Written 2026-12-14 by package S24-designs-2, on the model of batch 1.

Draft document: `le-chatelier-cobalt-chloride.experiment.json`. **It composes with 0 problems.**

Verdict: **can be built now**, from parts that exist. It is the cobalt half of the shipped Equilibrium Rainbow
Display (`scripts/practice3d/experiments/equilibrium-rainbow-display-3d.json`), taken out as a short lab on its own.
One trial a wet lab usually has, cooling a tube in ice, is left out until G8 exists.

## What students find out

How the equilibrium [Co(H2O)6]²⁺ (pink) + 4 Cl⁻ ⇌ [CoCl4]²⁻ (blue) + 6 H2O responds to stresses, and from the colour
change on warming, that the forward reaction takes in heat. They make a violet stock of cobalt(II) chloride in
ethanol, keep a portion to compare, and stress three portions: water (pink), chloride as 12 M hydrochloric acid
(blue), and a hot water bath (blue). Each change is explained with Le Chatelier's principle.

## The bench, and the parts in order

12 items, all from the rainbow display's bench with their labels unchanged: 25 mL graduated cylinder, 95% ethanol,
solid CoCl2·6H2O, distilled water dropper, 12 M HCl dropper, cobalt-chloride stock beaker, teacher-configured hot
water bath, bath thermometer, and four test tubes (stock comparison, water trial, HCl trial, hot-bath trial). Every
item has a 3D model.

| # | Part (preset) | What the student does | Bench items doing the jobs |
|---|---|---|---|
| 1 | Dissolve a Solid for an Equilibrium Mixture (`solid-equilibrium-mixture-3d`) | measures 25 mL of 95% ethanol, adds 2 g of CoCl2·6H2O, stirs: violet | ethanol, solid, cylinder, stock beaker |
| 2 | Keep a Portion (`equilibrium-portion-3d`) | pours 3 mL into a tube, unstressed, to compare | stock beaker, comparison tube |
| 3 | Stress an Equilibrium Mixture (`equilibrium-trial-3d`) | 3 mL portion, adds water: pink | stock beaker, water-trial tube, water dropper |
| 4 | Stress an Equilibrium Mixture (`equilibrium-trial-3d`) | 3 mL portion, adds 12 M HCl dropwise: blue | stock beaker, HCl-trial tube, HCl dropper |
| 5 | Heat an Equilibrium Mixture (`heat-trial-3d`) | 3 mL portion in the hot water bath: blue | stock beaker, hot-bath tube, bath, thermometer |

Each part's values and words are the rainbow display's, unchanged. The order differs: the rainbow heats first; here
water and chloride come first, so the student sees the concentration stresses before the temperature one.

Lab steps the document adds, all taken or shortened from the rainbow display: confirm the safety conditions (a
choice); write the equilibrium, marking pink and blue (free text); predict the three responses (free text); the
teacher's approval of the 12 M HCl and the bath. After the hot bath: record the bath temperature the teacher gives
(the rainbow's step, unchanged); record each stress and what was seen; explain each shift; and decide whether the
forward reaction is endothermic or exothermic (a choice).

## Every number a student sees, and its source

- **2 g of CoCl2·6H2O in 25 mL of 95% ethanol:** the shipped 2D lab, `public/labs/equilibrium-rainbow-display.json`
  ("Stir 2 g CoCl2·6H2O in 25 mL 95% ethanol"), as the 3D rainbow display gives it.
- **12 M HCl:** the same lab's reagent.
- **3 mL portions:** the 3D default (C39); the shipped lab says "a small portion" and names no volume.
- **The bath's temperature:** none. The teacher gives it, as in the rainbow display; the simulator sets no number.
- No other number. The colours are the registry's qualitative equilibrium colours (`equilibrium-violet`, `-pink`,
  `-blue`), which the registry says are "never a concentration readout".

## The expected answer and its tolerance

All answers are qualitative and recorded, not marked (as in the rainbow display):

- Water: pink. Adding a product (water) shifts the equilibrium to the left.
- Chloride: blue. Adding a reactant (Cl⁻) shifts it to the right.
- Hot bath: blue. Heat is taken in by the forward reaction, so **the forward reaction is endothermic**; the rainbow
  display's own note calls it "the stated endothermic equilibrium".
- The comparison tube stays violet.

## Safety text (the students' words, for Emil to approve)

1. Splash-proof goggles are mandatory; glove use is optional in the source procedure.
2. Some solutions can cause skin burns and eye damage. Wash skin contact with copious water.
3. Turn off all flames before handling 95% ethanol. The hot water bath is heated on a hot plate, never over a flame.
4. 12 M HCl requires teacher approval and small, dropwise additions while stirring. It causes severe skin burns and
   eye damage and may irritate the airways.
5. Cobalt compounds are toxic: only instructor-configured disposal procedures are represented; no drain-disposal rule
   is assumed.

Notes 1, 2 and 4 are the rainbow display's, unchanged. Note 3 adds the hot plate to its ethanol note. Note 5 joins
its disposal note to a warning from memory of the cobalt(II) chloride data sheet (toxic; suspected of causing cancer;
may cause skin sensitisation); no data sheet was read in this session.

## What is left out compared with the wet lab

- **Cooling a portion in an ice bath** (pink): the usual fourth trial, and the one that makes the temperature
  argument complete (G8). The 2D lab has an ice-water bath on its bench, but only places it; it stresses no cobalt
  tube in it.
- Silver nitrate to remove chloride (pink, with a white precipitate): the 2D lab's bench has 0.10 M AgNO3 for cobalt,
  but no step uses it, and the 3D trial part makes no precipitate.
- Solid sodium chloride as a gentler chloride source than 12 M HCl: the 2D lab's bench has it, unused. The trial part
  accepts a solid reagent, so a teacher could swap it in; but no source here says what colour 2 g of salt gives in
  this ethanol stock, so the design keeps the acid.
- Reversing a stress (cooling the hot tube, or adding water to the blue one): each trial is a fresh portion.

## Gaps, and where they go

- **G8: a cold-bath trial.** `heat-trial-3d` names its bath "the hot water bath" in fixed text
  (`scripts/practice3d/parts/equilibriumSteps.mjs`, `heatInBath`: "Stand the test tube in the hot water bath"). The
  bath's contents can be renamed "Ice-water bath", but the step would still say hot. A word for the bath, or a
  second preset "Cool an Equilibrium Mixture", is parts-library work, 3D only: the runtime's stress step takes the
  colour from the part's `resultLook` and sets no temperature. Optional for this experiment: it ships without the
  cold trial, and gains it later.

## New materials or rules (described only; not added)

None. Every material is in the rainbow display's bench, and the equilibrium is shown through the registry's existing
colours. No rule in `src/studio3d/chemistry/` is needed: the trials are qualitative.

## Decisions for Emil

1. Build it now without the ice bath, and add the cold trial when G8 exists? Recommended: yes.
2. Keep 12 M HCl as the chloride source (the shipped lab's reagent, with the teacher's approval step), or wait for a
   source on solid sodium chloride in this stock? Recommended: keep the acid, as the shipped lab does.
3. Approve the safety text, after the build checks note 5 against the cobalt(II) chloride data sheet.

## What was checked

`compose-check.mjs` on the draft: 0 problems. Nothing was played; the rainbow display, whose parts this reuses with
the same values, is shipped.

## Update (S24-parts-2, 2026-12-14)

G8 is built: **Cool an Equilibrium Mixture** (`cool-trial-3d`), from the same steps as Heat an Equilibrium Mixture,
whose file does not change.

First, as the package asked, whether an ice bath exists. No catalogue item or 3D model is called an ice bath or a cold
bath, and none is needed: the hot bath is not an item either, but a 250 mL beaker holding hot water
(`heat-trial-3d`, and the shipped rainbow display's "Teacher-configured hot-water bath"). The shipped 2D Equilibrium
Rainbow Inquiry's bench has its ice bath the same way: a 250 mL beaker labelled "Ice-water bath", holding 180 mL of
"ice-water bath; temperature recorded by student" (`public/techniques/equilibrium-rainbow-inquiry.json`). So the cold
bath is a 250 mL beaker, which has a model, and no new item is needed for wave 5.

The part: the thermometer set by the bath, a 3 mL portion of the stock into a test tube, and the tube stood in the
bath, where it turns the colour the settings name (pink by default). The bath is named by a wording input, `bath`
("ice-water bath" by default), so a teacher who uses cold tap water can say so. The runtime's stress sets no
temperature, as for the hot bath; the teacher gives it. The notebook line is the hot trial's turned round: "Cooling
the stated endothermic equilibrium qualitatively favors the pink hydrated cobalt complex".

The draft now has the cold trial after the hot one: two more bench items (the ice-water bath and a fifth test tube,
"Cobalt-chloride ice-bath trial"), the prediction and the heat-direction question name cooling too, and the bath
conditions step asks for both baths' temperatures. The draft's level uses the library's word ("general chemistry"
became "Standard"). This changes the draft that S24-build-2 is building from; that package ships
the experiment without the cold trial, as decided, and a later build can add it from here.

What is still missing is the look: the bath draws as clear water, with no ice in it, because the shared visual-state
registry has no ice-water look. That is shared data, like G11, and is asked in `gap-blue-solid-look.md`.

`compose-check.mjs`: 0 problems. The automatic player finishes the draft in 23 steps; its five warnings are the
runtime's known accounting gap (M14) at each portion, which the shipped rainbow display has too.


Update (answers of 2026-12-15, G11): the ice-water bath, in this experiment and in Cool an Equilibrium Mixture's own
bench, draws with the shared registry's new `ice-water-bath` tint, a paler water than the hot bath. Ice is still not
drawn; the teacher note says so. See `gap-blue-solid-look.md`.

## Update (answers of 2026-12-15): the teacher's stock

Emil answered the fidelity review's question on the cobalt stock (F9): "For cobalt chloride, it should experiments in
both experiments, student should use the teacher's stock solution." Students no longer make the stock from the solid,
here or in the Equilibrium Rainbow Display.

- **The bottle.** The bench has a reagent bottle, "Teacher-prepared cobalt-chloride stock", holding "Cobalt-chloride
  stock: 2 g CoCl2·6H2O in 25 mL 95% ethanol". That is the stock the old make-the-stock step made, from the shipped 2D
  lab's numbers. The bottle holds 100 mL, as the equilibrium parts' bottles start; that is an amount on the bench, not
  a concentration. The solid's vial and the 95% ethanol bottle leave the bench; nothing else used them.
- **The part.** Part 1 is now Measure Out a Prepared Stock (`prepared-stock-3d`), new in the parts library: Dissolve a
  Solid's measure and pour with no solid, 25 mL of the stock in the 25 mL cylinder poured into the stock beaker. The
  portions and trials still take the stock from that beaker. A new part was needed for two reasons:
  - the trial parts take their portions from a 250 mL beaker only (the shared role registry's
    "equilibrium-mixture-source" allows that beaker or the syringe);
  - no library part poured one liquid into a beaker on its own. Transfer Liquid rinses the cylinder in with water,
    which would turn the ethanol stock pink.
- **Safety.** Notes 1, 3 and 5 and the safety confirmation now say that students handle cobalt(II) chloride only as
  the teacher's stock solution, never the solid, and always with gloves. Note 5 keeps the full hazards: cancer,
  fertility, genetic damage, skin allergy and asthma. Note 3 keeps the flames off, since the stock is in 95% ethanol.
  The safety text above is the design's original and is superseded by the shipped notes.
- **The draft.** `le-chatelier-cobalt-chloride.experiment.json` is brought into line with the shipped experiment: its
  description, bench, first part, safety notes 1, 3 and 5 and safety confirmation are the shipped ones.
- **Checks.** `compose-check.mjs` on the draft: 0 problems. The automatic player finishes the shipped experiment in
  21 steps, two fewer than before, with no warning. The stock holds no undissolved solid, so the portions no longer
  carry the known "appears" gap (M14).
