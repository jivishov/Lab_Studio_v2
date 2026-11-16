# Composable 3D, stage S13: sharing an experiment with students, and their results coming back

Built 2026-11-16 on `claude/lab-studio-3d`, starting from `6bd306d` (S12's last commit). Emil's B6 answer set the
form: a file and a link that carries the experiment inside it. Where shared experiments are hosted for a real class
is still his to decide; this stage builds only the mechanism. Nothing was deployed, pushed or uploaded.

**What now works.** A teacher with a checked experiment in the Studio presses Share and gets a link to copy and a
file to download. A student who opens the link, or opens the file from the 3D home page, gets the same experiment:
their own browser rebuilds it from its description and checks that it plays to the end before it offers Start. A
damaged, altered or too-new share is refused with one plain sentence and nothing plays. At the end of the
experiment the student can type their name and download a results file, and the teacher opens that file in the
Studio to see which steps were done and which answers were right.

## The commits

- `2453e4b` The share file and the link: making them, reading them back as untrusted input, and opening them
  (`src/studio3d/experiment/share.ts`, with `__tests__/share.test.ts`). The 3D routes gain an `open` view, and its
  type keeps it away from the 2D fallback.
- `894465c` The student's side: the shared experiment's own page (`player/SharedExperimentRoute.tsx`) and "Open an
  experiment file" on the 3D home page. The part-by-part journey on the intro page moved into
  `player/PartJourney.tsx`, so the shipped-experiment route and the shared one use one copy.
- `eaa76f5` The Share button and its dialog in the Studio (`studio/experiment/ShareDialog.tsx`). The helper that
  turns a title into a file name moved into `experiment/document.ts`, so there is still one copy of it.
- `1cdf0fc` The results file (`experiment/results.ts`, with `__tests__/results.test.ts`) and its download beside
  Print on the existing results sheet.
- `35e5bd6` The teacher's results reader in the Studio (`studio/experiment/ResultsReaderDialog.tsx`), under More.
- The evidence commit: this note, the browser script and its screenshots.

## How it works, in plain words

**What a share holds.** A share is a small JSON file: a label saying what it is, a format version (1), the version
of the parts library the teacher's app had, a fingerprint, and the experiment's document. The document is the same
thing the Studio saves with "Save to file": the parts, the bench, the values, the words, and the model answers the
check uses. It is never the compiled experiment; the student's browser always builds its own. The fingerprint is a
short hash of the document (leaving out where the cards sit in the Studio's flow view, which the build never
reads). It catches a file that was damaged or edited by hand, but it is not a signature: anyone who edits the
document and works out the hash again can make a file that passes.

**What the link is.** The same file, squeezed with the browser's built-in deflate compression and written in the
letters a web address allows, after `#/3d/open/`. Everything after `#` stays in the browser; it is never sent to the
server that serves the page. So the link needs no server of its own, no account and no upload. Deflate carries its
own checksum, so a link with altered or missing characters is refused rather than opened wrong.

**Opening one.** In order: decode the link (or read the file), read the share as untrusted input (unknown fields are
dropped, wrong types refused), check the fingerprint, load this app's parts library, build the experiment from the
document with the teacher's authority, and run the same check the Studio runs, which plays the experiment to the end
with its model answers. Only when all of that passes does the student see the intro: the title, description, safety
notes, the parts in order, and Start. If the share was made with another version of the parts library, it is built
anyway; if it still builds and plays, the intro says so in one line, and if it does not, the student is told the
experiment was made with another version and the teacher needs to share it again.

What the student sees when opening fails, one sentence each:

- not a share: "This is not an experiment shared from Lab Studio."
- from a newer version: "This experiment was shared from a newer version of Lab Studio than this one, so it cannot
  be opened here."
- missing fields: "This shared experiment is incomplete, so it cannot be opened. Ask your teacher to share it
  again."
- edited after sharing (the fingerprint does not match): "This shared experiment was changed after it was shared,
  so it cannot be opened. Ask your teacher to share it again."
- wrong types inside, even with a matching fingerprint: "This shared experiment is damaged, so it cannot be
  opened. Ask your teacher to share it again."
- a cut or altered link: "This link is incomplete or damaged, so the experiment cannot be opened. Copy the whole
  link again, or ask your teacher for the file."
- a browser that cannot unpack links: "This browser cannot open experiment links. Ask your teacher for the file
  instead."
- cannot be built: "This experiment cannot be built, so it cannot be played. Ask your teacher to check it in the
  Studio and share it again."
- cannot be played to the end: "This experiment cannot be played to the end, so it was not opened. Ask your
  teacher to check it in the Studio and share it again."
- either of the last two when the share came from another parts-library version: "This experiment was made with
  another version of Lab Studio, and it does not work in this one. Ask your teacher to share it again."

Below the sentence, a folded "Details for your teacher" list gives the build's or the check's own words.

**No 2D.** A shared experiment has no 2D version, and its page offers none. If this device cannot draw the bench,
the player says so and offers nothing else. The route's type makes it impossible to send a shared experiment to the
2D fallback, and a test holds that.

**In the Studio.** Share sits after "Save to file". It is enabled only when the check has finished for the
experiment as it stands now and says students can complete it; otherwise its tooltip says why it is off. The dialog
says plainly what travels: the whole experiment, its model answers included, and anyone with the link or the file
can open it; nothing is uploaded. It shows the link with Copy link (if the clipboard is not available, the link is
selected and the dialog says "Press Ctrl+C"), its length in characters, and a warning when it is longer than 8,000
characters, which tells the teacher to share the file instead. Below that is "Download the file", named after the
experiment (`precipitate-and-filter-calcium-carbonate.shared-experiment.json`).

**The results file.** The results sheet a student reaches at the end is unchanged in what it records. In a shared
experiment only, it gains a "Your name (optional)" box (up to 80 characters) and "Download results" beside Print, with
the line "Download your results as a file and hand it to your teacher. Nothing is sent anywhere." The file holds,
and the test checks it holds nothing else:

- the experiment's id, title, parts-library version and fingerprint;
- the name, if the student typed one;
- guided or assessment;
- when the run started and finished, and when the file was saved;
- each step: its title, whether it was completed and when, and in assessment mode the refused attempts;
- each measurement, data series and notebook entry the run recorded;
- each calculation with the student's value and its mark: right, wrong, or not marked.

No camera data, hand positions, bench positions or vessel contents. The name and results are kept nowhere but that
file: nothing is sent, and nothing about the run is written to the browser's storage. (The player keeps only its
display preferences there, such as graphics quality and panel layout, as it did before.)

