/**
 * The dance floor: a checkerboard of marble tiles with thin brass joints in a brass frame,
 * lying on the carpet. Sizes and colors live in dance-floor-constants.js.
 */
import * as THREE from "three";
import {
  DANCE_FLOOR_X,
  DANCE_FLOOR_Z,
  DANCE_FLOOR_WIDTH,
  DANCE_FLOOR_DEPTH,
  DANCE_FLOOR_TILE,
  DANCE_FLOOR_FRAME_WIDTH,
  DANCE_FLOOR_JOINT_WIDTH,
  DANCE_FLOOR_HEIGHT,
  DANCE_FLOOR_FRAME_HEIGHT,
  DANCE_FLOOR_MARBLE,
  DANCE_FLOOR_COLOR_BRASS,
  DANCE_FLOOR_ROUGHNESS,
} from "./dance-floor-constants.js";
import { metalMaterial } from "./ball-reflection.js";
import { receiveWallLamps } from "./wall-lamp-light.js";

const TILE_PIXELS = 256;

/** One marble tile at (x, y): ground color, soft clouds and a few wandering veins. */
function drawTile(ctx, x, y, [ground, vein]) {
  const size = TILE_PIXELS;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();
  ctx.fillStyle = ground;
  ctx.fillRect(x, y, size, size);
  for (let i = 0; i < 14; i++) {
    const cx = x + Math.random() * size;
    const cy = y + Math.random() * size;
    const cloud = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * (0.1 + Math.random() * 0.3));
    cloud.addColorStop(0, `rgba(${vein},${0.04 + Math.random() * 0.1})`);
    cloud.addColorStop(1, `rgba(${vein},0)`);
    ctx.fillStyle = cloud;
    ctx.fillRect(x, y, size, size);
  }
  for (let i = 0; i < 6; i++) {
    let px = x + Math.random() * size;
    let py = y + Math.random() * size;
    let angle = Math.random() * Math.PI * 2;
    ctx.strokeStyle = `rgba(${vein},${0.12 + Math.random() * 0.3})`;
    ctx.lineWidth = 0.5 + Math.random() * (i === 0 ? 3 : 1.2);
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let s = 0; s < 24; s++) {
      angle += (Math.random() - 0.5) * 0.9;
      px += Math.cos(angle) * 14;
      py += Math.sin(angle) * 14;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function marbleTexture(columns, rows) {
  const canvas = document.createElement("canvas");
  canvas.width = columns * TILE_PIXELS;
  canvas.height = rows * TILE_PIXELS;
  const ctx = canvas.getContext("2d");
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      drawTile(ctx, col * TILE_PIXELS, row * TILE_PIXELS, DANCE_FLOOR_MARBLE[(row + col) % 2]);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createDanceFloor() {
  const group = new THREE.Group();
  group.name = "dance-floor";
  group.position.set(DANCE_FLOOR_X, 0, DANCE_FLOOR_Z);

  const width = DANCE_FLOOR_WIDTH - 2 * DANCE_FLOOR_FRAME_WIDTH;
  const depth = DANCE_FLOOR_DEPTH - 2 * DANCE_FLOOR_FRAME_WIDTH;
  const columns = Math.round(DANCE_FLOOR_WIDTH / DANCE_FLOOR_TILE);
  const rows = Math.round(DANCE_FLOOR_DEPTH / DANCE_FLOOR_TILE);
  const marble = new THREE.MeshStandardMaterial({
    map: marbleTexture(columns, rows),
    roughness: DANCE_FLOOR_ROUGHNESS,
  });
  receiveWallLamps(marble);
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), marble);
  tiles.rotation.x = -Math.PI / 2;
  tiles.position.y = DANCE_FLOOR_HEIGHT;
  tiles.receiveShadow = true;
  group.add(tiles);

  const brass = metalMaterial({ color: DANCE_FLOOR_COLOR_BRASS, roughness: 0.35 });
  const strip = (w, d, x, z, height) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), brass);
    mesh.position.set(x, height / 2, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const frame = DANCE_FLOOR_FRAME_WIDTH;
  for (const side of [-1, 1]) {
    strip(DANCE_FLOOR_WIDTH, frame, 0, (side * (DANCE_FLOOR_DEPTH - frame)) / 2, DANCE_FLOOR_FRAME_HEIGHT);
    strip(frame, depth, (side * (DANCE_FLOOR_WIDTH - frame)) / 2, 0, DANCE_FLOOR_FRAME_HEIGHT);
  }
  // joints between the tiles, a hair above the marble
  const joint = DANCE_FLOOR_JOINT_WIDTH;
  const jointHeight = DANCE_FLOOR_HEIGHT + 0.001;
  for (let i = 1; i < columns; i++) strip(joint, depth, (i / columns - 0.5) * width, 0, jointHeight);
  for (let i = 1; i < rows; i++) strip(width, joint, 0, (i / rows - 0.5) * depth, jointHeight);
  return group;
}
