// S11 step 3, the browser pass: a script, not a person, drives the Studio's own controls in a browser at 1536 by
// 864 to rebuild the shipped "Determine Water Hardness" from an empty experiment, clicking and typing where a
// teacher would. Where a control the rebuild needs is missing, it says so, counts it as friction and goes on. Then it
// saves the experiment with "Save to file", next to this script. It finds what cannot be done, not what a person
// would find unclear, and its time is a script's, not a person's.
// It opens the Studio on port 5182, not npm run dev's 5175. From the repository:
//   npx vite --host 127.0.0.1 --port 5182 --strictPort
//   node planning/2026-09-23_lab-studio-3d/evidence/S11_browser_rebuild.mjs <repo> <tag>
// The tag ("before" or "after" the fixes) names the saved files and the screenshots in renders/.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const repo = process.argv[2];
const tag = process.argv[3] ?? "before";
const here = fileURLToPath(new URL(".", import.meta.url));
const out = `${repo}/planning/2026-09-23_lab-studio-3d/evidence/renders`;
const require = createRequire(`${repo}/package.json`);
const { chromium } = require("playwright");
const worksheet = JSON.parse(readFileSync(`${repo}/public/labs-3d/documents/hard-water-demo.json`, "utf8"));

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1536, height: 864 }, acceptDownloads: true });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
const log = (...a) => console.log(...a);
const flat = (text) => text.replace(/\s+/g, " ").trim();
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const inspector = page.locator(".s3d-inspector");
const node = (instanceId) => page.locator(`.react-flow__node[data-id="part:${instanceId}"]`);

// What a teacher does, counted: each click, each field typed, each choice from a list.
let actions = 0;
const friction = [];
const missing = (what) => { friction.push(what); log(`  CANNOT: ${what}`); };
const timings = [];
let t = Date.now();
const lap = (name) => { const now = Date.now(); timings.push([name, now - t, actions]); t = now; };
const has = async (locator) => (await locator.count()) > 0;

const settledVerdict = async () => {
  let last = "", same = 0;
  for (let i = 0; i < 160; i += 1) {
    await page.waitForTimeout(500);
    const v = page.locator(".s3d-verdict").first();
    const cls = (await v.getAttribute("class")) ?? "";
    const text = (await v.innerText()).trim();
    if (!cls.includes("is-checking") && text !== "Checking…" && text === last) { same += 1; if (same >= 2) return { cls, text }; }
    else same = 0;
    last = text;
  }
  throw new Error(`The verdict never settled: ${last}`);
};
const click = async (locator, counted = true) => { await locator.click(); if (counted) actions += 1; await page.waitForTimeout(150); };
const type = async (field, value) => { await field.fill(String(value)); await field.press("Tab"); actions += 1; await page.waitForTimeout(150); };
const choose = async (selectEl, option) => { await selectEl.selectOption(option); actions += 1; await page.waitForTimeout(250); };
const fieldIn = (scope, label) => scope.locator("label.s3d-field", { has: page.locator(":scope > span", { hasText: new RegExp(`^${esc(label)}$`) }) }).locator("input, textarea, select").first();
const fill = (label, value) => type(fieldIn(inspector, label), value);
const tab = (name) => click(inspector.getByRole("tab", name === "Checks" ? { name: /^Checks/ } : { name, exact: true }));
const section = async (title) => {
  const sec = inspector.locator(".s3d-ins-sec", { has: page.locator(".s3d-ins-sec__head", { hasText: new RegExp(`^${esc(title)}`) }) }).first();
  const head = sec.locator(".s3d-ins-sec__head").first();
  if ((await head.getAttribute("aria-expanded")) === "false") await click(head);
  return sec;
};
const nodeIds = () => page.locator(".react-flow__node[data-id^='part:']").evaluateAll((els) => els.map((e) => e.getAttribute("data-id").slice(5)));
const selectPart = async (instanceId, counted = true) => {
  await click(node(instanceId).locator(".s3d-node__title"), counted);
  if ((await inspector.getByRole("tab", { name: "Selected", exact: true }).getAttribute("aria-selected")) !== "true") await click(inspector.getByRole("tab", { name: "Selected", exact: true }), counted);
  await page.waitForTimeout(250);
};
const openDetails = async (details) => { if (!(await details.evaluate((d) => d.open))) await click(details.locator("summary").first()); };

