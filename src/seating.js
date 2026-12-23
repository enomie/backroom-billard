/**
 * What all seats share: the green leather, the rounded round cushion and the bar stool
 * (the same one at the bar and at the double bass). Sizes: seating-constants.js.
 */
import * as THREE from "three";
import { metalMaterial } from "./ball-reflection.js";
import * as C from "./seating-constants.js";

let bump = null;

/** Fine leather grain as a bump map (one for all leather). */
function leatherBump() {
  if (bump) return bump;
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 110 + Math.random() * 90;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  bump = new THREE.CanvasTexture(c);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 4);
  return bump;
}

/** A new material each time: the wall lamps' light is patched into it once per piece of furniture. */
export function leatherMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: C.SEAT_COLOR_LEATHER,
    roughness: 0.5,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    bumpMap: leatherBump(),
    bumpScale: 0.6,
  });
}

/** A round padded cushion, its bottom at y = 0: rounded edges and a slightly domed top. */
export function roundCushionGeometry(radius, thickness) {
  const low = thickness * 0.2; // rounding of the lower edge
  const high = thickness * 0.45; // rounding of the upper edge
  const dome = thickness * 0.15;
  const side = thickness - dome;
  const points = [new THREE.Vector2(0, 0)];
  const arc = (cx, cy, r, from, to) => {
    for (let i = 0; i <= 8; i++) {
      const a = from + ((to - from) * i) / 8;
      points.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
  };
  arc(radius - low, low, low, -Math.PI / 2, 0);
  arc(radius - high, side - high, high, 0, Math.PI / 2);
  for (let i = 1; i <= 6; i++) {
    const r = (radius - high) * (1 - i / 6);
    points.push(new THREE.Vector2(r, side + dome * (1 - (r / (radius - high)) ** 2)));
  }
  return new THREE.LatheGeometry(points, 48);
}

/** The bar stool: a leather cushion on a silver column with a foot and a foot rest ring. */
export function addBarStool(parent, x, z) {
  const silver = metalMaterial({ color: C.BAR_STOOL_COLOR_METAL, roughness: 0.12 });
  const part = (geometry, material, y) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const column = C.BAR_STOOL_SEAT_HEIGHT - C.BAR_STOOL_SEAT_THICKNESS;
  part(new THREE.CylinderGeometry(C.BAR_STOOL_FOOT_RADIUS, C.BAR_STOOL_FOOT_RADIUS + 0.01, 0.025, 32), silver, 0.0125);
  part(new THREE.CylinderGeometry(C.BAR_STOOL_COLUMN_RADIUS, C.BAR_STOOL_COLUMN_RADIUS, column, 16), silver, column / 2);
  part(new THREE.TorusGeometry(C.BAR_STOOL_FOOT_RADIUS * 0.9, 0.012, 8, 32), silver, C.BAR_STOOL_RING_HEIGHT).rotation.x = Math.PI / 2;
  part(roundCushionGeometry(C.BAR_STOOL_SEAT_RADIUS, C.BAR_STOOL_SEAT_THICKNESS), leatherMaterial(), column);
}
