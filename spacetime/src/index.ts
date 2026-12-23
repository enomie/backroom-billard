/**
 * The database module of Backroom Billard (SpacetimeDB on Maincloud), TypeScript.
 * What it holds and why: _docs/multiplayer.md. The rules (who is dragged to the table, bets, turns,
 * foul, black ball, 10 s timeout) are decided there; this file is the first, small version of it.
 * The module does NOT run any physics: the shooter's browser does, and sends the recording in chunks.
 */
import { schema, table, t, SenderError } from 'spacetimedb/server';
import { Chess } from 'chess.js';

/** Seats: 0 = spectator, 1 and 2 = the two players at the table. */
const SPECTATOR = 0;
const MIN_STAKE = 100; // the least a stake or a table bet can be (whoever has less may put in all he has)
const STAKE_STEP = 10;
const TIMEOUT_MICROS = 10_000_000n; // a player without a sign of life for 10 s has lost
const SHOT_LIMIT_MICROS = 180_000_000n; // a shot that is not reported finished after 3 minutes is lost by the shooter
const TURN_LIMIT_MICROS = 180_000_000n; // whoever is up and does not shoot within 3 minutes loses (the clients show the countdown: TURN_LIMIT_SECONDS in multiplayer-constants.js)
const GAME_WAITING = 0; // no (or one) player: nobody plays without a bid
const GAME_PLAYING = 1;
const GAME_STAKING = 2; // both seats are taken: the two set the stake and press Ready
const BLACK_BALL = 8;
const CHESS_WAITING = 0; // a chair is free (the last game may still stand on the board)
const CHESS_PLAYING = 1;
const CHESS_OVER = 2; // both still sit: the next game begins when both ask for it
const CHESS_CLOCK_MS = 600_000; // 10 minutes each (the same as CHESS_CLOCK_SECONDS in src/chess-table-constants.js)
const PIANO_KEY_BYTES = 11; // the size of the unused column `piano.keys`
const PLAYED_PIANO = 0; // note = midi number 21 to 108, velocity 0 = the key goes up
const PLAYED_PEDAL = 1; // velocity 0 = up
const PLAYED_DRUM = 2; // note = index in DRUMS_ROLES (src/drums-constants.js)
const DRUM_ROLES = 10;
const PLAYED_BASS = 3; // note = midi number 28 (E1) to 67, velocity 0 = the note ends
const DART_WAITING = 0; // fewer than two at the machine: whoever is there practises
const DART_STAKING = 1; // two or more: the stake is set, everybody presses Ready
const DART_PLAYING = 2;
const DART_SEATS = [1, 2, 3, 4];
const DART_POINTS = 301; // (the same numbers as in src/dart-constants.js)
const DART_ROUNDS = 15;
const DART_PER_TURN = 3;
const DART_TURN_MICROS = 60_000_000n; // a turn not finished within a minute is over
const DART_MISSED_OUT = 2; // so many in a row: out of the game
const DART_MATERIALS = ['board', 'wood', 'metal', 'floor'];
const DART_LABEL = /^(0|25|50|[DT]?([1-9]|1[0-9]|20))$/;
const START_MONEY = 15_000; // a new account
const MAX_MONEY = 100_000_000; // no account holds more than this
/** What the bar sells ($). The same numbers stand in src/shop-constants.js (for the display): change both. */
const PRICES: Record<string, number> = {
  beer: 8,
  'wine-red': 14,
  'wine-white': 14,
  champagne: 22,
  whiskey: 18,
  cognac: 24,
  vodka: 16,
  'gin-tonic': 15,
  'white-russian': 16,
  cocktail: 17,
  pack: 75,
};
/** The secret key of an account: 20 characters of a 32 letter alphabet (no I, O, 0, 1), in five groups of four. The browser makes it up. */
const KEY_PATTERN = /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){4}$/;
const CHAT_MAX_CHARS = 90; // the last message of a guest, shown over his head
const CHAT_COOLDOWN_MICROS = 2_000_000n; // at least this long between two messages of one guest
const LIGHT_COOLDOWN_MICROS = 1_000_000n; // the cleaning light can be switched at most every second (by anybody)
const RADIO_COOLDOWN_MICROS = 5_000_000n; // the radio can be switched at most every 5 s (by anybody)
const RANKING_SIZE = 100; // the world ranking shows the richest hundred
const RANKING_EVERY_MICROS = 5_000_000n; // and is worked out at most every 5 s
const RATE_WINDOW_MICROS = 1_000_000n; // a guest may call this many reducers per second (the busiest client sends about 45)
const RATE_MAX = 100;
const MAX_CHUNK_BYTES = 32_768; // a piece of a shot recording is about 7 kB
const MAX_CHUNK_INDEX = 1_000; // at 10 pieces per second that is more than a minute of one shot
const BALLS = 16; // the white ball (0) and the 15 coloured ones
const PLACES = 27; // chairs and bar stools a guest can sit at (ids 1…27, the same as in src/places.js: change both)

const SIGNAL_MAX_CHARS = 16_384; // an offer or answer of WebRTC is a few kB
const SIGNAL_KINDS = 4; // 0 hello, 1 offer, 2 answer, 3 ice
const SIGNAL_MAX_WAITING = 50; // unread messages from one guest to another

/** A message that sets up the voice connection between the singer and one listener (it carries IP addresses: private). */
const rtcSignal = table(
  { indexes: [{ accessor: 'receiver', algorithm: 'btree', columns: ['receiver'] }] },
  {
    id: t.u64().primaryKey().autoInc(),
    sender: t.identity(),
    receiver: t.identity(),
    session: t.u32(),
    kind: t.u8(),
    data: t.string(),
  }
);

