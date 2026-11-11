# Generic parts: the design (stage S04, 2026-11-10)

A part used to be written for one experiment: one kind of equipment for each job, and fixed wording. This note says how a part instead accepts the equipment, materials and wording a teacher chooses, while the files that ship today stay byte for byte the same and the compiler does not change. Transfer Liquid and the hard-water precipitation are the first two parts built this way.

## What was found in the two parts

Every place the two parts name equipment, an attachment point, a material or a size:

- **Equipment kinds** sit beside each item in the action parameters, in pairs (`sourceInstanceId` with `sourceDefinitionId`, and so on); in each action's role bindings; in the composition's role lists; in the bench; in the part's equipment list; and in each action's `interaction` object, which names a kind with no item beside it.
- **One attachment point**: precipitation's rod stands in the sample beaker (`beaker-250ml-stirring-rod-rest`), named by the "stand the rod" step and by the rod check on five other steps.
- **Materials**: what each vessel starts with (the hard-water sample, the sodium carbonate solution, the rinse water), the reagent beaker's own label (it is labelled with what it holds), and the precipitate the portions make. The precipitate is not written in the files today; the runtime's default, calcium carbonate, is used.
- **Sizes** in student text: "Place the 250 mL beaker", "the clean 250 mL beaker".
- **Student text** that names the vessel, the cylinder, the rod, the pipette or the wash bottle by its kind ("Rinse the cylinder into the beaker"), or a material ("sodium carbonate solution", "hard-water sample", "a white precipitate", "all the calcium has precipitated"). It appears in step titles and descriptions, action labels, success messages, and the learning goal. The labels are also copied into strings the builders make from them (`stateChanges`, the accessible label, "… complete.").

The design below covers all of these. What it does not cover is listed at the end.

## What a part module contains

One module per part, under `scripts/practice3d/parts/`. It is the only source for the part. It writes the technique as before, with the same builders, except that student text which names equipment or a material is written with placeholders:

- `{{word.sample}}`: a wording input from the sheet.
- `{{item.beaker-250ml-1}}`: the name of the bench item doing that job, as a sentence would use it ("250 mL beaker", "graduated cylinder").
- `{{noun.beaker-250ml-1}}`: the plain noun for that item's kind ("beaker", "flask", "cylinder"), the last word of the catalogue name.
- `{{material.reagentSolution}}`: a material's name, where a label is the material (the reagent beaker).

`{{config.x}}` placeholders are untouched; they are the experiment's settings, filled when the experiment is built.

Beside the technique the module writes a **sheet**, plain data the browser can read (`src/studio3d/experiment/partSheet.ts`):

