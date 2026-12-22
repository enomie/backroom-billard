# Schachtisch (Plan)

> **Status: Plan, noch nichts umgesetzt.** Geplant ist der Platz für das spätere Schachspiel: Tisch, zwei Stühle, Stechuhr-Box. **Kein** Schachbrett und **kein** Schachspiel.

## Entschieden

- **Platz:** vor dem Sideboard auf der Radio-Seite, Tischmitte etwa `x = 4.6`, `z = 0` (Ursprung = Mitte des Billardtischs). Gut 3 m zum Billardtisch, etwa 5 m zu den nächsten runden Tischen.
- **Stühle:** zwei Holzstühle wie auf der Vorlage (Foto eines Bistrotischs): breites Lehnenbrett, senkrechte Stäbe darunter, dunkelbrauner Ledersitz.

## Vorschlag (noch nicht bestätigt)

| Teil | Vorschlag |
|------|-----------|
| Platte | quadratisch 90 × 90 cm, Höhe 75 cm, dick, dunkles Nussholz |
| Fuß | schwarze Vierkantsäule auf flacher quadratischer Bodenplatte |
| Stühle | einander gegenüber in Längsrichtung des Raums (bei `±z`), Sitzhöhe 45 cm |
| Aufteilung | Mitte 50 × 50 cm frei (später das Brett), vor jedem Spieler rund 20 cm für Glas, Aschenbecher, Packung, Feuerzeug |
| Box | Schach-Stechuhr auf der Platte, am Rand zur Billardseite, etwa 30 × 10 × 9 cm |

**Stechuhr-Box:** abgenutztes Metall und Eckschrauben wie die Münzbox am Billardtisch; vorne zwei runde Zifferblätter, dazwischen Münzschlitz und roter, leicht glühender Knopf; oben zwei Kipptasten. Die Front zeigt zum Billardtisch.

## Schritte

1. **Möbel:** Tisch, Stühle und Box als eigenes Modul (`chess-table.js`, Maße in `chess-table-constants.js`). Die Box steht da, tut noch nichts, die Zeiger stehen.
2. **Hinsetzen:** beide Stühle als Plätze wie die Clubsessel ([`seating.md`](seating.md)), mit den eigenen Sachen vor dem Gast.
3. **Anmelden an der Box** (`F`): erst mit dem Schachspiel, weil die Datenbank dafür Plätze je Spiel braucht (Schritt 3 in [`games.md`](games.md)).

Prüfen nach Schritt 1 und 2: `npm run build`, im Browser Abstand zum Radio und zum Billardtisch, Sitzblick auf beiden Stühlen, Bildrate.

## Offene Fragen

- Passen Größe und Box so wie vorgeschlagen?
- Soll auf dem Tisch wie auf den runden Tischen eine Kerze stehen (am Rand, der Box gegenüber)?
- Bis das Schachspiel da ist: Darf sich jeder einfach hinsetzen (Schritt 2), oder bleibt der Tisch vorerst Kulisse?