const spacetimedb = schema({
  rtcSignal,

  /** The microphone (row id 1): who sings (only one); `session` counts up each time somebody steps up. */
  mic: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      sitter: t.identity().optional(),
      session: t.u32(),
      muted: t.bool(),
    }
  ),

  /** Everybody who is in the room (players and spectators). `face` is the JSON of face.js. */
  player: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      name: t.string(),
      country: t.string(),
      face: t.string(),
      money: t.u32(),
      seat: t.u8(),
      connected: t.bool(),
      lastSeen: t.timestamp(),
      joinedAt: t.timestamp(),
    }
  ),

  /** The one game at the table (row id 1). */
  game: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      state: t.u8(),
      turnSeat: t.u8(), // who shoots (1 or 2); 0 = nobody
      shotSeq: t.u32(), // the number of the last shot
      shotRunning: t.bool(),
      winnerSeat: t.u8(), // 0 = none yet
      reason: t.string(), // 'foul' | 'black-early' | 'black-last' | 'timeout' | 'slow' | 'idle' | 'left' | ''
      stake: t.u32(), // what each of the two put in (the winner of the game takes both); of the last game until the next one begins
    }
  ),

  /** When the turn of the one who is up began (one row, id 1): the clients count down the 3 minutes. `running`: his shot is on its way (no countdown then). */
  turn: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      startedAt: t.timestamp(),
      running: t.bool(),
    }
  ),

  /** The balls at rest: positions in m (x, z on the table), pocketed or not. Written after every shot. */
  ball: table(
    { public: true },
    {
      id: t.u8().primaryKey(), // 0 = the white ball
      x: t.number(),
      z: t.number(),
      pocketed: t.bool(),
    }
  ),

  /** A shot: what the shooter chose. The cue animation of all clients runs from it. */
  shot: table(
    { public: true },
    {
      seq: t.u32().primaryKey(),
      shooter: t.identity(),
      aimAngle: t.number(),
      power: t.number(),
      nubX: t.number(),
      nubY: t.number(),
      elevation: t.number(),
      error: t.number(), // the random error of the swaying cue, decided by the shooter
      startedAt: t.timestamp(),
    }
  ),

  /** The recording of the running shot in pieces (see multiplayer.md). Deleted when the next shot starts. */
  shotChunk: table(
    { public: true },
    {
      id: t.u64().primaryKey().autoInc(),
      shotSeq: t.u32().index(),
      index: t.u32(), // the number of the piece (from 0)
      data: t.byteArray(), // quantised positions and events, packed by the client
    }
  ),

  /** The aim of the shooter, about 15 times per second (the others see the cue move). */
  aim: table(
    { public: true },
    {
      seat: t.u8().primaryKey(),
      angle: t.number(),
      elevation: t.number(),
      power: t.number(),
      nubX: t.number(),
      nubY: t.number(),
    }
  ),

  /** Where each guest is in the room: the face of the others hangs there (while the free camera is on). About 10 times per second. */
  presence: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      x: t.number(),
      y: t.number(),
      z: t.number(),
      yaw: t.number(),
      pitch: t.number(),
      free: t.bool(), // the free camera is on (otherwise the guest looks along the cue and shows no face)
    }
  ),

  /** Which seat pocketed which ball in this game (for the two lists of the pocketed balls above the table). */
  pocket: table(
    { public: true },
    {
      ballId: t.u8().primaryKey(),
      seat: t.u8(),
    }
  ),

  /** What a guest does with his hands: the R key (drinking) and the T key (smoking) held down, so that the others see it. */
  hand: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      drinking: t.bool(),
      smoking: t.bool(),
    }
  ),

  /** What stands at a guest's seat: the drink (kind and sips left) and the cigarettes (brand and number), so that the others see the same. */
  kit: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      drink: t.string(),
      sips: t.u8(),
      pack: t.u8(),
      packCount: t.u8(),
    }
  ),

  /** The accounts of the multiplayer room (private: the key is a secret). The money, name, country and face live here, not in the browser. */
  account: table(
    {},
    {
      key: t.string().primaryKey(),
      money: t.u32(),
      name: t.string(),
      country: t.string(),
      face: t.string(),
      createdAt: t.timestamp(),
    }
  ),

  /** Which connection is logged in to which account (private): at most one connection per account. */
  link: table(
    {},
    {
      identity: t.identity().primaryKey(),
      key: t.string().unique(),
    }
  ),

  /** Who is logged in but not in the room yet (choosing at the welcome screen): his account as the welcome screen shows it. Gone when he comes into the room. */
  lobby: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      name: t.string(),
      country: t.string(),
      face: t.string(),
      money: t.u32(),
    }
  ),

  /** The world ranking: the richest accounts, by money (the first hundred). Worked out by refresh_ranking. */
  ranking: table(
    { public: true },
    {
      place: t.u32().primaryKey(),
      name: t.string(),
      country: t.string(),
      money: t.u32(),
    }
  ),

  /** The place of each logged-in guest in the world ranking (his own line below the list when he is not among the first hundred). */
  standing: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      place: t.u32(),
      money: t.u32(),
    }
  ),

  /** When the ranking was worked out last (private, one row). */
  rankingMeta: table(
    {},
    {
      id: t.u8().primaryKey(),
      at: t.timestamp(),
    }
  ),

  /** The last message of each guest (one row each; no history). It stays until he clears it or leaves the room. */
  chat: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      text: t.string(),
      at: t.timestamp(),
    }
  ),

  /** The radio on the sideboard, for everybody in the room (row id 1; no row: on). Who switched it last is shown to the others. */
  radio: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      on: t.bool(),
      by: t.identity(),
      byName: t.string(),
      at: t.timestamp(),
    }
  ),

  /** The cleaning light (row id 1; no row: off), switched at the door for everybody in the room. */
  lights: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      on: t.bool(),
      by: t.identity(),
      byName: t.string(),
      at: t.timestamp(),
    }
  ),

  /** Not used any more (nobody is seated by himself); the table stays so that publishing needs no deletion of the data. */
  sitout: table(
    {},
    {
      identity: t.identity().primaryKey(),
    }
  ),

  /** How many calls a guest made in the current second (private: only the module sees it). */
  rate: table(
    {},
    {
      identity: t.identity().primaryKey(),
      windowStart: t.timestamp(),
      calls: t.u32(),
    }
  ),

  /** The grand piano (row id 1): who sits at it (only one). `keys` is unused; it stays so that publishing deletes no data. */
  piano: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      sitter: t.identity().optional(),
      keys: t.byteArray(),
    }
  ),

  /** The drum kit (row id 1): who sits at it (only one). */
  drums: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      sitter: t.identity().optional(),
    }
  ),

  /** The double bass (row id 1): who plays it (only one). */
  bass: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      sitter: t.identity().optional(),
    }
  ),

  /** What is played on the three instruments, as it happens (an event table: nothing is kept). */
  played: table(
    { public: true, event: true },
    {
      by: t.identity(),
      kind: t.u8(),
      note: t.u8(),
      velocity: t.u8(),
    }
  ),

  /** The chairs and bar stools that are taken (one guest each, one place per guest). */
  place: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      sitter: t.identity().unique(),
    }
  ),

  /** The offers in the stake window of the two seated players, live: the stake is the smaller of the two, the game begins when both are ready. */
  stake: table(
    { public: true },
    {
      identity: t.identity().primaryKey(),
      amount: t.u32(),
      ready: t.bool(),
    }
  ),

  /** The table bets of the spectators: one bid each (the highest challenges the winner; equal: the first). */
  bid: table(
    { public: true },
    {
      bidder: t.identity().primaryKey(),
      amount: t.u32(),
      placedAt: t.timestamp(),
    }
  ),

  /** The chess table (row id 1): who sits on the two chairs, the moves (UCI, separated by spaces) and the clocks. Chess players stay spectators of the billard table. */
  chess: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      white: t.identity().optional(),
      black: t.identity().optional(),
      moves: t.string(),
      state: t.u8(),
      winner: t.u8(), // 0 = none or draw, 1 = white, 2 = black
      reason: t.string(), // 'mate' | 'draw' | 'stalemate' | 'time' | 'left' | ''
      whiteMs: t.u32(), // the time left when the running turn began
      blackMs: t.u32(),
      turnStartedAt: t.timestamp(),
      whiteAgain: t.bool(), // wants another game
      blackAgain: t.bool(),
    }
  ),

  /** The dart machine (row id 1): the running game. See _docs/dart.md. */
  dart: table(
    { public: true },
    {
      id: t.u8().primaryKey(),
      state: t.u8(),
      turnSeat: t.u8(), // 1 to 4, 0 = no game runs
      turnNo: t.u32(), // counts every turn ever: the browsers tell the turns apart by it
      thrown: t.u8(),
      turnPoints: t.u16(),
      round: t.u8(),
      starter: t.u8(), // the seat that began the last (or running) game
      stake: t.u32(), // what each put in
      pot: t.u32(),
      winners: t.string(), // of the last game: names, joined with " & "
      turnStartedAt: t.timestamp(),
    }
  ),

  /** Who stands at the dart machine (seat 1 to 4), with his offer and his points. */
  dartSeat: table(
    { public: true },
    {
      seat: t.u8().primaryKey(),
      guest: t.identity(),
      rest: t.u16(),
      amount: t.u32(),
      ready: t.bool(),
      missed: t.u8(),
      playing: t.bool(), // in the running game (who comes during it, or is put out, waits for the next one)
    }
  ),

  /** The darts of the turn that was thrown last (cleared by the first dart of the next turn). */
  dartPin: table(
    { public: true },
    {
      id: t.u64().primaryKey().autoInc(),
      turnNo: t.u32(),
      seat: t.u8(),
      x: t.number(),
      y: t.number(),
      z: t.number(),
      material: t.string(),
      points: t.u8(),
      label: t.string(),
    }
  ),
});
export default spacetimedb;

/** The voice messages addressed to the caller, and to nobody else. */
export const my_signals = spacetimedb.view({ name: 'my_signals', public: true }, t.array(rtcSignal.rowType), (ctx) =>
  Array.from(ctx.db.rtcSignal.receiver.filter(ctx.sender))
);

type Ctx = Parameters<Parameters<typeof spacetimedb.reducer>[1]>[0];

const me = (ctx: Ctx) => {
  const player = ctx.db.player.identity.find(ctx.sender);
  if (!player) throw new SenderError('not in the room: enter first');
  if (!ctx.db.link.identity.find(ctx.sender)) throw new SenderError('logged-in-elsewhere'); // (the account was logged in on another device)
  return player;
};

/** The one game at the table. Made on first use (the `init` of a module only runs when its database is created). */
const theGame = (ctx: Ctx) => {
  const found = ctx.db.game.id.find(1);
  if (found) return found;
  const game = ctx.db.game.insert({ id: 1, state: GAME_WAITING, turnSeat: 0, shotSeq: 0, shotRunning: false, winnerSeat: 0, reason: '', stake: 0 });
  resetBalls(ctx);
  return game;
};

/** The first of the bids: the highest, and of equal ones the earliest. */
function topBid(ctx: Ctx, except?: { toHexString(): string }) {
  let best: { bidder: any; amount: number; placedAt: any } | null = null;
  for (const bid of ctx.db.bid.iter()) {
    if (except && bid.bidder.toHexString() === except.toHexString()) continue;
    if (!best || bid.amount > best.amount || (bid.amount === best.amount && bid.placedAt.microsSinceUnixEpoch < best.placedAt.microsSinceUnixEpoch)) best = bid;
  }
  return best;
}

/** The balls of a new rack: all on the table. (The positions come from the client when the first shot ends.) */
function resetBalls(ctx: Ctx) {
  for (let id = 0; id <= 15; id++) {
    const row = { id, x: 0, z: 0, pocketed: false };
    if (ctx.db.ball.id.find(id)) ctx.db.ball.id.update(row);
    else ctx.db.ball.insert(row);
  }
  for (const chunk of [...ctx.db.shotChunk.iter()]) ctx.db.shotChunk.id.delete(chunk.id);
  for (const p of [...ctx.db.pocket.iter()]) ctx.db.pocket.ballId.delete(p.ballId);
}

/**
 * True if the guest has called too often in this second (then the call is dropped: return, do not throw, because a throw
 * would undo the count). Every reducer of a guest begins with it.
 */
function limited(ctx: Ctx) {
  const now = ctx.timestamp.microsSinceUnixEpoch;
  const row = ctx.db.rate.identity.find(ctx.sender);
  if (!row) {
    ctx.db.rate.insert({ identity: ctx.sender, windowStart: ctx.timestamp, calls: 1 });
    return false;
  }
  if (now - row.windowStart.microsSinceUnixEpoch >= RATE_WINDOW_MICROS) {
    ctx.db.rate.identity.update({ ...row, windowStart: ctx.timestamp, calls: 1 });
    return false;
  }
  if (row.calls >= RATE_MAX) return true;
  ctx.db.rate.identity.update({ ...row, calls: row.calls + 1 });
  return false;
}

/** Numbers from a browser: finite and not absurdly big (a table, a room, an angle that has turned many times). */
const sane = (...numbers: number[]) => numbers.every((n) => Number.isFinite(n) && Math.abs(n) <= 10_000);
/** A list of different ball ids, from `lowest` to 15. */
const ballList = (ids: ArrayLike<number>, lowest: number) => ids.length <= BALLS && new Set(Array.from(ids)).size === ids.length && Array.from(ids).every((id) => Number.isInteger(id) && id >= lowest && id < BALLS);

/** The grand piano. Made on first use. */
const thePiano = (ctx: Ctx) => ctx.db.piano.id.find(1) ?? ctx.db.piano.insert({ id: 1, sitter: undefined, keys: new Uint8Array(PIANO_KEY_BYTES) });

/** Nobody sits at the piano any more (all keys up). */
function freePiano(ctx: Ctx) {
  const piano = thePiano(ctx);
  if (piano.sitter) ctx.db.piano.id.update({ ...piano, sitter: undefined, keys: new Uint8Array(PIANO_KEY_BYTES) });
}

/** The drum kit. Made on first use. */
const theDrums = (ctx: Ctx) => ctx.db.drums.id.find(1) ?? ctx.db.drums.insert({ id: 1, sitter: undefined });

/** The guest gets up from the drums, if he sits there. */
function freeDrums(ctx: Ctx, identity: Ctx['sender']) {
  const drums = theDrums(ctx);
  if (drums.sitter?.toHexString() === identity.toHexString()) ctx.db.drums.id.update({ ...drums, sitter: undefined });
}

/** The double bass. Made on first use. */
const theBass = (ctx: Ctx) => ctx.db.bass.id.find(1) ?? ctx.db.bass.insert({ id: 1, sitter: undefined });

