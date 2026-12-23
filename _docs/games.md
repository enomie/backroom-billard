# Mehrere Spiele im Backroom (Plan)

> **Status: Plan; umgesetzt sind Schritt 1, Aufstehen und die Anzeige oben.** Heute gibt es Billard und Schach (Einzel- und Mehrspieler, noch ohne Einsatz) ([`chess-table.md`](chess-table.md)); Schach ist noch nicht als Spiel-Modul nach diesem Plan getrennt.

## Ziel

Der Backroom ist ein Raum mit mehreren Spielen: Billard, später z. B. Schach oder Dart. Jedes Spiel hat sein eigenes Interface. Vorbereitet wird die **Trennung**; Schach im Einzelspiel kam als erstes weiteres Spiel dazu.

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

1. **Interface trennen (umgesetzt):** Die Billard-Teile tragen in `index.html` `data-game`; `renderGameInterface` in `billard.js` zeigt sie nur während des Spiels (siehe unten).
2. **Billard als Spiel-Modul:** Bedienung und Tasten aus `billard.js` hinter `enter()` / `leave()` legen; der Raum fragt nicht mehr direkt nach Billard.
3. **Erst mit dem zweiten Spiel:** Datenbank je Spiel (`game`, `stake`, `bid`, Plätze gibt es heute nur einmal) und eine Stelle zum Anmelden je Spiel. Vorher wäre es Raten.

Nach Schritt 1 und 2 spielt sich Billard wie heute. Prüfen: Einzelspiel, Mehrspieler als Zuschauer und als Spieler, Handy.

## Wann das Billard-Interface da ist (umgesetzt)

| Lage | Kraft, Shoot, Nubbel, Zielkreuz | Status, Kugeln, Re-rack | Kamera-Knopf |
|------|---------------------------------|-------------------------|--------------|
| Zuschauer | aus | aus | aus |
| Am Tisch, Queue-Kamera, selbst dran oder beim Üben | **an** | an | an |
| Am Tisch, freie Kamera | aus | an | an |
| Gegner ist dran | aus | an | aus |
| Sitzt woanders (Klavier, Sessel, Hocker) | aus | aus | aus |

Gilt auch im Einzelspiel. Drink und Smoke bleiben immer.

## Hinsetzen und Aufstehen (umgesetzt)

Zwei Tasten für alle Spiele, das Klavier, das Schlagzeug und den Kontrabass:

| Taste | Bedeutung | Wo |
|-------|-----------|----|
| `F` | hinsetzen, mitspielen | vor der Münzbox, vor Klavier, Schlagzeug oder Kontrabass |
| `⌫` (Rücktaste) | aufstehen | am Spiel, am Klavier, am Schlagzeug, am Kontrabass |

- `F` kann nicht zum Verlassen dienen und kein anderer Buchstabe: am Klavier sind das Noten. `Esc` beendet das Vollbild und schließt nur noch Fenster.
- Dazu gibt es links den Knopf **Aufstehen** (am Klavier **Klavier verlassen**).

| Lage am Billardtisch | Beim Aufstehen |
|----------------------|----------------|
| Mehrspieler, allein | sofort Zuschauer |
| Mehrspieler, Einsatz-Fenster offen | sofort Zuschauer, noch nichts bezahlt |
| Mehrspieler, laufendes Spiel | Rückfrage; Spiel und Einsatz sind verloren |
| Einzelspiel | kein Aufstehen |

## Anzeige oben (umgesetzt)

| Wer | Was er sieht |
|-----|--------------|
| Zuschauer, niemand sitzt | nur eigenen Namen und Geld, klein |
| Zuschauer, jemand sitzt | das Panel zum Zuschauen, darunter eigener Name und Geld |
| Spieler | das Panel wie heute |

Der Einsatz steht erst ab einem echten Betrag da.

## Entschieden

- **Nur ein Spiel zugleich:** Wer an einem Spiel angemeldet ist, kann sich an keinem anderen anmelden; erst aufstehen.
- **Dart** hat bis zu **4 Plätze** (Plan: [`dart.md`](dart.md)).
- Der Name bleibt vorerst **Backroom Billard**.

## Offene Fragen

- Wie laufen Einsatz und Tischwette bei Dart mit 3 oder 4 Spielern?
