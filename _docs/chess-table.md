# Schachtisch

> **Status: Möbel, Einzelspiel und Mehrspieler umgesetzt** (`chess-table.js`, `chess-game.js`, `chess-pieces.js`, Maße in `chess-table-constants.js`; Regeln: `chess.js`; Mehrspieler im Datenbank-Modul, muss neu veröffentlicht werden). Einsatz und Tischwette noch nicht.

## Entschieden

- **Platz:** auf der Radio-Seite, vom Sideboard 3 m Richtung Eingangstür: Tischmitte `x = 4.6`, `z = 3` (Ursprung = Mitte des Billardtischs). Etwa 4 m zum nächsten runden Tisch.
- **Stühle:** zwei Holzstühle wie auf der Vorlage (Foto eines Bistrotischs): breites Lehnenbrett, senkrechte Stäbe darunter, dunkelbrauner Ledersitz.

## Aufbau

| Teil | Stand |
|------|-----------|
| Platte | quadratisch 90 × 90 cm, Höhe 75 cm, dick, dunkles Nussholz |
| Fuß | schwarze Vierkantsäule auf flacher quadratischer Bodenplatte |
| Stühle | einander gegenüber in Längsrichtung des Raums (bei `±z`), Sitzhöhe 45 cm |
| Aufteilung | Brett 48 × 48 cm in der Mitte, vor dem Spieler für Glas, Aschenbecher, Packung, Feuerzeug |
| Figuren | Glas: Weiß elfenbeinfarben, Schwarz dunkelrot; gleiches Material wie die Getränke (`glass-material.js`, Werte `CHESS_PIECE_LOOKS`), ohne echte Brechung. Die Teile einer Figur dürfen nicht ineinanderstecken, sonst sieht man das durch das Glas |
| Box | Schach-Stechuhr auf der Platte, am Rand zur Billardseite, etwa 30 × 10 × 9 cm |
| Kerze | wie auf den runden Tischen, am Rand gegenüber der Box |

**Stechuhr-Box:** abgenutztes Metall und Eckschrauben wie die Münzbox am Billardtisch; zum Brett zwei runde Zifferblätter, außen (zum Billardtisch) Münzschlitz und roter, leicht glühender Knopf; oben zwei Kipptasten. Die Zifferblätter zeigen die Restzeit (dicker Zeiger Minuten, dünner Sekunden), die Kipptaste steht oben auf der Seite, die am Zug ist.

## Schritte

1. **Möbel (umgesetzt).**
2. **Einzelspiel (umgesetzt):** Vorlage war `prototype/3d_schachspiel.html`.
3. **Mehrspieler (umgesetzt):** nah am Tisch `F`: der freie Stuhl (zuerst Weiß). Wer allein sitzt, übt wie im Einzelspiel (beide Farben, nur er sieht die Züge), bis ein Gegner kommt. Sitzen zwei, läuft die Partie und Weiß’ Uhr. Züge, Regeln und Uhren liegen in der Datenbank (Tabelle `chess`), Zuschauer sehen Brett und Box. Aufstehen mit Rückfrage; 10 s ohne Verbindung heißt verloren.
4. **Einsatz und Tischwette (offen):** wie beim Billard.

Prüfen nach jedem Schritt: `npm run build` und im Browser. Am Einzelspiel noch nicht geprüft: Handy, Bauernumwandlung, Rochade, Zeitablauf, Bildrate.

## Spielmechanik (entschieden; Einsatz und Tischwette fehlen noch)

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

**Einzelspiel:** In der freien Kamera nah an den Tisch gehen und `F`: man sitzt auf dem weißen Stuhl. Die Uhr läuft ab dem ersten Zug und steht, während niemand sitzt; die Stellung bleibt liegen (ein Neuladen setzt sie zurück).
