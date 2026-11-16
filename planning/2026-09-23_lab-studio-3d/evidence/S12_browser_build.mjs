// S12 step 2, the build: a script, not a person, drives the Studio's own controls in a browser at 1536 by 864 to build
// "Determine Sulfate in Water" from an empty experiment, clicking and typing where a teacher would, from the design
// Emil approved on 2026-11-15 (C3D_S12_MILESTONE_B_EVIDENCE.md). It writes nothing but what the Studio's "Save to
// file" gives. Where a control the build needs is missing, it says so, counts it as a gap and goes on. Its helpers are
// S11's (S11_browser_rebuild.mjs); the content is this experiment's.
// It opens the Studio on port 5182, not npm run dev's 5175. From the repository:
//   npx vite --host 127.0.0.1 --port 5182 --strictPort
//   node planning/2026-09-23_lab-studio-3d/evidence/S12_browser_build.mjs <repo> <tag>
// The tag names the saved files and the screenshots in renders/.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const repo = process.argv[2];
const tag = process.argv[3] ?? "first";
const here = fileURLToPath(new URL(".", import.meta.url));
const out = `${repo}/planning/2026-09-23_lab-studio-3d/evidence/renders`;
const require = createRequire(`${repo}/package.json`);
const { chromium } = require("playwright");

// ------------------------------------------------------------------ the approved design, as a teacher would type it
const about = {
  title: "Determine Sulfate in Water",
  description: "Measure a water sample, precipitate its sulfate as barium sulfate, filter, dry and weigh the solid, and calculate the sulfate in mg/L.",
  audience: "Introductory chemistry students",
  learningGoals: [
    "Measure a liquid sample with a graduated cylinder",
    "Transfer it completely into a beaker",
    "Precipitate the sulfate completely as barium sulfate",
    "Collect the precipitate by gravity filtration",
    "Dry the precipitate and find its mass by difference",
    "Calculate the sulfate in mg/L from the barium sulfate's mass",
    "Collect barium waste instead of pouring it down the sink",
  ],
  safetyNotes: [
    "Wear eye protection.",
    "Barium chloride is toxic if swallowed and harmful if its dust is breathed in. Your teacher makes up the dilute solution; you never handle the solid. Do not eat or drink in the lab, and wash your hands when you finish.",
    "Never pour anything that held barium chloride down the sink. The filtrate, any leftover barium chloride solution and the filter paper with its solid go into the container labelled \"Barium waste\". Your teacher disposes of it as hazardous waste.",
    "Wipe up spills at once with damp paper towels and tell your teacher. The towels go into the barium waste, not the bin.",
    "The oven and the hot watch glass burn: handle the glass with crucible tongs, and let it cool on the heat-safe pad.",
  ],
};
const QUESTION = "Calculate the sulfate in the water in mg/L: the barium sulfate's mass in grams × 96.06 ÷ 233.39 × 1,000,000 ÷ the sample's volume in millilitres. (96.06 g/mol is sulfate's molar mass and 233.39 g/mol is barium sulfate's.) Enter it.";
/** Each part's wording, by the label the Wording section shows. */
const WORDING = {
  measuring: { "What is measured, named in full": "water sample" },
  precipitation: {
    "The part's title": "Sulfate Precipitation as Barium Sulfate",
    "The sample, as the steps name it": "water sample",
    "The reagent, as the steps name it": "barium chloride solution",
    "The reagent in a word": "barium chloride",
    "What the reagent takes out of the sample": "sulfate",
    "The colour of the precipitate": "white",
  },
  calculation: {
    "The step's name": "Calculate the sulfate",
    "What the student is asked to work out": QUESTION,
    "What the student reads when the answer is right": "The sulfate concentration is within tolerance.",
  },
};
/** The "Before you start" page's fields: their words and limits, and the starting value where it is not the part's. */
const SHEET = new Map(Object.entries({
  sampleVolumeMl: { label: "Sample volume", unit: "mL", min: 5, max: 25, help: "The line the student fills the 25 mL cylinder to: poured to 1 mL below it, then drop by drop.", kind: "number" },
  transferObservation: { label: "Observation after the transfer", kind: "text" },
  workingPortionMl: { label: "Barium chloride working portion", unit: "mL", min: 5, max: 150, help: "Poured from the stock into the 150 mL beaker before class.", kind: "number" },
  reagentVolumeMl: { label: "Barium chloride solution added", unit: "mL", min: 3, max: 140, help: "Added in three equal portions while stirring.", kind: "number" },
  precipitateMassG: { label: "Barium sulfate mass (the model's value)", unit: "g", min: 0.0001, max: 5, help: "The barium sulfate the sample gives. It is never shown to the student as a measurement.", kind: "number", value: 0.0121 },
  precipitateObservation: { label: "Observation after the first portion", kind: "text", value: "A white precipitate forms where the barium chloride meets the sample." },
  completenessObservation: { label: "Observation at the drop test", kind: "text" },
  paperMassG: { label: "Dry filter paper's mass", unit: "g", min: 0.1, max: 2, help: "What the balance shows for the dry 9 cm paper.", kind: "number" },
  watchGlassMassG: { label: "Empty watch glass's mass", unit: "g", min: 1, max: 100, help: "What the balance shows for the clean, dry, labelled watch glass.", kind: "number" },
  firstDryingMinutes: { label: "First drying stage", unit: "min", min: 10, max: 15, help: "Investigation 3: dry within 10 to 15 minutes; the second stage is 5 minutes.", kind: "number" },
}));
const RULES = [
  { fields: ["sampleVolumeMl", "reagentVolumeMl"], plus: 32.25, atMost: 250, message: "The sample, the reagent and the rinses must fit in the 250 mL receiving flask: lower the sample or the reagent." },
  { fields: ["reagentVolumeMl"], plus: 1, atMost: "workingPortionMl", message: "The working portion must hold the reagent added and 1 mL more for the dropping pipette." },
];
const FORMULA = {
  text: "mass × sulfateMolarMass ÷ bariumSulfateMolarMass × 1000000 ÷ volume",
  constants: [
    { name: "sulfateMolarMass", value: "96.06", label: "Molar mass of sulfate, SO4 2− (g/mol)", source: "CIAAW abridged standard atomic weights (Atomic Weights 2021): S 32.06, O 15.999; 32.06 + 4 × 15.999 = 96.056, rounded to 96.06" },
    { name: "bariumSulfateMolarMass", value: "233.39", label: "Molar mass of barium sulfate, BaSO4 (g/mol)", source: "CIAAW abridged standard atomic weights (Atomic Weights 2021): Ba 137.33; 137.33 + 96.056 = 233.386, rounded to 233.39" },
  ],
  unit: "mg/L",
  places: "2",
};

