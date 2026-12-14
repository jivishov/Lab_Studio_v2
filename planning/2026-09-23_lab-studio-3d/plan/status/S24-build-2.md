# S24-build-2 Build KHP standardization, the molar volume of hydrogen and Le Chatelier; mark the limiting reactant's percent yield
State: done, waiting for Emil's review
Owner: cloud session (branch claude/c3d-s24-build-2), started 2026-12-14 17:45 UTC
Updated: 2026-12-14 18:40 UTC
Seat: cloud  branch claude/c3d-s24-build-2
Base commit: claude/c3d-s24-parts-1 (#7), with claude/c3d-s24-build-1 (#5), claude/c3d-s24-designs-2 (#6) and claude/charming-goldberg-z0j7tc merged in (353a682)
Last commit: see git log, "[S24-build-2] Record the package"
Next step: Emil reviews the pull request into claude/lab-studio-3d (it builds on #1, #3, #4, #5, #6 and #7).
In flight: nothing
Waiting on: nothing

## Done so far

- Shipped Standardize Sodium Hydroxide with KHP (`standardize-naoh-with-khp`): Acids and bases, 75 minutes, Standard. The draft's description and setup help were out of date (it said only three parts compose, and divided by 0.050 L where the water is now 30 mL); both now match the draft as S24-parts-1 left it. The automatic player finishes it in 634 steps with 18 findings, all branches it did not take.
- Shipped Molar Volume of Hydrogen (`molar-volume-of-hydrogen`): Stoichiometry and gravimetry, 30 minutes, Standard. Its magnesium jar's look was "metal-ribbon", which the visual-state registry does not have; it is now "solid" (the registry's generic grey massive solid). One model answer for "Compare with the ideal gas". 21 steps, no findings.
- Shipped Le Chatelier's Principle with Cobalt Chloride (`le-chatelier-cobalt-chloride`), without the ice bath: Equilibrium, 40 minutes, Standard (the draft's "general chemistry" is not one of the library's three levels). Safety note 5 rewritten from supplier safety data sheets. Model answers for its written steps. 20 steps, four findings: the runtime's known transfer gap (M14) when each portion is poured, as in the shipped rainbow display.
- The limiting reactant (#5, not merged) now marks the percent yield with Calculate from Earlier Results, within 0.5 percentage points; the reason it is below 100% stays written. 97 steps instead of 96. Its fingerprint changed.
- Chemistry tables: hydrogen, magnesium and potassium (IUPAC 2007); nine substances; two reactions (the KHP neutralization, magnesium in hydrochloric acid). Acetic acid's 60.05 g/mol now has a source.
- Two pinned lists in `lab3d.test.ts` and `shelfRoutes.test.ts` did not include the three parts #7 added, so those files failed on the base; they now include them.
- Checks (B1): type-check; `practice3d:check` 0; `c3d:check` 0; 13 named test files, 226 tests, all pass; `registries:check` and `capabilities:check` current; one browser look per experiment.

## Values with no checkable source

- The hydrogen phthalate ion's pKa, 5.41 (Ka 3.89 × 10⁻⁶), which sets the pH the meter shows in the KHP titration. A web search traces 5.41 to Hamer and Acree (1945) through the OECD SIDS report on phthalic anhydride; a listing of the CRC Handbook's table gives 5.43. Neither was read at first hand. Kept, marked unchecked in the model's source line.
- The rate of hydrogen production in the molar volume model (the marble model's constant, doubled): no source, as the design note says. Students judge only the last reading.

## Questions for Emil

None new. The design notes' questions were taken as recommended in the planning session's DECISIONS rows of 2026-12-14.

## Log

- 2026-12-14 17:45 UTC: started; merged #5, #6 and the newest planning records into #7's branch (one conflict, `plan/designs/README.md`, both sides kept).
- 2026-12-14 18:05 UTC: KHP shipped and pushed.
- 2026-12-14 18:10 UTC: molar volume and Le Chatelier shipped; limiting reactant marked; pushed after each.
- 2026-12-14 18:15 UTC: chemistry tables; pushed.
- 2026-12-14 18:30 UTC: browser look; records written.