await page.goto("http://127.0.0.1:5182/#/3d/studio", { waitUntil: "networkidle" });
const started = Date.now();
t = started;
await click(page.getByRole("button", { name: "New" }));
await click(page.getByRole("menuitem", { name: "Experiment" }));
await page.waitForTimeout(800);

// ------------------------------------------------------------------ 1. about the experiment
log("1. About the experiment");
await tab("Setup");
await fill("Title", worksheet.title);
await fill("Description", worksheet.description);
await fill("Audience", worksheet.audience);
await fill("Learning goals (one per line)", worksheet.learningGoals.join("\n"));
await fill("Safety notes (one per line)", worksheet.safetyNotes.join("\n"));
lap("about");

// ------------------------------------------------------------------ 2. six parts, each with its short title
log("2. Parts");
const PARTS = [
  ["measuring", "Measure Liquid Volume", "Measure the sample"],
  ["transfer", "Transfer Liquid", "Transfer the sample"],
  ["precipitation", "Hard-Water Calcium Carbonate Precipitation", "Precipitate the calcium"],
  ["filtration", "Filter a Precipitate", "Filter the precipitate"],
  ["drying", "Dry and Weigh a Precipitate", "Dry and weigh the solid"],
  ["calculation", "Calculate Hardness", "Calculate the hardness"],
];
const id = {};
const title = {};
for (const [key, libraryTitle, short] of PARTS) {
  const before = new Set(await nodeIds());
  await click(page.locator(".s3d-library").getByRole("button", { name: `Add ${libraryTitle}`, exact: true }));
  await page.waitForTimeout(700);
  id[key] = (await nodeIds()).find((entry) => !before.has(entry));
  title[key] = short;
  await selectPart(id[key]);
  await fill("Title on the step cards", short);
  log(`  ${key}: ${id[key]} titled “${short}”`);
}
log("  verdict:", (await settledVerdict()).text);
lap("parts");

// ------------------------------------------------------------------ 3. sharing equipment with earlier parts
log("3. Sharing");
const share = async (part, job, from, fromJob = job) => {
  // The item the earlier part uses for the job, by the name the teacher reads in that part's Equipment section.
  await selectPart(id[from], false);
  const fromControl = (await section("Equipment")).locator(`[id="xjob-${id[from]}-${fromJob}"]`);
  const fromName = (await fromControl.evaluate((el) => (el.tagName === "SELECT" ? el.selectedOptions[0].textContent : el.firstChild.textContent))).split(" · ")[0].trim();
  await selectPart(id[part]);
  const sec = await section("Equipment");
  const control = sec.locator(`[id="xjob-${id[part]}-${job}"]`);
  if ((await control.evaluate((el) => el.tagName)) !== "SELECT") return missing(`share ${job} in “${title[part]}” with “${title[from]}”: the job takes one kind, so the Equipment section shows no list`);
  const options = await control.locator("option").evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
  const pick = options.find(([value, text]) => value.startsWith("item:") && text.split(" · ")[0] === fromName && text.includes(title[from]));
  if (!pick) return missing(`share ${job} in “${title[part]}” with “${title[from]}”: not among ${JSON.stringify(options.map(([, text]) => text))}`);
  await choose(control, pick[0]);
  log(`  ${title[part]} · ${job} ← ${pick[1]}`);
};
await share("precipitation", "wash-bottle-1", "transfer");
await share("filtration", "stirring-rod-1", "precipitation");
await share("filtration", "wash-bottle-1", "transfer");
await share("drying", "funnel-stand-1", "filtration");
await share("drying", "erlenmeyer-flask-250ml-1", "filtration");
await share("drying", "analytical-balance-1", "filtration");
await share("calculation", "graduated-cylinder-1", "measuring");
await share("calculation", "watch-glass-1", "drying");
await share("calculation", "filter-paper-1", "drying");
log("  verdict:", (await settledVerdict()).text);
lap("sharing");