// ------------------------------------------------------------------ S11's helpers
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

let actions = 0;
const gaps = [];
const notes = [];
const missing = (what) => { gaps.push(what); log(`  CANNOT: ${what}`); };
const note = (what) => { notes.push(what); log(`  NOTE: ${what}`); };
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
  if (!(await has(sec))) return undefined;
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
await click(page.getByRole("button", { name: "New" }));
await click(page.getByRole("menuitem", { name: "Experiment" }));
await page.waitForTimeout(800);

// ------------------------------------------------------------------ 1. about the experiment
log("1. About the experiment");
await tab("Setup");
await fill("Title", about.title);
await fill("Description", about.description);
await fill("Audience", about.audience);
await fill("Learning goals (one per line)", about.learningGoals.join("\n"));
await fill("Safety notes (one per line)", about.safetyNotes.join("\n"));

// ------------------------------------------------------------------ 2. six parts from the library
log("2. Parts");
const PARTS = [
  ["measuring", "Measure the sample"],
  ["transfer", "Transfer the sample"],
  ["precipitation", "Precipitate the sulfate"],
  ["filtration", "Filter the precipitate"],
  ["drying", "Dry and weigh the solid"],
  ["calculation", "Calculate the sulfate"],
];
// What a teacher looks for in the Library: the part that does the job. The library names some parts after the one
// experiment they were made for; the script records the name it had to click.
const LIBRARY = {
  measuring: ["Measure Liquid Volume"],
  transfer: ["Transfer Liquid"],
  precipitation: ["Precipitation", "Precipitate", "Hard-Water Calcium Carbonate Precipitation"],
  filtration: ["Filter a Precipitate"],
  drying: ["Dry and Weigh a Precipitate"],
  calculation: ["Calculate", "Calculation", "Calculate Hardness"],
};
const library = page.locator(".s3d-library");
const libraryNames = await library.getByRole("button", { name: /^Add / }).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.textContent));
log("  library:", JSON.stringify(libraryNames));
const id = {};
const title = {};
for (const [key, short] of PARTS) {
  const name = LIBRARY[key].find((candidate) => libraryNames.includes(`Add ${candidate}`));
  if (name !== LIBRARY[key][0]) note(`the Library lists the ${key} part as “${name}”, after the experiment it was made for`);
  const before = new Set(await nodeIds());
  await click(library.getByRole("button", { name: `Add ${name}`, exact: true }));
  await page.waitForTimeout(700);
  id[key] = (await nodeIds()).find((entry) => !before.has(entry));
  title[key] = short;
  await selectPart(id[key]);
  await fill("Title on the step cards", short);
  log(`  ${key}: ${id[key]} titled “${short}”`);
}
log("  verdict:", (await settledVerdict()).text);

