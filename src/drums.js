/** A small jazz drum kit with its stool and a side table. Sizes: drums-constants.js; see _docs/instruments.md. */
import * as THREE from "three";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";
import * as C from "./drums-constants.js";
import { createDrumsSound } from "./drums-sound.js";
import { PLAYED_DRUM } from "./multiplayer-constants.js";

/** @param {(what: number, note: number, velocity: number) => void} [onPlay] — what this guest plays (for the others) */
export function createDrums(scene, onPlay) {
  const root = new THREE.Group();
  root.name = "drums";
  root.position.set(C.DRUMS_X, 0, C.DRUMS_Z);
  root.rotation.y = C.DRUMS_TURN;

  const shell = new THREE.MeshPhysicalMaterial({ color: C.DRUMS_COLOR_SHELL, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
  const head = new THREE.MeshStandardMaterial({ color: C.DRUMS_COLOR_HEAD, roughness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: C.DRUMS_COLOR_CHROME, roughness: 0.25, metalness: 0.9 });
  // (no environment map in the room: a little of their own colour keeps the cymbals visible)
  const brass = new THREE.MeshStandardMaterial({ color: C.DRUMS_COLOR_BRASS, emissive: C.DRUMS_COLOR_BRASS, emissiveIntensity: 0.06, roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide });
  const leather = new THREE.MeshStandardMaterial({ color: C.DRUMS_COLOR_SEAT, roughness: 0.6 });

  const mesh = (geometry, material, x, y, z, parent = root) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  /** A chrome stand from the floor up to a height. */
  const stand = (x, z, height) => {
    mesh(new THREE.CylinderGeometry(0.011, 0.011, height, 8), chrome, x, height / 2, z);
    for (let i = 0; i < 3; i++) {
      const leg = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), chrome, x, 0.07, z);
      leg.rotation.set(0, (i * 2 * Math.PI) / 3, Math.PI / 2.8, "YXZ");
      leg.translateY(-0.09);
    }
  };

  const pieces = {}; // name → { group, tilt, struck }
  for (const [name, [x, y, z, radius, depth, tilt]] of Object.entries(C.DRUMS_PIECES)) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.x = tilt;
    group.name = name;
    root.add(group);
    if (depth === 0) {
      const profile = [[0.001, 0.028], [radius * 0.2, 0.022], [radius * 0.25, 0.01], [radius, 0]].map(([r, h]) => new THREE.Vector2(r, h));
      group.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 32), brass));
      if (name === "hat") mesh(new THREE.LatheGeometry(profile, 32), brass, 0, -0.012, 0, group).rotation.x = Math.PI;
      stand(x, z, y);
    } else {
      // the head is the top of the cylinder; the bass drum lies on its side, its front head to the audience
      const body = new THREE.Group();
      group.add(body);
      mesh(new THREE.CylinderGeometry(radius, radius, depth, 32, 1, true), shell, 0, name === "kick" ? 0 : -depth / 2, 0, body);
      const ends = name === "kick" ? [depth / 2, -depth / 2] : [0, -depth];
      for (const end of ends) {
        mesh(new THREE.CircleGeometry(radius - 0.008, 32), head, 0, end, 0, body).rotation.x = end === ends[0] ? -Math.PI / 2 : Math.PI / 2;
        mesh(new THREE.TorusGeometry(radius, 0.008, 8, 40), chrome, 0, end, 0, body).rotation.x = Math.PI / 2;
      }
      if (name === "snare") stand(x, z, y - depth);
      if (name === "tomlow") for (const dx of [-radius, radius]) mesh(new THREE.CylinderGeometry(0.009, 0.009, y - 0.1, 8), chrome, x + dx, (y - 0.1) / 2, z);
      if (name === "tomhigh") mesh(new THREE.CylinderGeometry(0.012, 0.012, y - depth - 0.45, 8), chrome, x, (y - depth + 0.45) / 2, z + 0.03);
    }
    pieces[name] = { group, tilt, struck: 0 };
  }

  const [sx, sz, seatHeight, seatRadius] = C.DRUMS_STOOL;
  mesh(new THREE.CylinderGeometry(seatRadius, seatRadius, 0.08, 24), leather, sx, seatHeight - 0.04, sz);
  stand(sx, sz, seatHeight - 0.08);
  const [tx, tz, tableHeight, tableRadius] = C.DRUMS_SIDE_TABLE;
  mesh(new THREE.CylinderGeometry(tableRadius, tableRadius, 0.025, 32), shell, tx, tableHeight - 0.0125, tz);
  stand(tx, tz, tableHeight - 0.025);

  receiveWallLampsDeep(root);
  scene.add(root);

  const sound = createDrumsSound([C.DRUMS_X, 0.8, C.DRUMS_Z]);
  const raycaster = new THREE.Raycaster();
  const eyes = new THREE.Vector3();
  const moving = new Set();
  let frame = 0;

  /** The struck piece nods and swings back. */
  function animate(now) {
    frame = 0;
    for (const piece of moving) {
      const age = (now - piece.struck) / 1000;
      const left = Math.max(0, 1 - age / C.DRUMS_SHAKE_SECONDS);
      piece.group.rotation.x = piece.tilt + Math.sin(age * 45) * 0.07 * left;
      if (left === 0) moving.delete(piece);
    }
    if (moving.size) frame = requestAnimationFrame(animate);
  }

  function strike(role, velocity) {
    sound.hit(role, velocity);
    // the pedal and the brushes have no piece of their own
    const piece = pieces[{ pedalhat: "hat", swirl: "snare" }[role] ?? role];
    if (!piece) return;
    piece.struck = performance.now();
    moving.add(piece);
    frame ||= requestAnimationFrame(animate);
  }

  /** A hit of this guest. */
  function hit(role, velocity = 0.8) {
    strike(role, velocity);
    onPlay?.(PLAYED_DRUM, C.DRUMS_ROLES.indexOf(role), velocity);
  }

  return {
    group: root,
    isNear(camera) {
      root.localToWorld(eyes.set(sx, 0, sz));
      return Math.hypot(camera.position.x - eyes.x, camera.position.z - eyes.z) < C.DRUMS_ENTER_DISTANCE;
    },
    hit,
    /** A hit of the guest at the drums (not me). */
    remoteHit(note, velocity) {
      const role = C.DRUMS_ROLES[note];
      if (role) strike(role, velocity);
    },
    /** A computer key (true if the key belongs to the drums). */
    keyDown(code, repeat) {
      const role = C.DRUMS_COMPUTER_KEYS[code];
      if (!role) return false;
      if (!repeat) hit(role);
      return true;
    },
    /** A press of the mouse button: strikes the piece under the pointer (true if one was hit). Near the rim is softer. */
    pressAt(camera, ndc) {
      raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      raycaster.far = C.DRUMS_CLICK_DISTANCE;
      const first = raycaster.intersectObjects(Object.values(pieces).map((p) => p.group), true)[0];
      if (!first) return false;
      let object = first.object;
      while (!pieces[object.name]) object = object.parent;
      const radius = C.DRUMS_PIECES[object.name][3];
      const off = object.worldToLocal(first.point.clone());
      hit(object.name, 0.95 - 0.4 * Math.min(1, Math.hypot(off.x, off.z) / radius));
      return true;
    },
  };
}
