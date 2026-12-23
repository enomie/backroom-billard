/** The 1950s toggle switch beside the door and the cleaning light it switches (meters). See _docs/look.md. */
import { ROOM_LENGTH, WAINSCOT_THICKNESS } from "./room-constants.js";

/** Center of the plate: on the paneling, right of the door as seen from the room. */
export const SWITCH_POSITION = [-1.22, 1.35, ROOM_LENGTH / 2 - WAINSCOT_THICKNESS];
export const SWITCH_PLATE_WIDTH = 0.11;
export const SWITCH_PLATE_HEIGHT = 0.17;
/** Tilt of the lever from level (radians): up is on. */
export const SWITCH_LEVER_TILT = 0.55;
export const SWITCH_CLICK_DISTANCE = 6;
export const SWITCH_SOUND_GAIN = 0.25;

/** The cleaning light: cold light from everywhere, tubes on the ceiling, thinner smoke. */
export const CLEANING_SKY_COLOR = 0xeef4ff;
export const CLEANING_GROUND_COLOR = 0x9a968c;
export const CLEANING_INTENSITY = 2.4;
export const CLEANING_FOG_NEAR = 8;
export const CLEANING_FOG_FAR = 45;
export const CLEANING_TUBE_X = [-3.5, 3.5];
export const CLEANING_TUBE_Z = [-10, -3.5, 3.5, 10];
/** The tubes stutter when they start: [seconds after the click, lit]. */
export const CLEANING_FLICKER = [[0, true], [0.07, false], [0.24, true], [0.3, false], [0.55, true]];
