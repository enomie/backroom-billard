/**
 * Soft dark patches on the floor under furniture and instruments. They stand outside the cones of
 * the table lamps (the only lights that cast shadows), so without these they look pasted on.
 */
import * as THREE from "three";

const HEIGHT = 0.004; // above the carpet, or they z-fight

let texture = null;
function blobTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0,0,0,1)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.75)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** An oval shadow of width × depth (m) on the floor, in the parent's frame (origin on the floor). */
export function addContactShadow(parent, x, z, width, depth = width, opacity = 0.7) {
  texture ??= blobTexture();
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, HEIGHT, z);
  mesh.raycast = () => {}; // never in the way of a click
  parent.add(mesh);
  return mesh;
}
