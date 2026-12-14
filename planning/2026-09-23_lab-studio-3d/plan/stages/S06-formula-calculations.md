# S06 Formula calculations

Note added 2026-11-10 by the session that took S06 on Emil's "Continue with S06": of the needs below, S08 and S09 are needed only by step 6 (the inspector section, which mounts in S09's inspector and connects inputs through S08's connections). Steps 1 to 5 need only S02, S05 and B3 item 2. So the stage was started before S08 and S09; step 6 waits for them, and the status file says so.

Revised 2026-11-09 after a fact-check against the code. The first draft said calculations are chosen "by a fixed name" and proposed a `formula` parameter. Both were wrong: calculations are chosen by a `template` parameter, and `formula` is already used in shipped content for something else. The first draft also left nobody responsible for letting a teacher type a formula. This stage now owns formulas from the runtime to the inspector.

- **Needs:** S02, S05, S08, S09, and Emil's yes to B3 item 2 in `DECISIONS_FOR_EMIL.md`. Do not start without it.
- **Seat:** B when S10 runs in A, otherwise A.
- **Runs beside:** S10 (both add to the inspector under `src/studio3d/studio/experiment/`; this stage adds one section in its own file; whoever merges second resolves the one line that mounts it), S11 (it may fix things in the inspector while it rebuilds hard water; its session tells this one first), S14. S20 cannot start until this stage is done, because both may touch `src/domain/atomRegistry.ts`.
- **Stops for Emil:** only if a new atom is needed (B3 item 4), or shared code needs more than B3 item 2 describes.

## Why

A calculation step that a student answers is marked by code written for that one calculation. The step's parameters name a template (`hardnessMgLAsCaCO3`, `gravimetricPrecipitateMass`, `massPercentFromCalculation` and several dozen more). The reducer has one branch per template: it gathers that template's inputs from what the student has recorded, calls a function in `calculations.ts`, and marks the typed answer within a tolerance. A teacher who builds a new quantitative experiment needs arithmetic that has no branch, and today that means a developer.

This stage adds one more template whose arithmetic is data: named inputs, constants, the arithmetic and a tolerance. It then carries it all the way to the teacher: the calculating part accepts a formula, and the inspector has a place to type one. It is an addition to shared code. The existing templates stay exactly as they are.

## Read first

- `src/runtime/reducer.ts`, the calculate handler. On 2026-11-09: near line 6753 it first looks for an `analysis` on the action; near 6860 it reads `calculationId` (which only names the result) and from 6861 on it branches on `params.template`. The templates the hard-water experiment uses are handled from about line 7868 on. The student's answer is marked with `isWithinTolerance(value, expected, tolerance)` (near 7066, 7428, 7573, 7648, 7771 and 7962). Read two whole branches, one simple and one that reads other parts' results, before writing anything.
- The `analysis` contract in the same handler. It is an existing calculation declared as data: a mass difference, a regression, a logarithm, a reciprocal, a concentration from a regression. It reads recorded evidence through `evidenceRecord(state, ref)`. It is a useful model for how to declare inputs. It is not what this stage needs, for two reasons: it is a closed list of kinds, not free arithmetic, and it works the value out for the student instead of marking a typed answer (it records `passed: true` with tolerance 0). It does survive compiling: the compiler clones the whole action and renames what is inside by how each key is spelled (`rewriteAction`, near line 347), which is also why the nested inputs below can work. Do not extend it; do learn from it.
- `src/runtime/calculations.ts`.
- `src/runtime/validation.ts` near line 116: the rule type `calculationWithinTolerance`, which is how a calculation step is judged complete.
- `src/domain/atomRegistry.ts`: `deriveActionEffectContract`. A technique's declared effects must equal what it derives. A calculation's effects appear to come from its interaction type, `submitCalculation` (near lines 158 and 172), not from the template, so a new template may need no change there. Confirm it; do not assume it.
- `src/domain/validation.ts`: whether an action's unknown parameters are rejected.
- `src/data/compileLabComposition.ts` lines 173 to 238: how a copy's names get their prefix. This decides how the formula's inputs must be spelled (see "Spelling" below).
- `scripts/practice3d/parts/` (the calculating part as S05 left it) and `scripts/practice3d/hardWaterCalculationPractice.mjs` if it still exists.
- `src/studio3d/check/answers.ts` from S02, `src/studio3d/experiment/connections.ts` from S08, and the inspector under `src/studio3d/studio/experiment/` from S09.

