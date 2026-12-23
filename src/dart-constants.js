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
export const DART_HEIGHT = 2.2;
/** The board sits in a niche: thickness of the black back panel at the wall, of the side walls, height of the head with the sign. */
export const DART_BACK_THICKNESS = 0.04;
export const DART_SIDE_THICKNESS = 0.04;
export const DART_HEAD_HEIGHT = 0.17;
/** The neon tube under the head, at its front: radius, color and the glow around it. */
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
