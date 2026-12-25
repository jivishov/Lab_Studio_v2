# S21-prep-blender: the 3D model pipeline in a cloud session

Written 2026-12-14 by a Claude Opus 5.5 cloud session, package S21-prep-blender of `plan/GROWTH_PLAN.md` section 4.

## The answer

Yes, the model pipeline runs in a cloud session. Blender's Python module `bpy` 5.2.2 from PyPI stands in for the
Blender program, and `gltfpack` comes from npm. Two existing models were rebuilt from their modules with no change:

- **graduated-cylinder-10ml**: the rebuilt `meta.json` and registry entry are byte-identical to the committed ones.
  The GLB has the same geometry but different bytes.
- **watch-glass**: the GLB has the same geometry as the committed one, and the thumbnail looks the same. Its
  `meta.json` and registry entry differ in one line, the `sourceHash`, for a reason that has nothing to do with the
  cloud (below).

`validate_equipment3d.py --pack 1` exits 0 with both rebuilt models in place: 21 definitions, 0 failures.

Nothing was committed from the rebuild. It ran in a throwaway git worktree in the session's scratch folder, so the
repository's models, `meta.json` files, thumbnails and registry are untouched.

## Why the files differ, and why that is not a problem

**The GLB bytes differ, but the shape does not.** Blender's glTF exporter does not write a mesh's triangles in the
same order every time. Two exports of graduated-cylinder-10ml from the same session, a minute apart, differed only in
the index list of `Cylinder_glass`, its one mesh with two materials (glass and thick glass). The triangles were the
same, in a different order. gltfpack itself is repeatable: the same input packed twice gives the same bytes. So any
rebuild, on the laptop or in the cloud, gives a GLB whose bytes differ from the last one, and the committed GLBs must
have been made the same way.

To check the shape, both GLBs were decoded with meshoptimizer's own decoder, and every mesh was compared as a set of
triangles, each corner with its position, normal and UV. For both models every mesh matched, with positions to 0.01 µm,
normals to 0.0001 and UVs to 1e-7 (graduated-cylinder-10ml, 5,740 triangles; watch-glass, 10,560 triangles). The node tree (names and transforms) and the material definitions matched too.

**The gltfpack version does not matter here.** The committed GLBs say "gltfpack 1.2"; npm's latest, and the laptop's
since at least 2026-12-13 (`reference/LAPTOP_PACKAGES_2026-12-13.txt`), is 1.3.0. Packing the same raw GLB with 1.2.0
and with 1.3.0 gave the same geometry, for both models. Their bytes differ from each other and from the committed file.

**The watch-glass `sourceHash` is stale in the repository, not wrong in the cloud.** The hash covers the model's
module, every shared helper `tools/blender/equipment/_*.py` and every `labeq` module (`labeq/export.py`,
`source_hash`). A recomputation without Blender shows that 70 of the 75 committed hashes no longer match today's
generator files. Only analytical-balance, burette-50ml, erlenmeyer-flask-125ml, erlenmeyer-flask-250ml and
graduated-cylinder-10ml match. The shared library changed after most models were last built, and those models were
not rebuilt. `source_hash`'s own comment allows this: the hash "may change more often than the model does, never
less". It does mean that **rebuilding any of the 70 changes its `sourceHash` in `meta.json` and the registry**, and so
its cache key (`?v=`), even when the model itself is unchanged. A model package should expect that one-line diff.

**The thumbnail** was rendered by Cycles on the CPU. Against the committed thumbnail, the mean difference is 0.02 of
255 levels per channel, the largest 2 levels, and no pixel differs by more than 8. That is render noise and PNG
encoding.

## Exact commands that worked

Run from the repository folder. `$S` is a scratch folder outside the repository (this session used its scratchpad).

