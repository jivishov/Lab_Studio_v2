# Composable 3D, stage S08: one part reading another part's result

Built 2026-11-11 on `claude/lab-studio-3d`, starting from `596d2a8` (S09's last commit). Before this stage, when the
drying part needed the filter paper's mass that the filtering part weighed, the experiment file held the typed text
`filtration--filter-paper-mass`: the name the compiler gives that result inside the filtering part's copy. A teacher
cannot be asked to know that, and a typing mistake gave an experiment that built and then could not be finished.
Now the file says where the value comes from, and the build writes the name:

```json
"filterPaperMassMeasurementId": { "from": { "part": "filtration", "output": "filter-paper-mass" } }
```

`part` is a part of the same experiment (its instance id) and `output` is one of that part's results as the parts
library lists them. Hard water's three typed names are now written this way, and the lab it composes to is byte for
byte what it was.

Commits: `18694f7` (the connection, its checks and the wiring), `0bad7b2` (hard water converted), `618dc39` (tests,
and the parts check's new finding), and the commit that adds this note.

## What was built

- **The connection in a document** (`document.ts`): `ResultReference`, `{ from: { part, output } }`, allowed as a
  part's value and as a calculation lab step's parameter (alone or in a list). `isResultReference` tells one apart.
- **One place that knows how a result is named once compiled** (`connections.ts`, `compiledReferenceName` and
  `compiledResultName`). Nothing else in the product builds such a name. The rule, read from the compiler:
  - if the part records the result under one of its own values (`{{config.x}}`), the name is that value, or the
    value's default when the part leaves it out;
  - otherwise, if the part's `preserveIds.references` keeps the name, the name it keeps;
  - otherwise the part's instance id, two hyphens, and the name (`filtration--filter-paper-mass`), unless it already
    starts that way.
- **Which inputs can take a result** (`slotLandings`, `needLandingProblems`, `keepsConfiguredName`). A value only
  reaches another part's record if every place it lands keeps it as written; the compiler decides by the spelling of
  the parameter's name (see below). An input the parts library says reads a result, but that lands somewhere the
  compiler renames, is a fault in the part, and is reported as one: in the experiment's check (worded as the part's
  fault, not the teacher's) and in the parts check (`judgeParts`, new finding kind `unreadable-need`).
- **Checking a connection** (`resolveReference`, run by `compose.ts` for every connection in a part's values and in
  a calculation lab step). Each refusal is one sentence naming both ends. For example:
  - wrong kind: *The part "Calculate the hardness" reads "the dry solid's mass, by difference" (a calculation in g),
    but the part "Dry and weigh the solid" gives "the watch glass, paper and dry solid's mass" (a measurement in g).*
  - wrong unit: *The part "Calculate the hardness" reads "the sample's volume, as measured" (a measurement in mL), but
    the part "Filter the precipitate" gives "the dry filter paper's mass, as the balance shows it" (a measurement in
    g).* Units must match exactly; nothing is converted. A result with no unit fits only an input with none.
  - wrong order: *The part "Calculate the hardness" reads "the dry solid's mass, by difference" from the part "Dry and
    weigh the solid", which runs after it. Move that part earlier, or connect a result of a part before it.*
  - nothing connected: *The part "Calculate the hardness" reads "the sample's volume, as measured" (a measurement in
    mL), and no result is connected to it. Connect it to a result of a part before it.*
  - also: a part that is not in the experiment, a result the part does not record, a part that could not be made, a
    result connected to one of a part's settings, a calculation lab step whose own result is a connection.
  "Which parts have run before this one" is one function, `partsRunBefore`. Parts run in the order written today;
  when connections or branches decide the order, that function is the one place to change.
- **Suggestions** (`suggestConnections(document, catalogue)`). For each input that reads a result and is not
  connected, the nearest earlier part's result of the same kind and unit. When more than one fits, the nearest is
  suggested and marked `guess: true`. From the parts' starting values, hard water's suggestions are exactly the three
  connections it ships with, none a guess. S10 uses this to connect a part when it is added.
- **Wiring.** `buildFromDocument` takes the parts library's declarations (`declared`, from `declaredIn(catalogue)`)
  and returns the check's warnings with the build's diagnostics. The Studio's draft passes them. The build script
  (`scripts/practice3d/build.mjs`) refuses a shipped experiment with any problem, a warning included, so no shipped
  experiment can name a result by hand again.
- **The inspector** shows a connected value read-only: *From "Filter the precipitate": the dry filter paper's mass,
  as the balance shows it*. Connecting and disconnecting in the editor is S10.

## How the compiler treats a value that names another part's record

Confirmed against `src/data/compileLabComposition.ts` on 2026-11-11, and written into `connections.ts` with the lines
it follows:

- **Inside a step, each value is judged by its own innermost parameter name.** A name ending, with that exact capital
  letter, in `MeasurementId(s)`, `CalculationId(s)` and the like, or ending in `NotebookTag`, or `tag`, one of eight
  fixed names, or `measurementPrefix` (B3 item 5), keeps the value as written. Plain `measurementId`, `calculationId`,
  `referenceId`, `outputId` and the like give it the reading part's own prefix, so it points at nothing. `actionId`,
  `nodeId` and `timerId` must name the part's own steps or items. Anything else is left alone.
- **Nested values follow the same rule as top-level ones.** The compiler walks into objects and lists and judges each
  value by the key right above it. So S06's formula inputs (`formula.inputs.<name>.sourceMeasurementId`) pass
  through, and a nested plain `measurementId` would not. A test pins both (`connections.test.ts`, "judges a nested
  value by its own key").
- **Completion rules, edges and evidence outputs are different.** A step's prerequisites, a step's validation and the
  part's success criteria are rewritten field by field, and only `measurementId`, `notebookTag`, `calculationId` and
  `dataSeriesId` take the configured value (here the lowercase `measurementId` does keep it); any other field there is
  left holding the literal `{{config.x}}`. An edge keeps only `condition.calculationId`; an evidence output only its
  `referenceId`. `slotLandings` follows these too.
- **Every input the parts library offers as reading a result carries it through as written.** The two parts offered
  for experiments with such inputs are `drying-3d` (one) and `hard-water-calculation-3d` (two); every place each lands
  keeps it. The parts played alone (`drying-practice`, `hard-water-calculation-practice`) also land the value in their
  stand-in step's plain `measurementId`, which the compiler renames; that step records the value for the part played
  alone, so it is a record, not a read, and the check passes over it.

## Lab steps between parts

They read results by the same connection. Lab steps are the experiment's own steps, not a copy of a part, so the
compiler does not rename anything in them: the result's compiled name is written into the step exactly, and the step
reads it. A test adds a calculation step after the drying part that reads Dry and Weigh's precipitate mass by
connection; it composes with `drying--precipitate-mass` in the step's parameters and its effect's targets. A lab step
does not say a unit, so only the kind is checked there (from the parameter's name: `…MeasurementId` a measurement,
`…CalculationId` a calculation).

## Names typed by hand

A typed name is still accepted, so older files keep working, with a warning: *The part "Dry and weigh the solid"
names a result by hand: it reads "the dry filter paper's mass, weighed before filtering" as
"filtration--filter-paper-mass". Connect it to that part's result instead.* When the typed name matches nothing an
earlier part records, the warning says so: *No part before it records a result by that name, so the experiment may
not be finishable.* It stays a warning, as the brief asks, because a part may record a name the parts library does not
list.

Two behaviour changes follow:

- **A warning no longer stops an experiment from composing.** Before this stage every problem was an error.
- **A part added in the Studio starts with its stand-in name** (Dry and Weigh's need starts as `filter-paper-mass`),
  which no earlier part records, so until S10 connects it on adding, the Checks tab shows the second warning above
  for such a part. With the parts library's declarations, an input that reads a result and has no value at all is now
  the "no result is connected" error rather than "has no value".

## Repeated parts

The compiler can repeat a part; an experiment document has no way to ask for it, so no reference can point into a
repeated part today and nothing needed refusing. When documents gain repeats, `resolveReference` must refuse a
connection into one (which copy?) until there is a way to say which.

## The kinds and units of the three shipped connections

The brief asked for the kind and unit check to start as a warning until the three shipped connections passed. All
three fit (S05 had already declared `sample-volume` a measurement, though the part's own output list says notebook),
so the check is an error from the start.

## Something written twice

The two naming rules (how a result is named; which parameter names keep a configured value) are written again in
`connections.ts`, because the compiler does not export its helpers and this stage was told not to change it. The test
that compiles the three shipped experiments and compares every evidence output's name is the guard against the two
drifting apart. Exporting `scopedReference` and the key test from the compiler, a small addition to shared code, would
remove the copy; that needs your yes.

## Checks run

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`): exit 0.
- `npm run practice3d:check`: before regenerating, only `public/labs-3d/documents/hard-water-demo.json` (the
  published copy of the experiment document itself) was stale, as it must be once its source changes. Regenerated it
  with `npm run practice3d:build`, which wrote that one file and no other; the check then exits 0. The composed lab,
  `public/labs-3d/hard-water-demo.json`, and every other generated file are byte-identical.
- `goldenLabs.test.ts` alone: 4 passed.
- `connections.test.ts` alone: 17 passed. It covers: every evidence output of every part of the three shipped
  experiments named as the compiler names it (prefixed and preserved names both occur), the configuration-slot
  case, each refusal sentence above, both typed-name warnings, the typed name composing to the same lab as the
  connection, the lab-step connection, suggestions with and without a guess, the compiler's kept and renamed names,
  nested formula inputs, the stand-in exception, and every offered part's inputs carried through.
- `npm run c3d:check`: exit 0, output unchanged from before the stage.

Not run, under the repository's validation policy: the full test suite, `c3d:check --parts` (the new
`unreadable-need` finding uses the function `connections.test.ts` already runs on every offered part, which finds
nothing), and the Studio in a browser (the inspector change is a read-only line; S10 builds and looks at the
connection controls).
