/**
 * The chess table: square walnut top on a black column, two wooden chairs with leather seats and a metal
 * chess-clock box with a coin slot. The game on it: chess-game.js. See _docs/chess-table.md.
 */
import { metalMaterial } from "./ball-reflection.js";
import { leatherMaterial } from "./seating.js";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { woodTexture, glossyWoodMaterial } from "./wood.js";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";
import { COIN_BOX_COLOR_METAL, COIN_BOX_COLOR_BUTTON, COIN_BOX_BUTTON_GLOW } from "./table-constants.js";
import * as C from "./chess-table-constants.js";

const box = (sx, sy, sz, x, y, z, radius = 0.006) => new RoundedBoxGeometry(sx, sy, sz, 2, radius).translate(x, y, z);

/** One chair (front = +z), split into wood and leather. */
function chairGeometries() {
  const w = C.CHESS_CHAIR_WIDTH;
  const d = C.CHESS_CHAIR_DEPTH;
  const seat = C.CHESS_CHAIR_SEAT_HEIGHT;
  const top = C.CHESS_CHAIR_BACK_HEIGHT;
  const leg = 0.038;
  const x = w / 2 - leg / 2;
  const z = d / 2 - leg / 2;
  const panel = 0.17;
  const railY = seat + 0.09;
  const wood = [];
  for (const sx of [-1, 1]) {
    wood.push(box(leg, seat - 0.05, leg, sx * x, (seat - 0.05) / 2, z)); // front leg
    wood.push(box(leg, top, leg, sx * x, top / 2, -z)); // back leg and back post
    wood.push(box(0.02, 0.03, d - 2 * leg, sx * x, 0.2, 0)); // side stretcher
  }
  wood.push(box(w - leg, 0.03, 0.02, 0, 0.24, z)); // front stretcher
  wood.push(box(w, 0.06, d, 0, seat - 0.07, 0)); // seat frame
  wood.push(box(w - leg, panel, 0.022, 0, top - panel / 2 - 0.005, -z)); // broad top board
  wood.push(box(w - leg, 0.035, 0.022, 0, railY, -z)); // lower back rail
  const slatLength = top - panel - railY;
  const inner = w - 2 * leg;
  for (let i = 0; i < C.CHESS_CHAIR_SLATS; i++) {
    const sx = -inner / 2 + ((i + 0.5) * inner) / C.CHESS_CHAIR_SLATS;
    wood.push(box(0.018, slatLength, 0.012, sx, railY + slatLength / 2, -z, 0.003));
  }
  const leather = box(w - 0.01, 0.06, d - leg, 0, seat - 0.03, leg / 2, 0.025);
  return { wood: mergeGeometries(wood), leather };
}

/** A dial: the long hand shows the minutes left (up = none), the thin one the seconds. */
function createDial() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const mid = size / 2;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const line = (angle, from, to, width) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(mid + Math.sin(angle) * from, mid - Math.cos(angle) * from);
    ctx.lineTo(mid + Math.sin(angle) * to, mid - Math.cos(angle) * to);
    ctx.stroke();
  };
  const show = (seconds) => {
    ctx.fillStyle = "#e6dcc0";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "#1a120a";
    for (let i = 0; i < 12; i++) line((i / 12) * Math.PI * 2, 48, 58, i % 3 === 0 ? 6 : 3);
    line((seconds / 3600) * Math.PI * 2, 0, 40, 7);
    line(((seconds % 60) / 60) * Math.PI * 2, 0, 50, 2);
    tex.needsUpdate = true;
  };
  return { tex, show };
}

