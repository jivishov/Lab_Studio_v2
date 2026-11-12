# Composable 3D, stage S06: calculations a teacher writes as a formula

Built 2026-11-10 on `claude/lab-studio-3d`, starting from `cdf2e97` (S05's last commit). Before this stage, every
calculation a student answers was marked by code written for that one calculation. Now a calculate step can carry
its arithmetic as data: a formula of named inputs, constants and the four operations. The runtime works it out and
marks the student's answer as every other calculation is marked, and the automatic player answers it unaided. The
calculating part of the hard-water chain accepts a teacher's formula for its last step, and a teacher types it in
the experiment's inspector. Every shipped 3D technique and lab file is byte for byte the same; only the parts
library, `catalogue.json`, was regenerated.

Steps 1 to 5 and 7 were done on 2026-11-10. Step 6, the formula's section in the inspector, needed S08's connections
and S09's experiment inspector, so it waited for them. It was built on 2026-11-11, after S08, S09 and S10 were done,
at Emil's "Finish S06 step 6", and is described under "Step 6". All three of the brief's "Done means" are met.

Commits: `ed48808` (the declaration, the evaluator and the text parser), `be1c42e` (the runtime, the validation and
the proofs), `2b00957` (the automatic player), `54247f2` (the calculating part's formula input), `8145506` (this
note), and the `[S06]` commit of 2026-11-11 that adds step 6 and its part of this note.

## What was built

- **The declaration** (`src/domain/types.ts`). A calculate step whose `parameters.template` is `"formula"` carries
  a `formula` beside its parameters: the tree, the inputs, optional constants and optional decimal places. A tree
  node is an operation (`add`, `sub`, `mul` or `div`) with its arguments, or a leaf: a number, an input's name or a
  constant's name. Each input reads exactly one recorded value, a measurement (`sourceMeasurementId`) or a
  calculation (`sourceCalculationId`), and may give a plain label for messages. Each constant has a value, a label
  and a source. The result's name, unit and tolerance stay in the parameters, under the names every template uses
  (`calculationId`, `unit`, `tolerance`). One table of the four operations, with how many arguments each takes, is
  read by the validator, the evaluator and the text parser.
- **The evaluator** (`src/runtime/formula.ts`, new). `evaluateFormula(tree, values, constants)` walks the tree and
  gives either a number or a plain sentence: for dividing by zero, a missing input or constant, a result too large
  to be a number, or a malformed tree. It never evaluates text.
- **The runtime** (`src/runtime/reducer.ts`). One branch in the calculate handler, reached only when the template is
  `formula`. Every other template, and the `analysis` contract, take the path they took before.
- **The validation** (`src/domain/validation.ts`). One new function, called beside the existing action checks.
- **The formula as text** (`src/studio3d/experiment/formulaText.ts`, new). `parseFormula(text, inputNames,
  constantNames)` reads what a teacher types, such as `mass × 1000000 ÷ volume`: `+ - × ÷ * /`, parentheses,
  numbers and the given names, nothing else. `formulaToText(tree)` writes a tree back as text. This is editor code;
  the runtime only ever sees the tree.
- **The calculating part's formula input** (`scripts/practice3d/parts/calculation.mjs`, `partChoices.ts`,
  `partSheet.ts`, `specialise.ts` and `catalogue.ts` under `src/studio3d/experiment/`). Described below.
- **The formula in the inspector** (step 6): a Formula section for the calculating part in the experiment's inspector,
  described under "Step 6".
- **Tests**: `src/studio3d/__tests__/formula.test.ts` (32) and `formulaText.test.ts` (9), described under "Checks",
  and two tests for step 6 in `experimentEdits.test.ts`.

## Where the formula lives, and why not in the parameters

The brief puts the formula's tree, inputs and constants inside the step's parameters, as `formulaTree`,
`formulaInputs` and `formulaConstants`. But a parameter can hold only text, a number, true or false, or a list of
text (`ActionParameterValue` in `types.ts`), and none of the 27,485 parameter values under `public/` is an object.
Every other structured piece of a step (`volume`, `mass`, `analysis`, `runtimeRepeat` and the rest) is a typed field
beside the parameters, so that the validator checks it. The formula follows them: it is a field called `formula`
beside the parameters. Putting it inside the parameters would have meant widening their type, which every reader of
parameters would feel.

That costs one new type, with its parts, and one optional field in `types.ts`. I counted it inside B3 item 2,
Emil's yes to adding the formula template to shared code, because any honest version of that item needs a type for
the declaration. The whole diff is at the end of this note.

**The names are free.** The brief warns that twelve shipped 2D files use `formula`, and a scan of every JSON file
under `public/` finds the same twelve. In three technique files (`blue1-class-calibration`,
`blue1-standard-dilutions` and `quick-ache-analysis-report`) it is a parameter holding a line of text for the
student. In the other nine it is a chemical formula under a titration's analyte, titrant or samples. None has
`formula` beside a step's parameters, and no step anywhere has the template `formula`. The runtime branch reads only
the new field, and only when the template is `formula`, so those twelve files take the path they took before.
`sourceMeasurementId` and `sourceCalculationId` exist in shipped files only as flat parameters, and their one
reader (`standaloneEvidenceAudit.ts`) reads only parameters, so it never meets the same names inside a formula.
`decimalPlaces` appears only inside two assay profiles' rounding policies.

