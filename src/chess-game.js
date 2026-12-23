/**
 * The chess game on the chess table (single player: one moves both colours). Board and pieces in the room,
 * the rules (chess.js), the clock and the panel at the top. See _docs/chess-table.md.
 */
import * as THREE from "three";
import { Chess } from "chess.js";
import { receiveWallLamps } from "./wall-lamp-light.js";
import { pieceGeometries } from "./chess-pieces.js";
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
 */
export function createChessGame(scene, showClock) {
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
  const materials = { w: standard(C.CHESS_COLOR_WHITE_PIECE, 0.25), b: standard(C.CHESS_COLOR_BLACK_PIECE, 0.22, 0.3) };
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

  const panel = document.getElementById("chess-panel");
  const status = document.getElementById("chess-status");
  const clockElements = { w: document.getElementById("chess-clock-w"), b: document.getElementById("chess-clock-b") };
  const promotion = document.getElementById("chess-promotion");

  const over = () => flagged !== null || chess.isGameOver();
  const started = () => chess.history().length > 0;

  function statusText() {
    const name = (color) => t(color === "w" ? "chess.white" : "chess.black");
    const other = (color) => (color === "w" ? "b" : "w");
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
    for (const color of ["w", "b"]) {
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
      if (piece.type === "n") mesh.rotation.y = piece.color === "w" ? -Math.PI / 2 : Math.PI / 2; // towards the other side
      mesh.userData.square = piece.square;
      pieces.add(mesh);
    }
  }

  function addMark(geometry, material, square) {
    const mark = new THREE.Mesh(geometry, material);
    const [x, z] = squareXZ(square);
    mark.position.set(x, top + 0.0008, z);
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

  document.getElementById("chess-new").addEventListener("click", newGame);
  for (const button of promotion.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      promotion.hidden = true;
      const { from, to } = choice;
      choice = null;
      if (!over()) play(from, to, button.dataset.piece);
    });
  }
  onLanguageChange(renderPanel);
  setUp();
  renderPanel();

  return {
    /** A click or tap while seated; true if it was on the board. */
    click(camera, ndc) {
      const { piece, board } = squaresAt(camera, ndc);
      const square = piece ?? board;
      if (!square) return false;
      if (over() || choice || moving.length) return true;
      // a legal target counts first, also when it is hidden behind a piece
      const moves = selected ? chess.moves({ square: selected, verbose: true }) : [];
      const target = moves.find((m) => m.to === piece) ?? moves.find((m) => m.to === board);
      if (target) {
        if (target.promotion) {
          choice = { from: selected, to: target.to };
          promotion.hidden = false;
        } else play(selected, target.to);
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
        if (!seated) select(null);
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
      if (!seated || !started() || over()) return;
      const turn = chess.turn();
      remaining[turn] = Math.max(0, remaining[turn] - elapsed);
      if (remaining[turn] === 0) {
        flagged = turn;
        choice = null;
        promotion.hidden = true;
        select(null);
      }
      const text = `${turn}${Math.ceil(remaining[turn])}${flagged}`;
      if (text !== shown) {
        shown = text;
        renderPanel();
      }
    },
  };
}
