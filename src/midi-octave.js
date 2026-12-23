/** The − / + buttons at an instrument: by how many octaves a MIDI keyboard is shifted there, and what its last key played. */
import { t, onLanguageChange } from "./i18n/index.js";

const STORAGE_KEY = "backroom-midi-octave";
const DEFAULT_SHIFT = { bass: -2, piano: 0, drums: 0 };
const MAX_SHIFT = 4;
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function createMidiOctave() {
  const dock = document.getElementById("midi-octave");
  const label = document.getElementById("midi-octave-label");
  const shifts = { ...DEFAULT_SHIFT };
  try {
    Object.assign(shifts, JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    // no storage or a broken value: the defaults
  }
  let kind = null; // the instrument I sit at
  let connected = false;
  let last = null; // { note, result } of the last key

  function render() {
    dock.hidden = !kind || !connected;
    if (dock.hidden) return;
    const shift = shifts[kind];
    const parts = [t("midi.octave", { shift: shift > 0 ? `+${shift}` : shift })];
    if (last) {
      const name = `${NAMES[((last.note % 12) + 12) % 12]}${Math.floor(last.note / 12) - 1}`;
      parts.push(t(`midi.${last.result}`, { note: name }));
    }
    label.textContent = parts.join(" · ");
  }

  function step(by) {
    if (!kind) return;
    shifts[kind] = Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, shifts[kind] + by));
    last = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(shifts));
    } catch {
      // not remembered
    }
    render();
  }

  for (const [id, by] of [["midi-octave-down", -1], ["midi-octave-up", 1]]) {
    const button = document.getElementById(id);
    button.addEventListener("mousedown", (e) => e.preventDefault()); // no focus: Space and the other keys stay with the instrument
    button.addEventListener("click", () => step(by));
  }
  onLanguageChange(render);

  return {
    /** Which instrument I sit at ("bass", "piano", "drums" or null); called every frame. */
    setInstrument(next) {
      if (next === kind) return;
      kind = next;
      last = null;
      render();
    },
    setConnected(next) {
      connected = next;
      render();
    },
    /** The note a MIDI key stands for at this instrument. */
    shift: (note) => note + 12 * shifts[kind],
    /** Show what a key played: result "played", "low", "high" or "none". */
    show(note, result) {
      last = { note, result };
      render();
    },
  };
}
