// S12 step 4, the playthrough: a script, not a person, plays "Determine Sulfate in Water" as a student would, start
// to finish, in the Studio's full player at 1536 by 864. It opens the experiment the Studio saved
// (S12_browser_build_<tag>.experiment.json) with the Studio's own "Open…", and plays it in guided mode with the step
// card's controls only: the Source and Target the card offers, Confirm, Record and the step's own buttons, the drop
// panel, and the Bench list to take items off the shelf and to read a vessel or a display. It never drags in the 3D
// view, which a person would; the step card's controls are the player's keyboard and screen-reader way through.
//
// What it types it reads off the page, as a student does: a cylinder's volume from the Bench list, a balance's
// reading from Examine, the oven's temperature from the step's own words, and the answer worked out from the
// student's own readings with the question's own formula, as on paper: the Studio's player hides its top bar, and
// with it the Notebook button (friction 6 in C3D_S12_GAPS.md). It writes a step log and screenshots to renders/.
// It draws with the computer's graphics card (Direct3D 11); the software renderer the build script uses took about
// 40 seconds a step here.
//   npx vite --host 127.0.0.1 --port 5182 --strictPort        (VITE_STUDIO_3D_V1=true)
//   node planning/2026-09-23_lab-studio-3d/evidence/S12_student_playthrough.mjs <repo> <tag>
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const repo = process.argv[2];
const tag = process.argv[3] ?? "after";
const here = fileURLToPath(new URL(".", import.meta.url));
const out = `${repo}/planning/2026-09-23_lab-studio-3d/evidence/renders`;
const require = createRequire(`${repo}/package.json`);
const { chromium } = require("playwright");

const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1536, height: 864 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
const log = (...a) => console.log(...a);
const flat = (text) => (text ?? "").replace(/\s+/g, " ").trim();
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const has = async (locator) => (await locator.count()) > 0 && (await locator.first().isVisible());
const pause = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  const path = `${out}/S12_play_${name}.jpg`;
  await page.screenshot({ path, quality: 82, timeout: 180000 });
  log(`  screenshot: renders/S12_play_${name}.jpg`);
  shots.push(`S12_play_${name}.jpg`);
};
const shots = [];
const steps = [];
const corrections = [];
const placed = [];
/** The student's own readings, as written on paper. */
const readings = {};

// ------------------------------------------------------------------ open the saved experiment and its full player
await page.goto("http://127.0.0.1:5182/#/3d/studio", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "New" }).click();
await page.getByRole("menuitem", { name: "Experiment" }).click();
await pause(800);
const inspector = page.locator(".s3d-inspector");
await inspector.getByRole("tab", { name: /^Checks/ }).click();
const saveSection = inspector.locator(".s3d-ins-sec", { has: page.locator(".s3d-ins-sec__head", { hasText: /^Save and open/ }) }).first();
const head = saveSection.locator(".s3d-ins-sec__head").first();
if ((await head.getAttribute("aria-expanded")) === "false") await head.click();
await saveSection.getByRole("button", { name: "Open…" }).click();
const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Open a file…" }).click()]);
await chooser.setFiles(`${here}S12_browser_build_${tag}.experiment.json`);
await pause(1500);
if (await has(page.getByRole("button", { name: "Close", exact: true }))) await page.getByRole("button", { name: "Close", exact: true }).click();
for (let i = 0; i < 120; i += 1) {
  const text = flat(await page.locator(".s3d-verdict").first().innerText().catch(() => ""));
  if (/Students can complete this/.test(text)) { log("verdict:", text); break; }
  await pause(500);
}
await page.getByRole("button", { name: "Preview", exact: true }).first().click();
await pause(1500);
await page.getByRole("button", { name: "Open full player" }).click();
await page.locator(".s3d-step").first().waitFor({ timeout: 120000 });
await pause(4000);
const guided = page.getByRole("button", { name: "Guided", exact: true });
if (await has(guided) && (await guided.getAttribute("aria-pressed")) !== "true") await guided.click();

