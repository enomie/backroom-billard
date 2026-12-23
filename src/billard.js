"use strict";

import {
  PLAY_L,
  HEAD_SPOT_Z,
  PLAY_W,
  TABLE_H,
  BALL_RADIUS_REAL,
  CUSHION_NOSE_TO_BED,
  CUSHION_PROFILE_WIDTH,
  RAIL_WOOD_DEPTH,
  FELT_BED_DEPTH,
  TABLE_OUTER_X,
  TABLE_OUTER_Z,
} from "./table-constants.js";
import { createPocketSpecs } from "./pocket-spec.js";
import { createPhysicsWorld } from "./physics-world.js";
import { createCeilingLamps } from "./ceiling-lamps.js";
import { captureRoomReflection, reflectMetals, createStudioStrips } from "./ball-reflection.js";
import { createRoom } from "./room.js";
import { createFurniture } from "./furniture.js";
import { createChessTable } from "./chess-table.js";
import { createChessGame } from "./chess-game.js";
import { CHESS_TABLE_X, CHESS_TABLE_Z } from "./chess-table-constants.js";
import { createCandles } from "./candle.js";
import { createAshtrays } from "./ashtray.js";
import { createCoatStands } from "./coat-stand.js";
import { createCeilingFan } from "./ceiling-fan.js";
import { createGlasses } from "./glasses.js";
import { createBottles } from "./bottles.js";
import { createCigarettes } from "./cigarettes.js";
import { createCigarettePacks } from "./cigarette-pack.js";
import { createLighters } from "./lighter.js";
import { createAtmosphere } from "./atmosphere.js";
import { createExhale } from "./exhale.js";
import { createSmoking } from "./smoking.js";
import { createDrinking } from "./drinking.js";
import { createSettings } from "./settings.js";
import { createBallMesh, ballDot } from "./balls.js";
import { RACK_ORDER } from "./ball-constants.js";
import { isStartScreenOpen } from "./start-screen.js";
import { createDoor } from "./door.js";
import { createNeonSign } from "./neon-sign.js";
import { createPiano } from "./piano.js";
import { createMic } from "./mic.js";
import { createVoice } from "./voice.js";
import { createDrums } from "./drums.js";
import { DRUMS_MIDI } from "./drums-constants.js";
import { createBass } from "./bass.js";
import { PLAYED_PIANO, PLAYED_PEDAL, PLAYED_DRUM, PLAYED_BASS } from "./multiplayer-constants.js";
import { onMidi } from "./beat-studio/midiin.js";
import { createMidiOctave } from "./midi-octave.js";
import { createPlayerState } from "./player-state.js";
import { SWAY_PITCH_OFFSET } from "./player-constants.js";
import { createWallet } from "./wallet.js";
import { createStakeWindow } from "./stake-window.js";
import { createRankingPanel } from "./ranking-panel.js";
import { debugFlag } from "./debug-flags.js";
import { applyDebugCamera } from "./debug-camera.js";
import { createFullscreenButton } from "./fullscreen.js";
import { createSeats } from "./seats.js";
import { createPlaceKits } from "./place-kits.js";
import { SEAT_PLACES, PIANO_PLACE, DRUMS_PLACE, BASS_PLACE, MIC_PLACE, CHESS_PLACES, DART_LINES, DART_WAITS, TABLE_RESERVED } from "./places.js";
import { PLACE_ASHTRAY_SCALE, PLACE_REACH, PLACE_LOOK_YAW, PLACE_LOOK_DOWN, PLACE_LOOK_UP, PLACE_LOOK_TOUCH } from "./places-constants.js";
import { createChatBox } from "./chat-box.js";
import { createDrinkMenu } from "./drink-menu.js";
import { createWallLamps } from "./wall-lamps.js";
import { createPictures } from "./pictures.js";
import { createDartMachine } from "./dart-machine.js";
import { createDartGame } from "./dart-game.js";
import { onDartTables, dartWorld, DART_STATE, DART_ASHTRAY_LOCAL, DART_ASHTRAY_SCALE, DART_DEPTH, DART_REACH } from "./dart-constants.js";
import { createRadio } from "./radio.js";
import { createLightSwitch } from "./light-switch.js";
import { createCoinBox } from "./coin-box.js";
import { RADIO_WALL_SIDE } from "./radio-constants.js";
import { createBar } from "./bar.js";
import { createBarLamps } from "./bar-lamps.js";
import { createBackbar } from "./backbar.js";
import { createFaceBall } from "./face-ball.js";
import { createMultiplayer } from "./multiplayer.js";
import { roomNote, renderNote } from "./room-notices.js";
import { isCountry, flagUrl } from "./country-list.js";
import { createShotRecorder, createShotReplay } from "./shot-replay.js";
import { AIM_SEND_SECONDS, TURN_LIMIT_SECONDS } from "./multiplayer-constants.js";
import { DRINK_SIPS } from "./glasses-constants.js";
import { PACK_SIZE } from "./cigarette-pack.js";
import { createCueModel, CUE_LENGTH } from "./cue-model.js";
import { playDrawBackSound, playForwardSound, playStrikeSound } from "./shot-sounds.js";
import { playBallHitSound, playCushionHitSound } from "./collision-sounds.js";
import { playPocketEntrySound, playCupLandingSound, playCupWallSound } from "./cup-sounds.js";
import { updateAudioListener } from "./audio.js";
import { updateRollingSound } from "./rolling-sound.js";
import { BALL_TOUCH_DISTANCE } from "./sound-constants.js";
import {
  CUE_FOLLOW_THROUGH_TIME,
  CUE_RELAX_TIME,
  CUE_RETURN_TIME,
  CUE_CARRY_TIP,
  CUE_CARRY_DIRECTION,
  CUE_SWAY_AMPLITUDE,
  CUE_SWAY_SPEED,
  CUE_AIM_GAP,
  CUE_STRIKE_OFFSET_MAX,
  CUE_BACK_GAP_MIN,
  CUE_BACK_GAP_MAX,
  CUE_BACK_TIME_MIN,
  CUE_BACK_TIME_MAX,
  CUE_HOLD_TIME_MIN,
  CUE_HOLD_TIME_MAX,
  CUE_FOLLOW_DISTANCE,
  CUE_STRIKE_RESTITUTION,
  CUE_STROKE_SUBSTEPS,
  CUE_PITCH_BELOW_CAMERA,
  CUE_PITCH_MIN,
  CUE_PITCH_MAX,
} from "./cue-constants.js";
import {
  FREE_CAM_SPEED,
  FREE_CAM_LOOK_SENSITIVITY,
  FREE_CAM_TOUCH_TURN,
  FREE_CAM_TOUCH_MOVE,
  FREE_CAM_MIN_Y,
  FREE_CAM_MAX_Y,
  FREE_CAM_START_POSITION,
  FREE_CAM_START_TARGET,
  FREE_CAM_ROOM_MARGIN,
  CAMERA_FLIGHT_SECONDS,
  FREE_CAM_BACK,
  FREE_CAM_SIDE,
  FREE_CAM_UP,
  FREE_CAM_PITCH,
  FREE_CAM_HEAD_DISTANCE,
  SPECTATOR_TABLE_DISTANCE,
  COIN_BOX_REACH,
  FP_CAM_DISTANCE,
  FP_CAM_MIN_ELEVATION,
  FP_CAM_MAX_ELEVATION,
  FP_CAM_DEFAULT_ELEVATION,
  FP_CAM_KEY_TURN_SPEED,
  FP_CAM_FOCUS_RATE,
  SHOT_REST_DELAY,
  ROOM_LENGTH,
  DOOR_SPAWN_DISTANCE,
  DOOR_SPAWN_EYE_HEIGHT,
  ROOM_WIDTH,
  ROOM_HEIGHT,
  ROOM_AMBIENT_COLOR,
  ROOM_AMBIENT_INTENSITY,
  METAL_REFLECTION_FROM,
  LAMP_SHADOW_SWAY_INTERVAL,
  LAMP_SHADOW_BURN_STEP,
} from "./room-constants.js";
import { PIANO_SEAT_SECONDS } from "./piano-constants.js";
import { t, onLanguageChange } from "./i18n/index.js";
import {
  PHYSICS_STEP,
  REST_LINEAR_SPEED,
  REST_SURFACE_SPEED,
  CUSHION_RESTITUTION,
  CUE_SQUIRT_MAX_DEG,
  SWERVE_BOOST,
  SWERVE_SECONDS,
  TABLE_FRICTION,
  BALL_FRICTION,
  ROLLING_RESISTANCE,
  SIDE_SPIN_DECEL,
  SHOT_SPEED_MIN,
  SHOT_SPEED_MAX,
  SHOT_SPEED_CURVE,
  CUE_RESPAWN_DELAY,
} from "./physics-constants.js";

/** @type {typeof import("three")} */
const THREE = window.THREE;
if (!THREE) {
  throw new Error("THREE is missing — src/entry.js must load before billard.js.");
}

/* ====================================================
   1. GLOBAL VARIABLES & CONSTANTS
==================================================== */
let scene, camera, renderer;
let balls = []; // { mesh, body, collider, pos, vel, radius, isCue, id, inPocket, stray }
/** Object balls that left the table, put back once the table is still (see respawnStrayBalls). */
const strayBalls = [];
/** @type {Map<number, object>} collider handle → ball */
const ballByCollider = new Map();
let cueBall = null;
let cueStickPivot, cueStickMesh, aimLine;

// Table parameters (WPA 9-foot) → table-constants.js
const CUSHION_H = CUSHION_NOSE_TO_BED;
const BALL_R = BALL_RADIUS_REAL;

const tableDimensions = {
  playW: PLAY_W,
  playL: PLAY_L,
  tableH: TABLE_H,
  cushionH: CUSHION_H,
};
const pocketSpecs = createPocketSpecs(tableDimensions);

// State
let camMode = "cue"; // the camera: "cue" (behind the white ball, looking at it), "free" (flies about) or "seat" (on a chair or stool); see setCamMode
let aimAngle = 0; // shot direction −Z (the rack lies in −Z)
// Where the cue tip meets the ball, set with the nub on the shoot button: -1..1 across / up (unit circle)
const strikeNub = { x: 0, y: 0 };
let aimSwayPitch = 0; // the vertical part of the swing: with aimSway the cue tip circles around the target
let aimSway = 0; // the swing of the cue and aim line from the player's condition (rad, player-state.js)
let aimElevation = FP_CAM_DEFAULT_ELEVATION; // camera elevation above the table (rad)
let elevationGlide = false; // a new turn: the elevation eases back to the flat default until the player tilts the camera himself
const camFocus = new THREE.Vector3(); // orbit center of the cue camera (the shot position)
let selectedPower = 0.4; // 0.01 to 1.0 (default: gentle 40%)
const POWER_MIN = 1; // percent: the weakest shot (never 0)
const POWER_MAX = 100;
let isCueMoving = false;
/** True from the shot until the table has come to rest; the cue and the camera stay behind. */
let shotInProgress = false;
let shotRestTimer = 0;
let cueGap = CUE_AIM_GAP; // gap between the cue tip and the ball surface for this frame
/** Running cue stroke (draw back → hold → forward → follow → done), or null. */
let stroke = null;
let tipTouchedCueBall = false; // this stroke: the physical tip has touched the white ball (a coloured ball first is a foul)
let strokeContacted = false; // the tip has hit the ball; the follow-through timer may start
let cueShotTime = 0; // seconds since the shot
let cueRelax = 0; // 0 = aiming/strike pose, 1 = relaxed hold (linear; eased when applied)
let cueRespawnWait = null; // seconds since the white ball is gone (pocketed or off the table); null = it is on the table
let lastShotTime = 0; // guard against double-triggered shots
/** "playing" | "won" | "lost" — the black 8 must be pocketed last */
let gameState = "playing";
const BLACK_BALL_ID = 8;

/** @type {typeof balls} pocketed balls, removed after the physics step */
const pendingRemoval = [];
let physics = null; // Rapier world (physics-world.js)
let ballReflection = null; // captured room reflection used by the ball materials
let exhale = null; // exhaled smoke cloud (exhale.js)
let packs = null; // the cigarette packs (cigarette-pack.js)
let lighters = null; // the two lighters (lighter.js)
let wallet = null; // the player's money (wallet.js)
let stakeWindow = null; // the stake window and the table bet (stake-window.js)
let rankingPanel = null; // the world ranking in the settings (ranking-panel.js)
let chatBox = null; // the chat field and my own message (chat-box.js)
let seats = null; // the two seats of the table as wholes (seats.js)
let drinkMenu = null; // the drinks popover (drink-menu.js)
let settings = null; // the settings overlay (settings.js)
let drinking = null; // sips from the player glasses with the R key (drinking.js)
const playerState = createPlayerState(); // thirst / drunk and nerves / desire (player-state.js)
let smoking = null; // drawing on the player's cigarette with the T key (smoking.js)
let atmosphere = null; // drifting fog and light shafts (atmosphere.js)
let cigarettes = null; // single cigarettes in the ashtrays (cigarettes.js)
let bottles = null; // wine and beer bottles (bottles.js)
let glasses = null; // wine and beer glasses (glasses.js)
let ashtrays = null; // glass ashtrays (ashtray.js)
let candles = null; // candle holders on the tables (candle.js)
let piano = null; // grand piano, can be played with the mouse and the keys (piano.js)
let drums = null; // jazz drum kit, played with the mouse, the keys and MIDI (drums.js)
let pianoMine = false; // multiplayer: the database says that I sit at the piano
let pianoSitter = null; // multiplayer: the name of the guest who sits there (not me), or null
let pianoSitterId = null; // and who he is
let drumsMine = false; // the same for the drums
let drumsSitter = null;
let drumsSitterId = null;
let midiOctave = null; // the − / + buttons for MIDI keyboards (midi-octave.js)
let bass = null; // double bass, plucked with the mouse, the keys and MIDI (bass.js)
let mic = null; // the microphone in front of the piano (mic.js)
let micSitter = null; // multiplayer: the name of the guest who stands there (not me), or null
let micSitterId = null; // and who he is
let micMine = false; // the database says that I stand there
let singing = false; // I hold the key at the microphone (push to sing)
// the singer's voice: live from browser to browser, the database only helps to connect
const voice = createVoice(
  (to, session, kind, data) => multiplayer.voiceSignal(to, session, kind, data),
  () => {
    roomNote("mic.none");
    if (myPlace === MIC_PLACE) leaveSeat();
  }
);
let bassMine = false;
let bassSitter = null;
let bassSitterId = null;
let ceilingFan = null; // the turning fan by the entrance (ceiling-fan.js)
let placeKitFactory = null; // the things at a chair or stool (place-kits.js)
let chess = null; // the game on the chess table (chess-game.js)
let chessGuests = [null, null]; // multiplayer: who sits on the chess chairs [white, black]
let chessMine = null; // and my colour there ("w", "b" or null)
let myPlace = null; // where I sit (places.js), or null
let dartGame = null; // darts at the machine (dart-game.js)
let dartNow = null; // the machine of the multiplayer room (from the database; null: single player, or it knows no darts)
let takenRows = []; // multiplayer: the chairs and stools that are taken: [{ place, guest, mine }]
const placeKits = new Map(); // guest (hex, "me": myself) → { place, kit }: whose things stand where
/** The multiplayer game (null fields in single player): is one running, and is it this guest's turn. */
const mpGame = { running: false, myTurn: false, turnSeat: 0 };
let mpWantCamera = null; // "cue" / "free": the camera follows the turn (to the cue view when it is my turn, else free) until it is there
/** The cue of the one who is up, as the others see it: moved by his aim, and during his shot by the replay. */
const remoteCue = { active: false, angle: 0, pitch: 0, x: 0, y: 0, gap: CUE_AIM_GAP, relax: 0, place: null }; // place: where it struck (null: at the ball)
const remoteView = new THREE.Object3D(); // the head of the one who is up (where his camera is): his cue is carried relative to it
const remoteAim = { angle: 0, pitch: 0, x: 0, y: 0 }; // where the aim is going (the cue follows smoothly)
const replay = createShotReplay(); // the shot of the other one, played back a little later
let watchedShot = false; // a spectator has seen a shot of this game (so the end of it is news to him)
let queuedEvents = []; // events (shot result, turn, end) that wait until the replay of the last shot is over
let recorder = null; // writes down my shot for the others
let aimAge = 0;
let mpShot = null; // my shot in a multiplayer game: what happens until the balls lie still, to be reported
let multiplayer = null; // the others: faces at their cameras (multiplayer.js)
let faceBall = null; // the dummy head next to the bar (face-ball.js): only with the debug flag "face" (?debug=face), else null
let lightSwitch = null; // the toggle switch beside the door (light-switch.js)
let radio = null; // radio on the sideboard (radio.js)
let physicsAcc = 0; // time accumulator for fixed physics steps
/** Physics steps still to run after something was put on the table (new rack, re-spotted ball); everything at rest needs no steps. */
let physicsAwake = 0;
const PHYSICS_AWAKE_STEPS = 120;
const noRolling = [];

/** HUD elements that change every frame, looked up once; they are written only when the value changes. */
const hud = {
  markerBody: { element: null, value: NaN },
  markerNicotine: { element: null, value: NaN },
  packCountElement: null,
  packCount: -1,
  sipCountElement: null,
  sipCount: -1,
};
function setMarker(marker, percent) {
  marker.element ??= document.getElementById(marker === hud.markerBody ? "marker-body" : "marker-nicotine");
  const rounded = Math.round(percent * 20) / 20; // 0.05 % steps are far below a pixel
  if (rounded === marker.value) return;
  marker.value = rounded;
  marker.element.style.transform = `translateX(${rounded}cqw)`; // (cqw: of the track; no layout, no paint)
}