**Spelling.** The input names end in `MeasurementId` and `CalculationId` with a capital letter, as the brief said,
and the compiler renames them where they sit, inside the formula. A test proves both of the brief's rules on the
compiled six-part hard-water experiment. An input read through the part's configuration slot compiles to the name
its producer gave it (`drying--precipitate-mass`, `measuring-volume--sample-volume`). An input written as a plain
name gets the reading part's own prefix (`hard-water-calculation--sample-volume`), as every other measurement name
does. So an input from another part must come through a slot, and that is how the calculating part reads its
inputs.

## How a formula is worked out and marked

When the student submits the step, the runtime:

1. Finds each input's recorded value: the measurement or the calculation the input names. It takes a calculation's
   recorded value whether or not that calculation was marked right, as the templates do (the hardness template
   reads the mass by difference that way), so a student's own slip carries into the expected answer. If a value has
   not been recorded, the step is refused in the input's own words: "The precipitate mass has not been recorded
   yet."
2. Works the tree out. `add` and `mul` take two or more arguments and work left to right; `sub` and `div` take
   exactly two. If the arithmetic fails, the step is refused with the evaluator's sentence.
3. Rounds the result to `decimalPlaces`, if the formula declares it (see "Rounding").
4. Marks the student's answer with `isWithinTolerance(value, expected, tolerance)`, as every template does. It then
   records the same entry the templates record (the result's name, label, value, unit, expected value, tolerance,
   whether it passed, and the step), with the same notebook entry. The rule that judges a calculation step complete
   (`calculationWithinTolerance`) and the automatic player read that entry unchanged.

There are two small differences from the templates. A template that is given no tolerance uses 0.5. A formula step
must give one (the validator refuses it otherwise), and if one is missing anyway the runtime accepts only the exact
answer, so it is never lenient. And the hardness template writes its own unit, "mg/L as CaCO3", whatever the step
says, while a formula step's unit is the one its parameters give.

## Rounding

The reducer does not round. Each template's function in `src/runtime/calculations.ts` rounds its own result with
`Number(x.toFixed(n))`, with `n` fixed for that function: 2 for the hardness (line 174), 5 for a mass, 6 for a
molarity, 4 for an absorbance, and so on. A formula rounds the same way, `Number(x.toFixed(decimalPlaces))`, where
`decimalPlaces` is a whole number from 0 to 12 that the formula declares. If it is left out, the result is not
rounded. The hardness formula in the tests declares 2, which is why 36.67 mg/L and 1317.78 mg/L come out exactly as
the template's do.

## The proofs

**Marked as the hardness template marks.** The test writes the calculating part's hardness step with the `formula`
template (the precipitate's mass × 1,000,000 ÷ the sample's volume, rounded to 2 places) and plays both versions
over seven setups: 375, 600, 36.67, 1317.78, 2 and 220 mg/L, and 375 again with a tolerance of 0. In every setup the
whole state before the step is the same for both, and the expected value is the hardness worked out by hand. Nine
answers are marked the same by both: the right one, each edge of the tolerance, just outside each edge, 0.004 off,
rounded to a whole number, ten times too large, and 0. The only things blanked in the comparison are the clock and
the random part of a message's id.

The equality rests on one thing: the hardness template also divides by a preconcentration factor, a step parameter
that defaults to 1. The demo does not preconcentrate, so the factor is 1 and the formula has no such term. A teacher
whose method preconcentrates writes the factor into the formula.

**A formula reading another part's results.** The six-part hard-water experiment, with its calculating part's
hardness written as a formula, is compiled through the Studio's own build (`buildExperiment`, as a teacher). The
automatic player plays it to 375 mg/L, marked right. Its inputs compile to the producers' names, as described under
"Spelling".

**The automatic player.** It learns a calculation's answer by trying the step once and reading `expected` from the
entry the runtime writes. The formula branch writes the same entry, so the player answered the formula step in all
seven setups without a change. `answers.ts` is untouched.

**The validator.** Fourteen broken formulas are each refused with a sentence that names the fault: the template
with no formula; a formula under another template; no unit; no tolerance; a negative tolerance; an input that names
two records; an input the formula does not use; a name that is not an input; a constant with no source; a constant
with an input's name; three arguments to subtract; an operation it does not know; too many decimal places; and a
field it does not know.

## The calculating part's formula input

