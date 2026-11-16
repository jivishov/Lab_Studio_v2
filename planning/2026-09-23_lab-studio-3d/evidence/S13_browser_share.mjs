// S13 step 6, the browser look at 1536 by 864: a teacher shares "Precipitate and Filter Calcium Carbonate" (the
// intro filtration example) from the Studio as a link and a file; a student opens the link in a new, empty browser
// context (its own storage, nothing shared with the teacher's), plays it to the end with the step card's controls,
// types a name on the results sheet and downloads the results file; the teacher opens that file in the Studio with
// More → "Open a student’s results…". It writes screenshots to renders/S13_*.jpg, the shared file and the results
// file beside this script, and a summary JSON.
//
// The student plays as S12_student_playthrough.mjs does: guided mode, the step card's own buttons, the drop panel,
// and the Bench list to take items off the shelf and to read a vessel or a display. It never drags in the 3D view.
// What it types it reads off the page. It draws with the computer's graphics card (Direct3D 11).
//   npx vite --host 127.0.0.1 --port 5182 --strictPort        (VITE_STUDIO_3D_V1=true)
//   node planning/2026-09-23_lab-studio-3d/evidence/S13_browser_share.mjs <repo> <tag>
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const repo = process.argv[2];
const tag = process.argv[3] ?? "after";
const here = fileURLToPath(new URL(".", import.meta.url));
const out = `${repo}/planning/2026-09-23_lab-studio-3d/evidence/renders`;
const require = createRequire(`${repo}/package.json`);
const { chromium } = require("playwright");
const BASE = "http://127.0.0.1:5182/";
const EXAMPLE = "Precipitate and Filter Calcium Carbonate";
const STUDENT = "Test Student";

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const errors = [];
const shots = [];
const log = (...a) => console.log(...a);
const flat = (text) => (text ?? "").replace(/\s+/g, " ").trim();
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = async (locator) => (await locator.count()) > 0 && (await locator.first().isVisible());
/** A new, empty browser context: its own cookies, storage and downloads, as a separate browser profile has. */
const newPage = async (who) => {
  const context = await browser.newContext({ viewport: { width: 1536, height: 864 }, acceptDownloads: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${who} pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${who} console: ${m.text()}`); });
  return page;
};
const shot = async (page, name) => {
  await page.screenshot({ path: `${out}/S13_${name}.jpg`, quality: 82, timeout: 180000 });
  log(`  screenshot: renders/S13_${name}.jpg`);
  shots.push(`S13_${name}.jpg`);
};
const download = async (page, click, path) => {
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), click()]);
  await file.saveAs(path);
  return file.suggestedFilename();
};
const summary = { tag, shots, errors };

// ------------------------------------------------------------------ the teacher: the 3D home, then the Studio
const teacher = await newPage("teacher");
await teacher.goto(`${BASE}#/3d`, { waitUntil: "networkidle" });
await teacher.waitForTimeout(800);
summary.home = flat(await teacher.locator("main").first().innerText().catch(() => ""));
log("home:", summary.home);
await shot(teacher, "01_home");

await teacher.goto(`${BASE}#/3d/studio`, { waitUntil: "networkidle" });
await teacher.getByRole("button", { name: "New" }).click();
await teacher.getByRole("menuitem", { name: "Experiment" }).click();
await teacher.waitForTimeout(800);
const inspector = teacher.locator(".s3d-inspector");
await inspector.getByRole("tab", { name: /^Checks/ }).click();
const saveSection = inspector.locator(".s3d-ins-sec", { has: teacher.locator(".s3d-ins-sec__head", { hasText: /^Save and open/ }) }).first();
const head = saveSection.locator(".s3d-ins-sec__head").first();
if ((await head.getAttribute("aria-expanded")) === "false") await head.click();
const shareButton = teacher.getByRole("button", { name: "Share", exact: true });
summary.shareBeforeOpening = { enabled: await shareButton.isEnabled(), title: await shareButton.getAttribute("title") };
log("Share before an experiment is checked:", summary.shareBeforeOpening);
await saveSection.getByRole("button", { name: "Open…", exact: true }).click();
await teacher.locator(".s3d-open-example", { hasText: EXAMPLE }).first().click();
await teacher.waitForTimeout(1500);
if (await has(teacher.getByRole("button", { name: "Close", exact: true }))) await teacher.getByRole("button", { name: "Close", exact: true }).click();
for (let i = 0; i < 240; i += 1) {
  const text = flat(await teacher.locator(".s3d-verdict").first().innerText().catch(() => ""));
  if (/Students can complete this/.test(text) && await shareButton.isEnabled()) { summary.verdict = text; break; }
  await teacher.waitForTimeout(500);
}
log("verdict:", summary.verdict ?? "never settled");
await shot(teacher, "02_studio_checked");

// ------------------------------------------------------------------ Share: the link and the file
await shareButton.click();
const linkBox = teacher.getByRole("textbox", { name: "Link to the experiment" });
await linkBox.waitFor({ timeout: 30000 });
const link = await linkBox.inputValue();
summary.link = { length: link.length, start: link.slice(0, 60) };
summary.shareDialog = flat(await teacher.locator(".s3d-sdialog").first().innerText().catch(() => ""));
log("link:", summary.link);
await teacher.getByRole("button", { name: "Copy link" }).click();
await teacher.waitForTimeout(500);
summary.copied = flat(await teacher.locator(".s3d-share__row [role=status]").first().innerText().catch(() => ""));
log("after Copy link:", summary.copied);
await shot(teacher, "03_share_dialog");
const sharedPath = `${here}S13_browser_shared_${tag}.shared-experiment.json`;
summary.sharedFile = await download(teacher, () => teacher.getByRole("button", { name: "Download the file" }).click(), sharedPath);
const sharedText = readFileSync(sharedPath, "utf8");
summary.sharedFileLength = sharedText.length;
summary.sharedFormat = JSON.parse(sharedText).format;
log("shared file:", summary.sharedFile, sharedText.length, "characters");
await teacher.getByRole("button", { name: "Close", exact: true }).first().click();

// ------------------------------------------------------------------ the student: the link, in a new, empty context
const page = await newPage("student");
await page.goto(link, { waitUntil: "networkidle" });
const start = page.getByRole("button", { name: "Start", exact: true });
await start.waitFor({ timeout: 60000 });
summary.intro = flat(await page.locator(".s3d-gate").first().innerText());
log("intro:", summary.intro.slice(0, 600));
await shot(page, "04_student_intro");
await start.click();
await page.locator(".s3d-step").first().waitFor({ timeout: 120000 });
await page.waitForTimeout(4000);
const guided = page.getByRole("button", { name: "Guided", exact: true });
if (await has(guided) && (await guided.getAttribute("aria-pressed")) !== "true") await guided.click();
await shot(page, "05_student_bench");

// ------------------------------------------------------------------ the student plays, as S12's script does
const pause = (ms) => page.waitForTimeout(ms);
const card = page.locator(".s3d-step").first();
const progress = async () => {
  const label = (await card.locator(".s3d-progress").getAttribute("aria-label").catch(() => "")) ?? "";
  const [done, total] = (label.match(/(\d+) of (\d+)/) ?? []).slice(1).map(Number);
  return { done, total };
};
const benchList = page.locator(".s3d-benchlist");
const openBenchList = async () => {
  if (!(await has(benchList))) { await page.getByRole("button", { name: "Bench list", exact: true }).click(); await pause(300); }
};
const benchRows = async () => {
  await openBenchList();
  return benchList.locator(".s3d-bl-row").evaluateAll((rows) => rows.map((row) => ({
    name: row.querySelector(".s3d-bl-row__name")?.textContent ?? "", meta: row.querySelector(".s3d-bl-row__meta")?.textContent ?? "",
  })));
};
const volumeIn = async (namePattern) => {
  const row = (await benchRows()).find((entry) => namePattern.test(entry.name));
  const match = row?.meta.match(/([\d.]+) mL/);
  return match ? Number(match[1]) : undefined;
};
const placed = [];
const placeNeeded = async () => {
  await openBenchList();
  const needed = benchList.locator(".s3d-bl-shelf__item", { has: page.locator(".s3d-bl-shelf__need") });
  let count = 0;
  while (await needed.count() && count < 6) {
    placed.push(flat(await needed.first().locator(".s3d-bl-row__name").innerText()));
    await needed.first().click();
    count += 1;
    await pause(700);
  }
  return count;
};
const placeNamed = async (instruction) => {
  await openBenchList();
  const items = benchList.locator(".s3d-bl-shelf__item");
  const names = await items.locator(".s3d-bl-row__name").allInnerTexts();
  const said = instruction.toLowerCase();
  const name = names.map(flat).find((entry) => entry.length > 3 && said.includes(entry.toLowerCase()));
  if (!name) return undefined;
  await items.filter({ has: page.locator(".s3d-bl-row__name", { hasText: new RegExp(`^${esc(name)}$`) }) }).first().click();
  placed.push(name);
  await pause(700);
  return name;
};
const displayOf = async (namePattern) => {
  await openBenchList();
  const row = benchList.locator(".s3d-bl-row", { has: page.locator(".s3d-bl-row__name", { hasText: namePattern }) }).first();
  await row.getByRole("button", { name: "Examine" }).click();
  await pause(800);
  const lines = flat(await page.locator(".s3d-examine .s3d-display-lines").innerText().catch(() => ""));
  await page.getByRole("button", { name: "Close Examine" }).click().catch(() => {});
  await pause(300);
  return lines;
};
const liftOff = async (words) => {
  await openBenchList();
  const seatedRows = benchList.locator(".s3d-bl-row", { has: page.locator(".s3d-bl-row__meta", { hasText: /· seated$/ }) })
    .filter({ has: page.locator(".s3d-bl-row__name", { hasText: new RegExp(esc(words.trim()), "i") }) });
  if (!(await seatedRows.count())) return undefined;
  const name = flat(await seatedRows.first().locator(".s3d-bl-row__name").innerText());
  for (const [key, presses] of [["Shift+ArrowDown", 5], ["Shift+ArrowLeft", 6]]) {
    const row = benchList.locator(".s3d-bl-row", { has: page.locator(".s3d-bl-row__name", { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
    if (!/· seated$/.test(flat(await row.locator(".s3d-bl-row__meta").innerText()))) break;
    await row.getByRole("button", { name: "Move…" }).click();
    await pause(500);
    for (let i = 0; i < presses; i += 1) { await page.keyboard.press(key); await pause(120); }
    await page.keyboard.press("Enter");
    await pause(1500);
  }
  return `lifted ${name} off`;
};
const readings = {};
/** The student's answer for a step that asks for one, read off the page. */
const valueFor = async (label, instruction) => {
  if (/meniscus/i.test(label)) {
    const volume = await volumeIn(/cylinder/i);
    return { value: String(volume), how: `the cylinder in the Bench list: ${volume} mL` };
  }
  if (/balance display/i.test(label)) {
    const shown = await displayOf(/balance/i);
    const match = shown.match(/(-?[\d.]+)\s*g\b/);
    readings[/dry|solid|precipitate/i.test(label) ? "combined" : "paper"] = Number(match?.[1]);
    return { value: match?.[1], how: `the balance in Examine: “${shown}”` };
  }
  if (/oven/i.test(label)) {
    const about = flat(await card.locator(".s3d-about").innerText().catch(() => ""));
    const match = `${instruction} ${about}`.match(/(\d+)\s*°C/);
    return { value: match?.[1], how: `the temperature the step names: ${match?.[1]} °C` };
  }
  if (/observ/i.test(label)) return { value: "The sample is clear and colourless, and none was spilled.", how: "what the student saw" };
  return { value: undefined, how: `no reading known for “${label}”` };
};

const steps = [];
const corrections = [];
const started = Date.now();
let last = "", lastChange = Date.now(), lineMl;
for (let turn = 0; turn < 600; turn += 1) {
  const { done, total } = await progress();
  if (done === total && total) break;
  const n = done + 1;
  const title = flat(await card.locator(".s3d-step__title").innerText());
  const instruction = flat(await card.locator(".s3d-next-action").innerText());
  let step = steps.find((entry) => entry.n === n);
  if (!step) {
    step = { n, title, instruction, did: [] };
    steps.push(step);
    log(`${n}/${total}. ${title}: ${instruction}`);
    if (n === 8) await shot(page, "06_student_midway");
  }
  const key = `${done}|${flat(await card.innerText())}`;
  if (key !== last) { last = key; lastChange = Date.now(); }
  if (Date.now() - lastChange > 90000) { log("STALLED:", flat(await card.innerText())); step.did.push("stalled"); break; }

  const correction = card.locator(".s3d-correction", { hasText: "What happened" });
  if (await has(correction)) {
    const text = flat(await correction.innerText()).replace(/ Dismiss$/, "");
    const attempt = /Recorded as an attempt/i.test(text);
    corrections.push({ n, title, text, attempt });
    log(`  correction: ${text}`);
    await correction.getByRole("button", { name: "Dismiss" }).click();
    await pause(300);
    if (corrections.filter((entry) => entry.n === n && entry.attempt).length >= 4) { log("STOPPED: four recorded attempts at one step"); break; }
    if (!attempt && /\bWait\b/.test(text)) { await pause(4000); continue; }
    const toFetch = text.match(/Put the (.+?) on the bench/i);
    if (toFetch && !step.fetchedByCorrection) {
      step.fetchedByCorrection = true;
      const fetched = await placeNamed(toFetch[1]);
      if (fetched) { step.did.push(`took ${fetched} off the shelf, as the correction said`); continue; }
    }
    const still = text.match(/The (.+?) is still on the /i);
    if (still && !step.lifted) {
      step.lifted = true;
      const how = await liftOff(still[1]);
      if (how) { step.did.push(how); continue; }
    }
  }
  if (await has(page.locator(".s3d-clock"))) { await pause(1000); continue; }
  const lift = instruction.match(/^(?:Lift|Take) the (.+?) off /i);
  if (lift && !step.lifted) {
    step.lifted = true;
    const how = await liftOff(lift[1]);
    if (how) { step.did.push(how); continue; }
  }
  const named = instruction.match(/([\d.]+)\s*mL line/);
  if (named) lineMl = Number(named[1]);
  const placedNow = await placeNeeded();
  if (placedNow) { step.did.push(`took ${placed.slice(-placedNow).join(", ")} off the shelf`); continue; }
  if (!step.fetched) {
    step.fetched = true;
    const fetched = await placeNamed(instruction);
    if (fetched) { step.did.push(`took ${fetched} off the shelf (named by the step)`); continue; }
  }
  const drop = page.locator(".s3d-drop");
  if (await has(drop)) {
    let drops = 0;
    for (; drops < 60; drops += 1) {
      const volume = await volumeIn(/cylinder/i);
      if (volume === undefined || !lineMl || volume >= lineMl - 1e-9) break;
      if (await has(correction)) break;
      await drop.getByRole("button", { name: "One drop" }).click();
      await pause(400);
    }
    step.did.push(`${drops} drops to the ${lineMl} mL line`);
    await drop.getByRole("button", { name: "At the line" }).click();
    await pause(1200);
    continue;
  }
  const holdOver = card.getByRole("button", { name: "Hold the pipette over it" });
  if (await has(holdOver)) {
    if (await holdOver.isEnabled()) { await holdOver.click(); step.did.push("held the pipette over it"); await pause(1500); }
    else { await pause(600); }
    continue;
  }
  const input = card.locator("#s3d-step-input");
  if (await has(input) && !(await input.inputValue())) {
    const label = flat(await card.locator("label[for='s3d-step-input']").innerText());
    const { value, how } = await valueFor(label, instruction);
    step.did.push(`typed ${value} for “${label}” (${how})`);
    log(`  typed ${value} (${how})`);
    if (value !== undefined) await input.fill(value);
    await pause(300);
  }
  const primary = card.locator(".s3d-step__actions .s3d-button--primary").first();
  if (await has(primary)) {
    if (await primary.isEnabled()) {
      step.did.push(flat(await primary.innerText()));
      await primary.click();
      await pause(1200);
    } else {
      await pause(600);
    }
    continue;
  }
  await pause(600);
}
const final = await progress();
summary.play = { elapsedMs: Date.now() - started, completed: final, steps, corrections, placed };
log(`completed ${final.done} of ${final.total} in ${Math.round(summary.play.elapsedMs / 1000)} s`);

// ------------------------------------------------------------------ the results sheet: a name, and the download
const sheet = page.locator(".s3d-results").first();
await sheet.waitFor({ timeout: 30000 }).catch(() => {});
let resultsPath;
if (await has(sheet)) {
  await pause(1500);
  const nameBox = sheet.getByRole("textbox", { name: /Your name/ });
  summary.nameField = await has(nameBox);
  if (summary.nameField) await nameBox.fill(STUDENT);
  summary.sheetActions = await sheet.locator("a, button").evaluateAll((els) => els.map((el) => (el.textContent ?? "").replace(/\s+/g, " ").trim()).filter(Boolean));
  log("results sheet controls:", summary.sheetActions);
  resultsPath = `${here}S13_browser_results_${tag}.json`;
  summary.resultsFile = await download(page, () => sheet.getByRole("button", { name: "Download results" }).click(), resultsPath);
  await pause(500);
  summary.sheetAfterDownload = flat(await sheet.innerText()).slice(0, 1500);
  const results = JSON.parse(readFileSync(resultsPath, "utf8"));
  summary.resultsRead = {
    format: results.format, studentName: results.studentName, mode: results.mode, experiment: results.experiment,
    steps: results.steps.length, completed: results.steps.filter((s) => s.completed).length,
    measurements: results.measurements.length, calculations: results.calculations.map((c) => `${c.label}: ${c.mark}`),
    notebook: results.notebook.length, keys: Object.keys(results),
  };
  log("results file:", summary.resultsFile, summary.resultsRead);
  await shot(page, "07_results_sheet");
} else {
  summary.sheet = "the results sheet did not appear";
  log("NO RESULTS SHEET");
  await shot(page, "07_no_results_sheet");
}

// ------------------------------------------------------------------ the teacher opens the results in the Studio
if (resultsPath) {
  await teacher.getByRole("button", { name: "More" }).click();
  await teacher.getByRole("menuitem", { name: "Open a student’s results…" }).click();
  const [chooser] = await Promise.all([teacher.waitForEvent("filechooser"), teacher.getByRole("button", { name: "Open a results file…" }).click()]);
  await chooser.setFiles(resultsPath);
  await teacher.waitForTimeout(1000);
  summary.reader = flat(await teacher.locator(".s3d-sdialog").first().innerText()).slice(0, 3000);
  log("results reader:", summary.reader.slice(0, 900));
  await shot(teacher, "08_results_reader");
  // A file that is not a results file, read the same way: the shared experiment the teacher just downloaded.
  const [again] = await Promise.all([teacher.waitForEvent("filechooser"), teacher.getByRole("button", { name: "Open another results file…" }).click()]);
  await again.setFiles(sharedPath);
  await teacher.waitForTimeout(800);
  summary.readerRefusal = flat(await teacher.locator(".s3d-sdialog .s3d-diag.is-fail").first().innerText().catch(() => ""));
  log("reading the shared file as results:", summary.readerRefusal);
}

writeFileSync(`${here}S13_browser_share_${tag}.summary.json`, `${JSON.stringify(summary, null, 2)}\n`);
log("errors:", errors.length ? `\n${errors.join("\n")}` : "none");
await browser.close();
