# S16 Registries split into family files

*Note added 2026-11-20 by S16 (done, commits d295d46 to dad32b8):* built as written, with these differences. There were 246 atoms, not 245 (S12 added one on 2026-11-15). Roles are grouped by their own `kind` field (six files: vessel, delivery, instrument, tool, support, consumable), the same rule as atoms by `family`, so the entry decides its file and the build enforces it. A hand edit did not always append: S12 inserted its atom beside related ones; the build appends new entries anyway, which is safe because every reader looks entries up by id except the generated `docs/atomic-steps.md`. The known unknown about `content:check` resolved itself: it reads only `.ts` and `.tsx` files under `src`, so the sources stayed in `src/domain/registry-src`. The appending proof was done by hand on a scratch copy; a committed test would need a file outside this brief's list.

- **Needs:** S00, and Emil's yes to B3 item 3 in `DECISIONS_FOR_EMIL.md`. Do not start without it.
- **Seat:** B, or A when A is free.
- **Runs beside:** anything, provided no other stage is adding atoms or roles at the same moment. Check the board; if S15's second half or an S19 pack is in progress, wait, or agree in both status files who goes first.
- **Stops for Emil:** no.

## Why

Two files hold the catalogue's vocabulary: `src/domain/atomRegistry.json` (245 atoms across 22 verbs) and `src/domain/equipmentRoleRegistry.json` (86 roles). Every stage that adds a part, a kind of equipment or a role edits one of them. With two sessions working at once, two edits to the same large file collide, and a session that runs out of time in the middle leaves a half-edited registry for the next one to untangle.

This stage splits each registry into small source files by family and builds the two existing files from them. The two files stay where they are, with the same bytes, so nothing that reads them notices.

## Read first

- `src/domain/atomRegistry.json` and `equipmentRoleRegistry.json`: the top-level shape, the order of entries, the indent and the line endings. Measured on 2026-11-09 at `d77938a`:
  - Both files use Unix line endings (`git ls-files --eol` shows `i/lf w/lf`).
  - The atom file has ten top-level fields before `atoms`: `schema`, `cycle`, `roleRegistry`, `documentationOutput`, `consumedBy`, `policy`, `basisLegend`, `sourceTableLegend`, `seedScope`, `extensionScope`. Some are long paragraphs. The role file has `schema`, `cycle`, `consumedBy`, `policy` and `kindCategoryConstraints` before `roles`.
  - Every atom already has a `family` field (15 values: weighing, gravimetry, measurement, filtration, spectrophotometry, titration, chromatography, kinetics, equilibrium, calorimetry, qualitative-analysis, separation, waste-treatment, foundational, thermal-decomposition) and a `verb` field (22 values).
  - The 245 atoms are not grouped. Read in file order they change family 57 times and verb 156 times. So no arrangement of whole source files reproduces today's order.
- `src/domain/atomRegistry.ts` (it imports both files) and `scripts/checkContentConsistency.mjs` (it reads both by path).
- Who else reads them by path: `git grep -l -E "atomRegistry\.json|equipmentRoleRegistry\.json" -- src scripts`. On 2026-11-09 that was 37 files, 31 of them scripts. None of them may need to change.
- `scripts/practice3d/build.mjs` for the `--check` pattern to copy.

## What to build

**Source files.** `src/domain/registry-src/atoms/<family>.json`, one per value of the atoms' own `family` field, so fifteen files. A pack of new parts usually belongs to one family, which is why this split keeps two sessions apart better than a split by verb would. And `src/domain/registry-src/roles/<group>.json`, grouping roles by what the equipment does (vessels, measuring, heating, separating, instruments, and so on; choose the grouping from the data, keep it under about a dozen files, and write the rule for which group a role belongs to in the README). Each source file holds its entries in the order they have in the merged file.

**An order file.** `src/domain/registry-src/order.json` holds two things for each registry. First, every top-level field that is not the list of entries, exactly as it is today. Second, the order of today's entries as an explicit list of ids, because the entries are interleaved and byte-identical output comes first. The list is a record of today's order and is not added to afterwards: an entry in a source file whose id is not in the list is new, and the build appends new entries after the listed ones, source file by source file in name order, each file's new entries in the order written. That way adding an atom is an edit to one small file and nothing else. The build fails if a listed id is missing from the sources, or if an id appears twice. Tidier ordering can be proposed to Emil separately.

One thing to check before relying on that: whether any reader depends on the order of entries (the generated `docs/atomic-steps.md` certainly follows it). Appending at the end is what a hand edit does today, so it should be safe; confirm it.

**The merge script.** `scripts/buildRegistries.mjs`: reads the sources, checks that every id is unique and every entry appears once, and writes the two registry files with exactly today's formatting. With `--check` it writes nothing and exits non-zero if either file would differ, printing which entries differ. npm scripts `registries:build` and `registries:check`.

**A header that warns.** The merged files cannot carry a comment (they are JSON and their bytes must not change). So the warning goes where a session will see it: a short `src/domain/registry-src/README.md` and one line in the plan folder's `WORKING_RULES.md` gotchas: "the two registry files are generated; edit `registry-src` and run `npm run registries:build`".

## Steps

1. Record the SHA-256 of both registry files in the status file.
2. Write the merge script first, with a one-off splitter (`--split`) that produces the source files from the current registries. Run the splitter, then `registries:build`, then compare the hashes. They must match exactly. Commit sources, script and unchanged registries together.
3. Remove the splitter option once the sources are committed, so there is one direction only.
4. Add the README and the rule line.
5. Prove the appending rule without changing anything that ships: in a test, or by hand in a scratch copy of the sources, add one made-up atom to one family file, build, and confirm the output is today's file with that one entry added at the end. Do not commit the made-up atom.
6. Evidence note `C3D_S16_REGISTRIES_EVIDENCE.md`: the hashes before and after, the grouping, and how interleaving was handled.

## Files this stage owns

`src/domain/registry-src/` (new), `scripts/buildRegistries.mjs` (new), two lines in `package.json` scripts. `src/domain/atomRegistry.json` and `equipmentRoleRegistry.json` are owned in the sense that this stage proves they did not change.

## Checks

- `npm run registries:check`: exit 0.
- `git status` shows the two registry files unmodified.
- Type-check.
- The content check against its baseline.
- `goldenLabs.test.ts`.

## Done means

- Both registries are generated from small files, and the generated bytes equal the bytes before this stage.
- Adding an atom or a role is an edit to one small file plus a rebuild.
- Nothing that reads the registries was edited.

## Do not

- Do not change, reorder, rename or reformat any entry.
- Do not move the two registry files or change what imports them.
- Do not fold this into another stage's commit. It must be reviewable alone: Emil should be able to see "hashes equal" and stop reading.

## Known unknowns

- Whether the long top-level paragraphs (`seedScope`, `extensionScope`) are edited when atoms are added. Past cycles appended a sentence to them each time. If sessions keep doing that, those two fields become the new place where edits collide; say so in the evidence note and suggest to Emil where such notes should go instead.
- How the role file's `roles` are shaped (a list or a record) and whether roles have any field that suggests a grouping. I did not look.
- Whether other generated files are derived from the registries by scripts that also check formatting. If `content:check` or another check reads the new `registry-src` folder as content and complains, add the folder to that check's ignore list only if the list is 3D-neutral shared configuration and Emil agrees; otherwise move the sources under `scripts/`.
