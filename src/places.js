/**
 * The places a guest can sit at, as data: where the eyes are, where he looks and where his things stand. The ids of the
 * chairs and stools (1…) are what the database stores (see spacetime/src/index.ts); the grand piano has its own table there.
 */
import { FURNITURE_TABLES, FURNITURE_TABLE_HEIGHT, CHAIR_RING_RADIUS } from "./furniture-constants.js";
import { BAR_WALL_SIDE, BAR_WALL_Z, BAR_WALL_DISTANCE, BAR_DEPTH, BAR_HEIGHT, STOOL_COUNT, STOOL_DISTANCE, STOOL_SPACING } from "./bar-constants.js";
import { ROOM_WIDTH, ROOM_LENGTH, WAINSCOT_PROTRUSION } from "./room-constants.js";
import {
  PIANO_X,
  PIANO_WALL_DISTANCE,
  PIANO_TURN,
  PIANO_LENGTH,
  PIANO_RIM_TOP,
  PIANO_LID_THICKNESS,
  PIANO_KEYBED_DEPTH,
  PIANO_STOOL_DISTANCE,
  PIANO_KEYS_TOP,
  PIANO_SEAT_EYE_HEIGHT,
  PIANO_SEAT_BACK,
} from "./piano-constants.js";
import { DRUMS_X, DRUMS_Z, DRUMS_TURN, DRUMS_STOOL, DRUMS_SIDE_TABLE, DRUMS_SPOTS, DRUMS_EYE_HEIGHT } from "./drums-constants.js";
import { BASS_X, BASS_Z, BASS_TURN, BASS_STOOL, BASS_SIDE_TABLE, BASS_SPOTS, BASS_EYE, BASS_VIEW, bassPoint } from "./bass-constants.js";
import {
  PLACE_CHAIR_EYE_HEIGHT,
  PLACE_STOOL_EYE_HEIGHT,
  PLACE_EYE_BACK,
  PLACE_TABLE_SPOTS,
  PLACE_BAR_SPOTS,
  PLACE_PIANO_SPOTS,
  PLACE_SPOT_RADIUS,
} from "./places-constants.js";
import { MIC_X, MIC_Z, MIC_SINGER_BACK, MIC_EYE_HEIGHT, MIC_LOOK_HEIGHT, MIC_SIDE_TABLE, MIC_SPOTS } from "./mic-constants.js";
import { dartWorld, BOARD_FACE_Z, THROW_DISTANCE, DART_TABLES, DART_SPOTS, DART_EYE_HEIGHT, DART_LOOK_HEIGHT, DART_WAIT_SPOT, DART_WAIT_LOOK_HEIGHT } from "./dart-constants.js";
import { CHESS_TABLE_X, CHESS_TABLE_Z, CHESS_TABLE_HEIGHT, CHESS_CHAIR_DISTANCE, CHESS_EYE_HEIGHT, CHESS_SPOTS } from "./chess-table-constants.js";

/** A frame on the floor: origin, and the turn about the vertical axis; `at(x, z)` is that local point in the room. */
function frame(originX, originZ, turn) {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return { turn, at: (x, z) => [originX + x * cos + z * sin, originZ - x * sin + z * cos] };
}

/**
 * One place. `eye` and `target` in the room; `spots` as [x, z] of each thing, lying things turned across the view.
 */
function place(id, seat, eye, target, surfaceY, spots) {
  const dx = target[0] - eye[0];
  const dz = target[2] - eye[2];
  const yaw = Math.atan2(-dx, -dz);
  return {
    id,
    seat, // [x, z] of the middle of the seat
    eye,
    yaw,
    pitch: Math.atan2(target[1] - eye[1], Math.hypot(dx, dz)),
    y: surfaceY,
    spots,
    turn: yaw - Math.PI / 2, // a lying pack or lighter points to the guest's right
  };
}

const spotsAt = (table, at) => Object.fromEntries(Object.entries(table).map(([name, spot]) => [name, at(...spot)]));