// ------------------------------------------------------------------ 4. the starting bench
log("4. Starting bench");
/** Opens the inspector on the bench item doing a job in a part, from the part's Equipment section. */
const openItem = async (part, job) => {
  await selectPart(id[part]);
  const sec = await section("Equipment");
  const row = sec.locator(".s3d-job", { has: page.locator(`[id="xjob-${id[part]}-${job}"]`) });
  await click(row.locator(".s3d-job__thumb"));
  await page.waitForTimeout(400);
  return flat(await inspector.locator(".s3d-ins-title").first().innerText());
};
const rename = async (part, job, label) => {
  const was = await openItem(part, job);
  const name = fieldIn(inspector, "Name");
  if (!(await has(name))) return missing(`rename “${was}” (${job} in “${title[part]}”) to “${label}”: the item inspector has no name field (only the advanced raw JSON)`);
  await type(name, label);
  log(`  ${was} → ${label}`);
};
await rename("measuring", "beral-pipette-1", "Dropping pipette (sample)");
await rename("transfer", "beaker-250ml-1", "Sample beaker");

// The wash bottle starts on the bench, where the bench's plan puts it: drag it from the shelf, then let the bench place it.
const letBenchPlace = async (what) => {
  const button = inspector.getByRole("button", { name: "Let the bench place it" });
  if (!(await has(button))) return missing(`leave ${what} to the bench's plan: no control clears an item's own place while it stays on the bench (Return to shelf moves it to the shelf)`);
  await click(button);
  log(`  ${what}: left to the bench's plan`);
};
{
  const was = await openItem("transfer", "wash-bottle-1");
  await click(page.getByRole("tab", { name: "Starting bench", exact: true }));
  await page.waitForTimeout(2500);
  const chip = page.locator(".s3d-shelf-item.is-selected").first();
  const canvas = page.locator(".s3d-benchsetup canvas").first();
  if (await has(chip)) {
    const box = await canvas.boundingBox();
    await chip.dragTo(canvas, { targetPosition: { x: box.width * 0.5, y: box.height * 0.55 } });
    actions += 1;
    await page.waitForTimeout(1200);
    const location = flat(await inspector.locator(".s3d-kv").first().innerText().catch(() => ""));
    log(`  ${was} dragged onto the bench; inspector: ${location.slice(0, 120)}`);
    await click(page.getByRole("tab", { name: "Flow", exact: true }));
    await openItem("transfer", "wash-bottle-1");
    await letBenchPlace(was);
  } else missing(`put “${was}” on the bench: no shelf item to drag found`);
  if ((await page.getByRole("tab", { name: "Flow", exact: true }).getAttribute("aria-selected")) !== "true") await click(page.getByRole("tab", { name: "Flow", exact: true }));
}

// The working portion of sodium carbonate in its beaker.
{
  const was = await openItem("precipitation", "reagent-beaker-1");
  const sec = await section("Starting contents");
  await choose(fieldIn(sec, "Contents"), "solution");
  await type(fieldIn(sec, "Contents label"), "Sodium carbonate solution");
  await type(fieldIn(sec, "Volume mL"), "50");
  await choose(fieldIn(sec, "Wet state"), "wet");
  const look = fieldIn(sec, "Look");
  if (await has(look)) await choose(look, "clear-solution");
  else missing(`give “${was}” the look of a clear solution: Starting contents fills the vessel but leaves its look “empty”; only the raw JSON sets it`);
  log(`  ${was}: ${flat(await inspector.locator(".s3d-kv").first().innerText()).slice(-80)}`);
}
await rename("precipitation", "beral-pipette-1", "Dropping pipette (carbonate)");
for (const job of ["drying-oven-1", "heat-safe-pad-1", "lab-sink-1"]) {
  const was = await openItem("drying", job);
  await letBenchPlace(was);
}
log("  verdict:", (await settledVerdict()).text);
lap("bench");

