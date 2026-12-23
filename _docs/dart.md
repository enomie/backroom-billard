# Dart-Automat

> **Status: Schritt 1 (Möbel) und 2 (Einzelspiel) sind gebaut.** `src/dart-machine.js` (Automat), `dart-game.js` (Zielen, Werfen, Flug, Punkte), `dart-throw.js` (was getroffen wird), `dart-sounds.js`, Werte in `dart-constants.js`. Mehrspieler und Einsatz fehlen. „Vorschlag“ heißt: noch nicht entschieden.

Das dritte Spiel im Backroom, für **1 bis 4 Spieler** ([`games.md`](games.md)). Geworfen, getrunken und geraucht wird wie beim Billard und Schach: Wer betrunken, durstig oder nervös ist, trifft schlechter.

## So geht Dart

**Scheibe:** 20 Felder, im Uhrzeigersinn ab oben `20 1 18 4 13 6 10 15 2 17 3 19 7 16 8 11 14 9 12 5`.

| Treffer | Punkte |
|---------|--------|
| Feld | die Zahl |
| schmaler äußerer Ring (Double) | Zahl × 2 |
| schmaler innerer Ring (Triple) | Zahl × 3 |
| grüner Ring in der Mitte (Bull) | 25 |
| roter Punkt in der Mitte (Bullseye) | 50 |
| daneben | 0 |

**Ein Zug** sind **3 Pfeile**, dann ist der Nächste dran (höchstens 180 Punkte).

**301:** Jeder beginnt mit 301 und zieht seine Treffer ab. Wer zuerst **genau 0** erreicht, gewinnt. Wer unter 0 kommt, hat **überworfen**: Der Zug zählt nicht, der Stand von vor dem Zug gilt wieder.

| Spieler | Ablauf |
|---------|--------|
| **1** | Übung: von 301 auf 0 mit möglichst wenigen Pfeilen, ohne Einsatz |
| **2 bis 4** | jeder gegen jeden, reihum in der Reihenfolge der Plätze; der Erste auf 0 gewinnt |

**Vorschläge:**

- Erst einmal **nur 301**, Abschluss mit **jedem Feld**. (Üblich ist auch „Double Out“: der letzte Pfeil muss ein Double sein; betrunken dauert das ewig.)
- Höchstens **15 Runden**, danach gewinnt der kleinste Rest (Gleichstand: Einsatz zurück).
- Später möglich: 501, „Rund um die Uhr“ (1 bis 20 der Reihe nach), Cricket (braucht mehr Anzeigen), 2 gegen 2.

## Der Automat

Vintage **60er**, schlicht und kantig, aus **unserem Mahagoni** (wie Vertäfelung und Tür, `wainscotWoodMaterial`). Eigener Entwurf mit eigenem Schriftzug, kein Nachbau einer Marke.

| Teil (von oben) | Inhalt |
|-----------------|--------|
| Kopf | Schild „DARTS“, darunter eine waagrechte **Neonröhre**, von vorne hinter einer Holzblende versteckt |
| Nische | **schwarze Rückwand** (4 cm, an der Mauer), darauf die Scheibe, Mitte auf **1,73 m**; sie ist selbstleuchtend, damit man sie auch im Dunkeln sieht |
| Pult (schräg) | **4 Punkte-Anzeigen** (rote LED-Ziffern, 3 Stellen), darüber je eine **Lampe**: wer dran ist |
| Front | **Münzklappe** mit rotem Knopf: Anmelden |

- Metallteile (Münzklappe, Eckschrauben) abgenutzt wie bei der Münzbox und der Schach-Stechuhr.
- Maße: 70 cm breit, unten 50 cm tief, oben 24 cm, 2,30 m hoch. Die Seiten und der Kopf schließen an der Hinterkante des Pults ab; die Seitenwände sind vom Boden bis oben aus einem Stück.
- Die Punkte-Anzeigen stehen in zwei Reihen: Spieler 1 und 3 links, 2 und 4 rechts, wie die Tische.
- **Wurflinie:** Messingleiste im Boden, **2,37 m** vor der Scheibe.

## Pfeile (gebaut)

Stahlspitze, geriffelter Messinggriff, Schaft und **Glitzer-Flights** (`src/dart-model.js`): Jedes Korn steht anders, so funkeln sie beim Bewegen. Jeder Spieler hat 3 Pfeile seiner Farbe: **1 Gold, 2 Rot, 3 Blau, 4 Grün**. Wer nicht wirft, dessen Pfeile stecken in Mahagoni-Haltern an den Seiten des Automaten (links 1 und 3, rechts 2 und 4).

## Platz im Raum

An der **Bar-Wand**, in der Mitte zwischen den zwei runden Tischen rechts und links davon (`z ≈ 7,8`).