// ------------------------------------------------------------------ what the student reads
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
/** The Bench list's rows on the bench: name and meta ("19 mL water sample · at the front left"). */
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
/** Takes off the shelf every item the Bench list marks "needed now", as a student does when the step asks for it. */
const placeNeeded = async () => {
  await openBenchList();
  const needed = benchList.locator(".s3d-bl-shelf__item", { has: page.locator(".s3d-bl-shelf__need") });
  let count = 0;
  while (await needed.count() && count < 6) {
    const name = flat(await needed.first().locator(".s3d-bl-row__name").innerText());
    await needed.first().click();
    placed.push(name);
    count += 1;
    await pause(700);
  }
  return count;
};
/**
 * Takes off the shelf an item the step's words name ("with the crucible tongs") that the Bench list does not mark
 * "needed now" (friction 7 in C3D_S12_GAPS.md): a student reads the step and fetches it.
 */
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
/** What a display shows, through Examine. */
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
/**
 * Lifts a seated item (the paper on the balance pan) onto open bench, as the keyboard does it: the Bench list row's
 * Move…, arrow keys with Shift (50 mm a press) toward the front of the bench, and Enter to set it down.
 */
const liftOff = async (words) => {
  await openBenchList();
  // The whole phrase, so "watch glass" finds the labelled watch glass and not the glass funnel.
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
  const now = (await benchRows()).find((entry) => entry.name === name)?.meta.split(" · ").pop();
  return `lifted ${name} off with the Bench list's Move…, Shift+arrow keys and Enter: now ${now}`;
};

// ------------------------------------------------------------------ the student's answer for a step that asks for one
const valueFor = async (label, instruction) => {
  if (/meniscus/i.test(label)) {
    const volume = await volumeIn(/cylinder/i);
    readings.volume = volume;
    return { value: String(volume), how: `read the cylinder in the Bench list: ${volume} mL` };
  }
  if (/balance display/i.test(label)) {
    const shown = await displayOf(/balance/i);
    const match = shown.match(/(-?[\d.]+)\s*g\b/);
    readings[/paper and dry solid/i.test(label) ? "combined" : /paper/i.test(label) ? "paper" : "glass"] = Number(match?.[1]);
    return { value: match?.[1], how: `read the balance in Examine: “${shown}”` };
  }
  if (/oven/i.test(label)) {
    const about = flat(await card.locator(".s3d-about").innerText().catch(() => ""));
    const match = `${instruction} ${about}`.match(/(\d+)\s*°C/);
    return { value: match?.[1], how: `the temperature the step names: ${match?.[1]} °C` };
  }
  if (/sulfate/i.test(label)) {
    const { combined, glass, paper, volume } = readings;
    const m = Number((combined - glass - paper).toFixed(4));
    const answer = ((m * 96.06) / 233.39 * 1000000) / volume;
    return { value: answer.toFixed(2), how: `from the student's own readings: ${combined} − ${glass} − ${paper} = ${m} g; ${m} × 96.06 ÷ 233.39 × 1,000,000 ÷ ${volume} = ${answer.toFixed(4)}` };
  }
  return { value: undefined, how: `no reading known for “${label}”` };
};

