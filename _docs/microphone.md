# Mikrofonplatz für die Sängerin (Planung)

> **Status: Schritte 1 bis 3 umgesetzt** (noch ohne Ton) (das Mikrofon steht im Raum, `src/mic.js`, Maße in `src/mic-constants.js`; der Datenbank-Teil ist geprüft und auf Maincloud veröffentlicht); alles andere ist geplant. Ziel: gleich die vollständige Fassung, kein Wegwerf-Test.

Vor dem Flügel steht ein Mikrofon. Wer sich daran stellt, wird **live** von allen im Multiplayer-Raum gehört, mit dem Ton **vom Mikrofon aus** (Richtung und Entfernung folgen der Kamera). Der Ton läuft per **WebRTC** über einen externen **Relay-Server (TURN)**; SpacetimeDB vermittelt nur.

## 1. Standplatz

Raumkoordinaten (Tisch = 0, der Flügel steht bei x 0 / z −10,9, um 45° gedreht, der Pianist sitzt bei etwa x 1,1 / z −9,8):

| Was | Wert |
|-----|------|
| Mikrofonfuß | **x −0,8 / z −8,95** (vor der geraden Bassseite, etwa 1,3 m Abstand zum Flügel) |
| Sängerin | x −0,8 / z −9,4, Blick zum Billardtisch (+z) |
| Augenhöhe | 1,66 m |
| Beistelltisch | rechts von ihr, für Glas und Zigaretten |

Dort stehen keine Sessel, kein Schlagzeug, kein Bass, und die Tanzfläche endet weit davor (z −7,2). Die Sängerin und der Pianist sehen sich (etwa 2 m Abstand). Die Werte sind gerechnet und werden im Spiel nachjustiert.

## 2. Aussehen

Vorbild ist ein verchromtes **Vintage-Standmikrofon** (gerippter, abgerundeter Korb), ohne Markenzeichen.

| Teil | Maße (m) |
|------|----------|
| Runde Fußplatte | Radius 0,19, Höhe 0,015 |
| Sockel mit Schraubenring | Radius 0,06, Höhe 0,07 |
| Rohr unten / oben | Radius 0,012 / 0,008, Gesamthöhe bis 1,40 |
| Griffmuffe in der Mitte | Radius 0,018, Länge 0,11 |
| Gelenk und Gabel | bis 1,47 |
| Mikrofonkopf | 0,08 × 0,12 × 0,07, waagrechte Rippen, leicht zur Sängerin geneigt, Mitte bei 1,53 |

Chrom wie bei den anderen Metallteilen (`METAL_REFLECTION_INTENSITY`), Licht der Wandleuchten über `receiveWallLampsDeep`. Damit man das Chrom in der dunklen Ecke sieht, reicht vermutlich die Kerze auf dem Flügel nicht; im Bild prüfen. Solange gesungen wird, leuchtet ein kleiner **roter Punkt** am Sockel (noch nicht gebaut).

## 3. Bedienung

- **Hinstellen:** freie Kamera näher als 0,9 m → Knopf **Singen (F)**. Das Mikrofon wird vor dem Flügel geprüft, weil dessen Reichweite (2,5 m) den Platz einschließt.
- Die Kamera fliegt auf den Standplatz; Kopf drehen wie auf einem Sessel. **⌫** verlässt ihn.
- Der Browser fragt **erst jetzt** nach dem Mikrofon. Abgelehnt oder kein Gerät: Meldung, Platz wird wieder frei.
- Beim ersten Mal der Hinweis: **Kopfhörer aufsetzen** und „Alle im Raum hören dich“.
- Am Platz: Pegelanzeige, Knopf **Stumm** (auch Taste `M`), Gerätewahl, falls mehrere Mikrofone da sind.
- **Zuhörer:** Knopf im Einstellungs-Panel „Stimme“ mit Lautstärke und Stumm, gemerkt im Browser.
- Nur eine Person; belegt: „Mikrofon besetzt (Anna)“. Wer am Billardtisch dran ist, kann nicht hin und muss weg, wenn der Zug beginnt (wie beim Flügel).
- Die Sängerin hört sich **nicht** über den Raum.
- Solange gesungen wird, ist das Radio bei allen leiser.
- Einzelspieler: Das Mikrofon steht da, man kann nicht singen.

## 4. Datenbank-Modul (`spacetime/src/index.ts`)

| Neu | Inhalt |
|-----|--------|
| Tabelle `mic` (öffentlich, eine Zeile) | `sitter`, `session` (Zähler, steigt bei jedem Hinstellen), `muted` |
| Tabelle `rtcSignal` (**privat**) | `from`, `to`, `session`, `kind` (hello / offer / answer / ice), `data` |
| View auf `rtcSignal` | jeder sieht nur die Zeilen mit sich als Empfänger (SDP und ICE enthalten IP-Adressen) |
| `sit_mic`, `leave_mic`, `set_mic_muted` | wie beim Flügel; `sit_mic` gibt Sessel und Instrumente frei und umgekehrt |
| `send_signal` | nur zwischen Sängerin und einem Gast im Raum, nur zur laufenden `session`, `data` höchstens 16 kB |
| `ack_signal` | Empfänger löscht die verarbeitete Zeile |

