# S24-build-3 Build percent water in a hydrate and heating sodium hydrogen carbonate; add the cold trial to Le Chatelier
State: done, waiting for Emil's review
Owner: cloud session (branch claude/c3d-s24-build-3), started 2026-12-14 18:30 UTC
Updated: 2026-12-14 19:05 UTC
Seat: cloud  branch claude/c3d-s24-build-3
Base commit: claude/c3d-s24-build-2 (#10), with claude/c3d-s24-parts-2 (#11) merged in (9d6e9cf); claude/charming-goldberg-z0j7tc was already in
Last commit: see git log, "[S24-build-3] Record the package"
Next step: Emil reviews the pull request into claude/lab-studio-3d (it builds on #1, #3 to #7, #10 and #11).
In flight: nothing
Waiting on: nothing

## Done so far

- Shipped Percent Water in a Hydrate (`percent-water-in-a-hydrate`): Stoichiometry and gravimetry, 45 minutes, Introductory. Heat a Solid to Constant Mass (G6) heats the hydrate; Calculate from Earlier Results (G1) marks the percent of water (36.08 %, within 0.1 %) and the waters per formula unit (5.00, within 0.05). 41 steps, no findings. The hydrate draws as the registry's pale granular solid and the residue as the near-white heated residue; the step text says the hydrate is blue.
- Shipped Which Equation Describes Heating Sodium Hydrogen Carbonate? (`heating-sodium-hydrogen-carbonate`): Stoichiometry and gravimetry, 45 minutes, Introductory. G1 marks the percent left (63.08 %, within 0.1 %); the equation is an unmarked choice. 41 steps, no findings.
- Added the cold trial (G8) to Le Chatelier's Principle with Cobalt Chloride, which #10 ships and is not merged: 23 steps (was 20), 14 bench items (was 12), five M14 warnings (was four). Its fingerprint changed. #10's fixes are kept: safety note 5 from data sheets, and the model answers, now naming cooling.
- Chemistry tables: copper (IUPAC 2007); copper(II) sulfate, its pentahydrate, sodium hydrogen carbonate, carbon dioxide and sodium oxide; two heating rules (the hydrate's dehydration, sodium hydrogen carbonate's decomposition, equation A). Neither experiment plays from them.
- `lab3d.test.ts` failed on the merged base: #11 added two twins and did not run that file. Its pinned lists now include them.
- Checks (B1): type-check; `practice3d:check` 0; `c3d:check` 0; 13 named test files, 230 tests, all pass; `registries:check` and `capabilities:check` current; one browser look per new or changed experiment.

## Values with no checkable source

- The three tolerances (0.1 % on the two percents, 0.05 on the water ratio) are the design notes' proposals, as S24-parts-2 says; no source.

## Questions for Emil

None new. The design notes' questions were taken as recommended in the planning session's DECISIONS rows of 2026-12-14. Still open from earlier packages: the blue solid look (G11, `designs/gap-blue-solid-look.md`) and the heated residue's hidden contents (`designs/gap-heated-residue-contents.md`), both shared code or data.

## Log

- 2026-12-14 18:30 UTC: started; merged #11 into #10's branch (one conflict, `plan/designs/README.md`, #11's update kept; charming-goldberg already in).
- 2026-12-14 18:45 UTC: chemistry tables and the hydrate shipped; pushed.
- 2026-12-14 18:50 UTC: sodium hydrogen carbonate shipped; Le Chatelier's cold trial added; pushed after each.
- 2026-12-14 19:00 UTC: `lab3d.test.ts` pinned lists; checks; browser look; records written.
