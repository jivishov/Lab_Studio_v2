# S13 Share with students, and their results

- **Needs:** S11, and Emil's answer to B6 in `DECISIONS_FOR_EMIL.md`.
- **Seat:** B when S12 runs in A, otherwise A.
- **Runs beside:** S12, S17, S18, and S19 packs. It shares no file with any of them.
- **Stops for Emil:** yes, at the end.

## Why

The goal ends with "which can be shared with students to interact with". Today a 3D experiment can only be played if it is one of the files shipped with the app. A teacher's experiment needs a way to reach a student, and the student's work needs a way to come back. This stage builds both without a server: a file, and a link that carries the experiment inside itself.

## Read first

- `src/studio3d/routes3d.ts`, all 36 lines. `Studio3DRoute` has four views today. `parseStudio3DRoute` sends anything it does not know to the 3D home page. `studio3DFallbackHash` (line 31) is where the app goes when 3D cannot run: for a view it has no case for, that is the 2D technique list.
- `src/studio3d/Studio3DApp.tsx`: where the routes are rendered. Its `viewTitles` (line 11) is a record keyed by every view, so a new view does not type-check until it has a title there.
- `src/studio3d/player/Lab3DRoute.tsx`, `Player3D.tsx` and `panels.tsx`. The results sheet already has a Print button (`panels.tsx` near line 511).
- `src/studio3d/experiment/build.ts`, `document.ts`, `catalogue.ts`.
- `UI_UX_HANDOFF.md` section 5.14 (results) and section 3.8 (storage keys).
- `src/studio/importExport.ts` for how the original Studio reads and writes files. Read it; do not edit it.

## What to build

**The share file.** `src/studio3d/experiment/share.ts`:

```ts
export interface SharedExperiment {
  format: "lab-studio-shared-experiment";
  formatVersion: 1;
  catalogueVersion: string;      // the catalogue fingerprint the teacher built against
  document: ExperimentDocument;
}
export const packShared = (document, catalogue) => SharedExperiment;
export const readShared = (value: unknown) => { ok: true; shared } | { ok: false; message: string };
```

It carries the document, never compiled output. `readShared` treats its input as untrusted: it checks the format, the version and the shape, refuses anything else with a plain sentence, and ignores fields it does not know.

**The link.** `encodeShareLink(shared) -> string` and `decodeShareLink(hashPart) -> result`: the share file as JSON, compressed with the browser's built-in `CompressionStream` (deflate) and written as URL-safe base64 after the `#`. The part after `#` is not sent to any server, which is why the link can carry the experiment. Measure the length for the three shipped experiments and record it. Above a threshold (start with 8,000 characters and adjust from what browsers and school messaging tools accept), the interface says the link is too long to rely on and offers the file instead. If `CompressionStream` is missing, offer the file only.

**Opening one.** A new route view, for example `#/3d/open/<encoded>`, plus "Open an experiment file" on the 3D home page. Opening does, in order: decode or read, `readShared`, `buildFromDocument` with teacher authority, `checkExperiment`, then play in `Player3D`. If any step fails, the student sees one clear sentence and nothing plays. If the app's catalogue version differs from the file's, build anyway, and if the build or the check fails say that the experiment was made with another version of the app and the teacher needs to share it again.

A shared experiment never falls back to 2D. If 3D cannot run on the device, say so. That needs a deliberate edit: give the new view its own case in `studio3DFallbackHash`, or keep it away from that function altogether, so a shared experiment can never land on the 2D technique list.

The whole 3D app is behind the flag `VITE_STUDIO_3D_V1`, which is off unless a build turns it on. A share link opens the 3D app only in a build that has the flag on; in any other build the address means nothing. Do not change the flag's default here. Say this to Emil in the stop note, because it decides where a class can open a link.

**In the Studio.** A Share button, enabled only when the verdict says students can complete the experiment. It shows the link with a copy button and a download for the file. Text beside it says plainly what the link contains and that anyone with it can open the experiment.

**Results coming back.** At the end of an experiment the student can download their results: a JSON file (the experiment's id and title, the catalogue version, the student's typed name if they give one, each step's outcome, each recorded value and calculation with the mark it got, and the times) and the same on paper. For paper, use the results sheet that already exists and its Print button; do not build a second results page. Section 5.14 says what the sheet shows and that work on it is presentation only, so this stage adds the download beside Print and changes nothing about what the sheet records. Nothing is sent anywhere; the student hands the file to the teacher however the class does that. Do not record camera data, hand positions or anything not on that list.

**For the teacher.** In the Studio, "Open a student's results" reads such a file and shows it against the experiment: which steps were completed, which answers were right. One file at a time. A class view is later work.

## Steps

1. `share.ts` with `packShared`, `readShared`, the link functions and tests, including: a tampered file, a file from a newer format version, a file with an unknown part, a truncated link. Commit.
2. The open route and the home page entry. Commit.
3. The Share button in the Studio. Commit.
4. The results download, beside Print on the existing results sheet. Commit.
5. The teacher's results reader. Commit.
6. One browser look at 1536 by 864: share the intro filtration experiment from the Studio, open the link in a fresh browser profile, play a few steps, download results, open them in the Studio. Screenshots to `evidence/renders/`.
7. Evidence note `C3D_S13_SHARE_RESULTS_EVIDENCE.md` with the measured link lengths. Stop for Emil.

## Files this stage owns

`src/studio3d/experiment/share.ts`, `src/studio3d/experiment/results.ts`, `src/studio3d/routes3d.ts` (one added view), `src/studio3d/Studio3DApp.tsx` (the new view's title and its place in the render), the open route's component under `src/studio3d/player/`, the download button in `src/studio3d/player/panels.tsx`, the Share and results pieces under `src/studio3d/studio/experiment/`, `src/studio3d/styles/studio3d-studio.css` (and `studio3d.css` for the student's pages; it uses Windows line endings), tests `src/studio3d/__tests__/share.test.ts` and `results.test.ts`.

## Checks

- Type-check.
- The two new test files, each alone.
- `goldenLabs.test.ts`: unchanged.
- The 3D tests once.
- One browser look, as in step 6.

## Done means

- A teacher can turn a checked experiment into a link or a file, and a student opening it on another browser gets the same experiment, rebuilt and checked on their side.
- A broken, altered or outdated share is refused with a plain sentence.
- A student can hand results back as a file, and the teacher can read it in the Studio.
- Nothing was deployed and nothing leaves the browser.

## Do not

- Do not put compiled experiments in the share. The receiver always rebuilds from the document.
- Do not add a server, an account, an upload or a link shortener. If Emil wants hosted sharing, that is a new decision.
- Do not publish, deploy or push anything.
- Do not store student names or results anywhere but the file the student downloads.

## Known unknowns

- Real link lengths, and what the tools Emil's students use will accept. Measure and report; let Emil choose the threshold.
- Whether students open links on devices where 3D runs. S18 covers what can be measured without real devices.
- Marking integrity. A results file made in the browser can be edited by a student. Say this plainly to Emil; a signed or server-checked result is a different product decision.