/* ====================================================
   2. THREE.JS SCENE & ATMOSPHERE
==================================================== */
function init() {
  const container = document.getElementById("canvas-container");

  // 2.1 Scene & fog (backroom atmosphere without distracting dust/snow)
  scene = new THREE.Scene();
  // (background and linear smoke fog are set up in createRoom)

  // 2.2 Camera
  camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.05,
    50
  );
  camera.position.set(0, TABLE_H + 1.2, 2.0);

  // 2.3 Renderer
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // the shadow maps are redrawn only when a shadow caster moved (see updateShadows)
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  // 2.4 Light & backroom
  setupLightingAndRoom();
  if (new URLSearchParams(location.search).has("perf")) import("./perf-hud.js").then((m) => (perfHud = m.createPerfHud(renderer, scene)));

  // 2.5 Table & pockets with real holes (blueprint: table-blueprint.js)
  const tableDims = {
    playL: PLAY_L,
    playW: PLAY_W,
    tableH: TABLE_H,
    railH: CUSHION_NOSE_TO_BED,
    rubberThick: CUSHION_PROFILE_WIDTH,
    railThick: RAIL_WOOD_DEPTH,
    feltDepth: FELT_BED_DEPTH,
  };
  const colliderGeometries =
    window.BillardTableBlueprint.buildAuthenticTableWithHoles(
      scene,
      tableDims,
      { pocketSpecs }
    );

  // 2.5b Rapier world built from exactly this geometry
  if (!window.RAPIER) {
    throw new Error("Rapier is missing — src/entry.js must set window.RAPIER before billard.js.");
  }
  physics = createPhysicsWorld(
    window.RAPIER,
    colliderGeometries,
    pocketSpecs,
    TABLE_H,
    FELT_BED_DEPTH
  );

  // 2.5c Room reflection for the balls (captured before balls and cue exist)
  ballReflection = captureRoomReflection(renderer, scene);
  candles.applyReflection(ballReflection);
  ashtrays.applyReflection(ballReflection);
  lighters.applyReflection(ballReflection);
  exhale = createExhale(scene);
  atmosphere = createAtmosphere(scene); // after the capture, so the balls do not reflect the haze
  glasses.applyReflection(ballReflection);
  wallet = createWallet((balance) => {
    myBalance = balance;
    renderMatch();
    tellStakeWindow();
  });
  smoking = createSmoking(cigarettes, exhale, wallet, (dt) => playerState.drag(dt), () => ownKit());
  drinkMenu = createDrinkMenu(wallet, (item) => {
    if (wallet.spend(item.price, item.kind)) ownKit()?.glass.replace(item.kind); // (the glass of the kit I have now: he may have sat down meanwhile)
  });
  // he drinks from the glass of his own kit: at his seat, or (no seat) the one in his hand (never the nearest glass: that can be somebody else's)
  const ownGlasses = { get player() { const kit = ownKit(); return kit ? [kit.glass] : []; } };
  drinking = createDrinking(ownGlasses, () => playerState.sip(), () => drinkMenu.show());
  bottles.applyReflection(ballReflection);

  // 2.6 Initialize balls
  setupBalls();

  // 2.7 Cue & aim line
  setupCueAndAimLine();
  // (the metals get their own picture, from beside the table: the one of the balls is half green cloth)
  atmosphere.group.visible = false;
  const strips = createStudioStrips();
  scene.add(strips);
  const metalReflection = captureRoomReflection(renderer, scene, METAL_REFLECTION_FROM);
  scene.remove(strips);
  atmosphere.group.visible = true;
  reflectMetals(scene, metalReflection); // after everything with metal stands
  chess.applyReflection(metalReflection); // (the picture of the balls would show green cloth under the pieces)

  // 2.8 Events & UI
  setupControls();
  renderCameraLabel();
  snapFpsCamera();

  // What never moves keeps its matrices: they are not recomputed every frame, and groups that stay
  // as they are now are not even walked through
  scene.updateMatrixWorld(true);
  for (const child of scene.children) {
    if (STATIC_GROUPS.has(child.name)) child.traverse((object) => (object.matrixAutoUpdate = false));
    if (FROZEN_GROUPS.has(child.name)) child.updateMatrixWorld = () => {};
  }

  // Compile the shaders of what is not in view yet now, not when it first comes into view
  renderer.compileAsync(scene, camera);

  // Start the animation loop
  requestAnimationFrame(gameLoop);
}

/** Groups of the scene whose objects stand still for the whole game. */
const STATIC_GROUPS = new Set(["room", "furniture", "bottles", "ashtrays", "wall-lamps", "ceiling-lamps", "atmosphere", "cigarette-packs", "chess-table", "coat-stands"]);
/** Static groups that nothing is added to or moved in after the start. */
const FROZEN_GROUPS = new Set(["room", "furniture", "bottles", "wall-lamps", "ceiling-lamps", "atmosphere", "coat-stands"]);

/** Jump the cue camera to the cue ball (start, new rack). */
function snapFpsCamera() {
  if (camMode !== "cue" || !cueBall) return;
  camFocus.copy(cueBall.pos);
}

function setupLightingAndRoom() {
  // Weak, dimmed ambient light
  const ambLight = new THREE.AmbientLight(ROOM_AMBIENT_COLOR, ROOM_AMBIENT_INTENSITY);
  scene.add(ambLight);

  // Three identical ceiling lamps above the table (parameters: room-constants.js)
  createCeilingLamps(scene, TABLE_H);

  // Room: carpet floor, cream walls, wooden ceiling + smoke fog, and subtle wall lamps
  createRoom(scene);
  createWallLamps(scene);
  createPictures(scene); // framed pictures and the photo gallery on the long walls
  createDoor(scene); // the (dummy) door in the wall behind the player at the start
  createNeonSign(scene); // the neon sign on the wall opposite
  piano = createPiano(scene, (what, note, velocity) => pianoMine && multiplayer.play(what, note, velocity)); // the grand piano beside it (what I play goes to the others)
  mic = createMic(scene); // in front of the piano
  drums = createDrums(scene, (what, note, velocity) => drumsMine && multiplayer.play(what, note, velocity));
  bass = createBass(scene, (what, note, velocity) => bassMine && multiplayer.play(what, note, velocity));
  connectMidi();
  createFurniture(scene);
  chess = createChessGame(scene, createChessTable(scene).showClock, {
    move: (from, to, promotion) => multiplayer.chessMove(from, to, promotion),
    again: () => multiplayer.chessAgain(),
    now: () => multiplayer.serverNow(),
  });
  candles = createCandles(scene);
  ashtrays = createAshtrays(scene, TABLE_RESERVED);
  dartGame = createDartGame(createDartMachine(scene), playerState, (pin) => multiplayer.dartThrow(pin));
  for (const { x, y, z } of onDartTables(DART_ASHTRAY_LOCAL)) ashtrays.makeFixed(x, y, z, DART_ASHTRAY_SCALE);
  for (const { spots, y } of [PIANO_PLACE, DRUMS_PLACE, BASS_PLACE, MIC_PLACE, ...CHESS_PLACES]) ashtrays.makeFixed(spots.ashtray[0], y, spots.ashtray[1], PLACE_ASHTRAY_SCALE);
  glasses = createGlasses(scene, [...candles.taken, ...ashtrays.taken, ...TABLE_RESERVED]);
  bottles = createBottles(scene, glasses.taken);
  cigarettes = createCigarettes(scene, ashtrays.slots);
  packs = createCigarettePacks(scene, bottles.taken);
  lighters = createLighters(scene);
  seats = createSeats({ glasses, packs, lighters, ashtrays, cigarettes });
  placeKitFactory = createPlaceKits({ glasses, packs, lighters, ashtrays, cigarettes });
  radio = createRadio(scene);
  ceilingFan = createCeilingFan(scene);
  lightSwitch = createLightSwitch(scene);
  createCoatStands(scene); // beside the door (only looks)
  createCoinBox(scene); // only looks (see coin-box.js)
  createBar(scene, glasses, bottles);
  createBarLamps(scene);
  createBackbar(scene, bottles);
  if (debugFlag("face")) faceBall = createFaceBall(scene);
  if (debugFlag("chat")) faceBall?.setMessage("This is a long sample message of ninety characters at most, to see how the bubble breaks it into lines. And a word: Donaudampfschifffahrtsgesellschaft!");
  multiplayer = createMultiplayer(
    scene,
    applyRoom,
    (kind, name) => roomNote(kind === "joined" ? "room.joined" : "room.left", name),
    onMultiplayerGame
  );
  recorder = createShotRecorder((index, bytes) => multiplayer.pushChunk(index, bytes, mpShot?.seq));
  window.setInterval(updateTurnClock, 250);
  rankingPanel = createRankingPanel(() => multiplayer.refreshRanking(), () => ({ name: settingsName, country: matchMe.country }));
  document.getElementById("settings-ranking").addEventListener("click", () => rankingPanel.toggle());
  document.getElementById("dart-ask-yes").addEventListener("click", leaveSeat);
  document.getElementById("dart-ask-no").addEventListener("click", () => (document.getElementById("dart-ask").hidden = true));
  stakeWindow = createStakeWindow({
    onStake: (amount) => (dartStaking() ? multiplayer.dartStake(amount) : multiplayer.setStake(amount)),
    onReady: (ready) => (dartStaking() ? multiplayer.dartReady(ready) : multiplayer.setReady(ready)),
    onLeave: () => leaveSeat(),
    onBid: (amount) => multiplayer.placeBid(amount),
    onWithdraw: () => multiplayer.withdrawBid(),
  });
}

/* ====================================================
   3. GLOSSY BALLS WITH REFLECTIONS
==================================================== */
function setupBalls() {
  physicsAwake = PHYSICS_AWAKE_STEPS; // the new balls settle on the cloth
  cueRespawnWait = null;
  balls.forEach((b) => {
    scene.remove(b.mesh);
    if (physics && b.body) physics.removeBall(b.body);
  });
  balls = [];
  strayBalls.length = 0;
  ballByCollider.clear();
  stroke = null;
  if (physics) physics.cue.collider.setEnabled(false);
  pendingRemoval.length = 0;
  clearPocketedHud();
  hideGameOver();
  shotInProgress = false;
  elevationGlide = true; // a new rack starts like every turn: flat
  cueRelax = 0;

  function createBall(x, z, id) {
    const mesh = createBallMesh(id, ballReflection);
    mesh.position.set(x, TABLE_H + BALL_R, z);
    scene.add(mesh);

    const { body, collider } = physics.addBall(
      { x, y: TABLE_H + BALL_R + 0.0005, z },
      BALL_R
    );
    const bObj = {
      mesh,
      body,
      collider,
      pos: new THREE.Vector3(x, TABLE_H + BALL_R, z),
      vel: new THREE.Vector3(0, 0, 0),
      preVel: new THREE.Vector3(0, 0, 0), // velocity before the last physics step
      radius: BALL_R,
      isCue: id === 0,
      id,
      inPocket: false, // true only once the ball has hit the cup floor
      inHole: false, // currently dropping into a pocket (the entry sound played)
    };
    balls.push(bObj);
    ballByCollider.set(collider.handle, bObj);
    return bObj;
  }

  // Cue ball
  cueBall = createBall(0, HEAD_SPOT_Z, 0);

  // Triangle rack
  const startZ = -PLAY_L * 0.22;
  const rows = 5;
  let idx = 0;
  const rowGap = BALL_R * Math.sqrt(3) + 0.0008;

  for (let r = 0; r < rows; r++) {
    const count = r + 1;
    const startX = -((count - 1) * BALL_R * 1.02);
    for (let c = 0; c < count; c++) {
      const px = startX + c * (BALL_R * 2.04);
      const pz = startZ - r * rowGap;
      const number = RACK_ORDER[idx];
      createBall(px, pz, number);
      idx++;
    }
  }
}

/** Find a free spot for the cue ball (default spot, otherwise further back). */
function findFreeCueSpot(self) {
  const minDistSq = (BALL_R * 2.1) ** 2;
  const isFree = (x, z) =>
    balls.every(
      (o) =>
        o === self || o.inPocket || o.stray || (o.pos.x - x) ** 2 + (o.pos.z - z) ** 2 > minDistSq
    );
  const baseZ = HEAD_SPOT_Z;
  const maxZ = PLAY_L * 0.45;
  for (let z = baseZ; z <= maxZ; z += BALL_R * 0.5) {
    for (const x of [0, BALL_R * 2.5, -BALL_R * 2.5, BALL_R * 5, -BALL_R * 5]) {
      if (isFree(x, z)) return { x, z };
    }
  }
  return { x: 0, z: baseZ };
}

/* ====================================================
   4. FIRST-PERSON CUE & AIM LINE
==================================================== */
function setupCueAndAimLine() {
  cueStickPivot = new THREE.Group();
  scene.add(cueStickPivot);

  // The cue: two wooden parts, white ferrule, pink rubber tip (cue-model.js)
  cueStickMesh = createCueModel();
  cueStickPivot.add(cueStickMesh);

  // Elegant dotted aim line
  const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -2.2)];
  const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
  aimLine = new THREE.Line(
    lineGeo,
    new THREE.LineDashedMaterial({
      color: 0xfde047,
      dashSize: 0.045,
      gapSize: 0.035,
      transparent: true,
      opacity: 0.75,
    })
  );
  aimLine.computeLineDistances();
  scene.add(aimLine);
}

/* ====================================================
   5. SHOT MECHANICS
==================================================== */
const _cueQuatAim = new THREE.Quaternion();
const _cueQuatCarry = new THREE.Quaternion();
const _cueEuler = new THREE.Euler(0, 0, 0, "YXZ");
const _pivotInverse = new THREE.Quaternion();
const _cueCarryPos = new THREE.Vector3();
const _cueCarryDir = new THREE.Vector3();
const _cueForward = new THREE.Vector3(0, 0, 1);

/**
 * Blend between the aiming/strike pose (0) and the relaxed hold (1). The hold is active a moment
 * after the shot until the table is still, and always while the free camera is in use.
 */
function updateCueRelax(dt) {
  if (remoteCue.active) {
    cueRelax = Math.max(0, cueRelax - dt / CUE_RETURN_TIME); // the cue of the one who is up is shown at the ball, not carried
  } else if (camMode !== "cue") {
    cueRelax = Math.min(1, cueRelax + dt / CUE_RELAX_TIME);
  } else if (shotInProgress) {
    if (strokeContacted) cueShotTime += dt; // the follow-through starts at the contact
    if (strokeContacted && cueShotTime > CUE_FOLLOW_THROUGH_TIME) {
      cueRelax = Math.min(1, cueRelax + dt / CUE_RELAX_TIME);
      if (mpShot && !mpShot.freed) {
        // multiplayer: after the stroke the shooter's head and cue go to the free camera (the others see his head there, he watches the balls)
        mpShot.freed = true;
        mpWantCamera = "free";
      }
    }
  } else {
    cueRelax = Math.max(0, cueRelax - dt / CUE_RETURN_TIME);
  }
}

/**
 * Place the cue (call after the camera has been updated for this frame).
 * Aiming/strike pose: tip `gap` in front of the ball surface, butt rising behind it.
 * Relaxed hold: the cue is carried in the lower right of the camera view, tip pointing diagonally
 * into the scene; the two poses are blended smoothly (position lerp, rotation slerp).
 */
function poseCue(gap, relax = cueRelax, view = camera) {
  const eased = relax * relax * (3 - 2 * relax);

  // Aiming/strike pose in the pivot's local space (cue origin = tip, +z towards the player).
  // The cue axis passes through the ball center: the tip sits `gap` away from the ball surface.
  const source = stroke ?? (remoteCue.active ? remoteCue : null); // my own stroke, or the cue of the one who is up
  const pitch = source ? source.pitch : aimCuePitch();
  _cueEuler.set(-pitch, 0, 0);
  _cueQuatAim.setFromEuler(_cueEuler);
  const reach = BALL_R + gap;
  const off = source ?? strikeNub;
  const side = off.x * CUE_STRIKE_OFFSET_MAX * BALL_R;
  const up = off.y * CUE_STRIKE_OFFSET_MAX * BALL_R; // along the cue's "up", perpendicular to its axis
  cueStickMesh.position.set(
    side,
    Math.sin(pitch) * reach + Math.cos(pitch) * up,
    Math.cos(pitch) * reach - Math.sin(pitch) * up
  );
  cueStickMesh.quaternion.copy(_cueQuatAim);
  if (eased <= 0) return;

  // Carried pose: defined in camera space, converted into the pivot's local space
  const sway = Math.sin((performance.now() / 1000) * CUE_SWAY_SPEED) * CUE_SWAY_AMPLITUDE;
  view.updateMatrixWorld(true);
  cueStickPivot.updateMatrixWorld(true);
  _cueCarryPos.set(...CUE_CARRY_TIP).applyMatrix4(view.matrixWorld);
  _cueCarryDir.set(CUE_CARRY_DIRECTION[0] + sway, CUE_CARRY_DIRECTION[1] + sway * 0.5, CUE_CARRY_DIRECTION[2]).normalize();
  _cueCarryDir.transformDirection(view.matrixWorld);
  _cueQuatCarry.setFromUnitVectors(_cueForward, _cueCarryDir);
  cueStickPivot.worldToLocal(_cueCarryPos);
  _pivotInverse.copy(cueStickPivot.quaternion).invert(); // pivot: rotates around y only, no parent
  _cueQuatCarry.premultiply(_pivotInverse);

  cueStickMesh.position.lerp(_cueCarryPos, eased);
  cueStickMesh.quaternion.slerp(_cueQuatCarry, eased);
}

function fireCueStrike() {
  if (gameState !== "playing" || camMode !== "cue" || !canPlay()) return; // the free camera only observes
  if (mpGame.running && !mpGame.myTurn) return; // the other one is up
  if (stakeWindow.open) return; // the stake is being set
  if (shotInProgress) return; // wait until the table is still
  if (!cueBall || cueBall.inPocket || cueBall.pos.y < TABLE_H - 0.01) return;

  // Ignore double-triggered events (button+key, touch+mouse)
  const now = performance.now();
  if (now - lastShotTime < 300) return;
  lastShotTime = now;

  if (mpGame.running) {
    // what happens in the shot is noted (and the sounds written down) and reported when the balls lie still
    mpShot = { pocketed: [], foul: false, whiteGone: false };
    recorder.start(performance.now());
  }
  startCueStroke();
  if (mpGame.running) {
    mpShot.seq = multiplayer.takeShot({ aimAngle: stroke.aimAngle, power: selectedPower, nubX: strikeNub.x, nubY: strikeNub.y, elevation: stroke.pitch, error: 0 });
  }

  // The orbit center stays at the shot position until everything has come to rest (the player can still turn the camera)
  shotInProgress = true;
  shotRestTimer = 0;
  strokeContacted = false;
  tipTouchedCueBall = false;
}

/* Cue stroke: the cue is drawn back, pauses, snaps forward and HITS the ball physically
   (kinematic cue tip body in Rapier, see physics-world.js); power decides how far, how long, how fast. */
const smooth = (x) => x * x * (3 - 2 * x);
const _strokeQuat = new THREE.Quaternion();
const _strokeEuler = new THREE.Euler(0, 0, 0, "YXZ");

function startCueStroke() {
  const power = selectedPower;
  const f = (power * 100 - POWER_MIN) / (POWER_MAX - POWER_MIN); // 0 = weakest, 1 = strongest
  const ballSpeed = SHOT_SPEED_MIN + power ** SHOT_SPEED_CURVE * (SHOT_SPEED_MAX - SHOT_SPEED_MIN);
  const pitch = aimCuePitch();
  // the horizontal part of the cue speed must give the ball the intended speed
  const vCue = ballSpeed / ((1 + CUE_STRIKE_RESTITUTION) * Math.cos(pitch));
  const backGap = THREE.MathUtils.lerp(CUE_BACK_GAP_MIN, CUE_BACK_GAP_MAX, f);
  const t = cueBall.body.translation();
  stroke = {
    phase: "back",
    t: 0,
    aimAngle: aimAngle + aimSway + playerState.shotError(), // what the player aims at plus a drunk shot's error
    pitch,
    x: strikeNub.x,
    y: strikeNub.y,
    ballPos: { x: t.x, y: t.y, z: t.z },
    backGap,
    tBack: THREE.MathUtils.lerp(CUE_BACK_TIME_MIN, CUE_BACK_TIME_MAX, f),
    tHold: THREE.MathUtils.lerp(CUE_HOLD_TIME_MIN, CUE_HOLD_TIME_MAX, f),
    vCue,
    ballSpeed,
    tForward: (2 * backGap) / vCue, // quadratic ease-in: the end speed is exactly vCue
    gap: CUE_AIM_GAP,
    strength: f,
  };
  cueStickPivot.rotation.y = stroke.aimAngle; // the cue points where the shot goes
  shotSound(SOUND_DRAW_BACK, f, stroke.tBack, [stroke.aimAngle, 0, 0]); // hand sliding on the shaft + inhale
}

