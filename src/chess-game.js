/**
 * The chess game on the chess table. Single player: one moves both colours and the rules and the clock run here.
 * Multiplayer: the database has the moves and the clocks (setRemote), this only shows them and sends my moves. Board and pieces in the room,
 * the rules (chess.js), the clock and the panel at the top. See _docs/chess-table.md.
 */
import * as THREE from "three";
import { Chess } from "chess.js";
import { receiveWallLamps } from "./wall-lamp-light.js";
import { pieceGeometries } from "./chess-pieces.js";
import { clearLiquid, reflectGlass } from "./glass-material.js";
import { ROOM_HEIGHT } from "./room-constants.js";
import { t, onLanguageChange } from "./i18n/index.js";
import * as C from "./chess-table-constants.js";

const FILES = "abcdefgh";
const squareName = (file, rank) => FILES[file] + (rank + 1);
/** A square in the table's frame: white sits on the +z side, file a on his left. */
const squareXZ = (square) => [(FILES.indexOf(square[0]) - 3.5) * C.CHESS_SQUARE, (3.5 - (Number(square[1]) - 1)) * C.CHESS_SQUARE];
const timeText = (seconds) => {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/**
 * @param {THREE.Scene} scene
 * @param {(remaining: { w: number, b: number }, turn: "w" | "b") => void} showClock draws the box on the table
 * @param {{ move: (from: string, to: string, promotion: string) => void, again: () => void, now: () => number }} online
 */
export function createChessGame(scene, showClock, online) {
  const top = C.CHESS_TABLE_HEIGHT + C.CHESS_BOARD_HEIGHT;
  const group = new THREE.Group();
  group.name = "chess-game";
  group.position.set(C.CHESS_TABLE_X, 0, C.CHESS_TABLE_Z);
  scene.add(group);

  const standard = (color, roughness, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const flat = new THREE.PlaneGeometry(C.CHESS_SQUARE, C.CHESS_SQUARE).rotateX(-Math.PI / 2);
  const size = 8 * C.CHESS_SQUARE + 2 * C.CHESS_BOARD_RIM;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(size, C.CHESS_BOARD_HEIGHT, size), standard(0x241a15, 0.35));
  frame.position.y = top - C.CHESS_BOARD_HEIGHT / 2 - 0.0004;
  group.add(frame);
  const light = standard(C.CHESS_COLOR_LIGHT, 0.45);
  const dark = standard(C.CHESS_COLOR_DARK, 0.45);
  for (let file = 0; file < 8; file++) {
    for (let rank = 0; rank < 8; rank++) {
      const tile = new THREE.Mesh(flat, (file + rank) % 2 ? light : dark);
      const [x, z] = squareXZ(squareName(file, rank));
      tile.position.set(x, top, z);
      group.add(tile);
    }
  }

  const pieces = new THREE.Group();
  const marks = new THREE.Group();
  group.add(pieces, marks);
  const geometries = pieceGeometries();
  const glass = (color) => {
    const look = C.CHESS_PIECE_LOOKS[color];
    const material = Object.assign(clearLiquid(look, `chess-${color}`), { clearcoat: 1, clearcoatRoughness: 0.03 });
    material.emissive.set(look.emissive);
    return material;
  };
  const materials = { w: glass("w"), b: glass("b") };
  const markMaterial = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false });
  const selectedMaterial = markMaterial(C.CHESS_COLOR_SELECTED);
  const moveMaterial = markMaterial(C.CHESS_COLOR_MOVE);
  const captureMaterial = markMaterial(C.CHESS_COLOR_CAPTURE);
  const ringGeo = new THREE.RingGeometry(C.CHESS_SQUARE * 0.36, C.CHESS_SQUARE * 0.48, 28).rotateX(-Math.PI / 2);
  const dotGeo = new THREE.CircleGeometry(C.CHESS_SQUARE * 0.16, 20).rotateX(-Math.PI / 2);
  for (const material of [light, dark, frame.material, materials.w, materials.b]) receiveWallLamps(material);

  const chess = new Chess();
  const remaining = { w: C.CHESS_CLOCK_SECONDS, b: C.CHESS_CLOCK_SECONDS };
  let flagged = null; // the colour whose time ran out
  let selected = null; // square
  let choice = null; // a pawn move that waits for the piece: { from, to }
  let moving = []; // { mesh, from, to, t }
  let lastTick = null; // ms; null while nobody sits at the board
  let shown = "";
  let remote = null; // multiplayer: the state of the table in the database
  let sent = false; // my move is on its way
  let resultSeen = false; // alone again after a game: its result was put away
  let leave = null; // what "Leave" does in the question about getting up

  const panel = document.getElementById("chess-panel");
  const status = document.getElementById("chess-status");
  const clockElements = { w: document.getElementById("chess-clock-w"), b: document.getElementById("chess-clock-b") };
  const promotion = document.getElementById("chess-promotion");
  const names = { w: document.getElementById("chess-name-w"), b: document.getElementById("chess-name-b") };
  const newButton = document.getElementById("chess-new");
  const ask = document.getElementById("chess-leave-ask");

  /**
   * Alone on a chair (also in multiplayer, as at the billard table): he moves both colours and the board is only his.
   * After a game whose opponent left, its result stands until he asks for a new game.
   */
  const solo = () => !remote || (!!remote.mine && !(remote.guests[0] && remote.guests[1]) && (!remote.reason || resultSeen));
  /** The game is the database's (two guests, or I only watch). */
  const linked = () => !solo();
  const over = () => (linked() ? remote.state !== 1 : flagged !== null || chess.isGameOver());
  const started = () => chess.history().length > 0;

  function statusText() {
    const name = (color) => t(color === "w" ? "chess.white" : "chess.black");
    const other = (color) => (color === "w" ? "b" : "w");
    if (linked()) {
      if (remote.state === 0 && !remote.reason) return t("chess.waiting");
      if (remote.reason === "left" || remote.reason === "time") {
        return t(remote.reason === "left" ? "chess.gone" : "chess.time", { name: name(remote.winner === 1 ? "w" : "b") });
      }
      if (remote.mine && remote.again[remote.mine]) return t("chess.again");
    }
    if (flagged) {
      // no win on time against a bare king
      const winner = other(flagged);
      const bare = chess.board().flat().filter((p) => p?.color === winner).length === 1;
      return bare ? t("chess.draw") : t("chess.time", { name: name(winner) });
    }
    if (chess.isCheckmate()) return t("chess.mate", { name: name(other(chess.turn())) });
    if (chess.isStalemate()) return t("chess.stalemate");
    if (chess.isDraw()) return t("chess.draw");
    return t(chess.isCheck() ? "chess.check" : "chess.turn", { name: name(chess.turn()) });
  }

  function renderPanel() {
    status.textContent = statusText();
    newButton.hidden = linked() && !(remote.state === 2 && remote.mine);
    for (const color of ["w", "b"]) {
      names[color].textContent = (color === "w" ? "○ " : "● ") + (remote?.names[color === "w" ? 0 : 1] || t(color === "w" ? "chess.white" : "chess.black"));
      clockElements[color].textContent = timeText(remaining[color]);
      clockElements[color].classList.toggle("is-running", !over() && chess.turn() === color);
    }
    showClock(remaining, chess.turn());
  }

  /** Put the pieces where the position has them. */
  function setUp() {
    pieces.clear();
    moving = [];
    for (const piece of chess.board().flat()) {
      if (!piece) continue;
      const mesh = new THREE.Mesh(geometries[piece.type], materials[piece.color]);
      const [x, z] = squareXZ(piece.square);
      mesh.position.set(x, top, z);
      mesh.renderOrder = 2; // after the marks on the board, which show through the glass
      // the knights look towards the other side, turned towards the middle so that their profile shows
      if (piece.type === "n") {
        const inward = (x < 0 ? 1 : -1) * (piece.color === "w" ? -1 : 1);
        mesh.rotation.y = (piece.color === "w" ? -Math.PI / 2 : Math.PI / 2) + inward * C.CHESS_KNIGHT_TURN;
      }
      mesh.userData.square = piece.square;
      pieces.add(mesh);
    }
  }

  function addMark(geometry, material, square) {
    const mark = new THREE.Mesh(geometry, material);
    const [x, z] = squareXZ(square);
    mark.position.set(x, top + 0.0008, z);
    mark.renderOrder = 1;
    marks.add(mark);
  }

  function select(square) {
    selected = square;
    marks.clear();
    if (!square) return;
    addMark(ringGeo, selectedMaterial, square);
    for (const move of chess.moves({ square, verbose: true })) {
      if (move.captured) addMark(ringGeo, captureMaterial, move.to);
      else addMark(dotGeo, moveMaterial, move.to);
    }
  }

  /** Make a move on the board; the pieces travel. */
  function play(from, to, promoteTo) {
    const move = chess.move({ from, to, promotion: promoteTo });
    select(null);
    const before = new Map(pieces.children.map((mesh) => [mesh.userData.square, mesh.position.clone()]));
    setUp();
    // the moved pieces start where they were and travel (castling moves the rook as well)
    const travels = [[move.from, move.to]];
    const rank = move.from[1];
    if (move.isKingsideCastle()) travels.push([`h${rank}`, `f${rank}`]);
    if (move.isQueensideCastle()) travels.push([`a${rank}`, `d${rank}`]);
    for (const [start, end] of travels) {
      const mesh = pieces.children.find((m) => m.userData.square === end);
      const target = mesh.position.clone();
      mesh.position.copy(before.get(start));
      moving.push({ mesh, from: before.get(start), to: target, t: 0 });
    }
    renderPanel();
  }

  /** A move I chose: at once in single player, through the database in multiplayer. */
  function choose(from, to, promoteTo = "") {
    if (solo()) {
      play(from, to, promoteTo || undefined);
      return;
    }
    sent = true;
    select(null);
    online.move(from, to, promoteTo);
  }

  /** Multiplayer: the table as the database has it now. */
  function setRemote(state) {
    const before = remote;
    const wasSolo = before !== null && solo();
    if (state.guests[0] && state.guests[1]) resultSeen = false;
    remote = state;
    sent = false;
    if (solo()) {
      if (!wasSolo) newGame(); // (the board is mine now)
      else renderPanel(); // (the names)
      return;
    }
    const known = chess.history().length;
    const uci = (m) => m.from + m.to + (m.promotion ?? "");
    const same = chess.history({ verbose: true }).every((m, i) => uci(m) === state.moves[i]);
    const step = (move) => [move.slice(0, 2), move.slice(2, 4), move[4]];
    if (before && !wasSolo && same && state.moves.length === known + 1) play(...step(state.moves[known])); // one new move: it travels
    else if (!same || state.moves.length !== known) {
      chess.reset();
      for (const move of state.moves) {
        const [from, to, promotion] = step(move);
        chess.move({ from, to, promotion });
      }
      select(null);
      setUp();
    }
    if (state.state !== 1) {
      choice = null;
      promotion.hidden = true;
      select(null);
      ask.hidden = true;
      remaining.w = state.ms.w / 1000;
      remaining.b = state.ms.b / 1000;
    }
    renderPanel();
  }

  /** The button: alone at once, two at the table both have to ask. */
  function askNewGame() {
    if (linked() && remote.guests[0] && remote.guests[1]) online.again();
    else {
      resultSeen = true;
      newGame();
    }
  }

  function newGame() {
    chess.reset();
    remaining.w = remaining.b = C.CHESS_CLOCK_SECONDS;
    flagged = null;
    choice = null;
    promotion.hidden = true;
    select(null);
    setUp();
    renderPanel();
  }

  const raycaster = new THREE.Raycaster();
  const boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -top);
  const hit = new THREE.Vector3();

  /** The squares under the pointer: of the piece that is hit, and of the board behind it. */
  function squaresAt(camera, ndc) {
    raycaster.setFromCamera(ndc, camera);
    group.updateMatrixWorld();
    const piece = raycaster.intersectObjects(pieces.children)[0]?.object.userData.square ?? null;
    let board = null;
    if (raycaster.ray.intersectPlane(boardPlane, hit)) {
      const file = Math.floor((hit.x - C.CHESS_TABLE_X) / C.CHESS_SQUARE + 4);
      const rank = Math.floor(4 - (hit.z - C.CHESS_TABLE_Z) / C.CHESS_SQUARE);
      if (file >= 0 && file < 8 && rank >= 0 && rank < 8) board = squareName(file, rank);
    }
    return { piece, board };
  }

  newButton.addEventListener("click", askNewGame);
  document.getElementById("chess-leave-yes").addEventListener("click", () => {
    ask.hidden = true;
    leave?.();
  });
  document.getElementById("chess-leave-no").addEventListener("click", () => (ask.hidden = true));
  for (const button of promotion.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      promotion.hidden = true;
      const { from, to } = choice;
      choice = null;
      if (!over()) choose(from, to, button.dataset.piece);
    });
  }
  onLanguageChange(renderPanel);
  setUp();
  renderPanel();

  return {
    setRemote,
    /** Let the glass pieces reflect the room (call after the room reflection was captured). */
    applyReflection(reflection) {
      for (const material of Object.values(materials)) reflectGlass(material, reflection, { floorY: 0, ceilingY: ROOM_HEIGHT });
    },
    /** A game against another guest runs. */
    running: () => remote?.state === 1,
    /** Ask before getting up from a running game. */
    askLeave(then) {
      leave = then;
      ask.hidden = false;
    },
    /** A click or tap while seated; true if it was on the board. */
    click(camera, ndc) {
      const { piece, board } = squaresAt(camera, ndc);
      const square = piece ?? board;
      if (!square) return false;
      if (over() || choice || moving.length || sent) return true;
      if (linked() && remote.mine !== chess.turn()) return true; // the other one is up
      // a legal target counts first, also when it is hidden behind a piece
      const moves = selected ? chess.moves({ square: selected, verbose: true }) : [];
      const target = moves.find((m) => m.to === piece) ?? moves.find((m) => m.to === board);
      if (target) {
        if (target.promotion) {
          choice = { from: selected, to: target.to };
          promotion.hidden = false;
        } else choose(selected, target.to);
      } else {
        select(chess.get(square)?.color === chess.turn() && square !== selected ? square : null);
      }
      return true;
    },
    /** Every frame. The clock of the side to move runs after the first move, only while somebody sits at the board. */
    update(dt, seated) {
      if (panel.hidden === seated) {
        panel.hidden = !seated;
        document.body.classList.toggle("at-chess", seated);
        if (!seated) {
          select(null);
          ask.hidden = true;
        }
      }
      for (const move of moving) {
        move.t = Math.min(1, move.t + dt / C.CHESS_MOVE_SECONDS);
        move.mesh.position.lerpVectors(move.from, move.to, move.t);
        move.mesh.position.y += Math.sin(move.t * Math.PI) * C.CHESS_MOVE_ARC;
      }
      moving = moving.filter((move) => move.t < 1);
      const now = performance.now(); // real time: the clock must not slow down with the frame rate
      const elapsed = lastTick === null ? 0 : (now - lastTick) / 1000;
      lastTick = seated ? now : null;
      const turn = chess.turn();
      if (linked()) {
        if (remote.state !== 1) return; // (the box shows the clocks to the whole room)
        remaining.w = remote.ms.w / 1000;
        remaining.b = remote.ms.b / 1000;
        remaining[turn] = Math.max(0, remaining[turn] - (online.now() - remote.turnStartedAt) / 1000);
      } else {
        if (!seated || !started() || over()) return;
        remaining[turn] = Math.max(0, remaining[turn] - elapsed);
        if (remaining[turn] === 0) {
          flagged = turn;
          choice = null;
          promotion.hidden = true;
          select(null);
        }
      }
      const text = `${turn}${Math.ceil(remaining[turn])}${flagged}`;
      if (text !== shown) {
        shown = text;
        renderPanel();
      }
    },
  };
}
