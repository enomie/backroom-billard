/** The chess pieces: one merged geometry per type, without overlaps (from the prototype, prototype/3d_schachspiel.html). */
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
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

/** A soft bump (1 at its middle) for sculpting the horse head. */
const bump = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));

/** How thick the head is at (x, y), as a factor: slim muzzle and ears, full neck and cheek, hollow eye, nostril and mouth. */
function headThickness(x, y) {
  const muzzle = THREE.MathUtils.smoothstep(-x, 0.05, 0.5);
  const ears = THREE.MathUtils.smoothstep(y, 1.1, 1.4);
  const hollows = 0.34 * bump(x, y, -0.13, 1.02, 0.07, 0.055) + 0.22 * bump(x, y, -0.47, 0.72, 0.05, 0.045) + 0.16 * bump(x, y, 0.14, 0.78, 0.06, 0.3);
  const cheek = 0.22 * bump(x, y, -0.08, 0.86, 0.17, 0.16) + 0.1 * bump(x, y, -0.14, 1.12, 0.1, 0.05);
  return (1 - 0.42 * muzzle) * (1 - 0.55 * ears) + cheek - hollows;
}

/** The horse head with neck and mane (looks along −x), one closed body standing on y = 0.6. */
function horseHead() {
  const shape = new THREE.Shape();
  shape.moveTo(0.27, 0);
  shape.quadraticCurveTo(0.4, 0.14, 0.43, 0.34);
  // the mane: locks down the back of the neck
  shape.lineTo(0.36, 0.4);
  shape.quadraticCurveTo(0.47, 0.46, 0.46, 0.62);
  shape.lineTo(0.38, 0.65);
  shape.quadraticCurveTo(0.47, 0.75, 0.42, 0.9);
  shape.lineTo(0.34, 0.91);
  shape.quadraticCurveTo(0.39, 1.02, 0.29, 1.13);
  shape.lineTo(0.22, 1.11);
  shape.quadraticCurveTo(0.22, 1.2, 0.13, 1.25);
  // the ears
  shape.quadraticCurveTo(0.17, 1.37, 0.12, 1.48);
  shape.quadraticCurveTo(0.02, 1.4, -0.02, 1.25);
  // forehead and nose
  shape.quadraticCurveTo(-0.14, 1.24, -0.23, 1.13);
  shape.quadraticCurveTo(-0.38, 0.95, -0.52, 0.85);
  shape.quadraticCurveTo(-0.62, 0.76, -0.57, 0.64);
  // lips, mouth and chin
  shape.quadraticCurveTo(-0.53, 0.56, -0.45, 0.57);
  shape.lineTo(-0.35, 0.66);
  shape.lineTo(-0.39, 0.55);
  shape.quadraticCurveTo(-0.3, 0.5, -0.22, 0.56);
  // jaw, throat and chest
  shape.quadraticCurveTo(0.04, 0.66, 0.01, 0.83);
  shape.quadraticCurveTo(-0.01, 0.62, -0.19, 0.45);
  shape.quadraticCurveTo(-0.37, 0.25, -0.27, 0);
  shape.closePath();
  const flat = new THREE.ExtrudeGeometry(shape, { depth: 0.34, curveSegments: 8, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.05, bevelThickness: 0.09 });
  flat.translate(0, 0, -0.17);
  // finer triangles, so that the thickness can be shaped over the sides
  const head = new TessellateModifier(0.07, 8).modify(flat);
  const position = head.attributes.position;
  for (let v = 0; v < position.count; v++) position.setZ(v, position.getZ(v) * headThickness(position.getX(v), position.getY(v)));
  head.computeBoundingBox();
  head.translate(0, 0.6 - head.boundingBox.min.y, 0); // stands on the foot
  return toCreasedNormals(head, Math.PI / 4);
}

// keys as chess.js names the types; sizes in the prototype's units (a square is 2)
const PARTS = {
  p: () => [lathe([[0, 0], [0.55, 0], [0.55, 0.12], [0.42, 0.22], [0.38, 0.3], [0.24, 0.8], [0.28, 0.85], ...ball(1.15, 0.32, 0.22)])],
  r: () => [
    lathe([[0, 0], [0.62, 0], [0.62, 0.18], [0.48, 0.3], [0.42, 0.4], [0.36, 1.1], [0.48, 1.25], [0.48, 1.45], [0.38, 1.45], [0.38, 1.28], [0, 1.28]]),
    ...[0, 1, 2, 3].map((i) => merlon((i * Math.PI) / 2)),
  ],
  n: () => [lathe([[0, 0], [0.62, 0], [0.62, 0.18], [0.48, 0.32], [0.42, 0.45], [0.38, 0.52], [0.44, 0.56], [0.42, 0.6], [0, 0.6]]), horseHead()],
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
