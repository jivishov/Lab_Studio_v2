# Gap G11: a blue crystalline solid look (and, with it, ice in a water bath)

Written 2026-12-14 by package S24-parts-2. **Not built:** both are entries in the shared visual-state registry,
`src/equipment/visualStateRegistry.json`, which the 2D labs read too, so each is a shipped-file change for Emil to
answer (decision 3 of the growth plan's questions). Nothing here was added.

## G11: the hydrate's blue

**Why.** The percent-water design (`percent-water-in-a-hydrate.md`) heats blue copper(II) sulfate pentahydrate until it
turns white. That change is the lab's main observation. Today the vial can only be drawn with one of the registry's
solid looks, and every one of them is white, beige or grey: `white-solid`, `white-powder`, `dry-solid`, `granular-solid`,
`powder`, `solid`. The only blue in the registry is for solutions (`copper-blue-solution`, `copper-blue-solution-at-mark`).
The draft uses `granular-solid`, so the hydrate looks like sand.

**After heating** the runtime gives the residue the look `heated-residue` (`src/runtime/reducer.ts`, the `heat-crucible`
operation, assigned unconditionally). Its fill is `rgba(248, 247, 243, 0.97)`, near white, so the anhydrous salt already
reads white or grey-white, as the design asked to check. No change is needed there.

**The addition.** One new state, added beside the others; nothing that exists changes:

```json
{
  "id": "blue-crystalline-solid",
  "disposition": "solid-style",
  "evidenceKind": "qualitative",
  "quantitativeClaim": "none",
  "authoredToday": true,
  "selectors": ["authored"],
  "solidStyle": { "fill": "<a mid blue>", "stroke": "<a darker blue>", "highlight": "rgba(255, 255, 255, 0.3)" },
  "owners": ["lab-3d:percent-water-in-a-hydrate"],
  "provenance": "Lab Studio 3D, S24 (decided <date>): copper(II) sulfate pentahydrate's blue crystals, which turn white when heated. The colour is qualitative and never an amount."
}
```

The colours are left for Emil: a mid blue near the hue of `copper-blue-solution` (`rgba(34, 132, 198, …)`), but opaque,
would match the solution the same salt makes. The `owners` value follows whatever form S21-prep used for 3D-only
states (the chromatography mixture's entry names "technique-3d:paper-chromatography-practice"). The registry's counts and
its content check (`npm run registries:check`, `npm run content:check`) are updated in the same change, by their scripts.

Once it exists, the hydrate draft's vial changes `visualState` from `granular-solid` to `blue-crystalline-solid`. No
part changes: Heat a Solid to Constant Mass takes its solid from the bench.

## Ice in a water bath (G8's look)

**Why.** Cool an Equilibrium Mixture (`cool-trial-3d`, G8, built) stands a tube in a 250 mL beaker named "Ice-water
bath", as the shipped 2D Equilibrium Rainbow Inquiry does. Its contents use `clear-liquid`, so it looks exactly like the
hot-water bath beside it. The step's words and the bench label say which is which; the picture does not.

**What would help, smallest first:**

1. A liquid state `ice-water-bath`, a paler, colder tint of `clear-liquid`, in the same registry. Data only. It tells the
   baths apart, but draws no ice.
2. Ice drawn in the bath: floating cubes in the 3D viewer. That is viewer code (3D, `src/studio3d/`), not data, and a
   change to what students see; it belongs to wave 5 with a browser look.

## Questions for Emil

1. Add `blue-crystalline-solid` to the shared visual-state registry, with the colours you choose? Recommended: yes; the
   colour change is what students remember from this lab.
2. Add a separate `ice-water-bath` liquid tint now, and leave drawn ice for wave 5? Recommended: the tint now, if it is
   asked together with question 1; drawn ice only if a teacher asks for it.

## Update (answers of 2026-12-15): both looks are built

Emil answered on 2026-12-15 to go with the recommendations, so both states are in
`src/equipment/visualStateRegistry.json`, added beside the others; no existing state changed, and no 2D content
authors either one. The counts went from 97 to 99 (solid-style 19 to 20, liquid-style 52 to 53).

- `blue-crystalline-solid` (solid-style). Every colour is taken from an existing entry, as this note proposed: the
  fill `rgba(34, 132, 198, 0.95)` and stroke `rgba(24, 82, 137, 0.38)` are `copper-blue-solution`'s hue at
  `granular-solid`'s solid opacities, and the highlight `rgba(255, 255, 255, 0.3)` is `white-solid`'s. Owner
  `lab-3d:percent-water-in-a-hydrate`. The hydrate's vial now uses it, and the predict step no longer tells students
  that the picture shows every solid alike. One part change came with it, against what this note expected: Heat a
  Solid to Constant Mass's step that taps the sample into the crucible set the crucible's look to `powder`, so the
  hydrate turned pale as soon as it was tipped in. The general part now sets no look there, and the runtime gives the
  crucible the sample's own look (`mergeTransferredSolid` in `src/runtime/contentTransfer.ts`); the carbonate part
  keeps its `powder`. The hydrate is blue in the crucible until it is heated, and the heating's `heated-residue` makes
  it near white.
- `ice-water-bath` (liquid-style), option 1 above: a paler tint of `clear-liquid`. The fill `rgba(232, 250, 255, 0.46)`
  is `clear-liquid`'s meniscus colour at its fill opacity; the stroke, highlight, meniscus and opacity are
  `clear-liquid`'s. Owners `lab-3d:le-chatelier-cobalt-chloride` and `technique-3d:cool-trial-3d`: Cool an Equilibrium
  Mixture's own bath and the Le Chatelier experiment's ice-water bath both use it. No ice is drawn (option 2 stays for
  wave 5, if a teacher asks), and the tint claims no temperature.

Fingerprints that changed: `percent-water-in-a-hydrate` and `le-chatelier-cobalt-chloride`, definition and end state
(they name the new looks); `heating-sodium-hydrogen-carbonate`, definition only (its tap step no longer names a look,
and its crucible still draws as `powder`, the look of its sample). The 2D Equilibrium Rainbow Inquiry keeps
`clear-liquid` for its bath.