// ------------------------------------------------------------------ play
const SHOTS = new Map([[1, "01_start"], [12, "12_white_precipitate"], [31, "31_filtering"], [39, "39_filtrate"], [43, "43_oven"], [59, "59_answer"]]);
const started = Date.now();
let last = "", lastChange = Date.now(), lineMl;
for (let turn = 0; turn < 600; turn += 1) {
  const { done, total } = await progress();
  if (done === total && total) break;
  const n = done + 1;
  const eyebrow = flat(await card.locator(".s3d-eyebrow").first().innerText());
  const title = flat(await card.locator(".s3d-step__title").innerText());
  const instruction = flat(await card.locator(".s3d-next-action").innerText());
  let step = steps.find((entry) => entry.n === n);
  if (!step) {
    step = { n, part: eyebrow.split(" · ").slice(1, 2).join(""), title, instruction, did: [] };
    steps.push(step);
    log(`${n}. ${title}: ${instruction}`);
    if (SHOTS.has(n) && n !== 59) await shot(SHOTS.get(n));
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
    step.did.push(`correction: ${text}`);
    await correction.getByRole("button", { name: "Dismiss" }).click();
    await pause(300);
    // A press the player records as an attempt counts against the student, so the script stops rather than keep
    // pressing. A hold that is not an attempt ("Wait until the liquid has drained") is waited out.
    if (corrections.filter((entry) => entry.n === n && entry.attempt).length >= 4) { log("STOPPED: four recorded attempts at one step"); step.did.push("stopped"); break; }
    if (!attempt && /\bWait\b/.test(text)) { await pause(4000); continue; }
    // "Put the crucible tongs on the bench": fetch them, rather than press the same control again.
    const toFetch = text.match(/Put the (.+?) on the bench/i);
    if (toFetch && !step.fetchedByCorrection) {
      step.fetchedByCorrection = true;
      const fetched = await placeNamed(toFetch[1]);
      if (fetched) { step.did.push(`took ${fetched} off the shelf, as the correction said`); log(`  took ${fetched} off the shelf (the correction)`); continue; }
    }
    // "The filter paper is still on the balance": lift it off once, rather than press the same control again.
    const still = text.match(/The (.+?) is still on the /i);
    if (still && !step.lifted) {
      step.lifted = true;
      const how = await liftOff(still[1]);
      if (how) { step.did.push(how); log(`  ${how}`); continue; }
    }
  }
  if (await has(page.locator(".s3d-clock"))) { await pause(1000); continue; }

  // A step that says to lift an item off first ("Lift the paper off the pan onto the bench, then fold it"; "Take the
  // watch glass off the balance, then …").
  const lift = instruction.match(/^(?:Lift|Take) the (.+?) off /i);
  if (lift && !step.lifted) {
    step.lifted = true;
    const how = await liftOff(lift[1]);
    if (how) { step.did.push(how); log(`  ${how}`); continue; }
  }

  // The line a drop step fills to is named by the step before it ("just below the 20 mL line").
  const named = instruction.match(/([\d.]+)\s*mL line/);
  if (named) lineMl = Number(named[1]);

  const placedNow = await placeNeeded();
  if (placedNow) {
    step.did.push(`took ${placed.slice(-placedNow).join(", ")} off the shelf`);
    continue;
  }
  if (!step.fetched) {
    step.fetched = true;
    const fetched = await placeNamed(instruction);
    if (fetched) { step.did.push(`took ${fetched} off the shelf: the step names it, the Bench list does not mark it needed`); log(`  took ${fetched} off the shelf (named by the step)`); continue; }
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
    step.did.push(`${drops} drops to the ${lineMl} mL line, the level read in the Bench list`);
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
    if (n === 59) await shot(SHOTS.get(59));
  }
  const flow = card.locator(".s3d-flow");
  const primary = card.locator(".s3d-step__actions .s3d-button--primary").first();
  if (await has(primary)) {
    if (await primary.isEnabled()) {
      const control = flat(await primary.innerText());
      const ends = await has(flow) ? await flow.locator("select").evaluateAll((selects) => selects.map((s) => s.options[s.selectedIndex]?.textContent ?? "")) : [];
      step.did.push(ends.length ? `${control}: ${ends.join(" → ")}` : control);
      await primary.click();
      await pause(1200);
    } else {
      await pause(600);
    }
    continue;
  }
  await pause(600);
}
const elapsed = Date.now() - started;
const final = await progress();
log(`completed ${final.done} of ${final.total} in ${Math.round(elapsed / 1000)} s`);
await pause(3000);
await shot("99_done");
const notebookButton = await page.getByRole("button", { name: "Notebook" }).isVisible().catch(() => false);
const results = flat(await page.locator(".s3d-results").first().innerText().catch(() => ""));
log("Notebook button visible:", notebookButton);
log("results:", results.slice(0, 2000));
// Friction 6: with no Notebook button, the N key (the bench focused) is the one way to the notebook in the preview.
await page.locator(".s3d-player canvas").first().focus().catch(() => {});
await page.keyboard.press("n");
await pause(800);
const notebookSheet = page.locator("aside[aria-label='Notebook']");
const notebookByKey = await has(notebookSheet);
const notebook = notebookByKey ? flat(await notebookSheet.innerText()) : "";
log("N key opens the notebook:", notebookByKey);
log("notebook:", notebook.slice(0, 3000));
if (notebookByKey) await shot("99_notebook");
const summary = { tag, elapsedMs: elapsed, completed: final, steps, corrections, placed, readings, notebookButton, results, notebookByKey, notebook, shots, errors };
writeFileSync(`${here}S12_student_playthrough_${tag}.summary.json`, `${JSON.stringify(summary, null, 2)}\n`);
log("errors:", errors.length ? `\n${errors.join("\n")}` : "none");
await browser.close();
