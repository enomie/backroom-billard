/**
 * The dance floor between the billiard table and the piano (meters): marble tiles in a brass frame.
 * x = room width, z = room length. The size includes the frame. See _docs/look.md.
 */
export const DANCE_FLOOR_X = 0;
export const DANCE_FLOOR_Z = -5.7;
export const DANCE_FLOOR_WIDTH = 4;
export const DANCE_FLOOR_DEPTH = 3;

export const DANCE_FLOOR_TILE = 0.5;
export const DANCE_FLOOR_FRAME_WIDTH = 0.06;
export const DANCE_FLOOR_JOINT_WIDTH = 0.006;
/** Top of the tiles and of the frame above the carpet: flat enough to walk onto. */
export const DANCE_FLOOR_HEIGHT = 0.006;
export const DANCE_FLOOR_FRAME_HEIGHT = 0.009;

/** Checkerboard: [ground color, vein color] of the dark green and the cream marble. */
export const DANCE_FLOOR_MARBLE = [
  ["#12382a", "170,215,190"],
  ["#cfc2a2", "110,90,60"],
];
export const DANCE_FLOOR_COLOR_BRASS = 0xc9a24a;
export const DANCE_FLOOR_ROUGHNESS = 0.3;
