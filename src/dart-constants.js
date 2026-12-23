/**
 * The dart machine with its throw line and two side tables (meters). See _docs/dart.md.
 * Local frame: origin on the floor at the wall paneling, behind the middle of the machine; +z = into the room,
 * +x = to the right of somebody facing the machine.
 */
import { BAR_WALL_SIDE } from "./bar-constants.js";
import { ROOM_WIDTH, WAINSCOT_PROTRUSION } from "./room-constants.js";

/** At the bar's wall, midway between its two round tables. */
export const DART_X = BAR_WALL_SIDE * (ROOM_WIDTH / 2 - WAINSCOT_PROTRUSION);
export const DART_Z = 7.8;
export const DART_TURN = (-BAR_WALL_SIDE * Math.PI) / 2;

/** Cabinet: width, depth below and above the desk (the side walls are one piece), height of the front, of the desk's back edge and of the whole. */
export const DART_WIDTH = 0.7;
export const DART_DEPTH = 0.5;
export const DART_TOP_DEPTH = 0.24;
export const DART_FRONT_HEIGHT = 0.96;
export const DART_DESK_HEIGHT = 1.14;
export const DART_HEIGHT = 2.3;
/** The board sits in a niche: thickness of the black back panel at the wall, of the side walls, height of the head with the sign. */
export const DART_BACK_THICKNESS = 0.04;
export const DART_SIDE_THICKNESS = 0.04;
export const DART_HEAD_HEIGHT = 0.17;
/** The neon tube under the head, hidden behind a wooden lip: height and thickness of the lip; radius, color and glow of the tube. */
export const DART_LIP_HEIGHT = 0.04;
export const DART_LIP_THICKNESS = 0.015;
export const DART_NEON_RADIUS = 0.009;
export const DART_NEON_COLOR = 0xfff1d6;
export const DART_NEON_GLOW = 0.55;

/** Board: height of its middle, radius of the scoring area and of the disc with the numbers, its face from the wall. */
export const BOARD_CENTER_HEIGHT = 1.73;
export const BOARD_RADIUS = 0.215;
export const BOARD_DISC_RADIUS = 0.27;
export const BOARD_FACE_Z = DART_BACK_THICKNESS + 0.012;
/** Numbers clockwise from the top, and the rings as shares of the scoring radius. */
export const BOARD_NUMBERS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const BOARD_BULLSEYE = 0.05;
export const BOARD_BULL = 0.11;
export const BOARD_TRIPLE = [0.56, 0.64];
export const BOARD_DOUBLE = [0.92, 1];

/** The brass throw line in the floor: distance from the board's face, width along the wall, depth. */
export const THROW_DISTANCE = 2.37;
export const THROW_LINE_WIDTH = 0.7;
export const THROW_LINE_DEPTH = 0.04;

/** The two round tables [x, z, height, radius] (the model beside the double bass), left and right. */
export const DART_TABLES = [
  [-0.8, 0.3, 0.66, 0.26],
  [0.8, 0.3, 0.66, 0.26],
];
/** On each table, offsets from its middle: the candle towards the wall, the ashtray beside it. */
export const DART_CANDLE_LOCAL = [-0.05, -0.12];
export const DART_ASHTRAY_LOCAL = [0.08, -0.07];
export const DART_ASHTRAY_SCALE = 0.65;

/** World position of a local point. */
export function dartWorld(x, z) {
  const cos = Math.cos(DART_TURN);
  const sin = Math.sin(DART_TURN);
  return { x: DART_X + x * cos + z * sin, z: DART_Z - x * sin + z * cos };
}

/** A thing on each of the two tables, at an offset from the table's middle. */
export const onDartTables = ([dx, dz]) => DART_TABLES.map(([x, z, height]) => ({ ...dartWorld(x + dx, z + dz), y: height }));

