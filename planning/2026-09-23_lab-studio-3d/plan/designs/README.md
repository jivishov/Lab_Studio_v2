# Experiment designs (wave 4, `GROWTH_PLAN.md` section 8)

Each design is a note, `<experiment-id>.md`, and a draft experiment document, `<experiment-id>.experiment.json`, in
the format of `scripts/practice3d/experiments/*.json`. Emil approves designs in batches. An approved design is built
by the wave 1 recipe, starting with its draft in place of a saved document.

Check a draft from the repository folder:

```
node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs \
  planning/2026-09-23_lab-studio-3d/plan/tools/compose-check.mjs planning/2026-09-23_lab-studio-3d/plan/designs/
```

## Batch 1 (S24-designs-1, 2026-12-14)

All six drafts compose with 0 problems. Three compose only in part, and say so in their notes.

| # | Design | Draft | Verdict |
|---|---|---|---|
| 4 | `limiting-reactant-calcium-carbonate` | whole experiment | build now; percent yield unmarked until G1 |
| 6 | `acetic-acid-in-vinegar` | whole experiment | build now, once Emil names the vinegar's strength |
| 14 | `molar-volume-of-hydrogen` | whole, answer unmarked | wave 4 with G2 and G1 (parts library) |
| 5 | `standardize-naoh-with-khp` | first three parts | wave 4 with G3 and G1 (parts library); wave 5 if G3 needs runtime code |
| 11 | `enthalpy-of-neutralization` | composes, but its mixing step is wrong | wave 4 with G4 and G1 if no atom is needed; else wave 5 |
| 1 | `density-solid-and-liquid` | first two parts | wave 5 (a solid into a cylinder; a liquid on the balance) |

## The gaps the batch found

- **G1, a calculating part that reads any earlier results.** The only formula part, Calculate
  (`hard-water-calculation-3d`), reads a volume measured in mL and a mass worked out in g, nothing else. Five of six
  designs need another pair: a balance reading, a heat in J, a gas volume, a lab step's result. The runtime's formula
  step already reads any recorded measurement or calculation, so this is parts-library work. It is the most useful
  single piece of work for wave 4.
- **G2, the gas collection hands on its last volume** (molar volume).
- **G3, titrate a solution already in a vessel, solving for the titrant** (KHP).
- **G4, mix a measured second solution into the calorimeter** (neutralization).
- **G5, a solid into a cylinder, and a liquid's mass on the balance** (density): runtime, wave 5.

### Update (S24-parts-1, 2026-12-14)

- **G1 built:** Calculate from Earlier Results (`result-calculation-3d`). Its inputs are up to three earlier
  measurements and three earlier calculations, in any unit; the experiment's formula says which it reads. The vinegar,
  limiting-reactant, KHP, molar-volume and enthalpy drafts now mark their answers with it. It cannot read a lab step's
  result yet, only a part's.
- **G3 built:** Standardize a Titrant against a Weighed Solid (`weighed-standard-titration-3d`). It weighs and dissolves
  its own standard in the titration flask, so a rejected trial can start again with a fresh portion.
