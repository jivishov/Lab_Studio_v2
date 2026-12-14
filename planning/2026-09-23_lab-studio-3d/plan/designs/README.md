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

## Sources cited from memory

These notes cite some handbook values that were not read in the session that wrote them (no web reading was done):
the CRC Handbook densities and pKa, the CODATA thermodynamic key values, and the FDA vinegar guide. Each note marks
them. The build package checks each against the source before a student sees the number.
