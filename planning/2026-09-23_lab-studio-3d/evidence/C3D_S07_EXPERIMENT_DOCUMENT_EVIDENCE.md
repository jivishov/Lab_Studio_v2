# Composable 3D, stage S07: an experiment as one document

Built 2026-11-10 on `claude/lab-studio-3d`, starting from `8145506` (S06's last commit). Before this stage, each of
the three shipped 3D experiments was a JavaScript module under `scripts/practice3d/labs/`, put together by a build
script, `composeLab.mjs`, that only ran under Node. Now each experiment is a JSON document with a declared shape.
The product itself checks a document, composes it and builds it into the lab the player plays, so the browser can do
what only the build script could. The three experiments are documents, and everything generated from them is byte
for byte what it was. A teacher's unfinished experiment can be kept in the browser between visits.

Commits: `ac28c4b` (composing moved into the product), `b0394c4`, `ebc474e` and `c8565be` (the three experiments as
documents, one each), `9ad6987` (building from a document), `1fde80e` (the draft store), `66df388` (the last old
helpers removed), and the commit that adds this note.

## What was built

- **The document's shape** (`src/studio3d/experiment/document.ts`). Described in the next section.
- **Checking and composing** (`compose.ts`). One pass checks a document against the parts it uses and, when nothing
  is wrong, writes the composition source and its summary, as `composeLab.mjs` did. Each check records a plain
  sentence and carries on, so one pass finds every problem. `validateExperimentDocument` returns the problems;
  `composeExperiment` throws them, joined, for the build script. `composeLab.mjs` is deleted.
- **Lab steps** (`labSteps.ts`). The notes, questions, calculations and teacher's checks between parts are stored as
  short descriptions and expanded into actions and steps when the experiment is composed. The step builders the
  part modules use (`action`, `node`) live here too, so there is one copy; `common.mjs` re-exports them.
- **Building from a document** (`buildFromDocument` in `build.ts`). It checks the shape, makes each part from the
  parts library with the document's choices, runs the check and compose, then builds as `buildExperiment` builds a
  source, with each setup field's starting value where the teacher gave none. Every failure comes back as a list of
  sentences, never as an exception.
- **The draft store** (`draftStore.ts`). `saveExperimentDraft` and `loadExperimentDraft` keep one draft under
  `lab-studio:3d:v1:experiment-draft`.
- **The three experiments as documents** (`scripts/practice3d/experiments/*.json`). The build reads each one,
  resolves its parts through the parts library it has just written, composes it with `compose.ts`, and ships the
  document as `public/labs-3d/documents/<id>.json`. `scripts/practice3d/labs/` is deleted, and so are the old
  module helpers in `common.mjs` (`setup`, `experiment`, `labRecord`, `labCalculation`, `labApproval`).
- **The modules' notes** (`scripts/practice3d/experiments/README.md`). JSON keeps no comments, so the reasons the
  modules gave beside their values, and every number worked out by hand, are written here, experiment by experiment.

## The document's shape, as built

A document is plain data. It starts with `format: "lab-studio-experiment"` and `formatVersion: 1`, then:

- `id`, `title`, `description`, `audience`, `learningGoals` and `safetyNotes`, as the 3D lab index has them.
- `bench`: the starting items, each as the compiler takes one (`id`, `definitionId`, `label`, `location`,
  `contents`). The one difference is that a starting volume may be a setup value.
- `parts`, in the order they run. Each has an `instanceId`; an optional short `title` for the step card; `part`, the
  id of a part or preset in the parts library; `items`, which bench item does each of the part's jobs (the part's
  own item id to a bench item id); `values`, one for each of the part's settings and nothing else; and optionally the
  teacher's `words` and `materials`, `models` (a model slot to one of the experiment's models) and `preserveIds`
  (ids the part keeps as its technique wrote them).
- `steps`, optional: groups of lab steps, each with an `id`, a `title`, `after` (the part it follows, or none to run
  first) and its steps. A step is `{ kind: "record" | "calculation" | "approval", id, title, description }` plus
  what its kind needs: a record's optional `note`, `tag` and `input` (a question answered in numbers, words or by a
  choice); a calculation's `parameters` with its `calculationId`; a teacher's check's optional `option` and `tag`.