/** Cue elevation for the current camera elevation: slightly below the line of sight. */
function aimCuePitch() {
  return THREE.MathUtils.clamp(aimElevation - CUE_PITCH_BELOW_CAMERA + aimSwayPitch, CUE_PITCH_MIN, CUE_PITCH_MAX);
}

/** Where the shot sounds come from: the cue behind the ball and the player's head further back. */
/** The sounds of a shot: made here, and written down for the others when it is my shot in a multiplayer game. */
const SOUND_DRAW_BACK = 1;
const SOUND_FORWARD = 2;
const SOUND_STRIKE = 3;
const SOUND_POCKET_ENTRY = 4;
const SOUND_CUP_LANDING = 5;
const SOUND_CUP_WALL = 6;
const SOUND_CUSHION_HIT = 7;
const SOUND_BALL_HIT = 8;

/**
 * Play a sound of the shot and, in my shot in a multiplayer game, note it for the others.
 * @param {number} kind — SOUND_*
 * @param {number} p1 — the strength or speed
 * @param {number} p2 — the seconds (cue sounds), the ball (the numbers of both for a clack: a × 100 + b)
 * @param {number[]} position — where it is heard (for the cue sounds: the angle of the shot in the first place)
 */
function shotSound(kind, p1, p2, position) {
  playShotSound(kind, p1, p2, position);
  if (mpShot) recorder.event(performance.now(), kind, p1, p2, position);
}

/** The sound itself (also for the replay of the shot of another guest). */
function playShotSound(kind, p1, p2, position) {
  switch (kind) {
    case SOUND_DRAW_BACK:
      playDrawBackSound(p1, p2, shotSoundPositions(position[0]));
      break;
    case SOUND_FORWARD:
      playForwardSound(p1, p2, shotSoundPositions(position[0]));
      break;
    case SOUND_STRIKE:
      playStrikeSound(p1, position);
      break;
    case SOUND_POCKET_ENTRY:
      playPocketEntrySound(p1, `r${p2}`, position);
      break;
    case SOUND_CUP_LANDING:
      playCupLandingSound(p1, `f${p2}`, position);
      break;
    case SOUND_CUP_WALL:
      playCupWallSound(p1, `w${p2}`, position);
      break;
    case SOUND_CUSHION_HIT:
      playCushionHitSound(p1, `c${p2}`, position);
      break;
    case SOUND_BALL_HIT:
      playBallHitSound(p1, `b${Math.floor(p2 / 100)}-${p2 % 100}`, position);
      break;
  }
}

function shotSoundPositions(angle) {
  const back = [Math.sin(angle), 0, Math.cos(angle)];
  const at = (distance, up) => [
    cueBall.pos.x + back[0] * distance,
    cueBall.pos.y + up,
    cueBall.pos.z + back[2] * distance,
  ];
  return { cue: at(0.5, 0.06), head: at(1.1, 0.5) };
}

/** Advance the stroke by one physics step and move the kinematic cue tip body accordingly. */
function advanceCueStroke(dt) {
  if (!stroke || stroke.phase === "done") return;
  const s = stroke;
  s.t += dt;

  if (s.phase === "back") {
    const k = Math.min(1, s.t / s.tBack);
    s.gap = THREE.MathUtils.lerp(CUE_AIM_GAP, s.backGap, smooth(k));
    if (k >= 1) [s.phase, s.t] = ["hold", 0];
  } else if (s.phase === "hold") {
    s.gap = s.backGap;
    if (s.t >= s.tHold) {
      [s.phase, s.t] = ["forward", 0];
      physics.cue.collider.setEnabled(true);
      shotSound(SOUND_FORWARD, s.strength, s.tForward, [s.aimAngle, 0, 0]); // air swish peaking at the contact + exhale
    }
  } else if (s.phase === "forward") {
    const k = Math.min(1, s.t / s.tForward);
    s.gap = s.backGap * (1 - k * k);
    if (k >= 1) {
      [s.phase, s.t] = ["follow", 0];
      onCueContact();
    }
  } else if (s.phase === "follow") {
    s.gap = -s.vCue * s.t;
    if (s.gap <= -CUE_FOLLOW_DISTANCE) {
      s.gap = -CUE_FOLLOW_DISTANCE;
      s.phase = "done";
      physics.cue.collider.setEnabled(false);
      limitSquirt(s);
      ensureBallWasHit(s);
    }
  }

  // Tip pose: on the axis through the ball center, `gap` away from the ball surface
  const cp = Math.cos(s.pitch);
  const fx = -Math.sin(s.aimAngle) * cp;
  const fy = -Math.sin(s.pitch);
  const fz = -Math.cos(s.aimAngle) * cp;
  const d = BALL_R + s.gap;
  const side = s.x * CUE_STRIKE_OFFSET_MAX * BALL_R;
  const up = s.y * CUE_STRIKE_OFFSET_MAX * BALL_R;
  const sa = Math.sin(s.aimAngle);
  const ca = Math.cos(s.aimAngle);
  const sp = Math.sin(s.pitch);
  physics.cue.body.setNextKinematicTranslation({
    x: s.ballPos.x - fx * d + side * ca - up * sp * sa,
    y: s.ballPos.y - fy * d + up * cp,
    z: s.ballPos.z - fz * d - side * sa - up * sp * ca,
  });
  _strokeEuler.set(-s.pitch, s.aimAngle, 0);
  _strokeQuat.setFromEuler(_strokeEuler);
  physics.cue.body.setNextKinematicRotation(_strokeQuat);
}

/** The tip reaches the ball: sound, status, and the follow-through timer starts. */
function onCueContact() {
  swerveTime = 0;
  shotSound(SOUND_STRIKE, stroke.strength, 0, cueBall.pos.toArray()); // the "tock" of the tip hitting the ball
  updateStatusDisplay(true);
  strokeContacted = true;
  cueShotTime = 0;
}

/** The angle in (−π, π]. */
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * After a hit off center: pull the ball's direction back toward the aim line (see CUE_SQUIRT_MAX_DEG).
 * Speed and spin stay; the horizontal part of the spin turns with the direction so that the ball
 * still rolls consistently.
 */
function limitSquirt(s) {
  const v = cueBall.body.linvel();
  const speed = Math.hypot(v.x, v.z);
  if (speed < 0.1) return;
  const heading = Math.atan2(v.x, -v.z); // 0 = along −z
  const wanted = -s.aimAngle - s.x * THREE.MathUtils.degToRad(CUE_SQUIRT_MAX_DEG);
  const psi = -wrapAngle(wanted - heading); // the rotation about the vertical axis that gets it there
  const [c, sn] = [Math.cos(psi), Math.sin(psi)];
  const w = cueBall.body.angvel();
  cueBall.body.setLinvel({ x: v.x * c + v.z * sn, y: v.y, z: -v.x * sn + v.z * c }, true);
  cueBall.body.setAngvel({ x: w.x * c + w.z * sn, y: w.y, z: -w.x * sn + w.z * c }, true);
}

let swerveTime = SWERVE_SECONDS; // seconds since the hit

/**
 * Swerve (see SWERVE_BOOST): while the white ball slides on the cloth the friction pulls against the
 * slip of the contact point; its part across the ball's direction is what bends the path. It is
 * multiplied here, in the first seconds after the hit.
 * @param {number} dt — physics step (s)
 */
function applySwerve(dt) {
  swerveTime += dt;
  if (SWERVE_BOOST <= 1 || swerveTime > SWERVE_SECONDS || !cueBall || cueBall.inPocket) return;
  if (cueBall.body.translation().y < TABLE_H - 0.01) return;
  const v = cueBall.body.linvel();
  const w = cueBall.body.angvel();
  const speed = Math.hypot(v.x, v.z);
  // speed of the contact point on the cloth (the point below the center): 0 = rolling, no slip
  const ux = v.x + BALL_R * w.z;
  const uz = v.z - BALL_R * w.x;
  const slip = Math.hypot(ux, uz);
  if (speed < 0.05 || slip < 0.02) return;
  const [hx, hz] = [v.x / speed, v.z / speed];
  const along = (ux * hx + uz * hz) / slip;
  const [sideX, sideZ] = [ux / slip - along * hx, uz / slip - along * hz]; // slip direction across the path
  const k = (SWERVE_BOOST - 1) * ((TABLE_FRICTION + BALL_FRICTION) / 2) * 9.81 * cueBall.body.mass() * dt;
  cueBall.body.applyImpulse({ x: -sideX * k, y: 0, z: -sideZ * k }, true); // friction acts against the slip
}

/**
 * Cloth drag (see ROLLING_RESISTANCE, SIDE_SPIN_DECEL): a constant deceleration of every ball on the
 * table. The horizontal spin changes with the speed so that the slip of the contact point stays as it
 * is (a rolling ball keeps rolling); the spin about the vertical axis decays towards 0.
 * @param {number} dt — physics step (s)
 */
function applyClothDrag(dt) {
  const dv = ROLLING_RESISTANCE * 9.81 * dt;
  const dw = SIDE_SPIN_DECEL * dt;
  for (const b of balls) {
    if (b.inPocket || b.body.translation().y < TABLE_H - 0.01) continue;
    const v = b.body.linvel();
    const w = b.body.angvel();
    const speed = Math.hypot(v.x, v.z);
    const f = speed > dv ? dv / speed : 1; // part of the speed that is taken away
    const [ax, az] = [v.x * f, v.z * f];
    const wy = Math.abs(w.y) > dw ? w.y - Math.sign(w.y) * dw : 0;
    b.body.setLinvel({ x: v.x - ax, y: v.y, z: v.z - az }, false);
    b.body.setAngvel({ x: w.x - az / BALL_R, y: wy, z: w.z + ax / BALL_R }, false);
  }
}

/** Safety net: if the physical hit did not move the ball, give it the intended impulse. */
function ensureBallWasHit(s) {
  const v = cueBall.body.linvel();
  if (Math.hypot(v.x, v.z) >= 0.3 * s.ballSpeed) return;
  console.warn("[Backroom Billard] cue stroke did not move the ball, applying the impulse");
  const m = cueBall.body.mass();
  cueBall.body.applyImpulse(
    {
      x: -Math.sin(s.aimAngle) * s.ballSpeed * m,
      y: 0,
      z: -Math.cos(s.aimAngle) * s.ballSpeed * m,
    },
    true
  );
}

function updateStatusDisplay(moving) {
  isCueMoving = moving;
  const dot = document.getElementById("status-dot");
  const txt = document.getElementById("status-text");
  if (moving) {
    dot.className = "status-dot status-dot--moving";
    txt.innerText = t("status.rolling");
    txt.className = "status-text status-text--moving";
  } else {
    dot.className = "status-dot status-dot--idle";
    txt.innerText = t("status.ready");
    txt.className = "status-text status-text--idle";
  }
}

