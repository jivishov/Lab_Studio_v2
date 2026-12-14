# S20-agreement Agreement test leftovers
State: done
Owner: Claude Opus 5.5 (seat A)
Updated: 2026-11-27
Seat: A
Base commit: 43285e4
Last commit: f8bb27c
Next step: none; the item is done
In flight: nothing
Waiting on: nothing

## Done so far

- f0735a0: the syringe atom now allows the syringe mixture to change, and the checker gives a syringe handling step the stress handler's effect. A new `incidentalEffectDomains` beside the checker says any step may write a notebook line and keep a measurement it names; the agreement test's list went from 26 lines to 6. (Corrected 2026-11-27: C65, bd6b65e, then put the twelve notebook lines back in the list, so a step that starts writing in the notebook is still noticed, and moved the measurement rule into the test. The list, `KNOWN` in `effectAgreement.test.ts`, has 18 lines now.)
- f8bb27c: C64 recorded in the repo's DECISIONS.md (and in DECISIONS_FOR_EMIL.md here); NEXT_SESSION item 3 marked done.

## Questions for Emil

None yet.

## Log

- 2026-11-26 Status file created for this pack.
- 2026-11-26 17:33 f0735a0 committed; type-check clean, registries:check and practice3d:check exit 0; the non-3D tests for the checker fail the same tests with the change reversed.
- 2026-11-26 17:34 3D tests: 736 of 736 pass. Done.
- 2026-11-27 (fidelity review of S00-S20, section 4) Count corrected to 18 lines after C65 (bd6b65e).
