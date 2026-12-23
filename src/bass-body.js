/**
 * The body of the double bass: an arched top with a rounded edge, purfling and f-holes, the ribs and
 * the back, varnished (painted textures). Its own frame: origin in the middle of the bottom edge,
 * y up, +z = out of the belly. Sizes: bass-constants.js.
 */
import * as THREE from "three";
import * as C from "./bass-constants.js";

const HEIGHT = C.BASS_BODY_HEIGHT;
const EDGE_Z = C.BASS_BODY_DEPTH / 2;

/** The right half of the outline from the bottom to the neck; every curve rises, so each height has one width. */
const curves = C.BASS_OUTLINE.map((points) => new THREE.CubicBezierCurve(...points.map((p) => new THREE.Vector2(...p))));
const outline = curves.flatMap((curve, i) => curve.getPoints(48).slice(i ? 1 : 0));

/** Half the width of the body at a height. */
function halfWidth(y) {
  const i = outline.findIndex((p) => p.y >= y);
  if (i <= 0) return outline[i === 0 ? 0 : outline.length - 1].x;
  const a = outline[i - 1];
  const b = outline[i];
  return a.x + (b.x - a.x) * ((y - a.y) / (b.y - a.y || 1));
}

/** How far the arched top stands out of the body's middle at (x, y). */
export function bellyZ(x, y) {
  const w = halfWidth(y);
  const u = w > 0 ? Math.min(1, Math.abs(x) / w) : 1;
  const along = Math.sin(Math.PI * THREE.MathUtils.clamp(y / HEIGHT, 0, 1));
  return EDGE_Z + C.BASS_BODY_ARCH * (1 - u * u) ** 0.7 * along ** 0.3;
}