/* ====================================================
   6. INTERACTION, MOUSE WHEEL & EVENTS
==================================================== */
function setupControls() {
  const container = renderer.domElement;
  let isMouseDown = false;
  let lastX = 0,
    lastY = 0;
  let totalDragDist = 0;

  // Power UI helpers
  const slider = document.getElementById("power-slider");
  const powerThumb = document.getElementById("power-thumb");
  const powerDim = document.getElementById("power-dim");
  const powerPct = document.getElementById("power-percent");
  /** Set the shot power; always a whole percent (1 % steps). */
  function setPower(val) {
    const pct = Math.max(POWER_MIN, Math.min(POWER_MAX, Math.round(val * 100)));
    selectedPower = pct / 100;
    const fraction = (pct - POWER_MIN) / (POWER_MAX - POWER_MIN); // 0 = bottom, 1 = top
    powerThumb.style.bottom = fraction * 100 + "%";
    powerDim.style.height = (1 - fraction) * 100 + "%";
    powerPct.textContent = pct;
    slider.setAttribute("aria-valuenow", String(pct));
  }

  // Vertical slider: mouse, touch and pen via pointer events (drag anywhere on the slider)
  const setPowerFromPointer = (e) => {
    const rect = slider.getBoundingClientRect();
    const fraction = 1 - (e.clientY - rect.top) / rect.height;
    setPower((POWER_MIN + fraction * (POWER_MAX - POWER_MIN)) / 100);
  };
  slider.addEventListener("pointerdown", (e) => {
    slider.setPointerCapture(e.pointerId);
    setPowerFromPointer(e);
  });
  slider.addEventListener("pointermove", (e) => {
    if (slider.hasPointerCapture(e.pointerId)) setPowerFromPointer(e);
  });
  setPower(selectedPower); // sync the UI with the default value

  // MOUSE WHEEL: set shot power continuously and precisely
  window.addEventListener(
    "wheel",
    (e) => {
      if (camMode !== "cue") return;
      // Scroll up (-deltaY) = more power, scroll down (+deltaY) = less power
      const delta = -Math.sign(e.deltaY) * 0.01; // 1 % per notch
      setPower(selectedPower + delta);
    },
    { passive: true }
  );

  // On-screen shoot button
  const fireBtn = document.getElementById("btn-fire-shot");
  fireBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    fireCueStrike();
    fireBtn.blur(); // give up focus so a key does not trigger the button again
  });

  // The nub on the disc above the shoot button: drag it to meet the ball off-center (double-click = center)
  const nub = document.getElementById("fire-nub");
  const disc = nub.parentElement;
  const showNub = () => {
    const reach = disc.clientWidth / 2 - nub.clientWidth / 2 - 4;
    nub.style.transform = `translate(${strikeNub.x * reach}px, ${-strikeNub.y * reach}px)`;
  };
  const moveNub = (e) => {
    const r = disc.getBoundingClientRect();
    const reach = r.width / 2 - nub.clientWidth / 2 - 4;
    let x = (e.clientX - r.left - r.width / 2) / reach;
    let y = -(e.clientY - r.top - r.height / 2) / reach;
    const len = Math.hypot(x, y);
    if (len > 1) [x, y] = [x / len, y / len];
    [strikeNub.x, strikeNub.y] = [x, y];
    showNub();
  };
  nub.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    nub.setPointerCapture(e.pointerId);
    nub.addEventListener("pointermove", moveNub);
  });
  nub.addEventListener("pointerup", () => nub.removeEventListener("pointermove", moveNub));
  nub.addEventListener("dblclick", () => {
    [strikeNub.x, strikeNub.y] = [0, 0];
    showNub();
  });

  // Mouse control (drag to aim; a click does not shoot: E or the SHOOT button does)
  container.addEventListener("mousedown", (e) => {
    if (e.button === 0 && (tryPianoPress(e) || tryDrumsHit(e) || tryBassPluck(e))) return; // an instrument: play it, no aiming, no shot
    if (camMode !== "cue") {
      // Free camera and seated: drag to look (the mouse is not captured: a click on the radio, a face or the piano uses the pointer)
      if (e.button === 0) {
        freeLookDragging = true;
        freeClickDistance = 0;
      }
      return;
    }
    if (e.button === 0) {
      isMouseDown = true;
      totalDragDist = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });

  /** A click on the radio's power knob toggles the radio (true if the knob was hit). */
  function tryRadioClick(e) {
    if (!radio && !faceBall) return false;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = {
      x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
      y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
    };
    return !!radio?.handleClick(camera, ndc) || !!lightSwitch?.handleClick(camera, ndc) || !!faceBall?.handleClick(camera, ndc);
  }

  /** The pointer in normalized device coordinates. */
  function pointerNdc(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * 2 - 1, y: -(((e.clientY - rect.top) / rect.height) * 2 - 1) };
  }
  /** A click on the chess board while seated there (true if the board was hit). */
  function tryChessClick(e) {
    return CHESS_PLACES.includes(myPlace) && !cameraMove.active && chess.click(camera, pointerNdc(e));
  }
  /** A press on a piano key plays the note (true if a key was hit). */
  function tryPianoPress(e) {
    if (mpMode && !pianoMine) return false; // multiplayer: only the one who sits there plays
    if (myPlace && myPlace !== PIANO_PLACE) return false; // seated somewhere else: only that instrument
    return !!piano && piano.pressAt(camera, pointerNdc(e));
  }

  /** A press on the strings plucks one, seated at the bass (true if one was hit). */
  function tryBassPluck(e) {
    if (mpMode && !bassMine) return false;
    return myPlace === BASS_PLACE && !cameraMove.active && !!bass?.pressAt(camera, pointerNdc(e));
  }

  /** A press on a drum or cymbal strikes it, seated at the drums (true if one was hit). */
  function tryDrumsHit(e) {
    if (mpMode && !drumsMine) return false;
    return myPlace === DRUMS_PLACE && !cameraMove.active && !!drums?.pressAt(camera, pointerNdc(e));
  }

  window.addEventListener("mouseup", (e) => {
    piano?.release();
    bass?.release();
    if (freeLookDragging && freeClickDistance < 5 && camMode !== "cue" && !tryChessClick(e)) tryRadioClick(e);
    freeLookDragging = false;
    if (isMouseDown && camMode === "cue") {
      if (totalDragDist < 5) tryRadioClick(e); // (clicked briefly: maybe the radio knob)
    }
    isMouseDown = false;
  });

  window.addEventListener("mousemove", (e) => {
    if (cameraMove.active) return;
    if (camMode !== "cue") {
      // Mouse look: only while dragging (button down)
      if (freeLookDragging) {
        freeClickDistance += Math.abs(e.movementX) + Math.abs(e.movementY);
        if (isDart(myPlace)) return dartGame.drag(e.movementX, e.movementY); // (at the machine the pointer moves the crosshair)
        look(-e.movementX * FREE_CAM_LOOK_SENSITIVITY, -e.movementY * FREE_CAM_LOOK_SENSITIVITY);
      }
      return;
    }
    if (!isMouseDown) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    totalDragDist += Math.abs(dx) + Math.abs(dy);
    lastX = e.clientX;
    lastY = e.clientY;

    // Horizontal aiming
    aimAngle -= dx * 0.0055;
    // Vertical tilt of the camera
    aimElevation = THREE.MathUtils.clamp(aimElevation + dy * 0.005, FP_CAM_MIN_ELEVATION, FP_CAM_MAX_ELEVATION);
    if (dy !== 0) elevationGlide = false; // the player tilts the camera: his choice wins
  });

  // Sitting: F (or the button) sits down on the chair or stool that is close to the free camera, Backspace (or the button) gets up; at the
  // piano the keys play it. This runs before the game keys and takes all keys at the piano (on a chair R, T and the others work).
  document.addEventListener(
    "keydown",
    (e) => {
      if (!piano || settings.isOpen() || isStartScreenOpen() || drinkMenu.isOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest?.("input")) return; // typing (the chat)
      if (!myPlace) {
        const found = e.code === "KeyF" && !nearCoinBox() && nearestPlace();
        if (!found) return;
        if (!e.repeat) sitDown(found);
      } else if (e.code === "Backspace") {
        requestLeave(); // (Backspace gets up: it is no note, and Escape would also end the full screen)
      } else if (myPlace === DRUMS_PLACE) {
        if (cameraMove.active || (mpMode && !drumsMine) || !drums.keyDown(e.code, e.repeat)) return; // (the other keys keep working at the drums)
      } else if (myPlace === MIC_PLACE && e.code === "Space") {
        if (!e.repeat) setSinging(true);
      } else if (myPlace === BASS_PLACE) {
        if (cameraMove.active || (mpMode && !bassMine) || !bass.keyDown(e.code, e.repeat)) return;
      } else if (isDart(myPlace)) {
        if (e.code !== "KeyE" || cameraMove.active) return;
        if (!e.repeat) dartGame.hold();
      } else if (myPlace !== PIANO_PLACE) {
        return;
      } else if (!cameraMove.active) {
        piano.keyDown(e.code, e.repeat);
      }
      e.preventDefault();
      e.stopPropagation();
    },
    true
  );
  document.addEventListener(
    "keyup",
    (e) => {
      if (!piano) return;
      if (e.code === "KeyE") dartGame.release();
      if (e.code === "Space" && myPlace === MIC_PLACE) {
        setSinging(false);
        e.preventDefault(); // a focused button must not be pressed by it
        e.stopPropagation();
      }
      if (bass.keyUp(e.code)) e.stopPropagation();
      if (piano.keyUp(e.code) || myPlace === PIANO_PLACE) e.stopPropagation(); // at the piano the keys are not for the game
    },
    true
  );
  document.getElementById("btn-seat").addEventListener("click", toggleSeat);

  // Push to sing: holding the button is the same as holding Space
  const singButton = document.getElementById("btn-sing");
  singButton.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    singButton.setPointerCapture(e.pointerId);
    setSinging(true);
  });
  for (const type of ["pointerup", "pointercancel"]) singButton.addEventListener(type, () => setSinging(false));

  // Throw: holding the button is the same as holding E
  const throwButton = document.getElementById("btn-throw");
  throwButton.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    throwButton.setPointerCapture(e.pointerId);
    dartGame.hold();
  });
  for (const type of ["pointerup", "pointercancel"]) throwButton.addEventListener(type, () => dartGame.release());

  // Keyboard: C switches the camera, N resets; E shoots; in cue view arrow keys / A & D aim; in free camera mode WASD move, space goes up and shift goes down.
  window.addEventListener("keydown", (e) => {
    if (settings.isOpen() || isStartScreenOpen()) return; // the settings or the start screen are up: the game keys do nothing
    heldKeys.add(e.code);
    if (e.code === "Backspace" && !e.repeat && !e.target.closest?.("input") && canStandUp()) {
      e.preventDefault();
      standUp();
      return;
    }
    if (e.code === "KeyF" && !e.repeat && nearCoinBox()) {
      useCoinBox();
      return;
    }
    if (e.code === "KeyC" && !e.repeat) {
      toggleCamera();
      return;
    }
    if (drinkMenu.isOpen()) return; // the menu is open: the other keys do nothing
    if (e.code === "KeyT" && !e.repeat) {
      smokeDown(); // hold T: draw on the cigarette, release: exhale
      return;
    }
    if (e.code === "KeyR" && !e.repeat) {
      drinkDown(); // hold R: drink gulp after gulp, release: put the glass back
      return;
    }
    if (e.code === "KeyE" && !e.repeat) {
      fireCueStrike(); // E = shoot (only with the cue camera, see fireCueStrike)
      return;
    }
    if (e.code === "KeyN" && !e.repeat) {
      if (!mpGame.running && canPlay()) setupBalls(); // N = new rack (R is for drinking); in a multiplayer game the database starts the racks
      return;
    }
    if (camMode !== "cue") {
      if (e.code === "Space") e.preventDefault(); // no page scroll / button activation
      return;
    }
    if (e.code === "ArrowUp" || e.code === "KeyW") {
      setPower(selectedPower + 0.01);
    }
    if (e.code === "ArrowDown" || e.code === "KeyS") {
      setPower(selectedPower - 0.01);
    }
  });
  window.addEventListener("keyup", (e) => {
    heldKeys.delete(e.code);
    if (e.code === "KeyT") smokeUp();
    if (e.code === "KeyR") drinkUp();
  });
  window.addEventListener("blur", () => {
    setSinging(false);
    piano?.releaseAll();
    bass?.releaseAll();
    heldKeys.clear();
    smokeUp();
    drinkUp();
  });

  // Touch control for mobile
  let touchX = 0;
  let touchY = 0;
  let touchMoved = false;
  let touchOnKey = false; // the finger is on a piano key: it does not turn the head
  container.addEventListener(
    "touchstart",
    (e) => {
      touchOnKey = !cameraMove.active && e.touches.length === 1 && ((myPlace === PIANO_PLACE && tryPianoPress(e.touches[0])) || tryDrumsHit(e.touches[0]) || tryBassPluck(e.touches[0]));
      if (touchOnKey) return;
      if (e.touches.length === 1) {
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
        touchMoved = false;
      }
    },
    { passive: true }
  );

  container.addEventListener(
    "touchmove",
    (e) => {
      if (camMode === "cue" && e.touches.length === 1) {
        const dx = e.touches[0].clientX - touchX;
        const dy = e.touches[0].clientY - touchY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) touchMoved = true;
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
        aimAngle -= dx * 0.006;
        aimElevation = THREE.MathUtils.clamp(aimElevation + dy * 0.005, FP_CAM_MIN_ELEVATION, FP_CAM_MAX_ELEVATION);
        if (dy !== 0) elevationGlide = false;
      } else if (camMode === "seat" && !touchOnKey && !cameraMove.active && e.touches.length === 1) {
        const dx = e.touches[0].clientX - touchX;
        const dy = e.touches[0].clientY - touchY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) touchMoved = true;
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
        if (isDart(myPlace)) dartGame.drag(dx, dy);
        else look(dx * PLACE_LOOK_TOUCH, dy * PLACE_LOOK_TOUCH); // (the picture follows the finger)
      } else if (camMode === "free" && e.touches.length === 1) {
        // Free camera: swipe sideways = turn, swipe up = closer, down = further away
        const dx = e.touches[0].clientX - touchX;
        const dy = e.touches[0].clientY - touchY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) touchMoved = true;
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
        freeYaw -= dx * FREE_CAM_TOUCH_TURN;
        freePosition.addScaledVector(_freeForward.set(-Math.sin(freeYaw), 0, -Math.cos(freeYaw)), -dy * FREE_CAM_TOUCH_MOVE);
        confineFreeCamera();
      }
    },
    { passive: true }
  );

  container.addEventListener("touchend", (e) => {
    if (e.cancelable) e.preventDefault(); // prevents the additionally synthesized mouse events (not possible while the page scrolls)
    piano?.release();
    bass?.release();
    if (camMode === "cue" && !touchMoved) {
      fireCueStrike();
    } else if (camMode !== "cue" && !touchMoved && !touchOnKey && e.changedTouches.length) {
      if (!tryChessClick(e.changedTouches[0])) tryRadioClick(e.changedTouches[0]); // a tap on the board or the radio
    }
  });

  // Header Buttons
  document.getElementById("btn-camera").addEventListener("click", toggleCamera);
  document.getElementById("btn-coinbox").addEventListener("click", useCoinBox);
  document.getElementById("btn-standup").addEventListener("click", standUp);

  // Drink button: pressing and holding it is the same as holding R
  const drinkButton = document.getElementById("btn-drink");
  drinkButton.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    drinkButton.setPointerCapture(e.pointerId);
    drinkButton.classList.add("is-held");
    drinkDown();
  });
  const releaseDrink = () => {
    drinkButton.classList.remove("is-held");
    drinkUp();
  };
  drinkButton.addEventListener("pointerup", releaseDrink);
  drinkButton.addEventListener("pointercancel", releaseDrink);

  // Smoke button: pressing and holding it is the same as holding T
  const smokeButton = document.getElementById("btn-smoke");
  smokeButton.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    smokeButton.setPointerCapture(e.pointerId);
    smokeButton.classList.add("is-held");
    smokeDown();
  });
  const releaseSmoke = () => {
    smokeButton.classList.remove("is-held");
    smokeUp();
  };
  smokeButton.addEventListener("pointerup", releaseSmoke);
  smokeButton.addEventListener("pointercancel", releaseSmoke);
  const againButton = document.getElementById("game-over-again");
  againButton.addEventListener("click", () => {
    hideGameOver(); // the stake window is behind it
    stakeWindow.setBlocked(false);
  });
  document.getElementById("btn-restart").addEventListener("click", () => {
    if (mpGame.running) return;
    setupBalls();
    updateStatusDisplay(false);
  });
  createFullscreenButton();
  chatBox = createChatBox({
    say: (text) => multiplayer.say(text),
    clear: () => multiplayer.clearSay(),
    canOpen: () =>
      !settings.isOpen() &&
      !isStartScreenOpen() &&
      !drinkMenu.isOpen() &&
      !stakeWindow.visible &&
      document.getElementById("game-over").hidden,
    onOpen: () => {
      // the field takes the keys: let go of what is held
      heldKeys.clear();
      setSinging(false);
      smokeUp();
      drinkUp();
      piano?.releaseAll();
    bass?.releaseAll();
    },
  });
  // the radio only for me: off or on again (kept in the browser)
  const muteButton = document.getElementById("settings-radio-mute");
  const renderMute = () => (muteButton.textContent = t(radio.isMuted() ? "settings.radioUnmute" : "settings.radioMute"));
  muteButton.addEventListener("click", () => {
    radio.setMuted(!radio.isMuted());
    renderMute();
  });
  renderMute();
  onLanguageChange(renderMute);
  // the level of the radio only for me (kept in the browser)
  const volumeSlider = document.getElementById("settings-radio-volume");
  const renderFill = () => volumeSlider.style.setProperty("--fill", `${volumeSlider.value}%`);
  volumeSlider.value = String(Math.round(radio.getVolume() * 100));
  renderFill();
  volumeSlider.addEventListener("input", () => {
    radio.setVolume(Number(volumeSlider.value) / 100);
    renderFill();
  });
  // the singer's voice only for me (kept in the browser; at 0 no connection)
  const voiceSlider = document.getElementById("settings-voice-volume");
  const fillVoice = () => voiceSlider.style.setProperty("--fill", `${voiceSlider.value}%`);
  voiceSlider.value = String(Math.round(voice.getVolume() * 100));
  fillVoice();
  voiceSlider.addEventListener("input", () => {
    voice.setVolume(Number(voiceSlider.value) / 100);
    fillVoice();
  });
  settings = createSettings(
    () => {
      if (mpGame.running || !canPlay()) return;
      setupBalls();
      updateStatusDisplay(false);
    },
    () => ({
      name: matchMode === "multi" ? settingsName : t("mode.single"),
      money: wallet.format(wallet.balance),
      multi: matchMode === "multi",
      seated: mySideNow !== null,
      running: mpGame.running,
    }),
    { leave: () => multiplayer.leaveTable() }
  );

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function renderCameraLabel() {
  document.getElementById("cam-label").innerText = t(
    camMode === "cue" ? "camera.fp" : "camera.free"
  );
}

/**
 * The free camera has its own state (position and view angles, kept while the cue camera or the piano is in use); only in the "free" mode do
 * the keys, the mouse and the touch move it. The camera itself is placed by updateCamera, from the pose of the mode.
 */
const freePosition = new THREE.Vector3(...FREE_CAM_START_POSITION);
let freeYaw = 0;
let freePitch = 0;
let freeLookDragging = false;
let freeClickDistance = 0; // mouse movement since the button went down (a click, not a drag)
/** Currently held keys (KeyboardEvent.code) for the free camera movement. */
const heldKeys = new Set();

/** Turn the head (seated) or the free camera by these angles (rad). */
function look(yaw, pitch) {
  if (camMode === "seat") {
    seatYaw = THREE.MathUtils.clamp(seatYaw + yaw, -PLACE_LOOK_YAW, PLACE_LOOK_YAW);
    seatPitch = THREE.MathUtils.clamp(seatPitch + pitch, -PLACE_LOOK_DOWN, PLACE_LOOK_UP);
    return;
  }
  freeYaw += yaw;
  freePitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, freePitch + pitch));
}

/** The instrument I sit at and may play ("piano", "drums", "bass"), or null. In multiplayer the seat must be mine. */
function myInstrument() {
  if (myPlace === PIANO_PLACE) return !mpMode || pianoMine ? "piano" : null;
  if (myPlace === DRUMS_PLACE) return !mpMode || drumsMine ? "drums" : null;
  if (myPlace === BASS_PLACE) return !mpMode || bassMine ? "bass" : null;
  return null;
}

/** USB MIDI keyboards and pads play the instrument I sit at and nothing else; its octave is set with the − / + buttons. */
function connectMidi() {
  midiOctave = createMidiOctave();
  const playing = new Set(); // sources of the notes that sound
  onMidi((e) => {
    const source = `midi:${e.device}:${e.channel}:${e.note}`;
    if (e.type === "off") {
      playing.delete(source);
      piano.midiUp(source);
      bass.midiUp(source);
      return;
    }
    if (e.type === "sustain") {
      piano.setPedal(e.value && myInstrument() === "piano");
      return;
    }
    if (e.type === "alloff") {
      piano.setPedal(false);
      for (const id of playing) if (id.startsWith(`midi:${e.device}:`)) {
        piano.midiUp(id);
        bass.midiUp(id);
      }
      return;
    }
    const kind = myInstrument();
    if (e.type !== "on" || !kind) return;
    midiOctave.setInstrument(kind);
    const { note } = e; // (already in the octave set with − / +, see midiin.js)
    if (kind === "drums") {
      if (DRUMS_MIDI[note]) drums.hit(DRUMS_MIDI[note], e.velocity);
      midiOctave.show(e, DRUMS_MIDI[note] ? "played" : "none");
      return;
    }
    playing.add(source);
    const result = (kind === "bass" ? bass : piano).midiDown(source, note, e.velocity);
    midiOctave.show(e, result);
  });
}

/** Somebody else sits there (multiplayer). */
const isTaken = (place) => {
  if (place === PIANO_PLACE) return !!pianoSitter;
  if (place === DRUMS_PLACE) return !!drumsSitter;
  if (place === BASS_PLACE) return !!bassSitter;
  if (place === MIC_PLACE) return !!micSitter;
  const chair = CHESS_PLACES.indexOf(place);
  if (chair >= 0) return !!chessGuests[chair] && chessMine !== "wb"[chair];
  return takenRows.some((r) => !r.mine && r.place === place.id);
};

/** The free chair or stool the free camera is close to (the nearest one), or the piano (also when somebody sits there), or null. */
function nearestPlace() {
  if (camMode !== "free" || cameraMove.active) return null;
  let best = null;
  let bestDistance = PLACE_REACH;
  for (const place of SEAT_PLACES) {
    const distance = Math.hypot(camera.position.x - place.seat[0], camera.position.z - place.seat[1]);
    if (distance < bestDistance && !isTaken(place)) [best, bestDistance] = [place, distance];
  }
  // the chess table: white's chair first, then black's (not for whoever sits at the billard table)
  if (Math.hypot(camera.position.x - CHESS_TABLE_X, camera.position.z - CHESS_TABLE_Z) < bestDistance && !(mpMode && mySideNow !== null)) {
    const chair = CHESS_PLACES.find((p) => !mpMode || !isTaken(p));
    if (chair) return chair;
  }
  if (best) return best;
  if (mpMode && mic?.isNear(camera)) return MIC_PLACE; // (before the piano: its reach includes the microphone)
  const dartFront = dartWorld(0, DART_DEPTH);
  if (dartOpen() && Math.hypot(camera.position.x - dartFront.x, camera.position.z - dartFront.z) < DART_REACH) return DART_LINES[0];
  if (drums?.isNear(camera)) return DRUMS_PLACE;
  if (bass?.isNear(camera)) return BASS_PLACE;
  return piano?.isNear(camera) ? PIANO_PLACE : null;
}

/* ---- Darts in the room ------------------------------------------------------------------------------------------------- */

const isDart = (place) => DART_LINES.includes(place) || DART_WAITS.includes(place);
const placeIndex = (place) => (DART_LINES.includes(place) ? DART_LINES : DART_WAITS).indexOf(place);
const dartMine = () => dartNow?.seats.find((r) => r.mine);
const dartStaking = () => dartNow?.state === DART_STATE.staking && !!dartMine();
/** Can I step up? Alone always; in the room if the database knows darts, a seat is free and I am not at the billiard table. */
const dartOpen = () => !mpMode || (!!dartNow && mySideNow === null && dartNow.seats.length < 4);

/** The machine of the room changed: the game, my place, the stake window and the news. */
function onDartRoom(e) {
  const before = dartNow;
  dartNow = e;
  const mine = dartMine();
  dartGame.setMatch({ ...e, mySeat: mine?.seat ?? 0, now: () => multiplayer.serverNow() });
  if (before?.state === DART_STATE.playing) {
    if (e.state !== DART_STATE.playing) {
      if (e.winners) roomNote("dart.wins", e.winners);
    } else for (const r of before.seats) if (r.playing && !e.seats.some((now) => now.seat === r.seat && now.playing)) roomNote("dart.out", r.name);
  }
  if (isDart(myPlace) && !mine && before?.seats.some((r) => r.mine)) leaveSeat(); // (the database took me away)
  if (!before && mine && !myPlace) sitDown(DART_LINES[mine.seat - 1]); // (back after a reload, within 10 s)
  syncRemotePlaces();
  tellStakeWindow();
  renderSeatButton();
}

/** At the machine: to the own place; in a game to the line when up, otherwise behind the own table (after the darts are out). */
function walkDarts() {
  if (!isDart(myPlace) || !mpMode) return;
  const mine = dartMine();
  if (!mine) return;
  const waiting = dartNow.state === DART_STATE.playing && !(mine.playing && dartNow.turnSeat === mine.seat);
  const place = (waiting ? DART_WAITS : DART_LINES)[mine.seat - 1];
  if (place === myPlace || cameraMove.active || !dartGame.settled) return;
  moveMyKit(() => (myPlace = place));
  seatYaw = 0;
  seatPitch = place.pitch;
  cameraMove.from.copy(camera.position);
  cameraMove.fromQuat.copy(camera.quaternion);
  [cameraMove.t, cameraMove.seconds, cameraMove.active] = [0, PIANO_SEAT_SECONDS, true];
}

/** The player gets up by himself: a running chess game against another guest would be lost, so it is asked first. */
function requestLeave() {
  if (mpMode && isDart(myPlace) && dartNow?.state === DART_STATE.playing && dartMine()?.playing) document.getElementById("dart-ask").hidden = false;
  else if (mpMode && CHESS_PLACES.includes(myPlace) && chess.running()) chess.askLeave(leaveSeat);
  else leaveSeat();
}

function toggleSeat() {
  if (myPlace) requestLeave();
  else {
    const place = nearestPlace();
    if (place) sitDown(place);
  }
}

