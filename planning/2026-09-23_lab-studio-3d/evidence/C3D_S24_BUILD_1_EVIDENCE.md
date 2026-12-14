# S24-build-1 evidence: the limiting reactant and acetic acid in vinegar

Written 2026-12-14 by the cloud session on branch `claude/c3d-s24-build-1`.

## What was built

Two experiments from design batch 1 (`plan/designs/`), taken as their notes recommend in the planning session's
DECISIONS row of 2026-12-14:

- **Limiting Reactant: Calcium Chloride and Sodium Carbonate** (`limiting-reactant-calcium-carbonate`). Seven library
  parts and two groups of lab steps, 96 steps on 21 bench items. The theoretical yield is marked within 0.001 g; the
  percent yield is written in the student's own words and not marked, until a general calculating part exists.
- **Acetic Acid in Vinegar** (`acetic-acid-in-vinegar`). Prepare a Burette, then three trials of Titrate an Acid to an
  Indicator Endpoint, then the mean molarity (marked within 0.0005 M) and a written comparison with the label. 104
  steps on 11 bench items. The vinegar is 5.00 g of acetic acid per 100 mL, as on the label, measured undiluted, 5 mL
  at a time, with the 10 mL cylinder.

Each document is its draft with three lines added (topic, minutes, level) and one model answer for the automatic
player. The drafts had no model answers, so the player first stopped at the free-text step of each ("Work out the
percent yield", "Compare with the label"). The limiting reactant's setup help for the carbonate mass also lost a
repository path (see "Browser look").

| Experiment | Topic | Minutes | Level |
|---|---|---|---|
| Limiting Reactant | Stoichiometry and gravimetry | 60 | Standard |
| Acetic Acid in Vinegar | Acids and bases | 70 | Standard |

The minutes are a judgement: hard water's full investigation says 80 and one titration trial says 25.

## Commands, as run

All from the repository folder, with `export PATH=/opt/node24/bin:$PATH` (Node 24.22.3).

```
npm install                       # no lockfile; package-lock.json is not committed
npm run practice3d:build          # wrote the two labs, their documents and index.json
npm run c3d:check                 # exit 0
UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts
npx tsc -p tsconfig.app.json --noEmit                       # exit 0
npm run practice3d:check                                    # exit 0
npx vitest run --config vite.config.ts src/studio3d/__tests__/{acceptance,catalogue,connections,experimentDocument,goldenLabs,home,lab3d,library,milestoneB,shelfRoutes,share}.test.ts
                                                            # 11 files, 161 tests, all pass
VITE_STUDIO_3D_V1=true npx vite --host 127.0.0.1 --port 5182 --strictPort   # for the browser look
```

`git diff --stat 3d31a71 -- public/labs-3d public/techniques-3d src/studio3d/__tests__/golden` shows only the four new
files, new lines in `public/labs-3d/index.json` and 14 new lines in `golden/labs.json`. No existing shipped file and no
existing fingerprint changed.

## The automatic player's verdicts

The two new lines, as `c3d:check` prints them:

```
ok   Limiting Reactant: Calcium Chloride and Sodium Carbonate (limiting-reactant-calcium-carbonate): completes in 96 steps; 1 warning
       warning appears: At step "Fill a dropping pipette" of "Mix the two solutions", 0.8987 g of Sodium carbonate (dissolved) appeared (it reached Dropping pipette (carbonate); nothing lost it). The runtime's transfer copied what the source holds into the receiver instead of sharing it out by volume, a known gap in the shared runtime's accounting (M14), not a fault of this step.
ok   Acetic Acid in Vinegar (acetic-acid-in-vinegar): completes in 824 steps; 18 warnings
       warning unchecked-path: (six branches not taken: "Inspect the liquid-filled tip" and "Decide whether to continue, accept, or restart" in each trial)
       warning unchecked-path: (twelve steps never reached: the four steps of discarding a rejected trial, in each trial)
```

The one finding other than unchecked-path is the limiting reactant's "appears". It is the shared runtime's known
transfer gap (M14, `KNOWN_GAPS`): filling the dropping pipette copies what the beaker holds instead of sharing it out.
The shipped "What Makes Hard Water Hard?" shows the same warning, with the same 0.8987 g, at the same step of the same
part, because the limiting reactant uses that experiment's practice half. Fixing it is shared runtime code
(`src/runtime`), outside this package. The acceptance test pins it, as it pins hard water's.

The vinegar's warnings are the same kinds, per trial, as the shipped Acid-Base Titration's six.

The other 22 experiments print the same lines as before: for example Acid-Base Titration 210 steps, 6 warnings; Fruit
Juice 1548 steps, 38 warnings; Hydrogen Peroxide 1226 steps, 42 warnings; hard water's investigation 240 steps,
1 warning.

## Browser look

Playwright's preinstalled Chromium at 1536 by 864, against the dev server. For each experiment: open
`#/3d/play/<id>`, press "Next: setup", tick the checkbox, press "Save setup and start", wait 30 s. Text and layout only.

- **Limiting reactant.** "Before you start" lists 9 parts and 96 steps, from "Part 1 · Predict" to "Part 9 ·
  Theoretical yield and percent yield", and says a teacher sets 9 classroom values. The setup page shows the nine
  fields in two columns with their help, all readable. The help under "Sodium carbonate to weigh (planned)" showed a
  file path (`public/techniques/hard-water-practice-preparation.json`); it now reads "The figure from the practice
  preparation of the hard water lab." After starting, the bench drew with the oven, sink, balance, pump and the two
  jars on the shelves, and the step card read "Part 1 of 9 · Predict · Step 1 of 96", "Put on goggles", "Splash goggles
  go on before you weigh either solid."
- **Vinegar.** "Before you start" lists 6 parts and 104 steps and one classroom value, "Vinegar in each trial", 5 mL,
  with its help about the 41.6 mL endpoint. The bench drew with the ring stand and pH meter on the bench and the
  glassware and bottles on the shelves; the step card read "Part 1 of 6 · Safety first · Step 1 of 104" and the
  goggles note. The card's small heading wraps to three lines, as other experiments' long headings do; not changed.
- Neither page scrolled sideways, and neither logged a console error.

## Values and their sources

Checked against the repository:

- Molar masses 105.99, 110.98 and 100.09 g/mol in the limiting reactant's text: `src/studio3d/chemistry/substances.json`
  gives 105.9884, 110.984 and 100.0869 (IUPAC 2007).
- 2.037 g, 2.006 g and 1.71 g: `public/techniques/hard-water-practice-preparation.json`.
- Acetic acid's Ka, 1.753 × 10⁻⁵, with its NIST link: the shipped Acid-Base Titration's model, unchanged.

Not checkable in the repository, marked unchecked:

- Acetic acid's molar mass, 60.05 g/mol, which students see in "Compare with the label". Carbon and oxygen are in
  `atomicMasses.json`; hydrogen is not, and no 2D lab or table holds the figure. Hydrogen was not added: the
  experiment does not need it to play, and adding it without reading its source would be the kind of value decision 3
  forbids inventing.
- The vinegar's 0.8326 mol/L, which follows from 5.00 g per 100 mL (Emil's word, from the label) and that molar mass.
- The FDA 4 g per 100 mL floor named in the design note. Students do not see it.

## What is left out compared with the wet lab

From the design notes, unchanged:

- Limiting reactant: one ratio of reactants only, the carbonate always in excess; the precipitate's 1.71 g is the
  model's value and does not follow the weighed masses; the percent yield is not marked; no test of the filtrate with
  calcium chloride.
- Vinegar: no tenfold dilution (5 mL of neat vinegar by cylinder instead); the grams per 100 mL figure is not marked;
  the vinegar's density is not used; the titration model's numbers do not follow the setup field.

## Not run

The whole test suite, any other test file, and full browser playthroughs (gate G1), under the repository's
validation policy.