/** A surface from rows of points, with texture coordinates from x and y. */
function grid(rows, columns, point) {
  const positions = [];
  const uvs = [];
  const index = [];
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      const [x, y, z, u = x / 0.7 + 0.5, v = y / HEIGHT] = point(r / rows, c / columns);
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const a = r * (columns + 1) + c;
      const b = a + columns + 1;
      index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The varnish painted on a canvas: color(x, y) in meters of the body gives [r, g, b]. */
function painted(color) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const context = canvas.getContext("2d");
  const image = context.createImageData(canvas.width, canvas.height);
  for (let j = 0; j < canvas.height; j++) {
    const y = (1 - j / (canvas.height - 1)) * HEIGHT;
    for (let i = 0; i < canvas.width; i++) {
      const rgb = color((i / (canvas.width - 1) - 0.5) * 0.7, y);
      image.data.set([...rgb, 255], (j * canvas.width + i) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smooth = (from, to, v) => THREE.MathUtils.smoothstep(v, from, to);
/** A little unevenness, the same on every run. */
const wobble = (v) => Math.sin(v * 1.7) * 0.5 + Math.sin(v * 4.3 + 1.3) * 0.3 + Math.sin(v * 11.1 + 4.1) * 0.2;

/** The top: fine spruce grain under a sunburst, amber in the middle, dark red-brown towards the edge. */
function topColor(x, y) {
  const w = halfWidth(y) || 0.01;
  const inner = Math.min(w - Math.abs(x), y, HEIGHT - y + 0.06); // distance from the edge
  const spread = Math.hypot(x / 0.25, (y - 0.45) / 0.55);
  const burst = Math.max(smooth(0.25, 1.15, spread), 1 - smooth(0, 0.09, inner));
  const base = burst < 0.55 ? mix(C.BASS_VARNISH[0], C.BASS_VARNISH[1], burst / 0.55) : mix(C.BASS_VARNISH[1], C.BASS_VARNISH[2], (burst - 0.55) / 0.45);
  const line = Math.max(0, Math.sin(x * 760 + wobble(x * 90) * 2.2 + wobble(y * 5) * 0.35)) ** 6;
  const shade = 1 - 0.22 * line + 0.05 * wobble(x * 55) + 0.025 * wobble(y * 23 + x * 40);
  return base.map((v) => v * shade);
}

/** Ribs, back and neck: flamed maple. */
function mapleColor(x, y) {
  const flame = wobble(y * 85 + wobble(x * 14) * 2.5);
  return mix(C.BASS_VARNISH[1], C.BASS_VARNISH[2], 0.55).map((v) => v * (1 + 0.22 * flame + 0.04 * wobble(x * 300)));
}

/** A flat mark lying on the arched top, from points (x, y) along its two sides. */
function inlay(left, right, material) {
  const geometry = grid(left.length - 1, 1, (t, s) => {
    const [x, y] = (s ? right : left)[Math.round(t * (left.length - 1))];
    return [x, y, bellyZ(x, y) + 0.0015];
  });
  const mesh = new THREE.Mesh(geometry, material);
  material.side = THREE.DoubleSide;
  return mesh;
}

/** One f-hole: a slim S that swells in the middle, a round eye at each end and the two nicks. */
function fHole(side, material) {
  const group = new THREE.Group();
  const curve = new THREE.CubicBezierCurve(new THREE.Vector2(0.082, 0.535), new THREE.Vector2(0.135, 0.585), new THREE.Vector2(0.09, 0.335), new THREE.Vector2(0.15, 0.31));
  const left = [];
  const right = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const half = 0.0025 + 0.0045 * Math.sin(Math.PI * t) ** 2;
    left.push([side * (p.x - tangent.y * half), p.y + tangent.x * half]);
    right.push([side * (p.x + tangent.y * half), p.y - tangent.x * half]);
  }
  group.add(inlay(left, right, material));
  const disc = (cx, cy, r) => {
    const a = [];
    const b = [];
    for (let i = 0; i <= 12; i++) {
      const angle = (i / 12) * Math.PI;
      a.push([side * cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
      b.push([side * cx + r * Math.cos(angle), cy - r * Math.sin(angle)]);
    }
    group.add(inlay(a, b, material));
  };
  disc(0.079, 0.53, 0.01);
  disc(0.153, 0.314, 0.014);
  const middle = curve.getPoint(0.5);
  for (const s of [-1, 1]) group.add(inlay([[side * middle.x, middle.y + 0.004], [side * (middle.x + s * 0.017), middle.y]], [[side * middle.x, middle.y - 0.004], [side * (middle.x + s * 0.017), middle.y]], material));
  return group;
}

/** @returns {{ group: THREE.Group, maple: THREE.Material }} the body and its maple (also for neck and scroll) */
export function createBassBody(ebony) {
  const group = new THREE.Group();
  const varnish = (map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18, side: THREE.DoubleSide });
  const top = varnish(painted(topColor));
  const maple = varnish(painted(mapleColor));
  const add = (geometry, material) => group.add(new THREE.Mesh(geometry, material));

  // top and back plate (the back is flat)
  const row = (t) => t * HEIGHT;
  add(grid(160, 40, (t, s) => { const y = row(t); const x = (s * 2 - 1) * halfWidth(y); return [x, y, bellyZ(x, y)]; }), top);
  add(grid(160, 2, (t, s) => { const y = row(t); return [(1 - s * 2) * halfWidth(y), y, -EDGE_Z]; }), maple);

  // the ribs, a little inside the edges of the plates, and the raised edges with their purfling
  const around = [...outline, ...outline.slice(0, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y))];
  const inset = (p, by) => [p.x - Math.sign(p.x) * Math.min(by, Math.abs(p.x)), p.y + (p.y < 0.02 ? by : 0)];
  add(grid(around.length - 1, 1, (t, s) => {
    const k = Math.round(t * (around.length - 1));
    const [x, y] = inset(around[k], 0.007);
    return [x, y, (s * 2 - 1) * EDGE_Z, s * 0.3 + 0.35, k / 120];
  }), maple);
  const loop = (z, by, radius, material) => {
    const path = new THREE.CurvePath();
    const points = around.map((p) => new THREE.Vector3(...inset(p, by), z));
    for (let i = 1; i < points.length; i++) if (points[i].distanceTo(points[i - 1]) > 1e-5) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
    add(new THREE.TubeGeometry(path, 600, radius, 8), material);
  };
  for (const z of [-EDGE_Z, EDGE_Z]) loop(z, 0, 0.0065, maple);
  loop(EDGE_Z + 0.004, 0.015, 0.0022, ebony);

  for (const side of [-1, 1]) group.add(fHole(side, ebony));
  return { group, maple };
}