- `jobs`: one per bench item the teacher may choose, with a plain label for teachers ("the beaker the sample is poured into"). A job is an item, not a role, because one item often plays several roles (the transfer beaker receives the pour and the rinsings) and because the teacher's choice is a bench item. The roles an item plays are read from the part when needed.
- `words`: wording inputs with their defaults ("sample": "hard-water sample").
- `materials`: material inputs with their defaults and where each is used: an item's starting contents (label, kind, look, dissolved substances; never the volume, which is a setting), an item's label, or the product of some steps (the precipitate's name and id).
- `capacity`: which settings must fit in which item's vessel. What each item starts holding is always checked.
- `values`: settings the part needs to be played on its own when the technique file has no default for them (for example `transferObservation`). They are kept here because adding them to the technique file would change a shipped file.
- `presets`: named sets of choices, such as today's composable twin: its id, whether it is composable, and its choices, including the steps and settings it drops.
- `templates`: every string that holds a placeholder, keyed by where it sits in the technique. The keys use ids, not positions (`actions/#place-beaker/label`), so a preset that drops a step does not shift them.

The module fills the placeholders with the sheet's defaults. For these two parts the result is today's practice file, byte for byte. The module also applies its preset and exports the result as `twin` (today's `-3d` file, byte for byte). The build writes the practice file, the twin, and the sheet, which goes to `public/techniques-3d/sheets/`. (S05 moved the sheets into the parts library; see the dated section at the end.)

## What `specialise` does

`specialise(part, sheet, choices)` in `src/studio3d/experiment/specialise.ts` takes the part's default technique and returns a technique that reads as if it had been written for the choices. The same code runs in the build and in the browser. `twinOf` in `common.mjs` calls it; there is no second implementation. Parts without a sheet yet go through it with an empty sheet.

The choices (`src/studio3d/experiment/partChoices.ts`) are, for each of the part's items, the kind of the teacher's bench item (`items`) and its label (`labels`); words; materials; and, for presets, dropped steps and settings. `labels` is an addition to the shape the plan proposed: in an experiment, the item doing a job is the teacher's own bench item, and the text should call it by its own name.

When one item's kind changes, `specialise` rewrites, by item and never by matching strings:

- the item's kind on the bench, and the equipment list;
- each kind written beside that item in the parameters;
- kinds with no item beside them. An `interaction` entry such as `sourceDefinitionId` means the item in the same action's parameter of the same name (`sourceInstanceId`). If there is none, it means the items the action's role bindings name with that kind. A role binding means the items of that role, in that action where the action names them. If two items of the same kind would end up different, `specialise` refuses rather than guess;
- the role's allowed list, from the items of the role;
- an attachment point owned by the item: the point on the new kind that takes the same child in the same way. If there is none, the kind cannot do this job.

Then it fills the templates with the chosen words, item names and nouns; sets the chosen materials; and drops what a preset drops, as `twinOf` did. Last, it checks that no kind it changed is still named anywhere it did not rewrite, and that no placeholder is left.

An item's label stays as it is unless the choices give a new one. The shipped `transfer-3d` uses the 25 mL cylinder and still calls it "Graduated cylinder", and the preset reproduces that by giving no label.

## How the allowed kinds are worked out

For each job, `allowedKinds(part, itemId)` returns the kinds that can really do it, from the registries, never from a list in the part:

1. allowed by every role the item plays, and prohibited by none (`equipmentRoleRegistry.json`);
2. with a 3D model (`equipment3d/registry.json`);
3. whose model offers what the item does in the part's steps: a lip to pour from if it is poured or squirted from; a fill if it holds or receives liquid; a scale (graduations or a calibration mark) if a role it plays reads a volume;
4. with the attachment points the steps use: a matching point and a model anchor for it if the item holds something; a point on the holder that takes it if the item is held.

An item used in a way this list does not yet understand (for example as an instrument) keeps its own kind only. The list widens by itself when a model or an attachment point is added. Whether a setting fits the vessel is a separate check (`capacityProblems`), because it depends on the values, not the kind.

## How a specialised part is named

The compiler asks for each part by id alone (the resolver gets only `techniqueId`), so two copies of a part with different choices need different ids. Choices that change nothing (a kind equal to the item's own, a word equal to its default) are dropped first. A preset keeps its own id (`transfer-3d`). The default part with no choices keeps its id. Any other choices add `_` and eight letters and digits from a fixed hash of the choices, such as `transfer-3d_1a2b3c4d`; ids allow underscores. The same choices always give the same id, in the build and in the browser.

## What the teacher chooses

The teacher says which bench item does each job. Its kind and label are the choice. The compose step still refuses an item of another kind than the part's, which is right: by then the part has been specialised to that kind.

## What is left out

- **Wording that follows from the kind, beyond its name.** Transfer says "three small squirts from the wash bottle". With the distilled-water bottle, the name changes but the bottle still "squirts". Articles do not change either ("a" before a name that starts with a vowel); none of the allowed kinds needs it today.
- **Words that should follow a material.** The words and materials are separate inputs, because the shipped text and labels spell them differently ("hard-water sample" in text, "Hard water sample" on the cylinder). An editor should offer them together; S10 decides how.
- **The precipitation title** is one wording input, not built from the others.
- **Solids** as material inputs. Both parts hold only liquids and solutions, and a material input says which kinds it accepts. Solids use a different transfer path in the runtime and come with the parts that handle them.
- **The sheet's `values`** are plain values, not templates. They are the teacher's settings.
- **The practice list's descriptions** in `build.mjs` are the default part's.
- **The 3D code still names some equipment** directly (for the rod and for instrument readings). That is S14's work; the evidence note lists the places.

## What changed in S05 (2026-11-10)

S05 made filtering, drying, the hardness calculation and measuring a volume generic the same way, and wrote the parts library. The design above held. These are the places where it changed, and why. The evidence note is `evidence/C3D_S05_PARTS_CATALOGUE_EVIDENCE.md`.

- **The sheets live in the parts library.** The build no longer writes `public/techniques-3d/sheets/`. Each part's sheet is part of its entry in `public/techniques-3d/catalogue.json`, which the build writes from the part modules and which replaces `twins.json`. One file to read is simpler for the Studio than one per part, and it lets the library carry one version for everything it names.
- **Every bench item is a job.** S04 listed only the items a teacher might change. A part now lists every item, and an item with nothing else to offer allows only its own kind. The library then says plainly what can and cannot be chosen, and the list widens when a model is added without the part being edited.
- **The allowed kinds were tightened**, because the S04 rules let through kinds that could not do the job:
  - only a step that moves material into an item asks it to hold a fill (an item that is only weighed or stood on does not);
  - an attachment point the item starts in counts, not only those the steps name;
  - a dropping pipette or a tube that only stands in a rack never stands in for an upright vessel;
  - a sheet may exclude a kind, with a reason a teacher can read. Filtering excludes the 250 mL beaker under the funnel (the steps have the stem touch the inside of a neck), and measuring a volume excludes the 100 mL cylinder (out of the pipette's reach at 20 mL, as decided 2026-10-10) and the two bottles whose models have their contents written on them.
- **A sheet says what the part records, reads and hands on.** New fields: `description` and `family` for teachers; `settings` (each configuration slot a teacher sets, with label, unit and limits); `needs` (each value it reads from an earlier part, with its kind, unit and the stand-in step that records it when the part is played alone); `results` (each record it writes, by the technique's `referenceId`, with its kind and unit); and `handsOn` (which item receives the part before's product and which holds its own). The build checks every one against the part's own steps. S08 will connect parts from these instead of by hand.
- **Measure Liquid Volume's default is composable.** It has no practice version in 3D, so its default is the composable `measuring-volume-3d`, and it has no preset. A part's default no longer has to be a practice version.
- **The library carries more than the sheets**: whether each part is generic yet and whether its default is composable; what it is based on; its technique file and title; for each job, its kind and the kinds it allows; each setting's value type and default; each need's default; and each preset's file and the settings, needs and results it keeps. Parts not yet generic (thermal decomposition, paper chromatography) are listed with their files and nothing to choose.
- **`resolvePart` takes three kinds of id**: a part's id (`transfer`), its default technique's id (`transfer-practice`), or a preset's id (`transfer-3d`). `resolve3DTechnique` asks the library only by technique id, because four part ids are also the ids of Pack 1 originals in `public/techniques/`.
- **`loadCatalogue` takes a reader**, so the build, the tests and the browser each supply their own way to read a file. `load3DCatalogue()` in `labs3d.ts` is the browser's form with no arguments.
- **The part checks judge parts from their own defaults.** `npm run c3d:check -- --parts` judges each generic part in its composable form, once as it is and once for every other kind of every job. It no longer borrows a bench and values from a shipped experiment, and a part that lacks a default is refused. The presets of generic parts start from what the part before hands them, so they are judged where they are composed, in the shipped experiments.

## What changed in S06 (2026-11-10)

S06 let the calculating part take a teacher's formula for its last step. The design above held; it gained two
fields and nothing was rewritten. The evidence note is `evidence/C3D_S06_FORMULA_CALCULATIONS_EVIDENCE.md`.

- **A formula is one more choice** (`PartChoices.formula`): the tree as `parseFormula` reads it from what the teacher
  typed, the unit, any constants, the decimal places, and for each name in the tree the part's need that holds its
  value. Because each input reads a need's configuration slot, an experiment connects it exactly as it connects the
  need, and the teacher never types an internal name.
- **A sheet may have a formula input** (`PartSheet.formula`): the step a formula replaces, a label for teachers, and
  the setting that holds the tolerance. The build checks that the step is the part's last, that it is a calculation,
  and that its tolerance reads that setting. Only the calculating part has one.
- **A formula must read every need the step read.** A preset keeps a need's slot after dropping its stand-in step,
  and a slot nothing uses is refused, so a formula that left a need unread could not be specialised.
- **The step's wording goes through the wording inputs**, as every part's does, not through new formula fields.
