# A pour into a seated vessel: its `location` and Player3D (2026-11-29)

Follow-up to `C3D_EFFECT_AGREEMENT_GOLDEN_REVIEW_2026-11-29.md` §2 (G6 observation) and §5 item 7.
This is an investigation only. No product, shared or 2D code was changed.
Validation was source reading plus a read-only static scan of `public/techniques-3d/*.json` (§2). No Vitest, browser or other detailed test was run (repository validation policy).

**Update, 2026-11-29: fix A (§6) is applied; see §7.** Fix B is not approved and not done.

## Verdict: a real 3D defect

**The runtime write is inconsistent, but on its own it does no visible harm in 3D.** A pour into a seated vessel sets `location: "workbench"`. The vessel keeps `snapZoneId`, `interactionStatus` and its stored attachment. Player3D draws seats from the attachment, so the vessel still appears in its seat.

**The harm comes on the next carried pour from that vessel.** Player3D's park-after-pour decides "on the bench" from `location` alone (`usePlayer3D.ts:547`). So it bench-moves the vessel and detaches it from its holder.

**This blocks all six shipped 3D titrations on the mouse and hand route:**
- After `refill-burette`, a carried `purge-tip` takes the burette out of its clamp. `read-initial-burette` is then refused, and no step can re-seat the burette.
- On the retry branch, the flask parked off its seat makes the next `deliver` refused.

**The step-card route is not affected,** because it never parks.

## 1. The runtime writes, branch by branch

Every write below spreads the instance and then sets `location: "workbench"` unconditionally. It keeps `snapZoneId`, `interactionStatus` and any attachment. A receiver that was `location: "snapZone"` therefore ends up `"workbench"` while still seated.

| Write | Branch | Seated receiver → `"workbench"`? |
|---|---|---|
| `reducer.ts:3870-3873` | generic liquid transfer (`verb === "transfer"`, from `:3377`) | yes; no check of the target's location anywhere in `:3377-3870` |
| `reducer.ts:3720-3722` | generic transfer, measured-mass solid path | yes |
| `solidMaterial.ts:582-584`, `:725-727`, `:771-773` | the shared physical solid transfer the typed transfer path uses | yes (`withInstance(...)` with the same spread) |
| `reducer.ts:3307-3309` | measureVolume pour (the `readInstrument` read at `:3145-3215` moves nothing) | yes |
| `reducer.ts:3975-3977` | spotSample on the strip | yes |
| `reducer.ts:944-946`, `:971-973` | **not in the brief:** drop dispense (`applyDropToContents`, called at `:1189`) | yes |

Writes that are consistent, and so not a problem:
- **Filtration** sets the receiver to `"snapZone"` (`:1720-1722`, `:4565-4567`).
- **The drain pour** sets the *source* to `"workbench"`, clears `snapZoneId`, frees it and detaches it (`:3361-3366`).
- **stressEquilibrium** changes only a shelf item (`:1419`).
- **The titration procedure's delivery** writes contents only and never touches `location` (`titrationProcedure.ts:163`).

The `dry`, `heat` and `cool` verb branches (`:4844`, `:5015`, `:5101`) have the same unconditional write. However, every shipped 3D heat, cool and dry step carries `benchOperation` and is taken first by `executeBenchOperation` (`:2154-2155`), which writes no `location`. So they are not reached.

**The attachment survives the pour.** Every dispatch first persists the derived attachments (`withResolvedAttachments`, `reducer.ts:8225`) and runs the action on that state (`:8493`). The initial state derives them too (`createRuntime.ts:97`). `resolveAttachments` lists stored relations before derived ones (`attachments.ts:319-327`). So after the pour, the vessel is `location: "workbench"` with a stored relation to its holder.

## 2. Reachable in shipped 3D content

