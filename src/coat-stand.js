/**
 * The coat stands beside the door (bentwood, in the style of Thonet) with jackets on their hooks and closed
 * umbrellas in their rings. Only looks. Dimensions and colors: coat-stand-constants.js.
 */
import * as THREE from "three";
import * as C from "./coat-stand-constants.js";
import { addContactShadow } from "./contact-shadow.js";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";

const RAD = Math.PI / 180;
const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** A bent rod through the points. */
const rod = (points, radius) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, radius, 10);

/** A rod bent in the upright plane at `angle`, points as [distance from the pole, height]; knobs on both ends. */
function arm(parent, material, angle, points, radius) {
  const group = new THREE.Group();
  group.rotation.y = angle * RAD;
  parent.add(group);
  add(group, rod(points.map(([r, y]) => v(0, y, r)), radius), material);
  for (const [r, y] of [points[0], points.at(-1)]) add(group, new THREE.SphereGeometry(radius * 1.25, 10, 8), material, 0, y, r);
}

function addStand(parent, wood) {
  add(parent, new THREE.CylinderGeometry(0.019, 0.024, 1.8, 20), wood, 0, 0.96, 0);
  // the turned tip
  const tip = [[0, 0], [0.022, 0], [0.012, 0.025], [0.028, 0.055], [0.022, 0.085], [0.008, 0.1], [0.012, 0.115], [0, 0.15]];
  add(parent, new THREE.LatheGeometry(tip.map(([r, y]) => new THREE.Vector2(r, y)), 20), wood, 0, 1.86, 0);
  for (const angle of [25, 115, 205, 295]) {
    arm(parent, wood, angle, [[0.015, 1.58], [0.06, 1.68], [0.17, 1.74], [0.245, 1.81], [0.235, 1.87], [0.19, 1.86]], 0.013);
  }
  for (const angle of [80, -80, 160, -160]) {
    arm(parent, wood, angle, [[0.015, 1.75], [0.035, 1.66], [0.09, 1.61], [0.155, 1.62], [0.18, 1.67]], 0.012);
  }
  // the legs run from the floor through the base ring, in to the pole and out to the umbrella ring
  for (const angle of [45, 135, 225, 315]) {
    arm(parent, wood, angle, [[0.27, 0.015], [0.19, 0.11], [0.09, 0.27], [0.055, 0.42], [0.1, 0.57], [0.17, 0.69]], 0.015);
  }
  for (const [radius, y, thickness] of [[0.17, 0.69, 0.013], [0.175, 0.125, 0.013], [0.115, 1.74, 0.008]]) {
    add(parent, new THREE.TorusGeometry(radius, thickness, 10, 48), wood, 0, y, 0).rotation.x = Math.PI / 2;
  }
}

/** A closed umbrella standing on its tip (the origin), its crook pointing to +x. */
function umbrella(color, materials) {
  const group = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide });
  add(group, new THREE.CylinderGeometry(0.006, 0.003, 0.08, 10), materials.brass, 0, 0.04, 0);
  const profile = [[0.006, 0.07], [0.026, 0.14], [0.046, 0.4], [0.052, 0.56], [0.04, 0.66], [0.008, 0.7]];
  const canopy = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const p = canopy.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const fold = 1 + 0.22 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 8); // the eight folds
    p.setXYZ(i, p.getX(i) * fold, p.getY(i), p.getZ(i) * fold);
  }
  canopy.computeVertexNormals();
  add(group, canopy, cloth);
  add(group, new THREE.CylinderGeometry(0.047, 0.045, 0.025, 32, 1, true), cloth, 0, 0.43, 0); // the strap around it
  add(group, new THREE.SphereGeometry(0.008, 10, 8), materials.brass, 0, 0.43, 0.051);
  add(group, new THREE.CylinderGeometry(0.008, 0.008, 0.16, 10), materials.cane, 0, 0.77, 0);
  add(group, new THREE.CylinderGeometry(0.016, 0.016, 0.022, 14), materials.brass, 0, 0.74, 0);
  add(group, rod([v(0, 0.82), v(0, 0.9), v(0.035, 0.945), v(0.085, 0.935), v(0.105, 0.885), v(0.103, 0.85)], 0.014), materials.cane);
  add(group, new THREE.SphereGeometry(0.0145, 10, 8), materials.cane, 0.103, 0.85, 0);
  return group;
}

