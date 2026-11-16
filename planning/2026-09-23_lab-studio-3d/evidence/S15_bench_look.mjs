// S15 bench look, pass 2: zoom onto the shelf, take the six vessels onto the bench, carry the 125 mL flask.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const [repo, linkFile, outDir] = process.argv.slice(2);
const require = createRequire(`${repo}/package.json`);
const { chromium } = require("playwright");
const browser = await chromium.launch({ args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1536, height: 864 } });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
const flat = (t) => (t ?? "").replace(/\s+/g, " ").trim();
const esc = (t) => t; // the names used here hold no regular-expression characters
const pause = (ms) => page.waitForTimeout(ms);
const has = async (l) => (await l.count()) > 0 && (await l.first().isVisible());
const shot = async (name) => { await page.screenshot({ path: `${outDir}/${name}.png`, timeout: 180000 }); console.log("shot", name); };
await page.goto(readFileSync(linkFile, "utf8"), { waitUntil: "networkidle" });
await pause(2000);
await page.getByRole("button", { name: /^Start/ }).first().click();
await pause(8000);
// Collapse the step card so it does not cover the bench.
const collapse = page.locator(".s3d-step button[aria-expanded='true']").first();
if (await has(collapse)) { await collapse.click(); await pause(400); }
// Zoom toward the shelf.
await page.mouse.move(980, 260);
for (let i = 0; i < 6; i += 1) { await page.mouse.wheel(0, -240); await pause(250); }
await pause(2500);
await shot("c1_shelf_zoom");
await page.getByRole("button", { name: "Reset view" }).click().catch(() => {});
await pause(2500);
const list = page.locator(".s3d-benchlist");
const openList = async () => { if (!(await has(list))) { await page.getByRole("button", { name: "Bench list", exact: true }).click(); await pause(500); } };
for (const name of ["25 mL graduated cylinder", "10 mL graduated cylinder", "Sample beaker", "Small sample for the dropper", "Receiving flask", "Small sample flask"]) {
  await openList();
  const item = list.locator(".s3d-bl-shelf__item", { has: page.locator(".s3d-bl-row__name", { hasText: new RegExp(`^${esc(name)}$`) }) }).first();
  if (!(await has(item))) { console.log("not on shelf:", name); continue; }
  await item.click();
  await pause(1200);
  console.log("placed", name);
}
await openList();
const rows = await list.locator(".s3d-bl-row").evaluateAll((all) => all.map((row) => `${row.querySelector(".s3d-bl-row__name")?.textContent} | ${row.querySelector(".s3d-bl-row__meta")?.textContent}`));
console.log("rows:", JSON.stringify(rows));
await page.getByRole("button", { name: "Bench list", exact: true }).click().catch(() => {});
await pause(2500);
await shot("c2_bench");
await page.mouse.move(768, 560);
for (let i = 0; i < 4; i += 1) { await page.mouse.wheel(0, -240); await pause(250); }
await pause(2500);
await shot("c3_bench_zoom");
await page.getByRole("button", { name: "Reset view" }).click().catch(() => {});
await pause(2000);
// Carry the 125 mL flask with the keyboard's Move..., a few presses toward the 250 mL flask, and shoot it held.
await openList();
const flaskRow = list.locator(".s3d-bl-row", { has: page.locator(".s3d-bl-row__name", { hasText: /^Small sample flask$/ }) }).first();
console.log("flask row buttons:", JSON.stringify((await flaskRow.getByRole("button").allInnerTexts()).map(flat)));
const move = flaskRow.getByRole("button", { name: "Move…" });
if (await has(move)) {
  await move.click();
  await pause(800);
  for (let i = 0; i < 2; i += 1) { await page.keyboard.press("Shift+ArrowUp"); await pause(200); }
  await pause(1500);
  await shot("c4_flask_carried");
  await page.keyboard.press("Escape");
  await pause(800);
}
console.log("errors:", JSON.stringify(errors));
await browser.close();