- **G2 built:** Collect a Gas and Read its Volume (`gas-volume-3d`).
- **G4 not built:** it needs a runtime addition (a liquid pour that makes the calorimeter's temperature curve). The
  design note, for Emil to answer, is `gap-mix-solutions-calorimeter.md`.

Each draft's note has its own "Update (S24-parts-1)" paragraph. The vinegar, limiting-reactant, KHP and molar-volume
drafts compose and the automatic player finishes them; the enthalpy draft composes but stops at its mixing step.

## Batch 2 (S24-designs-2, 2026-12-14)

When written, all six drafts composed with 0 problems. Two compose only in part, and three compose but read wrong in a
way the check cannot see; each note says which and why. (S22-library's lists for topic and level, merged later, made
the magnesium oxide and the sand, salt and iron drafts fail the check on those two fields; the fidelity review of
2026-12-14 put them in the library's words, and all six compose with 0 problems again. See the last update below.)

| # | Design | Draft | Verdict |
|---|---|---|---|
| 18 | `le-chatelier-cobalt-chloride` | whole experiment | build now (the rainbow display's cobalt parts); the ice bath waits for G8 |
| 15 | `heating-sodium-hydrogen-carbonate` | whole, but the heating part's words and calculation are wrong | wave 4 with G6 (parts library) |
| 2 | `percent-water-in-a-hydrate` | whole, but the heating part's words and calculation are wrong | wave 4 with G6 and G1; the blue colour needs G11 |
| 12 | `hess-law-sodium-hydroxide` | first two of three reactions; the second's words say water | wave 4 with G4 (batch 1), G9 and G1; wave 5 if G4 needs an atom |
| 3 | `empirical-formula-magnesium-oxide` | composes, but the runtime refuses its heating | wave 5 (G7) |
| 21 | `separate-sand-salt-iron` | first two parts | wave 5 (G10) |

Every draft fills in `topic`, `minutes` and `level` (decision 6 of the growth plan's questions). No vocabulary for
`level` is fixed yet (S22-library owns it); these drafts use "introductory" and "general chemistry", the second
being the level of AP Chemistry, as the fidelity review of S00-S20 (M12) puts it.

### The gaps batch 2 found

Batch 1's G1 (a calculating part that reads any earlier results) is needed by four of the six, and G4 (mix a measured
second solution into the calorimeter) by Hess's law as well as neutralization. The new gaps:

- **G6, heat and reweigh any solid** (hydrate, baking soda; magnesium oxide later). The heating part has no words, so
  its steps always say "the mixture", and its calculation is the carbonate composition, which assumes the equation
  candidate 15 asks the students to choose. The runtime already takes a product label and a formula, so this is
  parts-library work. The second most useful piece of work after G1: it unlocks two designs.
- **G7, a heating that gains mass, with the lid lifted for air** (magnesium oxide): runtime, wave 5.
- **G8, a cold-bath trial** (cobalt chloride): the heat trial's text says "hot water bath". Parts library.
- **G9, the dissolving calorimetry part names its liquid** (Hess's law, reaction 2). Parts library; could be built
  with G4.
- **G10, separating a solid mixture**: a magnet that removes iron, filtering a solid that is not a precipitate, and
  boiling water off a solution (sand, salt and iron): runtime, wave 5.
- **G11, a blue crystalline solid look** (hydrate): data in the shared visual-state registry, asked on its own.

No candidate in batch 2 needs a new reaction rule to play: every model value is a setup value worked out in its note.
The new materials and rules each note describes are only for working those values out from amounts later.

### Update (S24-parts-2, 2026-12-14)

- **G6 built:** Heat a Solid to Constant Mass (`heat-to-constant-mass-3d`). The experiment names the solid and what
  heating leaves; the part has no calculation and hands on its weighings. The hydrate draft marks its percent of water
  and its waters per formula unit with G1, the sodium hydrogen carbonate draft its percent left; both compose and the
  automatic player finishes them. The runtime still lists sodium carbonate in any heated residue's hidden contents:
  `gap-heated-residue-contents.md`, for Emil.
- **G9 built:** Measure a Temperature Change on Dissolving names its liquid (`{{word.liquid}}`, "water" by default, so
  the shipped hand warmer is unchanged). The Hess's law draft's reaction 2 says "hydrochloric acid"; reaction 3 still
  waits for G4.
- **G8 built:** Cool an Equilibrium Mixture (`cool-trial-3d`). No ice bath item is needed: a bath is a 250 mL beaker,
  as the hot bath is. The Le Chatelier draft has the cold trial and the automatic player finishes it.
- **G11 written up only:** `gap-blue-solid-look.md`, with the ice-water look G8 would like, for Emil.

The four drafts' topic and level now use the library's words (S22-library fixed them after batch 2 was written);
`empirical-formula-magnesium-oxide` and `separate-sand-salt-iron`, not touched here, still fail `compose-check.mjs` on
those two fields only.

### Update (the fidelity review of 2026-12-14, F13)

- `empirical-formula-magnesium-oxide`: topic "Stoichiometry and gravimetry", level "Introductory".
- `separate-sand-salt-iron`: level "Introductory" (its topic, "Separation", was already the library's).
- Batch 1's `density-solid-and-liquid` and `enthalpy-of-neutralization`, which had no topic, minutes or level, now
  have them: "Measurement" and "Thermochemistry"; "Introductory", from their audience ("Introductory chemistry
  students"), as S22-library's rule takes it; and 5 and 15 minutes by S22-library's rule (about 20 s a step,
  `evidence/C3D_S22_LIBRARY_EVIDENCE.md`) applied to the 12 and 38 steps that compose today. Both will grow when
  their missing steps are built.
- The other drafts' minutes (magnesium oxide 50, sand, salt and iron 60, Hess's law 60) are their designers'
  estimates of a wet-lab period, not that rule. A build recomputes them, as the review did for the seven experiments
  built on 2026-12-14.

All twelve drafts now compose with 0 problems.

## Wave 5 (`GROWTH_PLAN.md` section 9; Emil's answers of 2026-12-15)

Emil's answer to item 5 of 2026-12-15 was "go with your recommendations". Wave 5 adds to shared code, so it goes the
way stage S25 sets out (`stages/S25-new-abilities.md`): each package starts with a design note that lists every
shared-code change as an addition, Emil answers the note, and only then is anything built. No wave 5 design note is
written yet. This table records, for each wave 5 candidate, the note it has now and the note it waits for.

| Candidate | Note it has now | Waits for |
|---|---|---|
| 1, density of a solid and a liquid | `density-solid-and-liquid.md` (batch 1), the experiment's design | a design note for G5: a solid into a graduated cylinder (G5a) and a liquid's mass on the balance (G5b) |
| 3, empirical formula of magnesium oxide | `empirical-formula-magnesium-oxide.md` (batch 2), the experiment's design | a design note for G7: a heating that gains mass, with the lid lifted for air |
| 21, separate sand, salt and iron filings | `separate-sand-salt-iron.md` (batch 2), the experiment's design | a design note for G10: a magnet that pulls iron out of a solid mixture (G10a), filtering off a solid that is not a precipitate (G10b) and boiling water off a solution (G10c) |
| S25-flame | none | its design note, `S25-flame.md` |
| S25-cells | none | its design note, `S25-cells.md` |
| S25-electrolysis | none | its design note, `S25-electrolysis.md` |
| S25-colligative | none | its design note, `S25-colligative.md` |
| S25-gas-laws | none | its design note, `S25-gas-laws.md` |
| S25-distillation | none | its design note, `S25-distillation.md` |
| S25-synthesis | none | its design note, `S25-synthesis.md` |

The three experiment designs stay as they are: each composes only in part (density and sand, salt and iron) or is
refused at play (magnesium oxide) until its gaps are built.

## Item 3 of Emil's answers of 2026-12-15 (two 2D techniques, independent of 2D)

- Beer's Law Calibration plays in 3D from its own 3D version, `scripts/practice3d/beersLawCalibrationPractice.mjs`
  (Pack 3 in the simulation switcher); `#/3d/technique/beers-law-calibration` opens it.
- Titration Curve Analysis is held from 3D (`gap-titration-curve-analysis.md`). *Brought up to date 2026-12-25:* its
  three questions are settled. The pH paper atom is built (Emil, 2026-12-24), and questions 1 and 3 are taken as
  recommended under his standing instruction: titrate in the 250 mL Erlenmeyer flask, with no change to the shared
  zone `ring-stand-burette-receiver`, and build an experiment from parts. What holds it now is the formal trial's
  model check (`formalPhVolumeContexts` refuses `curve-unknown-acid`'s 0.099 M acid): question A (add one pairing,
  recommended) or B (titrate the trial's own 0.08 M acid) for Emil, in the note's "Checked 2026-12-25".
  *Built 2026-12-25 (Emil: "go with your recommendation", A): the pairing is added (`cc6455c`) and Titration Curve
  Analysis plays in 3D as the experiment `titration-curve-analysis-3d` (`86263ca`), which `#/3d/technique/titration-
  curve-analysis` opens; it is no longer held. The note's "Built 2026-12-25: option A".*

Both are listed in `src/studio3d/standIns.ts` (Titration Curve Analysis in `PLAYED_AS_EXPERIMENT_3D` since
2026-12-25). The 2D files and the 2D player are unchanged.

## Sources cited from memory

These notes cite some handbook values that were not read in the session that wrote them (no web reading was done):
the CRC Handbook densities and pKa, the CODATA thermodynamic key values, and the FDA vinegar guide. Each note marks
them. The build package checks each against the source before a student sees the number.

Batch 2 adds, also from memory and also marked in its notes: the IUPAC 2007 atomic masses of copper (63.546),
magnesium (24.3050) and hydrogen (1.00794), which `atomicMasses.json` does not hold; the CRC Handbook's enthalpy of
solution of sodium hydroxide (−44.51 kJ/mol) and sodium chloride's solubility; and the hazards of copper(II)
sulfate, cobalt(II) chloride, sodium hydroxide and burning magnesium. Values taken from the repository (the runtime's
molar masses of water and sodium hydrogen carbonate, the rainbow display's cobalt amounts, the heating experiment's
settings) are named where used.

## Item 2 of Emil's answers of 2026-12-24 (the pH paper atom)

- **Built:** the pH paper atom (`gap-ph-paper-atom.md`): dip a strip of universal indicator paper into a solution
  (the bench operation `dip-ph-paper`), then read its colour against the chart as a whole pH. Shared code as the note
  lists it, each an addition; the strip's 3D model; and the part Screen a Solution with pH Paper
  (`ph-paper-screen-3d`), whose defaults are Titration Curve Analysis's acid, with its second form, Screen the
  Titrant with pH Paper (`ph-paper-screen-titrant-3d`, 2026-12-25, the verifiers' S3 and C2).
- Next: Titration Curve Analysis in 3D (`gap-titration-curve-analysis.md`), which screens its acid and base with the
  two forms. The note's questions on the vessel and the form are taken as recommended under Emil's standing
  instruction (the 250 mL Erlenmeyer flask, no change to `ring-stand-burette-receiver`; an experiment from parts).
  It waits on question A or B: the formal trial refuses `curve-unknown-acid`'s numbers (the note, "Checked
  2026-12-25"). *Built 2026-12-25 on A (`cc6455c`, `86263ca`); see item 3 of Emil's answers of 2026-12-15 above.*

## Item 3 of Emil's answers of 2026-12-24 (G4 built; the enthalpy of neutralization ships)

- **G4 built:** Mix Two Solutions in a Calorimeter (`solution-mixing-3d`, `gap-mix-solutions-calorimeter.md`), on the
  runtime's reaction pour of 2026-12-15. No further shared code.
- `enthalpy-of-neutralization` is moved onto it and ships as a 3D experiment: the automatic player finishes it in 39
  steps with no findings, at ΔH −55.7 kJ/mol. Its "Before you start" page is empty (F2 and F4). The note's update says
  what changed. Its CODATA values are still cited from memory: the NIST WebBook could not be reached from the session
  that built it.
- Not done: the Hess's law draft's reaction 3 (`hess-law-sodium-hydroxide.md`) can now use the mixing part, but it was
  not moved; that is its own package.