/** Sit down: the camera flies to the eyes of a guest there, and his things are put in front of him. */
function sitDown(place) {
  if (myPlace || camMode !== "free" || cameraMove.active || isTaken(place)) return;
  if (mpMode && mpGame.running && mpGame.myTurn) return; // I am up at the table
  if (mpMode) {
    if (place === PIANO_PLACE) multiplayer.sitPiano();
    else if (place === DRUMS_PLACE) multiplayer.sitDrums();
    else if (place === BASS_PLACE) multiplayer.sitBass();
    else if (place === MIC_PLACE) multiplayer.sitMic();
    else if (CHESS_PLACES.includes(place)) multiplayer.chessSit();
    else if (isDart(place)) multiplayer.dartSit();
    else multiplayer.sitPlace(place.id);
  }
  heldKeys.clear();
  seatYaw = 0;
  seatPitch = place.pitch;
  moveMyKit(() => (myPlace = place));
  setCamMode("seat");
}

/** Get up: the things go back to where the guest has them without a chair. */
function leaveSeat() {
  if (!myPlace) return;
  setSinging(false);
  piano.releaseAll();
  bass.releaseAll();
  if (mpMode) {
    if (myPlace === PIANO_PLACE) multiplayer.leavePiano();
    else if (myPlace === DRUMS_PLACE) multiplayer.leaveDrums();
    else if (myPlace === BASS_PLACE) multiplayer.leaveBass();
    else if (myPlace === MIC_PLACE) multiplayer.leaveMic();
    else if (CHESS_PLACES.includes(myPlace)) multiplayer.chessLeave();
    else if (isDart(myPlace)) multiplayer.dartLeave();
    else multiplayer.leavePlace();
  }
  document.getElementById("dart-ask").hidden = true;
  moveMyKit(() => (myPlace = null));
  setCamMode("free"); // (the free camera is where it was: it did not move while he sat)
}

/** Push to sing: the others hear me only while I hold Space or the button. */
function setSinging(on) {
  const next = on && myPlace === MIC_PLACE && micMine;
  if (next === singing) return;
  singing = next;
  voice.setTalking(next);
  multiplayer.setMicMuted(!next); // (the red lamp for the others)
  mic.setLive(next);
  document.getElementById("btn-sing").classList.toggle("is-held", next);
}

/** The seat button: shown close to a chair, stool or the piano (free camera) and while seated. */
function renderSeatButton() {
  midiOctave?.setInstrument(myInstrument()); // the − / + buttons go with the seat
  const singDock = document.getElementById("sing-dock");
  if (singDock.hidden === (myPlace === MIC_PLACE)) singDock.hidden = myPlace !== MIC_PLACE;
  const near = myPlace ? null : nearestPlace();
  const dock = document.getElementById("seat-dock");
  const show = !!myPlace || (!!near && !nearCoinBox());
  if (dock.hidden === show) dock.hidden = !show;
  if (!show) return;
  const cap = myPlace ? "⌫" : "F"; // F sits down, Backspace (or the button) gets up
  const capElement = document.getElementById("seat-cap");
  if (capElement.textContent !== cap) capElement.textContent = cap;
  const sitter = near === PIANO_PLACE ? pianoSitter : near === DRUMS_PLACE ? drumsSitter : near === BASS_PLACE ? bassSitter : near === MIC_PLACE ? micSitter : null;
  const taken = !!sitter;
  const atPiano = (myPlace ?? near) === PIANO_PLACE;
  const atDrums = (myPlace ?? near) === DRUMS_PLACE;
  const atBass = (myPlace ?? near) === BASS_PLACE;
  const atMic = (myPlace ?? near) === MIC_PLACE;
  const kind = atPiano ? "piano" : atDrums ? "drums" : atBass ? "bass" : atMic ? "mic" : null;
  const atDart = isDart(myPlace ?? near);
  const game = atDart ? "dart" : kind;
  const label = taken ? t(`${kind}.taken`, { name: sitter }) : t(game ? `${game}.${myPlace ? "leave" : "play"}` : myPlace ? "seat.leave" : "seat.sit");
  const button = document.getElementById("btn-seat");
  if (button.disabled !== taken) button.disabled = taken; // (somebody else sits there)
  const labelElement = document.getElementById("seat-label");
  if (labelElement.textContent !== label) labelElement.textContent = label; // (called every frame: only touch the page on a change)
}

/* ---- The camera: one place decides where it is ------------------------------------------------------------------------ */
const _pose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
const _poseCamera = new THREE.PerspectiveCamera(); // (a camera looks along −z: a plain object would look along +z)
const _poseEuler = new THREE.Euler(0, 0, 0, "YXZ");
/** The way from where the camera was to the pose of a new mode (smooth); the target is read again each frame, so a moving one is followed. */
const cameraMove = { active: false, t: 0, seconds: CAMERA_FLIGHT_SECONDS, from: new THREE.Vector3(), fromQuat: new THREE.Quaternion() };

// the free camera starts at the observer pose (a side view on the table and the lamps)
_poseCamera.position.copy(freePosition);
_poseCamera.lookAt(...FREE_CAM_START_TARGET);
_poseEuler.setFromQuaternion(_poseCamera.quaternion, "YXZ");
freeYaw = _poseEuler.y;
freePitch = _poseEuler.x;

/** The pose of the cue camera: behind the white ball on the circle of its height, looking at the ball (see _docs/camera.md). */
function cuePose(out) {
  const ce = Math.cos(aimElevation);
  _poseCamera.position.set(
    camFocus.x + Math.sin(aimAngle) * ce * FP_CAM_DISTANCE,
    camFocus.y + Math.sin(aimElevation) * FP_CAM_DISTANCE,
    camFocus.z + Math.cos(aimAngle) * ce * FP_CAM_DISTANCE
  );
  _poseCamera.lookAt(camFocus);
  out.position.copy(_poseCamera.position);
  out.quaternion.copy(_poseCamera.quaternion);
}
/** The pose of the free camera: its own position and angles. */
function freePose(out) {
  out.position.copy(freePosition);
  out.quaternion.setFromEuler(_poseEuler.set(freePitch, freeYaw, 0, "YXZ"));
}
/** The pose of the seated guest: his eyes, turned from the direction of the seat by how he holds his head. */
let seatYaw = 0;
let seatPitch = 0;
let posePlace = null; // the place the camera is on (kept while it flies away from it)
function seatPose(out) {
  posePlace = myPlace ?? posePlace;
  out.position.set(...posePlace.eye);
  out.quaternion.setFromEuler(_poseEuler.set(seatPitch, posePlace.yaw + seatYaw, 0, "YXZ"));
}

/** Every frame: the camera is at the pose of its mode, or on its way there. */
function updateCamera(dt) {
  if (camMode === "cue") cuePose(_pose);
  else if (camMode === "free") freePose(_pose);
  else seatPose(_pose);
  if (!cameraMove.active) {
    camera.position.copy(_pose.position);
    camera.quaternion.copy(_pose.quaternion);
    return;
  }
  cameraMove.t = Math.min(1, cameraMove.t + dt / cameraMove.seconds);
  const k = cameraMove.t * cameraMove.t * (3 - 2 * cameraMove.t);
  camera.position.lerpVectors(cameraMove.from, _pose.position, k);
  camera.quaternion.slerpQuaternions(cameraMove.fromQuat, _pose.quaternion, k);
  if (cameraMove.t >= 1) cameraMove.active = false;
}

/** Change the mode of the camera ("cue", "free", "seat"): the one way to do it; the camera flies from where it is to the new pose. */
function setCamMode(mode) {
  if (mode === camMode) return;
  const from = camMode;
  cameraMove.from.copy(camera.position);
  cameraMove.fromQuat.copy(camera.quaternion);
  cameraMove.t = 0;
  cameraMove.seconds = mode === "seat" || from === "seat" ? PIANO_SEAT_SECONDS : CAMERA_FLIGHT_SECONDS;
  cameraMove.active = true;
  camMode = mode;
  if (mode === "free" && from === "cue" && mpMode) placeFreeCameraBehindCue(); // (multiplayer: after the shot back and up from the cue camera)
  if (mode === "cue") {
    freeLookDragging = false;
    aimElevation = FP_CAM_DEFAULT_ELEVATION; // back at the table: flat, as at every turn
  }
  renderCameraLabel();
  renderSeatButton();
  document.getElementById("aim-crosshair").style.display = mode === "cue" ? "flex" : "none";
}

/** The button C: from the cue camera to the free one and back. */
function toggleCamera() {
  if (camMode === "seat") return; // sitting: first get up
  if (mpGame.running && !mpGame.myTurn && camMode === "free") return; // the other one is up: stay in the free camera and watch
  if (camMode === "free" && !canPlay()) return; // a spectator has no cue
  setCamMode(camMode === "cue" ? "free" : "cue");
}

/** May this guest play (single player, or a seat at the table)? */
const canPlay = () => !mpMode || mySideNow !== null;

/** A spectator stands with the free camera at the coin box (the sign-up at the table). */
function nearCoinBox() {
  if (canPlay() || camMode !== "free" || cameraMove.active || stakeWindow.visible) return false;
  return Math.hypot(camera.position.x - RADIO_WALL_SIDE * TABLE_OUTER_X, camera.position.z) < COIN_BOX_REACH;
}

/** At the coin box: take a free seat, or (both taken) open the table bet. */
function useCoinBox() {
  if (!nearCoinBox()) return;
  if (seatFree) multiplayer.takeSeat();
  else stakeWindow.openBet();
}

/**
 * The interface of the game is there only during play (see _docs/games.md): "no-game" (a spectator, or sitting somewhere else) takes all of it
 * away, "no-shot" (also the free camera or the other one's turn) the controls of the shot.
 */
function renderGameInterface() {
  const playing = canPlay() && camMode !== "seat"; // (seated on a chair, a stool or at the piano)
  const watching = mpGame.running && !mpGame.myTurn; // the other one is up
  document.body.classList.toggle("no-game", !playing);
  document.body.classList.toggle("no-shot", !playing || camMode !== "cue" || watching);
  const cameraDock = document.getElementById("camera-dock");
  if (cameraDock.hidden !== (!playing || watching)) cameraDock.hidden = !playing || watching;
}

/** May this guest get up from the table (multiplayer, seated)? */
const canStandUp = () => mpMode && mySideNow !== null && !myPlace;

/** Get up from the table; a game that runs would be lost, so it is asked first. */
function standUp() {
  if (!canStandUp()) return;
  if (mpGame.running) settings.askLeave();
  else multiplayer.leaveTable();
}

/** The button of the coin box: only for a spectator who stands at it. */
function renderCoinBoxButton() {
  const dock = document.getElementById("coinbox-dock");
  const show = !!stakeWindow && nearCoinBox();
  if (dock.hidden === show) dock.hidden = !show;
  if (!show) return;
  const label = t(seatFree ? "coinbox.join" : "bet.open");
  const element = document.getElementById("coinbox-label");
  if (element.textContent !== label) element.textContent = label;
}

/** Spectators keep their distance to the table: whoever comes closer is pushed back. */
function keepFromTable(position) {
  const dx = position.x - THREE.MathUtils.clamp(position.x, -TABLE_OUTER_X, TABLE_OUTER_X);
  const dz = position.z - THREE.MathUtils.clamp(position.z, -TABLE_OUTER_Z, TABLE_OUTER_Z);
  const distance = Math.hypot(dx, dz);
  if (distance >= SPECTATOR_TABLE_DISTANCE) return;
  if (distance < 1e-4) {
    // right above the table: out over the nearer long side
    position.x = (Math.sign(position.x) || 1) * (TABLE_OUTER_X + SPECTATOR_TABLE_DISTANCE);
    return;
  }
  const k = (SPECTATOR_TABLE_DISTANCE - distance) / distance;
  position.x += dx * k;
  position.z += dz * k;
}

/** The free camera starts back and up from the cue camera, to the side of the seat (the two seats go to different sides: not through the head of the other one). */
function placeFreeCameraBehindCue() {
  camera.getWorldDirection(_freeForward);
  _freeForward.y = 0;
  if (_freeForward.lengthSq() < 1e-6) _freeForward.set(0, 0, -1);
  _freeForward.normalize();
  const sign = mySideNow === 1 ? 1 : -1;
  _freeRight.set(-_freeForward.z, 0, _freeForward.x);
  freePosition.copy(camera.position).addScaledVector(_freeForward, -FREE_CAM_BACK).addScaledVector(_freeRight, sign * FREE_CAM_SIDE);
  freePosition.y = THREE.MathUtils.clamp(freePosition.y + FREE_CAM_UP, FREE_CAM_MIN_Y, FREE_CAM_MAX_Y);
  freeYaw = Math.atan2(-_freeForward.x, -_freeForward.z);
  freePitch = FREE_CAM_PITCH;
  confineFreeCamera();
}

/** Multiplayer: whoever comes into the room stands in front of the entrance door (no flight there). */
function placeFreeCameraAtDoor() {
  setCamMode("free");
  freePosition.set(0, DOOR_SPAWN_EYE_HEIGHT, ROOM_LENGTH / 2 - DOOR_SPAWN_DISTANCE);
  freeYaw = 0;
  freePitch = 0;
  confineFreeCamera(); // (not into the head of a guest who still stands there)
  cameraMove.active = false;
}

const _freeForward = new THREE.Vector3();
const _freeRight = new THREE.Vector3();
const _freeMove = new THREE.Vector3();

/** Move the free camera with the keys (W A S D, arrows, Space and Shift for up and down). */
function updateFreeCamera(dt) {
  const forward = _freeForward.set(-Math.sin(freeYaw), 0, -Math.cos(freeYaw));
  const right = _freeRight.set(Math.cos(freeYaw), 0, -Math.sin(freeYaw));
  const move = _freeMove.set(0, 0, 0);
  // (arrow keys too: near the piano the letters play)
  if (heldKeys.has("KeyW") || heldKeys.has("ArrowUp")) move.add(forward);
  if (heldKeys.has("KeyS") || heldKeys.has("ArrowDown")) move.sub(forward);
  if (heldKeys.has("KeyD") || heldKeys.has("ArrowRight")) move.add(right);
  if (heldKeys.has("KeyA") || heldKeys.has("ArrowLeft")) move.sub(right);
  if (heldKeys.has("Space")) move.y += 1;
  if (heldKeys.has("ShiftLeft") || heldKeys.has("ShiftRight")) move.y -= 1;

  if (move.lengthSq() > 0) {
    move.normalize().multiplyScalar(FREE_CAM_SPEED * dt);
    freePosition.add(move);
    confineFreeCamera();
  }
}

function confineFreeCamera() {
  const m = FREE_CAM_ROOM_MARGIN;
  freePosition.x = THREE.MathUtils.clamp(freePosition.x, -ROOM_WIDTH / 2 + m, ROOM_WIDTH / 2 - m);
  freePosition.z = THREE.MathUtils.clamp(freePosition.z, -ROOM_LENGTH / 2 + m, ROOM_LENGTH / 2 - m);
  freePosition.y = THREE.MathUtils.clamp(freePosition.y, FREE_CAM_MIN_Y, FREE_CAM_MAX_Y);
  if (!canPlay()) keepFromTable(freePosition);
  // not into the head of another guest: pushed out (two heads never take the same place, and nobody sees through a head)
  for (const head of multiplayer?.heads() ?? []) {
    _freeMove.set(freePosition.x - head.x, freePosition.y - head.y, freePosition.z - head.z);
    const distance = _freeMove.length();
    if (distance >= FREE_CAM_HEAD_DISTANCE) continue;
    if (distance < 1e-4) _freeMove.set(1, 0, 0);
    freePosition.set(head.x, head.y, head.z).addScaledVector(_freeMove.normalize(), FREE_CAM_HEAD_DISTANCE);
  }
}

/* ====================================================
   7. PHYSICS (balls, cushions, pockets)
==================================================== */

/**
 * Copy the ball state from the Rapier body to the mesh and the game object.
 * @param {typeof balls[number]} b
 */
function syncBallFromBody(b) {
  const t = b.body.translation();
  const v = b.body.linvel();
  const q = b.body.rotation();
  b.pos.set(t.x, t.y, t.z);
  b.vel.set(v.x, v.y, v.z);
  b.mesh.position.copy(b.pos);
  b.mesh.quaternion.set(q.x, q.y, q.z, q.w);
}

/** Show a pocketed ball in the HUD (balls.js). */
function addPocketedToHud(b) {
  const host = document.getElementById("pocketed-balls");
  if (!host) return;
  const dot = ballDot(b.id);
  dot.title = t("pocketed.ball", { n: b.id });
  host.appendChild(dot);
}

function clearPocketedHud() {
  const host = document.getElementById("pocketed-balls");
  if (host) host.replaceChildren();
}

/** The text key of why the game ended (see endGame). */
let gameOverReason = "game.lost.reason";
let gameOverParams = {};

/** Show the end of the game; shots are blocked until the balls are racked again. */
function endGame(won, reasonKey = won ? "game.won.reason" : "game.lost.reason", params = {}, neutral = false) {
  gameState = neutral ? "over" : won ? "won" : "lost";
  gameOverReason = reasonKey;
  gameOverParams = params;
  const overlay = document.getElementById("game-over");
  if (!overlay) return;
  overlay.classList.toggle("game-over--won", won);
  renderGameOver();
  overlay.hidden = false;
  stakeWindow?.setBlocked(true); // (the stake window for the next game waits behind it)
}

/** (Re-)render the game-over texts in the current language. */
function renderGameOver() {
  if (gameState === "playing") return;
  const key = gameState === "won" ? "game.won" : gameState === "over" ? "game.over" : "game.lost";
  document.getElementById("game-over-title").textContent = t(`${key}.title`);
  document.getElementById("game-over-text").textContent = t(gameOverReason, gameOverParams);
  document.getElementById("btn-restart").textContent = t(canPlay() ? "button.rerack" : "stake.close"); // (a spectator only closes it)
}

/** Re-render all dynamic (JS-generated) texts after a language change. */
function renderDynamicTexts() {
  updateStatusDisplay(isCueMoving);
  renderCameraLabel();
  renderSeatButton();
  renderNote();
  renderMatch();
  renderGameOver();
  rankingPanel?.render();
  document.querySelectorAll(".pocketed-ball").forEach((dot) => {
    dot.title = t("pocketed.ball", { n: dot.dataset.ballId });
  });
}
onLanguageChange(renderDynamicTexts);

function hideGameOver() {
  stakeWindow?.setBlocked(false);
  document.getElementById("btn-restart").hidden = false;
  document.getElementById("game-over-again").hidden = true;
  gameState = "playing";
  const overlay = document.getElementById("game-over");
  if (overlay) overlay.hidden = true;
}

/** Remove a pocketed object ball completely (body, mesh, bookkeeping). */
function removeBall(b) {
  physics.removeBall(b.body);
  scene.remove(b.mesh);
  b.mesh.material.dispose();
  ballByCollider.delete(b.collider.handle);
  const i = balls.indexOf(b);
  if (i >= 0) balls.splice(i, 1);
}

/** The ball hit the cup floor → counts as pocketed. */
function onBallPocketed(b, pocketId) {
  if (b.inPocket) return;
  b.inPocket = true;
  console.info(
    `[Backroom Billard] ball ${b.id} pocketed in ${pocketId} (cup floor impact, y=${b.pos.y.toFixed(3)})`
  );

  if (!b.isCue) {
    addPocketedToHud(b);
    pendingRemoval.push(b); // remove only after the physics step
    mpShot?.pocketed.push(b.id);
    if (b.id === BLACK_BALL_ID && gameState === "playing" && !mpGame.running) { // (in multiplayer the database decides)
      // Black 8: only allowed as the LAST ball, otherwise the game is lost
      const othersLeft = balls.some(
        (o) => !o.isCue && o.id !== BLACK_BALL_ID && !o.inPocket
      );
      endGame(!othersLeft);
    }
    return;
  }

  cueRespawnWait = 0; // the white ball comes back once the other balls lie still (see stepPhysics)
  if (mpShot) mpShot.whiteGone = true;
}

