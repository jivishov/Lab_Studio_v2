# Gap: what a heated solid leaves, in the crucible's record

Written 2026-12-14 by package S24-parts-2, while building G6 (Heat a Solid to Constant Mass). **Not built:** it is a
change to shared runtime code (`src/runtime/reducer.ts`), so it waits for Emil. Nothing needs it to play; it makes a
hidden record true.

**Update, answers of 2026-12-15: built.** Emil approved it on 2026-12-15. The `heat-crucible` operation reads two
optional settings, `residueSoluteId` and `residueSoluteLabel`: when the first is set, the crucible holds that
substance alone, at `residueMassG`. Without it the list is written as before, so the carbonate experiments that use
Heat and Reweigh a Carbonate Mixture are unchanged (their golden fingerprints did not move). The validation asks for
both names, and for `residueMassG` beside them, only when either is present. Heat a Solid to Constant Mass fills them
from two new wording inputs, `residueId` and `residue`, whose defaults are the carbonate mixture's product (sodium
carbonate). Percent Water in a Hydrate sets copper(II) sulfate (`copper-sulfate` in `substances.json`), and Heating
Sodium Hydrogen Carbonate sets sodium carbonate explicitly; its residue label stays "White solid left after heating",
so the answer is not shown. The mass ledger of `c3d:check` (`src/studio3d/check/conservation.ts`) declares the change
the same way as the M14 declaration: what the crucible listed goes, and the named substance appears. Runtime test:
`src/runtime/__tests__/heatedResidue.test.ts`.

## What happens today

The runtime's `heat-crucible` operation, when its step sets `residueMassG`, rewrites the crucible's contents. It takes
the label from the step's `productLabel` (G6 passes the experiment's word), the mass from `residueMassG`, and the
look `heated-residue`. Its list of what the crucible holds (`solutes`) is written for one reaction only: it removes
any `sodium-bicarbonate` and `sodium-carbonate` entries and adds `sodium-carbonate` at the residue's mass.

For sodium hydrogen carbonate, or the carbonate mixture, that is right. For any other solid it is not. Heating 2.000 g
of copper(II) sulfate pentahydrate leaves a crucible whose list holds 2 g of the hydrate and 1.2785 g of sodium
carbonate (seen with the automatic player on the hydrate draft). The 3D player shows the label and the mass, never
that list, and the mass ledger of `c3d:check` raises nothing, so no student sees it. A teacher reading the results,
or a later part that reads the list (a test for a substance), would.

## The addition, for Emil to answer

Every item is an addition; nothing that ships changes.

1. In the `heat-crucible` operation, two optional step settings:
   - `residueSoluteId` and `residueSoluteLabel`: the substance the residue is ("copper-sulfate", "Copper(II) sulfate").
     When set, the operation removes every solute the crucible held and writes that one at `residueMassG`. When not
     set, it does what it does today, so the shipped heating experiment is unchanged.
2. In Heat a Solid to Constant Mass (3D code, after the runtime change): two more wording inputs, or a product
   material (`type: "product"`, the shape the precipitation part already uses), filling those two settings.

The fidelity review's M14 declaration on the heat step (the gases leave, the residue appears) already describes the
change for the mass ledger; it would name the new substance the same way.

## Questions

1. Add the two optional settings to `heat-crucible`? Recommended: yes, with wave 5 or with the next runtime change
   Emil approves; it is a few lines and changes nothing that ships.
2. Until then, build the hydrate as it is? Recommended: yes. Nothing a student sees is wrong.