// ------------------------------------------------------------------ 3. wording
log("3. Wording");
for (const [key, words] of Object.entries(WORDING)) {
  await selectPart(id[key]);
  const sec = await section("Wording");
  if (!sec) { missing(`reword “${title[key]}”: it has no Wording section`); continue; }
  for (const [label, text] of Object.entries(words)) {
    const field = fieldIn(sec, label);
    if (!(await has(field))) { missing(`reword “${label}” in “${title[key]}”: no such word`); continue; }
    await type(field, text);
  }
  log(`  ${title[key]}: ${Object.keys(words).length} words`);
}

// ------------------------------------------------------------------ 4. materials
log("4. Materials");
/** Sets one of a part's materials by the heading the Materials section gives it. */
const material = async (key, heading, { name, kind, look }) => {
  await selectPart(id[key]);
  const sec = await section("Materials");
  if (!sec) return missing(`name ${heading} in “${title[key]}”: no Materials section`);
  const block = sec.locator(".s3d-material", { has: page.locator(".s3d-material__head", { hasText: new RegExp(`^${esc(heading)}$`, "i") }) }).first();
  if (!(await has(block))) return missing(`name ${heading} in “${title[key]}”: not among ${JSON.stringify(await sec.locator(".s3d-material__head").allTextContents())}`);
  await type(fieldIn(block, "Name"), name);
  if (kind) {
    const select = block.locator("select[id$='-kind']");
    if (await has(select)) await choose(select, kind);
  }
  if (look) await choose(block.locator("select[id$='-look']"), look);
  log(`  ${title[key]} · ${heading} → ${name}`);
};
// The same sample is named in each part that has it (S11's friction item 12 says one value cannot follow another).
await material("measuring", "What is measured", { name: "Water sample" });
await material("transfer", "What the cylinder holds", { name: "Water sample" });
await material("precipitation", "What the beaker starts with", { name: "Water sample" });
await material("precipitation", "The reagent", { name: "Barium chloride solution", kind: "solution", look: "clear-solution" });
{
  const sec = await section("Materials");
  const product = sec.locator(".s3d-material", { has: page.locator(".s3d-material__head", { hasText: /^The precipitate$/i }) });
  if (await has(product)) await material("precipitation", "The precipitate", { name: "Barium sulfate" });
  else missing(`name what the precipitation makes “Barium sulfate”: the Materials section shows it as text only (“${(flat(await sec.innerText()).match(/The precipitate:[^.]*\./) ?? ["?"])[0]}”)`);
}

