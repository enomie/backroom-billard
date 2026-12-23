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

/** The pictures glow faintly by themselves (all of them, not the frames), so they can be made out in the dark; 0 = none. */
export const PICTURE_GLOW = 0.025;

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

/**
 * The small gallery of old New Orleans photographs on the paneling left of the radio: centre (z along the
 * wall from the radio, y above the floor), width of each frame and its depth.
 */
export const GALLERY_Z = -2.1;
export const GALLERY_Y = 1.18;
export const GALLERY_FRAME = 0.022;
export const GALLERY_DEPTH = 0.02;

/**
 * right, up: centre of the picture from the gallery's centre, seen from the room; width: visible image
 * (with the frame at most 0.25 m), its height follows the file (aspect = width / height); tilt: hung a
 * little crooked (rad). oval: true for an oval frame.
 */
export const GALLERY = [
  { image: "bolden", right: 0.03, up: 0.34, width: 0.146, aspect: 307 / 384, tilt: 0.02, style: "gold", oval: true },
  { image: "frenchBalls", right: -0.24, up: 0.17, width: 0.146, aspect: 257 / 384, tilt: -0.045, style: "black", oval: false },
  { image: "basinStreet", right: 0.25, up: 0.16, width: 0.206, aspect: 384 / 287, tilt: 0.03, style: "walnut", oval: false },
  { image: "jackson", right: 0, up: 0.03, width: 0.116, aspect: 273 / 384, tilt: -0.015, style: "black", oval: true },
  { image: "mascot", right: 0.27, up: -0.16, width: 0.166, aspect: 284 / 384, tilt: -0.035, style: "black", oval: false },
  { image: "whisky", right: -0.22, up: -0.19, width: 0.186, aspect: 307 / 384, tilt: 0.035, style: "gold", oval: false },
  { image: "morton", right: 0.02, up: -0.29, width: 0.146, aspect: 274 / 384, tilt: -0.025, style: "walnut", oval: true },
];