Links und rechts des Automaten je ein **kleiner runder Tisch**, dasselbe Modell wie beim Kontrabass (`instrument-furniture.js`), wenn nötig etwas größer:

| Tisch | Spieler | Darauf |
|-------|---------|--------|
| links | 1 und 3 | 2 Sätze (Glas, Packung, Feuerzeug), 1 Aschenbecher, 1 Kerze |
| rechts | 2 und 4 | ebenso |

Jeder benutzt nur **sein** Kit (`seats.js`, [`trinken-rauchen.md`](trinken-rauchen.md)). Neu ist: Zwei Gäste teilen sich einen Aschenbecher.

## Ablauf und Bedienung

- **Anmelden:** an der Münzklappe mit `F`, Aufstehen mit `⌫`. Die Plätze 1 bis 4 werden der Reihe nach vergeben.
- **Blick:** Wer dran ist, steht an der Wurflinie, die Kamera zoomt etwas heran (sonst ist die Scheibe am Handy zu klein). Die anderen stehen an ihrem Tisch und schauen zu.

- Nach 3 Pfeilen werden die Punkte abgezogen, alle Pfeile wandern zurück in den Halter, und die Lampe springt weiter.

## Zielen, Werfen, Aufprall (entschieden)

**Zielbereich:** Das Fadenkreuz bewegt sich nur in einem Kreis um die Scheibe: vom Schild bis knapp unter die Münzklappe, seitlich ein Stück auf die Vertäfelung. Die Tische liegen außerhalb.

**Fadenkreuz:** mit Maus oder Finger ziehen. Es kreist **auch nüchtern** (etwa 1,5 cm, sonst trifft man immer Triple 20); Durst, Rausch, Nerven und Verlangen machen es wie beim Billard unruhiger (bis etwa 8 cm, `player-state.js`), betrunken kommt ein zufälliger Fehler beim Wurf dazu.

**Werfen: halten und loslassen.** `E` oder **Throw** halten, ein Kraftbalken pendelt, loslassen wirft. In der grünen Zone stimmt die Höhe, zu schwach landet tiefer, zu stark höher.

**Schatten:** Pfeile in der Scheibe werfen einen Schatten nach unten.

**Flug:** etwa 0,4 s in flachem Bogen, die Spitze folgt der Bahn, das Ende wackelt leicht. Der Treffpunkt steht beim Loslassen fest, der Flug wird nur abgespielt (einfach für den Mehrspieler).

**Aufprall nach Material:**

| Getroffen | Was passiert |
|-----------|--------------|
| Scheibe | steckt, zählt; auf einem Draht gleitet die Spitze ins Feld daneben |
| Holz (Automat, Vertäfelung) | steckt, 0 Punkte |
| Messingring, Münzklappe, Mauer über der Vertäfelung | prallt ab und fällt zu Boden, 0 Punkte |
| viel zu schwach geworfen | fällt vor dem Automaten zu Boden |

Jeder Aufprall hat seinen Ton: dumpf in der Scheibe, „tock“ im Holz, „kling“ am Metall. Alle Geräusche sind **dezent** und kommen vom Automaten her (leiser mit der Entfernung). Im Mehrspieler **hören sie alle**, auch Zuschauer.

**Anzeige:** übrige Pfeile, Punkte dieses Zugs, Rest von 301.


## UI

| Ebene ([`games.md`](games.md)) | Inhalt |
|--------------------------------|--------|
| Raum und Gast | wie immer: Zustandsbalken, **Drink**, **Smoke**, Name und Geld, Chat |
| Spiel (nur Dart-Spieler) | **Throw**, Kraftbalken, Fadenkreuz, übrige Pfeile, Aufstehen |
| Anzeige oben (auch Zuschauer) | bis 4 Namen mit Rest, wer dran ist, Einsatz, Uhr |

Alle Texte über `src/i18n`.

## Mehrspieler (gebaut, Datenbank noch nicht veröffentlicht)

Wie bei Billard und Schach ([`multiplayer.md`](multiplayer.md)): Die Datenbank führt Plätze, Reihenfolge, Punkte und Geld; die Browser zeigen nur an. Regeln: `spacetime/src/index.ts` (Abschnitt Darts). Solange die Datenbank die Dart-Tabellen nicht kennt, gibt es im Mehrspieler keinen Dartautomaten.

### Hinsetzen

- An der Münzklappe `F`: man bekommt den **kleinsten freien Platz** (1 bis 4). Pfeilfarbe, Anzeige, Lampe und Tisch gehören zum Platz.
- Wer am Billard- oder Schachtisch, auf einem Sessel oder an einem Instrument sitzt, steht dort erst auf.
- Wer dran ist, steht an der Wurflinie. Die anderen stehen an **ihrem Tisch** (1 und 3 links, 2 und 4 rechts) und sehen zu; dort stehen ihr Glas und ihre Zigaretten.
- **Zu mehreren nur mit Einsatz** (entschieden). Wer allein sitzt, übt wie im Einzelspiel ohne Einsatz; die anderen sehen und hören die Würfe.