// ------------------------------------------------------------------ 5. connections the Studio guessed
log("5. Connections");
for (const [key] of PARTS) {
  await selectPart(id[key]);
  const sec = inspector.locator(".s3d-ins-sec", { has: page.locator(".s3d-ins-sec__head", { hasText: /^Connections/ }) });
  if (!(await has(sec))) continue;
  const confirms = sec.getByRole("button", { name: "Confirm" });
  for (let n = await confirms.count(); n > 0; n = await confirms.count()) await click(confirms.first());
}
lap("connections");

// ------------------------------------------------------------------ 6. the "Before you start" page
log("6. Before you start");
const sheet = new Map(worksheet.setup.map((field) => [field.id, field]));
const slotField = (sec, slot) => sec.locator(".s3d-field", { has: page.locator(":scope > label .s3d-mono", { hasText: new RegExp(`^${esc(slot)}$`) }) }).first();
/** The words and limits of the last field on the page, as the worksheet has them. */
const words = async (worksheetField) => {
  const want = sheet.get(worksheetField);
  await tab("Setup");
  const sec = await section("Before you start");
  const fields = sec.locator(".s3d-setup-form > .s3d-fieldentry, .s3d-setup-form > .s3d-field");
  const last = fields.nth((await fields.count()) - 1);
  const details = last.locator("details.s3d-fieldwords");
  if (!(await has(details))) {
    const shown = flat(await last.locator("label").first().innerText());
    return missing(`give the field “${shown}” the worksheet's words and limits (“${want.label}”): the “Before you start” page edits a field's starting value only`);
  }
  await openDetails(details);
  const set = async (label, value) => { const f = fieldIn(details, label); if ((await f.inputValue()) !== String(value ?? "")) await type(f, value ?? ""); };
  await set("Name on the page", want.label);
  if (want.kind === "number") { await set("Unit", want.unit); await set("Lowest", want.min); await set("Highest", want.max); }
  await set("Help", want.help);
};
const expose = async (part, slot, worksheetField) => {
  await selectPart(id[part]);
  const sec = await section("Values");
  const tick = slotField(sec, slot).locator(".s3d-xcheck input");
  await click(tick);
  await words(worksheetField);
  log(`  ${title[part]} · ${slot} on the page`);
};
/** The field's name on the page: the worksheet's once the page can rename it, the parts library's until then. */
const workOut = async (part, slot, [fieldLabel, libraryLabel], amount) => {
  await selectPart(id[part]);
  const sec = await section("Values");
  const row = slotField(sec, slot);
  await openDetails(row.locator("details.s3d-workout"));
  const follow = row.getByLabel("The value it follows");
  const labels = await follow.locator("option").allTextContents();
  const pick = labels.find((text) => text === fieldLabel) ?? labels.find((text) => text === libraryLabel);
  await choose(follow, { label: pick });
  await type(row.getByLabel("Amount to add; a minus amount takes away"), amount);
  await click(row.getByRole("button", { name: "Apply" }));
  log(`  ${title[part]} · ${slot} worked out from “${pick}” ${amount}`);
};
const exposeBench = async () => {
  const was = await openItem("precipitation", "reagent-beaker-1");
  const sec = await section("Starting contents");
  const tick = sec.locator(".s3d-xcheck input");
  if (!(await has(tick))) return missing(`put the starting volume of “${was}” (the working portion) on the “Before you start” page: no control for a bench item's volume`);
  await click(tick);
  await words("workingPortionMl");
  log(`  ${was}: its volume on the page`);
};
await expose("measuring", "targetVolumeMl", "sampleVolumeMl");
await workOut("measuring", "pourVolumeMl", ["Sample volume", "The line the sample is measured to"], -1);
await expose("transfer", "transferObservation", "transferObservation");
await exposeBench();
await expose("precipitation", "reagentVolumeMl", "reagentVolumeMl");
await expose("precipitation", "precipitateMassG", "precipitateMassG");
await expose("precipitation", "precipitateObservation", "precipitateObservation");
await expose("precipitation", "completenessObservation", "completenessObservation");
await expose("filtration", "paperMassG", "paperMassG");
await workOut("drying", "paperMassG", ["Dry filter paper's mass", "Dry filter paper's mass"], 0);
await expose("drying", "watchGlassMassG", "watchGlassMassG");
await expose("drying", "firstDryingMinutes", "firstDryingMinutes");
lap("before you start");