A teacher's formula is one more choice for a part (`PartChoices.formula`). It holds the tree as `parseFormula` reads
it, the unit, any constants, the decimal places, and for each name in the tree, which of the part's needs holds its
value. The sheet says where a formula goes: its new `formula` input names the step it replaces (the hardness, the
part's last step), gives a label for teachers, and names the tolerance setting.

- **Each input reads one of the part's needs.** The calculating part needs the sample's volume and the precipitate's
  mass from earlier parts, through two configuration slots. Each name in the formula reads its value through one of
  those slots. An experiment therefore connects it exactly as it connects the need (through S08's connections),
  and its kind and unit are the need's. A teacher never types an internal name.
- **A formula reads every need the step read.** A preset drops the step that stands in for a need and keeps the
  need's slot. A formula that left a need unread would leave a slot nothing uses, which `specialise` refuses, so the
  formula is refused first, in plain words.
- **The wording is three wording inputs**: the step's name, the question the student is asked, and the line shown
  when the answer is right. That is the mechanism every part uses (S04), not new fields for formulas. Their defaults
  are today's text, so nothing changes until a teacher writes new ones.
- **The tolerance stays the part's setting**, "How far the student's hardness may be from the computed one".
- **Only the last step is replaced.** The mass by difference stays as it is, and both presets keep the hardness
  template.

The test types the hardness as "mass × 1000000 ÷ volume", connects each name to its need, and specialises both the
practice version and the composable twin. Each comes out field for field equal to the technique the proofs above
use, apart from its id, which gains `_` and eight hex digits as it does for every choice. Played alone, it reaches
375 mg/L. The teacher's wording reaches the step, its process node and its success line. Three choices are refused
with sentences: a formula for a part that takes none, a name connected to something that is not a need, and a
formula that leaves a need unread.

`public/techniques-3d/catalogue.json` was regenerated, which B4 covers. Only the calculating part's entry (its
wording inputs, its formula input and the templates that use them) and the library's version changed. Every
practice and twin technique file is byte for byte the same.

## What the brief asked me to find out

- **`deriveActionEffectContract` needs no change.** It never reads the template. A calculate step's effects come
  from its interaction (`submitCalculation`), so a formula step derives exactly what the hardness step does.
  `src/domain/atomRegistry.ts` is untouched.
- **No new atom.** The calculating part's two calculate steps carry no atom (the part declares their effects
  itself), and a formula step is the same kind of step. So there was no question for Emil under B3 item 4.
- **A free list of formula steps** was not needed. One replaceable last step serves the hard-water chain, and the
  brief's sulfate example reads the same two values, a precipitate's mass and a sample's volume. A part that is a
  free list of formula steps stays later work.
- **Functions beyond the four operations**: none were needed here. pH would need a logarithm, and replicate trials
  an average; both can be added later the same way.
- **Constants**: none shipped and none invented. The sulfate factor in the brief is an illustration; a real one needs
  a source Emil accepts.

## Limits

- **The result is still named and described as the hardness.** Step 6 was to settle this, and does not; it is a
  question for Emil. Whatever a formula works out, the step's result keeps the name `hardness-mg-l`. The canvas card
  and the connections call it "the water's hardness" in mg/L as CaCO3, whatever unit the formula gives. The part's
  title ("Calculate Hardness"), its learning goal, and the tolerance setting's label are the hardness's too. The
  reason it stays: a part's results are declared once, in the parts library, for every experiment (`declaredIn` in
  `src/studio3d/experiment/connections.ts`), and a later part's need is checked against the declared result's kind
  and unit. For a formula to rename its result or change its unit, an experiment would have to override what the
  library declares, which changes how S08's connections work. Nothing reads the calculating part's result today, so
  no wrong connection can follow. But a teacher who writes a formula for something else sees hardness wording, and
  the student is asked the question in the part's own words unless the teacher rewrites them under Wording.
- **Input names come from the needs' words.** "The sample's volume, as measured" gives `volume`, and "the dry solid's
  mass, by difference" gives `mass`. A teacher cannot rename them. A saved formula keeps the names it was saved
  with.
- **Only the part's two needs.** A formula here can read the sample's volume and the precipitate's mass, and must
  read both. It cannot read a third earlier result.
- **No order check for inputs.** Formula inputs do not join the check that a value is produced before it is read.
  The brief does not ask for it, and that check knows only some producers. A missing input is already caught twice:
  the automatic player stops, and the runtime refuses the step in the input's own words.
- **Units are labels.** There is no unit arithmetic, as the brief says. The formula's unit is what the student reads;
  nothing compares it with the unit the library declares for the result (see the first limit).

## Step 6: the formula in the inspector

Built 2026-11-11 on top of S10's last commit, `3f4372e`, by the session that did S10. Step 6 adds no shared code: every
file it touches is 3D code under `src/studio3d/`.

**What a teacher sees.** Selecting the calculating part in an experiment shows a Formula section under Connections.
It is shown only for a part whose library entry has a formula input, which today is only the calculating part.

- **What it can use.** One row per input. Each input is one of the part's needs, shown with the short name the formula
  uses in a box (`volume`, `mass`), the need's words, where its value comes from ("from Measure the sample"), and the
  same chip the Connections rows show for that kind of value ("From the bench", "Calculated"). Nothing here is typed.
  Where a value comes from is changed under Connections or by dragging on the canvas, which S08 and S10 built, and
  the row's words come from the same function the Connections rows use.
- **Formula.** One text field. When the teacher leaves the field, a fault shows as one sentence under it. Examples
  are an unclosed bracket ("A “(” is never closed."), a name that is not an input or a constant, and a need the
  formula leaves out. The first two sentences come from `parseFormula`, and the last from the step's new
  `partFormula.ts`.
- **Constants.** There are none until the teacher adds one. Each has a name, a value, what it is and where it comes
  from, and all four are required. A constant the formula does not use is refused. No constant was shipped or
  invented.
- **Unit of the answer**, filled in with the result's unit (mg/L as CaCO3), and **decimal places**, where empty
  means not rounded.
