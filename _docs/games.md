# Mehrere Spiele im Backroom (Plan)

> **Status: Plan; umgesetzt ist nur Schritt 1.** Heute gibt es nur Billard.

## Ziel

Der Backroom ist ein Raum mit mehreren Spielen: Billard, später z. B. Schach oder Dart. Jedes Spiel hat sein eigenes Interface. Jetzt wird nur die **Trennung** vorbereitet, **kein** weiteres Spiel gebaut.

## Drei Ebenen des Interfaces

| Ebene | Sichtbar | Inhalt heute |
|-------|----------|--------------|
| **Raum** | immer | Einstellungen, Chat, Meldungen, Radio, Klavier, Kamera bewegen |
| **Gast** | immer, auch für Zuschauer | zwei Zustandsbalken, Drink, Smoke, Name und Geld |
| **Spiel** | nur wer an diesem Spiel sitzt | Billard: Shoot, Nubbel, Kraft-Regler, Zielkreuz, Kamera-Knopf, Status („Ready to shoot“), versenkte Kugeln, Re-rack |

- **Zuschauer** sehen Raum und Gast, keine Bedienung eines Spiels. Spielstand, Einsatz und Uhr eines laufenden Spiels dürfen sie **ansehen**.
- **Einzelspiel:** Man sitzt sofort am Billardtisch, sieht also wie heute alles.
- **Einstellungen:** Hinweise und Regeln stehen getrennt nach Raum und Spiel.

## Was ein Spiel mitbringt

Jedes Spiel ist ein Modul, das der Raum gleich behandelt:

- **Ort** im Raum und eine Stelle zum Anmelden (Billard: die Münzbox).
- **Plätze** (Billard: 2).
- **Eigenes Interface** (HTML-Block, Tasten, Texte in allen Sprachen, Hilfe und Regeln).
- **Kameras** zum Spielen.
- `enter()` beim Hinsetzen, `leave()` beim Aufstehen: Interface und Tasten an und aus.

Gemeinsam bleiben Konto, Geld, Einsatz und Tischwette, Trinken, Rauchen und Chat.

## Schritte

1. **Interface trennen (umgesetzt):** Die Billard-Teile tragen in `index.html` `data-game="billiard"`; ohne Platz hat `body` die Klasse `is-spectator` und sie sind weg (`applySeats` in `billard.js`). Zuschauer sehen kein Shoot, keine Kraft, keinen Status und kein Re-rack mehr.
2. **Billard als Spiel-Modul:** Bedienung und Tasten aus `billard.js` hinter `enter()` / `leave()` legen; der Raum fragt nicht mehr direkt nach Billard.
3. **Erst mit dem zweiten Spiel:** Datenbank je Spiel (`game`, `stake`, `bid`, Plätze gibt es heute nur einmal) und eine Stelle zum Anmelden je Spiel. Vorher wäre es Raten.

Nach Schritt 1 und 2 spielt sich Billard wie heute. Prüfen: Einzelspiel, Mehrspieler als Zuschauer und als Spieler, Handy.

## Entschieden

- **Nur ein Spiel zugleich:** Wer an einem Spiel angemeldet ist, kann sich an keinem anderen anmelden; erst aufstehen.
- **Dart** hat bis zu **4 Plätze**.
- Der Name bleibt vorerst **Backroom Billard**.

## Offene Fragen

- Wie laufen Einsatz und Tischwette bei Dart mit 3 oder 4 Spielern?