- `setup`: the fields on the setup page (`id`, `label`, `kind`, `defaultValue`, and the limits and units the index
  already had). Where each field's value goes is not written; compose works it out.
- `rules`: limits across setup fields (the fields' sum plus `plus` may not exceed `atMost`, with a `message`).
- `chromatographyModels`, optional: each model's `id`, `solventFrontMm` and bands (`id`, `label`, `color`,
  `distanceMm`). A band's expected Rf is not written; compose works it out as the distance over the front.
- `modelAnswers`, optional: what a student writes in the free-text steps, for the automatic player.
- `layout`, optional: where the Studio draws each part.

A setup value is `{ "setup": "<field id>" }`, with `"offset": <number>` for a number field that needs an amount
added (the measuring part pours 1 mL less than the sample volume). The field names are the lab modules' own
wherever they had one; two changed because the brief names them: a part's `technique` became `part` (an id, not a
technique object) and its `configuration` became `values`.

Two fields are not read by the build: `layout`, as the brief says, and `modelAnswers`. The answers moved into the
documents from `src/studio3d/__tests__/support/modelAnswers.ts`, which S02 had marked for S07 to move; that file now
reads them from the shipped documents, so the tests and `c3d:check` keep their import and there is one copy.

**Two levels of checking.** `documentShapeProblems` asks only whether a value can be read as a document at all: the
format, the lists, text where text must be, and ids used twice. An unfinished draft passes it, so it can be read back
from storage. The full check then says what the draft still needs: a title, at least one part, a label for each
setup field. This split came out of writing the draft store: the first version rejected a draft with no title as
unreadable, which would have lost a teacher's work.

## Every problem, in plain words

Each refusal `composeLab.mjs` made is still made, now as a sentence that names the part, bench item, field or step
by what the teacher sees, and none stops the others from being found. In the order the old script checked:

- A setup field the experiment does not have: "The part "Precipitate the calcium"'s value for "precipitateMassG"
  uses the setup field "precipitateMg", which the experiment does not have."
- A field with no starting value: "The setup field "Sample volume" has no starting value." This is now checked
  once for every field, not only for a field something uses.
- An amount added to a field that cannot take one: "... adds an amount to the setup field "...": that needs a number
  field and a number to add."
- A part's item that does not exist, a bench item that does not exist, and a bench item of the wrong kind: "The part
  "..." puts a bench item in for "...", which the part does not have."; "... puts "funnel-1" in for its "funnel-1",
  but the bench has no item "funnel-1"."; "... needs a 250 mL beaker for its "beaker-250ml-1", but the bench item
  "Sodium carbonate solution" is a 150 mL beaker." Kinds of equipment are named by the equipment catalogue's own
  names, so a teacher never reads an internal id such as `beaker-150ml`.
- A job left without a bench item: "... needs an analytical balance for its "analytical-balance-1", and no bench
  item is chosen."
- Settings missing and settings the part does not have, one sentence each where the old script gave one list: "...
  has no value for "transferObservation"."; "... has a value for "colour", which the part does not have."
- Model slots: "... has no model for "..."."; "... binds a model to "...", which the part does not have."; "... uses
  the model "...", which the experiment does not have."
- A bench item no part uses, a field nothing uses, and a rule naming a field that is not there: "No part uses the
  bench item "Spare beaker" (spare-beaker-1)."; "The setup field "..." is not used anywhere."; "A rule ("...")
  names "rinseMl", which is not a setup field."
- Lab-step groups: an id a part or another group already has, an `after` that is not a part, a group with no title
  or no steps, a step id used twice, and a step that names a result no part makes ("The lab step "Count the dried
  masses" names drying--precipitate-mass, which no part in the experiment makes.").

Two old refusals cannot happen any more: a step whose node runs a different action, and an action with no effect.
Both were mistakes a hand-written module could make; a document describes a step once and compose writes the action
and its step together.

New refusals, for what a document can get wrong that a module could not: the shape problems above; a part the library
refused to make, in the library's words (next section), or, when the check is run without the library's reasons, "...
uses "...", which could not be found in the parts library."; a part that cannot be put into an experiment; an experiment with no id, no title or no parts; a setup field with no label; a model with no solvent front
above zero or a band with no distance; and a lab step that is not one of the three kinds, lacks its id, title or
description, asks a question with no kind of answer, label or (for a choice) options, or is a calculation that names
no result.

