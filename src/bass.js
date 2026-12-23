/** A double bass, plucked, with its bar stool and a side table. Sizes: bass-constants.js; see _docs/instruments.md. */
import { metalMaterial } from "./ball-reflection.js";
import * as THREE from "three";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";
import * as C from "./bass-constants.js";
import { createBassSound } from "./bass-sound.js";
import { PLAYED_BASS } from "./multiplayer-constants.js";
import { addSideTable } from "./instrument-furniture.js";
import { mahoganyMaterial } from "./wood.js";

/** @param {(what: number, note: number, velocity: number) => void} [onPlay] — what this guest plays (for the others) */
export function createBass(scene, onPlay) {
  const root = new THREE.Group();
  root.name = "bass";
  root.position.set(C.BASS_X, 0, C.BASS_Z);
  root.rotation.y = C.BASS_TURN;
  const instrument = new THREE.Group();
  instrument.rotation.set(C.BASS_BODY_LEAN, C.BASS_BODY_TURN, 0, "YXZ");
  root.add(instrument);

  const wood = mahoganyMaterial();
  wood.map.rotation = Math.PI / 2; // the grain runs up the instrument
  const ebony = new THREE.MeshStandardMaterial({ color: C.BASS_COLOR_EBONY, roughness: 0.4 });
  const maple = new THREE.MeshStandardMaterial({ color: C.BASS_COLOR_BRIDGE, roughness: 0.6 });
  const steel = metalMaterial({ color: C.BASS_COLOR_STRING, roughness: 0.22 });

  const mesh = (geometry, material, x, y, z, parent = instrument) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const box = (w, h, d, material, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, parent);
  /** A thin rod from one point to another. */
  const rod = (from, to, radius, material) => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const m = mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 8), material, 0, 0, 0);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return m;
  };

  // the body: its outline, pulled out to a thickness
  const half = C.BASS_OUTLINE.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.splineThru(half.slice(1));
  shape.splineThru(half.slice(0, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y)));
  const belly = new THREE.ExtrudeGeometry(shape, { depth: C.BASS_BODY_DEPTH, bevelThickness: 0.018, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24 });
  mesh(belly, wood, 0, C.BASS_PIN, -C.BASS_BODY_DEPTH / 2);
  const front = C.BASS_BODY_DEPTH / 2 + 0.019;
  rod([0, 0, 0], [0, C.BASS_PIN + 0.02, 0], 0.008, steel);
  // the two f-holes
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([[0.1, 0.66], [0.13, 0.63], [0.11, 0.54], [0.135, 0.45], [0.165, 0.43]].map(([x, y]) => new THREE.Vector3(side * x, y, front)));
    mesh(new THREE.TubeGeometry(curve, 24, 0.007, 6), ebony, 0, 0, 0);
  }

  // neck, fingerboard, pegbox, scroll and pegs
  const [zBridge, zNut] = C.BASS_STRING_Z;
  const top = C.BASS_PIN + C.BASS_BODY_HEIGHT;
  rod([0, top - 0.04, 0.02], [0, C.BASS_NUT_Y, zNut - 0.05], 0.028, wood);
  const boardY = C.BASS_BRIDGE_Y + 0.2;
  const boardFrom = new THREE.Vector3(0, boardY, THREE.MathUtils.mapLinear(boardY, C.BASS_BRIDGE_Y, C.BASS_NUT_Y, zBridge, zNut) - 0.035);
  const boardTo = new THREE.Vector3(0, C.BASS_NUT_Y, zNut - 0.018);
  const board = box(0.075, boardFrom.distanceTo(boardTo), 0.022, ebony, 0, 0, 0);
  board.position.copy(boardFrom).add(boardTo).multiplyScalar(0.5);
  board.rotation.x = Math.atan2(boardTo.z - boardFrom.z, boardTo.y - boardFrom.y);
  box(0.06, 0.16, 0.05, wood, 0, C.BASS_NUT_Y + 0.08, zNut - 0.045);
  mesh(new THREE.TorusGeometry(0.032, 0.018, 10, 24), wood, 0, C.BASS_NUT_Y + 0.19, zNut - 0.045).rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1;
    const y = C.BASS_NUT_Y + 0.03 + i * 0.033;
    rod([0, y, zNut - 0.045], [side * 0.075, y, zNut - 0.045], 0.007, steel);
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16), steel, side * 0.075, y, zNut - 0.045).rotation.z = Math.PI / 2;
  }
  // the bridge: two feet on the belly, a waisted body with a heart and two eyes, the arched top that carries the strings
  const height = zBridge - front;
  const outerString = 1.5 * C.BASS_STRING_SPREAD[0];
  /** How far the top lies below its crown at x. */
  const drop = (x) => C.BASS_BRIDGE_ARCH * (x / outerString) ** 2;
  const bridge = new THREE.Shape();
  bridge.moveTo(0, 0.03);
  /** One half of the outline, from the middle between the feet to the top corner: (half width, height). */
  const side = (s) => [
    [0.03, 0.026], [0.046, 0], [0.086, 0], [0.084, 0.008], [0.062, 0.018], [0.054, 0.036], // foot and ankle
    [0.074, 0.052], [0.076, 0.064], [0.05, 0.062], [0.042, 0.072], [0.056, 0.082], [0.074, 0.084], // wing and waist
    [0.064, 0.098], [0.066, height - drop(0.066)],
  ].map(([x, y]) => new THREE.Vector2(s * x, y));
  for (const p of side(1)) bridge.lineTo(p.x, p.y);
  for (let x = 0.06; x > -0.061; x -= 0.01) bridge.lineTo(x, height - drop(x));
  for (const p of side(-1).reverse()) bridge.lineTo(p.x, p.y);
  const heart = new THREE.Path();
  heart.moveTo(0, 0.052);
  heart.bezierCurveTo(0.03, 0.07, 0.018, 0.094, 0, 0.08);
  heart.bezierCurveTo(-0.018, 0.094, -0.03, 0.07, 0, 0.052);
  bridge.holes.push(heart);
  for (const s of [-1, 1]) bridge.holes.push(new THREE.Path().absellipse(s * 0.035, 0.098, 0.014, 0.007, 0, Math.PI * 2, false, s * 0.5));
  const bridgeGeometry = new THREE.ExtrudeGeometry(bridge, { depth: C.BASS_BRIDGE_THICKNESS, bevelEnabled: false, curveSegments: 16 });
  bridgeGeometry.rotateX(Math.PI / 2); // the shape's height stands out of the belly, its thickness lies along the strings
  mesh(bridgeGeometry, maple, 0, C.BASS_BRIDGE_Y + C.BASS_BRIDGE_THICKNESS / 2, front);
  // the tailpiece, held by its gut at the end pin
  box(0.06, 0.24, 0.025, ebony, 0, C.BASS_PIN + 0.16, front + 0.02).rotation.x = 0.15;
  rod([0, C.BASS_PIN + 0.05, front + 0.01], [0, C.BASS_PIN, 0], 0.005, ebony);

  // the four strings, each with its pivot so that it can swing
  const strings = C.BASS_OPEN_NOTES.map((open, i) => {
    const x = (i - 1.5) * C.BASS_STRING_SPREAD[0];
    const bottom = [x, C.BASS_BRIDGE_Y, zBridge - drop(x) + 0.002]; // resting on the bridge
    const end = [(i - 1.5) * C.BASS_STRING_SPREAD[1], C.BASS_NUT_Y, zNut];
    const line = rod(bottom, end, 0.0028 - i * 0.0004, steel);
    rod([(i - 1.5) * 0.012, C.BASS_PIN + 0.27, front + 0.048], bottom, 0.001, steel);
    return { line, x: line.position.x, open, struck: 0 };
  });
  // (an unseen wide strip over the strings: easy to hit with the pointer)
  const touch = box(0.3, C.BASS_NUT_Y - C.BASS_BRIDGE_Y, 0.02, new THREE.MeshBasicMaterial({ visible: false }), 0, (C.BASS_NUT_Y + C.BASS_BRIDGE_Y) / 2, 0);
  touch.position.z = (zBridge + zNut) / 2;
  touch.rotation.x = Math.atan2(zNut - zBridge, C.BASS_NUT_Y - C.BASS_BRIDGE_Y);

  // bar stool and side table
  const seatTop = (x, z, height, radius, material, thickness) => mesh(new THREE.CylinderGeometry(radius, radius, thickness, 32), material, x, height - thickness / 2, z, root);
  const stand = (x, z, height, foot, material) => {
    mesh(new THREE.CylinderGeometry(0.02, 0.02, height, 12), material, x, height / 2, z, root);
    mesh(new THREE.CylinderGeometry(foot, foot + 0.01, 0.025, 32), material, x, 0.0125, z, root);
  };
  const [sx, sz, seatHeight, seatRadius] = C.BASS_STOOL;
  seatTop(sx, sz, seatHeight, seatRadius, new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.6 }), 0.08);
  stand(sx, sz, seatHeight - 0.08, 0.19, steel);
  mesh(new THREE.TorusGeometry(0.15, 0.012, 8, 32), steel, sx, 0.28, sz, root).rotation.x = Math.PI / 2;
  addSideTable(root, C.BASS_SIDE_TABLE);

  receiveWallLampsDeep(root);
  scene.add(root);

  const sound = createBassSound([C.BASS_X, 0.9, C.BASS_Z]);
  const raycaster = new THREE.Raycaster();
  const eyes = new THREE.Vector3();
  const moving = new Set();
  let frame = 0;

  /** The plucked string swings and settles. */
  function animate(now) {
    frame = 0;
    for (const string of moving) {
      const age = (now - string.struck) / 1000;
      const left = Math.max(0, 1 - age / C.BASS_SHAKE_SECONDS);
      string.line.position.x = string.x + Math.sin(age * 90) * 0.006 * left;
      if (left === 0) moving.delete(string);
    }
    if (moving.size) frame = requestAnimationFrame(animate);
  }

  /** Show which string sounds: the highest one that reaches down to the note. */
  function swing(note) {
    const string = strings.findLast((s) => s.open <= note) ?? strings[0];
    string.struck = performance.now();
    moving.add(string);
    frame ||= requestAnimationFrame(animate);
  }

  const held = new Map(); // source (a key, the mouse, a MIDI key) → { note, id }
  const remote = new Map(); // note → id, what somebody else plays

  function down(source, note, velocity = 0.8) {
    up(source);
    held.set(source, { note, id: sound.noteOn(note, velocity) });
    swing(note);
    onPlay?.(PLAYED_BASS, note, velocity);
  }
  function up(source) {
    const playing = held.get(source);
    if (!playing) return false;
    held.delete(source);
    sound.noteOff(playing.id);
    onPlay?.(PLAYED_BASS, playing.note, 0);
    return true;
  }
  const noteOfKey = (code) => {
    for (let i = 0; i < C.BASS_KEY_ROWS.length; i++) {
      const fret = C.BASS_KEY_ROWS[i].indexOf(code);
      if (fret >= 0) return C.BASS_OPEN_NOTES[i] + fret;
    }
    return null;
  };

  return {
    group: root,
    isNear(camera) {
      root.localToWorld(eyes.set(sx, 0, sz));
      return Math.hypot(camera.position.x - eyes.x, camera.position.z - eyes.z) < C.BASS_ENTER_DISTANCE;
    },
    /** A computer key (true if the key belongs to the bass). */
    keyDown(code, repeat) {
      const note = noteOfKey(code);
      if (note === null) return false;
      if (!repeat) down(code, note);
      return true;
    },
    keyUp: (code) => up(code),
    /** A MIDI key: every note sounds, also beyond the four strings, so that − / + always do something. */
    midiDown(source, note, velocity) {
      down(source, note, velocity);
      return "played";
    },
    midiUp: up,
    /** A press of the mouse button: the string under the pointer. Plucked (the bridge half) it sounds open; on the fingerboard half it is stopped, from the nut downwards higher. */
    pressAt(camera, ndc) {
      raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      raycaster.far = C.BASS_CLICK_DISTANCE;
      const first = raycaster.intersectObject(touch, false)[0];
      if (!first) return false;
      const at = touch.worldToLocal(first.point.clone());
      const along = THREE.MathUtils.clamp(at.y / (C.BASS_NUT_Y - C.BASS_BRIDGE_Y) + 0.5, 0, 1); // 0 = bridge, 1 = nut
      const spread = THREE.MathUtils.lerp(C.BASS_STRING_SPREAD[0], C.BASS_STRING_SPREAD[1], along);
      const string = strings[THREE.MathUtils.clamp(Math.round(at.x / spread + 1.5), 0, 3)];
      // the middle of a string is its octave: 12 half tones from the nut down to there
      down("mouse", string.open + (along >= 0.5 ? Math.round((1 - along) * 24) : 0));
      return true;
    },
    /** The mouse button or the finger lifts. */
    release: () => up("mouse"),
    releaseAll() {
      for (const source of [...held.keys()]) up(source);
    },
    /** A note of the guest at the bass (not me); velocity 0 = it ends. */
    remoteKey(note, velocity) {
      if (remote.has(note)) sound.noteOff(remote.get(note));
      remote.delete(note);
      if (!velocity) return;
      remote.set(note, sound.noteOn(note, velocity));
      swing(note);
    },
    releaseRemote() {
      for (const id of remote.values()) sound.noteOff(id);
      remote.clear();
    },
  };
}
