/** A double bass, plucked, with its bar stool and a side table. Sizes: bass-constants.js; see _docs/instruments.md. */
import { addBarStool } from "./seating.js";
import { metalMaterial } from "./ball-reflection.js";
import * as THREE from "three";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";
import * as C from "./bass-constants.js";
import { createBassSound } from "./bass-sound.js";
import { PLAYED_BASS } from "./multiplayer-constants.js";
import { addSideTable } from "./instrument-furniture.js";
import { createBassBody, bellyZ } from "./bass-body.js";
import { addContactShadow } from "./contact-shadow.js";

/** @param {(what: number, note: number, velocity: number) => void} [onPlay] — what this guest plays (for the others) */
export function createBass(scene, onPlay) {
  const root = new THREE.Group();
  root.name = "bass";
  root.position.set(C.BASS_X, 0, C.BASS_Z);
  root.rotation.y = C.BASS_TURN;
  const instrument = new THREE.Group();
  instrument.rotation.set(C.BASS_BODY_LEAN, C.BASS_BODY_TURN, 0, "YXZ");
  root.add(instrument);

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

  const body = createBassBody(ebony);
  body.group.position.y = C.BASS_PIN;
  instrument.add(body.group);
  const wood = body.maple;
  /** The arched top, at a height in the instrument's frame. */
  const belly = (x, y) => bellyZ(x, y - C.BASS_PIN);
  rod([0, 0, 0], [0, C.BASS_PIN + 0.02, 0], 0.008, steel);

  // neck, fingerboard, pegbox, scroll and pegs
  const [zBridge, zNut] = C.BASS_STRING_Z;
  const top = C.BASS_PIN + C.BASS_BODY_HEIGHT;
  const boardY = C.BASS_BRIDGE_Y + 0.2;
  const boardFrom = new THREE.Vector3(0, boardY, THREE.MathUtils.mapLinear(boardY, C.BASS_BRIDGE_Y, C.BASS_NUT_Y, zBridge, zNut) - 0.035);
  const boardTo = new THREE.Vector3(0, C.BASS_NUT_Y, zNut - 0.018);
  const board = box(0.075, boardFrom.distanceTo(boardTo), 0.022, ebony, 0, 0, 0);
  board.position.copy(boardFrom).add(boardTo).multiplyScalar(0.5);
  board.rotation.x = Math.atan2(boardTo.z - boardFrom.z, boardTo.y - boardFrom.y);
  // the neck under the fingerboard, its heel running down to the back: a side view (z, y), pulled out to its width
  const under = (y) => THREE.MathUtils.mapLinear(y, boardFrom.y, boardTo.y, boardFrom.z, boardTo.z) - 0.01;
  const profile = new THREE.Shape();
  const back = -C.BASS_BODY_DEPTH / 2;
  profile.moveTo(under(top - 0.08), top - 0.08);
  profile.lineTo(under(C.BASS_NUT_Y), C.BASS_NUT_Y);
  profile.lineTo(under(C.BASS_NUT_Y) - 0.045, C.BASS_NUT_Y);
  profile.lineTo(under(top + 0.14) - 0.055, top + 0.14);
  profile.quadraticCurveTo(under(top) - 0.07, top + 0.01, back, top);
  profile.lineTo(back + 0.012, top - 0.08);
  const neck = new THREE.ExtrudeGeometry(profile, { depth: 0.04, bevelThickness: 0.009, bevelSize: 0.006, bevelOffset: -0.006, bevelSegments: 4 });
  neck.rotateY(-Math.PI / 2); // the profile's x becomes z, the extrusion the width
  mesh(neck, wood, 0.02, 0, 0);
  box(0.06, 0.16, 0.05, wood, 0, C.BASS_NUT_Y + 0.08, zNut - 0.045);
  mesh(new THREE.TorusGeometry(0.032, 0.018, 10, 24), wood, 0, C.BASS_NUT_Y + 0.19, zNut - 0.045).rotation.y = Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1;
    const y = C.BASS_NUT_Y + 0.03 + i * 0.033;
    rod([0, y, zNut - 0.045], [side * 0.075, y, zNut - 0.045], 0.007, steel);
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 16), steel, side * 0.075, y, zNut - 0.045).rotation.z = Math.PI / 2;
  }
  // the bridge: two feet on the belly, a waisted body with a heart and two eyes, the arched top that carries the strings
  const front = belly(0.066, C.BASS_BRIDGE_Y) - 0.001; // the feet stand on the arched top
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
  // the tailpiece: wider towards the bridge, rising from the saddle at the bottom edge; its gut holds it at the end pin
  const tailTop = C.BASS_PIN + 0.27;
  const tailBottom = C.BASS_PIN + 0.07;
  const tailZ = [belly(0, tailBottom) + 0.008, belly(0, tailTop) + 0.03];
  const tail = new THREE.Shape();
  tail.moveTo(-0.014, 0);
  tail.lineTo(0.014, 0);
  tail.quadraticCurveTo(0.02, 0.1, 0.036, 0.19);
  tail.quadraticCurveTo(0, 0.215, -0.036, 0.19);
  tail.quadraticCurveTo(-0.02, 0.1, -0.014, 0);
  const tailpiece = mesh(new THREE.ExtrudeGeometry(tail, { depth: 0.01, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 3 }), ebony, 0, tailBottom, tailZ[0] - 0.01);
  tailpiece.rotation.x = Math.atan2(tailZ[1] - tailZ[0], tailTop - tailBottom);
  rod([0, tailBottom, tailZ[0] - 0.004], [0, C.BASS_PIN - 0.006, C.BASS_BODY_DEPTH / 2], 0.005, ebony);
  rod([0, C.BASS_PIN - 0.006, C.BASS_BODY_DEPTH / 2], [0, C.BASS_PIN - 0.01, 0], 0.005, ebony);

  // the four strings, each with its pivot so that it can swing
  const strings = C.BASS_OPEN_NOTES.map((open, i) => {
    const x = (i - 1.5) * C.BASS_STRING_SPREAD[0];
    const bottom = [x, C.BASS_BRIDGE_Y, zBridge - drop(x) + 0.002]; // resting on the bridge
    const end = [(i - 1.5) * C.BASS_STRING_SPREAD[1], C.BASS_NUT_Y, zNut];
    const line = rod(bottom, end, 0.0028 - i * 0.0004, steel);
    rod([(i - 1.5) * 0.012, tailTop - 0.01, tailZ[1] + 0.008], bottom, 0.001, steel);
    return { line, x: line.position.x, open, struck: 0 };
  });
  // (an unseen wide strip over the strings: easy to hit with the pointer)
  const touch = box(0.3, C.BASS_NUT_Y - C.BASS_BRIDGE_Y, 0.02, new THREE.MeshBasicMaterial({ visible: false }), 0, (C.BASS_NUT_Y + C.BASS_BRIDGE_Y) / 2, 0);
  touch.position.z = (zBridge + zNut) / 2;
  touch.rotation.x = Math.atan2(zNut - zBridge, C.BASS_NUT_Y - C.BASS_BRIDGE_Y);

  // bar stool (the same as at the bar) and side table
  addBarStool(root, ...C.BASS_STOOL);
  addSideTable(root, C.BASS_SIDE_TABLE);
  addContactShadow(root, 0, -0.08, 0.8, 0.6); // the bass on its end pin
  addContactShadow(root, C.BASS_STOOL[0], C.BASS_STOOL[1], 0.6);
  addContactShadow(root, C.BASS_SIDE_TABLE[0], C.BASS_SIDE_TABLE[1], 0.55);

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
      const [sx, sz] = C.BASS_STOOL;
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