/** The guest gets up from the bass, if he sits there. */
function freeBass(ctx: Ctx, identity: Ctx['sender']) {
  const bass = theBass(ctx);
  if (bass.sitter?.toHexString() === identity.toHexString()) ctx.db.bass.id.update({ ...bass, sitter: undefined });
}

/** The microphone. Made on first use. */
const theMic = (ctx: Ctx) => ctx.db.mic.id.find(1) ?? ctx.db.mic.insert({ id: 1, sitter: undefined, session: 0, muted: false });

/** The guest leaves the microphone, if he stands there; the messages of that session are void. */
function freeMic(ctx: Ctx, identity: Ctx['sender']) {
  const mic = theMic(ctx);
  if (mic.sitter?.toHexString() !== identity.toHexString()) return;
  ctx.db.mic.id.update({ ...mic, sitter: undefined, muted: false });
  for (const signal of [...ctx.db.rtcSignal.iter()]) ctx.db.rtcSignal.id.delete(signal.id);
}

/** The guest gets up from his chair or stool. */
const freePlace = (ctx: Ctx, identity: Ctx['sender']) => ctx.db.place.sitter.delete(identity);

/** A turn begins (a game starts, a shot ended and somebody is up): the countdown starts again. */
function markTurn(ctx: Ctx, running = false) {
  const row = { id: 1, startedAt: ctx.timestamp, running };
  if (ctx.db.turn.id.find(1)) ctx.db.turn.id.update(row);
  else ctx.db.turn.insert(row);
}

/** Whoever sits at an instrument and is up at the table gets up: the shot comes first. */
function standUpIfUp(ctx: Ctx) {
  const game = theGame(ctx);
  const sitter = thePiano(ctx).sitter;
  const player = sitter && ctx.db.player.identity.find(sitter);
  if (player && game.state === GAME_PLAYING && player.seat === game.turnSeat) freePiano(ctx);
  const drummer = theDrums(ctx).sitter;
  if (drummer && game.state === GAME_PLAYING && ctx.db.player.identity.find(drummer)?.seat === game.turnSeat) freeDrums(ctx, drummer);
  const bassist = theBass(ctx).sitter;
  if (bassist && game.state === GAME_PLAYING && ctx.db.player.identity.find(bassist)?.seat === game.turnSeat) freeBass(ctx, bassist);
  if (game.state !== GAME_PLAYING) return;
  for (const p of [...ctx.db.player.iter()])
    if (p.seat === game.turnSeat) {
      freePlace(ctx, p.identity);
      freeMic(ctx, p.identity);
    }
}

/** Sit down at the piano: only one at a time, and not for the one who is up at the table. */
export const sit_piano = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const game = theGame(ctx);
  if (game.state === GAME_PLAYING && player.seat === game.turnSeat) throw new SenderError('you are up: the table');
  const piano = thePiano(ctx);
  const sitter = piano.sitter && ctx.db.player.identity.find(piano.sitter);
  if (piano.sitter && sitter?.connected && piano.sitter.toHexString() !== ctx.sender.toHexString()) throw new SenderError('somebody sits at the piano');
  freePlace(ctx, ctx.sender);
  freeMic(ctx, ctx.sender);
  freeDrums(ctx, ctx.sender);
  freeBass(ctx, ctx.sender);
  ctx.db.piano.id.update({ ...piano, sitter: ctx.sender, keys: new Uint8Array(PIANO_KEY_BYTES) });
});

/** Sit down on a chair or bar stool: one guest per place, and not for the one who is up at the table. */
export const sit_place = spacetimedb.reducer({ id: t.u8() }, (ctx, { id }) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const game = theGame(ctx);
  if (game.state === GAME_PLAYING && player.seat === game.turnSeat) throw new SenderError('you are up: the table');
  if (id < 1 || id > PLACES) throw new SenderError('no such place');
  const taken = ctx.db.place.id.find(id);
  if (taken && taken.sitter.toHexString() !== ctx.sender.toHexString() && ctx.db.player.identity.find(taken.sitter)?.connected) throw new SenderError('the place is taken');
  if (taken) ctx.db.place.id.delete(id);
  freePlace(ctx, ctx.sender);
  freeMic(ctx, ctx.sender);
  const piano = thePiano(ctx);
  if (piano.sitter && piano.sitter.toHexString() === ctx.sender.toHexString()) freePiano(ctx);
  freeDrums(ctx, ctx.sender);
  freeBass(ctx, ctx.sender);
  ctx.db.place.insert({ id, sitter: ctx.sender });
});

/** Get up from the chair or bar stool. */
export const leave_place = spacetimedb.reducer((ctx) => {
  freePlace(ctx, ctx.sender);
  freeMic(ctx, ctx.sender);
});

/** Get up from the piano. */
export const leave_piano = spacetimedb.reducer((ctx) => {
  const piano = thePiano(ctx);
  if (piano.sitter && piano.sitter.toHexString() === ctx.sender.toHexString()) freePiano(ctx);
});

/** Sit down at the drums: like the piano, only one and not the one who is up at the table. */
export const sit_drums = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const game = theGame(ctx);
  if (game.state === GAME_PLAYING && player.seat === game.turnSeat) throw new SenderError('you are up: the table');
  const drums = theDrums(ctx);
  const sitter = drums.sitter && ctx.db.player.identity.find(drums.sitter);
  if (sitter?.connected && drums.sitter!.toHexString() !== ctx.sender.toHexString()) throw new SenderError('somebody sits at the drums');
  freePlace(ctx, ctx.sender);
  freeMic(ctx, ctx.sender);
  const piano = thePiano(ctx);
  if (piano.sitter && piano.sitter.toHexString() === ctx.sender.toHexString()) freePiano(ctx);
  freeBass(ctx, ctx.sender);
  ctx.db.drums.id.update({ ...drums, sitter: ctx.sender });
});

/** Get up from the drums. */
export const leave_drums = spacetimedb.reducer((ctx) => {
  freeDrums(ctx, ctx.sender);
  freeBass(ctx, ctx.sender);
});

/** Sit down at the double bass: like the piano, only one and not the one who is up at the table. */
export const sit_bass = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const game = theGame(ctx);
  if (game.state === GAME_PLAYING && player.seat === game.turnSeat) throw new SenderError('you are up: the table');
  const bass = theBass(ctx);
  const sitter = bass.sitter && ctx.db.player.identity.find(bass.sitter);
  if (sitter?.connected && bass.sitter!.toHexString() !== ctx.sender.toHexString()) throw new SenderError('somebody sits at the bass');
  freePlace(ctx, ctx.sender);
  freeMic(ctx, ctx.sender);
  const piano = thePiano(ctx);
  if (piano.sitter && piano.sitter.toHexString() === ctx.sender.toHexString()) freePiano(ctx);
  freeDrums(ctx, ctx.sender);
  ctx.db.bass.id.update({ ...bass, sitter: ctx.sender });
});

/** Get up from the bass. */
export const leave_bass = spacetimedb.reducer((ctx) => {
  freeBass(ctx, ctx.sender);
});

/** Step up to the microphone: like the piano, only one and not the one who is up at the table. */
export const sit_mic = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const game = theGame(ctx);
  if (game.state === GAME_PLAYING && player.seat === game.turnSeat) throw new SenderError('you are up: the table');
  const mic = theMic(ctx);
  if (mic.sitter?.toHexString() === ctx.sender.toHexString()) return;
  if (mic.sitter && ctx.db.player.identity.find(mic.sitter)?.connected) throw new SenderError('somebody stands at the microphone');
  if (mic.sitter) freeMic(ctx, mic.sitter);
  freePlace(ctx, ctx.sender);
  const piano = thePiano(ctx);
  if (piano.sitter && piano.sitter.toHexString() === ctx.sender.toHexString()) freePiano(ctx);
  freeDrums(ctx, ctx.sender);
  freeBass(ctx, ctx.sender);
  ctx.db.mic.id.update({ ...theMic(ctx), sitter: ctx.sender, session: mic.session + 1, muted: false });
});

/** Leave the microphone. */
export const leave_mic = spacetimedb.reducer((ctx) => {
  freeMic(ctx, ctx.sender);
});

/** The singer mutes or unmutes (everybody sees it). */
export const set_mic_muted = spacetimedb.reducer({ muted: t.bool() }, (ctx, { muted }) => {
  if (limited(ctx)) return;
  const mic = theMic(ctx);
  if (mic.sitter?.toHexString() !== ctx.sender.toHexString()) throw new SenderError('not your microphone');
  ctx.db.mic.id.update({ ...mic, muted });
});

/** A connection message between the singer and a listener in the room, for the current session only. */
export const send_signal = spacetimedb.reducer(
  { receiver: t.identity(), session: t.u32(), kind: t.u8(), data: t.string() },
  (ctx, { receiver, session, kind, data }) => {
    if (limited(ctx)) return;
    me(ctx);
    const mic = theMic(ctx);
    const singer = mic.sitter?.toHexString();
    const from = ctx.sender.toHexString();
    const to = receiver.toHexString();
    if (!singer || session !== mic.session) return; // (late: the singer has left in the meantime)
    if (from === to || (from !== singer && to !== singer)) throw new SenderError('only between the singer and a listener');
    if (!ctx.db.player.identity.find(receiver)) return;
    if (kind >= SIGNAL_KINDS || data.length > SIGNAL_MAX_CHARS) throw new SenderError('bad signal');
    const waiting = [...ctx.db.rtcSignal.receiver.filter(receiver)].filter((row) => row.sender.toHexString() === from);
    if (waiting.length >= SIGNAL_MAX_WAITING) return;
    ctx.db.rtcSignal.insert({ id: 0n, sender: ctx.sender, receiver, session, kind, data });
  }
);

/** The receiver has handled a message. */
export const ack_signal = spacetimedb.reducer({ id: t.u64() }, (ctx, { id }) => {
  if (limited(ctx)) return;
  const row = ctx.db.rtcSignal.id.find(id);
  if (row && row.receiver.toHexString() === ctx.sender.toHexString()) ctx.db.rtcSignal.id.delete(id);
});