```
export PATH=/opt/node24/bin:$PATH
S=/path/to/scratch          # outside the repository

# 1. Python 3.13 is already the cloud's python3 (3.13.18), so uv was not needed.
python3 --version

# 2. bpy 5.2.2 (the version the committed models record) in a venv outside the repository. About 1 GB installed.
python3 -m venv $S/bpyenv
$S/bpyenv/bin/pip install --upgrade pip
$S/bpyenv/bin/pip install "bpy==5.2.2"
$S/bpyenv/bin/python -c "import bpy; print(bpy.app.version_string)"     # 5.2.2 LTS

# 3. A throwaway worktree, so the build cannot touch committed files, and gltfpack where pack_models.py looks
#    for it (<repo>/node_modules/gltfpack/cli.js).
git worktree add --detach $S/wt HEAD
mkdir -p $S/gp && (cd $S/gp && npm init -y && npm i gltfpack@1.3.0)
mkdir -p $S/wt/node_modules && ln -s $S/gp/node_modules/gltfpack $S/wt/node_modules/gltfpack

# 4. Build, pack, validate, inside the worktree. bpy takes the script's own arguments after "--", as Blender does.
cd $S/wt
$S/bpyenv/bin/python tools/blender/build_equipment3d.py -- --only graduated-cylinder-10ml --no-render
$S/bpyenv/bin/python tools/blender/build_equipment3d.py -- --only watch-glass --review
python3 tools/blender/pack_models.py --only graduated-cylinder-10ml,watch-glass
python3 tools/blender/validate_equipment3d.py --pack 1        # exit 0
git status --short; git diff --stat                           # what the rebuild changed

# 5. Clean up.
cd -; git worktree remove --force $S/wt
rm -rf $S/bpyenv $S/gp ~/.cache/pip
```

Notes on these commands:

- `blender -b --factory-startup -P <script> -- <args>` becomes `python <script> -- <args>`. The script reads only
  what follows `--`, and its `fresh_scene()` already calls `read_factory_settings(use_empty=True)`, so nothing
  replaces `--factory-startup`.
- The validator runs `tools/blender/inventory_pack.ts` with Node through `scripts/tsCompositionLoader.mjs`. That
  worked with Node 24 and no `npm install`. It can run with the system `python3`; it does not need bpy.
- A model belongs to the pack where it first appears in `inventory_pack.ts`'s report (`--pack <n> --json <file>`,
  under `equipment`). watch-glass is in pack 1, and in packs 2, 3, 4, 6 and 8 too.
- With a real change, a model package works in the repository itself instead of a worktree (step 3), or copies the
  changed files back. This trial did neither.

## Timings and resources (4 CPUs, no graphics card)

- `pip install bpy`: about 10 seconds. The venv is about 1 GB, and pip's cache another 0.8 GB; delete both after.
- Building and exporting one small model with `--no-render`: about 1.3 seconds.
- The 256 by 256 Cycles thumbnail: about 11 seconds, on the CPU. Cycles reports that CUDA and HIP are not there,
  which is expected.
- The 1200 by 1500 `--review` render (384 samples): about 8 minutes 53 seconds, with all 4 CPUs busy (35 CPU-minutes);
  other checks ran beside it, so it may be a little faster alone. The whole watch-glass run with `--review` took
  9 minutes 22 seconds. The review render shows the watch glass correctly: a clear shallow dish resting on its
  convex underside, with the thick rim edge. Use `--preview` (64 samples) for quick looks.
- gltfpack: under a second per model.

## What did not work, or needs care

- **download.blender.org** is not reachable from the default cloud network, so the Blender program itself was not
  tried. `bpy` makes it unnecessary for these scripts.
- **bpy prints one error** on every run: "MeshOptimizer is not available because library could not be found at
  .../bpy/lib/libbf_intern_meshopt_bridge.so". The PyPI wheel lacks that one library. The pipeline does not use it:
  the exporter writes plain GLBs, and gltfpack compresses them. Ignore it.
- **A plain byte comparison cannot tell whether a rebuild changed a model**, because of the exporter's triangle order
  above. Compare the decoded geometry instead (the method above), or look at the review render.
- **Rebuilding an unchanged model is noise in a diff.** A model package should commit the GLB, `meta.json`,
  thumbnail and registry change only for models whose module (or a helper they use) it changed, and say in its note
  that the other 70 models' `sourceHash`es are stale.

## Checks

- Run: `validate_equipment3d.py --pack 1` on the committed files (exit 0, before) and with the two rebuilt models in
  the worktree (exit 0, after). The geometry and thumbnail comparisons above.
- Not run, under the repository's validation policy and the package's brief: any test, the type-check,
  `practice3d:check`, a browser look. This package changed no product file.
