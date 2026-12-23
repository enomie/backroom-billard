/** The − / + buttons at an instrument: by how many octaves a MIDI keyboard is shifted there, and what its last key played. */
import { t, onLanguageChange } from "./i18n/index.js";
import { startMidi, setOctaveProfile, stepOctave, getOctave, noteName, needsClick } from "./beat-studio/midiin.js";

const DEFAULT_OCTAVE = { bass: 0, piano: 0, drums: 0 };

export function createMidiOctave() {
  const dock = document.getElementById("midi-octave");
  const label = document.getElementById("midi-octave-label");
  let kind = null; // the instrument I sit at
  let devices = []; // names of the connected keyboards
  let last = null; // { note, result } of the last key

  function render() {
    dock.hidden = !kind || !devices.length;
    if (dock.hidden) return;
    const shift = getOctave();
    const parts = [devices.join(", "), t("midi.octave", { shift: shift > 0 ? `+${shift}` : shift })];
    if (needsClick()) parts.push(t("midi.click"));
    else if (last) parts.push(`${noteName(last.key)} → ${t(`midi.${last.result}`, { note: noteName(last.note) })}`);
    label.textContent = parts.join(" · ");
  }

  function step(by) {
    if (!kind) return;
    stepOctave(by);
    last = null;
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
      if (kind) setOctaveProfile(kind, DEFAULT_OCTAVE[kind]);
      last = null;
      render();
      // the browser asks for MIDI only now, not on page load (asked once, a refusal again at the next seat)
      if (kind) startMidi((next) => {
        devices = next;
        render();
      });
    },
    /** Show what a key played: result "played", "low", "high" or "none". */
    show({ key, note }, result) {
      last = { key, note, result };
      render();
    },
  };
}
