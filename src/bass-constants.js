/**
 * The double bass with its bar stool and side table (meters), at the wall opposite the door, right of the grand piano.
 * Local frame: origin on the floor at the end pin, +z = towards the audience, The side table stands in front, on the −x side. The player sits behind the bass.
 * See _docs/instruments.md.
 */
export const BASS_X = 2.7;
export const BASS_Z = -11.3;
/** Turn about the vertical axis (rad): towards the billard table. */
export const BASS_TURN = -0.35;

/** The instrument itself: turned a little (rad) and leaning back towards the player (rad). */
export const BASS_BODY_TURN = 0.15;
export const BASS_BODY_LEAN = -0.25;
/** End pin, then the body from bottom to top, and its thickness. */
export const BASS_PIN = 0.14;
export const BASS_BODY_HEIGHT = 1.1;
export const BASS_BODY_DEPTH = 0.2;
/** Half the outline of the body, bottom to top: [half width, height above the bottom edge]. */
export const BASS_OUTLINE = [[0, 0], [0.22, 0.02], [0.32, 0.14], [0.33, 0.27], [0.28, 0.41], [0.19, 0.48], [0.18, 0.62], [0.25, 0.71], [0.26, 0.82], [0.22, 0.94], [0.1, 1.06], [0, BASS_BODY_HEIGHT]];
/** The strings from the bridge to the nut: heights above the floor, distance in front of the belly, spread at both ends. */
export const BASS_BRIDGE_Y = 0.55;
export const BASS_NUT_Y = 1.7;
export const BASS_STRING_Z = [0.19, 0.12]; // at the bridge, at the nut
export const BASS_STRING_SPREAD = [0.034, 0.014]; // between two strings, at the bridge, at the nut
/** Open strings as MIDI notes, from the viewer's left: E1 A1 D2 G2. */
export const BASS_OPEN_NOTES = [28, 33, 38, 43];
/** The lowest note (E0): only a MIDI keyboard reaches below the open E string. */
export const BASS_LOW_NOTE = 16;
/** The highest note that can be played (G4). */
export const BASS_TOP_NOTE = 67;

/** The bar stool: x, z, seat height, radius. */
export const BASS_STOOL = [-0.14, -0.56, 0.74, 0.17];
/** A small round table in front of the bass, to its left as the audience sees it, so that its candle lights the instrument: x, z, height, radius. */
export const BASS_SIDE_TABLE = [-0.54, 0.48, 0.66, 0.23];
/** The things on it: offsets from its middle. */
export const BASS_SPOTS = { glass: [-0.09, -0.02], ashtray: [-0.01, 0.11], pack: [-0.02, -0.11], lighter: [0.09, 0.09] };

export const BASS_COLOR_WOOD = 0x7a3b12;
export const BASS_COLOR_EBONY = 0x0d0b0a;
export const BASS_COLOR_BRIDGE = 0xc99c66;
export const BASS_COLOR_STRING = 0xd8d4c8;

export const BASS_ENTER_DISTANCE = 1.4;
/**
 * The player's head: beside the neck, on its right as he sees it, just in front of the strings (the instrument's own frame:
 * x to the side of the neck, y up, z out of the belly). He looks steeply down along the fingerboard: BASS_VIEW is that
 * direction in the bass's frame.
 */
export const BASS_EYE = [-0.11, 1.82, 0.26];
export const BASS_VIEW = [0.01, -1, 0.17];
/** A point of the instrument in the bass's frame (leaning, then turned): [x, y, z]. */
export function bassPoint([x, y, z]) {
  const up = y * Math.cos(BASS_BODY_LEAN) - z * Math.sin(BASS_BODY_LEAN);
  const out = y * Math.sin(BASS_BODY_LEAN) + z * Math.cos(BASS_BODY_LEAN);
  return [x * Math.cos(BASS_BODY_TURN) + out * Math.sin(BASS_BODY_TURN), up, -x * Math.sin(BASS_BODY_TURN) + out * Math.cos(BASS_BODY_TURN)];
}
export const BASS_CLICK_DISTANCE = 3;
/** How long a plucked string swings (s). */
export const BASS_SHAKE_SECONDS = 0.8;
/** Level of the synth's double bass in the room (the sound itself is a preset of Beat Studio). */
export const BASS_GAIN = 1;

/** Computer keys while seated: one keyboard row per string (E, A, D, G), each key one half tone higher, the first key = the open string. */
export const BASS_KEY_ROWS = [
  ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"],
  ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote"],
  ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight"],
  ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Minus", "Equal"],
];

/** A candle on the side table (offset from its middle). */
export const BASS_CANDLE_LOCAL = [0.1, -0.05];
/** How much brighter than the other candles its light is: it has to show the bass in the dark corner. */
export const BASS_CANDLE_STRENGTH = 2.2;
/** Its place in the room: { x, y, z, strength }. */
export function bassCandleSpot() {
  const x = BASS_SIDE_TABLE[0] + BASS_CANDLE_LOCAL[0];
  const z = BASS_SIDE_TABLE[1] + BASS_CANDLE_LOCAL[1];
  const cos = Math.cos(BASS_TURN);
  const sin = Math.sin(BASS_TURN);
  return { x: BASS_X + x * cos + z * sin, y: BASS_SIDE_TABLE[2] + 0.004, z: BASS_Z - x * sin + z * cos, strength: BASS_CANDLE_STRENGTH };
}
