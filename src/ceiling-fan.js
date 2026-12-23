/**
 * The ceiling fan: brass motor on a rod, five turning blades, a bowl of cut crystals that glows.
 * Its light is added to the materials below it (wall-lamp-light.js). Dimensions: ceiling-fan-constants.js.
 */
import * as THREE from "three";
import * as C from "./ceiling-fan-constants.js";
import { ROOM_HEIGHT } from "./room-constants.js";
import { metalMaterial } from "./ball-reflection.js";
import { glowTexture } from "./glow.js";

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

const turned = (profile) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48);

/** A blade along +x: narrow at its holder, widening to a rounded end. */
function bladeGeometry() {
  const shape = new THREE.Shape();
  const end = C.FAN_SPAN_RADIUS;
  shape.moveTo(0.27, -0.055);
  shape.lineTo(end - 0.05, -0.078);
  shape.quadraticCurveTo(end, -0.078, end, -0.03);
  shape.lineTo(end, 0.03);
  shape.quadraticCurveTo(end, 0.078, end - 0.05, 0.078);
  shape.lineTo(0.27, 0.055);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false });
  return geometry.rotateX(-Math.PI / 2);
}

/** Rings of cut crystals, narrowing downwards, under the motor. */
function addCrystals(parent, top) {
  const rings = [[0.19, 0, 40], [0.182, 0.035, 38], [0.163, 0.07, 34], [0.137, 0.103, 28], [0.105, 0.132, 22], [0.07, 0.157, 15], [0.035, 0.178, 8], [0, 0.205, 1]];
  const count = rings.reduce((n, ring) => n + ring[2], 0);
  const crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.017), new THREE.MeshBasicMaterial({ toneMapped: false }), count);
  const tints = [0xfff6dc, 0xffe2a8, 0xd9a860, 0xffffff, 0xb98a48].map((hex) => new THREE.Color(hex));
  const matrix = new THREE.Matrix4();
  const stretch = new THREE.Vector3(0.8, 1.35, 0.8);
  let n = 0;
  rings.forEach(([radius, drop, many], row) => {
    for (let i = 0; i < many; i++) {
      const a = ((i + (row % 2) / 2) / many) * Math.PI * 2;
      const at = new THREE.Vector3(Math.cos(a) * radius, top - drop, Math.sin(a) * radius);
      matrix.compose(at, new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, -a), stretch);
      crystals.setMatrixAt(n, matrix);
      crystals.setColorAt(n++, tints[(i * 3 + row * 2) % tints.length]);
    }
  });
  crystals.computeBoundingSphere();
  parent.add(crystals);
}

/** @param {THREE.Scene} scene */
export function createCeilingFan(scene) {
  const root = new THREE.Group();
  root.name = "ceiling-fan";
  root.position.set(C.FAN_X, 0, C.FAN_Z);
  const gold = metalMaterial({ color: C.FAN_GOLD, roughness: 0.28, emissive: 0x2a1b05 });
  const bladeGold = metalMaterial({ color: C.FAN_GOLD, roughness: 0.45, emissive: 0x2a1b05 });
  const y = C.FAN_BLADE_HEIGHT;

  // the canopy at the ceiling, the rod and the motor housing with its beads
  add(root, turned([[0, -0.07], [0.04, -0.065], [0.09, -0.03], [0.1, 0]]), gold, 0, ROOM_HEIGHT, 0);
  const rod = ROOM_HEIGHT - y - 0.1;
  add(root, new THREE.CylinderGeometry(0.018, 0.018, rod, 16), gold, 0, y + 0.1 + rod / 2, 0);
  add(root, turned([[0, -0.07], [0.12, -0.065], [0.17, -0.035], [0.175, 0.01], [0.15, 0.045], [0.07, 0.07], [0.04, 0.11], [0, 0.115]]), gold, 0, y, 0);
  add(root, new THREE.TorusGeometry(0.19, 0.012, 10, 48), gold, 0, y - 0.075, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    add(root, new THREE.SphereGeometry(0.011, 8, 6), gold, Math.cos(a) * 0.176, y - 0.012, Math.sin(a) * 0.176);
  }

  // only this turns: the blades with their curved holders
  const rotor = new THREE.Group();
  rotor.position.y = y - 0.04;
  root.add(rotor);
  const blade = bladeGeometry();
  for (let i = 0; i < C.FAN_BLADE_COUNT; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = (i / C.FAN_BLADE_COUNT) * Math.PI * 2;
    rotor.add(holder);
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([[0.15, 0, 0.015], [0.21, 0, 0.055], [0.27, 0, 0.05], [0.33, 0, 0.025]].map(([x, h, z]) => new THREE.Vector3(x, h, z * side)));
      add(holder, new THREE.TubeGeometry(curve, 20, 0.009, 8), gold);
    }
    add(holder, blade, bladeGold).rotation.x = 0.17; // pitched
  }

  add(root, new THREE.CylinderGeometry(0.2, 0.2, 0.025, 48), gold, 0, y - 0.095, 0);
  addCrystals(root, y - 0.125);
  add(root, new THREE.SphereGeometry(0.022, 16, 12), gold, 0, y - 0.355, 0);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
  );
  halo.scale.set(0.75, 0.55, 1);
  halo.position.y = y - 0.22;
  halo.raycast = () => {};
  root.add(halo);

  scene.add(root);
  return {
    /** The blades follow the clock and nothing else. `time` in ms. */
    update(time) {
      rotor.rotation.y = ((time / 1000) * C.FAN_TURNS_PER_SECOND * Math.PI * 2) % (Math.PI * 2);
    },
  };
}