## What to build

**The declaration.** A calculate action may carry, in its parameters, the template `formula` and the data it needs. In outline:

```json
{
  "calculationId": "sulfate-mg-l",
  "template": "formula",
  "formulaTree": { "op": "div", "args": [
      { "op": "mul", "args": [ { "input": "precipitateMassG" }, { "constant": "sulfatePerBariumSulfate" }, { "number": 1000000 } ] },
      { "input": "sampleVolumeMl" } ] },
  "formulaInputs": {
    "precipitateMassG": { "sourceCalculationId": "..." },
    "sampleVolumeMl":   { "sourceMeasurementId": "..." }
  },
  "formulaConstants": {
    "sulfatePerBariumSulfate": { "value": 0.4116, "label": "mass of sulfate in 1 g of barium sulfate", "source": "..." }
  }
}
```

The numbers are an illustration, not approved values. The unit and the tolerance use whatever parameter names the existing templates already use for them; read two branches and copy.

**Spelling.** Three rules, each from the code, each to be confirmed before you rely on it:

- Do not use a parameter called `formula`. Twelve shipped 2D files already use `formula` beside `template` as a line of text shown to the student. Before settling any new parameter name, search `public/` for it and choose one nothing uses.
- The name of each input's reference must end in `MeasurementId` or `CalculationId` with a capital letter, as in `sourceCalculationId`. The compiler gives every name inside a part its copy's prefix. A value that arrives through a configuration slot escapes the prefix only when its parameter name matches a case-sensitive pattern (near line 194). A plain `calculationId` or `measurementId` inside the inputs would match only the looser rule further down (near lines 228 to 235) and would get the consuming part's own prefix, so it would point at a result that does not exist.
- The compiler clones the whole action and walks every nested object and list, judging each value by its own innermost key (lines 173 to 181, called from `rewriteAction` near line 347), so inputs nested as above should work. Prove it with the test in step 3 before building on it.
- A value that is not a configuration placeholder, such as the formula's own `calculationId`, gets the copy's prefix by the looser rule. That is what you want for a result the part itself produces.

**The evaluator.** `src/runtime/formula.ts`, a pure function: `evaluateFormula(tree, values, constants) -> number | error`. Operations: add, subtract, multiply, divide, with a number, an input or a constant as leaves. No text is ever evaluated as code. Division by zero, a missing input and a non-finite result are errors with plain messages.

**The runtime.** One new branch in the calculate handler, reached only when `template` is `formula`. It gathers the inputs from recorded measurements and calculations, evaluates, marks the student's value with `isWithinTolerance` exactly as the other templates do, and records the result the same way. An action with any other template, or with an `analysis`, must take exactly the path it takes today.

**Validation.** A formula must name only declared inputs and constants. Every constant needs a label and a source. Every input needs exactly one reference.

**The automatic player.** S02's player learns a calculation's expected answer by trying the step once and reading `expected` from the record the runtime writes. Make the new branch write the same record as the others and the player needs no change. Prove it with a test; touch `answers.ts` only if the test shows a gap.

**A formula as text.** Teachers type something like `mass × 0.4116 × 1000000 ÷ volume`. `src/studio3d/experiment/formulaText.ts`: `parseFormula(text, inputNames, constantNames) -> tree | error` and `formulaToText(tree)`. Operators `+ - × ÷ * /`, parentheses, numbers, names. Nothing else. This is editor code; the runtime only ever sees the tree.

