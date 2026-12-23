/** The piano's sound: the "Grand piano" of Beat Studio, played from the piano's place in the room. See _docs/instruments.md. */
import { createInstrument, presetParams } from "./synth-engine.js";
import { PIANO_GAIN } from "./piano-constants.js";

/** @param {[number, number, number]} position — where the sound comes from */
export function createPianoSound(position) {
  return createInstrument(presetParams("grand"), position, PIANO_GAIN);
}
