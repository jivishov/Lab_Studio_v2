# S21-inquiry Ship the four saved inquiry experiments
State: done
Owner: first cloud session (branch claude/charming-goldberg-z0j7tc), started 2026-12-14 09:25 UTC
Updated: 2026-12-14 13:15 UTC
Seat: cloud  branch claude/charming-goldberg-z0j7tc
Base commit: a9f4739
Last commit: see git log, "[S21-inquiry] Ship the four saved inquiry experiments"
Next step: none; Emil reviews jivishov/Lab_Studio_v2#1.
In flight: nothing
Waiting on: nothing

## Done so far

- Shipped What Makes Hard Water Hard? (`hard-water-analysis-3d`), What's in That Bottle? Bonding in Unknown Solids (`bonding-unknown-solids-3d`), Equilibrium Rainbow Display (`equilibrium-rainbow-display-3d`) and Separating the Components of Quick Ache Relief (`quick-ache-relief-3d`), copied unchanged from `../evidence/S19_*.experiment.json`.
- The automatic player (`npm run c3d:check`): all 17 shipped experiments complete. The four new ones complete in 240, 117, 87 and 122 steps. Their findings, all warnings:
  - Material that appears or vanishes: 1 in hard water, 14 in bonding, 4 in the rainbow display. Each is one of the shared runtime's two known accounting gaps (M14 of the fidelity review of S00-S20, `KNOWN_GAPS`), the same kind Paper Chromatography ships with: a transfer that copies the source's contents instead of sharing them out, and a pour into a container that already holds something, which drops the pour's solid. The fix is in the shared runtime, which needs Emil's yes; nothing a student sees depends on these amounts.
  - A heavy bench: the rainbow display (354,543 triangles at the start) and Quick Ache Relief (337,443) are past S18's provisional line of 295,920 (twice the heaviest bench that shipped before). S18's lines wait for a measurement on the weakest student device ("Measure first", 2026-11-21; `NEXT_SESSION.md` item 5). Shipped anyway, as the check intends ("a warning, never an error; what works is the teacher's choice"). If that measurement shows these benches are slow, the fix is to draw fewer indicator bottles and beakers at the start.
- Fingerprints: four entries added to `golden/labs.json`, none changed.
- Checks: the type-check; `npm run practice3d:check` exit 0; the test files `acceptance`, `catalogue`, `connections`, `experimentDocument`, `goldenLabs`, `home`, `lab3d`, `milestoneB`, `shelfRoutes` and `share` all pass. `shelfRoutes` lists every shelf C26 deals longest first; Quick Ache Relief is now there twice, as a shipped lab and as its saved evidence, and the test says so.
- What each leaves out compared with the 2D lab is in `COVERAGE.md` and the S19 evidence notes (qualitative, vacuum, extraction).

## Questions for Emil

None.

## Log

- 2026-12-14 09:25 UTC: started.
- 2026-12-14 09:40 UTC: four experiments shipped and checked; browser look not yet done.
- 2026-12-14 13:15 UTC: browser look done (equilibrium-rainbow-display-3d and bonding-unknown-solids-3d, 1536 by 864, no page errors); see `../../evidence/C3D_S21_PREP_LOOK_EVIDENCE.md`. Its two layout fixes (the empty setup page, the squeezed step card) are in the same commit. Package done.