`mic` wird wie die Instrumente freigegeben (`onDisconnect`, `dropGuest`, Zugbeginn). Beim Freiwerden werden alle Signale gelöscht. Die ICE-Kandidaten werden gebündelt (alle 200 ms), damit die Grenze von 100 Aufrufen je Sekunde hält. Der Client braucht für die neuen Tabellen ein eigenes Abo (wie bei `lights`).

## 5. Verbindungsaufbau

1. Zuhörer sieht `mic.sitter` und schickt `hello` mit der `session` (so geht es auch für später Dazugekommene und nach Neuladen).
2. Die Sängerin legt je Zuhörer eine `RTCPeerConnection` an und schickt `offer`; zurück kommt `answer`; beide tauschen `ice`.
3. Bricht eine Verbindung ab (`failed`, oder 5 s `disconnected`): Zuhörer schickt nach einer wachsenden Pause wieder `hello`.
4. Neue `session`, Platz frei oder Gast weg: alle zugehörigen Verbindungen schließen.

## 6. Client

| Datei | Inhalt |
|-------|--------|
| `src/mic-constants.js` | Maße, Standplatz, Pegel, Grenzen |
| `src/mic-model.js` | das Modell |
| `src/mic.js` | Platz, Nähe, roter Punkt |
| `src/voice.js` | Aufnahme und WebRTC (Sender und Empfänger) |
| `src/voice-audio.js` | Wiedergabe im Raum |

Dazu: `places.js` (`MIC_PLACE`), `billard.js` (Platz, Knopf, Tasten), `multiplayer.js` (Tabellen, Aufrufe), Einstellungs-Panel, `i18n` (alle Sprachen). Der Kopf der Sängerin braucht nichts Neues, er hängt an ihrer Kamera.

- **Aufnahme:** `getUserMedia` mit `echoCancellation`, `noiseSuppression`, `autoGainControl` **aus**, mono. Opus auf etwa 64 kbit/s, `contentHint = "music"`.
- **Wiedergabe:** Strom → `MediaStreamAudioSourceNode` → Regler → Begrenzer → Panner am Mikrofonkopf → Master. Lautstärkekurve wie beim Flügel. In Chrome den Strom zusätzlich an ein stummes `<audio>` hängen und prüfen, ob es nötig ist.
- **Ende:** Beim Verlassen die Aufnahme wirklich stoppen (`track.stop()`), sonst bleibt das Mikrofon offen.

## 7. Gleichlauf mit den Instrumenten

Die Sängerin hört den Flügel um den Datenbank-Weg verspätet und singt darauf; ihre Stimme braucht dann noch den Weg zu den Zuhörern. Bei diesen hängt sie also hinter dem Klavier.

- **Zuhörer** (nicht am Instrument, nicht die Sängerin) spielen Flügel, Schlagzeug und Bass **verzögert** ab, solange gesungen wird, samt Tastenbewegung. Verzögerung zunächst 150 ms, dann aus den Messwerten (`getStats`: Laufzeit und Jitter-Puffer) und höchstens 400 ms.
- **Pianist** hört die Stimme verspätet: Er führt, sie folgt. Mehr ist über das Internet nicht möglich.
- Die Sängerin hört die Instrumente immer ohne Verzögerung.

## 8. Server und Kosten

- **Immer über TURN (entschieden):** `iceTransportPolicy: "relay"`, damit die Gäste gegenseitig keine IP-Adressen sehen. Ohne erreichbaren TURN-Server gibt es keine Stimme (Meldung im Spiel), nie eine Direktverbindung als Ersatz.
- **TURN:** externer Anbieter; kurzlebige Zugangsdaten holt ein kleines **PHP-Skript** auf dem eigenen Server (der geheime Schlüssel bleibt dort), mit Aufrufgrenze, weil PHP die Gäste nicht prüfen kann. Anbieter, Preis und Freimenge vor dem Bau prüfen.
- **Zuhörerzahl:** Die Sängerin lädt je Zuhörer etwa 80 kbit/s hoch. Grenze **20** (Konstante), weitere sehen „Stimme: Raum voll“. Darüber bräuchte es einen Medienserver.
- **Datenschutz:** Hinweis, dass die Stimme live an andere Gäste geht, nichts aufgenommen oder gespeichert wird, und welcher Dienst den Ton weiterleitet.

## 9. Schritte

1. Mikrofon-Modell und Standplatz im Raum (ohne Ton), ansehen und nachjustieren.
2. Modul: `mic`, Signale, View; veröffentlichen.
3. Hinstellen und Verlassen, Belegt-Anzeige.
4. TURN-Anbieter wählen, PHP-Skript für die Zugangsdaten.
5. WebRTC und Wiedergabe, nur über TURN.
6. Bedienung: Stumm, Pegel, Lautstärke, Radio leiser, Texte, Datenschutz-Hinweis.
7. Gleichlauf messen und einstellen.
8. Docs nachziehen (`multiplayer.md`, `instruments.md`, `README.md`, `spacetime/README.md`).

**Fertig ist es, wenn:** zwei Rechner in verschiedenen Netzen (einmal Mobilfunk) sich hören, auch in Safari und am Handy; später Dazugekommene hören sofort; nach Verlassen leuchtet keine Aufnahme-Anzeige im Browser; Gesang und Flügel passen für Zuhörer hörbar zusammen.