Method: a read-only scan of `public/techniques-3d/*.json`. It works as follows:
- It walks each process's nodes in authored order.
- It tracks seats from the initial state and from `place` steps.
- It skips steps that a pre-verb handler takes (`benchOperation`, `titrationOperation`, `markDispense`, extraction).
- It flags the writes in §1 whose target is seated at that moment.

This is not a runtime trace. Every flagged case in §4 was rechecked by reading the source.

**27 seated writes in 13 techniques.** 19 of them turn a seated receiver into `"workbench"`; the other 8 write to one already turned.

| Technique(s) | Step(s) | Receiver, seat (relation) |
|---|---|---|
| `indicator-titration-3d`, `ph-curve-titration-3d`, `formal-ph-curve-3d` | `refill-burette` | burette in `ring-stand-burette-clamp` (mounted) |
| same three | `transfer-aliquot` (and `add-indicator` in the first two) | flask in `ring-stand-burette-receiver` (receiving) |
| `permanganate-standardization-3d`, `peroxide-sample-3d`, `peroxide-sample-standardized-3d` | `refill-burette`; `transfer-aliquot`, `acidify-analyte` | burette in the clamp; flask in the receiver seat |
| `gas-collection-3d` | `pour-acid`, `start-reaction` | flask in `gas-syringe-flask-seat` (receiving) |
| `temperature-change-3d`, `-practice` | `pour-water`, `add-solid` | calorimeter on `hot-plate-stirrer-deck` (placedOn) |
| `thermal-decomposition-mass-loss-3d`, `-practice` | `add-sample` | crucible on `analytical-balance-pan` (placedOn) |
| `weighing-3d`, `weighing-practice` | `add-solid` | weigh boat on `analytical-balance-pan` (placedOn) |

**Later carried pours *from* such a vessel while it is still seated (the trigger in §4): 12 steps, all in the six titrations.**
- `purge-tip`: the burette.
- `discard-mixture` and, on the retry branch, `deliver-retry-dispose`: the flask.
- No other technique pours out of a vessel in this state.

## 3. What each 3D reader does with such a vessel

| Reader | What it reads | Result |
|---|---|---|
| `runtimeToScene.ts:361`, `:393-412` (seated placement) | `state.attachments`, not `location` | **Drawn at its seat.** No effect. |
| `runtimeToScene.ts:353` (`sceneryUnder`), `stableBench.ts:224`, `twoDPlacement.ts:54`, `resolveWorkbenchScene.ts:225` | `isVisibleWorkbenchLocation`, true for both values | No effect. |
| `stableBench.ts:132`, `resolveWorkbenchScene.ts:228` | `resolveAttachments` (stored relation first) | No effect. |
| `runtimeToScene.ts:376-389` | `"shelf"`, `"oven"`, `"storage"` | Not these values. No effect. |
| `runtimeToScene.ts:322` (`alignedPoint`) | a strip's location | No seated spotting in shipped content. A chamber strip is delegated and has no bench point anyway. No effect. |
| `usePlayer3D.ts:350-363` (`occupiedFootprints`) | `location === "workbench"`, then the item's bench point | **Harmless.** Only a *receiving* child has its own node and point (`resolveWorkbenchScene.ts:251-252`, `:265-283`): the flask under the burette and the gas-syringe flask. Its footprint is now counted at its receiver anchor, which is about where it is drawn. Mounted children are drawn as layers and placedOn children are delegated (`attachments.ts:36-42`), so they have no point and nothing changes. |
| **`usePlayer3D.ts:544-553` (`parkAfterPour`)** | `source.location !== "workbench"` → return | **Defect.** A stale seated source passes the guard and is bench-moved off its seat (§4). |
| `autoPlay.ts:120` | `p.location`, where `p` is the **step's parameters** (`:101`), not the instance. Seat occupancy comes from `zoneOccupancy`, which reads attachments (`attachments.ts:93-100`). | **No effect.** The brief's premise does not hold. |
| `autoPlay.ts:109`, `:118`; `sceneToIntent.ts:448`; `usePlayer3D.ts:413`, `:476` | a tool (tongs, rod, pencil) on the bench, or a shelf item | Tools are not pour receivers. No effect. |
| `specialise.ts:217` | the authored technique's starting bench | Not runtime state. No effect. |
| `BenchSetupView.tsx` | the Studio's authored starting bench; no pours run there | No effect. |
| `attachments.ts:292` (`deriveLegacyAttachments`, shared) | `location === "snapZone"` | The seat is no longer *derived*, but the stored relation is kept (§1). No effect today. It would be latent only if a stored relation were ever dropped and re-derived; nothing does that. |

