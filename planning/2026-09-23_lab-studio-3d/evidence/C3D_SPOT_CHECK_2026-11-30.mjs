// C3D spot check, 2026-11-30: Part B of OPUS_VERIFICATION_INSTRUCTIONS_2026-11-29 (the plan folder's), five looks at the
// 3D changes of 2026-11-27 and 2026-11-28 that no one had seen on screen. One Chromium page at 1536 by 864, drawn with
// the computer's graphics card (Direct3D 11), in guided mode, with the step card's controls and the Bench list only;
// the mouse is used on the 3D view for look 5 alone. It plays each part only as far as its look needs.
// The four parts are library parts, which `#/3d/technique/<id>` does not open (see `openPart`), so each is played in
// Studio 3D's full preview player from a saved S19 experiment that uses it, with the values that experiment gives it:
//   1 burette-preparation-3d  S19_acid_base_titration, "Prepare the burette": the filling funnel's two steps and where
//                             the conditioning portion leaves (M11)
//   2 ph-curve-titration-3d   S19_fruit_juice_titration, "Beverage A trial 1": the pipette pump, the 0.01 mL deliveries
//                             and the faint pink, the burette readings, and the equivalence pick, played as far as
//                             "Calculate acid concentration from the recorded curve"
//   3 weighing-3d             S19_weigh_dissolve, "Weigh the sodium carbonate": the analytical balance to 0.0001 g in
//                             Examine and in the Notebook (H5, M11)
//   4 temperature-change-3d   S19_hand_warmer, "Dissolve the magnesium sulfate, trial 1": the stirrer's two buttons and
//                             "Find the highest or lowest temperature" from the step card
//   5 (inside looks 3 and 1)  a mouse carry from the shelf holds the bench still and commits only on release; Examine's
//                             card holds its "Eye level" button and generator path (44d20fb)
// It writes a log and a summary to <outDir> and at most twelve JPEG screenshots to renders/ (SPOT_2026-11-30_*.jpg).
//   npx vite --host 127.0.0.1 --port 5182 --strictPort        (VITE_STUDIO_3D_V1=true)
//   SPOT_CHROMIUM=<an installed chrome-headless-shell.exe> //   node planning/2026-09-23_lab-studio-3d/evidence/C3D_SPOT_CHECK_2026-11-30.mjs <repo> <outDir> [looks, e.g. 1,2,3,4]
import { createRequire } from "node:module";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";

const [repo, outDir, which = "1,2,3,4"] = process.argv.slice(2);
if (!repo || !outDir) throw new Error("usage: node C3D_SPOT_CHECK_2026-11-30.mjs <repo> <outDir> [looks]");
const looks = new Set(which.split(",").map(Number));
const TAG = "2026-11-30";
const renders = `${repo}/planning/2026-09-23_lab-studio-3d/evidence/renders`;
const logFile = `${outDir}/spot-check-log-${which.replace(/,/g, "")}.txt`;
writeFileSync(logFile, "");
const require = createRequire(`${repo}/package.json`);
const { chromium } = require("playwright");

const log = (...parts) => {
  const line = parts.map((part) => (typeof part === "string" ? part : JSON.stringify(part))).join(" ");
  console.log(line);
  appendFileSync(logFile, `${line}\n`);
};
const flat = (text) => (text ?? "").replace(/\s+/g, " ").trim();
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The worktree's Playwright (1.65.1) expects Chromium build 1255, which is not installed on this computer, and nothing
// is installed for this check; SPOT_CHROMIUM names the installed headless Chromium to use instead (build 1243).
const browser = await chromium.launch({
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"],
  ...(process.env.SPOT_CHROMIUM ? { executablePath: process.env.SPOT_CHROMIUM } : {}),
});
log(`browser: ${browser.version()}${process.env.SPOT_CHROMIUM ? ` (${process.env.SPOT_CHROMIUM})` : ""}`);
const page = await browser.newPage({ viewport: { width: 1536, height: 864 } });
page.setDefaultTimeout(60000);
let lookTag = "start";
const errors = [];
page.on("pageerror", (e) => errors.push({ look: lookTag, kind: "pageerror", text: e.message }));
page.on("console", (m) => { if (m.type() === "error") errors.push({ look: lookTag, kind: "console", text: m.text() }); });
const pause = (ms) => page.waitForTimeout(ms);
const has = async (locator) => (await locator.count()) > 0 && (await locator.first().isVisible().catch(() => false));

const summary = { tag: TAG, looks: {}, shots: [], corrections: [], errors, renderer: undefined };
const saveSummary = () => writeFileSync(`${outDir}/spot-check-summary-${which.replace(/,/g, "")}.json`, `${JSON.stringify(summary, null, 2)}\n`);
let shotCount = 0;
const shot = async (name, options = {}) => {
  if (shotCount >= 12) { log(`  (screenshot ${name} not taken: twelve already)`); return undefined; }
  const file = `SPOT_${TAG}_${name}.jpg`;
  const buffer = await page.screenshot({ path: `${renders}/${file}`, type: "jpeg", quality: 82, timeout: 180000, ...options });
  shotCount += 1;
  summary.shots.push(file);
  log(`  screenshot: renders/${file}`);
  return buffer;
};