function chairs() {
  const list = [];
  for (const table of FURNITURE_TABLES) {
    for (const [angleDeg, pull] of table.chairs) {
      // local frame: +z from the table to the chair, +x to the right of the sitting guest
      const local = frame(table.x, table.z, (angleDeg * Math.PI) / 180);
      const distance = CHAIR_RING_RADIUS + pull;
      const [ex, ez] = local.at(0, distance + PLACE_EYE_BACK);
      const [tx, tz] = local.at(0, 0.2);
      list.push(
        place(list.length + 1, local.at(0, distance), [ex, PLACE_CHAIR_EYE_HEIGHT, ez], [tx, FURNITURE_TABLE_HEIGHT, tz], FURNITURE_TABLE_HEIGHT, spotsAt(PLACE_TABLE_SPOTS, local.at))
      );
    }
  }
  return list;
}

/** The bar's frame on the floor (bar.js builds the counter in it): +z = the front, +x along the wall. */
const barX = BAR_WALL_SIDE * (ROOM_WIDTH / 2 - WAINSCOT_PROTRUSION - BAR_WALL_DISTANCE - BAR_DEPTH / 2);
const bar = frame(barX, BAR_WALL_Z, BAR_WALL_SIDE < 0 ? Math.PI / 2 : -Math.PI / 2);
const stoolX = (i) => (i - (STOOL_COUNT - 1) / 2) * STOOL_SPACING;
const barSpot = (i, right, back) => [stoolX(i) + right, BAR_DEPTH / 2 - back]; // in the bar's frame

function stools(firstId) {
  return Array.from({ length: STOOL_COUNT }, (_, i) => {
    const z = BAR_DEPTH / 2 + STOOL_DISTANCE;
    const [ex, ez] = bar.at(stoolX(i), z + PLACE_EYE_BACK);
    const [tx, tz] = bar.at(stoolX(i), 0);
    const spots = spotsAt(PLACE_BAR_SPOTS, (right, back) => bar.at(...barSpot(i, right, back)));
    return place(firstId + i, bar.at(stoolX(i), z), [ex, PLACE_STOOL_EYE_HEIGHT, ez], [tx, BAR_HEIGHT, tz], BAR_HEIGHT, spots);
  });
}

function pianoStool(id) {
  const local = frame(PIANO_X, -ROOM_LENGTH / 2 + PIANO_WALL_DISTANCE, PIANO_TURN);
  const front = PIANO_LENGTH / 2;
  const [sx, sz] = local.at(0, front + PIANO_KEYBED_DEPTH + PIANO_STOOL_DISTANCE);
  const [ex, ez] = local.at(0, front + PIANO_SEAT_BACK);
  const [tx, tz] = local.at(0, front + 0.08);
  const spots = spotsAt(PLACE_PIANO_SPOTS, (x, back) => local.at(x, front - back));
  return place(id, [sx, sz], [ex, PIANO_SEAT_EYE_HEIGHT, ez], [tx, PIANO_KEYS_TOP - 0.02, tz], PIANO_RIM_TOP + PIANO_LID_THICKNESS + 0.004, spots);
}

const chairPlaces = chairs();
/** Chairs and stools (the database knows them by id). */
export const SEAT_PLACES = [...chairPlaces, ...stools(chairPlaces.length + 1)];
export const PIANO_PLACE = pianoStool(SEAT_PLACES.length + 1);

/** The drummer's stool. Its id is outside the database's places: the database keeps the drums in their own table. */
function drumStool(id) {
  const local = frame(DRUMS_X, DRUMS_Z, DRUMS_TURN);
  const [sx, sz] = DRUMS_STOOL;
  const [tx, tz, height] = DRUMS_SIDE_TABLE;
  const [ex, ez] = local.at(sx, sz - PLACE_EYE_BACK);
  const [lx, lz] = local.at(0, 0);
  return place(id, local.at(sx, sz), [ex, DRUMS_EYE_HEIGHT, ez], [lx, 0.65, lz], height, spotsAt(DRUMS_SPOTS, (x, z) => local.at(tx + x, tz + z)));
}
export const DRUMS_PLACE = drumStool(102);

