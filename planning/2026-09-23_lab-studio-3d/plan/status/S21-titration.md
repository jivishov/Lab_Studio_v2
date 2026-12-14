# S21-titration Ship the four saved titration experiments
State: done
Owner: first cloud session (branch claude/charming-goldberg-z0j7tc), started 2026-12-14 05:50 UTC
Updated: 2026-12-14 13:15 UTC
Seat: cloud  branch claude/charming-goldberg-z0j7tc
Base commit: 18378a7
Last commit: see git log, "[S21-titration] Ship the four saved titration experiments"
Next step: none; Emil reviews jivishov/Lab_Studio_v2#1.
In flight: nothing
Waiting on: nothing

## Done so far

- Shipped Acid-Base Titration (`acid-base-endpoint-titration`), How Much Acid Is in Fruit Juice and Soft Drinks? (`beverage-acidity-titration`), Determine Hydrogen Peroxide by Redox Titration (`hydrogen-peroxide-titration`) and Exploring Acid-Base Titration Curves (`acid-base-titration-curves`), copied unchanged from `../evidence/S19_*.experiment.json`.
- The automatic player (`npm run c3d:check`): all eight shipped experiments complete; the four new ones complete in 210, 1548, 1226 and 187 steps. Their only findings are branches the player did not take (a trial restarted, a burette tip refilled): 6, 38, 42 and 6 warnings. The first four keep their verdicts.
- Fingerprints: four entries added to `golden/labs.json`, none changed.
- Tests run (B1, as answered 2026-12-14): the type-check; `goldenLabs`, then `acceptance`, `catalogue`, `connections`, `experimentDocument`, `home`, `lab3d`, `milestoneB`, `shelfRoutes` and `share`, the files that read the shipped list. Four assertions pinned the list to exactly four experiments; they now pin the first four in order (and acceptance pins the new experiments' findings by kind and number). After that, all pass.
- `npm run practice3d:check` exit 0. No existing shipped file changed apart from the new lines in `public/labs-3d/index.json`.

## Questions for Emil

None.

## Log

- 2026-12-14 05:50 UTC: started, under Emil's "Implement the plan with your best judgement."
- 2026-12-14 06:00 UTC: four experiments shipped and checked; browser look not yet done. Paused for the usage limit, to resume after it resets.
- 2026-12-14 13:15 UTC: browser look done (acid-base-endpoint-titration, 1536 by 864, no page errors); see `../../evidence/C3D_S21_PREP_LOOK_EVIDENCE.md`. Its two layout fixes (the empty setup page, the squeezed step card) are in the same commit. Package done.