/** The white ball is put back on a free spot (it was pocketed or shot off the table). */
function respawnCueBall() {
  cueRespawnWait = null;
  putOnFreeSpot(cueBall);
  cueBall.inPocket = false;
}

/** Object balls that left the table come back on free spots (no foul), one after the other. */
function respawnStrayBalls() {
  for (const b of strayBalls) {
    b.stray = false;
    putOnFreeSpot(b);
  }
  strayBalls.length = 0;
}

/** @param {typeof balls[number]} b */
function putOnFreeSpot(b) {
  const spot = findFreeCueSpot(b);
  b.body.setEnabled(true);
  b.body.setTranslation({ x: spot.x, y: TABLE_H + BALL_R + 0.0005, z: spot.z }, true);
  b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  b.pos.set(spot.x, TABLE_H + BALL_R + 0.0005, spot.z); // the next ball placed sees this one at once
  physicsAwake = PHYSICS_AWAKE_STEPS; // the ball settles on the cloth
}

/**
 * Has the ball left the table: far off, on the floor, or lying on the wooden rail (above the cloth,
 * outside the playing area, nearly still)?
 */
function isOffTable(b, speed) {
  if (Math.abs(b.pos.x) > 1.2 || Math.abs(b.pos.z) > 1.8 || b.pos.y < 0.5) return true;
  const outside = Math.abs(b.pos.x) > PLAY_W / 2 || Math.abs(b.pos.z) > PLAY_L / 2;
  return outside && b.pos.y > TABLE_H + BALL_R + 0.015 && speed < 0.05;
}

/** A ball that starts to drop into a pocket makes the rim tick and the slide into the cup. */
function checkPocketEntry(b, horizontalSpeed) {
  if (b.inPocket) return;
  const dropping = b.pos.y < TABLE_H + BALL_R - 0.004;
  let overHole = false;
  for (const spec of pocketSpecs) {
    const dx = b.pos.x - spec.center[0];
    const dz = b.pos.z - spec.center[2];
    if (dx * dx + dz * dz < spec.radius * spec.radius) {
      overHole = true;
      break;
    }
  }
  if (overHole && dropping && !b.inHole) {
    b.inHole = true;
    shotSound(SOUND_POCKET_ENTRY, horizontalSpeed, b.id, b.pos.toArray());
  } else if (!overHole) {
    b.inHole = false;
  }
}

/** Remember the ball's velocity before the physics step (to measure impact strength afterwards). */
function rememberVelocity(b) {
  const v = b.body.linvel();
  b.preVel.set(v.x, v.y, v.z);
}

/**
 * Ball–ball impacts for the sounds. Rapier only reports NEW contacts, but in a rack the balls
 * already touch, so a shock travelling through them would be silent. Instead: two touching balls
 * that were approaching each other before the step and are separating/stopped after it hit.
 */
const impactPositions = new Float64Array(3 * 32);
function detectBallImpacts() {
  const touch = 2 * BALL_R + BALL_TOUCH_DISTANCE;
  const pos = impactPositions;
  // every ball position is read from the physics world once per step (not once per pair)
  for (let i = 0; i < balls.length; i++) {
    const t = balls[i].body.translation();
    pos[3 * i] = t.x;
    pos[3 * i + 1] = t.y;
    pos[3 * i + 2] = t.z;
  }
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (a.inPocket) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (b.inPocket) continue;
      const dx = pos[3 * j] - pos[3 * i];
      const dz = pos[3 * j + 2] - pos[3 * i + 2];
      if (dx * dx + dz * dz > touch * touch) continue;
      const d = Math.hypot(dx, dz) || 1;
      const nx = dx / d;
      const nz = dz / d;
      const va = a.body.linvel();
      const vb = b.body.linvel();
      const closingBefore = (a.preVel.x - b.preVel.x) * nx + (a.preVel.z - b.preVel.z) * nz;
      const closingAfter = (va.x - vb.x) * nx + (va.z - vb.z) * nz;
      if (closingBefore > 0 && closingAfter < closingBefore * 0.5) {
        shotSound(SOUND_BALL_HIT, closingBefore, a.id * 100 + b.id, [
          (pos[3 * i] + pos[3 * j]) / 2,
          (pos[3 * i + 1] + pos[3 * j + 1]) / 2,
          (pos[3 * i + 2] + pos[3 * j + 2]) / 2,
        ]);
      }
    }
  }
}

/** How much the ball's velocity changed in the last physics step (m/s). */
function velocityChange(b) {
  const v = b.body.linvel();
  return Math.hypot(v.x - b.preVel.x, v.y - b.preVel.y, v.z - b.preVel.z);
}

/**
 * Physics with a fixed time step (Rapier). A ball only counts as pocketed on impact in the cup.
 * @param {number} frameDt — frame time in seconds
 */
function stepPhysics(frameDt) {
  // The white ball is gone: it returns when the other balls lie still (and the stroke is over)
  if (cueRespawnWait !== null) {
    cueRespawnWait += frameDt;
    if (cueRespawnWait >= CUE_RESPAWN_DELAY && !isCueMoving && (!stroke || stroke.phase === "done") && pendingRemoval.length === 0) respawnCueBall();
  }
  if (strayBalls.length && !isCueMoving && (!stroke || stroke.phase === "done")) respawnStrayBalls();
  // Everything lies still: nothing can change, so the physics world is not stepped at all
  if (!stroke && !isCueMoving && pendingRemoval.length === 0 && physicsAwake <= 0) {
    physicsAcc = 0;
    updateRollingSound(noRolling);
    return;
  }
  physicsAcc += frameDt;
  let steps = 0;
  while (physicsAcc >= PHYSICS_STEP && steps < 16) {
    // While the cue is snapping forward and hitting the ball, use finer sub-steps so the fast
    // tip does not penetrate the ball (keeps the shot strength independent of the step phase)
    const fine = stroke && (stroke.phase === "forward" || stroke.phase === "follow");
    const sub = fine ? CUE_STROKE_SUBSTEPS : 1;
    physics.world.timestep = PHYSICS_STEP / sub;
    for (let i = 0; i < sub; i++) {
      advanceCueStroke(PHYSICS_STEP / sub);
      for (const b of balls) rememberVelocity(b);
      physics.world.step(physics.eventQueue);
      detectBallImpacts();
      applyClothDrag(physics.world.timestep);
      if (!stroke || stroke.phase === "done") applySwerve(physics.world.timestep);
      let foulBall = null; // the cue tip touched a coloured ball (see below)
      physics.eventQueue.drainCollisionEvents((h1, h2, started) => {
        if (!started) return;
        const ball1 = ballByCollider.get(h1);
        const ball2 = ballByCollider.get(h2);
        if (h1 === physics.cue.collider.handle || h2 === physics.cue.collider.handle) {
          const touched = ball1 ?? ball2;
          if (touched === cueBall) tipTouchedCueBall = true;
          else if (touched) foulBall = touched;
          return;
        }
        const pocketId = physics.cupFloors.get(h1) ?? physics.cupFloors.get(h2);
        if (pocketId) {
          const ball = ball1 ?? ball2;
          if (ball) {
            // Landing on the cup floor: Δv = (1 + restitution) × impact speed
            shotSound(SOUND_CUP_LANDING, velocityChange(ball) / 1.5, ball.id, ball.pos.toArray());
            onBallPocketed(ball, pocketId);
          }
        } else if (
          (ball1 && physics.cupWalls.has(h2)) ||
          (ball2 && physics.cupWalls.has(h1))
        ) {
          const ball = ball1 ?? ball2;
          shotSound(SOUND_CUP_WALL, velocityChange(ball) / 1.5, ball.id, ball.pos.toArray());
        } else if (
          (ball1 && physics.cushionColliders.has(h2)) ||
          (ball2 && physics.cushionColliders.has(h1))
        ) {
          // Ball–cushion: Δv = (1 + restitution) × impact speed
          const ball = ball1 ?? ball2;
          shotSound(SOUND_CUSHION_HIT, velocityChange(ball) / (1 + CUSHION_RESTITUTION), ball.id, ball.pos.toArray());
        }
      });
      // The tip hit a coloured ball before it touched the white one (both in one step: the white counts): lost at once
      if (foulBall && !tipTouchedCueBall && gameState === "playing") {
        if (mpGame.running) {
          if (mpShot) mpShot.foul = true; // the database ends the game
        } else endGame(false, "game.foul.reason");
      }
    }
    physicsAcc -= PHYSICS_STEP;
    steps++;
    if (physicsAwake > 0) physicsAwake--;
  }
  physics.world.timestep = PHYSICS_STEP;
  if (steps === 16) physicsAcc = 0; // do not catch up after a long stall

  // Delete pocketed object balls from the cup
  while (pendingRemoval.length) removeBall(pendingRemoval.pop());

  let moving = false;
  const rolling = []; // balls rolling on the table: speed and position (rolling sound)
  for (let i = 0; i < balls.length; i++) {
    const b = balls[i];
    syncBallFromBody(b);

    if (b.stray) continue; // off the table, waiting to come back

    // Stray ball (jumped off the table): it comes back once the table is still
    if (!b.inPocket && isOffTable(b, Math.hypot(b.vel.x, b.vel.y, b.vel.z))) {
      console.warn("[Backroom Billard] ball off the table", b.id);
      b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      b.body.setTranslation({ x: 0, y: -2, z: 0 }, true); // out of sight, below the floor
      b.body.setEnabled(false);
      if (b.isCue) {
        // The white ball counts like a pocketed one
        b.inPocket = true;
        cueRespawnWait = 0;
        if (mpShot) mpShot.whiteGone = true;
      } else {
        b.stray = true; // an object ball: no foul, it is put back on a free spot
        strayBalls.push(b);
      }
      continue;
    }

    const lin = b.vel; // read from the body by syncBallFromBody just above
    const ang = b.body.angvel();
    const speed = Math.hypot(lin.x, lin.y, lin.z);
    const surface = Math.hypot(ang.x, ang.y, ang.z) * BALL_R;
    const onTable = b.pos.y > TABLE_H - 0.01;
    if (onTable && !b.inPocket && speed > 0.03) rolling.push({ speed: Math.hypot(lin.x, lin.z), position: b.pos.toArray() });
    checkPocketEntry(b, Math.hypot(lin.x, lin.z));
    if (onTable && speed < REST_LINEAR_SPEED && surface < REST_SURFACE_SPEED) {
      b.body.setLinvel({ x: 0, y: 0, z: 0 }, false);
      b.body.setAngvel({ x: 0, y: 0, z: 0 }, false);
    } else if (!b.inPocket && (speed > 0.02 || !onTable)) {
      moving = true;
    }
  }

  updateRollingSound(rolling);

  // The table counts as still (no ball faster than 2 cm/s): stop what is left. Otherwise a ball that
  // creeps along at 1-2 cm/s keeps this speed while the physics sleeps and goes on rolling "by itself"
  // as soon as the next shot wakes it up, the white one included.
  if (!moving) {
    for (const b of balls) {
      if (b.inPocket) continue;
      b.body.setLinvel({ x: 0, y: 0, z: 0 }, false);
      b.body.setAngvel({ x: 0, y: 0, z: 0 }, false);
    }
  }

  if (moving !== isCueMoving) {
    updateStatusDisplay(moving);
  }
}

/* ====================================================
   8. GAME LOOP
==================================================== */
let lastTime = performance.now();
let perfHud = null; // developer overlay, only with ?perf in the URL (perf-hud.js)

function gameLoop(currentTime) {
  requestAnimationFrame(gameLoop);
  perfHud?.loopStart(currentTime);

  const frameSeconds = (currentTime - lastTime) / 1000;
  const dt = Math.min(frameSeconds, 0.033);
  lastTime = currentTime;

  // Physics step
  stepPhysics(dt);
  applyReplay(dt); // the shot of the other one (multiplayer), over what the physics put on the screen

  // The table is still for a moment → the cue camera may return to the shot position
  if (shotInProgress) {
    const strokeFinished = !stroke || stroke.phase === "done";
    if (strokeFinished && !isCueMoving && cueBall && !cueBall.inPocket && strayBalls.length === 0) {
      shotRestTimer += dt;
      if (shotRestTimer >= SHOT_REST_DELAY) {
        shotInProgress = false;
        elevationGlide = true; // the next turn starts flat again
        stroke = null;
        if (mpShot) reportShot();
      }
    } else {
      shotRestTimer = 0;
    }
  }

  // Turning with the keys (A/D, arrows) — continuous, also while the balls roll
  if (camMode === "cue") {
    const turn = (heldKeys.has("ArrowLeft") || heldKeys.has("KeyA") ? 1 : 0) - (heldKeys.has("ArrowRight") || heldKeys.has("KeyD") ? 1 : 0);
    aimAngle += turn * FP_CAM_KEY_TURN_SPEED * dt;
  }

  // The player's condition: time passes, the cue and aim line sway, the bars move
  playerState.update(dt);
  aimSway = playerState.sway(performance.now() / 1000);
  aimSwayPitch = playerState.sway(performance.now() / 1000 + SWAY_PITCH_OFFSET);
  setMarker(hud.markerBody, 50 + playerState.body * 50);
  setMarker(hud.markerNicotine, 50 + playerState.nicotine * 50);

  const packCount = ownKit()?.pack.count ?? 0;
  if (packCount !== hud.packCount) {
    hud.packCount = packCount;
    (hud.packCountElement ??= document.getElementById("pack-count")).textContent = packCount;
  }

  const sipCount = drinking.sipsLeft(camera);
  if (sipCount !== hud.sipCount) {
    hud.sipCount = sipCount;
    (hud.sipCountElement ??= document.getElementById("sip-count")).textContent = sipCount;
  }

  // Cue positioning & distance adjusted to the selected power
  if (cueBall && cueStickPivot) {
    // After the shot the cue stays where it struck; it returns once the table is still
    if (remoteCue.active) {
      // the one who is up: his cue at the ball (the ball of the replay, if one is running)
      if (remoteCue.place) cueStickPivot.position.set(remoteCue.place.x, remoteCue.place.y, remoteCue.place.z); // where he struck: it stays there
      else cueStickPivot.position.copy(cueBall.mesh.position);
      cueStickPivot.rotation.y = remoteCue.angle;
    } else if (!shotInProgress) {
      cueStickPivot.position.set(cueBall.pos.x, cueBall.pos.y, cueBall.pos.z);
      cueStickPivot.rotation.y = aimAngle + aimSway;
    }
    cueStickPivot.visible = (canPlay() && camMode !== "seat") || remoteCue.active; // also visible with the free camera (carried); a spectator carries none

    // Aiming: the tip rests close to the ball; during a shot the stroke animation drives the gap
    cueGap = remoteCue.active ? remoteCue.gap : stroke ? stroke.gap : CUE_AIM_GAP;
    if (mpShot) {
      // my shot is written down for the others: the cue and where the balls are
      recorder.frame(
        performance.now(),
        { angle: cueStickPivot.rotation.y, pitch: stroke ? stroke.pitch : aimCuePitch(), x: (stroke ?? strikeNub).x, y: (stroke ?? strikeNub).y, gap: cueGap, relax: cueRelax, place: cueStickPivot.position },
        balls
      );
    }
    // my aim goes to the others while I am up and looking along the cue (about 15 times per second)
    aimAge += dt;
    if (mpGame.running && mpGame.myTurn && camMode === "cue" && !shotInProgress && gameState === "playing" && aimAge >= AIM_SEND_SECONDS) {
      aimAge = 0;
      multiplayer.setAim({ angle: aimAngle + aimSway, elevation: aimCuePitch(), power: selectedPower, nubX: strikeNub.x, nubY: strikeNub.y });
    }

    // Align the aim line with the ball
    if (aimLine) {
      aimLine.visible = remoteCue.active ? false : camMode === "cue" && !shotInProgress; // (the aim line of the one who is up is not shown to the others)
      aimLine.position.set(
        cueBall.pos.x,
        cueBall.pos.y - BALL_R + 0.002,
        cueBall.pos.z
      );
      aimLine.rotation.y = aimAngle + aimSway;
    }
  }

  // Camera positioning: the orbit center is the shot position; it stays there while the balls roll
  // and eases to the new cue ball position once the table is still. Turning works at any time.
  if (camMode === "cue" && cueBall && !shotInProgress) {
    const ease = 1 - Math.exp(-FP_CAM_FOCUS_RATE * frameSeconds);
    camFocus.lerp(cueBall.pos, ease);
    if (elevationGlide) {
      aimElevation += (FP_CAM_DEFAULT_ELEVATION - aimElevation) * ease;
      if (Math.abs(aimElevation - FP_CAM_DEFAULT_ELEVATION) < 0.002) {
        aimElevation = FP_CAM_DEFAULT_ELEVATION;
        elevationGlide = false;
      }
    }
  }
  if (camMode === "free" && !cameraMove.active) updateFreeCamera(Math.min(frameSeconds, 0.1)); // real frame time, so the speed does not depend on the physics cap
  updateCamera(frameSeconds);
  chess.update(frameSeconds, CHESS_PLACES.includes(myPlace));
  walkDarts();
  dartGame.update(frameSeconds, camera, isDart(myPlace), DART_LINES.includes(myPlace));
  if (myPlace && mpMode && mpGame.running && mpGame.myTurn) leaveSeat(); // my turn: the table comes first
  renderSeatButton();
  renderCoinBoxButton();
  renderGameInterface();
  const standUpDock = document.getElementById("standup-dock");
  if (standUpDock.hidden === canStandUp()) standUpDock.hidden = !canStandUp();
  if (mpWantCamera) {
    if (camMode === mpWantCamera) mpWantCamera = null;
    else if (camMode !== "seat" && !cameraMove.active) toggleCamera(); // the turn changed: to the cue view when it is mine, else free
  }
  multiplayer?.update(frameSeconds, camera, camMode !== "cue");

  updateAudioListener(camera); // the ears follow the camera
  if (atmosphere) atmosphere.update(frameSeconds);
  if (exhale) exhale.update(frameSeconds, camera);
  if (candles) candles.update(frameSeconds, camera);
  if (drinking) drinking.update(frameSeconds, camera);
  updateRemoteHands(frameSeconds);
  if (multiplayer) sendMyKit(frameSeconds);
  if (glasses) glasses.update(frameSeconds);
  if (smoking) smoking.update(frameSeconds, camera); // before the cigarettes: the smoke follows the ember
  if (cigarettes) cigarettes.update(dt, camera);
  if (radio) radio.update(frameSeconds, camera);
  ceilingFan.update(currentTime);
  lightSwitch?.update(frameSeconds);

  // The cue is placed after the camera so a carried cue never lags behind it
  if (cueBall && cueStickPivot) {
    updateCueRelax(dt);
    if (remoteCue.active) {
      // the cue of the one who is up: at his head (where his camera is) as soon as he lets go of it, else at the ball
      const head = multiplayer?.poseOf(mpGame.turnSeat);
      if (head) {
        remoteView.position.set(head.x, head.y, head.z);
        remoteView.rotation.set(head.pitch, head.yaw, 0, "YXZ");
      }
      poseCue(cueGap, head ? remoteCue.relax : 0, remoteView);
    } else poseCue(cueGap);
  }

  updateShadows(frameSeconds);
  applyDebugCamera(camera);
  perfHud?.renderStart();
  renderer.render(scene, camera);
  perfHud?.renderEnd();
}

