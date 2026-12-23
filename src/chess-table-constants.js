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