### Ablauf einer Runde

| Schritt | Was passiert |
|---------|--------------|
| 1. Warten | ein Spieler übt |
| 2. Einsatz | ab dem zweiten Spieler öffnet sich das Einsatz-Fenster; es gilt der **kleinste** Betrag (mindestens 100). Kommt einer dazu oder geht einer, müssen alle neu **Ready** drücken |
| 3. Start | alle am Automaten sind Ready (mindestens 2): Einsatz wird abgezogen, alle stehen auf 301 |
| 4. Zug | der Spieler wirft bis zu 3 Pfeile; danach (oder beim Überwerfen) ist der nächste Platz dran |
| 5. Ende | wer zuerst genau 0 hat, bekommt den ganzen Topf; nach 15 Runden gewinnt der kleinste Rest (Gleichstand: Topf teilen) |
| 6. Nochmal | alle bleiben stehen, wieder Einsatz-Fenster; es beginnt der Platz nach dem letzten Beginner |

- Wer **während** einer Runde kommt, nimmt einen freien Platz und spielt ab der nächsten mit.
- Keine Tischwette: Zuschauer nehmen freie Plätze.

### Ein Wurf

1. Der Werfer zielt nur bei sich; die anderen sehen **kein Fadenkreuz**.
2. Beim Loslassen rechnet sein Browser den Treffpunkt und schickt ihn (Ort, Material, Punkte).
3. Die Datenbank prüft, ob er dran ist und ob die Punkte möglich sind, zählt und speichert die Pfeile des Zugs.
4. Alle anderen sehen denselben Flug, **hören den Aufprall** und sehen den Schatten; die LED-Anzeigen zählen mit.

### Abbrechen

| Lage | Folge |
|------|-------|
| `⌫` allein oder im Einsatz-Fenster | Platz ist frei, nichts bezahlt |
| `⌫` in laufender Runde | erst Rückfrage „Du verlierst deinen Einsatz“; dann ausgeschieden, der Einsatz bleibt im Topf |
| Verbindung weg | 10 Sekunden Zeit zum Zurückkommen (Stand und steckende Pfeile sind noch da), dann ausgeschieden |
| Zug nicht zu Ende geworfen | nach **1 Minute** verfällt der Rest des Zugs (geworfene Pfeile zählen); zweimal nacheinander: ausgeschieden |
| Nur noch einer übrig | er gewinnt den Topf |

Scheidet der aus, der gerade dran ist, kommt sofort der nächste. Freie Plätze bleiben bis zum Ende der Runde ohne Zug.

### Anzeige

- Oben für alle: bis zu 4 Namen mit Rest, wer dran ist (mit Countdown), Einsatz.
- Am Automaten: die vier LED-Anzeigen und die Lampe des Spielers, der dran ist.
- Meldungen: „Anna ist dran“, „Überworfen“, „Ben ist ausgeschieden“, „Anna gewinnt“.

### Datenbank

| Neu | Inhalt |
|-----|--------|
| Tabelle `dart` | Zustand (warten, Einsatz, läuft, vorbei), wer dran ist, Runde, Topf, Sieger |
| Tabelle `dart_seat` | je Platz: Gast, Rest, Angebot, Ready, verpasste Züge, ausgeschieden |
| Tabelle `dart_pin` | die Pfeile des laufenden Zugs (für Spätkommende und nach Neuladen) |
| Reducer | `dart_sit`, `dart_leave`, `dart_stake`, `dart_ready`, `dart_throw`; `check_timeouts` räumt auch hier auf |

Es kommen nur Tabellen dazu, das Veröffentlichen löscht keine Daten. Veröffentlicht wird erst nach Rücksprache.

## Schritte

1. **(gebaut)** Automat, Wurflinie, Tische und Kerzen (nur Möbel, auf jedem Tisch schon der Aschenbecher).
2. **(gebaut)** Einzelspiel: Zielen, Werfen, Punkte, Anzeigen, Trinken und Rauchen am Tisch. Man stellt sich nah am Automaten mit `F` an die Linie; die Sachen stehen auf dem linken Tisch.
3. **(gebaut)** Mehrspieler: hinsetzen, Reihenfolge, Würfe bei allen, abbrechen.
4. **(gebaut)** Einsatz-Fenster und Topf. Offen: Datenbank veröffentlichen ([`../spacetime/README.md`](../spacetime/README.md)).

Nach jedem Schritt: `npm run build` und im Browser prüfen, auch am Handy.

## Offene Fragen

- LED-Ziffern, oder Nixie-Röhren (passen besser zu den 60ern)?