// ------------------------------------------------------------------ 7. the rules checked before class
log("7. Rules");
const addRule = async (rule) => {
  await tab("Setup");
  const sec = await section("Before you start");
  const form = sec.locator("details.s3d-rule-new");
  if (!(await has(form))) return missing(`add the rule “${rule.message.slice(0, 60)}…”: the page lists rules but has no control to add one`);
  await openDetails(form);
  for (const field of rule.fields) await click(form.getByRole("checkbox", { name: sheet.get(field).label, exact: true }));
  await type(form.getByLabel("Amount added to the sum"), rule.plus ?? 0);
  const limit = form.getByLabel("What the sum must not pass");
  if (typeof rule.atMost === "number") {
    await choose(limit, { label: "A number" });
    await type(form.getByLabel("The limit"), rule.atMost);
  } else await choose(limit, { label: sheet.get(rule.atMost).label });
  await type(form.getByLabel("What the teacher reads when the values break it"), rule.message);
  await click(form.getByRole("button", { name: "Add the rule" }));
  log(`  rule added: ${rule.message.slice(0, 60)}…`);
};
for (const rule of worksheet.rules) await addRule(rule);
const verdict = await settledVerdict();
log("  verdict:", verdict.text);
lap("rules");
const elapsed = Date.now() - started;

// ------------------------------------------------------------------ screenshots and the file
log("8. Screenshots and save");
await page.locator(".react-flow__pane").click({ position: { x: 30, y: 30 } });
await tab("Selected");
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/S11_${tag}_canvas.jpg`, quality: 82, timeout: 180000 });
await tab("Checks");
await page.screenshot({ path: `${out}/S11_${tag}_verdict.jpg`, quality: 82, timeout: 180000 });
const checks = flat(await inspector.innerText());
log("  Checks tab:", checks.slice(0, 900));
await click(page.getByRole("tab", { name: "Starting bench", exact: true }));
await page.waitForTimeout(6000);
await page.screenshot({ path: `${out}/S11_${tag}_bench.jpg`, quality: 82, timeout: 180000 });
await click(page.getByRole("tab", { name: "Flow", exact: true }));
await tab("Checks");
const save = await section("Save and open");
const [download] = await Promise.all([page.waitForEvent("download"), save.getByRole("button", { name: "Save to file" }).click()]);
const file = `${here}S11_browser_rebuild_${tag}.experiment.json`;
await download.saveAs(file);
log("  saved:", download.suggestedFilename(), "→", file);

const summary = { tag, elapsedMs: elapsed, actions, timings, verdict, checks, friction, errors };
writeFileSync(`${here}S11_browser_rebuild_${tag}.summary.json`, `${JSON.stringify(summary, null, 2)}\n`);
log(`actions: ${actions}, time: ${Math.round(elapsed / 1000)} s`);
log("timings:", JSON.stringify(timings));
log(`friction (${friction.length}):\n- ${friction.join("\n- ")}`);
log("errors:", errors.length ? `\n${errors.join("\n")}` : "none");
await browser.close();
