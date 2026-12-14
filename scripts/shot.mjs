// Screenshot an amp's schematic and wiring views from a running server, for visual self-review.
//   node scripts/shot.mjs <slug> [outDir=/tmp/shots] [baseUrl=http://localhost:3000]
// Writes <outDir>/<slug>-schematic.png and <slug>-wiring.png (if the amp has a layout).
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const [slug, outDir = "/tmp/shots", base = "http://localhost:3000"] = process.argv.slice(2);
if (!slug) {
  console.error("usage: node scripts/shot.mjs <slug> [outDir] [baseUrl]");
  process.exit(2);
}
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2200, height: 1500 } });
const errs = [];
page.on("pageerror", (e) => errs.push(String(e)));
const res = await page.goto(`${base}/amps/${slug}`);
if (!res || res.status() !== 200) {
  console.error(`page returned ${res?.status()}`);
  process.exit(1);
}
await page.waitForTimeout(600);
const svg = () => page.locator("svg").filter({ has: page.locator("[data-kind]") }).first();
await svg().screenshot({ path: `${outDir}/${slug}-schematic.png` });
console.log(`${outDir}/${slug}-schematic.png`);
const wiring = page.getByRole("button", { name: "Wiring", exact: true }).first();
if (await wiring.count()) {
  await wiring.click();
  await page.waitForTimeout(500);
  await svg().screenshot({ path: `${outDir}/${slug}-wiring.png` });
  console.log(`${outDir}/${slug}-wiring.png`);
}
if (errs.length) console.log("page errors:", errs);
await browser.close();
