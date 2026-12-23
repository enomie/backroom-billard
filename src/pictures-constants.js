/** Framed pictures on the long walls (meters). See _docs/look.md. */
import { RADIO_WALL_SIDE } from "./radio-constants.js";
import { BAR_WALL_SIDE } from "./bar-constants.js";

/** All frames hang with their top edge at this height: about half on the plain wall, half on the paneling. */
export const PICTURE_TOP = 2.4;
/** Distance along the wall from the radio / the bar (z): halfway to the next wall lamp. */
export const PICTURE_OFFSET_Z = 5;
/** Soft shadow behind each frame: blur and offset downwards (m), and how dark it is. */
export const PICTURE_SHADOW_BLUR = 0.07;
export const PICTURE_SHADOW_DROP = 0.05;
export const PICTURE_SHADOW_OPACITY = 0.6;

/**
 * width, height: visible image; mat: passepartout around it (0 = none); frame: width of the frame and
 * its depth; style: "gold" (ornate), "black" (narrow, Wiener Werkstätte), "walnut" (with a brass inlay).
 */
export const PICTURES = [
  // left of the radio: Gustav Klimt, portrait of Prince William Nii Nortey Dowuona (1897)
  { image: "klimt", side: RADIO_WALL_SIDE, z: -PICTURE_OFFSET_Z, width: 0.695, height: 0.86, mat: 0, frame: 0.11, depth: 0.05, style: "gold" },
  // right of the radio: Egon Schiele, squatting female nude (1918)
  { image: "schiele", side: RADIO_WALL_SIDE, z: PICTURE_OFFSET_Z, width: 1, height: 0.639, mat: 0.12, frame: 0.04, depth: 0.035, style: "black" },
  // right of the bar: Alfons Mucha, "Princess Hyacinth" (1911)
  { image: "mucha", side: BAR_WALL_SIDE, z: -PICTURE_OFFSET_Z, width: 0.591, height: 0.9, mat: 0, frame: 0.08, depth: 0.045, style: "walnut" },
];