/** A key, the pedal or a drum hit of the one who sits at that instrument; passed on to everybody. */
export const play = spacetimedb.reducer({ kind: t.u8(), note: t.u8(), velocity: t.u8() }, (ctx, { kind, note, velocity }) => {
  if (limited(ctx)) return;
  const instrument = kind === PLAYED_DRUM ? theDrums(ctx) : kind === PLAYED_BASS ? theBass(ctx) : thePiano(ctx);
  if (!instrument.sitter || instrument.sitter.toHexString() !== ctx.sender.toHexString()) throw new SenderError('not your instrument');
  const known = kind === PLAYED_PIANO ? note >= 21 && note <= 108 : kind === PLAYED_PEDAL ? note === 0 : kind === PLAYED_DRUM ? note < DRUM_ROLES : kind === PLAYED_BASS && note >= 28 && note <= 67;
  if (!known || velocity > 127) throw new SenderError('bad note');
  ctx.db.played.insert({ by: ctx.sender, kind, note, velocity });
});

export const onDisconnect = spacetimedb.clientDisconnected((ctx) => {
  const player = ctx.db.player.identity.find(ctx.sender);
  if (player) ctx.db.player.identity.update({ ...player, connected: false });
  const sitter = thePiano(ctx).sitter;
  if (sitter && sitter.toHexString() === ctx.sender.toHexString()) freePiano(ctx);
  freeDrums(ctx, ctx.sender);
  freeBass(ctx, ctx.sender);
  ctx.db.lobby.identity.delete(ctx.sender);
  ctx.db.chat.identity.delete(ctx.sender); // his message goes with him
  ctx.db.presence.identity.delete(ctx.sender); // the face goes away with the guest
  freePlace(ctx, ctx.sender);
  freeMic(ctx, ctx.sender);
  ctx.db.hand.identity.delete(ctx.sender);
  ctx.db.kit.identity.delete(ctx.sender);
  tidyTable(ctx); // (does nothing while a game runs: the 10 s of check_timeouts decide then)
});

/**
 * The money of an account changes (the server is the only one who counts it): never below 0, never above MAX_MONEY. The guest in the
 * room shows it to the others (`player.money` is only that display).
 */
function changeMoney(ctx: Ctx, identity: Parameters<typeof ctx.db.player.identity.find>[0], delta: number) {
  const link = ctx.db.link.identity.find(identity);
  const account = link && ctx.db.account.key.find(link.key);
  if (!account) return;
  const money = Math.max(0, Math.min(MAX_MONEY, account.money + delta));
  ctx.db.account.key.update({ ...account, money });
  const guest = ctx.db.player.identity.find(identity);
  if (guest) ctx.db.player.identity.update({ ...guest, money });
  const waiting = ctx.db.lobby.identity.find(identity);
  if (waiting) ctx.db.lobby.identity.update({ ...waiting, money });
}

/**
 * Work out the world ranking (at most every 5 s, whoever asks): the accounts that a browser is logged in to (an abandoned one is not
 * listed), by money, the older account first when equal. The first hundred go into `ranking`, every logged-in guest gets his place in `standing`.
 */
export const refresh_ranking = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  if (!ctx.db.link.identity.find(ctx.sender)) throw new SenderError('logged-in-elsewhere');
  const meta = ctx.db.rankingMeta.id.find(1);
  const now = ctx.timestamp.microsSinceUnixEpoch;
  if (meta && now - meta.at.microsSinceUnixEpoch < RANKING_EVERY_MICROS) return;
  if (meta) ctx.db.rankingMeta.id.update({ id: 1, at: ctx.timestamp });
  else ctx.db.rankingMeta.insert({ id: 1, at: ctx.timestamp });
  const links = [...ctx.db.link.iter()];
  const owner = new Map(links.map((l) => [l.key, l.identity]));
  const listed = [...ctx.db.account.iter()]
    .filter((a) => owner.has(a.key))
    .sort((a, b) => b.money - a.money || Number(a.createdAt.microsSinceUnixEpoch - b.createdAt.microsSinceUnixEpoch));
  listed.forEach((a, i) => {
    const place = i + 1;
    const identity = owner.get(a.key)!;
    const own = ctx.db.standing.identity.find(identity);
    if (!own) ctx.db.standing.insert({ identity, place, money: a.money });
    else if (own.place !== place || own.money !== a.money) ctx.db.standing.identity.update({ identity, place, money: a.money });
    if (place > RANKING_SIZE) return;
    const row = { place, name: a.name, country: a.country, money: a.money };
    const old = ctx.db.ranking.place.find(place);
    if (!old) ctx.db.ranking.insert(row);
    else if (old.name !== row.name || old.country !== row.country || old.money !== row.money) ctx.db.ranking.place.update(row);
  });
  for (const row of [...ctx.db.ranking.iter()]) if (row.place > listed.length) ctx.db.ranking.place.delete(row.place);
  const linked = new Set(links.map((l) => l.identity.toHexString()));
  for (const own of [...ctx.db.standing.iter()]) if (!linked.has(own.identity.toHexString())) ctx.db.standing.identity.delete(own.identity);
});

/**
 * Say something: the guest's message over his head (it replaces his last one). 1 to 90 characters, no control or invisible formatting
 * characters (no line breaks), at least 2 s after his last one.
 */
export const say = spacetimedb.reducer({ text: t.string() }, (ctx, { text }) => {
  if (limited(ctx)) return;
  me(ctx);
  const clean = text.trim();
  const length = [...clean].length; // (characters, not bytes)
  if (length < 1 || length > CHAT_MAX_CHARS || /[\p{Cc}\p{Cf}\u2028\u2029]/u.test(clean)) throw new SenderError('bad message');
  const own = ctx.db.chat.identity.find(ctx.sender);
  if (own && ctx.timestamp.microsSinceUnixEpoch - own.at.microsSinceUnixEpoch < CHAT_COOLDOWN_MICROS) throw new SenderError('too fast');
  const row = { identity: ctx.sender, text: clean, at: ctx.timestamp };
  if (own) ctx.db.chat.identity.update(row);
  else ctx.db.chat.insert(row);
});

/** Take the own message away. */
export const clear_say = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  ctx.db.chat.identity.delete(ctx.sender);
});

/** Switch the radio on or off for everybody in the room (at most every 5 s, whoever it is). */
export const set_radio = spacetimedb.reducer({ on: t.bool() }, (ctx, { on }) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const row = ctx.db.radio.id.find(1);
  if ((row ? row.on : true) === on) return; // (it is so already)
  if (row && ctx.timestamp.microsSinceUnixEpoch - row.at.microsSinceUnixEpoch < RADIO_COOLDOWN_MICROS) throw new SenderError('radio was just switched');
  const next = { id: 1, on, by: ctx.sender, byName: player.name, at: ctx.timestamp };
  if (row) ctx.db.radio.id.update(next);
  else ctx.db.radio.insert(next);
});

/** Switch the cleaning light on or off for everybody in the room. */
export const set_lights = spacetimedb.reducer({ on: t.bool() }, (ctx, { on }) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const row = ctx.db.lights.id.find(1);
  if ((row ? row.on : false) === on) return; // (it is so already)
  if (row && ctx.timestamp.microsSinceUnixEpoch - row.at.microsSinceUnixEpoch < LIGHT_COOLDOWN_MICROS) throw new SenderError('light was just switched');
  const next = { id: 1, on, by: ctx.sender, byName: player.name, at: ctx.timestamp };
  if (row) ctx.db.lights.id.update(next);
  else ctx.db.lights.insert(next);
});

/** Buy a drink or a pack of cigarettes at the bar: the price is the module's, the money is taken from the account or the call is refused. */
export const buy = spacetimedb.reducer({ item: t.string() }, (ctx, { item }) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const price = PRICES[item];
  if (price === undefined) throw new SenderError('unknown item');
  if (player.money < price) throw new SenderError('not enough money');
  changeMoney(ctx, ctx.sender, -price);
});

/** The drink and the cigarettes of the guest changed (a sip, a new order, a cigarette): only a change is sent. */
export const set_kit = spacetimedb.reducer({ drink: t.string(), sips: t.u8(), pack: t.u8(), packCount: t.u8() }, (ctx, k) => {
  if (limited(ctx)) return;
  me(ctx);
  if (!/^[a-z-]{1,20}$/.test(k.drink) || k.sips > 10 || k.pack > 9 || k.packCount > 30) return; // (only what the game can have on the table)
  const row = { identity: ctx.sender, ...k };
  if (ctx.db.kit.identity.find(ctx.sender)) ctx.db.kit.identity.update(row);
  else ctx.db.kit.insert(row);
});

/** The R key and the T key of the guest went down or up (drinking, smoking). */
export const set_hand = spacetimedb.reducer({ drinking: t.bool(), smoking: t.bool() }, (ctx, h) => {
  if (limited(ctx)) return;
  me(ctx);
  const row = { identity: ctx.sender, ...h };
  if (ctx.db.hand.identity.find(ctx.sender)) ctx.db.hand.identity.update(row);
  else ctx.db.hand.insert(row);
});

/** Where the guest is (position and view of the camera), about 10 times per second. */
export const set_presence = spacetimedb.reducer(
  { x: t.number(), y: t.number(), z: t.number(), yaw: t.number(), pitch: t.number(), free: t.bool() },
  (ctx, p) => {
    if (limited(ctx)) return;
    me(ctx);
    if (!sane(p.x, p.y, p.z, p.yaw, p.pitch)) return;
    const row = { identity: ctx.sender, ...p };
    if (ctx.db.presence.identity.find(ctx.sender)) ctx.db.presence.identity.update(row);
    else ctx.db.presence.insert(row);
  }
);

/**
 * The profile comes from a browser that may be changed by hand: only what the welcome screen can produce is accepted. The name
 * is "First M. Last" (parts of letters, dots and hyphens, at most 10 letters each, the initials of the middle name up to 14), the country a
 * two-letter code, the face a small JSON object.
 */
function checkProfile(name: string, country: string, face: string) {
  const parts = name.split(' ');
  const partOk = (part: string) => /^\p{L}[\p{L}.-]*$/u.test(part) && part.length <= 14;
  if (name.length > 40 || parts.length < 2 || parts.length > 3 || !parts.every(partOk)) throw new SenderError('bad name');
  if (!/^[a-z]{2}$/.test(country)) throw new SenderError('bad country');
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(face);
  } catch {
    /* not JSON */
  }
  if (face.length > 600 || !parsed || typeof parsed !== 'object') throw new SenderError('bad face');
}

