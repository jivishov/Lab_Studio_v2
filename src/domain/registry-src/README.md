# Registry sources

`src/domain/atomRegistry.json` and `src/domain/equipmentRoleRegistry.json` are generated from the files in this folder. Do not edit those two files by hand. Edit a file here, then run:

```
npm run registries:build
```

`npm run registries:check` writes nothing. It exits 1 when either registry file differs from what these sources describe, and names the entries that differ.

The two registry files stay where they always were, with the same format (two-space JSON, Unix line endings, one final newline), so nothing that reads them had to change. They cannot carry a "generated" comment, because they are JSON and their bytes did not change when this folder was made (stage S16, 2026-11-20).

## Which file an entry belongs in

- An atom goes in `atoms/<family>.json`, where `<family>` is the atom's own `family` field.
- A role goes in `roles/<kind>.json`, where `<kind>` is the role's own `kind` field: `instrument`, `vessel`, `delivery`, `tool`, `support` or `consumable`.

So the entry itself decides its file and nobody has to judge. The build refuses an entry that sits in the wrong file. A new family or a new kind is a new file with that name.

Each file is a JSON list of entries, written the same way as the registries.

## Adding an entry

Add it at the end of its family file and rebuild. That is the whole change. Do not add its id to `order.json`.

A new entry goes at the end of the generated registry, after every entry that `order.json` lists. When several files hold new entries, they follow in file-name order, and each file's new entries in the order written there. A hand edit of the registry could put a new entry anywhere (the last one, on 2026-11-15, went beside related atoms); the build always puts it at the end. That is safe because every reader looks entries up by id, except the generated `docs/atomic-steps.md`, which lists atoms in registry order. After adding or changing an entry, regenerate that page as before (`npm run content:docs`).

## Changing or removing an entry

Edit it where it is. If you change an atom's `family` or a role's `kind`, move the entry to the other file; an entry that `order.json` lists keeps its place in the generated registry.

To remove an entry, delete it from its family file and delete its id from `order.json`. The build refuses an id in `order.json` that no file holds.

## order.json

For each registry it holds two things:

- `fields`: every top-level field other than the list of entries, exactly as it ships (for atoms: `schema`, `cycle`, `roleRegistry`, `documentationOutput`, `consumedBy`, `policy`, `basisLegend`, `sourceTableLegend`, `seedScope`, `extensionScope`; for roles: `schema`, `cycle`, `consumedBy`, `policy`, `kindCategoryConstraints`). The list of entries always comes last.
- `order`: the ids of the entries that existed on 2026-11-20, in the order they had then. The atoms were never grouped: in that order they change family 56 times, so no arrangement of whole files could reproduce the registry byte for byte. This list does. It is a record of that day's order and is never added to.

Editing a top-level field, for example the `cycle` line or the long `extensionScope` paragraph, is an edit to `order.json`. Earlier cycles added a sentence to `extensionScope` for each batch of new atoms; if two sessions keep doing that at the same time, this one paragraph is where their edits will meet.

The atom registry's own `policy` text calls `atomRegistry.json` the machine-readable source of truth for atomic identity. For everything that reads it, it still is. Only the people and scripts that write it now go through this folder.

## Older scripts that write the registries

Several one-off cycle scripts in `scripts/` (for example `registerCycle07TitrationAtoms.mjs` and `extendCycle06FractionAtoms.mjs`) wrote the registry files directly. If one is run again, its change lands in the generated file only and `registries:check` fails, naming the entries. Carry the change into the family files here, rebuild, and check that the result is the same.