Each sentence also carries, where it has one, the part's instance id, the setting's id and the step's node id, so the
Studio can put it beside the right thing. `experimentDocument.test.ts` builds one document with 22 problems and checks
all 22 sentences, in order, and where five of them are placed.

## Choices made in the parts library

`buildFromDocument` makes each part from the library twice when it has to: once with nothing chosen, to learn the
part's own item kinds, then with the choices that differ. A bench item of the part's own kind is not a choice. This
matters for Paper Chromatography, whose part is not generic yet: the library refuses any choice for it, even one that
changes nothing, and its documents choose nothing. The build script resolves the shipped documents the same way,
with the same function. No labels are chosen, because they would change the shipped output.

A choice the library refuses comes back as one sentence naming the part, for example: "The part "Measure the sample"
could not be made from "measuring-volume-3d": measuring-volume: a funnel cannot do the job of "sample-bottle-1" here;
it can be reagent-bottle, sample-bottle, sample-bottle-1l, wash-bottle." The check carries on past a refused part, so
the other parts' problems come back with it, and the refused part's setup values still count as used (a field only it
reads is not reported as unused). A choice it allows is made in the part: with a 1 L sample bottle on the bench, the
measuring part becomes a specialised technique whose bottle is the 1 L one, and the built bench has it. All three are
tested.

## What the brief asked me to find out

- **Paper chromatography fits the shape.** Its two models are plain values once the setup values are written out,
  and its `preserveIds` are written out as the list the module used to work out (each measurement prefix and each
  reading of the trial). Nothing is carried as an opaque field.
- **Values worked out by hand.** These are numbers or names in a document that depend on something else, so nothing
  updates them when that changes. `scripts/practice3d/experiments/README.md` gives the working for each. S09 and S10
  should not leave a teacher to keep any of them in step by hand:
  - the filtration experiment's first rule, `plus` 32.25 mL: the sum of what four parts' steps add to the beaker
    (0.2 + 9 + 5 + 0.05 + 18);
  - its second rule, `plus` 1 mL: the dropping pipette's fill;
  - the measuring part's pour, the sample volume with `offset` −1;
  - in water hardness, the three result names typed by hand (`filtration--filter-paper-mass`,
    `measuring-volume--sample-volume`, `drying--precipitate-mass`); nothing checks them yet, and S08's result
    connections are meant to replace them;
  - in paper chromatography, the bench items, the models' ids, bands, labels and colours, and each trial's
    `preserveIds`, all copied from the two trials' techniques; the shared values repeated in both trials; the rule
    limit of 100 mm (the 110 mm strip less 10 mm); `spotVolumeMl` listed three times for three touches; and each
    band rule's `plus` of 1 mm.
  - `solventDepthMm` of 5 is written too, but the 3D loader replaces it, so it can safely go stale.
- **Water hardness repeats the filtration experiment.** It starts with the filtration experiment's bench, its first
  four parts, its setup fields and its rules. A document stands on its own (B6), so they are written out twice, and a
  fix to one must be made in both. The README says so.
- **The draft key.** `lab-studio:3d:v1:experiment-draft`, by the pattern in `UI_UX_HANDOFF.md` section 3.8. The
  existing Studio draft key, `lab-studio:3d:v1:draft`, is never written; a test checks it is left as it was. How the
  two drafts live side by side is S09's decision.

## Duplicates removed, and one left

- Composing, the lab-step builders and the offset arithmetic now each have one copy. `withOffset` is exported from
  `labs3dSetup.ts`, which already did the same rounding.
- The fingerprint helpers of `goldenLabs.test.ts` moved to `__tests__/support/fingerprint.ts`, so the new test uses
  the same ones. The golden file and every assertion in `goldenLabs.test.ts` are as they were at `8145506`.
