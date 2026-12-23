/** The chess pieces: one merged geometry per type, without overlaps (from the prototype, prototype/3d_schachspiel.html). */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CHESS_SQUARE, CHESS_PIECE_STRETCH } from "./chess-table-constants.js";

// No part may reach into another one: in glass every face inside a piece would show.
const lathe = (points) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24);

/** Profile points of a ball around (0, cy), from radius `from` up to its top. */
function ball(cy, r, from) {
  const start = -Math.acos(from / r);
  return Array.from({ length: 12 }, (_, i) => {
    const a = start + ((Math.PI / 2 - start) * i) / 11;
    return [i === 11 ? 0 : r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/** A battlement of the rook: a piece of a ring around the angle `a`, standing on the rim. */
function merlon(a) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.48, a - 0.25, a + 0.25, false);
  shape.absarc(0, 0, 0.38, a + 0.25, a - 0.25, true);
  return new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 1.45, 0);
}

/** The king's cross, in one part. */
function cross() {
  const points = [[-0.04, 1.95], [0.04, 1.95], [0.04, 2.1], [0.12, 2.1], [0.12, 2.18], [0.04, 2.18], [0.04, 2.28], [-0.04, 2.28], [-0.04, 2.18], [-0.12, 2.18], [-0.12, 2.1], [-0.04, 2.1]];
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }).translate(0, 0, -0.04);
}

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
  head.center().scale(0.9, 0.9, 0.9);
  head.computeBoundingBox();
  return head.translate(0, 0.6 - head.boundingBox.min.y, 0); // stands on the foot
}

// keys as chess.js names the types; sizes in the prototype's units (a square is 2)
const PARTS = {
  p: () => [lathe([[0, 0], [0.55, 0], [0.55, 0.12], [0.42, 0.22], [0.38, 0.3], [0.24, 0.8], [0.28, 0.85], ...ball(1.15, 0.32, 0.22)])],
  r: () => [
    lathe([[0, 0], [0.62, 0], [0.62, 0.18], [0.48, 0.3], [0.42, 0.4], [0.36, 1.1], [0.48, 1.25], [0.48, 1.45], [0.38, 1.45], [0.38, 1.28], [0, 1.28]]),
    ...[0, 1, 2, 3].map((i) => merlon((i * Math.PI) / 2)),
  ],
  n: () => [lathe([[0, 0], [0.62, 0], [0.62, 0.18], [0.48, 0.32], [0.42, 0.48], [0.32, 0.6], [0, 0.6]]), horseHead()],
  b: () => [lathe([[0, 0], [0.6, 0], [0.6, 0.16], [0.46, 0.28], [0.4, 0.38], [0.28, 1.05], [0.38, 1.18], [0.36, 1.45], [0.18, 1.7], ...ball(1.83, 0.1, 0.06)])],
  q: () => [
    lathe([[0, 0], [0.68, 0], [0.68, 0.18], [0.52, 0.3], [0.42, 0.45], [0.305, 1.31], [0.38, 1.32], [0.39, 1.35], [0.38, 1.38], [0.329, 1.39], [0.48, 1.6], [0.52, 1.8], [0.38, 1.78], ...ball(1.9, 0.14, 0.08)]),
  ],
  k: () => [lathe([[0, 0], [0.72, 0], [0.72, 0.2], [0.55, 0.32], [0.45, 0.5], [0.34, 1.45], [0.52, 1.75], [0.5, 1.95], [0, 1.95]]), cross()],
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
