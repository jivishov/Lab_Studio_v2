# Composable 3D, stage S18: a budget for how heavy a bench may be

Built 2026-11-21 on `claude/lab-studio-3d`, starting from `82449b7` (the end of S17). Nothing was pushed, merged or deployed. Nothing was measured: no frame rates, no timing, no devices. Everything below is counting, done on the model files.

**The short version.** Every 3D model's drawing cost is now written down in a generated file, and the Studio adds those costs up for an experiment's starting bench. When a bench is much heavier than anything that ships, the Studio says so in a warning that names the heaviest items. The warning never stops students from playing. The lines it uses are provisional guesses based on the shipped experiments. To make them real, someone has to try three benches on the weakest device students use. The recipe is at the end of this note and takes about ten minutes. It needs Emil's go-ahead first.

## What now works

**What each model costs.** `npm run c3d:costs` reads each `.glb` file's header and writes `src/studio3d/equipment3d/modelCosts.json`. No 3D library is needed, because the header lists every part and how many corners it has. For each of the 50 models the file gives:
- its triangles;
- its draws (one for each part the screen draws separately);
- the vertices those parts send;
- how many materials it uses;
- how many textures (pictures) it holds;
- the file size.

`npm run c3d:costs:check` writes nothing. It fails, naming each model that differs, when a model file or its registry entry has changed since the counts were made.

