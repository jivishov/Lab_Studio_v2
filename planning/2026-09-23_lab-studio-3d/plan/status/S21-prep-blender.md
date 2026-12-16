# S21-prep-blender The 3D model pipeline in the cloud
State: done
Owner: cloud (Opus 5.5), started 2026-12-14 12:00
Updated: 2026-12-14 12:50
Seat: cloud clone  branch claude/c3d-s21-prep-blender
Base commit: 18378a7
Last commit: see the pull request (this file's commit)
Next step: none; Emil reviews the pull request.
In flight: nothing
Waiting on: nothing

## Done so far

- bpy 5.2.2 from PyPI installed in a venv outside the repository, with the cloud's Python 3.13.18. gltfpack 1.3.0
  (and 1.2.0, to compare) from npm, outside the repository.
- graduated-cylinder-10ml and watch-glass rebuilt with no change, in a throwaway git worktree, then packed.
  - Both GLBs have the same geometry as the committed ones, with different bytes. The cause: Blender's glTF exporter
    writes a mesh's triangles in a run-dependent order. gltfpack is repeatable, and its version (1.2 or 1.3) changes
    the bytes but not the geometry.
  - graduated-cylinder-10ml: `meta.json` and registry entry byte-identical.
  - watch-glass: `sourceHash` differs, because 70 of the 75 committed hashes are older than today's generator files.
    Thumbnail the same to within 2 of 255 levels.
- `validate_equipment3d.py --pack 1` exits 0 before and after.
- Evidence note: `planning/2026-09-23_lab-studio-3d/evidence/C3D_S21_PREP_BLENDER_EVIDENCE.md`.

## Questions for Emil

None.

## Log

- 2026-12-14 No S21 brief exists in `stages/` on this branch's base (S21-prep-board writes them), so this status file
  was written by hand, in the form of `status/S19-weighing.md`.
- 2026-12-14 12:00 (cloud, Opus 5.5) Started from `claude/charming-goldberg-z0j7tc` at 18378a7 (the growth plan,
  pull request #1). Cut off once by a usage limit during the first build; resumed at 12:19.
- 2026-12-14 12:20 Moved to branch `claude/c3d-s21-prep-blender`, as the parent session asked, so that pull request
  #1's branch is not pushed to.
- 2026-12-14 12:40 Both models rebuilt, packed and compared; pack 1 validates.
- 2026-12-14 12:42 4255e38: evidence note, this file and the START_HERE paragraph, pushed.
- 2026-12-14 12:50 The review render finished (8 min 53 s) and looks right; timing added to the note. Package done.
  The scratch worktree, venv, npm folders and pip cache were deleted.
