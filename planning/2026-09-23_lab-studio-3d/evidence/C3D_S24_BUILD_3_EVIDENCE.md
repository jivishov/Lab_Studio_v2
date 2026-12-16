# S24-build-3 evidence: percent water in a hydrate, heating sodium hydrogen carbonate, and Le Chatelier's cold trial

Written 2026-12-14 by the cloud session on branch `claude/c3d-s24-build-3`. The branch starts from
`claude/c3d-s24-build-2` (#10) with `claude/c3d-s24-parts-2` (#11) merged in; `claude/charming-goldberg-z0j7tc` was
already in. The one merge conflict was `plan/designs/README.md`, where #11 added its "Update (S24-parts-2)" section;
it is kept. No generated file conflicted, and `practice3d:check`, `registries:check` and `capabilities:check` passed
on the merged base before any change.

## What was built

Two experiments from design batch 2, by the recipe S24-build-2 used, and one change to an experiment #10 ships:

| Experiment | Topic | Minutes | Level | Steps | Findings |
|---|---|---|---|---|---|
| Percent Water in a Hydrate | Stoichiometry and gravimetry | 45 | Introductory | 41 | none |
| Which Equation Describes Heating Sodium Hydrogen Carbonate? | Stoichiometry and gravimetry | 45 | Introductory | 41 | none |
| Le Chatelier's Principle with Cobalt Chloride (changed) | Equilibrium | 40 | Standard | 23 (was 20) | 5, known gap M14 (was 4) |

What changed from each draft, and why:

- **Hydrate.** The description said "watch it turn white", but on screen the hydrate is not blue: it draws as the
  registry's generic coarse solid (`granular-solid`, pale beige), since the blue solid look (G11) is shared data and is
  left out. The description now says the salt is "blue in the lab", and the prediction step says that every solid
  draws in the same pale granular look, so the colour comes from the text. The residue draws as the runtime's
  `heated-residue`, near white, so the colour question ("White or grey-white") matches what the screen shows. Safety
  note 2 said copper(II) sulfate "irritates the eyes"; supplier data sheets classify it as H319 (eye irritation) or
  H318 (serious eye damage), so it now says it "can damage the eyes". The ratio's constant, 159.61 g/mol, said copper
  was cited from memory; it now points to the table below.
- **Sodium hydrogen carbonate.** The setup help for the mass after heating named equation A, the answer. It now gives
  only the arithmetic and tells the teacher not to show it. The default itself, 1.2617 g, still gives the answer away
  to anyone who works it out, and the setup page is on the student's route (as in the shipped heating experiment);
  that is how every classroom value works today, so it is reported, not changed.
- **Le Chatelier.** Built from the draft as #11 left it (the ice-water bath, a fifth test tube, the cold trial part
  `cool-trial-3d`, and the prediction, bath and heat-direction steps naming cooling), keeping #10's own fixes: safety
  note 5 from supplier data sheets, and the model answers, four of which now name cooling and the ice-water bath. **Its
  fingerprint changes** (20 to 23 steps, 12 to 14 bench items, new hashes). #10 is not merged, so no merged shipped file
  changes.

## What students see instead of what was left out

- **The blue solid (G11).** The hydrate in the vial and the crucible draws as the registry's existing granular solid,
  pale beige, and turns near white when heated. Students are told in words that it is blue.
- **The heated residue's record.** The runtime's heating keeps the hydrate in the residue's hidden list of contents
  and adds sodium carbonate beside it (`gap-heated-residue-contents.md`). Students see only the crucible's label,
  "Anhydrous copper(II) sulfate", and the balance; the hidden list is not shown in 3D. For sodium hydrogen carbonate the
  list is right, since equation A is what the runtime assumes.
- **The ice in the bath.** The ice-water bath draws as clear water, like the hot bath; its label says "Ice-water
  bath".

## Chemistry added (`src/studio3d/chemistry/`)

- **Copper, 63.546(3)**, IUPAC 2007 (Wieser and Berglund, Pure Appl. Chem. 81, 2131-2156, 2009; the table's existing
  source). The table's page and the CIAAW copper page could not be opened from the cloud session; a web search
  returned 63.546(3) for copper in the 2007 table and on the CIAAW page. This checks the value the designs cited from
  memory.