**The calculating part accepts a formula.** S05 left the calculating part with one preset, the hard-water formula under its existing template. Add to its sheet an input for a formula: the tree, its inputs with a plain label and the kind of result each one reads, its constants, the unit, the tolerance and the wording of the question. Specialising the part with a formula writes a calculate step that uses the `formula` template. The hard-water preset keeps its existing template and its shipped file does not change by a byte. The hard-water part has two calculation steps (the solid's mass by difference, then the hardness); let the formula replace the last step only. That is enough for milestone B. A part that is a free list of formula steps is later work; write down whether you met a need for it.

**The formula in the inspector.** One section, in its own file under `src/studio3d/studio/experiment/`, shown for a part whose sheet has a formula input: the formula as text, with the parser's error shown as a sentence under the field; one row per input, each connected to an earlier part's result through S08's connections (never a typed internal name); one row per constant with its value, label and source; the unit; the tolerance. The 3D preview and the verdict follow as for any other edit. Follow `UI_UX_HANDOFF.md` section 4.7 for the inspector's layout.

## Steps

1. Read. Write in your status file: the parameter names you settled on and the search that showed they are free; whether `deriveActionEffectContract` needs a change; whether a calculate step needs an atom of its own. If it needs a new atom, stop and ask Emil (B3 item 4).
2. `formula.ts` and `formulaText.ts` with tests. Commit.
3. The reducer branch and the validation. Then the proof: a test that writes the hard-water hardness calculation with the `formula` template and shows, over a spread of inputs, the same expected value and the same marking as the `hardnessMgLAsCaCO3` template; and a test that compiles a two-part experiment in which the formula's input comes from the other part, and shows the compiled reference is the producer's name, not the consumer's. Commit.
4. A test that the automatic player answers a formula step correctly, and a fix in `answers.ts` only if it does not. Commit.
5. The calculating part's formula input, with `npm run practice3d:check` proving no shipped file changed. Commit.
6. The inspector section. One browser look at 1536 by 864: open the shipped hard-water example, replace the last calculation with a typed formula that says the same thing, and confirm the verdict still says students can complete it. Commit.
7. Evidence note `C3D_S06_FORMULA_CALCULATIONS_EVIDENCE.md`, with the whole diff to shared code in it, because shared code is Emil's to review.

## What this stage leaves out, on purpose

- Units are a label. There is no unit arithmetic.
- No functions beyond the four operations. Logarithms (for pH) and averages can be added later the same way; write down any you meet a need for.
- Rounding follows whatever the existing templates do. Find that out and state it in the evidence note.

## Files this stage owns

`src/runtime/formula.ts` (new), one branch in `src/runtime/reducer.ts`, the matching check in `src/domain/validation.ts`, `src/domain/atomRegistry.ts` only if step 1 shows it is needed and Emil has agreed, `src/studio3d/experiment/formulaText.ts`, `src/studio3d/check/answers.ts` (only if needed), the calculating part's module under `scripts/practice3d/parts/`, one new inspector file under `src/studio3d/studio/experiment/` and the line that mounts it, tests `src/studio3d/__tests__/formula.test.ts` and `formulaText.test.ts`.

## Checks

- Type-check.
- The two new test files, each alone.
- `goldenLabs.test.ts`: unchanged. This is the proof that existing calculations were not disturbed.
- `npm run practice3d:check` and `npm run c3d:check`.
- The 3D tests once.
- The content check, against its baseline.
- One browser look, as in step 6.

## Done means

- A calculate step with a declared formula is evaluated, marked and recorded by the runtime, and the automatic player can answer it.
- A teacher can type a formula for the calculating part in the inspector and connect its inputs to earlier results without typing an internal name.
- Every existing calculation behaves as before, shown by unchanged fingerprints.

## Do not

- Do not move or rewrite the existing templates or the `analysis` contract.
- Do not evaluate text. The runtime sees only the tree.
- Do not invent constants. Any number in shipped content needs a source Emil accepts.
