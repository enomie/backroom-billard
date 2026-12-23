/**
 * Darts for a single player: aiming with a restless crosshair, holding and letting go to throw, the flight, what the dart
 * hits, the points. In the machine's local frame (dart-constants.js). See _docs/dart.md.
 */
import * as THREE from "three";
import { createDart } from "./dart-model.js";
import { impactAt } from "./dart-throw.js";
import { playDartSound } from "./dart-sounds.js";
import { t } from "./i18n/index.js";
import { SWAY_PITCH_OFFSET } from "./player-constants.js";
import * as C from "./dart-constants.js";

const UP = new THREE.Vector3(0, 1, 0);
const element = (id) => document.getElementById(id);

/**
 * @param {ReturnType<typeof import("./dart-machine.js").createDartMachine>} machine
 * @param {{ sway: (time: number) => number, shotError: () => number }} player the player's condition
 */
export function createDartGame(machine, player) {
  const darts = Array.from({ length: 3 }, () => {
    const mesh = createDart(0);
    mesh.visible = false;
    machine.root.add(mesh);
    return mesh;
  });
  // their shadows on the board: each dart again, black, flattened onto the board away from the light above
  const shade = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: C.SHADOW_OPACITY, depthWrite: false, side: THREE.DoubleSide });
  const shadows = darts.map(() => {
    const shadow = createDart(0);
    shadow.traverse((part) => {
      if (part.isMesh) [part.material, part.frustumCulled] = [shade, false];
    });
    shadow.matrixAutoUpdate = false;
    shadow.visible = false;
    machine.root.add(shadow);
    return shadow;
  });
  const k = C.SHADOW_FALL;
  const ontoBoard = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -k, k * C.BOARD_FACE_Z, 0, 0, 0, C.BOARD_FACE_Z + 0.0008, 0, 0, 0, 1);
  const lineZ = C.BOARD_FACE_Z + C.THROW_DISTANCE;
  const aim = new THREE.Vector2(0, C.BOARD_CENTER_HEIGHT);
  const point = new THREE.Vector2(); // where the crosshair is now: the aim and its restlessness
  let rest = C.DART_GAME_POINTS;
  let thrown = 0; // darts of this turn
  let used = 0; // darts of this game
  let turn = 0; // points of this turn
  let message = "";
  let holdSince = null;
  let flight = null;
  let falling = [];
  let pause = 0; // until the darts come back
  let outcome = null; // "bust" or "done", while pausing
  let seated = false;
  let roomFov = 0;

  const power = () => {
    const x = (((performance.now() - holdSince) / 1000 / C.POWER_SECONDS) * 2) % 2;
    return x > 1 ? 2 - x : x;
  };

  /** Keep the aim inside its ellipse. */
  function confine() {
    const x = aim.x / C.AIM_HALF_WIDTH;
    const y = (aim.y - C.AIM_CENTER_HEIGHT) / C.AIM_HALF_HEIGHT;
    const out = Math.hypot(x, y);
    if (out > 1) aim.set((x / out) * C.AIM_HALF_WIDTH, C.AIM_CENTER_HEIGHT + (y / out) * C.AIM_HALF_HEIGHT);
  }

  function restlessness() {
    const s = performance.now() / 1000;
    point.set(
      aim.x + C.AIM_TREMOR * Math.sin(s * 2.3) + player.sway(s) * C.AIM_CONDITION,
      aim.y + C.AIM_TREMOR * Math.sin(s * 3.1 + 1) + player.sway(s + SWAY_PITCH_OFFSET) * C.AIM_CONDITION
    );
  }

  const showRest = () => machine.showScore(0, seated ? rest - (outcome === "bust" ? 0 : turn) : null);

  function newTurn() {
    if (outcome === "done") [rest, used] = [C.DART_GAME_POINTS, 0];
    else if (outcome !== "bust") rest -= turn;
    [thrown, turn, pause, outcome, message] = [0, 0, 0, null, ""];
    for (const dart of [...darts, ...shadows]) dart.visible = false;
    falling = [];
    showRest();
  }

  /** Let go: the point of impact is fixed now, the flight only shows it. */
  function release() {
    if (holdSince === null) return;
    const strength = power();
    holdSince = null;
    restlessness();
    const scatter = () => (Math.random() * 2 - 1) * C.THROW_SCATTER + player.shotError() * C.THROW_DISTANCE;
    const [low, high] = C.POWER_ZONE;
    const off = strength < low ? strength - low : strength > high ? strength - high : 0;
    const x = point.x + scatter();
    const y = point.y + scatter() + off * C.POWER_DROP;
    const short = strength < C.POWER_SHORT || y <= 0;
    const impact = short ? { x, y: 0, z: C.DART_DEPTH + 0.2 + Math.random() * 0.8, material: "floor", points: 0, label: "0" } : impactAt(x, y);
    const [fromX, fromY, ahead] = C.FLIGHT_FROM;
    flight = { dart: darts[thrown], from: new THREE.Vector3(fromX, fromY, lineZ - ahead), to: new THREE.Vector3(impact.x, impact.y, impact.z), age: 0, impact };
    flight.dart.visible = true;
    thrown++;
    used++;
  }

  /** The dart's point is at `at`, it flies towards `way` (its tail behind it). */
  function pose(dart, at, way) {
    dart.position.copy(at);
    dart.quaternion.setFromUnitVectors(UP, way.clone().negate().normalize());
  }

  function arrive() {
    const { dart, impact, to, from } = flight;
    playDartSound(impact.material, machine.root.localToWorld(to.clone()).toArray());
    const way = to.clone().sub(from).add(new THREE.Vector3(0, -4 * C.FLIGHT_ARC, 0)).normalize();
    if (impact.material === "metal") {
      // thrown back from the wall: it drops to the floor
      falling.push({ dart, velocity: new THREE.Vector3((Math.random() - 0.5) * 0.7, Math.random() * 0.5, 0.5 + Math.random() * 0.5), spin: 6 + Math.random() * 8 });
    } else if (impact.material === "floor") {
      lie(dart, to);
    } else {
      pose(dart, to.clone().addScaledVector(way, C.STICK_DEPTH), way);
      if (impact.z === C.BOARD_FACE_Z) {
        const shadow = shadows[darts.indexOf(dart)];
        dart.updateMatrix();
        shadow.matrix.multiplyMatrices(ontoBoard, dart.matrix);
        shadow.visible = true;
      }
    }
    flight = null;

    message = impact.label;
    if (turn + impact.points > rest) [outcome, message] = ["bust", t("dart.bust")];
    else {
      turn += impact.points;
      if (turn === rest) [outcome, message] = ["done", t("dart.done", { darts: used })];
    }
    if (outcome || thrown === darts.length) pause = C.TURN_PAUSE + (outcome ? 1.5 : 0);
    showRest();
  }

  function lie(dart, at) {
    dart.position.set(at.x, C.DART_BARREL_RADIUS * 3, at.z);
    dart.rotation.set(Math.PI / 2, Math.random() * Math.PI * 2, 0, "YXZ");
  }

  function fly(dt) {
    if (flight) {
      flight.age += dt;
      const k = Math.min(1, flight.age / C.FLIGHT_SECONDS);
      const at = flight.from.clone().lerp(flight.to, k);
      at.y += C.FLIGHT_ARC * 4 * k * (1 - k);
      const way = flight.to.clone().sub(flight.from);
      way.y += C.FLIGHT_ARC * 4 * (1 - 2 * k);
      way.x += Math.sin(flight.age * 60) * 0.08 * (1 - k); // the tail wags
      pose(flight.dart, at, way);
      if (k === 1) arrive();
    }
    falling = falling.filter((f) => {
      f.velocity.y -= 9.8 * dt;
      f.dart.position.addScaledVector(f.velocity, dt);
      f.dart.rotateX(f.spin * dt);
      if (f.dart.position.y > C.DART_BARREL_RADIUS * 3) return true;
      playDartSound("floor", machine.root.localToWorld(f.dart.position.clone()).toArray());
      lie(f.dart, f.dart.position.clone());
      return false;
    });
  }

  /** Sitting down to the game, or getting up: the player's darts leave the holder or return to it. */
  function setSeated(now, camera) {
    seated = now;
    machine.showDarts(0, !now);
    machine.setLamp(0, now);
    if (now) roomFov ||= camera.fov;
    else {
      holdSince = flight = null;
      outcome = null;
      turn = 0; // (a turn left unfinished does not count; the game stays)
      used -= thrown;
      newTurn();
    }
    showRest();
    element("dart-hud").hidden = !now;
  }

  function showHud(camera) {
    const status = [t("dart.status", { rest: rest - (outcome === "bust" ? 0 : turn), darts: "●".repeat(darts.length - thrown) || "–", turn }), message].filter(Boolean).join(" · ");
    const line = element("dart-status");
    if (line.textContent !== status) line.textContent = status;
    element("dart-mark").style.left = `${(holdSince === null ? 0 : power()) * 100}%`;
    const cross = element("dart-cross");
    const show = !flight && !pause;
    cross.hidden = !show;
    if (!show) return;
    restlessness();
    camera.updateMatrixWorld();
    const at = machine.root.localToWorld(new THREE.Vector3(point.x, point.y, C.BOARD_FACE_Z)).project(camera);
    cross.style.transform = `translate(${((at.x + 1) / 2) * window.innerWidth}px, ${((1 - at.y) / 2) * window.innerHeight}px)`;
  }

  return {
    hold() {
      if (seated && holdSince === null && !flight && !pause) holdSince = performance.now();
    },
    release,
    /** Move the crosshair with the pointer (pixels of the screen). */
    drag(dx, dy) {
      const perPixel = (2 * C.THROW_DISTANCE * Math.tan(THREE.MathUtils.degToRad(C.DART_FOV / 2))) / window.innerHeight;
      aim.x += dx * perPixel;
      aim.y -= dy * perPixel;
      confine();
    },
    /** Every frame, after the camera is placed. @param {boolean} atMachine I stand at the throw line */
    update(dt, camera, atMachine) {
      if (atMachine !== seated) setSeated(atMachine, camera);
      const fov = seated ? C.DART_FOV : roomFov;
      if (fov && Math.abs(camera.fov - fov) > 0.01) {
        camera.fov += (fov - camera.fov) * (1 - Math.exp(-6 * dt));
        camera.updateProjectionMatrix();
      }
      if (!seated) {
        element("dart-cross").hidden = true;
        return;
      }
      fly(dt);
      if (pause && (pause -= dt) <= 0) newTurn();
      showHud(camera);
    },
  };
}
