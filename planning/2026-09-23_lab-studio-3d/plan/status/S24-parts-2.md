# S24-parts-2 Parts library for the second design batch's gaps
State: ready to merge
Owner: cloud session (branch claude/c3d-s24-parts-2), started 2026-12-14 18:00 UTC
Updated: 2026-12-14 19:15 UTC
Seat: cloud  branch claude/c3d-s24-parts-2
Base commit: 6cf436a
Last commit: see git log, "[S24-parts-2] Status and evidence"
Next step: Emil reviews the pull request and answers the questions below and in `plan/designs/gap-blue-solid-look.md` and `plan/designs/gap-heated-residue-contents.md`. A build package ships the hydrate, sodium hydrogen carbonate and (later) Hess's law experiments from the updated drafts, and adds the cold trial to Le Chatelier.
In flight: nothing
Waiting on: Emil, for G11 (shared visual-state data) and the heated residue's contents (a runtime addition)

## Done so far

- G6: Heat a Solid to Constant Mass (`heat-to-constant-mass`, preset `heat-to-constant-mass-3d`), from the same code
  as the carbonate heating part, whose files are unchanged. The experiment names the solid and what heating leaves;
  the part has no calculation and hands on its four weighings. The hydrate and sodium hydrogen carbonate drafts use
  it, with Calculate from Earlier Results marking their answers; both compose and the automatic player finishes them.
- G9: Measure a Temperature Change on Dissolving names its liquid (`{{word.liquid}}`, "water" by default; its files
  and the shipped hand warmer unchanged). The Hess's law draft's reaction 2 reads "hydrochloric acid".
- G8: no catalogue item or model is an ice bath, and none is needed: the hot bath is a 250 mL beaker of water, and the
  shipped 2D lab's ice bath is a 250 mL beaker too. Built Cool an Equilibrium Mixture (`cool-trial-3d`) from the hot
  trial's steps (its file unchanged). The Le Chatelier draft has the cold trial; it composes and the automatic player
  finishes it.
- G11: written up only, `plan/designs/gap-blue-solid-look.md`, with the ice-water look G8 would like.
- Found and written up: the runtime lists sodium carbonate in any heated residue's hidden contents,
  `plan/designs/gap-heated-residue-contents.md`.
- The four drafts' topic and level use the library's words; each affected note and the designs README have an
  "Update (S24-parts-2)" paragraph.
- Checks (B1): type-check clean; `practice3d:build` then `practice3d:check` exit 0; `c3d:check` exit 0, output the
  same as the base; `c3d:check -- --parts` as the base plus the new parts' lines; golden fingerprints unchanged;
  `registries:check` and `capabilities:check` current; 9 test files, 148 tests pass. No file in `src/runtime`,
  `src/domain`, `src/equipment`, the 2D folders or `public/labs-3d` changed.
- Evidence note: `../evidence/C3D_S24_PARTS_2_EVIDENCE.md`.

## Questions for Emil

1. G11: add a `blue-crystalline-solid` look to the shared visual-state registry, with colours you choose
   (`gap-blue-solid-look.md`, question 1)? Recommended: yes.
2. With it, an `ice-water-bath` liquid tint so the cold bath does not look like the hot one (question 2)? Recommended:
   yes, asked together; drawn ice only if a teacher asks.
3. Add two optional settings to the runtime's heating so a heated residue's contents name the right substance
   (`gap-heated-residue-contents.md`)? Recommended: yes, with the next runtime change you approve; nothing students
   see depends on it.
4. Three tolerances in the drafts have no source: 0.1 % on the percent of water and on the percent left, and 0.05 on
   the water ratio. Recommended: accept them; each is wider than the weighings allow.

## Log

- 2026-12-14 18:00 UTC: started from the package prompt (G6, G9, G8 in that order), on `claude/c3d-s24-parts-1` with
  `claude/c3d-s24-designs-2` and `claude/charming-goldberg-z0j7tc` merged in (one conflict, `plan/designs/README.md`,
  kept both sides).
- 2026-12-14 18:20 UTC: G6 committed and pushed.
- 2026-12-14 18:35 UTC: G9 committed and pushed.
- 2026-12-14 18:55 UTC: G8 committed and pushed. The ice bath is a 250 mL beaker, as the hot bath is: no new item.
- 2026-12-14 19:00 UTC: G11 written up and committed.
- 2026-12-14 19:15 UTC: all checks run; status and evidence written; pull request opened.
