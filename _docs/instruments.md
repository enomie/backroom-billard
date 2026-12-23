# Instrumente: Flügel, Jazz-Schlagzeug, Kontrabass, USB-MIDI

> **Status: umgesetzt.** USB-MIDI ist mit simulierten Nachrichten geprüft, nicht mit einem echten Gerät. Das Zusammenspiel im Mehrspieler ist nur auf der Datenbank-Seite geprüft (zwei Test-Clients), noch nicht im Browser.

## Klang: der Synth von Beat Studio

Flügel, Schlagzeug und Kontrabass werden vom Synth aus **Beat Studio** (eigenes Projekt, Ordner `../beat-studio-v5`) gespielt. Ein Klang ist dort nur ein Satz von Reglerwerten (Preset).

- `src/beat-studio/` ist eine **Kopie** (Synth, Presets, Drumkits, MIDI-Eingang). **Nicht hier ändern:** in Beat Studio ändern, dann `npm run sync:synth`.
- `src/synth-engine.js`: ein Audio-Worklet je Klang, an seinem Ort im Raum (Richtung und Entfernung folgen der Kamera). Der Ton geht erst nach dem Startscreen (Klick des Browsers).
- **Flügel:** Preset „Grand piano“ (`piano-sound.js`), Lautstärke `PIANO_GAIN`.
- **Aussehen des Schlagzeugs** (`drum-model.js`): Kessel in türkisem Metallic-Chrom mit Flitter, bespielte cremeweiße Felle („Bad Habits“ vorne auf der Bassdrum), flache schwarze Holzreifen mit türkiser Einlage und Spannklauen an der Bassdrum, sonst Spannreifen, Spannschrauben und Böckchen, Snare-Hebel, gerillte Becken mit Kuppe.
- **Schlagzeug:** Kit „Jazz“ (`drums-sound.js`) mit dessen Lautstärken und Stereoplätzen, Lautstärke `DRUMS_GAIN`.
- **Kontrabass:** Preset „Kontrabass (pizzicato)“ (`bass-sound.js`), Lautstärke `BASS_GAIN`.

## Jazz-Schlagzeug

Links neben dem Flügel (`src/drums.js`, Maße in `drums-constants.js`): Bassdrum, Snare, Hi-Hat, zwei Toms, Ride, Splash, Holzhocker mit grünem Ledersitz und ein kleiner runder Holztisch (dasselbe Modell wie beim Bass, `instrument-furniture.js`) für Glas und Zigaretten, darauf eine Kerze.

- **Hinsetzen:** freie Kamera nah daran, `F` oder der Knopf; `⌫` steht auf.
- **Spielen:** Trommeln anklicken (Mitte lauter, Rand leiser) oder antippen; Computertastatur: `Leertaste` Bassdrum, `S` Snare, `D` Hi-Hat, `H` offene Hi-Hat, `A` Hi-Hat-Pedal, `F`/`G` Toms, `J` Ride, `K` Splash, `L` Besen. Getroffene Teile wippen.
- **Mehrspieler:** Es sitzt nur einer am Schlagzeug, und alle hören ihn und sehen die Teile wippen. So können ein Pianist und ein Drummer zusammen spielen (Regeln in [`multiplayer.md`](multiplayer.md)).

## Kontrabass

Rechts neben dem Flügel (`src/bass.js`, Maße in `bass-constants.js`): Kontrabass (`bass-body.js`: gewölbte Decke mit Sunburst-Lack, Ecken, Randeinlage und f-Löchern, geflammter Ahorn an Zargen, Boden und Hals) auf seinem Stachel (mit Steg: zwei Füße, Herz und Augen, gewölbte Oberkante, auf der die Saiten liegen), Barhocker dahinter und vorne links ein Beistelltisch, dessen Kerze den Bass beleuchtet. Klang: Preset „Kontrabass (pizzicato)“ (`bass-sound.js`).

- **Hinsetzen:** wie am Schlagzeug (`F`, `⌫`). Der Hocker steht hinter dem Bass, der Kopf ist oben rechts neben dem Hals (aus Spielersicht) und schaut am Griffbrett entlang nach unten.
- **Spielen:** je Saite eine Tastenreihe, jede Taste ein Halbton höher: `Z X C …` E-Saite, `A S D …` A-Saite, `Q W E …` D-Saite, `1 2 3 …` G-Saite. Oder die Saiten anklicken: in der unteren Hälfte (Zupfen) klingt die leere Saite, in der oberen wird es vom Sattel abwärts höher (bis zur Oktave). Halten = klingt, Loslassen = gedämpft. Die Saite schwingt.
- **USB-MIDI:** wer am Bass sitzt, spielt ihn (jede Taste klingt, auch unter E1 und über G4). verstellbar mit − und +.
- **Mehrspieler:** wie am Flügel (Tabelle `bass`, `sit_bass`, `leave_bass`).

## USB-MIDI

- **Nur am Sitzplatz:** MIDI spielt genau das Instrument, an dem man sitzt, sonst nichts.
- **Oktave:** oben erscheinen − und + mit dem zuletzt gespielten Ton; die Einstellung wird je Instrument gespeichert (`midi-octave.js`, angewandt in `beat-studio/midiin.js`; Schlagzeug-Pads auf Kanal 10 bleiben unverschoben; nur das Fenster im Vordergrund spielt; Start: 0; das Feld zeigt Gerät, gedrückte Taste → Ton).

Alle angeschlossenen Geräte verbinden sich **von selbst**, auch wenn man sie später einsteckt. Es gibt nichts auszuwählen.

- **Browser:** Chrome, Edge oder Firefox (Safari kann kein Web MIDI). Nur über `https://` oder `localhost`. Erst beim ersten Hinsetzen an ein Instrument (nicht schon beim Laden) fragt der Browser um Erlaubnis; „Zulassen“, er merkt es sich. Wurde abgelehnt: Schloss-Symbol neben der Adresse, MIDI wieder erlauben.
- **Am Flügel** spielt das Keyboard den Flügel: Anschlagstärke und Haltepedal (CC 64) wirken; Töne außerhalb A0 bis C8 gibt es nicht.
- **Am Schlagzeug** spielt es das Schlagzeug nach der General-MIDI-Belegung (36 Bassdrum, 38 Snare, 42 Hi-Hat, 46 offene Hi-Hat, 44 Pedal, 41/43/45 tiefes Tom, 47/48/50 hohes Tom, 49/55/57 Splash, 51/59 Ride, 39 Besen).
- **Mehrspieler:** Nur wer am Instrument sitzt, spielt es. Die anderen hören Anschlagstärke und Haltepedal mit.

In Beat Studio funktioniert USB-MIDI ebenfalls, siehe dort `docs/MIDI.md`.
