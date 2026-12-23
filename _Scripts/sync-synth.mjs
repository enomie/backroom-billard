/**
 * Copy the synth of Beat Studio into src/beat-studio/. Beat Studio is the source: change sounds and the engine
 * there, then run `npm run sync:synth`. Another folder: `npm run sync:synth -- ../some/beat-studio`.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, process.argv[2] ?? "../beat-studio-v5");
const target = join(root, "src", "beat-studio");
const FILES = [
  "report.js",
  "midiin.js",
  "kits.js",
  "synth2/dsp.js",
  "synth2/draw.js",
  "synth2/effects.js",
  "synth2/params.js",
  "synth2/resonators.js",
  "synth2/worklet.js",
  "audio/presets.js",
  "audio/genrepresets.js",
  "audio/drumfits.js",
];

const missing = FILES.filter((file) => !existsSync(join(source, "js", file)));
if (missing.length) {
  console.error(`Not a Beat Studio folder: ${source} (missing js/${missing[0]})`);
  process.exit(1);
}
rmSync(target, { recursive: true, force: true });
for (const file of FILES) {
  mkdirSync(dirname(join(target, file)), { recursive: true });
  cpSync(join(source, "js", file), join(target, file));
}
writeFileSync(join(target, "README.md"), "Kopie aus Beat Studio (`js/`), nicht hier ändern: `npm run sync:synth`. Siehe `_docs/instruments.md`.\n");
console.log(`${FILES.length} files copied from ${source}`);