// ------------------------------------------------------------------ 5. sharing equipment with earlier parts
log("5. Sharing");
const share = async (part, job, from, fromJob = job) => {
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

// The filtrate holds barium: it goes to a waste beaker, not the sink (the approved design's safety note 3).
{
  await selectPart(id.drying);
  const sec = await section("Equipment");
  const control = sec.locator(`[id="xjob-${id.drying}-lab-sink-1"]`);
  const tagName = (await has(control)) ? await control.evaluate((el) => el.tagName) : "none";
  const options = tagName === "SELECT" ? await control.locator("option").evaluateAll((os) => os.map((o) => [o.value, o.textContent])) : [];
  const waste = options.find(([value, text]) => /waste/i.test(`${value} ${text}`));
  if (waste) {
    await choose(control, waste[0]);
    log(`  ${title.drying} · the filtrate goes to ${waste[1]}`);
  } else missing(`send the filtrate to a waste beaker instead of the sink in “${title.drying}”: its job takes the sink only${options.length ? ` (${JSON.stringify(options.map(([, text]) => text))})` : ""}`);
}

// ------------------------------------------------------------------ 6. the starting bench
log("6. Starting bench");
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
  if (!(await has(name))) return missing(`rename “${was}” (${job} in “${title[part]}”) to “${label}”: the item inspector has no name field`);
  await type(name, label);
  log(`  ${was} → ${label}`);
};
await rename("measuring", "beral-pipette-1", "Dropping pipette (sample)");
await rename("transfer", "beaker-250ml-1", "Sample beaker");
const letBenchPlace = async (what) => {
  const button = inspector.getByRole("button", { name: "Let the bench place it" });
  if (!(await has(button))) return missing(`leave ${what} to the bench's plan: no control clears an item's own place while it stays on the bench`);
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
    await click(page.getByRole("tab", { name: "Flow", exact: true }));
    await openItem("transfer", "wash-bottle-1");
    await letBenchPlace(was);
  } else note(`“${was}” is already on the bench (no shelf item to drag)`);
  if ((await page.getByRole("tab", { name: "Flow", exact: true }).getAttribute("aria-selected")) !== "true") await click(page.getByRole("tab", { name: "Flow", exact: true }));
}
{
  const was = await openItem("precipitation", "reagent-beaker-1");
  const sec = await section("Starting contents");
  await choose(fieldIn(sec, "Contents"), "solution");
  await type(fieldIn(sec, "Contents label"), "Barium chloride solution");
  await type(fieldIn(sec, "Volume mL"), "50");
  await choose(fieldIn(sec, "Wet state"), "wet");
  const look = fieldIn(sec, "Look");
  if (await has(look)) await choose(look, "clear-solution");
  else missing(`give “${was}” the look of a clear solution`);
  log(`  ${was}: ${flat(await inspector.locator(".s3d-kv").first().innerText()).slice(-80)}`);
}
await rename("precipitation", "beral-pipette-1", "Dropping pipette (barium chloride)");
// The waste beaker the filtrate goes into carries the safety notes' label (gap 2, closed after C4).
if (/waste/i.test(await openItem("drying", "lab-sink-1"))) await rename("drying", "lab-sink-1", "Barium waste");
for (const job of ["drying-oven-1", "heat-safe-pad-1", "lab-sink-1"]) {
  const was = await openItem("drying", job);
  await letBenchPlace(was);
}
log("  verdict:", (await settledVerdict()).text);

// ------------------------------------------------------------------ 7. connections the Studio guessed
log("7. Connections");
for (const [key] of PARTS) {
  await selectPart(id[key]);
  const sec = inspector.locator(".s3d-ins-sec", { has: page.locator(".s3d-ins-sec__head", { hasText: /^Connections/ }) });
  if (!(await has(sec))) continue;
  const confirms = sec.getByRole("button", { name: "Confirm" });
  for (let n = await confirms.count(); n > 0; n = await confirms.count()) await click(confirms.first());
  log(`  ${title[key]}: ${flat(await sec.innerText()).slice(0, 220)}`);
}

// ------------------------------------------------------------------ 8. the formula
log("8. Formula");
{
  await selectPart(id.calculation);
  const sec = await section("Formula");
  if (!sec) missing(`type the sulfate formula in “${title.calculation}”: no Formula section`);
  else {
    const f = `#xformula-${id.calculation}`;
    await type(sec.locator(`${f}-text`), FORMULA.text);
    for (const [index, constant] of FORMULA.constants.entries()) {
      await click(sec.getByRole("button", { name: "Add a constant" }));
      await type(sec.locator(`${f}-c${index}-name`), constant.name);
      await type(sec.locator(`${f}-c${index}-value`), constant.value);
      await type(sec.locator(`${f}-c${index}-label`), constant.label);
      await type(sec.locator(`${f}-c${index}-source`), constant.source);
    }
    await type(sec.locator(`${f}-unit`), FORMULA.unit);
    await type(sec.locator(`${f}-places`), FORMULA.places);
    await click(sec.getByRole("button", { name: "Use this formula" }));
    const problem = sec.locator(".s3d-field__error");
    if (await has(problem)) missing(`use the sulfate formula: ${flat(await problem.first().innerText())}`);
    else log(`  ${flat(await sec.locator("p.s3d-small").first().innerText())}`);
  }
  const values = await section("Values");
  const valuesText = values ? flat(await values.innerText()) : "";
  if (/hardness|CaCO3/i.test(valuesText)) note(`“${title.calculation}”'s Values section still speaks of hardness: ${(valuesText.match(/[^.]*(hardness|CaCO3)[^.]*/i) ?? [""])[0].trim().slice(0, 160)}`);
}

