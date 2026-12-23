/**
 * The vintage microphone on its stand in front of the grand piano (meters). The singer stands behind it (−z) and faces
 * the billard table (+z). See _docs/microphone.md.
 */
export const MIC_X = -0.45;
export const MIC_Z = -9.3;

/** Base plate and the socket with its screw ring: radius, height. */
export const MIC_BASE = [0.19, 0.015];
export const MIC_SOCKET = [0.06, 0.07];
/** The pole: radius of the lower and upper tube, where the grip collar sits, its radius and length, the top end. */
export const MIC_POLE_LOWER = 0.012;
export const MIC_POLE_UPPER = 0.008;
export const MIC_GRIP = { y: 0.86, radius: 0.018, length: 0.11 };
export const MIC_POLE_TOP = 1.4;
/** The head: height of its middle, width, height, depth, number of ribs, lean towards the singer (rad). */
export const MIC_HEAD_Y = 1.53;
export const MIC_HEAD = [0.08, 0.12, 0.07];
export const MIC_HEAD_RIBS = 9;
export const MIC_HEAD_LEAN = -0.2;

export const MIC_COLOR_CHROME = 0xd4d8dc;
export const MIC_COLOR_GRILLE = 0x111114;