## 4. The defect, step by step (`indicator-titration-3d`; the other five titrations are the same)

1. **Start.** `burette-1` is seated in `ring-stand-burette-clamp` and `titration-flask-1` in `ring-stand-burette-receiver`. Their relations are derived at `createRuntime.ts:97`.
2. **`refill-burette`** (generic liquid transfer). `reducer.ts:3872` sets the burette to `location: "workbench"`. Its mounted relation stays, so it is still drawn in the clamp.
3. **`purge-tip`, done by carrying the burette onto the waste beaker.**
   - Nothing stops the burette being lifted. `keptSeated` holds back only a part that a later step names through `requiredAttachmentState` (`useBenchCarry.ts:270-281`, `stepRules.ts:119-142`). This technique names only the funnel.
   - A waste beaker still in the tray can be set down freely first (`resolveTrayDrop` falls back to a free move).
   - The release resolves to a pour with `parkAfter: true` (`sceneToIntent.ts:147`). Pointer, keyboard and hand all end in the same `release()` (`useBenchCarry.ts:846`, `:1007`, `:1104`).
   - The pour is accepted, then `parkAfterPour(burette-1)` runs (`:787-788`). The guard at `usePlayer3D.ts:547` passes on the stale `location`. `benchMoveRequest` sets `snapZoneId: undefined` and `interactionStatus: "free"`, then calls `detachChild` (`reducer.ts:8257-8273`). The burette now stands on the bench.
   - Had `location` still been `"snapZone"`, the guard would have returned and the burette would have stayed in its clamp. That guard has been there since `9e8bc17` (M4/M5).
4. **`read-initial-burette`** is refused. `mounted` is now undefined (`titrationProcedure.ts:102`), so `:119` says "Prepare the delivery apparatus with the approved titrant before reading."
   - No step re-seats a burette.
   - A free move never re-seats a part (`stepRules.ts:116`; `sceneToIntent.ts:154`).
   - The run is stuck until a reset, and the same route traps it again.
5. **The flask, on the retry branch.**
   - At `deliver-retry-dispose`, the flask has been stale since `transfer-aliquot`. A carried pour parks it off the receiver seat.
   - `archive-retry` restarts at `seat-funnel-node`. At the next `deliver`, `positioned` is false (`titrationProcedure.ts:103`), so `:149` refuses: "Record the initial reading and position the receiver before delivery."
   - At `discard-mixture` (end of run), the same park only changes the final scene.

**Why the checks did not catch it.** The 3D auto-player sends intents straight to the runtime and never parks after a pour (`autoPlay.ts:135-141`). Its only bench moves are `movesFor` clear-outs (`:275`). The effect-agreement test does not watch `location`, and the S03 acceptance runs use the auto-player.

## 5. 2D (one line)

2D's drag-pour parks the source with no `location` check (`Workbench.tsx:715-731`), and 2D draws seats from `resolveAttachments`. So the stale value changes nothing in 2D. This was not investigated further, because the focus is 3D.

## 6. The smallest fix

**A. 3D only: one line, no shared code (recommended; fixes the defect).**
- **File:** `src/studio3d/player/usePlayer3D.ts:547`. Park only a source that nothing holds, reading seats the way the scene does (`runtimeToScene.ts:361`):
  ```ts
  if (!source || source.location !== "workbench" || state.attachments.some((relation) => relation.childInstanceId === sourceId)) return;
  ```