- **The tolerance** is not a new field. A line names the part's own tolerance setting, which stays under Values, and
  says that the question's wording is under Wording.
- **"Use this formula"** makes one edit, with its own line in the history ("Use the formula mass × 1000000 ÷ volume in
  Calculate the hardness"), so undo and redo work as for any other edit. Until it is pressed the fields are a draft,
  so a half-typed formula or an unused constant never leaves the experiment unbuildable. "Go back to the part's own
  calculation" removes the formula, again in one edit.

**How it is stored.** A part in an experiment document gains an optional `formula` (`document.ts`). It holds the
`FormulaChoice` that step 5 defined, and `compose.ts` hands it to `specialise` with the part's other choices. When a
document is opened, a formula without its arithmetic, its inputs and its unit is refused. `setFormula`
(`experimentEdits.ts`) refuses three things, each in a sentence and before `specialise` would: a formula for a part
that takes none, an input that is not one of the part's needs, and a formula that leaves a need unread.

**The files.** New are `FormulaSection.tsx` (the section) and `partFormula.ts` (the inputs, the draft and the reading
of a draft), both under `src/studio3d/studio/experiment/`. Changed are:

- `experimentEdits.ts`, which gains `setFormula`;
- `PartSections.tsx`, where the Connections row's chips moved into `SourceChips`, so the Connections row and the
  formula's rows share one;
- `ExperimentInspector.tsx`, with the line that mounts the section;
- `studio3d-studio.css`, with three rules;
- `document.ts` and `compose.ts` under `src/studio3d/experiment/`, with the `formula` field.

The brief named one new file and its mount line. The rest belong to S07, S09 and S10, which are all done; a formula
saved in an experiment needs a place in its document, and the section needs an edit to make.

**Tests.** `experimentEdits.test.ts` has two new tests:

- The first works on the shipped hard-water example. It checks:
  - the inputs and where each comes from;
  - that "mass × 1000000 ÷ volume" is read into the formula, connected through the two needs;
  - that the built hardness step uses the `formula` template with that tree;
  - that the verdict still says students can complete it;
  - that going back gives the document exactly as it was;
  - `setFormula`'s three refusals, and the opening check.
- The second checks each sentence a draft can give, and the field it is shown under.

**The browser look**, at 1536×864 (`S06_formula_section_as_shipped.jpg`, `S06_formula_parser_sentence.jpg` and
`S06_formula_in_use.jpg` under `evidence/renders/`):

1. I opened "Determine Water Hardness" from Open… under Examples. It has six parts, and the verdict said "Students
   can complete this: 59 steps". Filter the precipitate kept its one shipped warning: 5 mL of wash water vanishes at
   "Wet the paper".
2. Calculate Hardness's Formula section listed:
   - `volume`, from Measure the sample, From the bench;
   - `mass`, from Dry and weigh the solid, Calculated;
   - an empty formula and no constants;
   - the unit mg/L as CaCO3;
   - the tolerance line, naming "How far the student's hardness may be from the computed one".
3. I typed three faulty formulas, and each gave one sentence under the field:
   - "mass × 1000000": "The formula does not use “volume” (the sample's volume, as measured). The part's own
     calculation reads it, so a formula here reads it too."
   - "mass × k ÷ volume": "“k” is not one of this formula's inputs or constants (volume, mass)."
   - "mass × (1000000 ÷ volume": "A “(” is never closed."
4. I typed "mass × 1000000 ÷ volume" with 2 decimal places, the hardness template's own rounding, and pressed Use this
   formula:
   - the verdict settled again at "Students can complete this: 59 steps";
   - the Checks tab showed 0 problems and the same one warning;
   - the history's last line read "Use the formula mass × 1000000 ÷ volume in Calculate the hardness";
   - the page did not scroll sideways.
5. I pressed "Go back to the part's own calculation". The verdict stayed at 59 steps, and the section went back to
   the part's own calculation.

There were no console errors and no page errors. I did not open the 3D preview of the formula step in the browser.
The verdict comes from the automatic player playing the built experiment, formula step included, and the test above
shows that the built step uses the formula.

## Shared code: the whole diff

Four files, all additions. `src/runtime/formula.ts` is new. `src/domain/types.ts` gains the declaration's types and
one optional field on `ActionDefinition`. `src/domain/validation.ts` gains one import, one function and the line
that calls it. `src/runtime/reducer.ts` gains one import and one branch. No existing line was changed, moved or
removed. This is `git diff cdf2e97..54247f2` for those four files.

```diff
diff --git a/src/domain/types.ts b/src/domain/types.ts
index 75ce3cc..86e4535 100644
--- a/src/domain/types.ts
+++ b/src/domain/types.ts
@@ -445,6 +445,68 @@ export type ActionAnalysisContract =
       outputCalculationId: string;
     };
 
+/**
+ * A calculation whose arithmetic is declared as data (stage S06 of the composable 3D plan; B3 item 2, approved by
+ * Emil on 2026-11-09). A calculate step whose `parameters.template` is "formula" carries one beside its parameters,
+ * as `analysis` is carried, because a parameter holds only flat values. Its `calculationId`, `unit` and `tolerance`
+ * stay in the parameters under the names every template uses. The runtime works the tree out with `evaluateFormula`
+ * (`src/runtime/formula.ts`) and marks the student's answer as the templates do; no text is ever evaluated.
+ */
+export interface ActionFormulaContract {
+  tree: FormulaNode;
+  /** The recorded values the tree names, by the name it uses. */
+  inputs: Record<string, FormulaInput>;
+  constants?: Record<string, FormulaConstant>;
+  /** Rounds the expected answer as the templates round theirs, `Number(x.toFixed(n))`; omitted, nothing is rounded. */
+  decimalPlaces?: number;
+}
+
+/**
+ * One operation or one value. `add` and `mul` take two or more arguments and work left to right, so
+ * `mul(a, b, c)` is `(a × b) × c`; `sub` and `div` take exactly two.
+ */
+export type FormulaNode =
+  | { op: FormulaOperation; args: FormulaNode[] }
+  | { input: string }
+  | { constant: string }
+  | { number: number };
+
+/**
+ * The four operations and how many arguments each takes. The validator, the runtime's evaluator and the formula
+ * editor all read this one table.
+ */
+export const FORMULA_OPERATIONS = {
+  add: { minArgs: 2, maxArgs: Number.POSITIVE_INFINITY },
+  sub: { minArgs: 2, maxArgs: 2 },
+  mul: { minArgs: 2, maxArgs: Number.POSITIVE_INFINITY },
+  div: { minArgs: 2, maxArgs: 2 },
+} as const;
+
+export type FormulaOperation = keyof typeof FORMULA_OPERATIONS;
+
+export const isFormulaOperation = (value: unknown): value is FormulaOperation =>
+  typeof value === "string" && Object.hasOwn(FORMULA_OPERATIONS, value);
+
+export const formulaTakesArgumentCount = (op: FormulaOperation, count: number): boolean =>
+  count >= FORMULA_OPERATIONS[op].minArgs && count <= FORMULA_OPERATIONS[op].maxArgs;
+
+/**
+ * A value the formula reads: a recorded measurement or an earlier calculation, never both. The reference names end
+ * in `MeasurementId` and `CalculationId` so the compiler renames them as it renames every other reference, and keeps
+ * one bound through a configuration slot as written, which is how a part reads another part's result. `label` is
+ * the plain name a student is shown if the value has not been recorded.
+ */
+export type FormulaInput =
+  | { sourceMeasurementId: string; sourceCalculationId?: never; label?: string }
+  | { sourceCalculationId: string; sourceMeasurementId?: never; label?: string };
+
+/** A fixed number in a formula. A number a student is given needs a label and a source, so both are required. */
+export interface FormulaConstant {
+  value: number;
+  label: string;
+  source: string;
+}
+
 export interface ActionRuntimeRepeatContract {
   countMeasurementId: string;
   outputMeasurementId: string;
@@ -556,6 +618,8 @@ export interface ActionDefinition {
   volume?: ActionVolumeContract;
   mass?: ActionMassContract;
   analysis?: ActionAnalysisContract;
+  /** The arithmetic of a calculate step whose `parameters.template` is "formula" (`ActionFormulaContract`). */
+  formula?: ActionFormulaContract;
   runtimeRepeat?: ActionRuntimeRepeatContract;
   sourceInventory?: ActionSourceInventoryContract;
   solidTransfer?: ActionSolidTransferContract;
diff --git a/src/domain/validation.ts b/src/domain/validation.ts
index 0231676..d8051ba 100644
--- a/src/domain/validation.ts
+++ b/src/domain/validation.ts
@@ -12,6 +12,7 @@ import {
   validateTechniqueCompositionContract,
 } from "./compositionValidation";
 import { structurallyExclusiveMassOutputIds } from "./bundledCatalogPolicy";
+import { FORMULA_OPERATIONS, formulaTakesArgumentCount, isFormulaOperation } from "./types";
 import type {
   ActionDefinition,
   ActionInteractionSpec,
@@ -652,6 +653,106 @@ const validateEvidenceReference = (value: unknown, path: string, errors: string[
   }
 };
 
+/**
+ * A calculation whose arithmetic is declared as data (`ActionFormulaContract`; stage S06 of the composable 3D plan, B3
+ * item 2, approved by Emil on 2026-11-09). The `formula` template and the contract imply each other. The tree names
+ * only declared inputs and constants and uses every one; each input reads exactly one recorded value; each constant
+ * has a value, a label and a source. The step names its result, its unit and its tolerance in its parameters.
+ */
+const validateFormulaContract = (
+  input: Record<string, unknown>, path: string, errors: string[], actionVerb: ActionVerb | undefined,
+): void => {
+  const parameters = isObject(input.parameters) ? input.parameters : {};
+  if (input.formula === undefined) {
+    if (parameters.template === "formula") errors.push(`${path} uses the formula template but declares no formula.`);
+    return;
+  }
+  const p = `${path}.formula`;
+  if (parameters.template !== "formula") errors.push(`${p} requires parameters.template "formula".`);
+  if (actionVerb !== "calculate") errors.push(`${p} is legal only on calculate actions.`);
+  if (input.analysis !== undefined) errors.push(`${p} cannot be combined with an analysis contract.`);
+  requireString(errors, parameters.calculationId, `${path}.parameters.calculationId`);
+  requireString(errors, parameters.unit, `${path}.parameters.unit`);
+  const tolerance = parameters.tolerance;
+  if (!(isNumber(tolerance) && tolerance >= 0) && !(typeof tolerance === "string" && configuredSlotReference.test(tolerance))) {
+    errors.push(`${path}.parameters.tolerance must be a non-negative number or a "{{config.<slot>}}" reference.`);
+  }
+  if (!isObject(input.formula)) {
+    errors.push(`${p} must be a typed formula contract.`);
+    return;
+  }
+  const contract = input.formula;
+  const unsupported = (value: Record<string, unknown>, allowed: readonly string[], at: string) => {
+    for (const key of Object.keys(value)) if (!allowed.includes(key)) errors.push(`${at} contains unsupported field "${key}".`);
+  };
+  unsupported(contract, ["tree", "inputs", "constants", "decimalPlaces"], p);
+
+  const inputNames: string[] = [];
+  if (!isObject(contract.inputs)) errors.push(`${p}.inputs must name the recorded values the formula reads.`);
+  else for (const [name, entry] of Object.entries(contract.inputs)) {
+    const q = `${p}.inputs.${name}`;
+    inputNames.push(name);
+    if (!isObject(entry)) {
+      errors.push(`${q} must be a typed formula input.`);
+      continue;
+    }
+    const references = (["sourceMeasurementId", "sourceCalculationId"] as const).filter((key) => entry[key] !== undefined);
+    if (references.length !== 1) errors.push(`${q} must name exactly one of sourceMeasurementId and sourceCalculationId.`);
+    for (const key of references) requireString(errors, entry[key], `${q}.${key}`);
+    if (entry.label !== undefined) requireString(errors, entry.label, `${q}.label`);
+    unsupported(entry, ["sourceMeasurementId", "sourceCalculationId", "label"], q);
+  }
+
+  const constantNames: string[] = [];
+  if (contract.constants !== undefined && !isObject(contract.constants)) errors.push(`${p}.constants must name the formula's fixed numbers.`);
+  else for (const [name, entry] of Object.entries(contract.constants ?? {})) {
+    const q = `${p}.constants.${name}`;
+    constantNames.push(name);
+    if (!isObject(entry)) {
+      errors.push(`${q} must be a typed formula constant.`);
+      continue;
+    }
+    requireNumber(errors, entry.value, `${q}.value`);
+    requireString(errors, entry.label, `${q}.label`);
+    requireString(errors, entry.source, `${q}.source`);
+    unsupported(entry, ["value", "label", "source"], q);
+    if (inputNames.includes(name)) errors.push(`${q} has the same name as an input.`);
+  }
+
+  if (contract.decimalPlaces !== undefined
+    && !(isNumber(contract.decimalPlaces) && Number.isInteger(contract.decimalPlaces) && contract.decimalPlaces >= 0 && contract.decimalPlaces <= 12)) {
+    errors.push(`${p}.decimalPlaces must be a whole number from 0 to 12.`);
+  }
+
+  const used = new Set<string>();
+  const walk = (node: unknown, at: string): void => {
+    if (!isObject(node)) {
+      errors.push(`${at} must be an operation, a number, an input or a constant.`);
+    } else if ("number" in node) {
+      if (!isNumber(node.number)) errors.push(`${at}.number must be a finite number.`);
+      unsupported(node, ["number"], at);
+    } else if ("input" in node || "constant" in node) {
+      const kind = "input" in node ? "input" : "constant";
+      const name = node[kind];
+      if (!(kind === "input" ? inputNames : constantNames).includes(String(name))) {
+        errors.push(`${at}.${kind} "${String(name)}" is not one of the formula's ${kind === "input" ? "inputs" : "constants"}.`);
+      } else used.add(`${kind}:${String(name)}`);
+      unsupported(node, [kind], at);
+    } else if (!isFormulaOperation(node.op)) {
+      errors.push(`${at}.op must be one of ${Object.keys(FORMULA_OPERATIONS).join(", ")}.`);
+    } else if (!Array.isArray(node.args) || !formulaTakesArgumentCount(node.op, node.args.length)) {
+      const { minArgs, maxArgs } = FORMULA_OPERATIONS[node.op];
+      errors.push(`${at}.args must hold ${minArgs === maxArgs ? `exactly ${minArgs}` : `at least ${minArgs}`} arguments for "${node.op}".`);
+    } else {
+      node.args.forEach((arg, index) => walk(arg, `${at}.args[${index}]`));
+      unsupported(node, ["op", "args"], at);
+    }
+  };
+  walk(contract.tree, `${p}.tree`);
+  for (const name of inputNames) if (!used.has(`input:${name}`)) errors.push(`${p}.inputs.${name} is declared but the formula does not use it.`);
+  for (const name of constantNames) if (!used.has(`constant:${name}`)) errors.push(`${p}.constants.${name} is declared but the formula does not use it.`);
+};
+
 const validateActionContract15 = (
   input: Record<string, unknown>, path: string, errors: string[], actionVerb: ActionVerb | undefined,
 ): void => {
@@ -2180,6 +2281,7 @@ export const validateActionDefinition = (
     if (!isString(operation) || !units[operation] || input.parameters.unit !== units[operation] || input.parameters.inputMode !== "numeric" || actionVerb !== "observe" || !isObject(input.interaction) || input.interaction.type !== "readInstrument") errors.push(`${path} requires a recognized numeric instrument operation, matching units and readInstrument endpoint.`);
   }
   validateActionContract15(input, path, errors, actionVerb);
+  validateFormulaContract(input, path, errors, actionVerb);
   if (input.volume !== undefined && input.mass !== undefined) {
     errors.push(`${path} cannot declare both volume and mass contracts on one action.`);
   }
diff --git a/src/runtime/formula.ts b/src/runtime/formula.ts
new file mode 100644
index 0000000..edc2d39
--- /dev/null
+++ b/src/runtime/formula.ts
@@ -0,0 +1,68 @@
+import { formulaTakesArgumentCount, isFormulaOperation, type FormulaNode } from "../domain/types";
+
+/**
+ * Works out a calculation's arithmetic declared as data (stage S06 of the composable 3D plan; B3 item 2, approved by
+ * Emil on 2026-11-09; the declaration is `ActionFormulaContract` in `src/domain/types.ts`). It walks a tree of the four
+ * operations whose leaves are numbers, named inputs and named constants. It never evaluates text.
+ *
+ * `add` and `mul` take two or more arguments and work left to right; `sub` and `div` take exactly two. Dividing by
+ * zero, a missing input or constant, a result too large to be a number and a malformed tree each give a plain
+ * sentence instead of a number. The validator refuses a malformed tree before it reaches a student; the sentence is
+ * the runtime's own guard.
+ */
+export type FormulaOutcome = { ok: true; value: number } | { ok: false; message: string };
+
+const MALFORMED: FormulaOutcome = { ok: false, message: "This step's formula is not well formed." };
+const TOO_LARGE: FormulaOutcome = { ok: false, message: "The formula's result is too large to be a number." };
+
+const isRecord = (value: unknown): value is Record<string, unknown> =>
+  typeof value === "object" && value !== null && !Array.isArray(value);
+
+const named = (table: Readonly<Record<string, number>>, name: unknown): number | undefined => {
+  if (typeof name !== "string" || !Object.hasOwn(table, name)) return undefined;
+  const value = table[name];
+  return Number.isFinite(value) ? value : undefined;
+};
+
+const evaluate = (
+  node: unknown,
+  values: Readonly<Record<string, number>>,
+  constants: Readonly<Record<string, number>>,
+): FormulaOutcome => {
+  if (!isRecord(node)) return MALFORMED;
+  if ("number" in node) {
+    return typeof node.number === "number" && Number.isFinite(node.number) ? { ok: true, value: node.number } : MALFORMED;
+  }
+  if ("input" in node) {
+    const value = named(values, node.input);
+    return value === undefined
+      ? { ok: false, message: `The formula needs "${String(node.input)}", which has no value yet.` }
+      : { ok: true, value };
+  }
+  if ("constant" in node) {
+    const value = named(constants, node.constant);
+    return value === undefined
+      ? { ok: false, message: `The formula uses "${String(node.constant)}", which is not one of its constants.` }
+      : { ok: true, value };
+  }
+  const { op, args } = node;
+  if (!isFormulaOperation(op) || !Array.isArray(args) || !formulaTakesArgumentCount(op, args.length)) return MALFORMED;
+  const operands: number[] = [];
+  for (const arg of args) {
+    const outcome = evaluate(arg, values, constants);
+    if (!outcome.ok) return outcome;
+    operands.push(outcome.value);
+  }
+  let result = operands[0];
+  for (const operand of operands.slice(1)) {
+    if (op === "div" && operand === 0) return { ok: false, message: "The formula divides by zero." };
+    result = op === "add" ? result + operand : op === "sub" ? result - operand : op === "mul" ? result * operand : result / operand;
+  }
+  return Number.isFinite(result) ? { ok: true, value: result } : TOO_LARGE;
+};
+
+export const evaluateFormula = (
+  tree: FormulaNode,
+  values: Readonly<Record<string, number>>,
+  constants: Readonly<Record<string, number>>,
+): FormulaOutcome => evaluate(tree, values, constants);
diff --git a/src/runtime/reducer.ts b/src/runtime/reducer.ts
index 7114bbb..1d5628f 100644
--- a/src/runtime/reducer.ts
+++ b/src/runtime/reducer.ts
@@ -82,6 +82,7 @@ import {
   WATER_SPECIFIC_HEAT_J_PER_G_C,
 } from "./calculations";
 import { actionInputRequestError } from "./actionInputs";
+import { evaluateFormula } from "./formula";
 import {
   isOrdinaryLiquidContent,
   legacySolidInventoryMassG,
@@ -6859,6 +6860,60 @@ const executeAction = (
     }
     const calculationId = String(params.calculationId ?? action.calculationId ?? "calculation");
     const template = String(params.template ?? "");
+    if (template === "formula") {
+      // Arithmetic declared as data beside the parameters (`ActionFormulaContract`; stage S06 of the composable 3D
+      // plan, B3 item 2, approved by Emil on 2026-11-09), worked out by `evaluateFormula`. The answer is marked and
+      // recorded as the templates below mark and record theirs. As they do, an input reads the value recorded for an
+      // earlier calculation even if it was marked wrong, so a student's own slip carries into the expected answer.
+      const contract = actionDefinition.formula;
+      if (!contract) {
+        return fail(state, "This calculation has no formula.", "Ask your teacher to check this step.", nodeId);
+      }
+      const values: Record<string, number> = {};
+      for (const [name, input] of Object.entries(contract.inputs)) {
+        const record = input.sourceCalculationId !== undefined
+          ? state.calculations.find((entry) => entry.id === input.sourceCalculationId)
+          : state.measurements.find((entry) => entry.id === input.sourceMeasurementId);
+        if (!record || !Number.isFinite(record.value)) {
+          return fail(
+            state,
+            input.label
+              ? `${input.label.charAt(0).toUpperCase()}${input.label.slice(1)} has not been recorded yet.`
+              : `The formula's input "${name}" has not been recorded yet.`,
+            "Complete and record every named operand before submitting this calculation.",
+            nodeId,
+          );
+        }
+        values[name] = record.value;
+      }
+      const constants = Object.fromEntries(
+        Object.entries(contract.constants ?? {}).map(([name, constant]) => [name, constant.value]),
+      );
+      const outcome = evaluateFormula(contract.tree, values, constants);
+      if (!outcome.ok) {
+        return fail(state, outcome.message, "Recheck the recorded evidence this calculation names, then submit it again.", nodeId);
+      }
+      const expected = contract.decimalPlaces === undefined
+        ? outcome.value
+        : Number(outcome.value.toFixed(contract.decimalPlaces));
+      const value = Number(action.value ?? expected);
+      // The validator requires a tolerance; one missing anyway accepts only the exact answer.
+      const tolerance = Number(params.tolerance ?? 0);
+      const unit = String(params.unit ?? "");
+      const passed = isWithinTolerance(value, expected, tolerance);
+      const next = {
+        ...state,
+        calculations: [
+          ...state.calculations.filter((calculation) => calculation.id !== calculationId),
+          { id: calculationId, label: actionDefinition.label, value, unit, expected, tolerance, passed, nodeId },
+        ],
+      };
+      return {
+        ok: true,
+        state: addNotebook(next, nodeId, actionDefinition.label, `${value} ${unit}`, ["calculate", calculationId], "calculation"),
+        message: actionDefinition.feedback.success,
+      };
+    }
     if (
       template === "measurementCount" ||
       template === "nitricAcidVolumeFromBrassMass" ||
```

## Checks

Steps 1 to 5 and 7, 2026-11-10:

- Type-check (`npx tsc -p tsconfig.app.json --noEmit`, which includes the tests): no errors.
- `formula.test.ts`, alone: 32 tests pass. `formulaText.test.ts`, alone: 9 pass.
- `goldenLabs.test.ts`: not changed since `cdf2e97`; run alone, its 4 tests pass, so the three experiments'
  fingerprints and end states have not moved. This is the brief's proof that existing calculations were not
  disturbed.
- `npm run practice3d:check`: exit 0. Since `cdf2e97` the only change under `public/` is `catalogue.json`.
- `npm run c3d:check`: exit 0, with the same warnings S05 recorded.
- `npm run c3d:check -- --parts`: exit 1, as at S05, only because two copies of the drying part stop at the second
  oven's door (Emil decided on 2026-11-10 to fix that later). Calculate Hardness completes in 6 steps.
- The 3D tests, once (`npx vitest run --config vite.config.ts --maxWorkers=3 src/studio3d`): 44 files, 474 tests,
  all passed.
- The content check (`npm run content:check`): exit 1 with 22 violations (21 missing source traces and 1 label
  collision, all in 2D content), the baseline S00 recorded.
- `git diff --stat cdf2e97 -- src/player src/studio src/styles/app.css src/data src/domain/atomRegistry.ts
  src/runtime/calculations.ts src/studio3d/check/answers.ts public/techniques public/labs` prints nothing.

Step 6, 2026-11-11, with step 6 in the working tree:

- Type-check: no errors.
- `experimentEdits.test.ts`, alone: 33 tests pass, two of them new. `formula.test.ts`, alone: 32 pass.
  `formulaText.test.ts`, alone: 9 pass.
- `goldenLabs.test.ts`, alone: its 4 tests pass. The recorded fingerprints, `src/studio3d/__tests__/golden/labs.json`,
  have not changed since S02. S07 moved the test's helpers into `support/fingerprint.ts`, so the test file's own
  diff since `cdf2e97` is S07's, not this stage's.
- `npm run practice3d:check`: exit 0. `npm run c3d:check`: exit 0, with the same warnings as before.
- The 3D tests, once: 48 files, 539 tests, all passed.
- The content check: exit 1 with 22 violations, the baseline.
- `git diff --stat 3f4372e -- src/domain src/runtime src/compiler scripts public` prints nothing, and neither do
  `src/player`, `src/studio`, `src/styles/app.css`, `src/studio3d/studio/flowKit.tsx` and `src/studio3d/check/answers.ts`
  against `3f4372e`. Two of those, `src/player/usePlayerRuntime.ts` and `flowKit.tsx`, changed after `cdf2e97`, both
  in S09 (`596d2a8` and `2e9f2d1`); step 6 touches neither.
- The browser look, under "Step 6".

Not run, as the brief and the repository's validation policy say: the rest of the test suite and any performance
measurement.