// ------------------------------------------------------------------ 9. the "Before you start" page
log("9. Before you start");
const slotField = (sec, slot) => sec.locator(".s3d-field", { has: page.locator(":scope > label .s3d-mono", { hasText: new RegExp(`^${esc(slot)}$`) }) }).first();
const words = async (sheetField) => {
  const want = SHEET.get(sheetField);
  await tab("Setup");
  const sec = await section("Before you start");
  const fields = sec.locator(".s3d-setup-form > .s3d-fieldentry, .s3d-setup-form > .s3d-field");
  const last = fields.nth((await fields.count()) - 1);
  const details = last.locator("details.s3d-fieldwords");
  await openDetails(details);
  const set = async (label, value) => { const f = fieldIn(details, label); if ((await f.inputValue()) !== String(value ?? "")) await type(f, value ?? ""); };
  await set("Name on the page", want.label);
  if (want.kind === "number") { await set("Unit", want.unit); await set("Lowest", want.min); await set("Highest", want.max); }
  if (want.help !== undefined) await set("Help", want.help);
  if (want.value !== undefined) {
    const value = last.locator("input, textarea").first();
    await type(value, want.value);
    log(`  ${want.label} starts at ${want.value}`);
  }
};
const expose = async (part, slot, sheetField) => {
  await selectPart(id[part]);
  const sec = await section("Values");
  const tick = slotField(sec, slot).locator(".s3d-xcheck input");
  await click(tick);
  await words(sheetField);
  log(`  ${title[part]} · ${slot} on the page`);
};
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
  await click(sec.locator(".s3d-xcheck input"));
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

// ------------------------------------------------------------------ 10. the rules checked before class
log("10. Rules");
const fieldLabel = (fieldId) => SHEET.get(fieldId)?.label ?? fieldId;
for (const rule of RULES) {
  await tab("Setup");
  const sec = await section("Before you start");
  const form = sec.locator("details.s3d-rule-new");
  await openDetails(form);
  for (const field of rule.fields) await click(form.getByRole("checkbox", { name: fieldLabel(field), exact: true }));
  await type(form.getByLabel("Amount added to the sum"), rule.plus ?? 0);
  const limit = form.getByLabel("What the sum must not pass");
  if (typeof rule.atMost === "number") {
    await choose(limit, { label: "A number" });
    await type(form.getByLabel("The limit"), rule.atMost);
  } else await choose(limit, { label: fieldLabel(rule.atMost) });
  await type(form.getByLabel("What the teacher reads when the values break it"), rule.message);
  await click(form.getByRole("button", { name: "Add the rule" }));
  log(`  rule added: ${rule.message.slice(0, 60)}…`);
}
const verdict = await settledVerdict();
log("  verdict:", verdict.text);
const elapsed = Date.now() - started;

// ------------------------------------------------------------------ screenshots and the file
log("11. Screenshots and save");
await page.locator(".react-flow__pane").click({ position: { x: 30, y: 30 } });
await tab("Selected");
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/S12_${tag}_canvas.jpg`, quality: 82, timeout: 180000 });
await tab("Checks");
await page.screenshot({ path: `${out}/S12_${tag}_verdict.jpg`, quality: 82, timeout: 180000 });
const checks = flat(await inspector.innerText());
log("  Checks tab:", checks.slice(0, 1400));
await click(page.getByRole("tab", { name: "Starting bench", exact: true }));
await page.waitForTimeout(6000);
await page.screenshot({ path: `${out}/S12_${tag}_bench.jpg`, quality: 82, timeout: 180000 });
await click(page.getByRole("tab", { name: "Flow", exact: true }));
await tab("Checks");
const save = await section("Save and open");
const [download] = await Promise.all([page.waitForEvent("download"), save.getByRole("button", { name: "Save to file" }).click()]);
const file = `${here}S12_browser_build_${tag}.experiment.json`;
await download.saveAs(file);
log("  saved:", download.suggestedFilename(), "→", file);

const summary = { tag, elapsedMs: elapsed, actions, verdict, checks, gaps, notes, errors };
writeFileSync(`${here}S12_browser_build_${tag}.summary.json`, `${JSON.stringify(summary, null, 2)}\n`);
log(`actions: ${actions}, time: ${Math.round(elapsed / 1000)} s`);
log(`gaps (${gaps.length}):\n- ${gaps.join("\n- ")}`);
log(`notes (${notes.length}):\n- ${notes.join("\n- ")}`);
log("errors:", errors.length ? `\n${errors.join("\n")}` : "none");
await browser.close();