**The teacher's reader.** In the Studio, More → "Open a student's results…" opens one file at a time. It is read as
untrusted input, shown, and not kept. It says whether the file comes from the experiment open now, from an earlier
version of it, or from another experiment; then the name, mode and times, how many steps were completed and answers
right, a table of the steps, the answers with their marks, and what was recorded. It ends with the plain warning
"A results file is made in the student's browser, so it can be edited before it reaches you. Read it as the
student's report, not as proof."

## Link lengths

Measured with the share code itself (`encodeShareLink`), with a 41-character address standing in for wherever the
app ends up hosted:

- Precipitate and Filter Calcium Carbonate (intro filtration): 2,490 characters; the file is 11,969.
- Determine Water Hardness: 3,175; the file is 16,577.
- Determine Sulfate in Water: 4,263; the file is 21,009. The copy the Studio saved in S12 gives 4,253.
- Paper chromatography: 6,647; the file is 27,239.

All four are under the 8,000-character warning. Paper chromatography is the longest because it carries its
chromatography models. Each extra character in the address adds one to the link.

## The browser look

One run at 1536 by 864, on the dev server from seat A (`http://127.0.0.1:5182`, flag on), with the computer's
graphics card. A script drove it: `S13_browser_share.mjs`, with its log in `S13_browser_share_after.summary.json`,
the file it shared in `S13_browser_shared_after.shared-experiment.json` and the results file it downloaded in
`S13_browser_results_after.json`. Screenshots are `renders/S13_01` to `S13_08`. No console errors and no page errors
in either browser.

- **The 3D home page** (`S13_01_home`) shows "Open an experiment", with "Open an experiment file" and "Open the 2D
  version".
