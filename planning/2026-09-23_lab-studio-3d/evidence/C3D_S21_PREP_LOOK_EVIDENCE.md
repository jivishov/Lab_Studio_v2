# S21-prep-look: browser looks in a cloud session, and the look at wave 1

Written 2026-12-14 by the first cloud session (branch `claude/charming-goldberg-z0j7tc`), package S21-prep-look of
`plan/GROWTH_PLAN.md` section 4, and the browser look each S21 package needed before it is done.

## The answer

A cloud session can look at the 3D player. It uses Playwright's preinstalled Chromium with the software renderer
(swiftshader), against the Vite dev server. It needs no download and no extra hosts. Each experiment takes about a
minute to reach a drawn bench. Judge text and layout only: the software renderer says nothing about speed, and it
draws some glass darker than a graphics card does (below).

## Exact commands

From the repository folder, with Node 24 (`export PATH=/opt/node24/bin:$PATH`):

```
VITE_STUDIO_3D_V1=true npx vite --host 127.0.0.1 --port 5182 --strictPort
```

Run it in the background with a long timeout. A background command stopped at the 30-minute default once and the look
then failed with exit 143. Then:

```
node planning/2026-09-23_lab-studio-3d/plan/tools/look.cjs <out-folder> <experiment-id> [<experiment-id> ...]
```

`plan/tools/look.cjs` takes a set of photographs at 1536 by 864, then prints any page or console error:

- the intro page;
- the setup page, when the experiment has classroom values;
- the bench, 30 s after starting.

Chromium is launched with
`--use-gl=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`; without them the canvas may not draw. The
3D route is `#/3d/play/<id>`. The theme is the localStorage key `lab-studio:3d:v1:theme`, `hud` or `light`, stored as
plain text (from S22-library's notes).

## What was looked at

One experiment per S21 package, and a second inquiry experiment:

| Package | Experiment | Steps | Shown |
|---|---|---|---|
| S21-titration | `acid-base-endpoint-titration` | 38 | intro, setup, bench |
| S21-colour | `crystal-violet-fading` | 108 | intro, setup, bench |
| S21-inquiry | `equilibrium-rainbow-display-3d` | 87 | intro, setup, bench |
| S21-inquiry | `bonding-unknown-solids-3d` | 117 | intro, bench (after the fix below) |
| S21-other | `hand-warmer-3d` | 128 | intro, setup, bench |

Earlier in the session, `beverage-acidity-titration`, `intro-filtration-demo` and the top bar's switcher were also
looked at. No look had a page error or a console error. The four bench screenshots are in `renders/`, as
`S21_LOOK_TITRATION_BENCH_1536.jpg`, `S21_LOOK_COLOUR_BENCH_1536.jpg`, `S21_LOOK_INQUIRY_BENCH_1536.jpg` and
`S21_LOOK_OTHER_BENCH_1536.jpg`.

Every bench draws its room and shelves, the step card, the hint line and the dock. The first step's instruction reads
correctly, the items are on the shelves and bench, and nothing overlaps the card.

## What the looks found, and what was fixed

1. **A wrong sentence on the intro page (fixed, `d37d503`).** The page said "A teacher sets 0 classroom values before
   this experiment can start". It now says "This experiment has no classroom values to set", or "one classroom
   value".
2. **A dead link (fixed, `d37d503`).** "Open the 2D version" showed for every experiment, but only the first four have
   a 2D lab of the same id. The other 18 led to an "unavailable" page. The link now shows only where the 2D lab
   exists (`has2DLab` in `labs3d.ts`).
3. **An empty setup page (fixed in this commit).** Nine of the 18 experiments have no classroom values. They still went
   through a "Classroom values" page with no fields, which said "Approved defaults are filled in" and asked the teacher
   to approve them. Such an experiment now starts from the intro page with a Start button, the same as a technique
   with nothing to set (`Lab3DRoute.tsx`). The look at `bonding-unknown-solids-3d` confirms it: Start opens the bench
   with no error.
4. **A squeezed step card (fixed in this commit).** On a step with a kind label ("Observation", "Calculation" and so
   on), the label sat beside the part and step line. That line was then squeezed into a narrow column five lines tall.
   The label now sits at the top of the card's body, and the line keeps the card's width (`StepCard.tsx`,
   `.s3d-step__kind`).
5. **The switcher puts the experiments last (left to S22-library).** With 22 experiments, they come after every
   technique pack, so a student scrolls far to find one. S22-library (jivishov/Lab_Studio_v2#4) groups them by topic,
   with a search box.
6. **Some empty beakers draw almost black (not a fault found; to check on a real graphics card).** On the rainbow
   display's and the bonding experiment's benches, some empty beakers look dark grey to black, while others look
   clear. The software renderer is known to draw glass transmission poorly. The first real-graphics-card look at
   these two benches should check it. If it shows there too, it is a viewer question for a later package.

## Checks

- `npx tsc -p tsconfig.app.json --noEmit`: no errors.
- `npx vitest run --config vite.config.ts src/studio3d/__tests__/lab3d.test.ts src/studio3d/__tests__/milestoneB.test.ts`:
  34 passed. No test referred to the setup button or to the step card's label.
- The browser looks above.

No other tests were run.
