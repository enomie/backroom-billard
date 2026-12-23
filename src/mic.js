/** The vintage microphone in front of the grand piano, with the singer's side table. Sizes: mic-constants.js; see _docs/microphone.md. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { metalMaterial } from "./ball-reflection.js";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";
import { addContactShadow } from "./contact-shadow.js";
import * as C from "./mic-constants.js";
import { addSideTable } from "./instrument-furniture.js";

export function createMic(scene) {
  const root = new THREE.Group();
  root.name = "mic";
  root.position.set(C.MIC_X, 0, C.MIC_Z);

  const chrome = metalMaterial({ color: C.MIC_COLOR_CHROME, roughness: 0.18 });
  const grille = new THREE.MeshStandardMaterial({ color: C.MIC_COLOR_GRILLE, roughness: 0.6 });
  const add = (geometry, material, x, y, z, parent = root) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  /** An upright round part from one height to another. */
  const tube = (bottom, top, radiusBottom, radiusTop = radiusBottom) =>
    add(new THREE.CylinderGeometry(radiusTop, radiusBottom, top - bottom, 32), chrome, 0, (bottom + top) / 2, 0);

  // the base plate, the socket with its ring of screws and the joint above it
  const [plateRadius, plateHeight] = C.MIC_BASE;
  const [socketRadius, socketHeight] = C.MIC_SOCKET;
  tube(0, plateHeight, plateRadius, plateRadius - 0.006);
  const ringTop = plateHeight + 0.025;
  tube(plateHeight, ringTop, socketRadius);
  tube(ringTop, plateHeight + socketHeight, socketRadius * 0.55);
  const screw = new THREE.SphereGeometry(0.006, 10, 8);
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    add(screw, grille, Math.sin(angle) * socketRadius, plateHeight + 0.012, Math.cos(angle) * socketRadius);
  }
  add(new THREE.SphereGeometry(0.022, 20, 14), chrome, 0, plateHeight + socketHeight + 0.012, 0);

  // the two tubes and the grip collar between them
  const { y: gripY, radius: gripRadius, length: gripLength } = C.MIC_GRIP;
  tube(plateHeight + socketHeight, gripY, C.MIC_POLE_LOWER);
  tube(gripY, C.MIC_POLE_TOP, C.MIC_POLE_UPPER);
  tube(gripY - gripLength / 2, gripY, gripRadius * 0.75, gripRadius);
  tube(gripY, gripY + gripLength / 2, gripRadius, gripRadius * 0.75);
  for (const side of [-1, 1]) tube(gripY + (side * gripLength) / 2 - 0.006, gripY + (side * gripLength) / 2 + 0.006, gripRadius * 0.85);
  tube(C.MIC_POLE_TOP - 0.03, C.MIC_POLE_TOP, 0.012); // the thread the yoke sits on

  // the yoke and the head: a dark core behind chrome ribs, a spine down the middle
  const [width, height, depth] = C.MIC_HEAD;
  const headBottom = C.MIC_HEAD_Y - height / 2;
  tube(C.MIC_POLE_TOP, headBottom, 0.011, 0.022);
  const head = new THREE.Group();
  head.position.set(0, C.MIC_HEAD_Y, 0);
  head.rotation.x = C.MIC_HEAD_LEAN;
  root.add(head);
  for (const side of [-1, 1]) add(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 16), chrome, side * (width / 2 + 0.006), 0, 0, head).rotation.z = Math.PI / 2;
  add(new RoundedBoxGeometry(width - 0.01, height - 0.008, depth - 0.01, 4, 0.028), grille, 0, 0, 0, head);
  const step = (height - 0.016) / (C.MIC_HEAD_RIBS - 1);
  for (let i = 0; i < C.MIC_HEAD_RIBS; i++) {
    const y = -height / 2 + 0.008 + i * step;
    // the ribs get narrower towards the two rounded ends
    const scale = Math.pow(1 - Math.pow(Math.abs((2 * y) / height), 3.5), 0.4);
    add(new RoundedBoxGeometry(width * scale, step * 0.5, depth * scale, 3, step * 0.24), chrome, 0, y, 0, head);
  }
  add(new RoundedBoxGeometry(0.012, height, depth + 0.006, 3, 0.005), chrome, 0, 0, 0, head);

  // the red lamp: somebody is heard right now
  const [lampRadius, lampColor] = C.MIC_LAMP;
  const lamp = add(new THREE.SphereGeometry(lampRadius, 16, 12), new THREE.MeshBasicMaterial({ color: lampColor }), 0, plateHeight + socketHeight + 0.045, 0);
  lamp.visible = false;

  addSideTable(root, C.MIC_SIDE_TABLE);
  addContactShadow(root, 0, 0, 0.5);
  addContactShadow(root, C.MIC_SIDE_TABLE[0], C.MIC_SIDE_TABLE[1], 0.55);
  receiveWallLampsDeep(root);
  scene.add(root);

  return {
    setLive: (on) => (lamp.visible = on),
    /** The camera stands close enough to step up. */
    isNear: (camera) => Math.hypot(camera.position.x - C.MIC_X, camera.position.z - C.MIC_Z) < C.MIC_ENTER_DISTANCE,
  };
}
