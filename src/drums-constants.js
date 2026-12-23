/**
 * The jazz drum kit (meters), at the wall opposite the door, left of the grand piano. Local frame: origin on the floor
 * between the drummer and the bass drum, +z = towards the audience, the drummer sits at −z. See _docs/instruments.md.
 */
export const DRUMS_X = -2.7;
export const DRUMS_Z = -11.3;
/** Turn about the vertical axis (rad): the drummer looks towards the billard table. */
export const DRUMS_TURN = 0.35;

/** The pieces: [x, height of the head or cymbal, z, radius, depth of the shell (0 = cymbal), tilt towards the drummer (rad)]. */
export const DRUMS_PIECES = {
  kick: [0, 0.29, 0.12, 0.23, 0.34, Math.PI / 2],
  snare: [-0.24, 0.62, -0.24, 0.17, 0.13, -0.08],
  tomhigh: [-0.04, 0.8, 0.02, 0.15, 0.17, -0.35],
  tomlow: [0.37, 0.6, -0.22, 0.2, 0.36, -0.06],
  hat: [-0.56, 0.9, -0.16, 0.18, 0, -0.04],
  splash: [-0.4, 1.12, 0.14, 0.15, 0, -0.2],
  ride: [0.5, 1.0, 0.06, 0.26, 0, -0.25],
};
/** The stool: x, z, seat height, radius. */
export const DRUMS_STOOL = [0, -0.62, 0.52, 0.17];
/** A small round table right of the drummer for his glass and cigarettes: x, z, height, radius. */
export const DRUMS_SIDE_TABLE = [0.84, -0.53, 0.66, 0.23];
/** His things on it: offsets from its middle. */
export const DRUMS_SPOTS = { glass: [-0.06, 0.05], ashtray: [0.08, 0.04], pack: [-0.02, -0.08], lighter: [0.08, -0.08] };

export const DRUMS_COLOR_SHELL = 0x1fc4bc; // turquoise metallic chrome
export const DRUMS_COLOR_HEAD = "#e9e3d2";
/** How much the heads shine by themselves, so that they stay light in the dim room. */
export const DRUMS_HEAD_GLOW = 0.32;
/** Marks of the strokes on the heads (1 = a lot). */
export const DRUMS_HEAD_WEAR = { kick: 0.7, snare: 1.6, tomhigh: 0.6, tomlow: 0.6 };
/** Lugs around each drum. */
export const DRUMS_LUGS = { kick: 10, snare: 8, tomhigh: 6, tomlow: 8 };
export const DRUMS_COLOR_CHROME = 0xc8ccd0;
export const DRUMS_COLOR_BRASS = 0xc9a24a;

export const DRUMS_ENTER_DISTANCE = 1.6;
export const DRUMS_EYE_HEIGHT = 1.35;
export const DRUMS_CLICK_DISTANCE = 3;
/** How long a struck piece moves (s). */
export const DRUMS_SHAKE_SECONDS = 0.35;

/** Level of the whole kit in the room (the sounds are Beat Studio's Jazz kit). */
export const DRUMS_GAIN = 0.8;

/** Computer keys while seated: key → sound of the Jazz kit. */
export const DRUMS_COMPUTER_KEYS = {
  Space: "kick",
  KeyS: "snare",
  KeyD: "hat",
  KeyA: "pedalhat",
  KeyH: "open",
  KeyF: "tomhigh",
  KeyG: "tomlow",
  KeyJ: "ride",
  KeyK: "splash",
  KeyL: "swirl",
};
/** The sounds as numbers for the database (its DRUM_ROLES is the length): only add at the end. */
export const DRUMS_ROLES = ["kick", "snare", "hat", "pedalhat", "tomhigh", "tomlow", "ride", "splash", "swirl", "open"];
/** MIDI notes (General MIDI drum map) → sound of the Jazz kit. */
export const DRUMS_MIDI = {
  35: "kick", 36: "kick",
  37: "snare", 38: "snare", 40: "snare",
  39: "swirl",
  42: "hat", 46: "open",
  44: "pedalhat",
  48: "tomhigh", 50: "tomhigh", 47: "tomhigh",
  41: "tomlow", 43: "tomlow", 45: "tomlow",
  49: "splash", 52: "splash", 55: "splash", 57: "splash",
  51: "ride", 53: "ride", 59: "ride",
};

/** A candle at the far side of the side table (offset from its middle). */
export const DRUMS_CANDLE_LOCAL = [0, 0.15];
/** Its place in the room: { x, y, z }. */
export function drumsCandleSpot() {
  const x = DRUMS_SIDE_TABLE[0] + DRUMS_CANDLE_LOCAL[0];
  const z = DRUMS_SIDE_TABLE[1] + DRUMS_CANDLE_LOCAL[1];
  const cos = Math.cos(DRUMS_TURN);
  const sin = Math.sin(DRUMS_TURN);
  return { x: DRUMS_X + x * cos + z * sin, y: DRUMS_SIDE_TABLE[2] + 0.004, z: DRUMS_Z - x * sin + z * cos };
}