/** Frames every `every` ms, kept with the raw output in <outDir>/frames, to see what an animation does. */
const burst = async (prefix, count = 12, every = 150) => {
  mkdirSync(`${outDir}/frames`, { recursive: true });
  for (let i = 0; i < count; i += 1) {
    await page.screenshot({ path: `${outDir}/frames/${prefix}_${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 82, timeout: 60000 });
    await pause(every);
  }
  log(`  ${count} frames kept: frames/${prefix}_00 to _${String(count - 1).padStart(2, "0")}.jpg`);
};

// ------------------------------------------------------------------ the step card, the Bench list, Examine, Notebook
const card = page.locator(".s3d-step").first();
const progress = async () => {
  const label = (await card.locator(".s3d-progress").getAttribute("aria-label").catch(() => "")) ?? "";
  const match = label.match(/(\d+) of (\d+)/);
  return match ? { done: Number(match[1]), total: Number(match[2]) } : {};
};
const current = async () => {
  const eyebrow = flat(await card.locator(".s3d-eyebrow").first().textContent().catch(() => ""));
  return {
    part: eyebrow.match(/^Part \d+ of \d+ · (.+?) · Step/)?.[1] ?? "",
    n: Number(eyebrow.match(/Step (\d+) of/)?.[1]),
    title: flat(await card.locator(".s3d-step__title").innerText().catch(() => "")),
    instruction: flat(await card.locator(".s3d-next-action").innerText().catch(() => "")),
  };
};
const toastText = async () => flat(await page.locator(".s3d-toast").first().innerText().catch(() => ""));
const benchList = page.locator(".s3d-benchlist");
const benchListButton = page.getByRole("button", { name: "Bench list", exact: true });
const openBenchList = async () => { if (!(await has(benchList))) { await benchListButton.click(); await pause(400); } };
const closeBenchList = async () => { if (await has(benchList)) { await benchListButton.click(); await pause(400); } };
/** What the Bench list says: the rows on the bench (name and "contents · where") and the items on the shelf. */
const benchRows = async () => {
  await openBenchList();
  const bench = await benchList.locator(".s3d-bl-row").evaluateAll((rows) => rows.map((row) => ({
    name: row.querySelector(".s3d-bl-row__name")?.textContent?.trim() ?? "", meta: row.querySelector(".s3d-bl-row__meta")?.textContent?.trim() ?? "",
  })));
  const shelf = await benchList.locator(".s3d-bl-shelf__item").evaluateAll((items) => items.map((item) => ({
    name: item.querySelector(".s3d-bl-row__name")?.textContent?.trim() ?? "", meta: item.querySelector(".s3d-bl-row__meta")?.textContent?.trim() ?? "",
  })));
  return { bench, shelf };
};
/** Takes off the shelf every item the Bench list marks "needed now", as a student does when the step asks for it. */
const placeNeeded = async () => {
  await openBenchList();
  const needed = benchList.locator(".s3d-bl-shelf__item", { has: page.locator(".s3d-bl-shelf__need") });
  const placed = [];
  while (await needed.count() && placed.length < 6) {
    placed.push(flat(await needed.first().locator(".s3d-bl-row__name").innerText()));
    await needed.first().click();
    await pause(900);
  }
  return placed;
};
/** Takes off the shelf an item the words name, when the Bench list does not mark it needed. */
const placeNamed = async (words) => {
  await openBenchList();
  const items = benchList.locator(".s3d-bl-shelf__item");
  const names = (await items.locator(".s3d-bl-row__name").allInnerTexts()).map(flat);
  const said = words.toLowerCase();
  const name = names.find((entry) => entry.length > 3 && said.includes(entry.toLowerCase()));
  if (!name) return undefined;
  await items.filter({ has: page.locator(".s3d-bl-row__name", { hasText: new RegExp(`^${esc(name)}$`) }) }).first().click();
  await pause(900);
  return name;
};
/** Opens Examine on the bench item whose name matches, and returns the card's text and its display lines. */
const examine = async (namePattern) => {
  await openBenchList();
  const row = benchList.locator(".s3d-bl-row", { has: page.locator(".s3d-bl-row__name", { hasText: namePattern }) }).first();
  if (!(await has(row))) return undefined;
  await row.getByRole("button", { name: "Examine" }).click();
  await pause(1500);
  const box = page.locator(".s3d-examine").first();
  return {
    text: flat(await box.innerText().catch(() => "")),
    display: flat(await box.locator(".s3d-display-lines").innerText().catch(() => "")),
  };
};
const closeExamine = async () => { await page.getByRole("button", { name: "Close Examine" }).click().catch(() => {}); await pause(800); };
const notebookSheet = page.locator("aside[aria-label='Notebook']");
// The Studio's preview hides the player's top bar, and its Notebook button with it (C3D_S12_GAPS.md, friction 6);
// the player's N key opens the same sheet. The player reads that key only while its 3D view has keyboard focus
// (`Player3D.tsx` `benchFocused`), so the view is given focus first, from the keyboard side, with no mouse on it.
const openNotebook = async () => {
  if (await has(notebookSheet)) return;
  await page.locator(".s3d-player canvas").first().focus().catch(() => {});
  await page.keyboard.press("n");
  await pause(600);
};
const closeNotebook = async () => { if (await has(notebookSheet)) { await page.getByRole("button", { name: "Close the notebook" }).click(); await pause(400); } };
/** The Notebook's rows, as the page shows them: label, value. */
const notebookRows = async () => {
  await openNotebook();
  return notebookSheet.locator(".s3d-nb-row").evaluateAll((rows) => rows.map((row) => ({
    label: row.querySelector(".s3d-nb-row__label")?.textContent?.trim() ?? "", value: row.querySelector(".s3d-nb-row__value")?.textContent?.trim() ?? "",
  })));
};

// ------------------------------------------------------------------ open a part, as a teacher previews it
/**
 * `#/3d/technique/<id>` opens only a 2D-catalogue technique or a practice version (`src/studio3d/practice.ts`
 * `load3DTechnique`); the four parts these looks need are library parts, played inside an experiment, and that route
 * answers "Bundled technique not found in public index". So each part is opened the way a teacher sees it played:
 * Studio 3D, the saved S19 experiment that uses it (opened from its file), "Preview from here" on that part (the
 * automatic player does any earlier steps), "Open full player", Guided.
 */
const dialogButton = async (name) => {
  const button = page.getByRole("button", { name, exact: true });
  if (await has(button)) { await button.first().click(); await pause(800); return true; }
  return false;
};
const openPart = async (file, partTitle) => {
  await page.goto("about:blank");
  await page.goto("http://127.0.0.1:5182/#/3d/studio", { waitUntil: "networkidle" });
  await pause(1500);
  await page.getByRole("button", { name: "New", exact: true }).click();
  await page.getByRole("menuitem", { name: "Experiment" }).click();
  await pause(800);
  await dialogButton("Start a new experiment");
  const inspector = page.locator(".s3d-inspector");
  await inspector.getByRole("tab", { name: /^Checks/ }).click();
  const saveSection = inspector.locator(".s3d-ins-sec", { has: page.locator(".s3d-ins-sec__head", { hasText: /^Save and open/ }) }).first();
  const head = saveSection.locator(".s3d-ins-sec__head").first();
  if ((await head.getAttribute("aria-expanded")) === "false") await head.click();
  await saveSection.getByRole("button", { name: "Open…" }).click();
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Open a file…" }).click()]);
  await chooser.setFiles(`${repo}/planning/2026-09-23_lab-studio-3d/evidence/${file}`);
  await pause(1500);
  await dialogButton(`Open ${file}`);
  await dialogButton("Close");
  let verdict = "";
  for (let i = 0; i < 240; i += 1) {
    verdict = flat(await page.locator(".s3d-verdict").first().innerText().catch(() => ""));
    if (/Students can complete this/.test(verdict)) break;
    await pause(500);
  }
  log(`opened ${file} in Studio 3D; the Studio's verdict: ${verdict}`);
  await inspector.getByRole("tab", { name: /^Selected/ }).click();
  await pause(500);
  const outline = inspector.locator(".s3d-outline button", { has: page.locator(".s3d-outline__title", { hasText: new RegExp(`^${esc(partTitle)}$`) }) }).first();
  await outline.click();
  await pause(800);
  await inspector.getByRole("button", { name: "Preview from here" }).click();
  await pause(2000);
  const notice = flat(await page.locator(".s3d-preview__notice").first().innerText().catch(() => ""));
  if (notice) log(`  the preview says: ${notice}`);
  await page.getByRole("button", { name: "Open full player" }).click();
  await card.waitFor({ timeout: 180000 });
  await pause(5000);
  if (await has(page.locator(".s3d-fallback"))) throw new Error("the page says it cannot draw the 3D bench");
  const guided = page.locator(".s3d-tbar--preview").getByRole("button", { name: "Guided", exact: true });
  if (await has(guided) && (await guided.getAttribute("aria-pressed")) !== "true") await guided.click();
  await pause(500);
  const mode = (await guided.getAttribute("aria-pressed").catch(() => null)) === "true" ? "Guided" : "not guided";
  const eyebrow = flat(await card.locator(".s3d-eyebrow").first().textContent().catch(() => ""));
  log(`  full player open at “${eyebrow}”; mode: ${mode}`);
  if (!summary.renderer) {
    summary.renderer = await page.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2") ?? document.createElement("canvas").getContext("webgl");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl ? "WebGL, renderer hidden" : "no WebGL";
    });
    log(`  WebGL renderer: ${summary.renderer}`);
  }
  return { file, partTitle, verdict, notice, mode, eyebrow };
};

// ------------------------------------------------------------------ play with the step card, one control a turn
const corrections = summary.corrections;
/** True once the step card shows a later part than the one the look opened. */
const leftPart = (startPart, cur) => Boolean(startPart && cur.part && cur.part !== startPart);
/**
 * Plays until `stop(cur)` is true or every step is done. `answer(label, cur, input)` gives what the student types or
 * chooses; `beforeTurn(cur)` may act first (true when it did); `onPress(control, cur)` runs just after a press and may
 * take a screenshot mid-animation; `afterPress(control, cur, toast)` reads what the press did.
 */
const drive = async ({ stop, answer, beforeTurn, onPress, afterPress, onCorrection, maxTurns = 700 }) => {
  let lastKey = "", lastChange = Date.now(), lastStep = "";
  // The step card keeps a field's last value when a looping step comes round again (the pH curve's delivery and
  // decision), so a field is answered once per visit to its step, not only when it is empty.
  let visit = 0, visitId = "", answeredVisit = -1;
  const fetched = new Set();
  for (let turn = 0; turn < maxTurns; turn += 1) {
    const { done, total } = await progress();
    const cur = await current();
    const stepId = `${cur.n}|${cur.title}`;
    if (stepId !== visitId) { visitId = stepId; visit += 1; }
    if (total && done === total) { log("  every step is complete"); return { ended: "complete", cur }; }
    if (stop && await stop(cur)) return { ended: "stop", cur };
    const stepKey = `${cur.n}|${cur.title}|${done}`;
    if (stepKey !== lastStep) { lastStep = stepKey; log(`${cur.n}. ${cur.title}: ${cur.instruction}`); }
    const key = `${done}|${flat(await card.innerText().catch(() => ""))}`;
    if (key !== lastKey) { lastKey = key; lastChange = Date.now(); }
    if (Date.now() - lastChange > 90000) { log("  STALLED:", flat(await card.innerText())); return { ended: "stalled", cur }; }

    const correction = card.locator(".s3d-correction", { hasText: "What happened" });
    if (await has(correction)) {
      const text = flat(await correction.innerText()).replace(/ Dismiss$/, "");
      corrections.push({ look: lookTag, n: cur.n, title: cur.title, text });
      log(`  correction: ${text}`);
      await correction.getByRole("button", { name: "Dismiss" }).click().catch(() => {});
      await pause(300);
      answeredVisit = -1;
      if (onCorrection && (await onCorrection(text, cur)) === "stop") return { ended: "refused", cur, text };
      if (corrections.filter((entry) => entry.look === lookTag && entry.n === cur.n && entry.title === cur.title).length >= 4) {
        log("  STOPPED: four corrections at one step");
        return { ended: "refused", cur, text };
      }
      if (/\bWait\b/.test(text) && !/Recorded as an attempt/i.test(text)) { await pause(4000); continue; }
      const toFetch = text.match(/Put the (.+?) on the bench/i);
      if (toFetch) {
        const got = await placeNamed(toFetch[1]);
        if (got) { log(`  took ${got} off the shelf, as the correction said`); continue; }
      }
    }
    if (await has(page.locator(".s3d-clock"))) { await pause(1000); continue; }
    if (beforeTurn && await beforeTurn(cur)) continue;

    const placed = await placeNeeded();
    if (placed.length) { log(`  took ${placed.join(", ")} off the shelf (the Bench list marks it needed now)`); continue; }
    if (!fetched.has(stepKey)) {
      fetched.add(stepKey);
      const got = await placeNamed(cur.instruction);
      if (got) { log(`  took ${got} off the shelf (the step names it)`); continue; }
    }

    // Measuring to a line: drops until the Bench list shows the cylinder at the line, then At the line (as S12 did).
    const drop = page.locator(".s3d-drop");
    if (await has(drop)) {
      const lineMl = Number(cur.instruction.match(/(\d+(?:\.\d+)?) mL line/)?.[1]);
      let drops = 0;
      for (; drops < 80; drops += 1) {
        const row = (await benchRows()).bench.find((entry) => /cylinder/i.test(entry.name));
        const volume = Number(row?.meta.match(/([\d.]+) mL/)?.[1]);
        if (!Number.isFinite(volume) || !Number.isFinite(lineMl) || volume >= lineMl - 1e-9) break;
        if (await has(card.locator(".s3d-correction"))) break;
        await drop.getByRole("button", { name: "One drop" }).click();
        await pause(400);
      }
      await drop.getByRole("button", { name: "At the line" }).click();
      log(`  ${drops} drops, then “At the line” (${lineMl} mL line)`);
      await pause(1500);
      continue;
    }
    const holdOver = card.getByRole("button", { name: "Hold the pipette over it" });
    if (await has(holdOver)) {
      if (await holdOver.isEnabled()) { await holdOver.click(); log("  held the pipette over it"); await pause(1500); } else { await pause(600); }
      continue;
    }
    const input = card.locator("#s3d-step-input");
    if (await has(input) && (answeredVisit !== visit || !(await input.inputValue()))) {
      const label = flat(await card.locator("label[for='s3d-step-input']").innerText());
      const value = await answer?.(label, cur, input);
      if (value === undefined || value === null) { log(`  no answer for “${label}”; the look stops here`); return { ended: "no-answer", cur, label }; }
      answeredVisit = visit;
      if ((await input.evaluate((el) => el.tagName)) === "SELECT") await input.selectOption({ label: String(value) });
      else await input.fill(String(value));
      log(`  entered “${value}” for “${label}”`);
      await pause(300);
    }
    const primary = card.locator(".s3d-step__actions .s3d-button--primary").first();
    if (await has(primary)) {
      if (await primary.isEnabled()) {
        const control = flat(await primary.innerText());
        await primary.click();
        if (onPress) await onPress(control, cur);
        await pause(900);
        const toast = await toastText();
        log(`  pressed “${control}”${toast ? `; the page says: ${toast}` : ""}`);
        if (afterPress) await afterPress(control, cur, toast);
        await pause(300);
      } else {
        await pause(600);
      }
      continue;
    }
    await pause(600);
  }
  return { ended: "turns", cur: await current() };
};

/**
 * Compares two screenshots of the same view cell by cell (16 by 9 cells), in the page, so nothing is installed: the
 * mean difference of each cell's pixels, 0 to 255. A bench that slid or turned changes nearly every cell.
 */
const compareShots = (a, b) => page.evaluate(async ([first, second]) => {
  const load = async (b64) => createImageBitmap(await (await fetch(`data:image/jpeg;base64,${b64}`)).blob());
  const [x, y] = await Promise.all([load(first), load(second)]);
  const w = x.width, h = x.height;
  const pixels = (bitmap) => { const c = new OffscreenCanvas(w, h); const g = c.getContext("2d"); g.drawImage(bitmap, 0, 0); return g.getImageData(0, 0, w, h).data; };
  const p = pixels(x), q = pixels(y);
  const cols = 16, rows = 9, cells = [];
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    let sum = 0, n = 0;
    for (let yy = Math.floor((r * h) / rows); yy < Math.floor(((r + 1) * h) / rows); yy += 2) {
      for (let xx = Math.floor((c * w) / cols); xx < Math.floor(((c + 1) * w) / cols); xx += 2) {
        const i = (yy * w + xx) * 4;
        sum += (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3;
        n += 1;
      }
    }
    cells.push(Math.round((sum / n) * 10) / 10);
  }
  return { cols, rows, cells };
}, [a.toString("base64"), b.toString("base64")]);

/** Where an item sits in the 3D view: the mouse is moved over the view and the hover name read, as a student finds it. */
const findOnView = async (namePattern) => {
  const hits = [];
  for (let y = 90; y <= 820; y += 36) {
    for (let x = 40; x <= 1500; x += 44) {
      await page.mouse.move(x, y);
      const hover = page.locator(".s3d-label").first();
      const label = (await hover.count()) ? flat(await hover.textContent().catch(() => "")) : "";
      if (namePattern.test(label)) hits.push({ x, y, label });
    }
  }
  if (!hits.length) return undefined;
  const x = Math.round(hits.reduce((s, h) => s + h.x, 0) / hits.length);
  const y = Math.round(hits.reduce((s, h) => s + h.y, 0) / hits.length);
  return { x, y, label: hits[0].label, points: hits.length };
};

const runLook = async (n, name, body) => {
  lookTag = `look ${n}`;
  const started = Date.now();
  log(`\n================ Look ${n}: ${name}`);
  const record = { name };
  summary.looks[n] = record;
  try {
    await body(record);
  } catch (failure) {
    record.failure = failure instanceof Error ? failure.message : String(failure);
    log(`  LOOK ${n} FAILED: ${record.failure}`);
  }
  record.seconds = Math.round((Date.now() - started) / 1000);
  record.errors = errors.filter((entry) => entry.look === lookTag);
  log(`  look ${n} took ${record.seconds} s; page and console errors in it: ${record.errors.length}`);
  saveSummary();
};

// ------------------------------------------------------------------ look 1: Prepare a Burette
if (looks.has(1)) await runLook(1, "Prepare a Burette (burette-preparation-3d)", async (record) => {
  record.open = await openPart("S19_acid_base_titration.experiment.json", "Prepare the burette");
  const startPart = (await current()).part;
  record.steps = [];
  record.funnel = {};
  const seen = new Set();
  const funnelRow = async () => (await benchRows()).bench.filter((row) => /funnel/i.test(row.name));
  const result = await drive({
    stop: (cur) => leftPart(startPart, cur),
    beforeTurn: async (cur) => {
      if (!seen.has(cur.title)) { seen.add(cur.title); record.steps.push(cur.title); } else return false;
      if (cur.title === "Condition the burette with titrant") {
        record.funnel.afterSeat = await funnelRow();
        log(`  the Bench list after the seat: ${JSON.stringify(record.funnel.afterSeat)}`);
        record.funnel.funnelExamineAfterSeat = await examine(/^Burette filling funnel$/);
        log(`  Examine the funnel: ${record.funnel.funnelExamineAfterSeat?.text}`);
        await closeBenchList();
        await shot("1a_funnel_seated");
        await closeExamine();
      }
      if (cur.title === "Transfer rinsate to the instructor-designated waste") {
        record.funnel.afterRemove = await funnelRow();
        log(`  the Bench list after the removal: ${JSON.stringify(record.funnel.afterRemove)}`);
        record.funnel.buretteExamineAfterRemove = await examine(/^[0-9]+ mL burette$/);
        log(`  Examine the burette: ${record.funnel.buretteExamineAfterRemove?.text}`);
        await closeBenchList();
        await shot("1b_funnel_removed");
        await closeExamine();
        record.beforeDrain = await benchRows();
      }
      return false;
    },
    onPress: async (control, cur) => {
      if (cur.title === "Transfer rinsate to the instructor-designated waste") {
        await burst("look1_drain", 24, 0);
      }
    },
    afterPress: async (control, cur) => {
      if (cur.title === "Transfer rinsate to the instructor-designated waste") {
        record.afterDrainStep = (await benchRows()).bench;
        log(`  the bench after the drain step: ${JSON.stringify(record.afterDrainStep)}`);
      }
    },
  });
  record.ended = result.ended;
  record.afterDrain = await benchRows();
  log(`  the bench after the last step: ${JSON.stringify(record.afterDrain.bench)}`);
  // Look 5, Examine: the card holds its Eye level button and its generator path (the waste beaker holds liquid now).
  const waste = await examine(/waste/i);
  record.wasteExamine = waste;
  log(`  Examine the waste beaker: ${waste?.text}`);
  const box = page.locator(".s3d-examine").first();
  const measure = await box.evaluate((el) => {
    const rect = (node) => { const r = node?.getBoundingClientRect(); return r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width } : undefined; };
    const eye = [...el.querySelectorAll("button")].find((button) => /Eye level/.test(button.textContent ?? ""));
    const path = el.querySelector(".s3d-examine__prov .s3d-mono");
    const pathRight = path ? Math.max(...[...path.getClientRects()].map((r) => r.right)) : undefined;
    return { card: rect(el), eyeLevel: rect(eye), path: rect(path), pathRight, pathText: path?.textContent ?? "", cardScrollWidth: el.scrollWidth, cardClientWidth: el.clientWidth };
  }).catch((failure) => ({ failure: String(failure) }));
  record.examineFit = measure;
  log(`  Examine card measured: ${JSON.stringify(measure)}`);
  await closeBenchList();
  await shot("5c_examine_fit");
  await closeExamine();
});

