# Composable 3D, stage S16: the two registries built from small files

Built 2026-11-20 on `claude/lab-studio-3d`, starting from `9f7e077` (the end of S15). Nothing was pushed, merged or deployed.

**The short version: the hashes are equal.** Both registry files have exactly the same bytes as before this stage, and `git status` shows them unmodified.

- `src/domain/atomRegistry.json`, 389,807 bytes, SHA-256 before and after: `7d96275d6be5a1269d7a4f909dbbbe54a48daa8f6e4e64efe450d2afb998d974`
- `src/domain/equipmentRoleRegistry.json`, 54,145 bytes, SHA-256 before and after: `df10e81d0458a81335817227a418771fab7ccc6617bb326fbe3a4895b0b5336f`

## What now works

The list of atoms (246, the physical actions a step can be) and the list of equipment roles (86) used to be two large files that every new part had to edit. Two sessions adding parts at the same time would collide in them. They are now built from 21 small files in `src/domain/registry-src/`, one per atom family and one per kind of role. Adding an atom is an edit to one family file followed by `npm run registries:build`. The two registry files stay where they were, in the same format, so nothing that reads them changed.

`npm run registries:check` writes nothing and exits 1 when the registry files and the small files disagree, naming the entries that differ. `src/domain/registry-src/README.md` says which file an entry goes in and how to add, change or remove one.

## The commits

- `d295d46` The small files, `scripts/buildRegistries.mjs` and the two npm scripts (`registries:build`, `registries:check`). The small files were written by the script's one-off `--split` option from the registries as they were.
- `c223465` The `--split` option removed, so the files are built in one direction only. Any option other than `--check` is now refused.
- `6848853` and `7c2a129` The README.
- This note.

## How the files are grouped

Each entry decides its own file, so nobody has to judge where something goes, and the build refuses an entry in the wrong file.

- An atom goes in `atoms/<family>.json`, by its own `family` field. Fifteen files, from 6 atoms (weighing, waste-treatment) to 42 (titration). A pack of new parts usually belongs to one family, so two sessions adding different packs will usually edit different files.
- A role goes in `roles/<kind>.json`, by its own `kind` field: vessel (31 roles), delivery (23), instrument (12), tool (12), support (6), consumable (2). The brief suggested a grouping by what the equipment does; the roles already carry that as `kind`, which the registry itself limits to these six values, so I used it rather than invent a second grouping that someone would have to judge.

## How the mixed order was kept

The atoms were never grouped. In file order they change family 56 times, so no arrangement of whole family files could give back today's file byte for byte. `src/domain/registry-src/order.json` solves this. For each registry it holds every top-level field other than the list of entries, exactly as it ships, and the ids of today's entries in today's order. The build puts those entries first, in that order.

That list is a record of 2026-11-20 and is never added to. An entry whose id is not in it is new, and the build puts it after the listed ones: source file by source file in name order, and each file's new entries in the order written. The build fails if an id appears twice or if a listed id is in no file.

Putting new entries at the end is safe. Every reader of the registries looks entries up by id; the one exception is the generated page `docs/atomic-steps.md`, which lists atoms in registry order. A hand edit used to be free to put a new atom anywhere (the last one, on 2026-11-15, went beside related atoms), so the page's order for new atoms will now differ from what a hand edit might have chosen, and nothing else will.

## The proof that adding is one small edit

Done by hand on a scratch copy of the small files, as the brief allows; no made-up entry was committed. Ten checks, all passed:

- The untouched copy builds both registry files byte for byte.
- One made-up atom added to `kinetics.json` gives today's atom file with that one entry at the end, and nothing else changed; the role file is untouched.
- New atoms in two files (two in `titration.json`, one in `calorimetry.json`) come out with calorimetry's first, then titration's two in the order written.
- One made-up role added to `tool.json` gives today's role file with that one entry at the end; the atom file is untouched.
- A duplicate id, an atom placed in the wrong family file, and a listed id deleted from its file are each refused with a message naming the problem.

## Checks

- `npm run registries:check`: exit 0, both files current.
- Built from nothing: with both registry files deleted, `npm run registries:build` wrote them back, byte-identical to copies taken before, with the hashes above. `git status` showed them unmodified.
- Type-check (`npm run typecheck`): clean.
- `npm run practice3d:check`: exit 0. `npm run c3d:check`: exit 0, with the same warnings as before.
- `npm run content:check`: exit 1 with 22 violations, the baseline (21 missing source traces in three techniques, one label collision between the two distilled water bottles). It does not read the new folder: it only reads `.ts` and `.tsx` files under `src`, and nothing it printed mentions `registry-src`.
- `src/studio3d/__tests__/goldenLabs.test.ts`: 4 passed.
- No 2D file changed: `git diff --stat 9f7e077` over `src/player`, `src/studio`, `src/styles/app.css`, `public/techniques` and `public/labs` prints nothing. The whole stage touches only `package.json` (two lines), `scripts/buildRegistries.mjs` and `src/domain/registry-src/`. None of the 38 files that name a registry by path was edited.

Not run, under the repository's policy: no full test suites, no other 3D tests, no browser look (nothing on screen can change, since the registry bytes did not).

## Found along the way, not fixed here

1. **`docs/atomic-steps.md` was out of date, from before this stage.** `content:check` printed "STALE" for it. The registries and that page are both unchanged since `9f7e077`. Rendering the page from today's registries differs only in the role table, where S15 (2026-11-16) added the 100 mL beaker, the 10 mL cylinder and the 125 mL flask to several roles without regenerating the page. `npm run content:docs` would fix it. I left it because that page is not this stage's file. **Fixed afterwards at Emil's yes** (2026-11-20, "Yes, regenerate it"): `56688b9` regenerates the page; the 23 changed lines are all role-table rows, and each only gains those three sizes. The content check now reports the page up to date, with the same 22 findings.
2. **One paragraph is still a shared edit.** Past cycles added a sentence to the atom registry's long `extensionScope` paragraph with each batch of new atoms; S12 did so on 2026-11-15. That paragraph now lives in `order.json`, so two sessions that both add atoms and both extend it will still meet there. A suggestion for Emil: treat `extensionScope` as closed history and record why a new atom exists in its own entry (its `sourceExamples`) and in the stage's evidence note.
3. **Older scripts write the registries directly.** Several one-off cycle scripts (for example `scripts/registerCycle07TitrationAtoms.mjs` and `scripts/extendCycle06FractionAtoms.mjs`) write the two files themselves. If one is run again, `registries:check` fails and names the entries; the README says to carry the change into the small files. They were not edited.
4. **The atom registry's own `policy` text** still calls `atomRegistry.json` the source of truth for atomic identity. For everything that reads it, that stays true. It was not changed, because that would change the file's bytes.
5. **The brief counted 245 atoms;** there are now 246 (the waste-container atom S12 added on 2026-11-15).
6. **No committed test** guards the adding rule, because a test file would sit outside the files this stage was approved to touch. `registries:check` guards the bytes; a small test beside the other script tests (`scripts/__tests__/`) could guard the rule too, if Emil wants one.