- **Behaviour.** Nothing changes for any consistent state. A bench item never holds a child relation, because a place onto the bench and a bench move both detach it (`reducer.ts:2960-2965`, `:8273`).
- **Test (write it, do not run it).** Lift the guard into a small pure helper, for example in `stepRules.ts`. Assert that a source with `location: "workbench"` and a stored attachment is not parked.

**B. The root cause: shared runtime, needs your yes.**
- **Change.** Keep a seated receiver's place. Replace `location: "workbench"` with `location: instance.location === "snapZone" ? instance.location : "workbench"`, ideally through one small helper.
- **Files:**
  - `src/runtime/reducer.ts`: `:946`, `:973`, `:3309`, `:3722`, `:3872`, `:3977`;
  - `src/runtime/solidMaterial.ts`: `:584`, `:727`, `:773`.
- **What the write still does.** It still brings a shelf target onto the bench, which is its purpose (`benchCoordinates.ts:25-27`). Nothing else changes.
- **2D.** It reads the same persisted relation and parks regardless (§5).
- **The golden.** Since `af76320` the effect-agreement observer watches `location`. So fix B would change `effectAgreement.json`: the seated receivers' G3d equipment pairs would go back into `unusedDomains`, because their `location` would no longer change. `C3D_EFFECT_AGREEMENT_GOLDEN_REVIEW_2026-11-29.md` §0.1 makes the same point. (An earlier version of this bullet said the golden would not change, because `location` was unwatched. That was out of date.)
- **Test (write it, do not run it).** One reducer test: a pour into the seated titration flask keeps `location: "snapZone"`.

**A alone removes the 3D defect.** B removes the inconsistency for both players and for any future reader of `location`. Do B only if you approve a shared-runtime change.

Not done, and intentionally not run under the validation policy:
- a live Player3D run of the chain in §4;
- any Vitest file.

The chain is established from the source alone.

## 7. Fix A applied (2026-11-29)

The user approved fix A on 2026-11-29 ("Yes, apply fix A"). It covers fix A only. Fix B, and any change to `src/runtime`, `src/domain` or a 2D path, is not approved.

The fix landed in the same commit as this section, "[S20 follow-up] Seated pour location: fix A, a seated source is not parked after a pour".

- **The helper.** `parksAfterPour(state, sourceId)` in `src/studio3d/player/stepRules.ts:151`. A pour's source is set down afterwards only if it has `location === "workbench"` **and** no stored relation in `state.attachments` names it as `childInstanceId`.
- **Where it is used.** `src/studio3d/player/usePlayer3D.ts:547`, `parkAfterPour`. There is no other change.
- **Coverage.** `parkAfterPour` has one caller, `release()` (`useBenchCarry.ts:788`), which every carried release goes through:
  - pointer up (`:1007`);
  - the keyboard's Enter (`:846`);
  - the hand's release (`releaseGesture`, `:1104`).

  The guard therefore covers:
  - the burette at `purge-tip`;
  - the flask at `deliver-retry-dispose`, a carried pour from `titration-flask-1`, which stays in `ring-stand-burette-receiver`.
- **Behaviour otherwise.** Unchanged for every consistent state. A source free on the bench has no child relation, so it is parked as before. A source in a snap zone was never parked.
- **The golden.** `effectAgreement.json` is unchanged, because the auto-player never parks after a pour (§3).
- **The test.** `src/studio3d/__tests__/stepRules.test.ts`, "the source a pour sets down afterwards". It has three cases:
  - a `"workbench"` source held as a child is not parked;
  - a free bench source is parked;
  - a `"snapZone"` source is not parked.

  It is written, **not run**.
- **Validation.**
  - `npx tsc -p tsconfig.app.json --noEmit` exits 0. Its `include: ["src"]` covers `__tests__`.
  - The repository has no ESLint configuration, so no lint was run.
  - No Vitest, browser or live Player3D run was done (repository validation policy).