// ------------------------------------------------------------------ look 2: Titrate an Acid and Record its pH Curve
if (looks.has(2)) await runLook(2, "Titrate an Acid and Record its pH Curve (ph-curve-titration-3d)", async (record) => {
  record.open = await openPart("S19_fruit_juice_titration.experiment.json", "Beverage A trial 1");
  const startPart = (await current()).part;
  const start = await benchRows();
  record.startBench = start;
  log(`  the Bench list at the start: ${JSON.stringify(start.bench)}`);
  log(`  on the shelf: ${JSON.stringify(start.shelf.map((item) => item.name))}`);
  record.pumpExamine = await examine(/^Pipette pump$/);
  log(`  Examine the pipette pump at the start: ${record.pumpExamine?.text}`);
  await closeExamine();
  const trial ={ total: 0, accepted: false, deliveries: [], refused: [], points: [], decisions: [] };
  record.trial = trial;
  record.readings = {};
  record.instructions = {};
  let pending;
  /** The last recorded row of the curve, from the Notebook: volume added, pH and colour. */
  const lastPoint = async () => {
    const rows = await notebookRows();
    await closeNotebook();
    const points = rows.map((row) => row.value.match(/([\d.]+) mL; ([\d.]+) pH; ([a-z-]+)/)).filter(Boolean)
      .map((m) => ({ volumeMl: Number(m[1]), ph: Number(m[2]), color: m[3], text: m[0] }));
    trial.points = points;
    return points.at(-1);
  };
  const result = await drive({
    stop: (cur) => /^Calculate acid concentration/.test(cur.title) || leftPart(startPart, cur),
    beforeTurn: async (cur) => {
      if (!record.instructions[cur.title]) record.instructions[cur.title] = cur.instruction;
      return false;
    },
    answer: async (label, cur, input) => {
      if (/liquid-filled tip/i.test(label)) return "No visible air bubbles";
      if (/pH meter readiness/i.test(label)) return "Teacher approved";
      if (/Instructor review/i.test(label)) return "Approve justified inference";
      if (/^Addition in mL/i.test(label)) {
        if (!record.deliveryField) {
          record.deliveryField = { label, ...(await input.evaluate((el) => ({ tag: el.tagName, type: el.getAttribute("type"), step: el.getAttribute("step"), inputMode: el.getAttribute("inputmode"), min: el.getAttribute("min"), max: el.getAttribute("max") }))) };
          log(`  the delivery field: ${JSON.stringify(record.deliveryField)}`);
        }
        const total = trial.total;
        const add = trial.accepted ? 0.3 : total + 1 <= 9 + 1e-9 ? 1 : total < 9.5 - 1e-9 ? 9.5 - total : total < 9.8 - 1e-9 ? 9.8 - total : total < 9.9 - 1e-9 ? 9.9 - total : 0.01;
        pending = Number(add.toFixed(2));
        return pending.toFixed(2);
      }
      if (/Titration decision/i.test(label)) {
        const last = await lastPoint();
        if (last) trial.total = last.volumeMl;
        log(`  the Notebook's last row: ${last?.text ?? "none"}`);
        if (!last) { log(`  the Notebook's rows could not be read as volume, pH and colour: ${JSON.stringify(await notebookRows())}`); await closeNotebook(); return null; }
        if (cur.title.startsWith("Decide whether to continue the curve")) { trial.decisions.push({ at: last, choice: "Finish curve" }); return "Finish curve"; }
        if (last?.color === "faint-pink") {
          trial.decisions.push({ at: last, choice: "Accept endpoint" });
          // The runtime accepts a faint pink only once it has lasted the teacher's 5 s (persistenceSeconds).
          await pause(6000);
          record.faintPink = { ...last };
          record.faintPink.examineFlask = await examine(/flask/i);
          log(`  Examine the flask at the faint pink: ${record.faintPink.examineFlask?.text}`);
          await closeBenchList();
          await shot("2a_faint_pink");
          await closeExamine();
          return "Accept endpoint";
        }
        if (last?.color === "overshot") { trial.decisions.push({ at: last, choice: "(stopped: overshot)" }); record.overshot = last; return null; }
        trial.decisions.push({ at: last, choice: "Continue delivery" });
        return "Continue delivery";
      }
      if (/Equivalence volume/i.test(label)) {
        const rows = await notebookRows();
        await closeNotebook();
        const endpoint = trial.points.find((point) => point.color === "faint-pink") ?? trial.points.at(-1);
        record.equivalence = {
          label,
          field: await input.evaluate((el) => ({ tag: el.tagName, type: el.getAttribute("type"), step: el.getAttribute("step"), inputMode: el.getAttribute("inputmode") })),
          notebookRows: rows,
          entered: endpoint ? endpoint.volumeMl.toFixed(2) : undefined,
        };
        log(`  the equivalence field: ${JSON.stringify(record.equivalence.field)}; entering the Notebook's endpoint volume ${record.equivalence.entered}`);
        return record.equivalence.entered;
      }
      if (/Justify/i.test(label)) {
        const before = trial.points.filter((point) => point.color === "clear").at(-1);
        const at = trial.points.find((point) => point.color === "faint-pink");
        return `The pH rose most steeply between ${before?.volumeMl ?? "?"} mL (pH ${before?.ph ?? "?"}) and ${at?.volumeMl ?? "?"} mL (pH ${at?.ph ?? "?"}), where the faint pink first lasted; the equivalence volume lies in that interval, uncertain by about one 0.01 mL addition.`;
      }
      return undefined;
    },
    afterPress: async (control, cur, toast) => {
      if (cur.title === "Deliver one student-selected titrant increment") {
        await pause(300);
        const now = await current();
        if (now.title !== cur.title) {
          trial.total = Number((trial.total + pending).toFixed(2));
          trial.deliveries.push({ addMl: pending, totalMl: trial.total, postEndpoint: trial.accepted });
        }
      }
      if (/Decide whether to continue, accept/.test(cur.title)) {
        const now = await current();
        if (now.title === "Read the final burette level") { trial.accepted = true; log(`  the endpoint was accepted at ${trial.total} mL added`); }
      }
      if (/burette (level|reading)/.test(cur.title)) {
        record.readings[cur.title] = { toast, card: flat(await card.innerText().catch(() => "")) };
        if (cur.title.startsWith("Read")) {
          // The fruit-juice experiment names it "Quantitative NaOH burette"; the clamp row ends in "clamp".
          const burette = await examine(/burette$/i);
          record.readings[cur.title].examine = burette?.text;
          log(`  Examine the burette after “${cur.title}”: ${burette?.text}`);
          await closeExamine();
        }
      }
      if (cur.title === "Select an equivalence volume from the recorded curve") record.equivalence.toast = toast;
    },
    onCorrection: async (text, cur) => {
      if (cur.title === "Deliver one student-selected titrant increment") trial.refused.push({ addMl: pending, totalBefore: trial.total, text });
      if (cur.title === "Select an equivalence volume from the recorded curve") { record.equivalence.refused = text; return "stop"; }
      return undefined;
    },
  });
  record.ended = result.ended;
  record.reached = result.cur;
  log(`  stopped at: ${result.cur.n}. ${result.cur.title} (${result.ended})`);
  if (result.ended === "stop") {
    const calcLabel = flat(await card.locator("label[for='s3d-step-input']").innerText().catch(() => ""));
    record.calculationField = calcLabel;
  }
  record.finalNotebook = await notebookRows();
  log(`  the Notebook at the end: ${JSON.stringify(record.finalNotebook)}`);
  await shot("2b_notebook");
  await closeNotebook();
  log(`  deliveries: ${JSON.stringify(trial.deliveries)}`);
  log(`  refused deliveries: ${JSON.stringify(trial.refused)}`);
});