**Is the header read right?** For 48 of the 50 models, the triangle count is exactly what Blender reported when it built the model (each model's `.meta.json`). The other two, the scoopula and the spectrophotometer, have 18 and 36 fewer. That is because the compressor that runs after Blender drops a few triangles that its rounding makes flat. A test pins both facts.

**Parts a model switches.** Four models carry parts that the bench shows or hides depending on the item's state:
- the Bunsen burner: five flame shapes and two air ports;
- the chromatography chamber: its cap in three positions;
- the crucible: its lid seated or askew;
- the filter paper: flat, folded, as a cone or dished.

Hidden parts are not drawn, so the count leaves them out. To do that, the cost file also records each switchable part's own cost. The script refuses a model in which a switchable part is missing or sits inside another one, since that would count it twice.

The rule for which parts show used to live inside the bench's drawing code (`BenchEngine`). It now lives in one small shared file, `src/studio3d/equipment3d/switchedParts.ts`. The bench and the count both read it there, so they cannot drift apart. The bench behaves exactly as before.

**What a bench costs.** `benchCost(lab)` in `src/studio3d/check/benchCost.ts` adds up everything drawn when the experiment starts, on the bench and on the shelf. For each item that is:
- its model, less any parts hidden in its starting state;
- its stand or tile, if it has one (a test tube's rack, a strip's white tile);
- its liquid or solid;
- its display faces;
- a strip's marks and a chamber's label tape;
- its shelf tag or station card.

The liquid, solid and label pieces are drawn by the bench code, not by the model file. Each gets a stated allowance written beside the code that draws it, taking the most it can be where the figure depends on the moment.

Copies of one model share memory, but each copy is still drawn on its own. The bench draws them separately, not in one batch, so each copy is counted in full. That is what the screen actually does, not an upper bound.

**What is not counted, and why that is fine for now.** Some things are the same in every experiment:
- the room;
- the reagent shelf unit;
- the spines beyond it;
- the lights;
- the extra passes that draw the counted items again for shadows and reflections.

Because they never change, they do not change which bench is heavier. They do mean that a bench with twice the counted triangles is somewhat less than twice the work per frame. The measurement below includes all of them, which is one more reason the lines need it.

**The warning.** `checkExperiment` has a new finding, "heavy-bench". It is always a warning, never an error, because a heavy bench that works is the teacher's choice. The Studio lists it with the other checks, with no "Go to" link, since it is about the whole bench. "Students can complete this" stays as it was. The warning gives the bench's counts, the line it crossed, and the three heaviest kinds of item. A bench past the slow line, on either count, gets the slow wording instead. For example, the five-copy measuring bench described below reads:

> This bench will probably be slow to draw: at the start it draws 636,928 triangles in 486 draws, past the line of 591,840 triangles (four times the heaviest experiment that ships). The heaviest items are 5 × wash bottle (100,075 triangles together), 10 × 150 mL beaker (88,370 triangles together) and 5 × 250 mL Erlenmeyer flask (77,379 triangles together).

A test checks this end to end: a heavy bench gives exactly one such warning, its other findings are unchanged, and the Studio's checks list shows the warning without blocking. Nobody has looked at the warning in a browser yet.

## The shipped benches, the yardstick, and the lines

Four 3D experiments ship now, not three as the stage brief says: the sulfate experiment shipped in S12. All four are counted:

- **Precipitate and Filter Calcium Carbonate:** 113,896 triangles in 94 draws, 14 items. The wash bottle, the two 150 mL beakers, the 250 mL Erlenmeyer flask and the sample bottle are about 60% of it.
- **Determine Water Hardness:** 138,722 triangles in 150 draws, 20 items. The same heavy glassware. It has the most draws because the analytical balance (29) and the drying oven (32) are built from many small parts.
- **Paper Chromatography:** 103,767 triangles in 81 draws, 13 items. The heaviest items are the two waste beakers, the distilled water bottle, the 2-propanol bottle and the two chambers.
- **Determine Sulfate in Water:** 147,960 triangles in 146 draws, 20 items. The heaviest by triangles.

These run acceptably on Emil's computer, so they are the only honest reference there is without measuring. The yardstick is the heaviest shipped bench, taken separately for each count: sulfate's 147,960 triangles and hard water's 150 draws. Nobody yet knows which of the two counts matters more on school devices, so the Studio warns on either.

The lines live in one small file, `src/studio3d/check/benchBudget.ts`, marked PROVISIONAL with a note on how they were chosen:

- **"Heavy to draw"** at twice the yardstick: past 295,920 triangles or 300 draws. Twice is where the brief said to start.
- **"Will probably be slow"** at four times: past 591,840 triangles or 600 draws. This is a guess: twice the first line.

A test fails if a shipped bench's count changes without the yardstick being updated, so the numbers in that file stay true. `npm run c3d:check` confirms that none of the four shipped experiments gets the warning.

## The ten heaviest models

This is input for a later decision. No model changed in this stage.

| Model | Triangles | Draws | What makes it heavy |
|---|---:|---:|---|
| Distilled water bottle | 19,540 | 6 | Its glass, in two materials (plain and thick), is 14,080. The handwriting on it is built as shapes (2,833), and so are the printed label (1,139) and the screw thread (1,448). |
| Bunsen burner | 18,984 | 12 | Five flame shapes (8,832 together), of which at most two show at once and none while it is off. The base alone is 6,144. Unlit, it draws 10,064 triangles in 5 draws. |
| Wash bottle | 18,895 | 6 | A very finely rounded plastic body (12,672), cap 2,304, delivery tube 1,788, label 1,139. On three of the four shipped benches. |
| 1 L sample bottle | 17,845 | 5 | Glass 15,360, thread 1,288, label 1,157. |
| 2-propanol bottle | 17,270 | 6 | Glass 12,800, handwriting 2,069, thread and label. |
| 250 mL Erlenmeyer flask | 15,475 | 3 | Glass 11,792. Its printed scale and lettering are built as shapes (3,683). |
| Reagent bottle | 15,041 | 5 | Glass 12,480, thread 1,448, label 1,073. |
| Volumetric flask | 14,597 | 5 | Glass 13,392, label 869. |
| Crucible with lid | 14,208 | 6 | Two complete lids, seated and askew (4,992 each with its knob); only one shows at a time, so it draws 9,216. |
| 125 mL sample bottle | 13,485 | 5 | Glass 11,520, thread 1,128, label 797. |

Two things stand out:
- **The glass.** The vessels are heavy because their glass is very finely rounded: about 11,500 to 15,400 triangles for a bottle or flask.
- **Printing built as shapes.** Words, scales and handwriting are built as shapes instead of being painted on as pictures. No model uses a picture at all.

Either could be made lighter in a later stage if the measurement says it matters. File size is not the problem: the largest file, the Bunsen burner, is 130,384 bytes, about half the Blender validator's 250,000-byte budget for an item.

Draws come from the instruments, which are built from many small separate parts:
- the drying oven, 32 draws: every knob, legend and panel is its own part;
- the analytical balance, 29: each of its four feet is a separate 960-triangle part;
- the spectrophotometer, 19: every key is its own part.

The reagent shelf unit has the most of all, 50 draws, but it is the same in every experiment and is not counted.

## How the lines become real: a ten-minute measuring recipe

**Do this only with Emil's go-ahead.** It is a performance measurement, which the repository's rules forbid otherwise.

You need the weakest device students actually use, with Chrome on it, and this computer (seat A, `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`) on the same network.

**1. Serve the app from this computer (about 3 minutes).** In PowerShell, go to seat A (`cd C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`), build the app with 3D turned on, then serve it to the network:

```powershell
$env:VITE_STUDIO_3D_V1 = "true"; npm run build
```

```powershell
npx vite preview --host 0.0.0.0 --port 5182 --strictPort
```

If Windows asks whether Node may use private networks, allow it. Run `ipconfig` and note this computer's IPv4 address, for example `192.168.1.20`. The build is what students get. The development server would also work, but it is slower to load.

**2. Make the two heavy benches (1 minute).** `S18_heavy_bench_share.mts`, beside this note, makes a share link. The link holds the shipped sulfate experiment with its wet work (measure, transfer, precipitate, filter) repeated side by side, each copy with its own items on the bench. It checks that the link opens and that the experiment can be played to the end, and it prints the bench's counts and what the Studio says about it. Replace the address with this computer's:

```powershell
node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs planning/2026-09-23_lab-studio-3d/evidence/S18_heavy_bench_share.mts 3 "$env:TEMP\s18-bench-3.txt" http://192.168.1.20:5182/
```

```powershell
node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs planning/2026-09-23_lab-studio-3d/evidence/S18_heavy_bench_share.mts 5 "$env:TEMP\s18-bench-5.txt" http://192.168.1.20:5182/
```

Get the two links from those files onto the device, for example by email to yourself. Each is about 5,000 to 6,000 characters. On 2026-11-21 the three benches counted:

- **the yardstick, shipped sulfate:** 147,960 triangles in 146 draws, 20 items;
- **three copies, past the warning line:** 392,444 triangles in 316 draws, 50 items;
- **five copies, past the slow line:** 636,928 triangles in 486 draws, 80 items.

**3. On the device (about 5 minutes).** Get the device ready first:
- plug it in;
- close other tabs;
- set the browser zoom to 100%;
- maximise the window.

Then, for each of the three benches in turn:

1. Open it. The shipped one is `http://192.168.1.20:5182/#/3d/play/determine-sulfate-in-water`; the other two are the links from step 2.
2. Wait until the shelf and the bench have filled.
3. Open the developer tools (Ctrl+Shift+I). Under ⋮ → More tools → Rendering, tick "Frame rendering stats". A small box appears in the corner of the page.
4. Turn the view slowly round the bench for about ten seconds: hold Shift and drag with the right mouse button. The bench redraws only while something moves, so a still bench says nothing.
5. While the view is turning, read the frame rate and the share of dropped frames in the box.
6. For more detail, record the same ten seconds in the Performance panel instead. In its Frames row, frames the device missed are shown in red or yellow, and hovering a frame shows how long it took. If the GPU row is busy all the time, the graphics chip is the limit, which means triangles and draws. If the Main row is full of long tasks, the processor is the limit.

**4. Write down:**
- the device's make and model;
- its Chrome version (chrome://version);
- its screen size;
- for each bench, the frame rate and dropped share while turning, and one honest word for how it felt.

**What the numbers mean.** As a rough guide, about 30 frames a second while turning is smooth enough for this kind of lab; below about 20 feels jerky.
- If the shipped sulfate bench is already jerky, the lines cannot help. What ships is too heavy for that device, and the table above is where to start.
- If sulfate is smooth but three copies are not, the warning line at twice is about right, or should come down.
- If three copies are smooth but five are not, the slow line at four times is about right.
- If five copies are smooth too, both lines can go up.

If the school has turned the developer tools off on that device, the box is not available. Then a plain judgement per bench while turning the view (smooth, a little jerky, very jerky) is still worth having.

## Checks run

- Type-check (`tsc -b`): clean.
- `npm run c3d:costs:check`: current.
- `benchCost.test.ts` alone: 12 of 12 pass. The tests cover:
  - the cost file is current and covers every model in the registry, and every switchable part has a cost;
  - the comparison with Blender;
  - a made-up model file that tests the header reading;
  - the four shipped benches' counts;
  - the yardstick and the lines;
  - copies counted in full;
  - the liquid allowance;
  - hidden parts left out;
  - the warning's wording;
  - the end-to-end Studio case.
- The whole 3D test folder (`--pool=forks`): 675 of 676 pass. The one failure is the Home camera test for Paper Chromatography on a 1907 × 897 screen, which failed the same way before S17. `goldenLabs.test.ts` passes unchanged.
- `npm run c3d:check`: all four shipped experiments are ok, with the same warnings as before and no heavy-bench warning.
- `npm run practice3d:check`: every generated file unchanged.
- Nothing under `src/runtime/`, `src/player/`, `src/studio/`, `src/styles/app.css`, `public/techniques/` or `public/labs/` changed, and no model or shipped 3D file changed.

## Where this differs from the brief

- **Four experiments, not three.** Four 3D experiments ship now, and the yardstick uses all four.
- **Files beyond those the brief lists.** The work needed a few more files:
  - `benchBudget.ts` is the brief's "one small file" for the lines.
  - `scripts/practice3d/modelCosts.d.mts` describes the script's exports so the tests can use it.
  - `switchedParts.ts` holds the shown-parts rule, moved out of `BenchEngine.ts`.
  - `src/studio3d/experiment/words.ts` came from a clean-up described next.
- **One copy of each wording helper.** Writing the warning needed an item's name in a teacher's words and a list joined as "a, b and c". The Studio already had two copies of the first and one of the second, in `compose.ts`, `experimentEdits.ts` and `partEquipment.ts`. They are now one each in `words.ts`, and all of their earlier callers use them. No message changed.
- **A correction made on the way.** The first count added up every part of a model, including the parts the bench hides. That overstated the filter paper by 8,792 triangles and each chromatography chamber by 5,200. The corrected count gives the figures in this note; the earlier figures, in the first S18 commits, are superseded.
- **The measuring benches.** The brief asks for "a heavy bench" in the recipe. A bench item that no part uses is refused, and the shelf has a fixed number of places, so simply adding items does not work. Repeating the sulfate experiment's wet work, with its items on the bench, gives benches that really open and play to the end.

## Waiting on Emil

Agree the provisional lines (warn at twice the heaviest shipped bench, "probably slow" at four times, by triangles or by draws), or schedule the ten-minute measurement above to set them. Asked as C17 in `DECISIONS_FOR_EMIL.md`.
