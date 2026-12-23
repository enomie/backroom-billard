/**
 * Darts: practice alone, or a game of up to four over the database (setMatch / addPin). Aiming with a restless crosshair, holding and letting go to throw, the flight, what the dart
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
/** Called every frame: only touch the page on a change. */
const setHidden = (id, hidden) => {
  const node = element(id);
  if (node.hidden !== hidden) node.hidden = hidden;
};

/**
 * @param {ReturnType<typeof import("./dart-machine.js").createDartMachine>} machine
 * @param {{ sway: (time: number) => number, shotError: () => number }} player the player's condition
 * @param {(pin: object) => void} onThrow a dart of mine in the multiplayer room: { turnNo, x, y, z, material, points, label }
 */
export function createDartGame(machine, player, onThrow) {
  const shade = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: C.SHADOW_OPACITY, depthWrite: false, side: THREE.DoubleSide });
  const k = C.SHADOW_FALL;
  const ontoBoard = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, -k, k * C.BOARD_FACE_Z, 0, 0, 0, C.BOARD_FACE_Z + 0.0008, 0, 0, 0, 1);
  /** The three darts of a player and their shadows on the board (the dart again, black, flattened away from the light above). */
  const sets = [];
  const setOf = (seat) =>
    (sets[seat - 1] ||= Array.from({ length: C.DARTS_PER_TURN }, () => {
      const mesh = createDart(seat - 1);
      const shadow = createDart(seat - 1);
      shadow.traverse((part) => {
        if (part.isMesh) [part.material, part.frustumCulled] = [shade, false];
      });
      shadow.matrixAutoUpdate = false;
      mesh.visible = shadow.visible = false;
      machine.root.add(mesh, shadow);
      return { mesh, shadow };
    }));

  const lineZ = C.BOARD_FACE_Z + C.THROW_DISTANCE;
  const aim = new THREE.Vector2(0, C.BOARD_CENTER_HEIGHT);
  const point = new THREE.Vector2(); // where the crosshair is now: the aim and its restlessness
  let match = null; // the machine of the multiplayer room (null: single player, or a database without darts)
  let board = { turnNo: 0, seat: 1, count: 0 }; // whose darts are up there
  let queue = []; // darts of others that have not flown yet
  // practice (alone): counted here
  let rest = C.DART_GAME_POINTS;
  let used = 0; // darts of this game
  let turn = 0; // points of this turn
  let outcome = null; // "bust" or "done", while pausing
  let message = "";
  let holdSince = null;
  let flight = null;
  let falling = [];
  let pause = 0; // until the darts come back
  let atLine = false;
  let roomFov = 0;

  const playing = () => match?.state === C.DART_STATE.playing;
  const staking = () => match?.state === C.DART_STATE.staking;
  const mySeat = () => match?.mySeat || 1;
  const seatRow = (seat) => match?.seats.find((r) => r.seat === seat);
  const myTurn = () => playing() && match.turnSeat === match.mySeat;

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

  /** The LED displays, lamps and holders: the whole machine as it stands (a display repaints only on a change). */
  function showMachine() {
    for (let i = 0; i < 4; i++) {
      const row = seatRow(i + 1);
      let value = null;
      if (playing()) value = row?.playing ? row.rest - (match.turnSeat === row.seat ? match.turnPoints : 0) : null;
      else if (atLine && i === mySeat() - 1) value = rest - (outcome === "bust" ? 0 : turn);
      machine.showScore(i, value);
      machine.setLamp(i, playing() ? match.turnSeat === i + 1 : atLine && i === mySeat() - 1);
      machine.showDarts(i, match ? !row : !(atLine && i === 0));
    }
  }

  function clearBoard(turnNo, seat) {
    for (const set of sets) for (const dart of set ?? []) dart.mesh.visible = dart.shadow.visible = false;
    falling = [];
    board = { turnNo, seat, count: 0 };
    pause = 0;
  }

  /** The next turn: the darts come back; alone the points are counted. */
  function newTurn() {
    if (!playing()) {
      if (outcome === "done") [rest, used] = [C.DART_GAME_POINTS, 0];
      else if (outcome !== "bust") rest -= turn;
    }
    [turn, outcome, message] = [0, null, ""];
    clearBoard(playing() ? match.turnNo : (match?.turnNo ?? 0), playing() ? match.turnSeat : mySeat());
  }

  function startFlight(seat, impact) {
    const dart = setOf(seat)[board.count];
    const [fromX, fromY, ahead] = C.FLIGHT_FROM;
    flight = { dart, from: new THREE.Vector3(fromX, fromY, lineZ - ahead), to: new THREE.Vector3(impact.x, impact.y, impact.z), age: 0, impact };
    dart.mesh.visible = true;
    board.count++;
  }

  /** May I throw now? */
  const ready = () => {
    if (!atLine || flight || queue.length || pause || staking()) return false;
    if (playing()) return myTurn() && board.turnNo === match.turnNo && board.count < C.DARTS_PER_TURN;
    return board.count < C.DARTS_PER_TURN;
  };

  /** Let go: the point of impact is fixed now, the flight only shows it. */
  function release() {
    if (holdSince === null) return;
    const strength = power();
    holdSince = null;
    if (!ready()) return;
    restlessness();
    const scatter = () => (Math.random() * 2 - 1) * C.THROW_SCATTER + player.shotError() * C.THROW_DISTANCE;
    const [low, high] = C.POWER_ZONE;
    const off = strength < low ? strength - low : strength > high ? strength - high : 0;
    const x = point.x + scatter();
    const y = point.y + scatter() + off * C.POWER_DROP;
    const short = strength < C.POWER_SHORT || y <= 0;
    const impact = short ? { x, y: 0, z: C.DART_DEPTH + 0.2 + Math.random() * 0.8, material: "floor", points: 0, label: "0" } : impactAt(x, y);
    message = "";
    startFlight(mySeat(), impact);
    used++;
    if (match) onThrow({ turnNo: match.turnNo, x: impact.x, y: impact.y, z: impact.z, material: impact.material, points: impact.points, label: impact.label });
  }

  /** The dart's point is at `at`, it flies towards `way` (its tail behind it). */
  function pose(dart, at, way) {
    dart.position.copy(at);
    dart.quaternion.setFromUnitVectors(UP, way.clone().negate().normalize());
  }

  function arrive() {
    const { dart, impact, to, from } = flight;
    const mesh = dart.mesh;
    playDartSound(impact.material, machine.root.localToWorld(to.clone()).toArray());
    const way = to.clone().sub(from).add(new THREE.Vector3(0, -4 * C.FLIGHT_ARC, 0)).normalize();
    if (impact.material === "metal") {
      // thrown back from the wall: it drops to the floor
      falling.push({ mesh, velocity: new THREE.Vector3((Math.random() - 0.5) * 0.7, Math.random() * 0.5, 0.5 + Math.random() * 0.5), spin: 6 + Math.random() * 8 });
    } else if (impact.material === "floor") {
      lie(mesh, to);
    } else {
      pose(mesh, to.clone().addScaledVector(way, C.STICK_DEPTH), way);
      if (impact.z === C.BOARD_FACE_Z) {
        mesh.updateMatrix();
        dart.shadow.matrix.multiplyMatrices(ontoBoard, mesh.matrix);
        dart.shadow.visible = true;
      }
    }
    flight = null;
    message = impact.label;

    if (playing()) {
      turn += impact.points;
      // (the database counts; this is only the message. After the last dart of a turn its rest is the new one already.)
      const row = seatRow(board.seat);
      if (board.turnNo === match.turnNo && row && turn > row.rest) message = t("dart.bust");
      return;
    }
    if (staking() || board.seat !== mySeat() || !atLine) return; // the last dart of a game, or somebody else practises
    if (turn + impact.points > rest) [outcome, message] = ["bust", t("dart.bust")];
    else {
      turn += impact.points;
      if (turn === rest) [outcome, message] = ["done", t("dart.done", { darts: used })];
    }
    if (outcome || board.count === C.DARTS_PER_TURN) pause = C.TURN_PAUSE + (outcome ? 1.5 : 0);
  }

  function lie(mesh, at) {
    mesh.position.set(at.x, C.DART_BARREL_RADIUS * 3, at.z);
    mesh.rotation.set(Math.PI / 2, Math.random() * Math.PI * 2, 0, "YXZ");
  }

  function fly(dt) {
    if (flight) {
      flight.age += dt;
      const at01 = Math.min(1, flight.age / C.FLIGHT_SECONDS);
      const at = flight.from.clone().lerp(flight.to, at01);
      at.y += C.FLIGHT_ARC * 4 * at01 * (1 - at01);
      const way = flight.to.clone().sub(flight.from);
      way.y += C.FLIGHT_ARC * 4 * (1 - 2 * at01);
      way.x += Math.sin(flight.age * 60) * 0.08 * (1 - at01); // the tail wags
      pose(flight.dart.mesh, at, way);
      if (at01 === 1) arrive();
    }
    falling = falling.filter((f) => {
      f.velocity.y -= 9.8 * dt;
      f.mesh.position.addScaledVector(f.velocity, dt);
      f.mesh.rotateX(f.spin * dt);
      if (f.mesh.position.y > C.DART_BARREL_RADIUS * 3) return true;
      playDartSound("floor", machine.root.localToWorld(f.mesh.position.clone()).toArray());
      lie(f.mesh, f.mesh.position.clone());
      return false;
    });
  }

  /** The darts of others fly one after the other; a new turn (of theirs) first clears the board. */
  function followOthers() {
    if (flight || pause) return;
    const pin = queue[0];
    if (pin) {
      if (pin.turnNo !== board.turnNo || pin.seat !== board.seat || board.count === C.DARTS_PER_TURN) {
        if (board.count) pause = C.TURN_PAUSE;
        else [board.turnNo, board.seat, turn] = [pin.turnNo, pin.seat, 0];
        return;
      }
      queue.shift();
      startFlight(pin.seat, pin);
    } else if (playing() && board.turnNo !== match.turnNo) {
      if (board.count) pause = C.TURN_PAUSE;
      else newTurn();
    }
  }

  /** After the pause: the darts go, and whatever is next comes up. */
  function afterPause() {
    const pin = queue[0];
    if (!pin) return newTurn();
    [turn, outcome, message] = [0, null, ""];
    clearBoard(pin.turnNo, pin.seat);
  }

  function showHud(camera) {
    const lines = [];
    if (playing()) {
      lines.push(match.seats.filter((r) => r.playing).map((r) => `${r.seat === match.turnSeat ? "▶ " : ""}${r.name} ${r.rest - (r.seat === match.turnSeat ? match.turnPoints : 0)}`).join("  ·  "));
      const seconds = Math.max(0, Math.ceil((C.DART_TURN_SECONDS * 1000 - (match.now() - match.turnStartedAt)) / 1000));
      const who = myTurn() ? t("dart.yourTurn") : t("dart.turnOf", { name: seatRow(match.turnSeat)?.name ?? "" });
      lines.push([who, t("dart.round", { round: match.round, rounds: C.DART_ROUNDS }), t("dart.pot", { amount: "$ " + match.pot.toLocaleString("en-US") }), `${seconds} s`, message].filter(Boolean).join(" · "));
    } else if (!staking()) {
      const left = C.DARTS_PER_TURN - (board.seat === mySeat() ? board.count : 0);
      lines.push([t("dart.status", { rest: rest - (outcome === "bust" ? 0 : turn), darts: "●".repeat(left) || "–", turn }), message].filter(Boolean).join(" · "));
    }
    const status = lines.join("\n");
    const line = element("dart-status");
    if (line.textContent !== status) line.textContent = status;
    const strength = holdSince === null ? 0 : power();
    const [low, high] = C.POWER_ZONE;
    element("dart-mark").style.left = `${strength * 100}%`;
    element("dart-dim").style.width = `${(1 - strength) * 100}%`;
    element("dart-mark").classList.toggle("is-hit", strength >= low && strength <= high);
    setHidden("dart-throwing", staking() || (playing() && !myTurn()));
    const cross = element("dart-cross");
    const show = ready();
    setHidden("dart-cross", !show);
    if (!show) return;
    restlessness();
    camera.updateMatrixWorld();
    const at = machine.root.localToWorld(new THREE.Vector3(point.x, point.y, C.BOARD_FACE_Z)).project(camera);
    cross.style.transform = `translate(${((at.x + 1) / 2) * window.innerWidth}px, ${((1 - at.y) / 2) * window.innerHeight}px)`;
  }

  return {
    hold() {
      if (holdSince === null && ready()) holdSince = performance.now();
    },
    release,
    /** Move the crosshair with the pointer (pixels of the screen). */
    drag(dx, dy) {
      const perPixel = (2 * C.THROW_DISTANCE * Math.tan(THREE.MathUtils.degToRad(C.DART_FOV / 2))) / window.innerHeight;
      aim.x += dx * perPixel;
      aim.y -= dy * perPixel;
      confine();
    },
    /** The machine of the room: { state, mySeat (0: not there), turnSeat, turnNo, turnPoints, round, pot, turnStartedAt, seats, now() }, or null. */
    setMatch(next) {
      const started = next?.state === C.DART_STATE.playing && match?.state !== C.DART_STATE.playing;
      const ended = match?.state === C.DART_STATE.playing && next?.state !== C.DART_STATE.playing;
      match = next;
      if (started || ended) {
        [rest, used, turn, outcome, message] = [C.DART_GAME_POINTS, 0, 0, null, ""];
        if (started) {
          queue = [];
          flight = null;
          clearBoard(match.turnNo, match.turnSeat);
        } else if (match?.state === C.DART_STATE.waiting) pause = C.TURN_PAUSE; // (left alone: the darts come back, practice)
      }
    },
    /** A dart that somebody else threw. */
    addPin(pin) {
      queue.push(pin);
    },
    /** My darts and theirs have landed and been taken out: I can walk to the table or back. */
    get settled() {
      return !flight && !queue.length && !pause;
    },
    /** Every frame, after the camera is placed. @param {boolean} here I am at the machine @param {boolean} line at the throw line */
    update(dt, camera, here, line) {
      if (line && !roomFov) roomFov = camera.fov;
      if (atLine && !line) {
        holdSince = null;
        if (!playing() && !here) {
          // a turn alone that is left unfinished does not count; the game stays
          used -= board.seat === mySeat() ? board.count : 0;
          [turn, outcome] = [0, null];
          clearBoard(board.turnNo, board.seat);
          flight = null;
        }
      }
      atLine = line;
      const fov = line ? C.DART_FOV : roomFov;
      if (fov && Math.abs(camera.fov - fov) > 0.01) {
        camera.fov += (fov - camera.fov) * (1 - Math.exp(-6 * dt));
        camera.updateProjectionMatrix();
      }
      fly(dt);
      if (pause && (pause -= dt) <= 0) afterPause();
      followOthers();
      showMachine();
      setHidden("dart-hud", !here);
      if (!here) setHidden("dart-cross", true);
      else showHud(camera);
    },
  };
}