// ------------------------------------------------------------------ look 3: Weigh a Solid, with look 5's mouse carry
if (looks.has(3)) await runLook(3, "Weigh a Solid (weighing-3d), and look 5's mouse carry", async (record) => {
  record.open = await openPart("S19_weigh_dissolve.experiment.json", "Weigh the sodium carbonate");
  const startPart = (await current()).part;
  await closeBenchList();
  // Look 5: press on the balance on the shelf, carry it over the bench, compare, then let go.
  const carry = {};
  record.carry = carry;
  carry.before = await progress();
  // Attempt 1 dragged inside Auto view's close-up of the side station, where the page counts the pointer as over the
  // shelf ("Release to put it back", `useBenchCarry.ts` `engine.overShelf`). The dock's Reset view shows the bench.
  await page.getByRole("button", { name: /Reset view/ }).first().click().catch(() => {});
  await pause(2500);
  const found = await findOnView(/balance/i);
  carry.found = found;
  log(`  the balance on the view: ${JSON.stringify(found)}`);
  if (found) {
    await page.mouse.move(1500, 840);
    await pause(1500);
    const first = await shot("5a_before_press");
    await page.mouse.move(found.x, found.y);
    await pause(300);
    await page.mouse.down();
    // Held, the pointer goes to points on the open bench in turn until the page offers to set the balance down there.
    const callout = async () => flat(await page.locator(".s3d-callout").first().innerText().catch(() => ""));
    const candidates = [{ x: 700, y: 600 }, { x: 520, y: 620 }, { x: 880, y: 600 }, { x: 700, y: 520 }, { x: 400, y: 560 }, { x: 1000, y: 560 }, { x: 600, y: 660 }];
    let from = { x: found.x, y: found.y };
    carry.tried = [];
    for (const target of candidates) {
      for (let i = 1; i <= 20; i += 1) {
        await page.mouse.move(from.x + ((target.x - from.x) * i) / 20, from.y + ((target.y - from.y) * i) / 20);
        await pause(40);
      }
      from = target;
      await pause(800);
      const said = await callout();
      carry.tried.push({ ...target, callout: said });
      if (/Release to (place|set down)/.test(said)) break;
    }
    carry.target = from;
    log(`  points tried while held: ${JSON.stringify(carry.tried)}`);
    await pause(700);
    carry.duringProgress = await progress();
    carry.callout = flat(await page.locator(".s3d-callout").first().innerText().catch(() => ""));
    carry.carryingClass = await page.locator(".s3d-player").first().evaluate((el) => el.classList.contains("is-carrying"));
    const second = await shot("5b_during_drag");
    if (first && second) carry.compare = await compareShots(first, second);
    log(`  during the drag: progress ${JSON.stringify(carry.duringProgress)}, callout “${carry.callout}”, carrying ${carry.carryingClass}`);
    log(`  cell differences (16 by 9, 0-255): ${JSON.stringify(carry.compare?.cells)}`);
    await page.mouse.up();
    await pause(2500);
    carry.afterProgress = await progress();
    carry.afterToast = await toastText();
    carry.afterRows = await benchRows();
    log(`  after letting go: progress ${JSON.stringify(carry.afterProgress)}; the page says: ${carry.afterToast}`);
    log(`  the Bench list: ${JSON.stringify(carry.afterRows.bench)}`);
  }
  // The rest of Weigh a Solid, from the step card.
  record.readings = {};
  const result = await drive({
    stop: (cur) => leftPart(startPart, cur),
    answer: async (label) => {
      if (/Balance display/i.test(label)) {
        const seen = await examine(/balance/i);
        await closeExamine();
        record.readings.examine = seen;
        log(`  Examine the balance: ${seen?.text}`);
        const match = seen?.display.match(/(-?\d+\.\d+)\s*g\b/);
        record.readings.entered = match?.[1];
        return match?.[1];
      }
      return undefined;
    },
  });
  record.ended = result.ended;
  record.notebook = await notebookRows();
  log(`  the Notebook: ${JSON.stringify(record.notebook)}`);
  await closeNotebook();
  const seen = await examine(/balance/i);
  record.readings.examineAtEnd = seen;
  log(`  Examine the balance at the end: ${seen?.text}`);
  await closeBenchList();
  await openNotebook();
  await shot("3_balance_and_notebook");
  await closeNotebook();
  await closeExamine();
});

