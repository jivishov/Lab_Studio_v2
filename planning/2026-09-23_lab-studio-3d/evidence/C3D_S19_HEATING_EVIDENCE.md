# Composable 3D, stage S19: the heating and mass change pack

Built 2026-11-22 on `claude/lab-studio-3d`, starting from `e3b6722` (S19's pack order recorded). Nothing was
pushed, merged or deployed. The pack has one technique, `thermal-decomposition-mass-loss`. Its 3D practice, Heat and
Reweigh a Carbonate Mixture, already played alone; this pack makes it a generic part that experiments can compose.

## What now works

- `scripts/practice3d/parts/thermalDecomposition.mjs` is the part: a template technique and its sheet, made with
  `partFrom`, as the other generic parts are. It replaces `scripts/practice3d/heatReweighPractice.mjs`, which is
  deleted; nothing else imported it.
- Its default is the shipped practice, `public/techniques-3d/thermal-decomposition-mass-loss-practice.json`, byte for
  byte. That file, `index.json` and every file under `public/labs-3d/` are unchanged.
- Its preset, `thermal-decomposition-mass-loss-3d`, is new and composable. It is the practice with the "issued
  mass" setting dropped, so an experiment issues the mixture through its own bench instead.
- The parts library (`public/techniques-3d/catalogue.json`) lists the part as generic, in the family "Thermal
  decomposition". In the Studio's experiment mode its card is now the preset, available. It used to be the
  practice, marked "It cannot go into an experiment yet".

## The part (recipe steps 1 and 2)

**Jobs.** Eleven, each with a sentence saying what the item is for. Each job's allowed kinds are the ones the
catalogue's roles allow:

| Job | Default kind | Other kinds allowed |
| --- | --- | --- |
| `working-sample-portion-1`, the mixture issued to the student | small vial | reagent bottle, sample bottle |
| `unused-sample-recovery-1`, unheated mixture kept for reuse | 250 mL beaker | 125 mL and 250 mL Erlenmeyer flask |
| `heated-product-recovery-1`, the heated product | 250 mL beaker | 125 mL and 250 mL Erlenmeyer flask |
| pad, balances A and B, crucible with lid, ring stand, clay triangle, burner, tongs | as shipped | none |

The roles would also let both recovery jobs be a waste beaker. The sheet excludes it, with the reason "A waste
beaker holds what is thrown away; this container keeps material for reuse." Both containers keep material for
reuse, as the 2D lab's safety notes require.

**Settings.** Seven, each with its label, unit and help. Defaults are the practice's own, confirmed by Emil on
2026-10-06 (`DECISIONS.md`, `PACK2_EVIDENCE.md`):

- empty crucible and lid, 25 g;
- issued mixture, 2.5 g;
- sample, 2 g;
- residue, 1.557 g, the model's value: 60 % sodium hydrogen carbonate;
- gentle warming, 2 min;
- each heating, 10 min;
- heating strength, strong.

No setting has limits, because no source gives a range for any of them.

**Results.** The empty, loaded and final cooled masses (measurements, g), and the composition analysis
(calculation, g: the mass lost, with the composition the runtime template derives). The part receives the mixture
in its sample job and passes the product in its product-recovery job.

**Wording.** The sentences that name a job's kind use `{{noun.…}}`, so a flask in place of a beaker reads "flask".
These are the add-sample step and the two recovery steps and their messages. With the default kinds every
sentence is the shipped one.

The quoted container labels ("Unused Sample", "Product Made from Heating Samples") stay literal. They are the
labels the student writes on the containers, and `{{item.…}}` would lower-case their first letter.

**Not offered, and why.**

- No formula: the calculation is the runtime's carbonate template, not a formula a teacher can rewrite.
- No material input: that same template works out sodium hydrogen carbonate and sodium carbonate from the mass
  lost, so the template would get any other mixture wrong.
- No wording input: no sentence needs one.
- No capacity facts: no amount is poured.

## Models (step 3) and additions to shared code or data (step 4)

Every job's kinds already have a 3D model, so no model was made.

There are **no additions** to shared code or data: no atom, role, attachment point, model or step kind. So there
was nothing to put to Emil at step 4.

## Checks (step 5)

`npm run c3d:check -- --parts` judges the part alone and as two copies, from its defaults. It does this for the
default and for each other kind each job allows: 7 subjects. All 7 are **ok**: 36 steps alone, and the two copies
complete. The command still exits 1, for failures already on record in other parts:

- Dry and Weigh, two copies: "The oven door is closed" (S05, C1).
- The 10 mL cylinder in Transfer Liquid and Measure Liquid Volume is overfull (S15).

Every subject has the same two **material warnings**. They are new in the report, because the parts check skipped
this part while it had no composable preset:

- "At step "Heat the mixture" …, 0.443 g of solid vanished (it left Crucible with lid; nothing received it)."
  This is the water and carbon dioxide the decomposition gives off: they leave the bench as gas.
- "… 1.557 g of Sodium carbonate (dissolved) appeared (it reached Crucible with lid; nothing lost it)." This is the
  residue the heat step names. The ledger follows it as a named substance, so it appears where the mixture was.

The material ledger (`src/studio3d/check/conservation.ts`, `isDeclaredChange`) knows which steps declare a change:
precipitation, the drain and drying. It does not yet know that a heating with a residue declares one. Teaching it
would be a change to shared 3D check code, so it is listed below as a follow-up rather than made here.

Static checks, all exit 0:

- `tsc -b`
- `npm run practice3d:check` (no generated file differs from what the modules describe)
- `npm run registries:check`

The repository has no ESLint configuration, so there was no linter to run.

The two tests that named the old state were updated, and written but not run, under the repository's validation
policy:

- `catalogue.test.ts`: the part listed as generic, 16 techniques.
- `experimentEdits.test.ts`: no card unavailable; a part stripped of its preset still shows the reason.

These tests use the unchanged practice id and were left alone: `home.test.ts`, `pack2Practice.test.ts`,
`shelfSpots.test.ts`. Also intentionally not run, as the recipe's per-pack checks name them: the pack's tests each
alone, the 3D tests once, and `goldenLabs.test.ts`, which no file of this pack touches.

## The experiment (step 6)

`S19_heating_replicates.experiment.json` is "Heat a Carbonate Mixture in Replicate". In order:

1. A teacher's approval step.
2. Two copies of the preset, Replicate 1 and Replicate 2, each with its own crucible and its own vial of mixture.
   They share the pad, the stand, the triangle, the burner, the tongs and the two recovery containers. Five setup
   fields feed both copies, with the part's defaults.
3. A calculation step. It compares the copies' composition results with the runtime's
   `percentDifferenceCalculations` template, reading each copy's `composition-analysis` through a part reference.

Two setup rules:

- a sample cannot be larger than the 2.5 g in its vial;
- the residue cannot weigh more than the sample.

The audience, the first two learning goals and the safety notes come from the 2D Green Chemistry lab.

`S19_heating_check.mts` builds it as the Studio's check does:

- the parts library as shipped;
- `buildFromDocument` with the teacher's authority and the library's declarations;
- `checkExperiment` with the document's model answers.

Run from the repo root:

```
node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs planning/2026-09-23_lab-studio-3d/evidence/S19_heating_check.mts planning/2026-09-23_lab-studio-3d/evidence/S19_heating_replicates.experiment.json
```

Result: **ok, completes in 74 steps** (1 + 36 + 36 + 1). The building reported no diagnostics. The only findings
are the part's own two material warnings, once per copy.

**Why no other part.** The recipe asks for the new part composed with existing ones. No existing part can follow
or precede it with any chemical sense:

- Its product is solid sodium carbonate in a beaker. Precipitation and Filtration start from a solution, so the
  product would need dissolving first, and no part dissolves a solid (that is pack 8).
- Nothing upstream makes the carbonate mixture.

So the experiment composes the part with itself and with the existing lab steps (approval and calculation). Joining
two copies through a part reference is the same path a cross-part connection takes. This is a deviation from the
recipe's wording, and it is flagged here.

**Two findings from composing it.** Both are properties of the part's shipped steps:

1. The part ends with its crucible on balance A's pan: the product is tipped out there. So a second copy cannot
   weigh on the same balance. The first run of the check stopped at Replicate 2's "Put the crucible on the
   balance" ("That snap zone is already occupied."). In the experiment as saved, Replicate 2 weighs on the bench's
   balance B and leaves balance A alone.
2. The step text names "balance A" literally, for example "Put balance A on the bench and make every weighing in
   this run on it". So Replicate 2 tells the student "balance A" while they weigh on the item labelled "Analytical
   balance B". The checks cannot see this; a student would.

Both fixes change the shipped practice file, so neither was made. They are follow-ups for Emil below.

## One look in the browser (step 7)

Intentionally not run. The repository's `AGENTS.md` validation policy allows only source review and basic static
checks unless Emil asks for more. The part's default plays exactly as before, since its file is unchanged. The
preset is the same steps with one setting dropped.

## What a 3D remake of Green Chemistry Mixture Purification still needs

The 2D experiment plays in its own route (`customPlayerRoutes` in `src/App.tsx`). Its state lives in
`src/investigations/purifyMixtureGreenChemistry/`, mostly `routeAdapter.ts`, about 3,800 lines, outside the shared
material model. This part covers its bench operation: weigh, heat lid askew, cool, reweigh, and recover unused
mixture and product separately. A remake would still need:

1. **Heating to constant mass as a loop.** The route repeats heat, cool and weigh until two masses agree within a
   tolerance, up to a teacher-set `maximumHeatCycles`. The part heats exactly twice and asks the student to
   compare. A loop is a step kind the 3D player cannot perform: an addition for Emil, and possibly a runtime
   change.
2. **A master stock and working portions.** The route issues a working portion W from a master stock S for each
   replicate, and closes with "finalize unused master stock". Copies of this part give replicates, but with no
   shared stock to issue from or close.
3. **The second tare convention.** The route offers `record-crucible-plus-lid` and
   `tare-balance-with-crucible-plus-lid`. The part does only the first.
4. **Cooling choices.** The teacher configures a cooling endpoint and a heat-safe location. The part cools on the
   pad for a fixed time.
5. **The report, atom economy and peer review.** The route has the teacher's assigned report, its atom-economy
   calculation (`calculateAtomEconomyPercent` in `model.ts`) and a peer-review step. No 3D part or calculation
   template does these.
6. **Plan approval that locks the bench.** An approval lab step exists, as this experiment shows. The route also
   keeps everything locked until the method and safety precautions are approved, and records the approved
   route.
7. **An uncertainty record and the recovered product's provenance.** A record step could hold the first. The
   route also tracks what each recovery container holds and where it came from.
8. **Teacher-set solid amounts.** An experiment's bench can make only a liquid's volume a setup value. So the mass
   of mixture in a vial is fixed in the document: 2.5 g here.

Items 1, 2 and 5 are the large ones. Each is new shared behaviour, not a part.

## The coverage report

`reference/COVERAGE.md` was regenerated with the brief's command (`--entry weighing.solidMassG=2.037`). Two
changes to `scripts/practice3d/coverage.mts` were needed first:

1. **The heating pack leaves the pack list.** The script stops when a pack holds a technique that is already a
   Studio part, and `thermal-decomposition-mass-loss` now is one.
2. **A ranking fix.** With the heating technique a part, Purifying a Mixture with Green Chemistry needs no pack.
   The ranking loop then credited it to whichever pack it put first. That moved "Dissolving a metal for
   colorimetry" from sixth to first, against the order Emil chose. The script now counts experiments that are
   unlocked already before ranking, and lists them apart. The heating pack's note moved onto Green Chemistry's
   line: it plays in its own route, and this note lists what a remake needs.

The regenerated report differs from the 2026-11-21 one in these places:

- The heating technique is counted as a Studio part: 8 parts, 4 others that play in 3D.
- Green Chemistry is listed as unlocked already.
- The ranked packs keep their recorded order without the heating pack: temperature and time, titration,
  qualitative tests, colour and absorbance, metal colorimetry, extraction, solutions, vacuum gravimetry.
  Their figures are unchanged.

"Unlocked" is the report's own measure: every technique a part, and every step of the experiment's own a kind the
player has a control for. Green Chemistry meets that measure but is far from remade, as the section above says.

## Known limits

- With two recovery containers of different kinds, the plural in "separate labelled …s" names the first one's
  kind. With the default kinds both are beakers.
- A teacher's relabelling of a recovery container does not reach the quoted label in the step text.
- The heating material warnings remain, as described under Checks.

## Follow-ups

- **For Emil, one change to the shipped practice.** Both items change shipped text, so neither has been made:
  - End the part with the crucible back on the pad, so that copies can share one balance.
  - Name the weighing balance through its job instead of "balance A".
- **Teach the material ledger about heating.** A heat step with a residue declares a change: solid lost as gas,
  the residue's substance appearing. That would clear the two warnings. It is shared 3D check code.
  - Done 2026-11-27 (M14 of the fidelity review of S00-S20): `isDeclaredChange` declares a "heat-crucible" step with
    a `residueMassG`, so Heat and Reweigh plays with no warning.

## The commits

- `c436637` The generic part, its preset, the regenerated catalogue and the two updated tests.
- `ecdba88` The coverage script: the heating pack leaves the list, and the ranking fix.
- This note, the experiment document and its check script.