/**
 * A connection logs in to an account: at most one connection per account (a second device logs the first one out: he
 * loses the table like a player who leaves). The account shows in `lobby`; he comes into the room with join_room.
 */
function loginAccount(ctx: Ctx, key: string) {
  const account = ctx.db.account.key.find(key);
  if (!account) throw new SenderError('unknown key');
  const old = ctx.db.link.key.find(key);
  if (old && old.identity.toHexString() !== ctx.sender.toHexString()) {
    ctx.db.link.identity.delete(old.identity);
    const gone = ctx.db.player.identity.find(old.identity);
    if (gone && gone.seat !== SPECTATOR && theGame(ctx).state === GAME_PLAYING) finishGame(ctx, gone.seat === 1 ? 2 : 1, 'left');
    dropGuest(ctx, old.identity);
  }
  const own = ctx.db.link.identity.find(ctx.sender);
  if (!own) ctx.db.link.insert({ identity: ctx.sender, key });
  else if (own.key !== key) ctx.db.link.identity.update({ identity: ctx.sender, key }); // (the account he had before is left)
  const shown = { name: account.name, country: account.country, face: account.face, money: account.money };
  if (ctx.db.lobby.identity.find(ctx.sender)) ctx.db.lobby.identity.update({ identity: ctx.sender, ...shown });
  else if (!ctx.db.player.identity.find(ctx.sender)) ctx.db.lobby.insert({ identity: ctx.sender, ...shown });
}

/** Come into the room with the account this connection is logged in to: name, country, face and money from the account, first as a spectator. */
export const join_room = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const link = ctx.db.link.identity.find(ctx.sender);
  const account = link && ctx.db.account.key.find(link.key);
  if (!account) throw new SenderError('logged-in-elsewhere');
  ctx.db.lobby.identity.delete(ctx.sender);
  const row = ctx.db.player.identity.find(ctx.sender);
  const guest = { name: account.name, country: account.country, face: account.face, money: account.money, connected: true, lastSeen: ctx.timestamp };
  if (row) ctx.db.player.identity.update({ ...row, ...guest });
  else ctx.db.player.insert({ identity: ctx.sender, ...guest, seat: SPECTATOR, joinedAt: ctx.timestamp });
  sweep(ctx); // (ghosts of earlier visits go at once, not after their 10 s)
});

/** A new account: the browser makes up the key; name, country and face are checked by checkProfile. Starts with 15,000 $ and logs in. */
export const create_account = spacetimedb.reducer({ key: t.string(), name: t.string(), country: t.string(), face: t.string() }, (ctx, { key, name, country, face }) => {
  if (limited(ctx)) return;
  checkProfile(name, country, face);
  if (!KEY_PATTERN.test(key)) throw new SenderError('bad key');
  if (ctx.db.account.key.find(key)) throw new SenderError('key taken');
  ctx.db.account.insert({ key, money: START_MONEY, name, country, face, createdAt: ctx.timestamp });
  loginAccount(ctx, key);
});

/** Log in to an existing account with its key (also from another device); the room is entered with join_room. */
export const enter = spacetimedb.reducer({ key: t.string() }, (ctx, { key }) => {
  if (limited(ctx)) return;
  if (!KEY_PATTERN.test(key)) throw new SenderError('bad key');
  loginAccount(ctx, key);
});

/** A guest who is gone: the connection is closed, or no sign of life for 10 s (a closed tab, a crash, a module that was published anew). */
const isGone = (ctx: Ctx, p: { connected: boolean; lastSeen: { microsSinceUnixEpoch: bigint } }) =>
  !p.connected || ctx.timestamp.microsSinceUnixEpoch - p.lastSeen.microsSinceUnixEpoch > TIMEOUT_MICROS;

/** A guest leaves the room for good: all his rows go (his seat, bid, offer, keys held at the piano). */
function dropGuest(ctx: Ctx, identity: Parameters<typeof ctx.db.player.identity.delete>[0]) {
  vacateChess(ctx, identity, 'left');
  leaveDarts(ctx, identity);
  ctx.db.player.identity.delete(identity);
  ctx.db.bid.bidder.delete(identity);
  ctx.db.stake.identity.delete(identity);
  ctx.db.hand.identity.delete(identity);
  ctx.db.kit.identity.delete(identity);
  ctx.db.presence.identity.delete(identity);
  ctx.db.rate.identity.delete(identity);
  ctx.db.lobby.identity.delete(identity);
  ctx.db.chat.identity.delete(identity);
  freePlace(ctx, identity);
  freeMic(ctx, identity);
  const piano = thePiano(ctx);
  if (piano.sitter && piano.sitter.toHexString() === identity.toHexString()) freePiano(ctx);
  freeDrums(ctx, identity);
  freeBass(ctx, identity);
}

/** While no game runs: the gone guests are taken out and the stake window follows who sits. Nobody is seated here: a guest asks for a seat (take_seat) or bids. */
function tidyTable(ctx: Ctx) {
  const game = theGame(ctx);
  if (game.state === GAME_PLAYING) return;
  for (const p of [...ctx.db.player.iter()]) if (isGone(ctx, p) && !holdsChair(ctx, p) && !holdsDarts(ctx, p)) dropGuest(ctx, p.identity);
  if (ctx.db.player.count() === 0n) ctx.db.radio.id.delete(1); // nobody is here any more: the radio is on again for the next one
  if (ctx.db.player.count() === 0n) ctx.db.lights.id.delete(1); // and the cleaning light off
  syncStaking(ctx); // (the winner of the last game stays in `game` until the next one begins: the clients need it for the end message)
}

/** Nobody plays: with two at the table the stake window is open (their offers in `stake`), otherwise the table waits. */
function syncStaking(ctx: Ctx) {
  const game = theGame(ctx);
  if (game.state === GAME_PLAYING) return;
  const seated = [...ctx.db.player.iter()].filter((p) => p.seat !== SPECTATOR);
  const ids = new Set(seated.map((p) => p.identity.toHexString()));
  for (const row of [...ctx.db.stake.iter()]) if (!ids.has(row.identity.toHexString())) ctx.db.stake.identity.delete(row.identity);
  if (seated.length < 2) {
    if (game.state === GAME_STAKING) ctx.db.game.id.update({ ...game, state: GAME_WAITING });
    return;
  }
  let fresh = game.state === GAME_WAITING; // a new window: nobody is ready yet
  for (const p of seated) {
    const row = ctx.db.stake.identity.find(p.identity);
    if (!row) {
      ctx.db.stake.insert({ identity: p.identity, amount: Math.min(MIN_STAKE, p.money), ready: false });
      fresh = true;
    } else if (game.state === GAME_WAITING && row.amount > p.money) ctx.db.stake.identity.update({ ...row, amount: p.money }); // (the offer never stands above the money)
  }
  if (game.state === GAME_WAITING) ctx.db.game.id.update({ ...game, state: GAME_STAKING });
  if (fresh) for (const row of [...ctx.db.stake.iter()]) if (row.ready) ctx.db.stake.identity.update({ ...row, ready: false });
}

/** What each of the two puts in: the smaller of the two offers (and never more than the money of either). */
function agreedStake(ctx: Ctx) {
  const seated = [...ctx.db.player.iter()].filter((p) => p.seat !== SPECTATOR);
  return Math.min(...seated.map((p) => Math.min(p.money, ctx.db.stake.identity.find(p.identity)?.amount ?? 0)));
}

/** A stake or a bet: a multiple of 10, at least 100 (or all the money, if that is less), at most the money. */
const validAmount = (amount: number, money: number) => amount <= money && amount >= Math.min(MIN_STAKE, money) && (amount % STAKE_STEP === 0 || amount === money);

/** The stake window: the own offer changes (live for the other one). His own Ready goes; the other's stays unless the agreed stake falls. */
export const set_stake = spacetimedb.reducer({ amount: t.u32() }, (ctx, { amount }) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const row = ctx.db.stake.identity.find(ctx.sender);
  if (theGame(ctx).state !== GAME_STAKING || !row) throw new SenderError('no stake window open for you');
  if (!validAmount(amount, player.money)) throw new SenderError(`a stake is a multiple of ${STAKE_STEP}, at least ${MIN_STAKE}, at most your money`);
  if (amount === row.amount) return;
  const before = agreedStake(ctx);
  ctx.db.stake.identity.update({ ...row, amount, ready: false }); // (whoever changes his own offer has to press Ready again)
  // A stake that goes up cannot surprise the other one (it never passes his own offer): his Ready stays, so he can match a raise.
  // A stake that goes down, though, is not what he saw: then both have to press Ready again.
  if (agreedStake(ctx) >= before) return;
  for (const r of [...ctx.db.stake.iter()]) if (r.ready) ctx.db.stake.identity.update({ ...r, ready: false });
});

/** Ready (or not any more): when both are ready the game begins, both stakes are in. */
export const set_ready = spacetimedb.reducer({ ready: t.bool() }, (ctx, { ready }) => {
  if (limited(ctx)) return;
  const row = ctx.db.stake.identity.find(ctx.sender);
  if (theGame(ctx).state !== GAME_STAKING || !row) throw new SenderError('no stake window open for you');
  ctx.db.stake.identity.update({ ...row, ready });
  const rows = [...ctx.db.stake.iter()];
  if (rows.length < 2 || !rows.every((r) => r.ready)) return;
  const game = theGame(ctx);
  resetBalls(ctx);
  // both stakes are taken from the accounts now; the winner gets both at the end (finishGame)
  const stake = agreedStake(ctx);
  for (const p of [...ctx.db.player.iter()]) if (p.seat !== SPECTATOR) changeMoney(ctx, p.identity, -stake);
  ctx.db.game.id.update({ ...game, state: GAME_PLAYING, turnSeat: game.winnerSeat === 1 ? 2 : 1, shotRunning: false, winnerSeat: 0, reason: '', stake });
  for (const r of rows) ctx.db.stake.identity.update({ ...r, ready: false });
  markTurn(ctx);
  standUpIfUp(ctx);
});

