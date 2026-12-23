/**
 * Instruments played by the synth of Beat Studio (src/beat-studio/, see _docs/instruments.md). A sound is only the
 * control values of a preset. One audio-thread node per sound, placed in the room.
 */
import workletUrl from "./beat-studio/synth2/worklet.js?worker&url";
import { DEFAULTS } from "./beat-studio/synth2/params.js";
import { SYNTH_PRESETS } from "./beat-studio/audio/presets.js";
import { getAudioContext, createSoundPanner, getMasterNode, onAudioUnlock } from "./audio.js";

let loading = null;
let loaded = false;
let nextId = 1;

function load() {
  const audio = getAudioContext();
  if (!audio?.audioWorklet) return null;
  return (loading ??= audio.audioWorklet.addModule(workletUrl).then(
    () => (loaded = true),
    (error) => console.error("[Backroom Billard] synth failed to load:", error)
  ));
}
onAudioUnlock(load);

/** The control values of a preset of Beat Studio. */
export function presetParams(id) {
  const preset = SYNTH_PRESETS.find((p) => p.id === id);
  if (!preset) throw new Error(`Unknown preset: ${id}`);
  return { ...DEFAULTS, ...preset.values };
}

/**
 * @param {object} params — all control values of the sound
 * @param {[number, number, number]} position — where the sound comes from
 * @param {number} gain — level in the room
 */
export function createInstrument(params, position, gain) {
  let node = null;

  function ready() {
    if (node) return true;
    const audio = getAudioContext();
    const master = getMasterNode();
    if (!audio || !master || !loaded) {
      load();
      return false;
    }
    node = new AudioWorkletNode(audio, "synth2", { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { params, bpm: 100 } });
    const level = audio.createGain();
    level.gain.value = gain;
    const limiter = audio.createDynamicsCompressor(); // many notes at once stay clean
    limiter.threshold.value = -12;
    limiter.ratio.value = 8;
    const panner = createSoundPanner(audio, position);
    node.connect(level).connect(limiter).connect(panner).connect(master);
    return true;
  }

  return {
    /** Start a note (velocity 0…1). Returns an id for noteOff, −1 if there is no sound yet. */
    noteOn(note, velocity) {
      if (!ready()) return -1;
      const id = nextId++;
      node.port.postMessage({ type: "on", note, velocity, id });
      return id;
    },
    noteOff(id) {
      node?.port.postMessage({ type: "off", id });
    },
    /** Damp everything that still rings. */
    stop() {
      node?.port.postMessage({ type: "stop" });
    },
    /** A note that rings by itself (drums). */
    hit(note, velocity) {
      this.noteOff(this.noteOn(note, velocity));
    },
  };
}