/**
 * The shadow maps of the lamps are redrawn only when something that casts a shadow in the cones has
 * moved: the balls, the cigarettes (also as they burn down), the lighters and the cue (all else, the
 * furniture, the candles and the radio, stands outside the cones and casts no shadow). A pose
 * "fingerprint" of these objects is compared with the one of the last redraw. The cue's slow sway
 * (no shot under way) is followed at most every LAMP_SHADOW_SWAY_INTERVAL; with nothing moving, no
 * map is drawn at all.
 */
let shadowFingerprint = [NaN, NaN];
let cueFingerprint = [NaN, NaN];
let swayAge = 0;
function addPose(object, sums, deep = true) {
  const p = object.position;
  const q = object.quaternion;
  sums[0] += p.x * 1.13 + p.y * 2.31 + p.z * 3.77 + q.x * 5.9 + q.y * 7.1 + q.z * 11.3 + q.w * 13.7;
  sums[1] += p.x * 17.3 - p.y * 19.1 + p.z * 23.7 - q.x * 29.3 + q.y * 31.7 - q.z * 37.9 + q.w * 41.3;
  if (deep) for (const child of object.children) if (child.isMesh || child.isGroup) addPose(child, sums);
}
function updateShadows(dt) {
  const sums = [0, 0];
  for (const b of balls) addPose(b.mesh, sums);
  for (const child of cigarettes.group.children) if (child.isGroup) addPose(child, sums, false); // only where it lies
  sums[0] += cigarettes.burnSteps(LAMP_SHADOW_BURN_STEP) * 0.37; // and how far it has burnt
  for (const lighter of lighters.lighters) addPose(lighter.group, sums);
  const cue = [0, 0];
  addPose(cueStickPivot, cue);
  swayAge += dt;
  const moved = sums[0] !== shadowFingerprint[0] || sums[1] !== shadowFingerprint[1];
  const cueMoved = cue[0] !== cueFingerprint[0] || cue[1] !== cueFingerprint[1];
  const cueFast = stroke && stroke.phase !== "done"; // the stroke is quick, the sway is slow
  if (moved || (cueMoved && (cueFast || swayAge >= LAMP_SHADOW_SWAY_INTERVAL))) {
    shadowFingerprint = sums;
    cueFingerprint = cue;
    swayAge = 0;
    renderer.shadowMap.needsUpdate = true;
  }
}

/** What my hands do (R: drink, T: smoke, held down): the others see it too (multiplayer). */
const myHand = { drinking: false, smoking: false };
const drinkDown = () => {
  drinking.press(camera);
  myHand.drinking = true;
  multiplayer?.setHand(myHand);
};
const drinkUp = () => {
  drinking.release();
  myHand.drinking = false;
  multiplayer?.setHand(myHand);
};
const smokeDown = () => {
  smoking.press(camera);
  myHand.smoking = true;
  multiplayer?.setHand(myHand);
};
const smokeUp = () => {
  smoking.release(camera);
  myHand.smoking = false;
  multiplayer?.setHand(myHand);
};

/**
 * The others drink and smoke: for each other guest the same animations run as for me (drinking.js, smoking.js), driven by his R and T keys (as the
 * database tells) and by where his head is. On a chair or stool it is the kit there; at a seat of the billard table the glass, pack and lighter of
 * that seat; else (a spectator) his own kit in
 * the hand, which is seen only while he uses it. No money, no body marker.
 */
const remoteHands = new Map(); // guest (hex) → { carried, seat, kit, view, drinking, smoking, held }
const guestKits = new Map(); // guest (hex) → his last kit { drink, sips, pack, packCount }
const silentWallet = { spend: () => true, say: () => {}, format: String };
function remoteHandOf(guest, seat) {
  let hand = remoteHands.get(guest);
  const at = placeKits.get(guest);
  const where = at ? `place ${at.place.id}` : seat;
  if (hand && hand.where !== where) {
    removeRemoteHand(guest); // he sat down, got up or moved: a new hand for the new place of his kit
    hand = null;
  }
  if (hand) return hand;
  const carried = !at && seat === 0;
  const kit = at?.kit ?? (carried ? makeCarriedKit(kitOfGuest(guest)) : seats.kit(seat === 1 ? 1 : 0)); // (seat 1 is the +z side of the table, seat 2 the −z side)
  hand = {
    carried,
    rail: !at && seat > 0, // at a seat of the billard table
    where,
    seat,
    kit,
    view: new THREE.PerspectiveCamera(), // (a camera: the animations look along its −z)
    drinking: createDrinking({ get player() { return [kit.glass]; } }, () => {}, () => {}),
    smoking: createSmoking(cigarettes, exhale, silentWallet, () => {}, () => kit),
    held: { drinking: false, smoking: false },
  };
  remoteHands.set(guest, hand);
  return hand;
}
/** A guest is gone (or has a new place): his hand and the kit in it go. */
function removeRemoteHand(guest) {
  const hand = remoteHands.get(guest);
  if (!hand) return;
  remoteHands.delete(guest);
  if (!hand.carried) return;
  glasses.removeCarriedGlass(hand.kit.glass);
  lighters.removeCarried(hand.kit.lighter);
}
/** Put the view of a remote hand where the head of its guest is. */
function placeRemoteView(guest, hand) {
  const head = multiplayer?.poseOfGuest(guest);
  if (!head) return false;
  hand.view.position.set(head.x, head.y, head.z);
  hand.view.rotation.set(head.pitch, head.yaw, 0, "YXZ");
  hand.view.updateMatrixWorld(true);
  return true;
}
function updateRemoteHands(dt) {
  for (const [guest, hand] of remoteHands) {
    if (placeRemoteView(guest, hand)) {
      hand.drinking.update(dt, hand.view);
      hand.smoking.update(dt, hand.view);
    }
    if (hand.drinking.isBusy() || hand.smoking.isBusy()) continue;
    const waiting = hand.rail ? pendingKits.get(hand.seat) : null;
    if (waiting) applyKit(hand.seat, waiting); // (also without his head pose)
    if (hand.stale) {
      hand.stale = false;
      applyPlaceKit(guest);
    }
  }
}

/**
 * The panel at the top in the middle, for single and multiplayer: name and money one below the other (with the flag), and the
 * pocketed balls. Single player: only me. Multiplayer alone: me, "VS", "Waiting for another player". Two at the table: both
 * (the left one on seat 1, the right one on seat 2) with a line and "VS" between them, and below each his own pocketed balls.
 */
let matchMode = null; // "single" | "multi" (set when the game starts)
let matchMe = { name: "", country: "" }; // this guest (from his profile)
let myBalance = 0; // his money (the wallet tells)
let matchNames = [{ name: "", country: "", money: 0 }, { name: "", country: "", money: 0 }]; // the two seats (from the database)
let matchPockets = []; // [{ ball, seat }]
let matchTable = { staking: false, offers: [null, null], stake: 0, bids: [] }; // the stake window and the bids (from the database)
const money = (amount) => "$ " + amount.toLocaleString("en-US");
function renderMatch() {
  const panel = document.getElementById("match");
  panel.hidden = matchMode === null;
  if (matchMode === null) return;
  const two = matchMode === "multi" && !!(matchNames[0].name && matchNames[1].name);
  const alone = matchMode === "multi" && !two;
  const seatedNames = matchNames.filter((p) => p.name);
  const nobody = matchMode === "multi" && !seatedNames.length; // nobody at the table: only my own name and money
  const watching = matchMode === "multi" && mySideNow === null && !nobody;
  panel.classList.toggle("match--single", matchMode === "single" || nobody);
  const own = document.getElementById("match-own"); // (a spectator keeps seeing what he has)
  own.hidden = !watching;
  if (watching) own.textContent = `${matchMe.name} · ${money(myBalance)}`;
  panel.classList.toggle("match--two", two);
  document.getElementById("pocketed-balls").hidden = two; // (the common list for one player; two have one each)
  const stake = document.getElementById("match-stake");
  stake.hidden = !(two && matchTable.stake > 0);
  stake.textContent = t("match.stake", { amount: money(matchTable.stake) }); // (over the VS)
  // who stands where: (name, country, money) of the left and of the right one
  const mySeat = mySideNow === 1 ? 1 : mySideNow === 0 ? 2 : 0;
  const entry = (seat) => ({ ...matchNames[seat - 1], money: seat === mySeat ? myBalance : matchNames[seat - 1].money });
  const me = { ...matchMe, name: matchMode === "single" ? t("mode.single") : matchMe.name, money: myBalance };
  const left = two ? entry(1) : watching ? seatedNames[0] : me;
  const right = two ? entry(2) : alone && !nobody ? { name: t("room.waiting"), country: "", money: null } : null;
  [left, right].forEach((who, i) => {
    const n = i + 1;
    document.getElementById(`match-name-${n}`).textContent = who?.name ?? "";
    const flag = document.getElementById(`match-flag-${n}`);
    flag.hidden = !(who?.country && isCountry(who.country));
    if (!flag.hidden) flag.src = flagUrl(who.country);
    document.getElementById(`match-money-${n}`).textContent = who && who.money !== null ? money(who.money) : "";
    document.getElementById(`match-name-${n}`).parentElement.classList.toggle("is-up", two && mpGame.running && mpGame.turnSeat === n); // (a rounded border: his turn)
    document.getElementById(`match-name-${n}`).classList.toggle("is-waiting", who === right && alone);
    document.getElementById(`match-balls-${n}`).replaceChildren(
      ...(two ? matchPockets : [])
        .filter((p) => p.seat === n)
        .sort((a, b) => a.ball - b.ball)
        .map((p) => {
          const dot = ballDot(p.ball);
          dot.title = t("pocketed.ball", { n: p.ball });
          return dot;
        })
    );
  });
}

/**
 * The countdown next to the name of the one who is up: 3 minutes from the start of his turn (the database's time, as far as this browser can
 * tell); not while his shot is on its way. Red and blinking in the last 30 seconds. At zero the database ends the game.
 */
let turnClock = null; // { startedAt (ms), running }
function updateTurnClock() {
  const two = matchMode === "multi" && !!(matchNames[0].name && matchNames[1].name);
  const left = turnClock && two && mpGame.running && !turnClock.running ? Math.max(0, TURN_LIMIT_SECONDS - (multiplayer.serverNow() - turnClock.startedAt) / 1000) : null;
  [1, 2].forEach((seat) => {
    const el = document.getElementById(`match-clock-${seat}`);
    const show = left !== null && mpGame.turnSeat === seat;
    el.hidden = !show;
    if (!show) return;
    const seconds = Math.ceil(left);
    const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle("is-low", seconds <= 30);
  });
}

/** What the database says when it refuses something, and the message for the player (i18n key). */
const REFUSED_TEXTS = [
  ["not enough money", "refused.money"],
  ["somebody sits at the piano", "refused.piano"],
  ["somebody sits at the drums", "refused.drums"],
  ["somebody sits at the bass", "refused.bass"],
  ["somebody stands at the microphone", "refused.mic"],
  ["the place is taken", "refused.place"],
  ["the dart machine is full", "refused.dartFull"],
  ["you are up", "refused.up"],
  ["only spectators bid", "refused.bid"],
  ["a bid is", "refused.amount"],
  ["a stake is", "refused.amount"],
  ["a game is running", "refused.running"],
  ["no free seat", "refused.seat"],
  ["radio was just", "refused.radio"],
  ["light was just", "refused.light"],
  ["too fast", "refused.fast"],
  ["bad message", "refused.message"],
];

/** A multiplayer game event (see multiplayer.js): start, whose turn it is, the end of a shot of somebody else, the end of the game. */
function onMultiplayerGame(e) {
  if (e.kind === "aim") {
    // the one who is up aims: his cue follows (the shot of his that is replayed drives the cue itself)
    Object.assign(remoteAim, { angle: e.angle, pitch: e.pitch, x: e.x, y: e.y });
    if (!remoteCue.active && !replay.active) Object.assign(remoteCue, remoteAim, { gap: CUE_AIM_GAP, relax: 0, place: null });
    remoteCue.active = true;
    return;
  }
  if (e.kind === "shotStart") {
    replay.begin();
    watchedShot = true; // I have seen a game being played (not only found its remains)
    return;
  }
  if (e.kind === "clock") {
    turnClock = { startedAt: e.startedAt, running: e.running }; // (the database's time)
    updateTurnClock();
    return;
  }
  if (e.kind === "chat") {
    chatBox.setOwn(e.text);
    return;
  }
  if (e.kind === "radio") {
    // the radio of the room is on or off for everybody; somebody else's switch is news
    radio.setOn(e.on);
    if (!e.quiet && !e.mine && e.byName) roomNote(e.on ? "room.radioOn" : "room.radioOff", e.byName);
    return;
  }
  if (e.kind === "lights") {
    // the cleaning light is on or off for everybody; somebody else's switch is news
    lightSwitch.setOn(e.on, e.quiet);
    if (!e.quiet && !e.mine && e.byName) roomNote(e.on ? "room.lightOn" : "room.lightOff", e.byName);
    return;
  }
  if (e.kind === "refused") {
    // the database said no: a short message for what the player can understand (the rest stays in the console)
    if (CHESS_PLACES.includes(myPlace) && !chessMine) leaveSeat();
    if (isDart(myPlace) && !dartMine()) leaveSeat();
    const key = REFUSED_TEXTS.find(([part]) => e.message.includes(part))?.[1];
    if (key) wallet.say(key);
    return;
  }
  if (e.kind === "ranking") {
    rankingPanel.setData(e);
    return;
  }
  if (e.kind === "money") {
    wallet.syncBalance(e.money); // multiplayer: my money is the database's
    return;
  }
  if (e.kind === "kicked") {
    // the account was opened on another device: this one is out of the room and plays on alone
    leaveSeat();
    for (const guest of [...placeKits.keys()]) removePlaceKit(guest);
    takenRows = [];
    pianoSitter = pianoSitterId = drumsSitter = drumsSitterId = bassSitter = bassSitterId = micSitter = micSitterId = null;
    pianoMine = drumsMine = bassMine = micMine = false;
    voice.update(null);
    dartNow = null;
    dartGame.setMatch(null);
    piano.releaseRemote();
    bass.releaseRemote();
    mpMode = false;
    radio.setToggleHandler(null); // the radio is his own again
    lightSwitch.setToggleHandler(null);
    chatBox.setEnabled(false);
    matchMode = "single";
    mpGame.running = false;
    mpGame.myTurn = false;
    mpWantCamera = null;
    renderMatch();
    endGame(false, "room.kicked", {}, true);
    document.getElementById("btn-restart").hidden = false;
    document.getElementById("game-over-again").hidden = true;
    return;
  }
  if (e.kind === "piano") {
    // who sits at the grand piano and what he plays: it sounds from the piano for everybody; if the database stood me up (my turn), I get up
    const wasMine = pianoMine;
    if (e.sitterId !== pianoSitterId) piano.releaseRemote(); // somebody else, or nobody
    pianoMine = e.mine;
    pianoSitter = e.sitter && !e.mine ? e.sitter : null;
    pianoSitterId = e.mine ? null : e.sitterId;
    if (!e.mine && (wasMine || e.sitter) && myPlace === PIANO_PLACE) leaveSeat();
    syncRemotePlaces();
    renderSeatButton();
    return;
  }
  if (e.kind === "drums") {
    const wasMine = drumsMine;
    drumsMine = e.mine;
    drumsSitter = e.sitter && !e.mine ? e.sitter : null;
    drumsSitterId = e.mine ? null : e.sitterId;
    if (!e.mine && (wasMine || e.sitter) && myPlace === DRUMS_PLACE) leaveSeat();
    syncRemotePlaces();
    renderSeatButton();
    return;
  }
  if (e.kind === "signal") {
    voice.signal({ from: e.from, session: e.session, kind: e.what, data: e.data });
    return;
  }
  if (e.kind === "mic") {
    // who stands at the microphone; if the database took me away (my turn), I step down
    const wasMine = micMine;
    micMine = e.mine;
    mic.setLive(e.mine ? singing : !!e.sitterId && !e.muted);
    voice.update(e.sitterId ? { session: e.session, singer: e.sitterId, mine: e.mine } : null);
    if (e.mine && !wasMine) {
      roomNote("mic.live");
      if (!singing) multiplayer.setMicMuted(true); // silent until the key is held
    }
    micSitter = e.sitter !== null && !e.mine ? e.sitter : null;
    micSitterId = e.mine ? null : e.sitterId;
    if (!e.mine && (wasMine || micSitter !== null) && myPlace === MIC_PLACE) leaveSeat();
    syncRemotePlaces();
    renderSeatButton();
    return;
  }
  if (e.kind === "bass") {
    const wasMine = bassMine;
    if (e.sitterId !== bassSitterId) bass.releaseRemote();
    bassMine = e.mine;
    bassSitter = e.sitter && !e.mine ? e.sitter : null;
    bassSitterId = e.mine ? null : e.sitterId;
    if (!e.mine && (wasMine || e.sitter) && myPlace === BASS_PLACE) leaveSeat();
    syncRemotePlaces();
    renderSeatButton();
    return;
  }
  if (e.kind === "played") {
    if (e.what === PLAYED_PIANO) piano.remoteKey(e.note, e.velocity);
    else if (e.what === PLAYED_PEDAL) piano.setRemotePedal(e.velocity > 0);
    else if (e.what === PLAYED_DRUM) drums.remoteHit(e.note, e.velocity);
    else if (e.what === PLAYED_BASS) bass.remoteKey(e.note, e.velocity);
    return;
  }
  if (e.kind === "chess") {
    const wasMine = chessMine;
    chessGuests = e.guests;
    chessMine = e.mine;
    chess.setRemote(e);
    if (CHESS_PLACES.includes(myPlace)) {
      const chair = e.mine && CHESS_PLACES[e.mine === "w" ? 0 : 1];
      if (!chair && (wasMine || (e.guests[0] && e.guests[1]))) leaveSeat(); // taken off the chair, or somebody was faster
      else if (chair && chair !== myPlace) {
        moveMyKit(() => (myPlace = chair)); // the colours changed, or the other chair was free
        seatYaw = 0;
        seatPitch = chair.pitch;
      }
    }
    syncRemotePlaces();
    renderSeatButton();
    return;
  }
  if (e.kind === "dart") {
    onDartRoom(e);
    return;
  }
  if (e.kind === "dartPin") {
    dartGame.addPin(e.pin);
    return;
  }
  if (e.kind === "places") {
    takenRows = e.rows;
    if (myPlace && myPlace !== PIANO_PLACE && myPlace !== DRUMS_PLACE && myPlace !== BASS_PLACE && myPlace !== MIC_PLACE && !isDart(myPlace) && isTaken(myPlace)) leaveSeat(); // somebody was faster
    syncRemotePlaces();
    renderSeatButton();
    return;
  }
  if (e.kind === "table") {
    matchTable = e;
    // a stake window opens for me while a game-over panel without "Play again" is up (a new opponent came): the panel gives way
    if (e.staking && mySideNow !== null && document.getElementById("game-over-again").hidden) hideGameOver();
    tellStakeWindow();
    renderMatch();
    return;
  }
  if (e.kind === "pockets") {
    matchPockets = e.rows;
    renderMatch();
    return;
  }
  if (e.kind === "kit") {
    guestKits.set(e.guest, e); // (his kit: at his place or seat when he sits, in his hand when he does not)
    if (placeKits.has(e.guest)) applyPlaceKit(e.guest);
    else if (e.seat > 0) applyKit(e.seat, e);
    return;
  }
  if (e.kind === "gone") {
    removeRemoteHand(e.guest);
    removePlaceKit(e.guest);
    guestKits.delete(e.guest);
    return;
  }
  if (e.kind === "hand") {
    // that guest holds R or T (or let go): at his seat, or (a spectator) with the kit in his hand
    const hand = remoteHandOf(e.guest, e.seat);
    placeRemoteView(e.guest, hand);
    if (hand.carried && !hand.drinking.isBusy() && !hand.smoking.isBusy() && guestKits.has(e.guest)) setKit(hand.kit, guestKits.get(e.guest)); // (as he has it now)
    if (e.drinking !== hand.held.drinking) (e.drinking ? hand.drinking.press(hand.view) : hand.drinking.release());
    if (e.smoking !== hand.held.smoking) (e.smoking ? hand.smoking.press(hand.view) : hand.smoking.release(hand.view));
    hand.held = { drinking: e.drinking, smoking: e.smoking };
    return;
  }
  if (e.kind === "chunk") {
    if (e.index === 0) console.info("[Backroom Billard] multiplayer: the recording of the shot of the other one arrives");
    replay.add(e.index, e.data, performance.now());
    return;
  }
  if (replay.active && (e.kind === "sync" || e.kind === "turn" || e.kind === "over")) {
    queuedEvents.push(e); // wait until the replay of the shot is over
    return;
  }
  if (e.kind === "start") {
    setupBalls(); // a new rack for both
    watchedShot = false;
    remoteCue.active = false;
    hideGameOver();
    roomNote("room.gameStart", e.firstName);
  } else if (e.kind === "turn" || e.kind === "init") {
    mpGame.running = true;
    mpGame.myTurn = e.myTurn;
    mpGame.turnSeat = e.turnSeat;
    renderMatch(); // (who is up)
    if (e.myTurn) remoteCue.active = false; // my cue now
    else Object.assign(remoteCue, { relax: 0, place: null }); // his cue is at the ball again (his aim comes next)
    mpWantCamera = e.myTurn ? "cue" : "free"; // the one who is up looks along his cue, the other watches
  } else if (e.kind === "sync") {
    applyRestState(e.balls);
  } else if (e.kind === "over") {
    mpGame.running = false;
    mpGame.myTurn = false;
    remoteCue.active = false;
    mpShot = null;
    mpWantCamera = null;
    if (!e.isPlayer && !watchedShot) return; // a game I never saw (found at my arrival, ended by the cleaning up): no news
    // multiplayer: the two players go on to the stake window for the next game; a spectator, or a player whose partner is gone,
    // plays alone on a practice rack until somebody comes (racked at once; the message stands over it)
    const together = e.isPlayer && e.reason !== "timeout" && e.reason !== "left";
    if (e.isPlayer && !together) setupBalls();
    endGame(e.iWon, `game.mp.${e.reason}`, { winner: e.winnerName, loser: e.loserName }, !e.isPlayer);
    document.getElementById("btn-restart").hidden = together;
    const again = document.getElementById("game-over-again");
    again.hidden = !together;
  }
}