/** A sign of life (the clients send it every 2 s). */
export const heartbeat = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  ctx.db.player.identity.update({ ...player, connected: true, lastSeen: ctx.timestamp });
  tidyTable(ctx); // (does nothing while a game runs) heals a room that was left in a strange state
});

/** Table bet (spectators): the own bid is set (a multiple of 10, at least 100, at most the money; all the money if that is less than 100). */
export const place_bid = spacetimedb.reducer({ amount: t.u32() }, (ctx, { amount }) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  if (player.seat !== SPECTATOR) throw new SenderError('only spectators bid');
  if (chessColor(ctx, ctx.sender)) throw new SenderError('you sit at the chess table');
  if (dartSeatOf(ctx, ctx.sender)) throw new SenderError('you stand at the dart machine');
  if (!validAmount(amount, player.money)) throw new SenderError(`a bid is a multiple of ${STAKE_STEP}, at least ${MIN_STAKE}, at most your money`);
  const old = ctx.db.bid.bidder.find(ctx.sender);
  if (old) ctx.db.bid.bidder.update({ ...old, amount }); // the time of the first bid stays (first come)
  else ctx.db.bid.insert({ bidder: ctx.sender, amount, placedAt: ctx.timestamp });
  fillEmptySeat(ctx);
});

/** Withdraw the bid. */
export const withdraw_bid = spacetimedb.reducer((ctx) => {
  ctx.db.bid.bidder.delete(ctx.sender);
});

/**
 * A free seat (nobody plays) goes to the highest bidder. With a player waiting at the table, the bidder challenges him: the
 * stake window opens with the bid as his offer. With nobody seated he sits down alone.
 */
function fillEmptySeat(ctx: Ctx) {
  for (;;) {
    const game = theGame(ctx);
    if (game.state === GAME_PLAYING) return;
    const seated = [...ctx.db.player.iter()].filter((p) => p.seat !== SPECTATOR);
    if (seated.length >= 2) return;
    const best = topBid(ctx);
    const bidder = best && ctx.db.player.identity.find(best.bidder);
    if (!best || !bidder) return;
    ctx.db.player.identity.update({ ...bidder, seat: seated[0]?.seat === 1 ? 2 : 1 });
    ctx.db.bid.bidder.delete(best.bidder);
    const row = { identity: best.bidder, amount: Math.min(best.amount, bidder.money), ready: false };
    if (ctx.db.stake.identity.find(best.bidder)) ctx.db.stake.identity.update(row);
    else ctx.db.stake.insert(row);
    syncStaking(ctx);
  }
}

/** The aim of the shooter (about 15 times per second; the others see the cue move). */
export const set_aim = spacetimedb.reducer(
  { angle: t.number(), elevation: t.number(), power: t.number(), nubX: t.number(), nubY: t.number() },
  (ctx, a) => {
    if (limited(ctx)) return;
    const player = me(ctx);
    if (player.seat === SPECTATOR || !sane(a.angle, a.elevation, a.power, a.nubX, a.nubY)) return;
    const row = { seat: player.seat, ...a };
    if (ctx.db.aim.seat.find(player.seat)) ctx.db.aim.seat.update(row);
    else ctx.db.aim.insert(row);
  }
);

/** SHOOT: only the one whose turn it is, and only when no shot is running. */
export const take_shot = spacetimedb.reducer(
  { aimAngle: t.number(), power: t.number(), nubX: t.number(), nubY: t.number(), elevation: t.number(), error: t.number() },
  (ctx, s) => {
    if (limited(ctx)) return;
    const player = me(ctx);
    const game = theGame(ctx);
    if (!sane(s.aimAngle, s.power, s.nubX, s.nubY, s.elevation, s.error)) throw new SenderError('bad shot');
    if (game.state !== GAME_PLAYING || game.shotRunning || player.seat !== game.turnSeat) throw new SenderError('not your shot');
    const seq = game.shotSeq + 1;
    for (const chunk of [...ctx.db.shotChunk.iter()]) ctx.db.shotChunk.id.delete(chunk.id); // the pieces of the last shot are not needed any more
    ctx.db.shot.insert({ seq, shooter: ctx.sender, startedAt: ctx.timestamp, ...s });
    ctx.db.game.id.update({ ...game, shotSeq: seq, shotRunning: true });
    markTurn(ctx, true); // (no countdown while the shot rolls)
  }
);

/** A piece of the recording of the running shot (from the shooter only). */
export const push_chunk = spacetimedb.reducer({ shotSeq: t.u32(), index: t.u32(), data: t.byteArray() }, (ctx, { shotSeq, index, data }) => {
  if (limited(ctx)) return;
  if (data.length > MAX_CHUNK_BYTES || index >= MAX_CHUNK_INDEX) throw new SenderError('piece too big');
  const game = theGame(ctx);
  const shot = ctx.db.shot.seq.find(shotSeq);
  if (!shot || shot.shooter.toHexString() !== ctx.sender.toHexString() || shotSeq !== game.shotSeq) throw new SenderError('not the running shot of yours');
  ctx.db.shotChunk.insert({ id: 0n, shotSeq, index, data });
});

/**
 * The shot is over (everything lies still): the rest positions and what happened. The rules are applied here:
 * foul = the shooter loses; the black ball too early = the shooter loses, as the last one = he wins;
 * a pocketed ball and no white ball pocketed = shoots again; otherwise the other one.
 */
export const end_shot = spacetimedb.reducer(
  {
    shotSeq: t.u32(),
    foul: t.bool(),
    whiteGone: t.bool(), // pocketed or shot off the table
    pocketed: t.array(t.u8()), // the ids of the balls pocketed in this shot (without the white one)
    restIds: t.array(t.u8()),
    restX: t.array(t.number()),
    restZ: t.array(t.number()),
  },
  (ctx, r) => {
    if (limited(ctx)) return;
    // the report must be one a table can give: ball ids 1 to 15 pocketed, ids 0 to 15 lying, a place for each, on the table
    if (!ballList(r.pocketed, 1) || !ballList(r.restIds, 0) || r.restX.length !== r.restIds.length || r.restZ.length !== r.restIds.length || !sane(...r.restX, ...r.restZ)) throw new SenderError('bad report');
    const game = theGame(ctx);
    const shot = ctx.db.shot.seq.find(r.shotSeq);
    if (!shot || shot.shooter.toHexString() !== ctx.sender.toHexString() || !game.shotRunning || r.shotSeq !== game.shotSeq) throw new SenderError('not the running shot of yours');
    const shooter = me(ctx);
    // the balls: pocketed ones are gone, the others are where they lie
    for (const id of r.pocketed) {
      const b = ctx.db.ball.id.find(id);
      if (b) ctx.db.ball.id.update({ ...b, pocketed: true });
      if (!ctx.db.pocket.ballId.find(id)) ctx.db.pocket.insert({ ballId: id, seat: shooter.seat }); // the shooter pocketed it
    }
    r.restIds.forEach((id, i) => {
      const b = ctx.db.ball.id.find(id);
      if (b && !b.pocketed) ctx.db.ball.id.update({ ...b, x: r.restX[i], z: r.restZ[i] });
    });
    let winnerSeat = 0;
    let reason = '';
    const others = shooter.seat === 1 ? 2 : 1;
    if (r.foul) [winnerSeat, reason] = [others, 'foul'];
    else if (r.pocketed.includes(BLACK_BALL)) {
      const colouredLeft = [...ctx.db.ball.iter()].some((b) => b.id !== 0 && b.id !== BLACK_BALL && !b.pocketed);
      [winnerSeat, reason] = colouredLeft ? [others, 'black-early'] : [shooter.seat, 'black-last'];
    }
    if (winnerSeat) return finishGame(ctx, winnerSeat, reason);
    const again = r.pocketed.length > 0 && !r.whiteGone;
    ctx.db.game.id.update({ ...game, shotRunning: false, turnSeat: again ? shooter.seat : others });
    markTurn(ctx);
    standUpIfUp(ctx);
  }
);

/**
 * The game is over: the winner's account gets both stakes. The winner stays; the loser gives up his seat when a spectator has
 * bet on the table, or when he left or fell silent. Otherwise both stay and the stake window opens again.
 */
function finishGame(ctx: Ctx, winnerSeat: number, reason: string) {
  const game = theGame(ctx);
  const players = [...ctx.db.player.iter()];
  const loser = players.find((p) => p.seat !== SPECTATOR && p.seat !== winnerSeat);
  const winner = players.find((p) => p.seat === winnerSeat);
  if (winner && game.stake > 0) changeMoney(ctx, winner.identity, 2 * game.stake);
  if (loser && (reason === 'timeout' || reason === 'left' || topBid(ctx))) ctx.db.player.identity.update({ ...loser, seat: SPECTATOR });
  ctx.db.game.id.update({ ...game, state: GAME_WAITING, shotRunning: false, turnSeat: 0, winnerSeat, reason, stake: 0 });
  fillEmptySeat(ctx); // the highest bidder challenges the winner
  tidyTable(ctx); // anybody else present takes a free seat; two at the table open the stake window
}

/**
 * Clears out the room: a guest without a sign of life for 10 s is gone (spectators and players, a closed connection counts at once for
 * spectators). A player of a running game who is silent has lost (the other one takes both stakes); otherwise the gone ones are taken
 * out and free seats are filled (tidyTable). Runs with every join and from the clients every 2 s (anybody may ask).
 */
function sweep(ctx: Ctx) {
  const game = theGame(ctx);
  checkChess(ctx);
  checkDarts(ctx);
  for (const p of [...ctx.db.player.iter()]) if (p.seat === SPECTATOR && isGone(ctx, p) && !holdsChair(ctx, p) && !holdsDarts(ctx, p)) dropGuest(ctx, p.identity);
  if (game.state === GAME_PLAYING) {
    const silent = [...ctx.db.player.iter()].find((p) => p.seat !== SPECTATOR && ctx.timestamp.microsSinceUnixEpoch - p.lastSeen.microsSinceUnixEpoch > TIMEOUT_MICROS);
    if (silent) finishGame(ctx, silent.seat === 1 ? 2 : 1, 'timeout');
    else if (game.shotRunning) {
      // the shooter is here but never says that his shot is over: after 3 minutes he has lost (the one who is up is the shooter)
      const shot = ctx.db.shot.seq.find(game.shotSeq);
      if (shot && ctx.timestamp.microsSinceUnixEpoch - shot.startedAt.microsSinceUnixEpoch > SHOT_LIMIT_MICROS) finishGame(ctx, game.turnSeat === 1 ? 2 : 1, 'slow');
    } else {
      // the one who is up does not shoot: after 3 minutes he has lost
      const turn = ctx.db.turn.id.find(1);
      if (turn && ctx.timestamp.microsSinceUnixEpoch - turn.startedAt.microsSinceUnixEpoch > TURN_LIMIT_MICROS) finishGame(ctx, game.turnSeat === 1 ? 2 : 1, 'idle');
    }
    return;
  }
  tidyTable(ctx);
}
export const check_timeouts = spacetimedb.reducer((ctx) => {
  if (!limited(ctx)) sweep(ctx);
});

