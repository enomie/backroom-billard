/** The quiet sounds of a dart arriving: a dull thud in the board, a tock in wood, a clink on metal, a tick on the floor. */
import { getAudioContext, playBuffer } from "./audio.js";
import { bandpass, finish } from "./synth-utils.js";
import { DART_GAIN } from "./dart-constants.js";

/** Damped partials [Hz, amplitude, decay s] and a short noise click [Hz, amplitude, decay s]. */
const SOUNDS = {
  board: { modes: [[120, 1, 0.03], [260, 0.5, 0.02]], click: [900, 0.5, 0.006] },
  wood: { modes: [[420, 1, 0.018], [1100, 0.4, 0.008]], click: [1800, 0.5, 0.003] },
  metal: { modes: [[2350, 1, 0.09], [3720, 0.6, 0.06], [5200, 0.3, 0.035]], click: [4000, 0.4, 0.002] },
  floor: { modes: [[1500, 0.6, 0.02], [3100, 0.4, 0.012]], click: [700, 0.6, 0.008] },
};

const buffers = new Map();
function buffer(audio, name) {
  if (!buffers.has(name)) {
    const { modes, click } = SOUNDS[name];
    const rate = audio.sampleRate;
    const out = new Float32Array(Math.floor(0.3 * rate));
    const filter = bandpass(rate, 0.8);
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      let v = filter(Math.random() * 2 - 1, click[0]) * click[1] * Math.exp(-t / click[2]);
      for (const [f, a, tau] of modes) v += a * Math.sin(2 * Math.PI * f * t) * Math.exp(-t / tau);
      out[i] = v;
    }
    const made = audio.createBuffer(1, out.length, rate);
    made.copyToChannel(finish(out, rate, 0.9, 0.0004), 0);
    buffers.set(name, made);
  }
  return buffers.get(name);
}

/** @param {"board"|"wood"|"metal"|"floor"} name @param {[number, number, number]} position */
export function playDartSound(name, position) {
  const audio = getAudioContext();
  if (audio) playBuffer(buffer(audio, name), { gain: DART_GAIN[name], rate: 0.95 + Math.random() * 0.1, position });
}
