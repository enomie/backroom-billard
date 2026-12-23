/** The chess pieces: one merged geometry per type (from the prototype, prototype/3d_schachspiel.html). */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CHESS_SQUARE, CHESS_PIECE_STRETCH } from "./chess-table-constants.js";

const lathe = (points) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24);
const sphere = (r, y) => new THREE.SphereGeometry(r, 20, 14).translate(0, y, 0);
const block = (sx, sy, sz, x, y, z) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z);

/** The horse head (looks along −x). */
function horseHead() {
  const shape = new THREE.Shape();
  shape.moveTo(0.2, 0.55);
  shape.quadraticCurveTo(0.45, 0.9, 0.38, 1.4);
  shape.lineTo(0.3, 1.62);
  shape.lineTo(0.12, 1.45);
  shape.quadraticCurveTo(-0.25, 1.4, -0.45, 1.05);
  shape.lineTo(-0.48, 0.85);
  shape.quadraticCurveTo(-0.15, 0.82, -0.1, 0.55);
  shape.closePath();
  const head = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 });
  return head.center().scale(0.9, 0.9, 0.9).translate(0, 1.1, 0);
}

// keys as chess.js names the types; sizes in the prototype's units (a square is 2)
const PARTS = {
  p: () => [lathe([[0, 0], [0.55, 0], [0.55, 0.12], [0.42, 0.22], [0.38, 0.3], [0.24, 0.8], [0.28, 0.85], [0.22, 0.92], [0, 0.95]]), sphere(0.32, 1.15)],
  r: () => [
    lathe([[0, 0], [0.62, 0], [0.62, 0.18], [0.48, 0.3], [0.42, 0.4], [0.36, 1.1], [0.48, 1.25], [0.48, 1.45], [0.38, 1.45], [0.38, 1.28], [0, 1.28]]),
    ...[0, 1, 2, 3].map((i) => block(0.18, 0.22, 0.18, Math.cos((i * Math.PI) / 2) * 0.41, 1.52, Math.sin((i * Math.PI) / 2) * 0.41)),
  ],
  n: () => [lathe([[0, 0], [0.62, 0], [0.62, 0.18], [0.48, 0.32], [0.42, 0.48], [0.32, 0.6], [0, 0.6]]), horseHead()],
  b: () => [lathe([[0, 0], [0.6, 0], [0.6, 0.16], [0.46, 0.28], [0.4, 0.38], [0.28, 1.05], [0.38, 1.18], [0.36, 1.45], [0.18, 1.7], [0, 1.75]]), sphere(0.1, 1.83)],
  q: () => [
    lathe([[0, 0], [0.68, 0], [0.68, 0.18], [0.52, 0.3], [0.42, 0.45], [0.3, 1.35], [0.48, 1.6], [0.52, 1.8], [0.38, 1.78], [0, 1.78]]),
    sphere(0.14, 1.9),
    new THREE.TorusGeometry(0.35, 0.04, 10, 28).rotateX(Math.PI / 2).translate(0, 1.35, 0),
  ],
  k: () => [
    lathe([[0, 0], [0.72, 0], [0.72, 0.2], [0.55, 0.32], [0.45, 0.5], [0.34, 1.45], [0.52, 1.75], [0.5, 1.95], [0, 1.95]]),
    block(0.08, 0.32, 0.08, 0, 2.12, 0),
    block(0.24, 0.08, 0.08, 0, 2.14, 0),
  ],
};

/** @returns {Record<string, THREE.BufferGeometry>} in meters, standing on y = 0 */
export function pieceGeometries() {
  const s = CHESS_SQUARE / 2;
  return Object.fromEntries(
    Object.entries(PARTS).map(([type, parts]) => {
      const merged = mergeGeometries(parts().map((g) => (g.index ? g.toNonIndexed() : g)));
      return [type, merged.scale(s, s * CHESS_PIECE_STRETCH, s)];
    })
  );
}