/**
 * A player gets up from the table: a lost game while it runs, otherwise his seat is simply free. He is not seated again by himself
 * (he sits down with take_seat, or with a table bet).
 */
export const leave_table = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const game = theGame(ctx);
  if (player.seat === SPECTATOR) return;
  if (game.state === GAME_PLAYING) finishGame(ctx, player.seat === 1 ? 2 : 1, 'left');
  else {
    ctx.db.player.identity.update({ ...player, seat: SPECTATOR });
    fillEmptySeat(ctx); // (a bidder takes the free seat)
    tidyTable(ctx);
  }
});

/** A spectator takes a free seat at the table (the coin box), when nobody plays. */
export const take_seat = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  if (player.seat !== SPECTATOR) return;
  if (chessColor(ctx, ctx.sender)) throw new SenderError('you sit at the chess table');
  if (dartSeatOf(ctx, ctx.sender)) throw new SenderError('you stand at the dart machine');
  if (theGame(ctx).state === GAME_PLAYING) throw new SenderError('a game is running');
  const taken = new Set([...ctx.db.player.iter()].map((p) => p.seat));
  const seat = [1, 2].find((s) => !taken.has(s));
  if (seat === undefined) throw new SenderError('no free seat');
  ctx.db.player.identity.update({ ...player, seat });
  syncStaking(ctx);
});


/* ---- Chess --------------------------------------------------------------------------------------------------------- */

const theChess = (ctx: Ctx) =>
  ctx.db.chess.id.find(1) ??
  ctx.db.chess.insert({ id: 1, white: undefined, black: undefined, moves: '', state: CHESS_WAITING, winner: 0, reason: '', whiteMs: CHESS_CLOCK_MS, blackMs: CHESS_CLOCK_MS, turnStartedAt: ctx.timestamp, whiteAgain: false, blackAgain: false });

type ChessRow = ReturnType<typeof theChess>;

/** The colour of a guest at the chess table, or null. */
function chessColor(ctx: Ctx, identity: Ctx['sender']): 'w' | 'b' | null {
  const row = theChess(ctx);
  const id = identity.toHexString();
  return row.white?.toHexString() === id ? 'w' : row.black?.toHexString() === id ? 'b' : null;
}

/** A silent chess player keeps his chair for 10 s. */
const holdsChair = (ctx: Ctx, p: { identity: Ctx['sender']; lastSeen: { microsSinceUnixEpoch: bigint } }) =>
  chessColor(ctx, p.identity) !== null && ctx.timestamp.microsSinceUnixEpoch - p.lastSeen.microsSinceUnixEpoch <= TIMEOUT_MICROS;

const position = (row: ChessRow) => {
  const chess = new Chess();
  for (const uci of row.moves.split(' ').filter(Boolean)) chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return chess;
};

/** The time the side to move has left now (ms). */
const timeLeft = (ctx: Ctx, row: ChessRow, turn: 'w' | 'b') =>
  Math.max(0, (turn === 'w' ? row.whiteMs : row.blackMs) - Number((ctx.timestamp.microsSinceUnixEpoch - row.turnStartedAt.microsSinceUnixEpoch) / 1000n));

const endChess = (row: ChessRow, winner: number, reason: string): ChessRow => ({ ...row, state: CHESS_OVER, winner, reason, whiteAgain: false, blackAgain: false });

/** The time of the side to move has run out: it has lost (a draw against a bare king). */
function flagFall(row: ChessRow, chess: Chess): ChessRow {
  const winner = chess.turn() === 'w' ? 'b' : 'w';
  const bare = chess.board().flat().filter((p) => p?.color === winner).length === 1;
  const done = endChess(row, bare ? 0 : winner === 'w' ? 1 : 2, bare ? 'draw' : 'time');
  return chess.turn() === 'w' ? { ...done, whiteMs: 0 } : { ...done, blackMs: 0 };
}

function checkChess(ctx: Ctx) {
  const row = theChess(ctx);
  if (row.state !== CHESS_PLAYING) return;
  const chess = position(row);
  if (timeLeft(ctx, row, chess.turn()) === 0) ctx.db.chess.id.update(flagFall(row, chess));
}

/** A guest leaves his chair; a running game is won by the other one. */
function vacateChess(ctx: Ctx, identity: Ctx['sender'], reason: string) {
  const color = chessColor(ctx, identity);
  if (!color) return;
  let row = theChess(ctx);
  if (row.state === CHESS_PLAYING) {
    const turn = position(row).turn();
    const left = timeLeft(ctx, row, turn); // (the clocks stay as they stood)
    row = endChess(turn === 'w' ? { ...row, whiteMs: left } : { ...row, blackMs: left }, color === 'w' ? 2 : 1, reason);
  }
  ctx.db.chess.id.update(color === 'w' ? { ...row, white: undefined } : { ...row, black: undefined });
}

/** Both chairs are taken: a new game, white's clock runs. */
const newChess = (ctx: Ctx, row: ChessRow): ChessRow => ({ ...row, moves: '', state: CHESS_PLAYING, winner: 0, reason: '', whiteMs: CHESS_CLOCK_MS, blackMs: CHESS_CLOCK_MS, turnStartedAt: ctx.timestamp, whiteAgain: false, blackAgain: false });

/** Sit down on a free chair (white first). Whoever plays billard cannot. */
export const chess_sit = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  if (player.seat !== SPECTATOR) throw new SenderError('get up from the billard table first');
  if (chessColor(ctx, ctx.sender)) return;
  const row = theChess(ctx);
  if (row.white && row.black) throw new SenderError('the place is taken');
  ctx.db.bid.bidder.delete(ctx.sender);
  freePlace(ctx, ctx.sender);
  freeMic(ctx, ctx.sender);
  const piano = thePiano(ctx);
  if (piano.sitter && piano.sitter.toHexString() === ctx.sender.toHexString()) freePiano(ctx);
  freeDrums(ctx, ctx.sender);
  freeBass(ctx, ctx.sender);
  const seated = row.white ? { ...row, black: ctx.sender } : { ...row, white: ctx.sender };
  ctx.db.chess.id.update(seated.white && seated.black ? newChess(ctx, seated) : { ...seated, state: CHESS_WAITING });
});

export const chess_leave = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  vacateChess(ctx, ctx.sender, 'left');
});

/** A move of the one who is up; the rules are checked here. */
export const chess_move = spacetimedb.reducer({ from: t.string(), to: t.string(), promotion: t.string() }, (ctx, { from, to, promotion }) => {
  if (limited(ctx)) return;
  const row = theChess(ctx);
  if (row.state !== CHESS_PLAYING) throw new SenderError('no game');
  const chess = position(row);
  const turn = chess.turn();
  if (chessColor(ctx, ctx.sender) !== turn) throw new SenderError('not your turn');
  const left = timeLeft(ctx, row, turn);
  if (left === 0) {
    ctx.db.chess.id.update(flagFall(row, chess));
    return;
  }
  try {
    chess.move({ from, to, promotion: promotion || undefined });
  } catch {
    throw new SenderError('illegal move');
  }
  const uci = from + to + (chess.history({ verbose: true }).at(-1)?.promotion ?? '');
  // (the replay above has the whole history, so repetitions count)
  let next: ChessRow = { ...row, moves: row.moves ? `${row.moves} ${uci}` : uci, turnStartedAt: ctx.timestamp };
  next = turn === 'w' ? { ...next, whiteMs: left } : { ...next, blackMs: left };
  if (chess.isCheckmate()) next = endChess(next, turn === 'w' ? 1 : 2, 'mate');
  else if (chess.isStalemate()) next = endChess(next, 0, 'stalemate');
  else if (chess.isDraw()) next = endChess(next, 0, 'draw');
  ctx.db.chess.id.update(next);
});

/** After a game: both ask for the next one; the loser gets white, after a draw the colours change. */
export const chess_again = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const color = chessColor(ctx, ctx.sender);
  let row = theChess(ctx);
  if (!color || row.state !== CHESS_OVER || !row.white || !row.black) return;
  row = color === 'w' ? { ...row, whiteAgain: true } : { ...row, blackAgain: true };
  if (row.whiteAgain && row.blackAgain) row = newChess(ctx, row.winner === 2 ? row : { ...row, white: row.black, black: row.white });
  ctx.db.chess.id.update(row);
});


/* ---- Darts (see _docs/dart.md) ------------------------------------------------------------------------------------- */

const theDart = (ctx: Ctx) =>
  ctx.db.dart.id.find(1) ??
  ctx.db.dart.insert({ id: 1, state: DART_WAITING, turnSeat: 0, turnNo: 0, thrown: 0, turnPoints: 0, round: 0, starter: 0, stake: 0, pot: 0, winners: '', turnStartedAt: ctx.timestamp });

type DartRow = ReturnType<typeof theDart>;

const dartSeats = (ctx: Ctx) => [...ctx.db.dartSeat.iter()].sort((a, b) => a.seat - b.seat);
const dartSeatOf = (ctx: Ctx, identity: Ctx['sender']) => dartSeats(ctx).find((r) => r.guest.toHexString() === identity.toHexString()) ?? null;

/** A silent dart player keeps his place for 10 s (he may come back). */
const holdsDarts = (ctx: Ctx, p: { identity: Ctx['sender']; lastSeen: { microsSinceUnixEpoch: bigint } }) =>
  dartSeatOf(ctx, p.identity) !== null && ctx.timestamp.microsSinceUnixEpoch - p.lastSeen.microsSinceUnixEpoch <= TIMEOUT_MICROS;

