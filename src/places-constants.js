/**
 * Places a guest can sit at (club armchairs, bar stools, piano stool) and where his things stand there (meters).
 * See _docs/seating.md.
 */

/** How close (along the floor) the free camera must be to a chair or stool to sit down. */
export const PLACE_REACH = 1.2;
/** Eye height when seated, and how far behind the middle of the seat the eyes are. */
export const PLACE_CHAIR_EYE_HEIGHT = 1.15;
export const PLACE_STOOL_EYE_HEIGHT = 1.5;
export const PLACE_EYE_BACK = 0.05;
/** How far the head turns to either side of the sitting direction, and how far down and up (rad). */
export const PLACE_LOOK_YAW = 2;
export const PLACE_LOOK_DOWN = 1.45;
export const PLACE_LOOK_UP = 0.6;
/** Look sensitivity by touch (rad per pixel). */
export const PLACE_LOOK_TOUCH = 0.005;

/** At a round table: each thing as [to the right of the guest, from the table center towards him]. */
export const PLACE_TABLE_SPOTS = { glass: [0.125, 0.29], ashtray: [-0.125, 0.29], pack: [0, 0.31], lighter: [0, 0.235] };
/** On the bar: [to the right of the guest, back from the front face of the counter]. */
export const PLACE_BAR_SPOTS = { glass: [0.14, 0.1], ashtray: [-0.14, 0.09], pack: [0, 0.07], lighter: [0, 0.16] };
/** On the lid of the grand piano: [x in the piano's frame, back from the keyboard end of the case]. */
export const PLACE_PIANO_SPOTS = { glass: [-0.2, 0.12], ashtray: [-0.52, 0.12], pack: [-0.37, 0.1], lighter: [-0.37, 0.19] };

/** The ashtray of a place is the small one. */
export const PLACE_ASHTRAY_SCALE = 0.65;
/** Room each thing takes (radius), kept free of the decoration. */
export const PLACE_SPOT_RADIUS = { glass: 0.045, ashtray: 0.047, pack: 0.053, lighter: 0.03 };