/** The clock box (local frame: origin on its bottom, coin slot and button on +z, dials on -z). */
function createClock() {
  const clock = new THREE.Group();
  const w = C.CHESS_CLOCK_WIDTH;
  const h = C.CHESS_CLOCK_HEIGHT;
  const face = C.CHESS_CLOCK_DEPTH / 2;
  const r = C.CHESS_CLOCK_DIAL_RADIUS;
  const metal = metalMaterial({ color: COIN_BOX_COLOR_METAL, roughness: 0.38 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    clock.add(mesh);
    return mesh;
  };
  add(new RoundedBoxGeometry(w, h, C.CHESS_CLOCK_DEPTH, 3, 0.008), metal, 0, h / 2, 0);
  const dials = {};
  const rockers = {};
  for (const [color, side] of [["b", -1], ["w", 1]]) {
    const x = side * (w / 2 - r - 0.025);
    const dial = new THREE.MeshStandardMaterial({ map: (dials[color] = createDial()).tex, roughness: 0.3 });
    add(new THREE.CircleGeometry(r, 32).rotateY(Math.PI), dial, x, h / 2, -face - 0.001);
    add(new THREE.TorusGeometry(r, 0.004, 8, 32), metal, x, h / 2, -face - 0.001);
    // the rocker on top: up on the side whose time runs
    rockers[color] = add(new RoundedBoxGeometry(0.07, 0.016, 0.035, 2, 0.006), metal, x, h, 0);
  }
  add(new THREE.BoxGeometry(0.04, 0.006, 0.002), dark, 0, h * 0.72, face + 0.001);
  const red = new THREE.MeshStandardMaterial({ color: COIN_BOX_COLOR_BUTTON, emissive: COIN_BOX_COLOR_BUTTON, emissiveIntensity: COIN_BOX_BUTTON_GLOW, roughness: 0.25 });
  add(new THREE.SphereGeometry(0.014, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.45), red, 0, h * 0.35, face);
  const screw = new THREE.CylinderGeometry(0.003, 0.003, 0.003, 10).rotateX(Math.PI / 2);
  for (const sx of [-1, 1]) {
    for (const sy of [0.01, h - 0.01]) {
      for (const sz of [-1, 1]) add(screw, metal, sx * (w / 2 - 0.01), sy, sz * (face + 0.001));
    }
  }
  /** The times left (s) and the side to move. */
  const show = (remaining, turn) => {
    for (const color of ["w", "b"]) {
      dials[color].show(remaining[color]);
      rockers[color].position.y = h + (color === turn ? 0.012 : 0.004);
      rockers[color].updateMatrix(); // (the table is a static group)
    }
  };
  return { clock, show };
}

/** @param {THREE.Scene} scene */
export function createChessTable(scene) {
  const group = new THREE.Group();
  group.name = "chess-table";
  group.position.set(C.CHESS_TABLE_X, 0, C.CHESS_TABLE_Z);

  const walnut = glossyWoodMaterial(woodTexture({ base: "#4a3024", dark: "20,10,6", light: "130,100,80" }));
  const chairWood = glossyWoodMaterial(woodTexture({ base: "#5e351c", dark: "30,14,6", light: "145,90,50" }));
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.5, metalness: 0.4 });
  const leather = leatherMaterial();

  const add = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true; // no castShadow: it stands outside the lamp cones
    group.add(mesh);
    return mesh;
  };
  const t = C.CHESS_TABLE_TOP_THICKNESS;
  const columnHeight = C.CHESS_TABLE_HEIGHT - t - C.CHESS_BASE_HEIGHT;
  add(box(C.CHESS_TABLE_SIZE, t, C.CHESS_TABLE_SIZE, 0, C.CHESS_TABLE_HEIGHT - t / 2, 0), walnut);
  add(box(C.CHESS_COLUMN_SIZE, columnHeight, C.CHESS_COLUMN_SIZE, 0, C.CHESS_BASE_HEIGHT + columnHeight / 2, 0), black);
  add(box(C.CHESS_BASE_SIZE, C.CHESS_BASE_HEIGHT, C.CHESS_BASE_SIZE, 0, C.CHESS_BASE_HEIGHT / 2, 0, 0.005), black);

  const chair = chairGeometries();
  for (const side of [-1, 1]) {
    for (const mesh of [add(chair.wood, chairWood), add(chair.leather, leather)]) {
      mesh.position.z = side * C.CHESS_CHAIR_DISTANCE;
      mesh.rotation.y = side > 0 ? Math.PI : 0; // the front looks at the table
    }
  }

  const { clock, show: showClock } = createClock();
  clock.position.set(-(C.CHESS_TABLE_SIZE / 2 - C.CHESS_CLOCK_EDGE_GAP - C.CHESS_CLOCK_DEPTH / 2), C.CHESS_TABLE_HEIGHT, 0);
  clock.rotation.y = -Math.PI / 2; // slot and button look at the billiard table, the dials at the board
  group.add(clock);

  receiveWallLampsDeep(group);
  scene.add(group);
  return { showClock };
}