// ------------------------------------------------------------------ look 4: Measure a Temperature Change on Dissolving
if (looks.has(4)) await runLook(4, "Measure a Temperature Change on Dissolving (temperature-change-3d)", async (record) => {
  record.open = await openPart("S19_hand_warmer.experiment.json", "Dissolve the magnesium sulfate, trial 1");
  const startPart = (await current()).part;
  record.controls = [];
  record.readings = {};
  const probe = async () => {
    const seen = await examine(/thermometer|probe/i);
    await closeExamine();
    return seen;
  };
  const result = await drive({
    // It stops once "Switch the stirrer off" is done, or the card has moved to a later part.
    stop: (cur) => Boolean(record.stirrerOffDone) || leftPart(startPart, cur),
    beforeTurn: async () => {
      const primary = card.locator(".s3d-step__actions .s3d-button--primary").first();
      const label = (await has(primary)) ? flat(await primary.innerText()) : "";
      if (/stirrer on/i.test(label) && !record.stirOnShot) {
        record.stirOnShot = true;
        await closeBenchList();
        await shot("4a_stirrer_on_button");
      }
      if (/stirrer off/i.test(label) && !record.stirOffShot) {
        record.stirOffShot = true;
        await closeBenchList();
        await shot("4b_stirrer_off_button");
      }
      return false;
    },
    answer: async (label) => {
      if (/temperature/i.test(label)) {
        const seen = await probe();
        record.readings[label] = { examine: seen };
        log(`  Examine the probe: ${seen?.text}`);
        const values = [...(seen?.display ?? "").matchAll(/(-?\d+\.\d)\s*°C/g)].map((m) => Number(m[1]));
        // The highest or lowest is what the "Find the highest or lowest temperature" step reported, when it says.
        const found = [...(record.extremeToast ?? "").matchAll(/(-?\d+\.\d)\s*°C/g)].map((m) => Number(m[1]));
        const value = /highest or lowest/i.test(label) ? (found.length ? found.at(-1) : Math.max(...values)) : values[0];
        record.readings[label].entered = value;
        return Number.isFinite(value) ? value.toFixed(1) : undefined;
      }
      return undefined;
    },
    afterPress: async (control, cur, toast) => {
      const now = await current();
      const completed = now.title !== cur.title || now.n !== cur.n;
      record.controls.push({ step: cur.title, control, completed, toast });
      if (/^Find the highest or lowest/.test(cur.title)) record.extremeToast = toast;
      if (/stirrer off/i.test(control) && completed) record.stirrerOffDone = true;
    },
  });
  record.ended = result.ended;
  record.reached = result.cur;
  log(`  stopped at: ${result.cur.n}. ${result.cur.title} (${result.ended})`);
  record.notebook = await notebookRows();
  log(`  the Notebook: ${JSON.stringify(record.notebook)}`);
  await closeNotebook();
});

log(`\nscreenshots: ${summary.shots.length}; page and console errors: ${errors.length}`);
for (const entry of errors) log(`  ${entry.look} ${entry.kind}: ${entry.text}`);
saveSummary();
await browser.close();
