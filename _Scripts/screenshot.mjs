/**
 * Screenshots of the room from fixed views (single player). Needs a running dev server and Playwright.
 *   node _Scripts/screenshot.mjs <outDir> <name>=x,y,z,lookX,lookY,lookZ [more views] [--url=http://localhost:5173/]
 */
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const args = process.argv.slice(2);
const url = args.find((a) => a.startsWith("--url="))?.slice(6) ?? "http://localhost:5173/";
const [outDir, ...views] = args.filter((a) => !a.startsWith("--url="));
if (!outDir || views.length === 0) {
  console.error("Usage: node _Scripts/screenshot.mjs <outDir> <name>=x,y,z,lookX,lookY,lookZ [...]");
  process.exit(1);
}

const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const view of views) {
  const [name, cam] = view.split("=");
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(`${url}?debug=cam&cam=${cam}`);
  for (const label of ["Confirm age 18+", "Singleplayer", "Start"]) await page.getByRole("button", { name: label, exact: label === "Start" }).click();
  await page.waitForTimeout(6000); // models and textures
  await page.screenshot({ path: `${outDir}/${name}.png` });
  await page.close();
}
await browser.close();
