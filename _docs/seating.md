# Sitzen

> **Status: umgesetzt.** Im Einzelspiel und gegen eine lokale Datenbank im Browser geprüft.

Man kann sich auf jeden **Clubsessel**, **Barhocker**, auf den **Klavierhocker** und den **Schlagzeughocker** und den **Barhocker am Kontrabass** ([`instruments.md`](instruments.md)) setzen (`src/places.js`, Maße in `src/places-constants.js`).

Alle Sitze haben grünes Leder; Bar und Kontrabass benutzen denselben Barhocker (`src/seating.js`, `seating-constants.js`).

- **Schachtisch** (nur Einzelspiel): derselbe Ablauf mit dem weißen Holzstuhl, siehe [`chess-table.md`](chess-table.md).
- **Bedienung:** In der freien Kamera nah an einen freien Platz gehen, dann `F` oder der Knopf links. `⌫` (Rücktaste) oder derselbe Knopf steht auf.
- **Umschauen:** ziehen (Maus oder Finger). Am Flügel zieht man neben den Tasten, ein Klick auf eine Taste spielt.
- **Eigene Sachen:** Glas, Aschenbecher, Packung und Feuerzeug stehen vor dem Gast (runder Tisch, Theke, Flügeldeckel). Es ist dasselbe Kit wie am Billardtisch: Ein leeres Glas bleibt leer. Wer vom Billardtisch aufsteht und sich woanders setzt, nimmt es mit.
- **Platz für die Sachen:** Die Stellen jedes Platzes sind reserviert; die Deko (Gläser, Flaschen, Aschenbecher, Packungen) wird um sie herum verteilt (`TABLE_RESERVED`, `BAR_RESERVED`).
- **Belegt:** Auf jedem Platz sitzt nur einer (Tabelle `place`, das Klavier hat `piano`, das Schlagzeug `drums`, der Kontrabass `bass`). Wer am Billardtisch dran ist, kann sich nicht setzen und steht automatisch auf.
