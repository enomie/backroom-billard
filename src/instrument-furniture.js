/** The wooden furniture beside the instruments: one model of the small round table, and a stool. */
import * as THREE from "three";
import { woodTexture, glossyWoodMaterial } from "./wood.js";

let material = null;
function wood() {
  if (material) return material;
  const map = woodTexture({ base: "#8a5a36" });
  material = glossyWoodMaterial(map);
  // (the corners are dark: a little of its own colour keeps the wood visible)
  material.emissive.set(0xffffff);
  material.emissiveMap = map;
  material.emissiveIntensity = 0.2;
  return material;
}

function part(parent, geometry, x, y, z) {
  const mesh = new THREE.Mesh(geometry, wood());
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** The small round table: top, column and a round foot. */
export function addSideTable(parent, [x, z, height, radius]) {
  part(parent, new THREE.CylinderGeometry(radius, radius, 0.025, 32), x, height - 0.0125, z);
  part(parent, new THREE.CylinderGeometry(0.02, 0.02, height - 0.025, 16), x, (height - 0.025) / 2, z);
  part(parent, new THREE.CylinderGeometry(0.14, 0.15, 0.025, 32), x, 0.0125, z);
}

/** A stool: a round seat on four splayed legs, held by a ring. */
export function addWoodStool(parent, [x, z, height, radius], thickness = 0.06) {
  part(parent, new THREE.CylinderGeometry(radius, radius - 0.01, thickness, 32), x, height - thickness / 2, z);
  const legs = height - thickness;
  const [top, bottom] = [radius * 0.6, radius * 0.95]; // how far out the legs stand
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
    const leg = part(parent, new THREE.CylinderGeometry(0.022, 0.017, Math.hypot(legs, bottom - top), 12), x + (dx * (top + bottom)) / 2, legs / 2, z + (dz * (top + bottom)) / 2);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx * (top - bottom), legs, dz * (top - bottom)).normalize());
  }
  const ringAt = legs * 0.3;
  part(parent, new THREE.TorusGeometry(bottom - (bottom - top) * 0.3, 0.012, 8, 32), x, ringAt, z).rotation.x = Math.PI / 2;
}