/** The replay of the shot of the other one: the balls and the cue as he had them (a little late); at its end the rest of the news is dealt with. */
function applyReplay(dt) {
  if (replay.active) {
    const picture = replay.sample(performance.now());
    if (picture) {
      Object.assign(remoteCue, picture.cue, { active: true });
      for (const s of picture.sounds) playShotSound(s.kind, s.p1, s.p2, s.position); // the clacks and the cue as they were heard
      updateRollingSound(picture.rolling);
      for (const b of balls) {
        const p = picture.balls.get(b.id);
        b.mesh.visible = !!p;
        if (!p) continue;
        b.mesh.position.set(p.x, p.y, p.z);
        _replayQa.fromArray(p.q[0]);
        _replayQb.fromArray(p.q[1]);
        b.mesh.quaternion.copy(_replayQa).slerp(_replayQb, p.q[2]);
      }
    }
    const ended = queuedEvents.some((e) => e.kind === "sync"); // the shooter has said that the shot is over
    if (ended && (!picture || picture.done)) {
      if (!picture) console.warn("[Backroom Billard] multiplayer: the shot is over, but no recording of it arrived");
      replay.end();
      for (const b of balls) b.mesh.visible = true;
      remoteCue.active = false;
      const waiting = queuedEvents;
      queuedEvents = [];
      for (const e of waiting) onMultiplayerGame(e); // the balls where they lie, whose turn it is, the end
    }
    return;
  }
  if (remoteCue.active) {
    // smooth aim: the cue follows the (15 Hz) news
    const k = 1 - Math.exp(-dt * 18);
    remoteCue.angle += Math.atan2(Math.sin(remoteAim.angle - remoteCue.angle), Math.cos(remoteAim.angle - remoteCue.angle)) * k;
    remoteCue.pitch += (remoteAim.pitch - remoteCue.pitch) * k;
    remoteCue.x += (remoteAim.x - remoteCue.x) * k;
    remoteCue.y += (remoteAim.y - remoteCue.y) * k;
    remoteCue.gap = CUE_AIM_GAP;
  }
}
const _replayQa = new THREE.Quaternion();
const _replayQb = new THREE.Quaternion();

/** My shot is over: tell the database what happened and where the balls lie; it applies the rules and says who is up. */
function reportShot() {
  recorder.finish(); // the last piece of the recording goes first
  const lying = balls.filter((b) => !b.inPocket);
  multiplayer.endShot({
    foul: mpShot.foul,
    whiteGone: mpShot.whiteGone,
    pocketed: mpShot.pocketed,
    restIds: lying.map((b) => b.id),
    restX: lying.map((b) => b.pos.x),
    restZ: lying.map((b) => b.pos.z),
  }, mpShot.seq);
  mpShot = null;
}

/** The shot of another guest is over: put the balls where they lie on his table (the shot itself is not shown yet). */
function applyRestState(rows) {
  for (const row of rows) {
    const b = balls.find((o) => o.id === row.id);
    if (!b) continue;
    if (row.pocketed) {
      if (!b.isCue && !b.inPocket) {
        b.inPocket = true;
        addPocketedToHud(b);
        removeBall(b);
      }
      continue;
    }
    b.body.setTranslation({ x: row.x, y: TABLE_H + BALL_R + 0.0005, z: row.z }, true);
    b.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    b.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }
  physicsAwake = PHYSICS_AWAKE_STEPS; // the balls settle on the cloth
}

/** Multiplayer, at the welcome screen: log in (a new account, or with a key). Resolves with the account { name, country, face, money, key }. */
export function loginMulti(spec) {
  return multiplayer.login(spec);
}

/**
 * The end of the welcome screen: the mode and what he chose at the bar. Single player: no connection at all, only one set of glass,
 * pack, lighter and ashtray stands at the table (the seat on the +z side), no name and no face. Multiplayer: he comes into the room
 * (waits until it is set up, rejects if it fails, then nothing has been applied) and buys his first drink and pack with the account.
 * @param {{ mode: "single" | "multi", money?: number, firstDrink: string | null, firstPack: number | null,
 *   name?: string, fullName?: string, country?: string, face?: string }} choice — `face` is the JSON of face.js
 */
export async function startGame(choice) {
  const multi = choice.mode === "multi";
  mpMode = multi;
  matchMode = choice.mode;
  matchMe = { name: multi ? choice.name : "", country: multi ? choice.country : "" };
  settingsName = multi ? choice.fullName : "";
  renderMatch();
  // his kit (see _docs/trinken-rauchen.md): what he bought at the bar; it goes to his seat when he sits and with him when he gets up.
  // What he could not pay stands empty (an empty glass, a pack without cigarettes).
  myKit = {
    drink: choice.firstDrink ?? "beer",
    sips: choice.firstDrink ? DRINK_SIPS : 0,
    pack: choice.firstPack ?? 0,
    packCount: choice.firstPack === null ? 0 : PACK_SIZE,
  };
  if (multi) {
    wallet.useServer((item) => multiplayer.buy(item)); // the money is the database's
    radio.setToggleHandler((on) => multiplayer.setRadio(on)); // the radio is the room's: the knob asks the database
    lightSwitch.setToggleHandler((on) => multiplayer.setLights(on)); // and so is the cleaning light
    chatBox.setEnabled(true);
    await multiplayer.join();
    if (!canPlay()) placeFreeCameraAtDoor();
    if (choice.firstDrink) multiplayer.buy(choice.firstDrink); // the first drink and the first pack
    if (choice.firstPack !== null) multiplayer.buy("pack");
    faceBall?.show(JSON.parse(choice.face), choice.name, choice.country);
  } else {
    wallet.setBalance(choice.money);
    if (debugFlag("carried")) applySeats([false, false], null); // (as a spectator: no seat, the kit in the hand)
    else applySeats([false, true], 1); // one set at the table: the +z seat
  }
}
let settingsName = ""; // the name in the settings panel (multiplayer); single player shows "Single player"

/** Which seats of the table are taken: only their sets (glass, pack, lighter, ashtray with cigarettes) stand there; `mySide` is this guest's seat. */
let mpMode = false; // this guest is in the multiplayer room (not single player)
let myKit = null; // the kit of this guest: { drink (the kind of the glass), sips, pack (the design), packCount }; his seat shows it while he sits
let mySideNow = null; // his seat (0 or 1), null: a spectator
/** The kit in the hand of a guest without a seat, with the state of `data` ({ drink, sips, pack, packCount }). */
function makeCarriedKit(data) {
  const kit = {
    carried: true,
    glass: glasses.makeCarriedGlass(data.drink),
    pack: {
      count: data.packCount,
      design: data.pack,
      setCount(n) {
        this.count = n;
      },
      set(design, count) {
        this.design = design;
        this.count = count;
      },
    },
    lighter: lighters.makeCarried(),
    glowing: () => null, // (it is stubbed out when he lets go: nothing glows in an ashtray)
    spawn: () => cigarettes.spawnCarried(),
  };
  setKit(kit, data);
  return kit;
}
/** Put a state ({ drink, sips, pack, packCount }) into a kit (in the hand or on a place), or read it. */
function setKit(kit, data) {
  if (kit.glass.kind !== data.drink) kit.glass.replace(data.drink);
  kit.glass.sipsLeft = data.sips;
  kit.glass.setShare(data.sips / DRINK_SIPS);
  kit.pack.set(data.pack, data.packCount);
}
const readKit = (kit) => ({ drink: kit.glass.kind, sips: kit.glass.sipsLeft, pack: kit.pack.design, packCount: kit.pack.count });
let myCarried = null; // my kit in the hand (made when I first need it without a seat)
/** The kit this guest smokes and drinks with: the one on his chair or stool, else his seat's, else the one in his hand; null before he has a kit. */
function ownKit() {
  if (!myKit) return null;
  if (myPlace) return placeKits.get("me")?.kit ?? null;
  if (mySideNow !== null) return seats.kit(mySideNow);
  return (myCarried ??= makeCarriedKit(myKit));
}
/** My kit as it stands now (the place, the seat or the hand holds it while it is in use). */
function readOwnKit() {
  const at = placeKits.get("me");
  if (at) return readKit(at.kit);
  if (mySideNow !== null) return seats.read(mySideNow);
  return myCarried ? readKit(myCarried) : myKit;
}
/** I get up, sit down or move (`move` changes where I am): my kit goes with me, as it is (an empty glass stays empty: only buying fills it). */
function moveMyKit(move) {
  if (!myKit) {
    move();
    return;
  }
  drinkUp();
  smokeUp();
  myKit = readOwnKit();
  move();
  removePlaceKit("me");
  renderRail();
  if (myPlace) addPlaceKit("me", myPlace, myKit);
  else if (mySideNow !== null) seats.set(mySideNow, myKit);
  else if (myCarried) setKit(myCarried, myKit);
}

function addPlaceKit(guest, place, data) {
  const kit = placeKitFactory.make(place, data);
  setKit(kit, data);
  placeKits.set(guest, { place, kit });
}
function removePlaceKit(guest) {
  const at = placeKits.get(guest);
  if (!at) return;
  placeKits.delete(guest);
  at.kit.remove();
}
const kitOfGuest = (guest) => guestKits.get(guest) ?? { drink: "beer", sips: DRINK_SIPS, pack: 0, packCount: PACK_SIZE };
/** The things of another guest on his place as he has them (when his hand is at rest). */
function applyPlaceKit(guest) {
  const hand = remoteHands.get(guest);
  const at = placeKits.get(guest);
  const data = kitOfGuest(guest);
  if (hand && (hand.drinking.isBusy() || hand.smoking.isBusy())) {
    const now = readKit(at.kit);
    if (data.drink === now.drink && data.sips <= now.sips) {
      hand.stale = true; // his animation shows the change itself
      return;
    }
  }
  setKit(at.kit, data);
}
/** The others on chairs, stools and the piano stool: their things stand there; who got up has them at his seat or in his hand again. */
function syncRemotePlaces() {
  const where = new Map(takenRows.filter((r) => !r.mine).map((r) => [r.guest, SEAT_PLACES.find((p) => p.id === r.place)]));
  chessGuests.forEach((guest, chair) => guest && chessMine !== "wb"[chair] && where.set(guest, CHESS_PLACES[chair]));
  for (const r of dartNow?.seats ?? []) if (!r.mine) where.set(r.guest, DART_LINES[r.seat - 1]); // (their things stand at their table)
  if (pianoSitterId) where.set(pianoSitterId, PIANO_PLACE);
  if (drumsSitterId) where.set(drumsSitterId, DRUMS_PLACE);
  if (bassSitterId) where.set(bassSitterId, BASS_PLACE);
  if (micSitterId) where.set(micSitterId, MIC_PLACE);
  for (const [guest, at] of [...placeKits]) {
    if (guest === "me" || where.get(guest) === at.place) continue;
    removeRemoteHand(guest);
    removePlaceKit(guest);
    const seat = multiplayer.seatOf(guest);
    if (seat > 0 && !where.has(guest) && guestKits.has(guest)) applyKit(seat, guestKits.get(guest));
  }
  for (const [guest, place] of where) {
    if (!place || placeKits.has(guest)) continue;
    removeRemoteHand(guest);
    addPlaceKit(guest, place, kitOfGuest(guest));
  }
  renderRail();
}

let railTaken = [false, false]; // which seats of the billard table are taken (side 0 and 1)
/** The sets on the frame stand there for the seats that are taken, unless that guest sits somewhere else just now. */
function renderRail() {
  const away = new Set([...placeKits.keys()].map((guest) => (guest === "me" ? mySideNow : { 1: 1, 2: 0 }[multiplayer.seatOf(guest)])));
  [0, 1].forEach((side) => seats.setTaken(side, railTaken[side] && !away.has(side) && !(myPlace && side === mySideNow)));
}

function applySeats(taken, mySide) {
  railTaken = taken;
  const satDown = mySideNow === null && mySide !== null;
  if (mySide !== mySideNow) moveMyKit(() => (mySideNow = mySide));
  else renderRail();
  if (!mpMode) return;
  if (!canPlay()) {
    if (camMode === "cue") setCamMode("free");
    confineFreeCamera(); // (who got up next to the table steps back)
  } else if (satDown && camMode === "free" && !mpGame.running) setCamMode("cue"); // at the table: ready to practise
}

/** My kit (drink with the sips left, the cigarettes) goes to the database when it changes (a sip, a new order, a cigarette), also while I do not sit. */
let kitAge = 0;
function sendMyKit(dt) {
  kitAge += dt;
  if (kitAge < 0.25 || !myKit) return;
  kitAge = 0;
  myKit = readOwnKit(); // (the seat or the hand is the kit: a sip, a new order, a cigarette)
  multiplayer.setKit(myKit); // (every guest, spectators too: the others put it at his seat when he sits down)
}

/** The drink and cigarettes of the guest on another seat: as he has them (when his animation is over, else a moment later). */
const pendingKits = new Map(); // seat → kit
function applyKit(seat, kit) {
  const side = seat === 1 ? 1 : 0;
  const hand = [...remoteHands.values()].find((h) => h.rail && h.seat === seat);
  const at = seats.read(side);
  const bought = kit.drink !== at.drink || kit.sips > at.sips; // (sips only fall while drinking: more means a new glass)
  if (hand && !bought && (hand.drinking.isBusy() || hand.smoking.isBusy())) {
    pendingKits.set(seat, kit); // he drinks or smokes right now: his animation shows the change itself
    return;
  }
  pendingKits.delete(seat);
  seats.set(side, kit);
}

/** What the stake window needs to know: my seat and money, the two at the table. */
function tellStakeWindow() {
  if (!stakeWindow) return;
  if (dartStaking()) {
    const bySeat = [1, 2, 3, 4].map((seat) => dartNow.seats.find((r) => r.seat === seat));
    stakeWindow.setMe({ seat: dartMine().seat, balance: myBalance, players: bySeat.map((r) => ({ name: r?.name ?? "" })), leave: true });
    stakeWindow.setTable({ staking: true, offers: bySeat.map((r) => (r ? { amount: r.amount, ready: r.ready } : null)), stake: Math.min(...dartNow.seats.map((r) => r.amount)), bids: [] });
    return;
  }
  const seat = mySideNow === 1 ? 1 : mySideNow === 0 ? 2 : 0;
  stakeWindow.setMe({ seat, balance: myBalance, players: matchNames });
  stakeWindow.setTable(matchTable);
}

/** Multiplayer: somebody came or went. The seats follow; alone, "Waiting for another player" stands on the screen. */
let partnerHere = false; // two sat at the table at the last look
let seatFree = false; // a seat of the table is free (he may sit down)
function applyRoom(room) {
  matchNames = room.players;
  seatFree = !(room.taken[0] && room.taken[1]);
  const two = !!(room.players[0].name && room.players[1].name);
  // The partner left (no game running): the one who stays gets a fresh rack to play on alone, until somebody comes.
  // (A game that ended because he left keeps its message; its rack is ready already.)
  const endedByLeaving = gameState !== "playing" && /timeout|left/.test(gameOverReason);
  if (partnerHere && !two && room.mySide !== null && !mpGame.running && !endedByLeaving) setupBalls();
  partnerHere = two;
  applySeats(room.taken, room.mySide);
  renderMatch();
  tellStakeWindow();
  if (room.others === 0 && gameState !== "playing" && !mpGame.running) {
    // alone after a game: nobody to play again with, so the way to a practice rack is open
    document.getElementById("btn-restart").hidden = false;
    document.getElementById("game-over-again").hidden = true;
  }
}

function scheduleInit() {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}
scheduleInit();
