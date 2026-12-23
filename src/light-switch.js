/**
 * A 1950s toggle switch on a brass plate beside the door, with a red pilot lamp, and the cleaning light it switches on.
 * In multiplayer the light belongs to the room (table `lights`). `?debug=light` keeps it on for this browser.
 */
import * as THREE from "three";
import { metalMaterial } from "./ball-reflection.js";
import { createInstrument, presetParams } from "./synth-engine.js";
import { debugFlag } from "./debug-flags.js";
import { ROOM_HEIGHT } from "./room-constants.js";
import * as C from "./light-switch-constants.js";

/** @param {THREE.Scene} scene */
export function createLightSwitch(scene) {
  const forced = debugFlag("light");
  const { SWITCH_PLATE_WIDTH: W, SWITCH_PLATE_HEIGHT: H } = C;
  const root = new THREE.Group();
  root.name = "light-switch";
  root.position.set(...C.SWITCH_POSITION);
  root.rotation.y = Math.PI; // local +z points into the room

  const brass = metalMaterial({ color: 0xb08d4a, roughness: 0.32 });
  const steel = metalMaterial({ color: 0xc8ccd0, roughness: 0.22 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x140d07, roughness: 0.6 });
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  add(root, new THREE.BoxGeometry(W, H, 0.008), brass, 0, 0, 0.004);
  add(root, new THREE.BoxGeometry(0.026, 0.052, 0.003), dark, 0, 0, 0.009); // the slot of the lever
  for (const y of [-1, 1]) {
    // two slotted screws
    add(root, new THREE.CylinderGeometry(0.007, 0.007, 0.004, 16).rotateX(Math.PI / 2), steel, 0, y * 0.043, 0.009);
    add(root, new THREE.BoxGeometry(0.012, 0.002, 0.001), dark, 0, y * 0.043, 0.0115).rotation.z = 0.5 * y;
  }
  const lever = new THREE.Group();
  lever.position.z = 0.008;
  root.add(lever);
  add(lever, new THREE.CylinderGeometry(0.006, 0.009, 0.038, 12).rotateX(Math.PI / 2), steel, 0, 0, 0.019);
  add(lever, new THREE.SphereGeometry(0.0095, 16, 12), steel, 0, 0, 0.039);
  // pilot lamp: the switch can be found in the dark
  add(root, new THREE.SphereGeometry(0.009, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3418, fog: false }), 0, H / 2 - 0.018, 0.009);
  const hit = add(root, new THREE.BoxGeometry(W * 1.5, H * 1.3, 0.08), new THREE.MeshBasicMaterial(), 0, 0, 0.04);
  hit.visible = false;
  scene.add(root);

  // the cleaning light; it stays in the scene at intensity 0, so that switching compiles no shaders
  const light = new THREE.HemisphereLight(C.CLEANING_SKY_COLOR, C.CLEANING_GROUND_COLOR, 0);
  const tubes = new THREE.Group();
  const tubeGeometry = new THREE.BoxGeometry(0.14, 0.07, 1.5);
  const tubeMaterial = new THREE.MeshBasicMaterial({ color: 0xf4f9ff, fog: false });
  for (const x of C.CLEANING_TUBE_X) for (const z of C.CLEANING_TUBE_Z) add(tubes, tubeGeometry, tubeMaterial, x, ROOM_HEIGHT - 0.04, z);
  tubes.visible = false;
  scene.add(light, tubes);
  const smoke = scene.fog && { near: scene.fog.near, far: scene.fog.far };

  const clack = createInstrument(presetParams("drum-rim"), C.SWITCH_POSITION, C.SWITCH_SOUND_GAIN);
  const note = presetParams("drum-rim").rootNote;

  let on = false;
  let onToggle = null;
  let flicker = -1; // seconds since the click while the tubes start, else -1

  function show(lit) {
    light.intensity = lit ? C.CLEANING_INTENSITY : 0;
    tubes.visible = lit;
    if (smoke) {
      scene.fog.near = lit ? C.CLEANING_FOG_NEAR : smoke.near;
      scene.fog.far = lit ? C.CLEANING_FOG_FAR : smoke.far;
    }
  }

  /** @param {boolean} value @param {boolean} [quiet] — no click and no stutter (the state as it was found) */
  function setOn(value, quiet = false) {
    const next = forced || value;
    lever.rotation.x = next ? -C.SWITCH_LEVER_TILT : C.SWITCH_LEVER_TILT;
    if (next === on) return;
    on = next;
    flicker = on && !quiet ? 0 : -1;
    show(on);
    if (!quiet) clack.hit(note - (on ? 5 : 9), 1);
  }

  lever.rotation.x = C.SWITCH_LEVER_TILT;
  if (forced) setOn(true, true);

  const raycaster = new THREE.Raycaster();
  return {
    /** A click on the switch (true if it was hit). */
    handleClick(camera, ndc) {
      raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
      raycaster.far = C.SWITCH_CLICK_DISTANCE;
      if (raycaster.intersectObject(hit, false).length === 0) return false;
      if (onToggle) onToggle(!on);
      else setOn(!on);
      return true;
    },
    /** Multiplayer: the switch asks `toggle(next)` (the database) instead of switching by itself; `setOn` follows its answer. */
    setToggleHandler(toggle) {
      onToggle = toggle;
    },
    setOn,
    /** Call every frame: the stutter of the starting tubes. */
    update(seconds) {
      if (flicker < 0) return;
      flicker += seconds;
      let lit = false;
      for (const [at, value] of C.CLEANING_FLICKER) if (flicker >= at) lit = value;
      show(lit);
      if (flicker >= C.CLEANING_FLICKER.at(-1)[0]) flicker = -1;
    },
  };
}