/** The cloth of a jacket: its color with the ribs of corduroy, the flecks of tweed or the worn patches of leather. */
function clothMaterial(color, weave) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  const shade = () => (Math.random() < 0.5 ? "0,0,0" : "255,235,200");
  if (weave === "cord") {
    for (let x = 0; x < 256; x += 8) {
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(x, 0, 3, 256);
    }
  }
  const [count, size, alpha] = { cord: [1500, 2, 0.1], tweed: [5000, 3, 0.3], leather: [220, 18, 0.05] }[weave];
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(${shade()},${alpha * Math.random()})`;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, size * (0.3 + Math.random() * 0.7), 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: weave === "leather" ? 0.42 : 0.95, side: THREE.DoubleSide });
}

/**
 * A soft tube through cross-sections [y, x of the middle, half width, half depth, depth of the folds];
 * open at the ends.
 */
function loft(sections, around = 48) {
  const positions = [];
  const uvs = [];
  const index = [];
  sections.forEach(([y, x, w, d, folds], row) => {
    for (let i = 0; i <= around; i++) {
      const a = (i / around) * Math.PI * 2;
      const f = 1 + folds * Math.sin(a * 7 + y * 4);
      // (flatter front and back than an ellipse)
      positions.push(x + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.75 * w, y, Math.cos(a) * d * f);
      uvs.push((i / around) * 3, y * 4);
      if (row && i) {
        const at = row * (around + 1) + i;
        index.push(at - around - 2, at - 1, at - around - 1, at - around - 1, at - 1, at);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A jacket hung up by its collar (the origin), its front to +z. */
function jacket({ color, weave }, materials) {
  const group = new THREE.Group();
  const cloth = clothMaterial(color, weave);
  cloth.map.wrapS = cloth.map.wrapT = THREE.RepeatWrapping;
  const facing = cloth.clone();
  facing.color.setScalar(0.72); // lapels, collar and pockets a shade darker
  add(group, loft([
    [0.01, 0, 0.028, 0.014, 0],
    [-0.04, 0, 0.075, 0.032, 0.03],
    [-0.11, 0, 0.15, 0.048, 0.05],
    [-0.3, 0, 0.132, 0.055, 0.12],
    [-0.55, 0, 0.128, 0.052, 0.2],
    [-0.84, 0, 0.15, 0.055, 0.26],
  ]), cloth);
  for (const side of [-1, 1]) {
    add(group, loft([
      [-0.07, side * 0.11, 0.04, 0.035, 0],
      [-0.2, side * 0.158, 0.043, 0.038, 0.08],
      [-0.45, side * 0.175, 0.037, 0.034, 0.12],
      [-0.72, side * 0.16, 0.029, 0.027, 0.06],
    ], 24), cloth);
    // the lapel and the collar, lying on the front
    const flat = (points, z) => {
      const geometry = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(side * x, y))));
      add(group, geometry, facing, 0, 0, z);
    };
    flat([[0.012, -0.015], [0.075, -0.06], [0.055, -0.1], [0.082, -0.125], [0.008, -0.34]], 0.064);
    flat([[0.005, 0.005], [0.055, -0.005], [0.07, -0.055], [0.02, -0.03]], 0.067);
    flat([[0.045, -0.6], [0.11, -0.6], [0.11, -0.625], [0.045, -0.625]], 0.053);
  }
  add(group, new THREE.BoxGeometry(0.004, 0.49, 0.002), facing, 0.008, -0.585, 0.066);
  for (const y of [-0.37, -0.49, -0.61]) add(group, new THREE.SphereGeometry(0.011, 12, 8), materials.button, 0.024, y, 0.067).scale.z = 0.5;
  return group;
}

/** @param {THREE.Scene} scene */
export function createCoatStands(scene) {
  const root = new THREE.Group();
  root.name = "coat-stands";
  for (const spec of C.COAT_STANDS) {
    const stand = new THREE.Group();
    stand.position.set(spec.x, 0, C.COAT_STAND_Z);
    stand.rotation.y = Math.PI; // +z into the room
    root.add(stand);
    const wood = new THREE.MeshStandardMaterial({ color: C.COAT_STAND_LACQUER, roughness: 0.22 });
    const materials = {
      brass: new THREE.MeshStandardMaterial({ color: 0xb08d4a, metalness: 0.6, roughness: 0.35 }),
      cane: new THREE.MeshStandardMaterial({ color: 0x7a4318, roughness: 0.3 }),
      button: new THREE.MeshStandardMaterial({ color: 0x1a100a, roughness: 0.3 }),
    };
    addStand(stand, wood);
    for (const item of spec.jackets) {
      const hung = jacket(item, materials);
      hung.position.set(Math.sin(item.angle * RAD) * 0.175, 1.63, Math.cos(item.angle * RAD) * 0.175);
      hung.rotation.y = item.angle * RAD * 0.3; // (turned to the room: its front shows)
      stand.add(hung);
    }
    for (const { angle, color } of spec.umbrellas) {
      // the tip on the floor near the pole, leaning out against the ring, the crook turned away
      const turn = new THREE.Group();
      turn.rotation.y = angle * RAD;
      stand.add(turn);
      const one = umbrella(color, materials);
      one.position.set(0, 0.015, 0.06);
      one.rotation.set(0.09, -Math.PI / 2, 0, "XYZ");
      turn.add(one);
    }
    addContactShadow(root, spec.x, C.COAT_STAND_Z, 0.75);
  }
  receiveWallLampsDeep(root);
  scene.add(root);
}
