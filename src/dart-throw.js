/**
 * What a thrown dart hits and what it counts: pure geometry in the machine's local frame (dart-constants.js).
 */
import * as C from "./dart-constants.js";
import { WAINSCOT_HEIGHT } from "./room-constants.js";

const SECTOR = (Math.PI * 2) / C.BOARD_NUMBERS.length;

/** The field at [dx, dy] from the middle of the board (up = +y): { points, label }. */
export function boardScore(dx, dy) {
  const share = Math.hypot(dx, dy) / C.BOARD_RADIUS;
  const turn = (Math.atan2(dx, dy) + Math.PI * 2) % (Math.PI * 2); // clockwise from the top
  const number = C.BOARD_NUMBERS[Math.round(turn / SECTOR) % C.BOARD_NUMBERS.length];
  const field = (factor) => ({ points: number * factor, label: `${["", "", "D", "T"][factor]}${number}` });
  if (share <= C.BOARD_BULLSEYE) return { points: 50, label: "50" };
  if (share <= C.BOARD_BULL) return { points: 25, label: "25" };
  if (share > C.BOARD_DOUBLE[1]) return { points: 0, label: "0" };
  if (share >= C.BOARD_DOUBLE[0]) return field(2);
  if (share >= C.BOARD_TRIPLE[0] && share <= C.BOARD_TRIPLE[1]) return field(3);
  return field(1);
}

/** `value` pushed off a wire at `wire`, to the side it is already nearer to. */
const besideWire = (value, wire, width) => (Math.abs(value - wire) < width ? wire + (value < wire ? -width : width) : value);

/** A point on the wires does not stay there: the dart's point slides off into the field on one side. [dx, dy] as above. */
export function slideOffWire(dx, dy) {
  let radius = Math.hypot(dx, dy);
  let turn = Math.atan2(dx, dy);
  for (const share of [C.BOARD_BULLSEYE, C.BOARD_BULL, ...C.BOARD_TRIPLE, ...C.BOARD_DOUBLE]) radius = besideWire(radius, share * C.BOARD_RADIUS, C.WIRE_WIDTH);
  // the spokes run from the bull to the outer edge, halfway between the middles of the numbers
  if (radius > C.BOARD_BULL * C.BOARD_RADIUS && radius < C.BOARD_RADIUS) {
    const spoke = (Math.floor(turn / SECTOR) + 0.5) * SECTOR;
    turn = besideWire(turn, spoke, C.WIRE_WIDTH / radius);
  }
  return [Math.sin(turn) * radius, Math.cos(turn) * radius];
}

/**
 * Where a dart thrown at [x, y] ends: its depth from the wall, the material ("board", "wood", "metal") and the points.
 * Wood and the board hold the dart, metal (brass, the coin door, the glass of the desk, the bare wall) throws it off.
 */
export function impactAt(x, y) {
  const hit = (z, material, score = { points: 0, label: "0" }) => ({ x, y, z, material, points: score.points, label: score.label });
  const { DART_WIDTH: W, DART_DEPTH: D, DART_TOP_DEPTH: T, DART_FRONT_HEIGHT: F, DART_DESK_HEIGHT: K, DART_HEIGHT: H } = C;
  if (Math.abs(x) <= W / 2 && y <= H) {
    const inner = W / 2 - C.DART_SIDE_THICKNESS;
    const headBottom = H - C.DART_HEAD_HEIGHT;
    if (y < F) {
      const coinDoor = Math.abs(x) <= 0.11 && y >= 0.65 && y <= 0.89;
      return coinDoor ? hit(D + 0.013, "metal") : hit(D, "wood");
    }
    if (y < K) return hit(D - ((y - F) / (K - F)) * (D - T), "metal"); // the sloping desk
    if (Math.abs(x) >= inner || y >= headBottom) return hit(T, "wood");
    if (y >= headBottom - C.DART_LIP_HEIGHT) return hit(T, "wood"); // the lip before the tube
    const dy = y - C.BOARD_CENTER_HEIGHT;
    const radius = Math.hypot(x, dy);
    if (Math.abs(radius - C.BOARD_DISC_RADIUS) <= 0.008) return hit(C.BOARD_FACE_Z, "metal"); // the brass ring
    if (radius > C.BOARD_DISC_RADIUS) return hit(C.DART_BACK_THICKNESS, "wood");
    const [onX, onY] = slideOffWire(x, dy);
    return { ...hit(C.BOARD_FACE_Z, "board", boardScore(onX, onY)), x: onX, y: C.BOARD_CENTER_HEIGHT + onY };
  }
  return hit(0, y <= WAINSCOT_HEIGHT ? "wood" : "metal"); // the paneling holds a dart, the plaster above does not
}
