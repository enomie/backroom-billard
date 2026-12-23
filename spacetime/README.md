# SpacetimeDB-Modul (Vorbereitung)

> **Status: auf Maincloud veröffentlicht (Datenbank `backroom-billard-3000`, Dashboard <https://spacetimedb.com/backroom-billard-3000>), vom Spiel benutzt (Anmeldung und Gesichter der anderen, siehe `_docs/multiplayer.md`).** Das Modul (TypeScript, `spacetimedb` 2.14) enthält die Tabellen und Aktionen (Reducer) nach [`_docs/multiplayer.md`](../_docs/multiplayer.md). Es rechnet **keine Physik**: Der Schütze rechnet im Browser und schickt die Aufnahme in Häppchen.

Läuft auf **Maincloud** (extern), die Datenbank heißt **`backroom-billard-3000`** (Konto `liquid3logic`: <https://spacetimedb.com/@liquid3logic/backroom-billard-3000>); der eigene Server (nur HTML und PHP) liefert nur das Spiel. Der Browser verbindet sich direkt mit der Datenbank.

## Inhalt (`src/index.ts`)

| Tabelle | Inhalt |
|---------|--------|
| `player` | wer im Raum ist: Name, Land, Gesicht (JSON), Geld, Platz (0 Zuschauer, 1 und 2 am Tisch), Lebenszeichen |
| `game` | das eine Spiel: Zustand, wer stößt, Stoßnummer, läuft ein Stoß, Sieger und Grund, Einsatz (je Spieler) |
| `ball` | die Kugeln in Ruhe (Lage, versenkt oder nicht) |
| `shot` | der Stoß (Winkel, Kraft, Nubbel, Neigung, der Zufallsfehler des Schützen) |
| `shotChunk` | die Aufnahme des laufenden Stoßes in Häppchen (nach dem Zug nicht mehr nötig) |
| `aim` | das Zielen des Schützen (etwa 15-mal pro Sekunde, die anderen sehen den Cue) |
| `kit` | was am Platz eines Gastes steht: Getränk, Schlucke, Marke und Zahl der Zigaretten |
| `hand` | was die Hände tun: R (trinken) und T (rauchen) gedrückt; die anderen sehen es |
| `presence` | wo jeder ist (Kamera: Ort und Blick, freie Kamera ein oder aus); das Gesicht der anderen hängt dort |
| `pocket` | welche Kugel welcher Platz versenkt hat (die zwei Listen über dem Tisch) |
| `ranking`, `standing` | die Weltrangliste (die ersten 100 nach Geld) und der Platz jedes angemeldeten Gastes (`refresh_ranking`, höchstens alle 5 s) |
| `chat` | die letzte Nachricht jedes Gastes (eine Zeile je Gast, kein Verlauf; sie geht mit dem Gast) |
| `radio` | das Radio des Raums: an oder aus, wer es zuletzt umgeschaltet hat (kein Eintrag: an; leer, wenn alle gegangen sind) |
| `lights` | das Putzlicht: an oder aus, wer es zuletzt umgeschaltet hat (kein Eintrag: aus) |
| `sitout` | (privat) unbenutzt; bleibt, damit das Veröffentlichen keine Daten löschen muss |
| `lobby` | (öffentlich) wer angemeldet ist, aber noch nicht im Raum (Wahl an der Bar): Name, Land, Gesicht, Geld; verschwindet mit `join_room` |
| `account`, `link` | (privat) das Konto je Schlüssel (Geld, Name, Land, Gesicht) und welche Verbindung gerade angemeldet ist |
| `rate` | (privat) Aufrufe je Gast in der laufenden Sekunde, höchstens 100 |
| `turn` | wann der Zug des Spielers, der dran ist, begann (der Countdown, 3 Minuten) und ob sein Stoß läuft |
| `piano`, `drums`, `bass` | wer am Flügel, am Schlagzeug und am Kontrabass sitzt (je nur einer); `piano.keys` ist unbenutzt und bleibt, damit das Veröffentlichen keine Daten löschen muss |
| `played` | (Ereignis-Tabelle, speichert nichts) was auf den Instrumenten gespielt wird: Taste, Pedal oder Schlag mit Stärke |
| `mic` | wer am Mikrofon steht (nur einer), Zähler je Antreten, stumm |
| `rtcSignal` | (privat) die Nachrichten zum Aufbau der Sprachverbindung; jeder liest über die View `my_signals` nur die an ihn gerichteten |
| `place` | belegte Sessel und Barhocker: Nummer des Platzes und wer dort sitzt |
| `chess` | der Schachtisch: wer auf den zwei Stühlen sitzt, die Züge, die Uhren, Ergebnis |
| `dart`, `dartSeat`, `dartPin` | der Dartautomat: das Spiel, die bis zu vier Plätze mit Stand und Angebot, die Pfeile des Zugs (siehe `_docs/dart.md`) |
| `stake` | das Einsatz-Fenster der zwei Spieler, live: Angebot und Bereit je Spieler (Einsatz = das kleinere Angebot) |
| `bid` | die Tischwetten der Zuschauer (ein Gebot je Zuschauer) |

| Reducer | Zweck |
|---------|-------|
| `create_account`, `enter`, `join_room` | Konto anlegen (der Browser würfelt den Schlüssel `XXXX-XXXX-XXXX-XXXX-XXXX`, Name, Land und Gesicht werden geprüft, 15.000 $) und mit einem Schlüssel anmelden (`enter`; nur angemeldet, noch nicht im Raum); `join_room` betritt den Raum. Es gibt **einen** Raum für alle, jeder kommt als Zuschauer; eine Verbindung je Konto (ein zweites Gerät loggt das erste aus); gesetzt wird nur mit `take_seat` oder einem Gebot |
| `say`, `clear_say` | die eigene Chat-Nachricht setzen (1 bis 90 Zeichen, keine Steuer- oder Formatzeichen, mindestens 2 s nach der letzten) und löschen |
| `set_radio` | das Radio für alle im Raum ein- oder ausschalten (höchstens alle 5 s, von wem auch immer) |
| `set_lights` | das Putzlicht für alle ein- oder ausschalten (höchstens jede Sekunde) |
| `leave_table`, `take_seat` | Vom Tisch aufstehen (ein laufendes Spiel ist verloren) und sich an einen freien Platz setzen (Münzbox); niemand wird von selbst gesetzt |
| `refresh_ranking` | die Weltrangliste und die Plätze neu berechnen (höchstens alle 5 s, wer immer fragt) |
| `buy` | Getränk oder Packung kaufen: Preis aus dem Modul (`PRICES`), der Server zieht vom Konto ab oder lehnt ab; das Geld zählt nur der Server (`player.money` ist die Anzeige) |
| `set_kit` | das Getränk oder die Zigaretten haben sich geändert (nur bei einer Änderung) |
| `set_hand` | R und T gedrückt oder losgelassen (nur bei einer Änderung) |
| `set_presence` | Ort und Blick der Kamera (etwa 10-mal pro Sekunde) |
| `heartbeat`, `check_timeouts` | Lebenszeichen alle 2 s; wer als Spieler 10 s fehlt, hat verloren |
| `place_bid`, `withdraw_bid` | Tischwette der Zuschauer: Vielfache von 10, mindestens 100, höchstens das Geld (wer weniger als 100 hat: alles); jederzeit änderbar oder zurückziehbar |
| `set_aim`, `take_shot`, `push_chunk`, `end_shot` | Zielen, Schuss (nur wer dran ist und kein Stoß läuft), Häppchen der Aufnahme, Ende des Stoßes mit Ergebnis |
| `sit_place`, `leave_place` | auf einen Sessel oder Barhocker setzen (einer je Platz, nicht wer am Tisch dran ist) und aufstehen |
| `sit_piano`, `leave_piano`, `sit_drums`, `leave_drums`, `sit_bass`, `leave_bass` | Instrumente: hinsetzen (nur einer je Instrument, nicht wer am Tisch dran ist; wer dran kommt, steht auf) und aufstehen; ohne Verbindung oder nach 10 s Stille wird der Sitz frei |
| `sit_mic`, `leave_mic`, `set_mic_muted` | ans Mikrofon treten (wie bei den Instrumenten), verlassen, stumm |
| `send_signal`, `ack_signal` | Verbindungsnachricht zwischen Sängerin und Zuhörer senden; der Empfänger löscht sie |
| `play` | Taste, Pedal oder Schlag senden (nur wer dort sitzt) |
| `chess_sit`, `chess_leave`, `chess_move`, `chess_again` | Schach: auf einen freien Stuhl setzen (zuerst Weiß), aufstehen (laufende Partie verloren), Zug (Regeln mit `chess.js`), nächste Partie (beide; der Verlierer bekommt Weiß) |
| `dart_sit`, `dart_leave`, `dart_stake`, `dart_ready`, `dart_throw` | Darts: an den Automaten, weg, Angebot, Bereit, ein Pfeil (Punkte, Reihenfolge und Topf führt das Modul) |
| `set_stake`, `set_ready` | Einsatz-Fenster: das eigene Angebot (gleiche Grenzen wie die Wette); Bereit. Wer sein eigenes Angebot ändert, muss neu „Bereit“ drücken; sinkt der gültige Einsatz, ist Bereit bei beiden zurückgesetzt (steigt er, bleibt es); sind beide bereit, beginnt das Spiel (der Verlierer stößt zuerst) |

Regeln im Modul: Foul oder zu früh versenkte schwarze 8 verliert der Schütze, die schwarze 8 als letzte Kugel gewinnt; wer eine Kugel versenkt (und die weiße nicht), stößt nochmal, sonst der andere; der Einsatz (das kleinere der beiden Angebote, von jedem gezahlt) gehört dem Sieger, der beide Beträge bekommt (die Clients buchen das Geld, das Spiel hält es lokal); der Sieger bleibt, der Verlierer wird Zuschauer, sobald jemand geboten hat (der Höchstbietende, bei Gleichstand der erste, rückt nach), sonst bleiben beide.

## Aufräumen von selbst

Bleibt der Raum in einem seltsamen Zustand (ein Spiel läuft mit Spielern, die längst weg sind), räumt das Modul auf: Wer **10 Sekunden** nichts von sich hören lässt, verliert (`check_timeouts`); ein Schütze, der seinen Stoß **3 Minuten** lang nicht als beendet meldet, verliert ebenfalls (Grund `slow`); wer am Zug ist und **3 Minuten** lang nicht stößt, verliert auch (Grund `idle`); danach (und bei jedem Lebenszeichen, solange kein Spiel läuft, `tidyTable`) werden Gäste, die **weg** sind, aus der Liste genommen (mit ihren Plätzen, Geboten und Zeilen); wer sitzt, behält seinen Platz. Sitzen zwei, öffnet sich das Einsatz-Fenster (Zustand 2).

## Prüfen

```bash
cd spacetime
npm install
npm run check   # TypeScript, ohne Ausgabe
```

## Veröffentlichen (auf deinem Rechner, eingeloggt)

Die Datenbank heißt **`backroom-billard-3000`** (Konto `liquid3logic`, Maincloud): <https://spacetimedb.com/@liquid3logic/backroom-billard-3000>.

Die Schnellstart-Schritte der Seite (`spacetime dev … --template chat-react-ts`) legen ein **Chat-Beispiel** an; das brauchen wir **nicht**. Wir veröffentlichen **dieses Modul** in dieselbe Datenbank:

```bash
curl -sSf https://install.spacetimedb.com | sh   # einmal: die Kommandozeile installieren
spacetime login                                   # einmal
cd spacetime && npm install
spacetime publish backroom-billard-3000 --module-path . --server maincloud
```

Danach die Anbindung für das Spiel erzeugen (Typen für den Browser, im Spiel-Ordner):

```bash
spacetime generate --lang typescript --out-dir src/module_bindings --module-path spacetime
```

Die Aufrufe sind die der Schnellstart-Seite und der Dokumentation (`spacetime publish` ist der Befehl für ein vorhandenes Modul); die genauen Schalter bitte dort gegenprüfen, sie ändern sich. Das Spiel verbindet sich dann mit `DbConnection.builder().withUri('wss://maincloud.spacetimedb.com').withDatabaseName('backroom-billard-3000')` (Paket `spacetimedb`).

## Noch offen

- Verbunden sind erst die Anmeldung und die Gesichter; Rekorder, Abspieler, Plätze und Tischwette fehlen noch, siehe „Was dafür im Spiel zuerst nötig wäre“ in `multiplayer.md`.
- Die Startlage der Kugeln: `ball` hat zu Beginn alle Kugeln auf (0, 0); die echten Lagen kommen vom Client beim ersten Stoß (oder werden dort geschickt).
- Ob die Reducer-Namen und Argumente in dieser Form bleiben, zeigt der erste Anschluss.
