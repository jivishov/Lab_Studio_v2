# Composable 3D, stage S18: a budget for how heavy a bench may be

Built 2026-11-21 on `claude/lab-studio-3d`, starting from `82449b7` (the end of S17). Nothing was pushed, merged or deployed. The counts are arithmetic on the model files. Frame rates come only from the measuring page described below, after Emil's go-ahead on 2026-11-21 ("Measure first"), and none has come from a student device: none was available that day ("I don't have any student laptop to check.").

**The short version.** Every 3D model's drawing cost is now written down in a generated file, and the Studio adds those costs up for an experiment's starting bench. When a bench is much heavier than anything that ships, the Studio says so in a warning that names the heaviest items. The warning never stops students from playing. The lines it uses are provisional guesses based on the shipped experiments. To make them real, someone has to try three benches on the weakest device students use. The recipe is near the end of this note and takes about ten minutes. Emil gave the go-ahead on 2026-11-21 ("Measure first"), and a measuring page now does the timing on the device. No student laptop was available, so the lines stay provisional and the page waits for one.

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

## How the lines become real: measuring on a student device

Emil gave the go-ahead on 2026-11-21 ("Measure first", C17 in the plan's `DECISIONS_FOR_EMIL.md`). It covers this measurement only.

You need the weakest device students actually use, with Chrome on it, and this computer (seat A, `C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d`) on the same network.

**The measuring page.** `S18_measure.html`, beside this note, does the timing, so nobody has to read the browser's developer tools; schools often turn those off. It opens one bench at a time in a frame. When you press Measure, it turns the view by itself for eleven seconds, the same middle-button orbit a person makes. It times the frames for the last ten of those seconds, using the frame's own animation frames. Then, over one more four-second sweep, it counts every draw call and triangle the browser really sends, all passes included. It writes the device's details and each bench's results into a text box to copy. The three benches it offers:

- **1, the yardstick, shipped sulfate:** 147,960 triangles in 146 draws, 20 items (the shipped experiment as a share link, with only its title changed);
- **2, three copies of the wet work, past the warning line:** 392,444 triangles in 316 draws, 50 items;
- **3, five copies, past the slow line:** 636,928 triangles in 486 draws, 80 items.

`S18_heavy_bench_share.mts` makes the three links. Each copy repeats the sulfate experiment's wet work (measure, transfer, precipitate, filter) with its own items on the bench. The script checks that the link opens and that the experiment can be played to the end, and prints the counts and what the Studio says about the bench.

**1. Prepare this computer (about 3 minutes).** In PowerShell, in seat A, build the app with 3D turned on:

```powershell
$env:VITE_STUDIO_3D_V1 = "true"; npm run build
```

Write the three links into the build, next to where the page will be:

```powershell
foreach ($n in 1, 3, 5) { node --no-warnings --experimental-strip-types --experimental-loader ./scripts/tsCompositionLoader.mjs planning/2026-09-23_lab-studio-3d/evidence/S18_heavy_bench_share.mts $n "dist/s18-bench-$n.txt" ./ }
```

Copy the page in:

```powershell
Copy-Item planning/2026-09-23_lab-studio-3d/evidence/S18_measure.html dist/s18-measure.html
```

Serve the build to the network:

```powershell
npx vite preview --host 0.0.0.0 --port 5182 --strictPort
```

A build empties `dist/`, so the links and the page must be written again after every build.

**2. Let the device reach this computer.** On 2026-11-21 this computer's Wi-Fi was set as a Public network, and Windows had rules that block Node on public networks, left from an earlier "Cancel" on Windows' question. So a device on the same Wi-Fi could not open the page, and Emil's Windows account cannot change the network type ("Can't change it"; it is not an administrator account). There are two ways round it.

**Serve with Python instead of Node.** The same day, Python 3.14 on this computer already had a rule allowing it on public networks. In place of the `vite preview` command, serve the same folder with it:

```powershell
py -3.14 -m http.server 5182 --bind 0.0.0.0 --directory dist
```

Served this way, the page opened over the network address and bench 1 measured correctly in a headless Chrome on this computer. No other device was there to try it from. The rule belongs to that one copy of Python; a different Python would meet Windows' question again. Stop it with Ctrl+C when done.

**Or switch the network to Private**, on an account that may:

1. In Windows Settings, go to Network & internet, then Wi-Fi, then the network's properties.
2. Set "Network profile type" to Private.
3. Restart the server.
4. When Windows asks whether Node.js may use private networks, allow it.

Set it back to Public afterwards if you like.

School Wi-Fi often stops one device from reaching another, so a home network is more likely to work. Run `ipconfig` and note this computer's IPv4 address on the Wi-Fi adapter, for example `192.168.1.20`.

**3. On the device (about 5 minutes).** Get the device ready first:

- plug it in;
- close other tabs;
- set the browser zoom to 100%;
- maximise the window.

Open `http://192.168.1.20:5182/s18-measure.html`, with this computer's address in place of the example. Then, for each of the three benches in turn:

1. Press the bench's button.
2. In the frame, press Start and wait until the bench shows.
3. Press "Measure (10 s)" and keep your hands off for about twenty seconds.

Before or after measuring, move a few things on each bench and notice how it feels. If there is time, also do a run at the lowest setting: in the bench's own menu, set Graphics quality to Low, and measure bench 3 again. Then press Results, then Select all, and copy or photograph the text. Send it with:

- the device's make and model;
- one honest word per bench for how it felt.

The text already holds the browser version, the screen, the processor threads and the graphics chip. For each bench it gives:

- the frame rate while turning;
- the share of frames slower than a twentieth of a second;
- the middle and the longest frame;
- the draw calls and triangles really drawn per frame;
- the picture's size;
- the graphics quality in use (High unless someone changed it).

**What the numbers mean.** As a rough guide, about 30 frames a second while turning is smooth enough for this kind of lab; below about 20 feels jerky.
- If the shipped sulfate bench is already jerky, the lines cannot help. What ships is too heavy for that device, and the table above is where to start. The run at Low then shows whether the graphics setting is enough to rescue it.
- If sulfate is smooth but three copies are not, the warning line at twice is about right, or should come down.
- If three copies are smooth but five are not, the slow line at four times is about right.
- If five copies are smooth too, both lines can go up.

**If the page cannot be used.** Where the school allows the developer tools, the browser can show the frame rate itself:

1. Open a bench through the page's links, or open the files' links directly.
2. Press Ctrl+Shift+I. Under ⋮, then More tools, then Rendering, tick "Frame rendering stats".
3. Turn the view for ten seconds: hold Shift and drag with the right mouse button.
4. Read the frame rate and the dropped share in the box that appears.

Failing that, a plain judgement per bench while turning the view (smooth, a little jerky, very jerky) is still worth having.

## What the browser really draws, checked on this computer

To check the page, it was run on 2026-11-21 against the build served on this computer's network address, in a headless Chrome using this computer's graphics chip (Intel Arc). It ran at the default High quality, with a 1536 × 683 picture. All three benches opened with one Start button each, measured, and counted without errors. They ran at the screen's rate, 58 to 60 frames a second, with no slow frames. That shows the page works and says nothing about student devices.

The draw counts say more, because they depend only on the quality setting and the view, not on the device. Per frame, averaged over one sweep:

- **shipped sulfate:** counted 146 draws and 147,960 triangles; drawn 660 draw calls and 562,859 triangles;
- **three copies:** counted 316 draws and 392,444 triangles; drawn 868 draw calls and 852,973 triangles;
- **five copies:** counted 486 draws and 636,928 triangles; drawn 1,637 draw calls and 1,560,268 triangles.

So at High quality, the browser sends three to four and a half times the counted draws and two to four times the counted triangles. Shadows draw the bench a second time, and reflections, the glow and the room around the bench add more; S18 counts none of these. That would not matter if the extra were a steady multiple, since the lines only compare benches with each other. It is not steady. Going from one copy to three adds 208 draw calls; going from three to five adds 769. Why is not known yet; which copies fall inside the view and the shadow's reach is one guess. So when the device readings come in, set the lines by comparing them with both the counted and the drawn numbers, not with the counted ones alone.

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
- The measuring page (after Emil's go-ahead): a headless Chrome on this computer opened `s18-measure.html` from the network address, ran all three benches and wrote their results, with no errors. See the section before this one.
- The Python route: with `dist/` served by Python 3.14 instead of vite, the same headless Chrome opened the page over the network address and measured bench 1 with no errors (673 draw calls and 570,675 triangles drawn, close to the earlier run's 660 and 562,859; the view differs a little from run to run).

## Where this differs from the brief

- **Four experiments, not three.** Four 3D experiments ship now, and the yardstick uses all four.
- **Files beyond those the brief lists.** The work needed a few more files:
  - `benchBudget.ts` is the brief's "one small file" for the lines.
  - `scripts/practice3d/modelCosts.d.mts` describes the script's exports so the tests can use it.
  - `switchedParts.ts` holds the shown-parts rule, moved out of `BenchEngine.ts`.
  - `src/studio3d/experiment/words.ts` came from a clean-up described next.
- **One copy of each wording helper.** Writing the warning needed an item's name in a teacher's words and a list joined as "a, b and c". The Studio already had two copies of the first and one of the second, in `compose.ts`, `experimentEdits.ts` and `partEquipment.ts`. They are now one each in `words.ts`, and all of their earlier callers use them. No message changed.
- **A correction made on the way.** The first count added up every part of a model, including the parts the bench hides. That overstated the filter paper by 8,792 triangles and each chromatography chamber by 5,200. The corrected count gives the figures in this note; the earlier figures, in the first S18 commits, are superseded.
- **A measuring page instead of the performance panel.** The brief's recipe reads the browser's performance panel. Schools often turn the developer tools off, so the page times the frames itself and counts what is really drawn; the panel is kept as a fallback.
- **The measuring benches.** The brief asks for "a heavy bench" in the recipe. A bench item that no part uses is refused, and the shelf has a fixed number of places, so simply adding items does not work. Repeating the sulfate experiment's wet work, with its items on the bench, gives benches that really open and play to the end.

## Where this stands

Not measured. C17 was answered on 2026-11-21, "Measure first", but that day Emil had no student device to try ("I don't have any student laptop to check.") and asked to continue. So S18 closes with the lines as they are, still marked provisional in `benchBudget.ts`. The warning never stops anyone, so a line that is somewhat off costs little meanwhile.

When a student device is to hand, the recipe above still works, and the go-ahead covers that one measurement. Then set the lines from the readings, comparing them with both the counted and the drawn numbers, and update `benchCost.test.ts` and this note.
