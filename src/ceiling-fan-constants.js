/**
 * The gilded ceiling fan with its crystal bowl over the entrance side of the room (meters). See _docs/look.md.
 */
import { ROOM_LENGTH } from "./room-constants.js";
import { TABLE_OUTER_Z } from "./table-constants.js";

/** Midway between the door and the billiard table. */
export const FAN_X = 0;
export const FAN_Z = (ROOM_LENGTH / 2 + TABLE_OUTER_Z) / 2;
/** Height of the blades; the rod reaches from the ceiling down to the motor above them. */
export const FAN_BLADE_HEIGHT = 3.5;
export const FAN_BLADE_COUNT = 5;
export const FAN_SPAN_RADIUS = 0.82;
export const FAN_TURNS_PER_SECOND = 0.5;
export const FAN_GOLD = 0xd2a54a;

/** Its light on what is below (no shadows, so the turning blades cannot make it flicker); see wall-lamp-light.js. */
export const FAN_LIGHT_HEIGHT = FAN_BLADE_HEIGHT - 0.45;
export const FAN_LIGHT_COLOR = 0xffd9a0;
export const FAN_LIGHT_INTENSITY = 14;
export const FAN_LIGHT_ANGLE = 0.75; // half opening angle (radians)
export const FAN_LIGHT_PENUMBRA = 0.9;
export const FAN_LIGHT_DECAY = 1.4;
export const FAN_LIGHT_DISTANCE = 7;
