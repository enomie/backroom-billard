/** The wooden furniture beside the instruments: one model of the small round table, and a stool. */
import * as THREE from "three";
import { mahoganyMaterial } from "./wood.js";

// (a material per piece: the wall lamps' light is patched into it once for each instrument)
function part(parent, material, geometry, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** The small round table: top, column and a round foot. */
export function addSideTable(parent, [x, z, height, radius]) {
  const wood = mahoganyMaterial();
  part(parent, wood, new THREE.CylinderGeometry(radius, radius, 0.025, 32), x, height - 0.0125, z);
  part(parent, wood, new THREE.CylinderGeometry(0.02, 0.02, height - 0.025, 16), x, (height - 0.025) / 2, z);
  part(parent, wood, new THREE.CylinderGeometry(0.14, 0.15, 0.025, 32), x, 0.0125, z);
}

/** A stool: a round seat on four splayed legs, held by a ring. */
export function addWoodStool(parent, [x, z, height, radius], thickness = 0.06) {
  const wood = mahoganyMaterial();
  part(parent, wood, new THREE.CylinderGeometry(radius, radius - 0.01, thickness, 32), x, height - thickness / 2, z);
  const legs = height - thickness;
  const [top, bottom] = [radius * 0.6, radius * 0.95]; // how far out the legs stand
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const [dx, dz] = [Math.cos(angle), Math.sin(angle)];
    const leg = part(parent, wood, new THREE.CylinderGeometry(0.022, 0.017, Math.hypot(legs, bottom - top), 12), x + (dx * (top + bottom)) / 2, legs / 2, z + (dz * (top + bottom)) / 2);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx * (top - bottom), legs, dz * (top - bottom)).normalize());
  }
  const ringAt = legs * 0.3;
  part(parent, wood, new THREE.TorusGeometry(bottom - (bottom - top) * 0.3, 0.012, 8, 32), x, ringAt, z).rotation.x = Math.PI / 2;
}