/** The darts: the glitter color of each player (1 gold, 2 red, 3 blue, 4 green). */
export const DART_COLORS = [0xd9ab45, 0xd01f26, 0x1f63d6, 0x1e9e4a];
/** Lengths along a dart from its point: steel tip, brass barrel, shaft; then the flight (starts inside the shaft). */
export const DART_TIP = 0.035;
export const DART_BARREL = 0.05;
export const DART_SHAFT = 0.04;
export const DART_FLIGHT = 0.047;
export const DART_BARREL_RADIUS = 0.0038;
/** Half the outline of a fin [out from the axis, along the dart]. */
export const DART_FIN = [[0.002, 0], [0.021, 0.021], [0.02, 0.04], [0.013, DART_FLIGHT], [0, DART_FLIGHT]];

/** Where the darts wait: a holder on each side of the cabinet for players 1 and 2 (upper) and 3 and 4 (lower). */
export const DART_HOLDER_HEIGHTS = [1.48, 1.2];
export const DART_HOLDER_Z = 0.13;
export const DART_HOLDER_SPACING = 0.055;

/* ---- Playing (see _docs/dart.md) ------------------------------------------------------------------------------------ */

/** Points of a game; a single player practises. The same rules as in spacetime/src/index.ts. */
export const DART_GAME_POINTS = 301;
export const DARTS_PER_TURN = 3;
export const DART_ROUNDS = 15;
export const DART_TURN_SECONDS = 60;
export const DART_STATE = { waiting: 0, staking: 1, playing: 2 };
/** Sit down (F) when the free camera is this close to the front of the machine (along the floor, m). */
export const DART_REACH = 1.2;
/** Seen from the throw line: eye height, the height looked at, field of view (degrees; narrower than in the room: the board is small). */
export const DART_EYE_HEIGHT = 1.65;
export const DART_LOOK_HEIGHT = 1.38;
export const DART_FOV = 38;
/** The two sets of things on a table, offsets from its middle: players 1 (left table) and 2 (right) use the first, 3 and 4 the second. */
export const DART_SPOTS = [
  { glass: [-0.16, 0.05], pack: [-0.09, 0.15], lighter: [-0.02, 0.2], ashtray: DART_ASHTRAY_LOCAL },
  { glass: [0.16, 0.05], pack: [0.09, 0.15], lighter: [0.04, 0.21], ashtray: DART_ASHTRAY_LOCAL },
];
/** Waiting for the turn, one stands behind the own table: [beside the middle of the machine, from the wall], height looked at. */
export const DART_WAIT_SPOT = [1.15, 1.3];
export const DART_WAIT_LOOK_HEIGHT = 1.35;

/** The crosshair stays inside this ellipse on the wall: height of its middle, half width, half height. */
export const AIM_CENTER_HEIGHT = 1.5;
export const AIM_HALF_WIDTH = 0.95;
export const AIM_HALF_HEIGHT = 0.88;
/** It circles even when sober (m); the player's condition (rad, player-state.js) is turned into meters with this factor. */
export const AIM_TREMOR = 0.015;
export const AIM_CONDITION = 1.6;
/** Scatter of every throw (m). */
export const THROW_SCATTER = 0.006;
/** Holding the throw: seconds for the power to go up and down once; the good zone; meters of height per unit outside it. */
export const POWER_SECONDS = 1.4;
export const POWER_ZONE = [0.62, 0.78];
export const POWER_DROP = 0.9;
/** Weaker than this, the dart does not reach the machine. */
export const POWER_SHORT = 0.25;
/** Flight: seconds, height of the arc (m), where the hand lets go [x, y, before the throw line towards the board]. */
export const FLIGHT_SECONDS = 0.42;
export const FLIGHT_ARC = 0.12;
export const FLIGHT_FROM = [0.12, 1.55, 0.3];
/** The shadow of a dart in the board, cast by the tube above: how far it drops per meter in front of the board, how dark. */
export const SHADOW_FALL = 1.25;
export const SHADOW_OPACITY = 0.6;
/** How deep the point goes in (m). */
export const STICK_DEPTH = 0.01;
/** A dart this close to a wire (m) slides off it into the field beside it. */
export const WIRE_WIDTH = 0.0015;
/** Pause after the last dart of a turn before the darts come back (s). */
export const TURN_PAUSE = 1.8;
/** Loudness of the dart sounds. */
export const DART_GAIN = { board: 0.35, wood: 0.3, metal: 0.18, floor: 0.15 };
