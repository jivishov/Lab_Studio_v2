# S08 Result connections

- **Needs:** S05, S07.
- **Seat:** A.
- **Runs beside:** S09 (it reads `document.ts`; tell its session when the reference form lands), S14.
- **Stops for Emil:** no.

## Why

When the drying part needs the filter paper's mass that the filtering part measured, the experiment file today contains the typed text `filtration--filter-paper-mass`. A developer knows that name. A teacher cannot be asked to type it, and a typing mistake produces an experiment that compiles and then cannot be finished.

Parts already declare what they produce. After S05 they also declare what they need. This stage lets a document say "this value comes from that part's result", has the build write the internal name, and checks that the connection makes sense.

## Read first

- `public/techniques-3d/catalogue.json` and `src/studio3d/experiment/catalogue.ts` from S05: each part's `results` and the inputs that accept a result.
- `src/studio3d/experiment/document.ts`, `compose.ts` and the three documents under `scripts/practice3d/experiments/`: find every hand-typed result name (three in the 3D experiments on 2026-11-09, all in hard water).
- `src/data/compileLabComposition.ts` lines 173 to 238: how the compiler names things inside a copy of a part, and when a name the experiment supplies is used as written. Read it closely; the next section depends on it.
- A compiled experiment's manifest, `compositionManifest.instances[].evidenceOutputs[]` (built near lines 1044 to 1063). Each entry has the result's compiled `id`, its `sourceId` inside the part, its `kind`, the `actionId` that records it and its `referenceId`. That list is how to find the compiled name of a part's result without assuming the spelling. `compositionManifest.origins` is not: it holds step and action ids only.

## How one part reads another's result today

Confirm each of these against the code before building on it. They were read on 2026-11-09 and not run.

- **The name is the result's `referenceId`.** The three hand-typed names in hard water (`filtration--filter-paper-mass`, `measuring-volume--sample-volume`, `drying--precipitate-mass`) are the producing copy's prefix followed by the result's `referenceId`, not by the evidence output's own id. The two can differ.
- **A `referenceId` can itself come from a configuration slot** (`hardWaterCalculationPractice.mjs` near line 103). So the compiled name can depend on the producing part's values. It can also depend on the part's `preserveIds.references`, a map from a name to the name the compiler must use instead of the prefixed one (line 234), and a name that already starts with the copy's prefix is not prefixed twice (line 235).
- **The consumer's side is a spelling rule.** The compiler gives every name inside a part its copy's prefix. A value that arrives through a configuration slot is used as written, with no prefix, only when the parameter it lands in has a name ending in a capital-letter pattern the compiler lists, such as `MeasurementId` or `CalculationId` (line 194; the test is case-sensitive), or is one of a few fixed names listed beside it. A parameter called plain `measurementId` falls to the looser rule (lines 228 to 235, which ignores letter case), gets the consumer's own prefix, and points at nothing. The whole action is cloned and walked, and each value is judged by its own innermost key (lines 173 to 181, called from `rewriteAction` near line 347).
- **Validation rules are named separately**, through `scopedReference` (lines 71 to 85 and 104). A step whose completion rule names another part's result needs the same care.

## What to build

**The reference.** `DocumentValue` gains one form:

```ts
| { from: { part: string; output: string } }   // part: an instance id in this document; output: a result id from the catalogue
```

Lab steps that read a result (a calculation between parts) use the same form.

**Resolving it.** In `src/studio3d/experiment/connections.ts`:

- `compiledResultName(producer, outputId) -> string`, where `producer` carries the producing part's instance id, its resolved technique, its values and its `preserveIds`. It is the one place that knows how a part's result is named once compiled. Derive the rule from the compiler. Prove it with a test that compiles the three shipped experiments and, for every entry in every `instances[].evidenceOutputs`, compares the function's answer with the entry's `referenceId`. All of them, not only the three that are connected today: a rule that fits three names can be wrong for the fourth. Nothing else in the product may build such a name.
- `composeExperiment` replaces each reference with that name before handing the source to the compiler.
- **Which inputs can take a reference.** Only a slot whose value lands in a parameter the compiler passes through (see the spelling rule above). When the catalogue says an input "needs a result", check that against the part's technique: follow the slot to the parameters it fills and confirm each one's name passes through. An input that claims to accept a result and lands in a parameter that would be prefixed is a defect in the part; report it as a finding against the part, not against the teacher's document.