/** The bassist's bar stool (its own table in the database, like the drums): behind the bass, he looks down onto the strings. */
function bassStool(id) {
  const local = frame(BASS_X, BASS_Z, BASS_TURN);
  const [sx, sz] = BASS_STOOL;
  const [tx, tz, height] = BASS_SIDE_TABLE;
  const [eyeX, eyeY, eyeZ] = bassPoint(BASS_EYE);
  const [lookX, lookY, lookZ] = [eyeX + BASS_VIEW[0], eyeY + BASS_VIEW[1], eyeZ + BASS_VIEW[2]];
  const [ex, ez] = local.at(eyeX, eyeZ);
  const [lx, lz] = local.at(lookX, lookZ);
  return place(id, local.at(sx, sz), [ex, eyeY, ez], [lx, lookY, lz], height, spotsAt(BASS_SPOTS, (x, z) => local.at(tx + x, tz + z)));
}
export const BASS_PLACE = bassStool(103);

/** Where the singer stands at the microphone (its own table in the database, like the instruments). */
function micStand(id) {
  const [tx, tz, height] = MIC_SIDE_TABLE;
  const z = MIC_Z - MIC_SINGER_BACK;
  const spots = spotsAt(MIC_SPOTS, (x, dz) => [MIC_X + tx + x, MIC_Z + tz + dz]);
  return place(id, [MIC_X, z], [MIC_X, MIC_EYE_HEIGHT, z], [MIC_X, MIC_LOOK_HEIGHT, z + 3], height, spots);
}
export const MIC_PLACE = micStand(104);

/** A chair at the chess table (white on the +z side). The ids are outside the database's places: it keeps the chess chairs itself. */
function chessChair(id, turn) {
  const local = frame(CHESS_TABLE_X, CHESS_TABLE_Z, turn);
  const [ex, ez] = local.at(0, CHESS_CHAIR_DISTANCE + PLACE_EYE_BACK);
  const [tx, tz] = local.at(0, 0.04);
  return place(id, local.at(0, CHESS_CHAIR_DISTANCE), [ex, CHESS_EYE_HEIGHT, ez], [tx, CHESS_TABLE_HEIGHT, tz], CHESS_TABLE_HEIGHT, spotsAt(CHESS_SPOTS, local.at));
}
export const CHESS_PLACES = [chessChair(100, 0), chessChair(101, Math.PI)]; // [white, black]

/**
 * The places of a dart player (seats 1 to 4): at the throw line, or waiting behind his table (1 and 3 left, 2 and 4 right),
 * where his things stand. The database keeps the seats itself (the ids are outside its places).
 */
function dartPlace(id, seat, waiting) {
  const table = (seat - 1) % 2;
  const [tableX, tableZ, height] = DART_TABLES[table];
  const spots = spotsAt(DART_SPOTS[seat > 2 ? 1 : 0], (x, z) => {
    const at = dartWorld(tableX + x, tableZ + z);
    return [at.x, at.z];
  });
  const side = table ? 1 : -1;
  const stand = waiting ? dartWorld(side * DART_WAIT_SPOT[0], DART_WAIT_SPOT[1]) : dartWorld(0, BOARD_FACE_Z + THROW_DISTANCE + 0.05);
  const look = dartWorld(0, BOARD_FACE_Z);
  return place(id, [stand.x, stand.z], [stand.x, DART_EYE_HEIGHT, stand.z], [look.x, waiting ? DART_WAIT_LOOK_HEIGHT : DART_LOOK_HEIGHT, look.z], height, spots);
}
export const DART_LINES = [1, 2, 3, 4].map((seat) => dartPlace(109 + seat, seat, false));
export const DART_WAITS = [1, 2, 3, 4].map((seat) => dartPlace(113 + seat, seat, true));

/** The room the things of the chairs take on the round tables, so that the decoration keeps clear: [{ x, z, r }]. */
export const TABLE_RESERVED = chairPlaces.flatMap((p) => Object.entries(p.spots).map(([name, [x, z]]) => ({ x, z, r: PLACE_SPOT_RADIUS[name] })));
/** The same on the bar, in the bar's own frame. */
export const BAR_RESERVED = Array.from({ length: STOOL_COUNT }, (_, i) =>
  Object.entries(PLACE_BAR_SPOTS).map(([name, [right, back]]) => {
    const [x, z] = barSpot(i, right, back);
    return { x, z, r: PLACE_SPOT_RADIUS[name] };
  })
).flat();
