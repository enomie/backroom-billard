/** The double bass's sound: "Kontrabass (pizzicato)" of Beat Studio, played from its place in the room. See _docs/instruments.md. */
import { createInstrument, presetParams } from "./synth-engine.js";
import { BASS_GAIN } from "./bass-constants.js";

/** @param {[number, number, number]} position — where the sound comes from */
export function createBassSound(position) {
  return createInstrument(presetParams("kontrabass"), position, BASS_GAIN);
}