- **Substances**, each worked out from the table, as its rule says: copper(II) sulfate 159.6086, copper(II) sulfate
  pentahydrate 249.6850, sodium hydrogen carbonate 84.0066 (the runtime's own figure), carbon dioxide 44.0095 and
  sodium oxide 61.9789 g/mol. Sodium oxide is there only because the step text shows its molar mass for a wrong
  candidate; it is in no rule.
- **Reactions:** CuSO4·5H2O(s) → CuSO4(s) + 5 H2O(g) (Los Medanos College, Chemistry 6 and 7 laboratory manual,
  Experiment 605, "Hydrates") and 2 NaHCO3(s) → Na2CO3(s) + H2O(g) + CO2(g) (the same manual's Experiment 604 and
  College of Alameda Chem 1A Experiment 7, both "Thermal Decomposition of Sodium Bicarbonate"). Each page was found by
  web search; none could be opened from the cloud session, so each equation was checked against the search's summary.
  Each rule says it needs heating. Neither experiment plays from these rules (each mass after heating is a setup
  value); they record the ratios the formulas use. The program code settles only the one reaction it is given, so a
  rule with a single reactant never runs on its own.
- The chemistry test now counts as precipitations only the reactions that form a solid from no solid, lists the six
  reactions, and adds two tests: each heating conserves every element, and the tables give the experiments' masses
  left (1.2785 g and 1.2617 g from 2.000 g) and the runtime's molar masses of water and sodium hydrogen carbonate.

## Commands, as run

All from the repository folder, with `export PATH=/opt/node24/bin:$PATH` (Node 24.22.3).

```
npm install                       # no lockfile; package-lock.json is not committed
npm run practice3d:build          # after each experiment
npm run c3d:check                 # exit 0 after each
UPDATE_GOLDEN=1 npx vitest run --config vite.config.ts src/studio3d/__tests__/goldenLabs.test.ts
npx tsc -p tsconfig.app.json --noEmit                       # clean
npm run practice3d:check                                    # exit 0
npm run registries:check; npm run capabilities:check        # current
npx vitest run --config vite.config.ts src/studio3d/__tests__/{acceptance,catalogue,connections,experimentDocument,goldenLabs,home,lab3d,library,milestoneB,shelfRoutes,share,formula,chemistry}.test.ts(x)
                                                            # 13 files, 230 tests, all pass
VITE_STUDIO_3D_V1=true npx vite --host 127.0.0.1 --port 5182 --strictPort
node planning/2026-09-23_lab-studio-3d/plan/tools/look.cjs <scratch> percent-water-in-a-hydrate heating-sodium-hydrogen-carbonate le-chatelier-cobalt-chloride
```

Fingerprints: two entries added to `golden/labs.json`, and Le Chatelier's changed. No other entry changed.

On the merged base, `lab3d.test.ts` failed: #11 added two twins (Heat a Solid to Constant Mass's and Cool an
Equilibrium Mixture's) and did not run that file. Its pinned twin list now includes them, and Heat a Solid to Constant
Mass joins the parts whose practice version is in the catalogue only. No other test changed except
`acceptance.test.ts` (two entries added, Le Chatelier's changed) and `chemistry.test.ts`.

No file changed in `src/runtime`, `src/domain`, `src/equipment`, `src/player`, `src/studio`, `src/styles/app.css`,
`public/techniques`, `public/labs` or `public/techniques-3d` (`git diff --stat 9d6e9cf` on those paths prints nothing).

## The automatic player's findings

- Hydrate and sodium hydrogen carbonate: none. The player's answers are 36.08 %, 5.00 and 63.08 %.
- Le Chatelier: five "appears" at "Pour a small portion of the stock into the test tube", one per portion, the new one
  in the ice-water trial. This is the runtime's known transfer gap (M14, `KNOWN_GAPS`), as in the shipped rainbow
  display. Fixing it is shared runtime code.
- Every other shipped experiment prints the same line as on the base.

## Browser look

Playwright's preinstalled Chromium at 1536 by 864, software rendering. Text and layout only. No page or console
errors.

- **Hydrate:** "6 parts, 41 steps"; the description reads as above; parts "Before you heat", "Heat the hydrate to
  constant mass", "After heating", the two calculations and "Write the formula"; the setup page shows its five values;
  the bench draws with the two balances, the ring stand and the pad, the rest on the shelf; the step card reads "Part
  1 of 6 · Before you heat · Step 1 of 41", "Put on your eye protection".
- **Sodium hydrogen carbonate:** "4 parts, 41 steps"; the title wraps to two lines on the intro card and fits; the
  setup page shows the new help for the mass after heating, with no equation in it.
- **Le Chatelier:** "9 parts, 23 steps"; the description names the ice-water bath.

## Values and their sources

- The molar masses in the step text: the tables above.
- **No source:** the tolerances, 0.1 % on the percent of water and the percent left, and 0.05 on the water ratio (the
  design notes' proposals, as S24-parts-2 says).

## Not run

The whole test suite, any other test file, and full browser playthroughs (gate G1), under the repository's
validation policy.
