/**
 * The dart machine (a plain mahogany cabinet in the style of the 1960s) with its brass throw line and
 * two side tables. Dimensions: dart-constants.js, see _docs/dart.md.
 */
import * as THREE from "three";
import * as C from "./dart-constants.js";
import { wainscotWoodMaterial } from "./wood.js";
import { glowTexture } from "./glow.js";
import { createDart } from "./dart-model.js";
import { metalMaterial } from "./ball-reflection.js";
import { addSideTable } from "./instrument-furniture.js";
import { addContactShadow } from "./contact-shadow.js";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";

const FONT = "Limelight, serif";

/** A flat panel with a drawing on a canvas of `pixels` per meter; `lit` glows by itself. */
function panel(width, height, draw, { lit = false, pixels = 1600 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * pixels);
  canvas.height = Math.round(height * pixels);
  const ctx = canvas.getContext("2d");
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const paint = () => {
    draw(ctx, canvas.width, canvas.height);
    map.needsUpdate = true;
  };
  paint();
  document.fonts.load(`40px ${FONT}`).then(paint); // (again once the lettering's font is there)
  const material = lit ? new THREE.MeshBasicMaterial({ map, color: 0xd8d0c0 }) : new THREE.MeshStandardMaterial({ map, roughness: 0.4 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.userData.repaint = paint;
  return mesh;
}

function lettering(ctx, text, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function drawBoard(ctx, size) {
  const c = size / 2;
  const R = (C.BOARD_RADIUS / C.BOARD_DISC_RADIUS) * c;
  const step = (Math.PI * 2) / C.BOARD_NUMBERS.length;
  const circle = (r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();
  };
  circle(c, "#14100d");
  C.BOARD_NUMBERS.forEach((number, i) => {
    const from = -Math.PI / 2 + (i - 0.5) * step;
    const sector = (share, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, share * R, from, from + step);
      ctx.fill();
    };
    const ring = i % 2 ? "#2f6b3c" : "#a4271f";
    const field = i % 2 ? "#d9c9a3" : "#1c1815";
    sector(C.BOARD_DOUBLE[1], ring);
    sector(C.BOARD_DOUBLE[0], field);
    sector(C.BOARD_TRIPLE[1], ring);
    sector(C.BOARD_TRIPLE[0], field);
    const angle = i * step;
    const at = (R + c) / 2;
    lettering(ctx, String(number), c + Math.sin(angle) * at, c - Math.cos(angle) * at, size * 0.06, "#e8dcc0");
  });
  circle(C.BOARD_BULL * R, "#2f6b3c");
  circle(C.BOARD_BULLSEYE * R, "#a4271f");
  // the wires
  ctx.strokeStyle = "#b9b2a4";
  ctx.lineWidth = size * 0.0025;
  for (const share of [C.BOARD_BULLSEYE, C.BOARD_BULL, ...C.BOARD_TRIPLE, ...C.BOARD_DOUBLE]) {
    ctx.beginPath();
    ctx.arc(c, c, share * R, 0, Math.PI * 2);
    ctx.stroke();
  }
  C.BOARD_NUMBERS.forEach((_, i) => {
    const angle = (i + 0.5) * step;
    ctx.beginPath();
    ctx.moveTo(c + Math.sin(angle) * C.BOARD_BULL * R, c - Math.cos(angle) * C.BOARD_BULL * R);
    ctx.lineTo(c + Math.sin(angle) * R, c - Math.cos(angle) * R);
    ctx.stroke();
  });
  // the neon light comes from above: a little darker towards the bottom
  const fall = ctx.createLinearGradient(0, 0, 0, size);
  fall.addColorStop(0, "rgba(0,0,0,0)");
  fall.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = fall;
  ctx.fillRect(0, 0, size, size);
}

/** The segments of each figure: top, upper right, lower right, bottom, lower left, upper left, middle. */
const SEGMENTS = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];

/** A score display behind red glass: three digits, lit where `value` says so (null: dark). */
function drawDisplay(ctx, w, h, value) {
  ctx.fillStyle = "#1a0503";
  ctx.fillRect(0, 0, w, h);
  const digits = value === null ? "" : String(value).padStart(3, " ");
  const digit = w / 3.4;
  const [dw, dh] = [digit * 0.55, h * 0.68];
  ctx.lineWidth = h * 0.09;
  for (let i = 0; i < 3; i++) {
    const x = w / 2 + (i - 1) * digit - dw / 2;
    const y = (h - dh) / 2;
    const [l, r, t, m, b] = [x, x + dw, y, y + dh / 2, y + dh];
    const lines = { a: [l, t, r, t], b: [r, t, r, m], c: [r, m, r, b], d: [l, b, r, b], e: [l, m, l, b], f: [l, t, l, m], g: [l, m, r, m] };
    const lit = SEGMENTS[digits[i]] ?? "";
    for (const [name, [x1, y1, x2, y2]] of Object.entries(lines)) {
      ctx.strokeStyle = lit.includes(name) ? "#ff3b22" : "#3a0d08";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
}

/** The painted front below the coin door: a cream field with lettering and two bundles of darts. */
function drawFront(ctx, w, h) {
  ctx.fillStyle = "#c7b083";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#3b1a0c";
  ctx.lineWidth = w * 0.02;
  ctx.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07);
  lettering(ctx, "BACKROOM", w / 2, h * 0.17, w * 0.13, "#7a1d14");
  lettering(ctx, "· DARTS ·", w / 2, h * 0.3, w * 0.09, "#1f3352");
  const [cx, cy, r] = [w / 2, h * 0.67, Math.min(w * 0.27, h * 0.27)];
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = ["#7a1d14", "#c58a2b", "#1f3352", "#c58a2b"][i % 4];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, i % 2 ? r * 0.75 : r, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#c7b083";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

/** @param {THREE.Scene} scene */
export function createDartMachine(scene) {
  const root = new THREE.Group();
  root.name = "dart-machine";
  root.position.set(C.DART_X, 0, C.DART_Z);
  root.rotation.y = C.DART_TURN;

  const wood = wainscotWoodMaterial();
  wood.map.wrapS = wood.map.wrapT = THREE.RepeatWrapping; // (the cabinet's side profile has its uvs in meters)
  const metal = metalMaterial({ color: 0x8d877c, roughness: 0.45 });
  const brass = metalMaterial({ color: 0xb08d4a, roughness: 0.35 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0b0a, roughness: 0.55 });
  const red = new THREE.MeshStandardMaterial({ color: 0x9a1a12, emissive: 0x9a1a12, emissiveIntensity: 0.35, roughness: 0.25 });
  const lampOff = new THREE.MeshStandardMaterial({ color: 0x4a1008, roughness: 0.2 });
  const add = (mesh, x, y, z, parent = root) => {
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const box = (sx, sy, sz, material, x, y, z, parent) => add(new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material), x, y, z, parent);

  const { DART_WIDTH: W, DART_DEPTH: D, DART_TOP_DEPTH: T, DART_FRONT_HEIGHT: F, DART_DESK_HEIGHT: K, DART_HEIGHT: H, DART_SIDE_THICKNESS: S } = C;

  // a solid whose side view is drawn in (z, y) and pushed through a width, from `left` on
  const solid = (points, width, left) => {
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y))), { depth: width, bevelEnabled: false });
    geometry.rotateY(-Math.PI / 2); // the shape's x becomes z, the extrusion runs along −x
    // (front, desk and top come with their uvs crosswise: swapped, the grain runs up them as it does on the sides)
    const { start, count } = geometry.groups[1];
    const uv = geometry.attributes.uv;
    for (let i = start; i < start + count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
    return add(new THREE.Mesh(geometry, wood), left + width, 0, 0);
  };
  // the side walls, each in one piece from the floor to the top, and the cabinet with its sloping desk between them
  const sideProfile = [[0, 0], [D, 0], [D, F], [T, K], [T, H], [0, H]];
  for (const left of [-W / 2, W / 2 - S]) solid(sideProfile, S, left);
  const inner = W - 2 * S;
  solid([[0, 0], [D, 0], [D, F], [T, K], [0, K]], inner, -inner / 2);

  // above the desk a niche: the thin black back with the board, and the head with the lit sign
  const signHeight = C.DART_HEAD_HEIGHT;
  const headBottom = H - signHeight;
  box(inner, headBottom - K, C.DART_BACK_THICKNESS, black, 0, (K + headBottom) / 2, C.DART_BACK_THICKNESS / 2);
  box(inner, signHeight, T, wood, 0, H - signHeight / 2, T / 2);

  // the neon tube under the head and its glow, behind a lip of wood: it lights the board and is not seen from the front
  box(inner, C.DART_LIP_HEIGHT, C.DART_LIP_THICKNESS, wood, 0, headBottom - C.DART_LIP_HEIGHT / 2, T - C.DART_LIP_THICKNESS / 2);
  const tubeZ = T - C.DART_LIP_THICKNESS - C.DART_NEON_RADIUS - 0.008;
  const tubeY = headBottom - C.DART_NEON_RADIUS;
  const tube = new THREE.CylinderGeometry(C.DART_NEON_RADIUS, C.DART_NEON_RADIUS, inner - 0.02, 16).rotateZ(Math.PI / 2);
  add(new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: C.DART_NEON_COLOR, toneMapped: false })), 0, tubeY, tubeZ);
  // (the glow is a flat patch on the underside of the head, facing down: nothing of it is seen from above)
  const glowDepth = T - C.DART_LIP_THICKNESS - C.DART_BACK_THICKNESS;
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(inner, glowDepth).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: glowTexture(), color: C.DART_NEON_COLOR, transparent: true, opacity: C.DART_NEON_GLOW, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  glow.raycast = () => {};
  add(glow, 0, headBottom - 0.001, C.DART_BACK_THICKNESS + glowDepth / 2);

  const sign = panel(W - 0.12, signHeight - 0.05, (ctx, w, h) => {
    ctx.fillStyle = "#e6c889";
    ctx.fillRect(0, 0, w, h);
    lettering(ctx, "DARTS", w / 2, h * 0.54, h * 0.72, "#7a1d14");
  }, { lit: true });
  add(sign, 0, H - signHeight / 2, T + 0.002);

  // the board, in a brass ring
  const board = panel(C.BOARD_DISC_RADIUS * 2, C.BOARD_DISC_RADIUS * 2, (ctx, size) => drawBoard(ctx, size), { lit: true, pixels: 1900 }); // (lit by the neon tube: it shows in the dark)
  board.geometry.dispose();
  board.geometry = new THREE.CircleGeometry(C.BOARD_DISC_RADIUS, 64);
  add(board, 0, C.BOARD_CENTER_HEIGHT, C.BOARD_FACE_Z);
  add(new THREE.Mesh(new THREE.TorusGeometry(C.BOARD_DISC_RADIUS, 0.008, 12, 64), brass), 0, C.BOARD_CENTER_HEIGHT, C.BOARD_FACE_Z);

  // the desk: four score displays, players 1 and 3 on the left, 2 and 4 on the right, each with its lamp
  const desk = new THREE.Group();
  desk.position.set(0, (F + K) / 2, (D + T) / 2);
  desk.rotation.x = -Math.PI / 2 + Math.atan2(K - F, D - T); // local +z out of the desk, +y up the slope
  root.add(desk);
  const length = Math.hypot(K - F, D - T);
  box(W - 0.08, length - 0.04, 0.008, black, 0, 0, 0.002, desk);
  const scores = [null, null, null, null];
  const displays = [];
  const lamps = [];
  for (let player = 0; player < 4; player++) {
    const x = player % 2 ? 0.15 : -0.15;
    const y = player < 2 ? 0.07 : -0.065;
    const display = panel(0.16, 0.07, (ctx, w, h) => drawDisplay(ctx, w, h, scores[player]), { lit: true });
    displays.push(add(display, x + 0.025, y, 0.0075, desk));
    lamps.push(add(new THREE.Mesh(new THREE.SphereGeometry(0.016, 20, 12), lampOff), x - 0.09, y, 0.006, desk));
    const number = panel(0.035, 0.035, (ctx, w, h) => {
      ctx.fillStyle = "#c7b083";
      ctx.fillRect(0, 0, w, h);
      lettering(ctx, String(player + 1), w / 2, h * 0.55, h * 0.8, "#1c1815");
    });
    add(number, x + 0.13, y, 0.0075, desk);
  }

  // the front: the coin door with its slot and red button (the sign-up later), the painted field below
  box(0.22, 0.24, 0.012, metal, 0, 0.77, D + 0.006);
  box(0.19, 0.21, 0.006, black, 0, 0.77, D + 0.013);
  box(0.008, 0.045, 0.004, metal, -0.04, 0.81, D + 0.017);
  const button = add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 24, 12), red), 0.035, 0.74, D + 0.016);
  button.scale.z = 0.5;
  for (const side of [-1, 1]) {
    for (const up of [-1, 1]) add(new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), metal), side * 0.095, 0.77 + up * 0.105, D + 0.012);
  }
  add(panel(W - 0.1, 0.5, drawFront, { pixels: 1000 }), 0, 0.36, D + 0.002);

  const waiting = [[], [], [], []];
  // the darts wait in mahogany holders on the sides, point down, three of each player
  for (let player = 0; player < 4; player++) {
    const side = player % 2 ? 1 : -1;
    const y = C.DART_HOLDER_HEIGHTS[player < 2 ? 0 : 1];
    const x = side * (W / 2 + 0.014);
    box(0.028, 0.018, C.DART_HOLDER_SPACING * 3, wood, x, y - 0.009, C.DART_HOLDER_Z);
    for (let i = -1; i <= 1; i++) {
      const dart = add(createDart(player), x, y - C.DART_TIP, C.DART_HOLDER_Z + i * C.DART_HOLDER_SPACING);
      dart.rotation.y = Math.PI / 4 + i * 0.3;
      waiting[player].push(dart);
    }
  }

  // the throw line, the tables and the soft shadows
  box(C.THROW_LINE_WIDTH, 0.006, C.THROW_LINE_DEPTH, brass, 0, 0.003, C.BOARD_FACE_Z + C.THROW_DISTANCE);
  addContactShadow(root, 0, D / 2, W + 0.3, D + 0.3);
  for (const table of C.DART_TABLES) {
    addSideTable(root, table);
    addContactShadow(root, table[0], table[1], 0.6);
  }

  receiveWallLampsDeep(root);
  scene.add(root);

  const lampOn = new THREE.MeshBasicMaterial({ color: 0xff5a30, toneMapped: false });
  return {
    root,
    /** The score of a player (0 to 3) on his display; null = dark. */
    showScore(player, value) {
      if (scores[player] === value) return;
      scores[player] = value;
      displays[player].userData.repaint();
    },
    setLamp(player, on) {
      lamps[player].material = on ? lampOn : lampOff;
    },
    /** The darts of a player in their holder (away while he has them). */
    showDarts(player, inHolder) {
      for (const dart of waiting[player]) dart.visible = inHolder;
    },
  };
}
