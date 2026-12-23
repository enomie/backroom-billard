/**
 * The chess table between the radio and the door (meters): square bistro table, two wooden chairs and the chess-clock box.
 * Origin of the billiard table, x = room width, z = room length. See _docs/chess-table.md.
 */

export const CHESS_TABLE_X = 4.6;
export const CHESS_TABLE_Z = 3;

export const CHESS_TABLE_SIZE = 0.9;
export const CHESS_TABLE_HEIGHT = 0.75;
export const CHESS_TABLE_TOP_THICKNESS = 0.055;
export const CHESS_COLUMN_SIZE = 0.09;
export const CHESS_BASE_SIZE = 0.45;
export const CHESS_BASE_HEIGHT = 0.015;

/** Chairs face each other along z; distance of a chair's center from the table center. */
export const CHESS_CHAIR_DISTANCE = 0.7;
export const CHESS_CHAIR_WIDTH = 0.45;
export const CHESS_CHAIR_DEPTH = 0.44;
export const CHESS_CHAIR_SEAT_HEIGHT = 0.46;
export const CHESS_CHAIR_BACK_HEIGHT = 0.93;
export const CHESS_CHAIR_COLOR_LEATHER = 0x24140d;
export const CHESS_CHAIR_SLATS = 7;

/** Chess-clock box on the table edge facing the billiard table: width (along z), height, depth. */
export const CHESS_CLOCK_WIDTH = 0.3;
export const CHESS_CLOCK_HEIGHT = 0.1;
export const CHESS_CLOCK_DEPTH = 0.09;
export const CHESS_CLOCK_EDGE_GAP = 0.025;
export const CHESS_CLOCK_DIAL_RADIUS = 0.036;

/** The candle stands at the edge opposite the clock box. */
export const chessCandleSpot = () => ({ x: CHESS_TABLE_X + CHESS_TABLE_SIZE / 2 - 0.1, y: CHESS_TABLE_HEIGHT, z: CHESS_TABLE_Z });

/** The board on the table (white sits on the +z side). */
export const CHESS_SQUARE = 0.056;
export const CHESS_BOARD_RIM = 0.015;
export const CHESS_BOARD_HEIGHT = 0.015;
/** The pieces are a bit taller than their model, so they read better from the chair. */
export const CHESS_PIECE_STRETCH = 1.25;
/** How far the knights are turned from straight ahead (rad). */
export const CHESS_KNIGHT_TURN = 0.8;
export const CHESS_COLOR_LIGHT = 0xdecbb4;
export const CHESS_COLOR_DARK = 0x4f423a;
/** The pieces are glass, ivory and dark red (fields as LIQUID_LOOKS in glasses-constants.js; emissive: the light the body holds). */
export const CHESS_PIECE_LOOKS = {
  w: { center: 0xe6d8b4, edge: 0xfff6e2, opacityCenter: 0.8, opacityEdge: 0.52, power: 1.8, glow: 0x6a5e44, emissive: 0x3c3426, roughness: 0.04, vertexColors: false },
  b: { center: 0x3c0409, edge: 0xa81420, opacityCenter: 0.88, opacityEdge: 0.62, power: 2.0, glow: 0x4a060c, emissive: 0x100002, roughness: 0.04, vertexColors: false },
};
export const CHESS_COLOR_SELECTED = 0x38bdf8;
export const CHESS_COLOR_MOVE = 0x4ade80;
export const CHESS_COLOR_CAPTURE = 0xf43f5e;
/** Seconds a piece takes to move, and how high it is lifted. */
export const CHESS_MOVE_SECONDS = 0.35;
export const CHESS_MOVE_ARC = 0.05;
/** Thinking time of each player (s). */
export const CHESS_CLOCK_SECONDS = 600;

/** Eye height of the seated player, and the things he has beside the board [to his right, from the table center towards him]. */
export const CHESS_EYE_HEIGHT = 1.42;
export const CHESS_SPOTS = { glass: [0.24, 0.37], ashtray: [-0.17, 0.35], pack: [0.02, 0.37], lighter: [-0.07, 0.38] };