- The setup page's starting values (each field's default as text) are one helper, `lab3DDefaults` in
  `labs3dSetup.ts`, used by `buildFromDocument` and `goldenLabs.test.ts`. The same one-line expression is still
  written out in `src/studio3d/check/shipped.ts`, `src/studio3d/player/Lab3DRoute.tsx`,
  `__tests__/experimentBuild.test.ts`, `__tests__/formula.test.ts` and twice in `__tests__/lab3d.test.ts`. Those
  files are not this stage's, so they are left for S20's tidy-up.
- `checkPart.ts` keeps its own experiment source. S03's comment said it should use the new compose, but it composes
  copies of any part with any kind of model list, renames each copy's own names, and keeps each Rf as the part wrote
  it, while a document carries chromatography models only and compose works each Rf out again. Folding them together
  would change what `c3d:check --parts` judges. The comment now says this.

## Files outside the brief's list

Small changes to files the brief does not name, each needed by the move: `labs3dSetup.ts` (two exported helpers,
added, nothing rewritten); `goldenLabs.test.ts` and `support/modelAnswers.ts` (read from the shared helpers and the
shipped documents); `support/fingerprint.ts` (new); `labSteps.test.ts` (built from the shipped document and the
library; its three refusal checks now match the new sentences word for word, no looser); `check.mts`, `checkPart.ts`
and the six part modules under `scripts/practice3d/parts/` (comments only). `partChoices.ts`, which the brief lists,
needed no change. Nothing under `src/player`, `src/studio`, `src/domain`, `src/data`, `src/runtime`,
`public/techniques` or `public/labs` changed.

## Limits

- **A refused part is checked only so far.** The check cannot compare a refused part's items, values and models with
  a technique it does not have, so those problems in that part show once the refusal is fixed. Every other part is
  checked in full.
- **The library's own refusal names kinds by their ids** and starts with the part's id ("measuring-volume: a funnel
  cannot do the job of ...; it can be reagent-bottle, sample-bottle, ..."). That sentence is written in the parts
  library (`specialise.ts`), not here. S10, which reads that file and offers only the kinds a job allows, is where a
  teacher would meet it and where to word it.
- **Not yet run in a browser page.** Nothing in `buildFromDocument`, `compose.ts` or `draftStore.ts` is Node-only,
  and the builder they call is the one the 3D player already uses, but no page calls them until S09.
- **Parts run in the order written**, as the brief says. There is no connection list yet.

## Checks

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`, which includes the tests): no errors.
- `npm run practice3d:check`: exit 0. Since `8145506` the only new files under `public/` are the three documents,
  and nothing else under `public/` changed. Run after each of steps 2, 3 (three times), 4 and 6.
- `goldenLabs.test.ts`: its assertions and `golden/labs.json` are unchanged since `8145506` (only its helpers moved);
  run alone, its 4 tests pass.
- `experimentDocument.test.ts`, alone: 10 tests pass (11 after the review below). `lab3d.test.ts`, alone: 24 pass.
  `labSteps.test.ts`, alone: 3 pass.
- `npm run c3d:check`: exit 0. The three experiments complete in 33, 59 and 81 steps, with the same warnings as
  before.

Not run, as the brief and the repository's validation policy say: the rest of the test suite, `c3d:check --parts`,
the content check, any browser check and any performance measurement.

## Fidelity review, 2026-11-10

Read against the brief again before S09. Three things fell short and are fixed in the commit after this note's first
version:

- The brief asks the check to return all problems instead of stopping at the first, but a part the library refused
  stopped it: `buildFromDocument` returned the refusal alone. The refusal is now one of the check's own sentences
  (`resolveDocumentParts` hands the library's reasons to the check), so it comes back beside every other problem, and
  the build script reports refusals through the same sentence. A new test makes one refusal and three other mistakes
  and gets all five sentences.
- Sentences named kinds of equipment by internal id, some ungrammatically ("a erlenmeyer-flask-250ml"). They now use
  the catalogue's names, with "a" or "an" to match.
- The document check was exported as `checkExperiment`, the same name as the player's acceptance check in
  `check/checkExperiment.ts`, which does something else. It is now `checkDocument`.

After the fixes: type-check clean; `npm run practice3d:check` exit 0 (generated files unchanged);
`experimentDocument.test.ts` 11 of 11 and `labSteps.test.ts` 3 of 3, each alone.
