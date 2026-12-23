/**
 * Debug camera (`?debug=cam`): holds the camera at `&cam=x,y,z,lookX,lookY,lookZ` (meters). The key L logs the current view in that
 * form, so a view found by flying around can be opened again. Screenshots of such views: _Scripts/screenshot.mjs.
 */
import { debugFlag } from "./debug-flags.js";

const view = (new URLSearchParams(window.location.search).get("cam") ?? "").split(",").map(Number);
const fixed = view.length === 6 && view.every(Number.isFinite) ? view : null;
let logView = false;

if (debugFlag("cam")) {
  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyL" && !e.repeat) logView = true;
  });
}

/** Call right before rendering. @param {import("three").PerspectiveCamera} camera */
export function applyDebugCamera(camera) {
  if (!debugFlag("cam")) return;
  if (fixed) {
    camera.position.set(fixed[0], fixed[1], fixed[2]);
    camera.lookAt(fixed[3], fixed[4], fixed[5]);
  }
  if (logView) {
    logView = false;
    const e = camera.matrixWorld.elements; // the third column points backwards
    const at = [e[12], e[13], e[14], e[12] - e[8], e[13] - e[9], e[14] - e[10]];
    console.log(`?debug=cam&cam=${at.map((n) => n.toFixed(2)).join(",")}`);
  }
}