**Checking it.** Added to `validateExperimentDocument`, each as one plain sentence naming both parts:

- the producing part exists and has that result;
- the kinds match (a mass measurement cannot feed a slot that wants a calculation) and the units match. Build this check as a warning first and run it on the three shipped connections. All three must come out as matching. One of them is the known odd case: `measuring-volume-3d.json` lists `sample-volume` as kind `notebook` while hard water reads it as a measurement, and that works. If the check objects to a connection that ships and plays, the declaration in the part's sheet is wrong (S05's ground), not the experiment. Make the check an error only once the three pass;
- the producer comes before the consumer. Parts run in the order written today, so this is a comparison of positions. Write it as a function over "the parts that must have run before this one", so that when explicit connections and branches arrive it changes in one place;
- an input that needs a result and has neither a reference nor a typed name is an error.

**Suggesting it.** `suggestConnections(document, catalogue) -> suggestions`: for each unconnected input, the nearest earlier part with a result of the right kind and unit. The editor (S10) uses this to connect things by default when a part is added. With two equally good candidates it suggests the nearer and marks the suggestion as a guess.

**Converting the shipped experiments.** Replace the hand-typed names in the three documents with references. `npm run practice3d:check` must still exit 0: the generated files do not change, because the reference resolves to the same text.

A typed name stays legal in a document, so older files keep working, but the validator reports it as a warning ("this value names a result by hand").

## Files this stage owns

`src/studio3d/experiment/connections.ts`, the reference form in `document.ts`, the resolving step in `compose.ts`, the three documents under `scripts/practice3d/experiments/`, `src/studio3d/__tests__/connections.test.ts`.

## Checks

- Type-check.
- `npm run practice3d:check`: exit 0, nothing changed.
- `goldenLabs.test.ts`: unchanged.
- `connections.test.ts` alone, including: every evidence output of the three shipped experiments is named correctly by `compiledResultName`; a wrong kind, a wrong unit, a consumer placed before its producer, and a missing connection each give the right sentence.
- `npm run c3d:check`.

## Done means

- No shipped document contains a hand-typed result name.
- A document can connect any declared result to any input that accepts it, and a connection that cannot work is refused with a sentence that says why.
- One function knows how compiled result names are spelled. It treats `measurementPrefix` as the 3D build does (see "Do not").

## Do not

- Do not change the compiler's naming. (Amended 2026-11-10, on Emil's yes to B3 item 5: the 3D build now gives `measurementPrefix` a per-copy name, by `PER_COPY_PARAMETER_NAMES` in `src/domain/compositionValidation.ts` and the compiler's `perCopyParameterNames` option, and a configuration value landing in it is used as written, like the fixed names beside line 194. Nothing else changed; the compiler line numbers above moved down by about eight.)
- Do not add unit conversion. Units must match exactly; a mismatch is a message.

## Known unknowns

- Whether every result a part produces has a unit recorded anywhere. Where S05 could not find one, the catalogue says so and this stage treats "no unit" as matching only "no unit".
- Results inside a repeated part (the compiler supports `repeat`). No 3D experiment uses repeats today. Refuse a reference into a repeated part with a clear message and note it as future work.
- Whether a lab step between parts (a calculation the experiment adds itself) reads results by the same rule as a part does. Lab steps are compiled as the experiment's own steps, not as a copy of a part, so their names may not be prefixed at all. Read how `composeLab.mjs` builds them and how paper chromatography's lab steps name what they read, then make `{ from }` work there too or say why it cannot.
- Whether S06's formula inputs pass through. S06 comes after this stage and names its reference keys to fit the rule (`sourceMeasurementId`, `sourceCalculationId` and the like, inside `formulaInputs`). If this stage finds that nested keys behave differently from top-level ones, write it in `reference/CODE_MAP.md`, because S06 relies on it.
