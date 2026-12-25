// One browser look at shipped 3D experiments, for text and layout only (never speed).
//
// Start the dev server first, from the repository folder:
//   VITE_STUDIO_3D_V1=true npx vite --host 127.0.0.1 --port 5182 --strictPort
// Then:
//   node planning/2026-09-23_lab-studio-3d/plan/tools/look.cjs <out-folder> <experiment-id> [<experiment-id> ...]
//
// For each experiment it photographs the intro page, the setup page (when the experiment has classroom values) and the
// bench about 30 s after starting, at 1536 x 864, and prints any page or console error. It uses Playwright's
// preinstalled Chromium with the software renderer, so glass and liquids can look darker than on a real graphics card.
// Each experiment takes about a minute in a cloud session. S21-prep-look, 2026-12-14.
const fs = require("node:fs");
const { chromium } = require("playwright");

// Run from the repository folder, `require` finds the repository's own Playwright, whose browser build is not
// installed in a cloud session; the preinstalled Chromium then has to be named.
const PREINSTALLED = "/opt/pw-browsers/chromium";

const [out, ...ids] = process.argv.slice(2);
if (!out || ids.length === 0) {
  console.error("usage: node look.cjs <out-folder> <experiment-id> [<experiment-id> ...]");
  process.exit(2);
}

(async () => {
  const browser = await chromium.launch({
    ...(fs.existsSync(PREINSTALLED) ? { executablePath: PREINSTALLED } : {}),
    args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });
  const page = await browser.newPage({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 300)}`); });
  for (const id of ids) {
    await page.goto(`http://127.0.0.1:5182/#/3d/play/${id}`, { waitUntil: "domcontentloaded" });
    // An experiment with classroom values goes through its setup page; one without starts from the intro page.
    const next = page.getByRole("button", { name: "Next: setup" });
    const start = page.getByRole("button", { name: "Start", exact: true });
    await next.or(start).first().waitFor({ timeout: 300000 }).catch(() => errors.push(`${id}: no Next or Start button`));
    await page.screenshot({ path: `${out}/intro-${id}.png` });
    if (await next.isVisible()) {
      await next.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${out}/setup-${id}.png` });
      await page.getByRole("checkbox").first().check().catch((e) => errors.push(`${id}: approve: ${e.message.slice(0, 200)}`));
      await page.getByRole("button", { name: "Save setup and start" }).click().catch((e) => errors.push(`${id}: start: ${e.message.slice(0, 200)}`));
    } else {
      await start.click().catch((e) => errors.push(`${id}: start: ${e.message.slice(0, 200)}`));
    }
    await page.waitForSelector("canvas", { timeout: 240000 }).catch(() => errors.push(`${id}: no bench after starting`));
    await page.waitForTimeout(30000);
    await page.screenshot({ path: `${out}/bench-${id}.png` });
    console.log(`${id}: done`);
  }
  console.log(errors.length ? errors.join("\n") : "no page errors");
  await browser.close();
})();