function unreadyDarts(ctx: Ctx) {
  for (const r of dartSeats(ctx)) if (r.ready) ctx.db.dartSeat.seat.update({ ...r, ready: false });
}

/** No game runs: two or more at the machine open the stake window, otherwise it waits (one practises). */
function syncDartStaking(ctx: Ctx) {
  const dart = theDart(ctx);
  if (dart.state === DART_PLAYING) return;
  const state = dartSeats(ctx).length < 2 ? DART_WAITING : DART_STAKING;
  if (state !== dart.state) ctx.db.dart.id.update({ ...dart, state });
  unreadyDarts(ctx); // (who comes or goes changes the pot: everybody says Ready again)
}

/** The game is over: the winners share the pot, everybody stays and the stake is set again. */
function endDarts(ctx: Ctx, winners: ReturnType<typeof dartSeats>) {
  const dart = theDart(ctx);
  const names: string[] = [];
  for (const w of winners) {
    changeMoney(ctx, w.guest, Math.floor(dart.pot / winners.length));
    names.push(ctx.db.player.identity.find(w.guest)?.name ?? '');
  }
  ctx.db.dart.id.update({ ...dart, state: DART_WAITING, turnSeat: 0, thrown: 0, turnPoints: 0, pot: 0, winners: names.join(' & ') });
  for (const r of dartSeats(ctx)) ctx.db.dartSeat.seat.update({ ...r, ready: false, playing: false, missed: 0 });
  syncDartStaking(ctx);
}

/** The turn of `dart.turnSeat` is over: the next one in the game is up; after the last round the smallest rest wins. */
function nextDartTurn(ctx: Ctx) {
  const dart = theDart(ctx);
  const playing = dartSeats(ctx).filter((r) => r.playing);
  if (playing.length < 2) return endDarts(ctx, playing);
  const order = (seat: number) => (seat - dart.starter + DART_SEATS.length) % DART_SEATS.length;
  const after = playing.filter((r) => order(r.seat) > order(dart.turnSeat)).sort((a, b) => order(a.seat) - order(b.seat))[0];
  const next = after ?? [...playing].sort((a, b) => order(a.seat) - order(b.seat))[0];
  const round = after ? dart.round : dart.round + 1;
  if (round > DART_ROUNDS) {
    const best = Math.min(...playing.map((r) => r.rest));
    return endDarts(ctx, playing.filter((r) => r.rest === best));
  }
  ctx.db.dart.id.update({ ...dart, turnSeat: next.seat, turnNo: dart.turnNo + 1, thrown: 0, turnPoints: 0, round, turnStartedAt: ctx.timestamp });
}

/** A guest leaves the machine: free before a game; in a running one he is out and his stake stays in the pot. */
function leaveDarts(ctx: Ctx, identity: Ctx['sender']) {
  const row = dartSeatOf(ctx, identity);
  if (!row) return;
  ctx.db.dartSeat.seat.delete(row.seat);
  if (!dartSeats(ctx).length) for (const pin of [...ctx.db.dartPin.iter()]) ctx.db.dartPin.id.delete(pin.id); // (the board is empty for the next one)
  const dart = theDart(ctx);
  if (dart.state !== DART_PLAYING) return syncDartStaking(ctx);
  const playing = dartSeats(ctx).filter((r) => r.playing);
  if (playing.length < 2) endDarts(ctx, playing);
  else if (row.playing && row.seat === dart.turnSeat) nextDartTurn(ctx);
}

/** Silent for 10 s: gone from the machine. A turn that takes a minute is over; twice in a row puts the player out. */
function checkDarts(ctx: Ctx) {
  for (const row of dartSeats(ctx)) {
    const player = ctx.db.player.identity.find(row.guest);
    if (!player || ctx.timestamp.microsSinceUnixEpoch - player.lastSeen.microsSinceUnixEpoch > TIMEOUT_MICROS) leaveDarts(ctx, row.guest);
  }
  const dart = theDart(ctx);
  if (dart.state !== DART_PLAYING || ctx.timestamp.microsSinceUnixEpoch - dart.turnStartedAt.microsSinceUnixEpoch <= DART_TURN_MICROS) return;
  const row = ctx.db.dartSeat.seat.find(dart.turnSeat);
  if (row) ctx.db.dartSeat.seat.update({ ...row, missed: row.missed + 1, playing: row.missed + 1 < DART_MISSED_OUT });
  nextDartTurn(ctx);
}

/** Step up to the machine: the lowest free seat. */
export const dart_sit = spacetimedb.reducer((ctx) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  if (dartSeatOf(ctx, ctx.sender)) return;
  if (player.seat !== SPECTATOR) throw new SenderError('you sit at the billiard table');
  if (chessColor(ctx, ctx.sender)) throw new SenderError('you sit at the chess table');
  const taken = new Set(dartSeats(ctx).map((r) => r.seat));
  const seat = DART_SEATS.find((n) => !taken.has(n));
  if (seat === undefined) throw new SenderError('the dart machine is full');
  ctx.db.dartSeat.insert({ seat, guest: ctx.sender, rest: DART_POINTS, amount: Math.min(MIN_STAKE, player.money), ready: false, missed: 0, playing: false });
  syncDartStaking(ctx);
});

export const dart_leave = spacetimedb.reducer((ctx) => {
  if (!limited(ctx)) leaveDarts(ctx, ctx.sender);
});

/** The own offer; the stake is the smallest of all. */
export const dart_stake = spacetimedb.reducer({ amount: t.u32() }, (ctx, { amount }) => {
  if (limited(ctx)) return;
  const player = me(ctx);
  const row = dartSeatOf(ctx, ctx.sender);
  if (theDart(ctx).state !== DART_STAKING || !row) throw new SenderError('no stake window open for you');
  if (!validAmount(amount, player.money)) throw new SenderError(`a stake is a multiple of ${STAKE_STEP}, at least ${MIN_STAKE}, at most your money`);
  if (amount === row.amount) return;
  const agreed = () => Math.min(...dartSeats(ctx).map((r) => r.amount));
  const before = agreed();
  ctx.db.dartSeat.seat.update({ ...row, amount, ready: false });
  if (agreed() < before) unreadyDarts(ctx); // (a stake that falls is not what the others saw)
});

/** Ready: when all at the machine are, the game begins and the stakes are taken. */
export const dart_ready = spacetimedb.reducer({ ready: t.bool() }, (ctx, { ready }) => {
  if (limited(ctx)) return;
  const row = dartSeatOf(ctx, ctx.sender);
  const dart = theDart(ctx);
  if (dart.state !== DART_STAKING || !row) throw new SenderError('no stake window open for you');
  ctx.db.dartSeat.seat.update({ ...row, ready });
  const rows = dartSeats(ctx);
  if (rows.length < 2 || !rows.every((r) => r.ready)) return;
  const money = (r: (typeof rows)[number]) => ctx.db.player.identity.find(r.guest)?.money ?? 0;
  const stake = Math.min(...rows.map((r) => Math.min(r.amount, money(r))));
  for (const r of rows) {
    changeMoney(ctx, r.guest, -stake);
    ctx.db.dartSeat.seat.update({ ...r, rest: DART_POINTS, ready: false, missed: 0, playing: true });
  }
  // the seat after the one who began the last game begins
  const starter = (rows.find((r) => r.seat > dart.starter) ?? rows[0]).seat;
  ctx.db.dart.id.update({ ...dart, state: DART_PLAYING, turnSeat: starter, turnNo: dart.turnNo + 1, thrown: 0, turnPoints: 0, round: 1, starter, stake, pot: stake * rows.length, winners: '', turnStartedAt: ctx.timestamp });
});

/**
 * A dart: where it went, as the thrower's browser worked it out. Alone at the machine it is practice (only shown to the
 * others); in a game only who is up may throw, and the points are counted here.
 */
export const dart_throw = spacetimedb.reducer(
  { turnNo: t.u32(), x: t.number(), y: t.number(), z: t.number(), material: t.string(), points: t.u8(), label: t.string() },
  (ctx, { turnNo, x, y, z, material, points, label }) => {
    if (limited(ctx)) return;
    me(ctx);
    const row = dartSeatOf(ctx, ctx.sender);
    if (!row) throw new SenderError('you do not stand at the dart machine');
    const dart = theDart(ctx);
    if (dart.state === DART_STAKING) throw new SenderError('set the stake first');
    const value = Number(label.replace(/^[DT]/, '')) * (label.startsWith('D') ? 2 : label.startsWith('T') ? 3 : 1);
    if (!sane(x, y, z) || !DART_MATERIALS.includes(material) || !DART_LABEL.test(label) || value !== points || (material !== 'board' && points !== 0)) throw new SenderError('bad throw');
    const playing = dart.state === DART_PLAYING;
    if (playing && (row.seat !== dart.turnSeat || turnNo !== dart.turnNo || dart.thrown >= DART_PER_TURN)) throw new SenderError('not your turn');
    for (const pin of [...ctx.db.dartPin.iter()]) if (pin.turnNo !== turnNo || pin.seat !== row.seat) ctx.db.dartPin.id.delete(pin.id);
    if (!playing && [...ctx.db.dartPin.iter()].length >= DART_PER_TURN) for (const pin of [...ctx.db.dartPin.iter()]) ctx.db.dartPin.id.delete(pin.id);
    ctx.db.dartPin.insert({ id: 0n, turnNo, seat: row.seat, x, y, z, material, points, label });
    if (!playing) return;

    const turnPoints = dart.turnPoints + points;
    const thrown = dart.thrown + 1;
    ctx.db.dartSeat.seat.update({ ...row, missed: 0 });
    ctx.db.dart.id.update({ ...dart, thrown, turnPoints });
    if (turnPoints > row.rest) return nextDartTurn(ctx); // bust: the whole turn does not count
    if (turnPoints === row.rest) {
      ctx.db.dartSeat.seat.update({ ...row, rest: 0, missed: 0 });
      return endDarts(ctx, [row]);
    }
    if (thrown === DART_PER_TURN) {
      ctx.db.dartSeat.seat.update({ ...row, rest: row.rest - turnPoints, missed: 0 });
      nextDartTurn(ctx);
    }
  }
);
