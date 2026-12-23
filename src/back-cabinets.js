/**
 * The cabinets under the back bar: a row of doors in the wood of the paneling with its baseboard, on top a black
 * marble plate. Local frame of the back bar: origin on the floor at the wall, +z into the room, +x along the wall.
 * Dimensions: bar-constants.js. See _docs/bar.md.
 */
import * as THREE from "three";
import { panelTexture, baseboardGeometry } from "./room.js";
import { glossyWoodMaterial, woodTexture } from "./wood.js";
import { marbleMaterial, slabGeometry } from "./bar.js";
import { metalMaterial } from "./ball-reflection.js";
import { WAINSCOT_COLOR, WAINSCOT_WOOD_BASE } from "./room-constants.js";
import {
  BAR_HEIGHT,
  BAR_TOP_THICKNESS,
  BAR_TOP_EDGE_ROUND,
  BAR_COLOR_GOLD,
  BACKBAR_WIDTH,
  BACKBAR_FRAME_WIDTH,
  CABINET_DEPTH,
  CABINET_DOORS,
  CABINET_TOP_OVERHANG,
  CABINET_TOP_CORNER_RADIUS,
  CABINET_COLOR_MARBLE_GROUND,
  CABINET_COLOR_MARBLE_VEIN,
} from "./bar-constants.js";

export function createBackCabinets() {
  const group = new THREE.Group();
  group.name = "back-cabinets";
  const topWidth = BACKBAR_WIDTH + 2 * BACKBAR_FRAME_WIDTH;
  const topDepth = CABINET_DEPTH + CABINET_TOP_OVERHANG;
  const width = topWidth - 2 * CABINET_TOP_OVERHANG;
  const height = BAR_HEIGHT - BAR_TOP_THICKNESS;

  // the body: one door panel per door in front, one panel on each side
  const doorWidth = width / CABINET_DOORS;
  const panel = (panelWidth, repeat) => {
    const map = panelTexture(panelWidth, height);
    map.repeat.set(repeat, 1);
    return glossyWoodMaterial(map, WAINSCOT_COLOR);
  };
  const front = panel(doorWidth, CABINET_DOORS);
  const side = panel(CABINET_DEPTH, 1);
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, CABINET_DEPTH), [side, side, side, side, front, side]);
  body.position.set(0, height / 2, CABINET_DEPTH / 2);
  group.add(body);

  // baseboard around the front and both sides, mitred at the two front corners
  const trim = glossyWoodMaterial(woodTexture({ base: WAINSCOT_WOOD_BASE, dark: "30,12,4", light: "150,80,45" }));
  const baseboard = (length, x, z, turn, mitreStart, mitreEnd) => {
    const mesh = new THREE.Mesh(baseboardGeometry(length, mitreStart, mitreEnd), trim);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = turn;
    group.add(mesh);
  };
  baseboard(width, 0, CABINET_DEPTH, -Math.PI / 2, true, true); // front: its start is at +x
  baseboard(CABINET_DEPTH, width / 2, CABINET_DEPTH / 2, 0, false, true); // right side
  baseboard(CABINET_DEPTH, -width / 2, CABINET_DEPTH / 2, Math.PI, true, false); // left side

  // a brass knob per door, near the edge where the doors of a pair meet
  const brass = metalMaterial({ color: BAR_COLOR_GOLD, roughness: 0.22 });
  const knob = new THREE.SphereGeometry(0.018, 16, 12);
  for (let i = 0; i < CABINET_DOORS; i++) {
    const mesh = new THREE.Mesh(knob, brass);
    const towards = i % 2 === 0 ? 1 : -1;
    mesh.position.set((i + 0.5) * doorWidth - width / 2 + towards * (doorWidth / 2 - 0.1), height * 0.6, CABINET_DEPTH + 0.015);
    group.add(mesh);
  }

  // the top: square at the wall, rounded corners in front (the shape's -y is the front)
  const w = topWidth / 2;
  const d = topDepth / 2;
  const r = CABINET_TOP_CORNER_RADIUS;
  const shape = new THREE.Shape();
  shape.moveTo(-w, d);
  shape.lineTo(-w, -d + r);
  shape.quadraticCurveTo(-w, -d, -w + r, -d);
  shape.lineTo(w - r, -d);
  shape.quadraticCurveTo(w, -d, w, -d + r);
  shape.lineTo(w, d);
  const marble = marbleMaterial(0xffffff, CABINET_COLOR_MARBLE_GROUND, CABINET_COLOR_MARBLE_VEIN);
  const top = new THREE.Mesh(slabGeometry(shape), marble);
  top.position.set(0, height + BAR_TOP_EDGE_ROUND, d);
  group.add(top);
  return group;
}
