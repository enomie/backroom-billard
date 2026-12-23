# Schachtisch (Plan)

> **Status: Möbel und Einzelspiel umgesetzt** (`chess-table.js`, `chess-game.js`, `chess-pieces.js`, Maße in `chess-table-constants.js`; Regeln: `chess.js`). Einsatz und Mehrspieler noch nicht; dort gibt es den Platz noch nicht.

## Entschieden

- **Platz:** auf der Radio-Seite, vom Sideboard 3 m Richtung Eingangstür: Tischmitte `x = 4.6`, `z = 3` (Ursprung = Mitte des Billardtischs). Etwa 2,6 m zum nächsten runden Tisch.
- **Stühle:** zwei Holzstühle wie auf der Vorlage (Foto eines Bistrotischs): breites Lehnenbrett, senkrechte Stäbe darunter, dunkelbrauner Ledersitz.

## Aufbau

| Teil | Stand |
|------|-----------|
| Platte | quadratisch 90 × 90 cm, Höhe 75 cm, dick, dunkles Nussholz |
| Fuß | schwarze Vierkantsäule auf flacher quadratischer Bodenplatte |
| Stühle | einander gegenüber in Längsrichtung des Raums (bei `±z`), Sitzhöhe 45 cm |
| Aufteilung | Mitte 50 × 50 cm frei (später das Brett), vor jedem Spieler rund 20 cm für Glas, Aschenbecher, Packung, Feuerzeug |
| Box | Schach-Stechuhr auf der Platte, am Rand zur Billardseite, etwa 30 × 10 × 9 cm |
| Kerze | wie auf den runden Tischen, am Rand gegenüber der Box |

**Stechuhr-Box:** abgenutztes Metall und Eckschrauben wie die Münzbox am Billardtisch; vorne zwei runde Zifferblätter, dazwischen Münzschlitz und roter, leicht glühender Knopf; oben zwei Kipptasten. Die Front zeigt zum Billardtisch.

## Schritte

1. **Möbel (umgesetzt):** Tisch, Stühle und Box als eigenes Modul (`chess-table.js`, Maße in `chess-table-constants.js`). Die Box steht da, tut noch nichts, die Zeiger stehen.
2. **Schachspiel** (Einzelspiel umgesetzt): Hinsetzen gehört zur Spielmechanik und kommt mit dem Spiel, nicht als eigener Schritt. Vorlage: `prototype/3d_schachspiel.html`.
3. **Anmelden an der Box** (`F`): erst mit dem Schachspiel, weil die Datenbank dafür Plätze je Spiel braucht (Schritt 3 in [`games.md`](games.md)).

Prüfen nach jedem Schritt: `npm run build`, im Browser Abstand zum runden Tisch und zum Billardtisch, Bildrate.

## Offene Fragen

- (keine)

## Spielmechanik (entschieden; umgesetzt ist nur das Einzelspiel)

Wie beim Billard ([`multiplayer.md`](multiplayer.md)), auf Schach übertragen.

| Teil | Am Schachtisch |
|------|----------------|
| Anmelden | an der Stechuhr-Box mit `F`; man setzt sich dabei auf den Stuhl. Aufstehen mit `⌫` |
| Plätze | 2 (Weiß und Schwarz), alle anderen sind Zuschauer |
| Einsatz und Tischwette | wie beim Billard, der Sieger bleibt |
| Remis | jeder bekommt seinen Einsatz zurück |
| Farben | erste Partie: Weiß hat, wer sich zuerst angemeldet hat; danach der Verlierer; nach Remis werden die Farben getauscht |
| Bedenkzeit | 10 Minuten je Spieler; die Stechuhr läuft wirklich, wessen Zeit abläuft, verliert. Sie ersetzt die 3-Minuten-Frist pro Zug |
| Aufstehen, Verbindung weg | wie beim Billard: verloren (Verbindung: nach 10 Sekunden) |
| Einzelspiel | man zieht beide Farben selbst |
| Regeln | volle Schachregeln (Matt, Patt, Rochade, En passant, Wahl bei der Umwandlung, übrige Remisregeln) |
| Blick | nur vom eigenen Stuhl, keine Draufsicht |
| Ziehen | Klick auf die Figur, dann auf das Feld; erlaubte Züge werden angezeigt |

Im Mehrspieler braucht das SpacetimeDB-Modul Plätze, Einsatz, Züge und Uhr für Schach und muss danach neu veröffentlicht werden.

**Einzelspiel:** In der freien Kamera nah an den Tisch gehen und `F`: man sitzt auf dem weißen Stuhl. Die Uhr läuft ab dem ersten Zug und steht, während niemand sitzt; die Stellung bleibt liegen (ein Neuladen setzt sie zurück).