- **The teacher.** In the Studio, New → Experiment. Share was off ("Share when the check says students can complete
  this experiment."). Open… → the example "Precipitate and Filter Calcium Carbonate". The check said "Students can
  complete this: 33 steps" and Share came on (`S13_02_studio_checked`). The dialog (`S13_03_share_dialog`) gave a link
  of 2,471 characters: the measured 2,490 less the 19 characters the dev server's address is shorter by. Copy link fell
  back to selecting the link and saying "Press Ctrl+C to copy the selected link", because the script's browser does
  not grant the clipboard; the clipboard itself was not tried. "Download the file" saved
  `precipitate-and-filter-calcium-carbonate.shared-experiment.json`, 11,969 characters, the same as measured.
- **The student**, in a new, empty browser context: its own storage, nothing shared with the teacher's. Opening the
  link showed the intro (`S13_04_student_intro`): "Shared experiment · 4 parts, 33 steps", the description, the three
  safety notes, the four parts with their first steps, "What you do here stays in this browser." and Start. Start
  opened the bench (`S13_05_student_bench`). The script played all 33 steps in guided mode in 150 seconds, with the
  step card's controls and the Bench list only, as S12's playthrough does (`S13_06_student_midway` is step 8). It typed
  the cylinder's volume from the Bench list (20 mL) and the paper's mass from the balance through Examine (0.5530 g).
  At the pour through the filter, the player six times said to wait until the funnel had drained; these are holds,
  not recorded attempts, and the script waited. No attempt was recorded against the student.
- **The results sheet** (`S13_07_results_sheet`) ends with "Your name (optional)", then Back to the start, Print,
  Download results and Play again. With "Test Student" typed, Download results saved
  `precipitate-and-filter-calcium-carbonate-results-test-student.json` and the sheet said "Saved
  precipitate-and-filter-calcium-carbonate-results-test-student.json. Hand this file to your teacher." The file holds
  the name, guided mode, the experiment's id, title, parts-library version and fingerprint, 33 steps all completed,
  2 measurements, 15 notebook entries and no calculations: this experiment has none, so marks show in the tests, not
  here.
- **The teacher reads it** (`S13_08_results_reader`): More → "Open a student's results…" → the file. It said
  "From this experiment, the version open now.", "Test Student · Guided", the start and save times, "33 of 33 steps
  completed", and the steps table. Opening the shared experiment file in the same reader was refused: "This file is
  not a results file from Lab Studio."

What the run did not cover: a student on another computer or another browser make, a link pasted through a real
messaging tool, the clipboard itself, assessment mode, and a run that ends with marked answers.

## Checks

- Type-check (`npm run typecheck`, which is `tsc -b`): clean during the build, and again on the final code.
- `share.test.ts` alone: 20 of 20. It covers the four shipped experiments going round trip through the file and the
  link, the fingerprint staying the same, and the refusals: not a share, a newer format, an incomplete share, a
  tampered document, a damaged one whose fingerprint was worked out again, a truncated link, a link with altered
  characters, a link that holds something else, a browser with no decompression, an unknown part (cannot be built),
  another parts-library version (refused when it no longer builds, opened when it still does), and missing model
  answers (cannot be played to the end). Opening each shipped experiment from its share gives the same experiment as
  building it directly.
- `results.test.ts` alone: 10 of 10. A real run of the intro filtration experiment by the automatic player, every
  step completed, written and read back unchanged; a walk over every field name in the file against the allowed
  list; a hand-made assessment run with refused attempts and right, wrong and unmarked answers; names trimmed and
  cut; file names; the refusals; unknown fields dropped; and matching a file to the open experiment.
- `goldenLabs.test.ts`: the file and its fingerprints have no diff since `6bd306d`, and it passes in the 3D run
  below.
- The 3D tests once (`npx vitest run --config vite.config.ts --maxWorkers=3 src/studio3d`): 55 files, 611 of 612
  tests pass. The one failure was there before S13: `catalogue.test.ts`, "covers every technique the shipped
  experiments compose", stops at "determine-sulfate-in-water: measuring-volume-3d_7101ff53". S12 shipped the sulfate
  experiment in `bcabdc3`, whose parts carry choices and so are named by ids no file holds (S12's gap 6). S12 fixed
  the loaders and one test's loader but not this test, and did not run the whole 3D set again. S13 changed none of the
  files this test reads (the parts library, `catalogue.ts`, `public/labs-3d/`). It is listed as a follow-up below.
- `npm run practice3d:check`: exit 0. Every generated file is as the build writes it.
- Files that must not change: `src/player/`, `src/studio/`, `src/styles/app.css`, `public/techniques/`,
  `public/labs/`, `public/techniques-3d/`, `public/labs-3d/` and `golden/`: no diff since `6bd306d`.

Not run, under the repository's validation rule and the brief's list: the whole test suite, the content check (no
shared data file changed), `c3d:check` (no part or experiment changed), browser matrices, other screen sizes, and any
check of how long a link real messaging tools accept.

## Decided here, without asking

- **A fingerprint in the share.** The brief's interface did not ask for one. It lets a student's browser refuse a
  share edited after it left the Studio, and lets the teacher's reader tell "this version" from "an earlier version of
  the same experiment". It is a check against accidents, not a lock.
- **The download appears only in shared experiments.** The results sheet is drawn by the player, which this stage may
  not change. The shared experiment's page tells the sheet it is in a shared experiment, and only then does the sheet
  show the name box and the download. In the shipped-experiment route and the Studio's preview the sheet is exactly as
  it was. (Question 3 asks Emil whether that is what he wants.)
- **The results back link.** In a shared experiment the sheet's back link reads "Back to the start" and returns to
  the 3D home page, since "Back to techniques" would lead a student into the technique list.
- **Opening a file on the home page.** Where the browser can make links, a chosen file is turned into its link and
  opened at that address, so Exit, Back and reloading behave as they do for a link. Where it cannot, the file plays
  in place and leaving it returns to the home page.
- **No 2D link on a shared experiment's page.** UI_UX_HANDOFF section 5.2 says "Open the 2D version" is always
  visible. A shared experiment has no 2D version, the brief forbids the fallback, and Emil's A1 says 2D is never
  considered, so the shared page does not show it. The 3D home page still does.

## Questions for Emil

Answered 2026-11-16, "Yes, all three": each recommendation below stands, and each is what was built, so nothing
changed. Recorded in `planning/2026-09-23_lab-studio-3d/DECISIONS.md`.

1. **When should Share tell the teacher to use the file instead of the link?** Recommended: keep the warning at
   8,000 characters for now. Today's four experiments make links of 2,490 to 6,647 characters with a 41-character
   address. Some chat tools, learning platforms and email clients cut or refuse long links, and which ones your
   students use decides the real limit; the file always works. If a class finds a link cut short, lower the number.
2. **Model answers travel inside the share.** Recommended: accept it for now. The student's browser needs them to
   check the experiment plays to the end before Start, which is how a broken share is caught. A student who opens the
   file in a text editor, or unpacks the link, can read them. Hiding them needs a server or a signed check, which is
   the same kind of decision as hosting.
3. **Results download only in shared experiments.** Recommended: keep it so. A results file means something when a
   teacher handed out the experiment and will read the file against it. Students playing a shipped experiment from the
   experiment list have Print, as before.

## For Emil to know

- **Links open only in builds with the 3D app turned on.** The whole 3D app sits behind the flag `VITE_STUDIO_3D_V1`,
  which is off unless a build turns it on. A link opens the experiment only in a build with the flag on; in any other
  build the address means nothing. This stage did not change the flag's default. So wherever a class opens links must
  serve a build with the flag on.
- **Hosting is still yours to decide.** The links in this note point at the dev server on this computer, which
  students cannot reach. Nothing was deployed.
- **A student can edit a results file.** It is made in their browser, and nothing stops them changing a mark or a
  step before handing it in. The fingerprint does not help here, because it covers the experiment, not the results.
  The teacher's reader says so. A signed or server-checked result is a different product decision.

## Follow-ups (not S13's)

- `catalogue.test.ts` fails on the shipped sulfate experiment since `bcabdc3` (above). The test reads each shipped
  experiment's parts by id from the parts library, and the sulfate experiment's specialised parts are not there. It
  probably wants the same `specialisedTechniques` path S12 gave the loaders. 3D-only test code.
