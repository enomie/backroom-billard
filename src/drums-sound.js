/** The drum kit's sounds: the "Jazz" kit of Beat Studio with its levels and stereo places. See _docs/instruments.md. */
import { KITS } from "./beat-studio/kits.js";
import { createInstrument, presetParams } from "./synth-engine.js";
import { DRUMS_GAIN } from "./drums-constants.js";

/** @param {[number, number, number]} position — where the sound comes from */
export function createDrumsSound(position) {
  const sounds = new Map(); // role → { instrument, note }
  for (const [id, role, volume, pan] of KITS.find((kit) => kit.id === "jazz").parts) {
    const params = presetParams(`drum-${id}`);
    // the kit's volume and place, as Beat Studio applies them (js/patterns.js)
    const loud = params.volume * volume;
    params.volume = Math.min(2, loud);
    params.outLevel = Math.min(4, params.outLevel * Math.max(1, loud / 2));
    params.pan = pan;
    sounds.set(role, { instrument: createInstrument(params, position, DRUMS_GAIN), note: params.rootNote });
  }
  return {
    /** @param {string} role — kick, snare, hat, … @param {number} velocity — 0…1 */
    hit(role, velocity) {
      // closing the hi-hat (stick or pedal) ends the open one
      if (role === "hat" || role === "pedalhat") sounds.get("open").instrument.stop();
      const sound = sounds.get(role);
      sound?.instrument.hit(sound.note, velocity);
    },
  };
}
