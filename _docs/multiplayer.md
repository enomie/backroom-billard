# Multiplayer (Konzept)

> **Status:** Zum großen Teil umgesetzt (die Abschnitte sagen, was gebaut ist). Oberstes Ziel: **Die Physik bleibt wie sie ist** (Rapier, feste 240 Hz, echte Spitze); das Netz darf sie nie verbiegen.

## Rahmen: Server nur mit HTML und PHP

Der eigene Webserver hat **nur HTML und PHP**: kein Node, keine Websockets, kein Dienst, der dauerhaft läuft. Folgen für den Multiplayer:

- Das Spiel bleibt ein **statischer `dist/`-Ordner** (HTML, JS, WASM, Bilder, Töne); er läuft ohne jede Server-Logik.
- **SpacetimeDB läuft extern, auf Maincloud** (dem Dienst der SpacetimeDB-Macher, entschieden; nicht auf diesem Server). Der **Browser verbindet sich direkt** mit ihr (Websocket); der eigene Server liefert nur die Seiten.
- **Keine Rechnung auf dem eigenen Server:** Das passt zur Entscheidung, dass der Schütze selbst rechnet (siehe „Vertrauen“). Eine Server-Rechnung gäbe es nur auf einem zusätzlichen, externen Dienst.
- PHP wäre höchstens für Kleinigkeiten da (etwa eine Konfiguration oder ein Gästebuch), nie für das Spiel selbst.

## Grundidee: den laufenden Stoß mitschneiden und abspielen

Billard ist **rundenbasiert**: Es stößt immer nur einer, dann rollen die Kugeln aus, dann ist der Nächste dran. Deshalb muss die Physik nicht live über das Netz laufen, und es rechnet immer nur **einer**.

1. **Der Schütze spielt wie heute**, in Echtzeit, mit dem unveränderten Physikcode (feste 240 Hz, echte Spitze, Squirt, Swerve). Ein kleiner **Rekorder** liest dabei mit (er ändert nichts) und schreibt etwa **120-mal pro Sekunde** Lage und Drehung jeder Kugel auf, dazu die **Ereignisse** (Klack, Bande, Loch, mit Zeit und Stärke).
2. Der Rekorder schickt das **in kleinen Häppchen** (z. B. alle 100 ms, quantisiert und als Differenzen gepackt) an SpacetimeDB, schon **während** die Kugeln rollen.
3. SpacetimeDB verteilt die Häppchen an die anderen. **Ihr Abspieler** zeigt sie mit einem **kleinen Puffer** (etwa 0,5 bis 1 s Verzögerung), Zwischenwerte interpoliert, mit der Bildrate des eigenen Bildschirms, Töne aus den Ereignissen.
4. Die **Cue-Animation** (Zurückziehen, Halt, Vorschnalzen) läuft bei allen aus denselben Stoßdaten, zeitlich mit demselben Puffer versetzt.

Folgen:

- **Die Verzögerung stört nicht:** Der andere wartet ohnehin, bis der Stoß vorbei ist. Er sieht den Stoß nur einen Moment später als der Schütze. Der Puffer fängt Netzschwankungen ab; er wird **mitgeregelt** (bei Verspätung etwas größer, nie wird die Zeit angehalten oder zurückgespult).
- **Nie unterschiedliche Ergebnisse:** Es gibt nur **eine** Rechnung pro Stoß, die des Schützen; alle anderen sehen ihre Aufnahme. Das Ergebnis (versenkt? Foul? schwarze 8?) steht in den Ereignissen.
- **Keine Gleichheit der Rechner nötig:** Verschiedene Browser rechnen `Math.sin` & Co. minimal anders, und Billard ist chaotisch (beim Anstoß verstärkt sich jeder Fehler). Ein Lockstep („alle rechnen mit denselben Eingaben“) würde irgendwann zu verschiedenen Ergebnissen führen. Mitschneiden und abspielen vermeidet das ganz.
- **Die Physik bleibt unangetastet:** keine Vorhersage, kein Zurückrollen, keine Vereinfachung für das Netz, **kein Umbau** des Stoßes. Der Schütze sieht seine eigene Rechnung live, nicht die Aufnahme.

**Verworfen: den Stoß als reine Funktion vorab rechnen** (komplett im Hintergrund, dann eine fertige Aufnahme hochladen). Sie würde den Stoß aus der Spielschleife herauslösen (Cue-Animation, Squirt, Swerve, Foul, Versenken, Töne, Kamera hängen alle daran) und dabei die empfindlichste Stelle der Physik berühren. Der Gewinn (die Aufnahme liegt vollständig vor dem Abspielen vor, Wiederholung, Physiktests ohne Browser) hängt nicht am Multiplayer. **Nur wenn** sich im Test zeigt, dass der Puffer nicht reicht (Ruckeln bei schlechter Leitung), wird sie nachgezogen.

## Ablauf eines Zuges

| Zeit | Schütze | Gegner / Zuschauer |
|------|---------|--------------------|
| vorher | Zielt; Winkel, Nubbel, Kraft gehen **etwa 15-mal pro Sekunde** an die Datenbank | sieht den Cue sich bewegen (aus den Werten interpoliert) |
| Stoß | drückt SHOOT: `take_shot` (Stoßdaten) wird angenommen, wenn er dran ist | bekommt die Stoßdaten, startet die Cue-Animation mit dem Puffer |
| Zurückziehen, Vorschnalzen, Kontakt | spielt wie heute, der Rekorder schickt Häppchen | Cue-Animation, dann die Kugeln aus den Häppchen (mit Puffer) |
| Rollen | der Rekorder schickt weiter | spielt die Aufnahme, Töne aus den Ereignissen |
| Ruhe | letzte Lage = neuer Ruhezustand; Regeln werten das Ergebnis; nächster Spieler | dasselbe, aus denselben Ereignissen |

## Was SpacetimeDB speichert

- **Spieler und Zug:** wer am Tisch sitzt, wer dran ist. Eine Aktion (`take_shot`) wird nur angenommen, wenn der Absender dran ist und kein Stoß läuft (die Datenbank ist die einzige Instanz, die die Reihenfolge entscheidet).
- **Ruhezustand:** Lage der Kugeln, versenkte Kugeln, Spielzustand (läuft, gewonnen, verloren und Grund).
- **Stoß:** Stoßdaten + die **Häppchen** der Aufnahme (Zeilen, die schnell wachsen und nach dem Zug nicht mehr gebraucht werden; nur der Ruhezustand bleibt) + Startzeit.
- **Kleinkram im Fluss** (Cue-Zielen) als flüchtige Werte, ohne Verlauf.
- Wer später dazukommt (Zuschauer, Wiederverbinden), liest den Ruhezustand und, falls gerade ein Stoß läuft, die Häppchen bis jetzt und spielt ab dort weiter.

## Ein Raum, ein Tisch: wie ein Spiel zustande kommt

Es gibt **einen** Raum für alle Besucher und **einen** Tisch. **Jeder kommt zuerst als Zuschauer** (geht herum, sieht die Gesichter der anderen, kann trinken, rauchen, Klavier spielen, Radio hören); niemand wird automatisch an den Tisch gesetzt (so ist es im Modul umgesetzt: `set_profile` setzt keinen Platz).

**Der Ablauf (entschieden, bis auf die offenen Fragen unten):**

1. **Der erste Besucher** im Multiplayer ist allein. Auf dem Bildschirm steht **„Waiting for another player“** (de: „Warte auf einen weiteren Spieler“). Wer allein spielen will, wählt auf dem Welcome-Screen **Singleplayer**; im Multiplayer wartet man auf jemanden.
2. **Kommt ein Besucher dazu,** sieht der erste die Meldung **„Anna joined“** (de: „Anna ist beigetreten“), und beim Gehen „… left“. Die Meldung erscheint bei jedem Beitritt, auch wenn schon andere da sind.
3. **Niemand wird von selbst gesetzt:** Wer spielen will, meldet sich an der **Münzbox** an (siehe unten). Sitzen zwei, öffnet sich das Einsatz-Fenster.
4. **Sind beide Plätze besetzt,** kann ein Zuschauer an der Box **bieten** (Tischwette, −100 −10 +10 +100, mindestens 100). Nach einem Spiel bleibt der Sieger am Tisch, und der **Höchstbietende** wird sein Herausforderer (automatisch, ohne Anfrage); der Sieger kann jederzeit aufhören (siehe „Entschieden“).
5. **Sachen der Zuschauer:** Ein Zuschauer hat **keine Sachen am Tisch**. Sein Glas, seine Zigarette und sein Feuerzeug **sieht man nur, solange er trinkt, raucht oder anzündet** (sie erscheinen in der Hand und lösen sich danach auf).
6. **Satz am Tisch** (Getränk, Zigaretten, Feuerzeug, Aschenbecher): gehört zu einem Platz und steht nur da, **solange der Platz besetzt ist**.

**Umgesetzt** (`room-notices.js`, `multiplayer.js`, `applySeats` in `billard.js`): die Meldungen („Waiting for another player“ solange man allein ist, „… joined“ / „… left“ und „Das Spiel beginnt: … stößt zuerst“ als kurze Meldungen für 5 s, mehrere untereinander; Texte `room.*`, Deutsch und Englisch) und der **Satz am Tisch**: **Die Datenbank vergibt die Plätze** an die, die sich anmelden (Platz 1 auf der +z-Seite, Platz 2 auf der −z-Seite; nur solange kein Spiel läuft). Ein Satz steht nur an einem besetzten Platz, die Tasten R und T benutzen immer den eigenen Satz. Im Singleplayer steht der eine Satz auf der +z-Seite. Der Satz des zweiten Gastes zeigt noch ein **zufälliges** Getränk und eine zufällige Packung (seine Wahl wird noch nicht übertragen). Die Sachen eines Zuschauers sind nur in seiner Hand.

**Das Spiel startet von selbst,** sobald zwei Gäste sitzen und beide im Einsatz-Fenster bereit sind: Der Zustand in `game` wird „läuft“, der erste stößt zuerst, bei **beiden** erscheint „Das Spiel beginnt: Anna stößt zuerst“ und es wird **neu aufgebaut**. **Wer dran ist (umgesetzt):**
- **Wer dran ist, schaut durch seinen Cue** (die Kamera wechselt von selbst in die Spielerkamera) und darf stoßen. **Der andere ist in der freien Kamera** und schaut zu: Er kann nicht stoßen, nicht in die Spielerkamera wechseln und auch den Tisch nicht neu aufbauen (`N`, Re-rack). Zuschauer sind immer in der freien Kamera.
- Beginnt ein Stoß, sagt das Spiel es der Datenbank (`take_shot`). Liegen die Kugeln still (die weiße ist wieder aufgelegt), meldet der Schütze das Ergebnis (`end_shot`): welche Kugeln versenkt wurden, ob ein Foul war, ob die weiße weg war, und wo alle Kugeln liegen. **Die Datenbank wendet die Regeln an** (Foul, schwarze 8, wer dran ist) und sagt, wer als Nächstes stößt; bei allen folgt die Kamera, und in der Anzeige oben bekommt der, der dran ist, einen **abgerundeten Rahmen** (keine Meldung).
- **Die anderen sehen das Zielen und den Stoß (umgesetzt, `src/shot-replay.js`):**
  - **Der Kopf:** Der Kopf (das Gesicht) eines Gastes hängt **dort, wo seine Kamera ist**: in der freien Kamera dort, in der Spielerkamera **hinter dem Cue** (der Kopf des Schützen beim Zielen).
  - **Wo die freie Kamera im Multiplayer anfängt:** Nicht mehr dort, wo sie zuletzt war (dann säßen beide Spieler am selben Platz und sähen durch den Kopf des anderen), sondern **von der Spielerkamera aus nach hinten** (1,4 m entlang der Blickrichtung), **etwas höher** (0,5 m, innerhalb 1,5 bis 2,3 m) und **zur Seite des Platzes** (0,8 m, die zwei Plätze auf entgegengesetzte Seiten), mit Blick schräg nach unten auf den Tisch (`FREE_CAM_BACK`, `_SIDE`, `_UP`, `_PITCH`). Im Einzelspieler bleibt es dabei, dass die freie Kamera dort anfängt, wo sie zuletzt war.
  - **Zwei Köpfe nie am selben Ort:** Die freie Kamera hält mindestens 55 cm Abstand zu jedem anderen Kopf (`FREE_CAM_HEAD_DISTANCE`) und wird sonst hinausgeschoben. So sieht man nie durch den Kopf eines anderen.
  - **Nach dem Stoß geht der Schütze von selbst in die freie Kamera:** Sobald der Nachschwung des Cues vorbei ist, fliegt seine Kamera in die freie Ansicht (er schaut den Kugeln zu). Für die anderen wandert sein **Kopf** dorthin und sein **Cue** wird **am Kopf getragen** (die Haltepose), er bleibt **nicht am Ball** und folgt der weißen Kugel nicht. Der Cue verlässt den Ball dort, wo er gestoßen hat. Bleibt er nach dem Stoß dran (Kugel versenkt), geht seine Kamera zurück in die Spielerkamera.
  - **Zielen:** Wer dran ist, schickt etwa 15-mal pro Sekunde seinen Cue-Winkel, die Neigung und wo die Spitze die Kugel trifft (`set_aim`). Die anderen sehen **seinen Cue am Ball** (weich nachgeführt), nicht ihren eigenen getragenen Cue; die **gestrichelte Zielhilfe** sieht nur der Schütze selbst.
  - **Stoß:** Ab dem Stoß schreibt das Spiel des Schützen in jedem Bild auf, wo die Kugeln sind (Lage und Drehung) und wie der Cue sich bewegt (Zurückziehen, Halt, Vorschnalzen, Nachschwung), und schickt das alle 100 ms als Stück an die Datenbank (`push_chunk`, 468 Byte je Bild, bei 60 Bildern pro Sekunde knapp 30 KB/s). Die anderen sammeln die Stücke und spielen sie **0,7 s später** ab (Puffer, `REPLAY_DELAY_MS`), weich zwischen den Bildern; Kugeln, die ins Loch fallen, verschwinden im Ablauf.
  - **Am Ende** (die Kugeln liegen still, der Schütze hat `end_shot` gemeldet) wird erst der **Ablauf zu Ende gespielt**, dann springen die Kugeln auf die endgültigen Plätze, und erst dann kommen der Rahmen um den, der dran ist, der Kamerawechsel und ein mögliches Spielende. So sieht der Wartende alles, bevor er dran ist.
  - **Ton (umgesetzt):** Die Töne des Stoßes werden im selben Strom mitgeschickt und beim Abspielen zur richtigen Zeit gespielt, an den Stellen, wo sie entstanden: Zurückziehen und Vorschnalzen des Cues, das „Tock“ der Spitze, Klacken der Kugeln, Banden, Rand und Boden der Löcher. Das Rollgeräusch wird beim Abspielen aus der Bewegung der Kugeln berechnet (nicht mitgeschickt). Ein Ton ist ein kleiner Eintrag (8 Zahlen: Zeit, Art, Stärke, Ort, Kugel).
- **Spielende:** Entscheidet die Datenbank (Foul, schwarze 8, 10 Sekunden ohne Antwort, aufgestanden), erscheint bei allen „SPIEL VORBEI“ beziehungsweise GAME LOST / YOU WIN mit dem Grund und den Namen. Fehlt ein Spieler im laufenden Spiel länger als 10 Sekunden, hat er verloren (`check_timeouts`, das Spiel ruft es alle 2 s).
- **Nochmal (umgesetzt):** Nach dem Spielende steht auf dem Bildschirm der Knopf **Nochmal** (de) / **Play again** (en), nur für die zwei Spieler. Er schließt die Spielende-Meldung, dahinter steht das **Einsatz-Fenster** (siehe unten); die nächste Runde beginnt, wenn beide dort **Bereit** drücken (neu aufgebaut, **der Verlierer stößt zuerst**). Nach einem Foul oder der schwarzen 8 bleiben **beide sitzen**, wenn kein Zuschauer geboten hat. Hat der Verlierer den Tisch verlassen oder war zehn Sekunden stumm, gibt es den Knopf nicht (er verliert seinen Platz; kommt jemand Neues, öffnet sich mit ihm das Einsatz-Fenster von selbst). Ein Zuschauer oder ein Spieler, dessen Partner weg ist (oder der allein im Raum ist), bekommt statt „Nochmal“ den Re-rack-Knopf und kann allein üben, bis jemand kommt (das Rack wird beim Spielende **sofort neu aufgebaut**; die Meldung steht darüber). Geht der andere **außerhalb eines laufenden Spiels** (im Einsatz-Fenster oder bei der Spielende-Meldung), baut sich das Rack ebenfalls **sofort neu auf**, und der Verbliebene übt allein, bis jemand kommt.

Meldungen gibt es nur über das, was **nach** dem eigenen Beitritt geschieht: Wer schon vor dir da war, löst keine „joined“-Meldung aus, und das Ende eines Spiels, das du nie gesehen hast (Reste, die beim Aufräumen enden), wird einem Zuschauer nicht gemeldet (nur den zwei Spielern und Zuschauern, die einen Stoß gesehen haben).

## Anmelden an der Münzbox (umgesetzt)

Nur im Mehrspieler; das Einzelspiel hat keine Zuschauer.

1. **Betreten:** Jeder kommt als **Zuschauer** in den Raum: freie Kamera, kein Cue, kein Kamera-Knopf, kein Re-rack. Man steht 4 m vor der Eingangstür (Augenhöhe 1,70 m) und schaut geradeaus in den Raum.
2. **Abstand:** Zuschauer halten **30 cm** Abstand zum Tisch (`SPECTATOR_TABLE_DISTANCE`).
3. **Box:** Wer nah genug steht (`COIN_BOX_REACH`), sieht links den Knopf (Taste `F`). Die Box ist der **einzige Ort** zum Anmelden und Bieten.
4. **Platz frei:** „Mitspielen“ (`take_seat`) gibt einen Platz und den Satz am Tisch; die Kamera geht an den Cue.
5. **Allein am Tisch:** Der Platz bleibt, solange man im Raum ist. Man darf allein üben und im Einstellungs-Panel aufstehen.
6. **Gegner kommt:** Er meldet sich an der Box an, dann öffnet sich das Einsatz-Fenster.
7. **Beide Plätze besetzt:** Der Knopf an der Box heißt **Tischwette** und öffnet das Gebots-Fenster.
8. **Nach dem Spiel:** Liegt ein Gebot vor, bleibt der Sieger und der Höchstbietende rückt nach; ohne Gebot bleiben beide sitzen.

## Gesicht als Kugel im Raum (als Vorschau umgesetzt)

`src/face-ball.js` baut das Gesicht aus denselben Daten wie die Vorschau auf dem Welcome-Screen (`face.js`) als Kugel (Kopf, Nase, Augen, Augenbrauen, Frisur, Bart; schmal bis breit) und darüber das Schild mit Flaggen-Icon und Name mit Initiale. Der Kopf hat einen Radius von 12,8 cm (`FACE_BALL_RADIUS`). Das **Schild** über dem Kopf (Flagge und Name) hat **immer dieselbe Größe auf dem Bildschirm**, egal wie nah oder weit der Kopf ist (`FACE_SIGN_SCREEN_HEIGHT`, 3,5 % der Bildhöhe). Heute **schwebt ein Gesicht neben dem Ende der Bar** (Kopfmitte auf 1,70 m, `FACE_BALL_*` in `face-ball-constants.js`, schaut in den Raum), zeigt nach dem Welcome-Screen das **eigene** Gesicht mit Name und Land, und ein **Klick** darauf (wie beim Radioknopf, mit der Mausposition) würfelt ein **neues Zufallsgesicht** (nur zur Ansicht, das Profil bleibt). Im Mehrspieler entsteht daraus pro Spieler ein solches Gesicht an der Stelle der freien Kamera.

## Umgesetzt: Anmeldung und die Gesichter der anderen

`src/multiplayer.js` (Werte in `multiplayer-constants.js`, Typen in `src/module_bindings/`, erzeugt mit `spacetime generate`, nicht von Hand ändern):

- **Anmelden (nur im Multiplayer):** Der Welcome-Screen fragt **Singleplayer oder Multiplayer**; nur der Multiplayer-Knopf verbindet sich (mit Spinner, bis der Raum eingerichtet ist), der Einzelspieler benutzt SpacetimeDB gar nicht. Die Verbindung geht mit der Datenbank `backroom-billard-3000`; angemeldet wird mit dem **Konto** (`create_account` oder `enter` mit dem Schlüssel), den Raum betritt der Gast mit `join_room` erst nach der Wahl an der Bar (siehe unten und [`welcome-screen.md`](welcome-screen.md)). Das Login dieses Browsers (Token) und sein Schlüssel liegen im `localStorage`.
- **Lebenszeichen und Ort:** `heartbeat` alle 2 s. In der **freien Kamera** schickt jeder alle 0,1 s Ort und Blick der Kamera (`set_presence`); wechselt er zurück zur Spielerkamera, einmal „weg“.
- **Gesichter der anderen:** Jeder andere Gast erscheint als Gesicht (`face-ball.js`, mit Flagge und Name) **dort, wo seine freie Kamera ist**, mit seiner Blickrichtung, weich nachgeführt. Ist er in der Spielerkamera oder weg, ist sein Gesicht nicht zu sehen. Das eigene Gesicht ist **nicht mehr zu sehen**: Der Dummy-Kopf neben der Bar ist ausgeblendet und nur mit der Debug-Flagge `?debug=face` (hinter der Adresse) da (`src/debug-flags.js`).
- **Ohne Verbindung:** Im Multiplayer erscheint auf dem Welcome-Screen eine Meldung, und man kann es noch einmal versuchen oder allein spielen; ein Einzelspieler merkt nichts davon. Während des Spiels sind die Aufrufe abgesichert (ein Fehler beim Senden stört das Spiel nicht).
- **Noch nicht verbunden:** die Tischwette, der Spielzustand, die Plätze, Zielen und der Stoß (Rekorder, Abspieler).
- **Ausprobieren:** Das Spiel in zwei Fenstern öffnen (eines privat), jeweils den Welcome-Screen mit **Multiplayer** durchlaufen, mit `C` in die freie Kamera und aufeinander zufliegen: Man sieht das Gesicht des anderen.

## Trinken und Rauchen der anderen (umgesetzt)

Hält ein Gast **R** (trinken) oder **T** (rauchen) gedrückt oder lässt los, sagt sein Spiel das der Datenbank (`set_hand`, nur bei einer Änderung). Bei den anderen läuft dann **dieselbe Animation** wie bei ihm (`drinking.js`, `smoking.js`), gesteuert von seinen Tasten und von der Lage seines Kopfes: das **Glas seines Platzes** fliegt zu seinem Mund, kippt, der Stand sinkt, er schluckt; die **Zigarette** kommt aus der Packung oder dem Aschenbecher, das Feuerzeug brennt, er zieht, die Glut glüht, der Rauch steigt, er atmet aus. Es ist bewusst keine Übertragung von Bildern: Beide Seiten rechnen aus denselben Eingaben (R und T gedrückt, Kopf). Ohne Geld und ohne Körper-Balken beim Zuschauer (die gehören dem, der trinkt).

- **Nur Spieler an den zwei Plätzen** (die Sätze am Tisch): Ein Zuschauer hat keinen Satz, seine Sachen „in der Hand“ sind noch nicht gebaut.
- Die Geräusche (Schluck, Feuerzeug, Ausatmen) kommen **nicht aus dem Raum**, sie klingen beim Zuschauer wie beim Trinkenden selbst (noch ohne Ort).
- **Was am Platz steht (umgesetzt):** Jeder Gast hat **sein eigenes Kit** (Getränk mit den Schlucken, Packung mit den Zigaretten; siehe [`trinken-rauchen.md`](trinken-rauchen.md)); es steht an seinem Platz, solange er sitzt, und geht mit ihm, wenn er aufsteht (nichts wird beim Hinsetzen neu gefüllt). Jeder Gast (auch ein Zuschauer) schickt es (`set_kit`, nur bei einer Änderung, höchstens viermal pro Sekunde): das **Getränk** (Sorte) und **wie viele Schlucke noch drin sind**, die **Marke** der Zigaretten und **wie viele noch in der Packung** sind. Die anderen zeigen es so: Ihr Glas am Platz des Gastes wird zu **seiner Sorte** (ein neues Getränk, das er an der Karte bestellt, tauscht das Glas aus), der **Stand** folgt seinen Schlucken, die Packung hat seine Marke und seine Zahl. Trinkt oder raucht er gerade, wird die Änderung erst am Ende der Animation übernommen (sie zeigt sie selbst). Wer sich setzt, bekommt **sein** Getränk und **seine** Packung von der Wahl auf dem Welcome-Screen auf seinen Platz (auch als Zweiter, auf der −z-Seite), voll.

## Name und Geld oben in der Mitte (umgesetzt, Einzelspieler und Mehrspieler)

Oben in der Mitte (unter dem kleinen Titel und den zwei Balken) steht immer ein Feld, in dem **Name und Geld untereinander** stehen (mit der Flagge vor dem Namen):

- **Einzelspieler:** nur ich: Flagge und Name, darunter das Geld, darunter die versenkten Kugeln (die gemeinsame Liste).
- **Mehrspieler, allein:** links wie gehabt ich (Flagge, Name, Geld), dann **VS**, rechts „Warte auf einen weiteren Spieler“ (kursiv, ohne Geld).
- **Mehrspieler, zwei am Tisch:** links der Gast auf Platz 1, rechts auf Platz 2, jeweils Flagge und Name, darunter sein **Geld**, darunter **seine** versenkten Kugeln; wer **dran** ist, hat einen gelben, abgerundeten Rahmen. Zwischen den beiden läuft eine **Trennlinie**, die das **VS** überdeckt. Die Kugeln des linken wachsen **von der Linie nach links**, die des rechten **von der Linie nach rechts**.

Das Geld des anderen kommt von der Datenbank (`player.money`, vom Server gesetzt), die Kugeln auch (`pocket`: welche Kugel, welcher Platz; der Schütze meldet seine versenkten Kugeln mit `end_shot`). Das gilt auch für den, der später dazukommt, und die Kugeln werden mit jedem neuen Aufbau geleert. „Warte auf einen weiteren Spieler“ steht nur noch in diesem Feld (keine eigene Meldung mehr).

**Links oben** steht nur noch der **Status** („Ready to shoot“, „Balls rolling …“): der Punkt, darunter jedes Wort in einer eigenen Zeile („Balls“ / „rolling …“).

## Zufall und Spielzustand

Alles, was wirkt, kommt **vom Schützen mit in die Aufnahme**: das zufällige Schwanken beim Stoß (Cue-Fehler bis 0,04 rad), Squirt und Swerve, das Neuauflegen der weißen Kugel. Die anderen würfeln nie selbst.

Getränk, Zigaretten, Zustandsbalken und Geld gehören dem jeweiligen Spieler (später eigene Tabelle); für den Stoß zählt nur das, was der Schütze in die Stoßdaten schreibt.

## Entschieden

- **Vertrauen:** Der Schütze rechnet selbst, das genügt (siehe unten).
- **Teilnehmer:** zwei Spieler am Tisch, dazu beliebig viele Zuschauer (nur schauen, freie Kamera).
- **Foul:** Wer das Foul macht (heute: die Cue-Spitze berührt zuerst eine farbige Kugel), **verliert** das Spiel sofort; der andere gewinnt.
- **Gewinnen:** Wer die **schwarze 8 einlocht, nachdem alle anderen Kugeln versenkt sind**, gewinnt. Die Kugeln gehören niemandem (keine Farben, keine Volle/Halbe): alle Kugeln spielen beide.
- **Schwarze zu früh:** Wer die schwarze 8 versenkt, solange noch andere Kugeln auf dem Tisch liegen, verliert (wie im Einzelspiel); der andere gewinnt.
- **Spielerwechsel:** Wer **mindestens eine Kugel versenkt**, stößt nochmal. Versenkt er **keine** Kugel, ist der andere dran. Das gilt für jeden Stoß.
- **Weiße Kugel:** Wird die weiße im Stoß **auch versenkt** (oder vom Tisch geschossen), ist **immer Spielerwechsel**, auch wenn im selben Stoß eine farbige fällt. Die weiße wird erst neu aufgelegt, wenn alles ruht (wie heute).
- **Wer beginnt:** Wer **zuerst am Tisch sitzt** (der Platzhalter, siehe „Ein Raum, ein Tisch“), stößt zuerst.
- **Zuschauer kommen zu einem laufenden Spiel:** Sie legen eine **Tischwette** (Einsatz) an den Tisch. **Wer am meisten setzt, fordert den Sieger der letzten Runde** (der Sieger bleibt am Tisch, der Verlierer wird Zuschauer). Zuschauer ohne Wette bleiben Zuschauer.
- **Verbindung weg:** Ein Spieler, dessen Verbindung abbricht, bekommt **10 Sekunden** (er kann zurückkommen und dort weiterspielen, wo er war). Danach hat er **verloren**. Nachrücken darf nur ein Zuschauer, der eine **Tischwette** platziert hat (der Höchstbietende).
- **Gesicht:** Jeder (Spieler und Zuschauer) erscheint für die anderen als **Gesicht** (Kugel mit Nase und zwei Augen, Haut- und Haarfarbe aus dem Facegenerator, siehe [`welcome-screen.md`](welcome-screen.md)). Es **schwebt dort, wo die freie Kamera** des anderen ist. Die **Blickrichtung ist die der Kamera**, sonst bewegt sich nichts: ein **starres Gesicht**, keine Mimik (spätere Stufe).
- **Über dem Kopf:** ein **kleines Flaggen-Icon** (die runde Flagge des Landes) und der **Name** des Spielers **mit Initiale** („Anna T. Meier“, `displayName` mit Initiale in `name-rules.js`), **kompakt und nicht zu groß** (ein kleines Schild in einer Zeile: Flagge, Name). Darüber steht die **letzte Chat-Nachricht** des Gastes, bis er sie löscht oder geht (siehe [`chat.md`](chat.md)).
- **Abstand zum Tisch:** Zuschauer halten **mindestens 30 cm** Abstand zur Tischkante (Spieler dürfen nah heran).
- **Zuschauer sind Gäste wie die Spieler:** Sie sehen die **Trink- und Rauchanimationen** der Spieler, und sie können selbst **trinken und rauchen**. Sie haben **dieselben zwei Zustandsbalken** (Thirsty ↔ Drunk, Nerves ↔ Desire), Geld und Getränke wie ein Spieler; nur stoßen dürfen sie nicht. Die Anzeige der anderen (Trinken, Rauchen) wird als kleine Zustandsdaten (Glas hoch, Zigarette im Mund, Rauch) an alle gemeldet und lokal gezeichnet, nicht als Bild.

- **Einsatz-Fenster (für die zwei am Tisch):**
  - **Umgesetzt** (`src/stake-window.js`, Modul `set_stake` / `set_ready`). Es öffnet sich, sobald der zweite Gast sitzt, und ebenso vor jeder neuen Runde („Nochmal“). Der gültige Einsatz steht im Spiel **über dem „VS“** im Kopf der Anzeige. Es ist **live**: beide sehen den Betrag des anderen und ob er **Ready** gedrückt hat.
  - Jeder stellt **seinen eigenen Betrag** mit **−100 −10 +10 +100** ein: **mindestens 100, höchstens sein Geld**. Hat jemand weniger als 100, darf er **alles, was er hat**, einsetzen.
  - **Der gültige Einsatz ist der kleinere der beiden Beträge.** Wer erhöht, wartet, ob der andere mitzieht.
  - **Ready:** Wer sein **eigenes** Angebot ändert, muss neu „Bereit“ drücken. Das Ready des anderen **bleibt**, wenn der gültige Einsatz **steigt** (er ist durch sein eigenes Angebot gedeckelt, so kann er **mitziehen**: Anna setzt 500 und ist bereit, Ben zieht auf 500 nach und drückt Bereit, es geht los). Es wird bei **beiden** zurückgesetzt, wenn der gültige Einsatz **sinkt** (das hat der andere so nicht gesehen). **Los geht es, wenn beide Ready gedrückt haben**; dann wird der Einsatz bei beiden abgezogen (Treuhand), und der **Sieger bekommt beide Beträge**.
- **Tischwette (Zuschauer, wenn beide Plätze besetzt sind):**
  - **Umgesetzt** (`place_bid` / `withdraw_bid`, Knopf an der Münzbox). Zuschauer öffnen dort die **Tischwette** mit demselben +/−-Fenster (Mindestgebot 100, höchstens ihr Geld, bei weniger als 100 alles). Man kann **jederzeit** bieten, auch während ein Spiel läuft.
  - **Wer am meisten bietet, fordert den Sieger der letzten Runde**; bei gleich hohen Geboten gewinnt, wer zuerst geboten hat. Dann öffnet sich das Einsatz-Fenster für beide mit dem Gebot als Vorschlag; es gilt die Regel oben (kleinerer Betrag, beide Ready).
  - **Der Sieger der letzten Runde bleibt immer am Tisch,** der Verlierer wird Zuschauer, **sobald ein Gebot vorliegt** (ohne Gebot bleiben beide sitzen). Er kann aber freiwillig aufhören oder sich ausloggen.
  - **Gebote der anderen Zuschauer** bleiben für die nächste Runde stehen. Ein Gebot kann jederzeit **zurückgezogen** werden (das Geld ist sofort frei), solange der Bieter nicht Herausforderer des laufenden Spiels ist.
  - **Hört der Herausforderer mitten im Spiel auf** (aussteigen, ausloggen, Verbindung länger als 10 Sekunden weg), hat er verloren und **sein Einsatz gehört dem anderen**.
  - **Der Sieger will aufhören oder loggt sich aus:** Der **Höchstbietende** setzt sich auf den Platz, der **zweithöchste** fordert ihn; die übrigen Gebote bleiben stehen. Gibt es nur ein Gebot oder keines, wartet der Tisch.
  - **Ein Spieler fehlt nach 10 Sekunden und kein Zuschauer hat eine Wette:** Das Spiel ist beendet, der Verbliebene gewinnt.

## Sessel und Barhocker (umgesetzt)

Die Tabelle `place` hält, **wer** auf welchem Sessel oder Hocker sitzt (ein Gast je Platz, ein Platz je Gast; `sit_place`, `leave_place`). Wer am Billardtisch dran ist, wird aufgestanden; Verbindungsende gibt den Platz frei. Die Nummern (1 bis 27) stehen in `src/places.js` und im Modul (`PLACES`). Siehe [`seating.md`](seating.md).

## Klavier, Schlagzeug und Kontrabass im Mehrspieler (umgesetzt)

Ein Pianist und ein Schlagzeuger können so **zusammen live spielen**, jeder mit Maus, Computertastatur oder eigenem MIDI-Gerät. Für das **Schlagzeug** gelten dieselben Regeln wie für den Flügel (Tabelle `drums`, `sit_drums`, `leave_drums`), ebenso für den **Kontrabass** (`bass`, `sit_bass`, `leave_bass`).

Am Flügel sitzt **immer nur einer**; was er spielt, hören und sehen alle.

- **Hocker belegen:** Die Tabelle `piano` (eine Zeile) hält, **wer** am Flügel sitzt. `F` oder der Knopf fragt die Datenbank (`sit_piano`); ist der Hocker belegt, wird abgelehnt, und der Knopf zeigt „Klavier besetzt (Anna)“ und tut nichts. Aufstehen (`⌫`, Knopf) gibt ihn frei (`leave_piano`). Verlässt der Gast den Raum oder ist 10 Sekunden stumm, wird der Hocker von selbst frei (wie beim Tisch).
- **Töne senden:** Jede Taste (mit Anschlagstärke), das Haltepedal und jeder Trommelschlag geht über den Reducer `play` in die **Ereignis-Tabelle** `played`; sie speichert nichts. Nur wer am Instrument sitzt, darf senden. Wer später kommt, hört erst die nächsten Töne.
- **Hören:** Der Spieler hört seine Töne sofort selbst (ohne Umweg). Bei den anderen klingen sie **vom Instrument** im Raum (Richtung und Entfernung folgen der Kamera), um die Netzverzögerung später (geschätzt 50 bis 100 ms, nicht gemessen): gut zum lockeren Zusammenspiel, nicht taktgenau.
- **Sehen:** Bei allen senken sich die gespielten **Tasten** und wippen die getroffenen Trommeln und Becken; das Gesicht des Spielers schwebt am Sitz, weil dort seine Kamera ist.
- **Wer dran ist, setzt sich nicht:** Wer am Tisch **gerade dran ist**, kann sich nicht an den Flügel setzen (`F` und Knopf tun nichts). Der andere Spieler (nicht dran) und alle Zuschauer dürfen **klimpern**, solange der Hocker frei ist. **Kommt ein Spieler dran, während er am Flügel sitzt, steht er sofort auf** und seine Kamera geht in die Spielerkamera („schwups zum Tisch“); der Hocker wird frei.
- **Hocker belegt:** Jeder sieht, wer sitzt (der Knopf zeigt „Klavier besetzt (Anna)“); eine Zeitgrenze für Stille gibt es nicht (nur die 10 Sekunden ohne Verbindung). Mit der Maus oder der Tastatur spielt im Mehrspieler nur, wer sitzt.
- **Lautstärke:** dieselbe Kurve wie beim Radio (voll bis 2,5 m, danach leiser).

## Mikrofon (umgesetzt)

Eine Person kann am Mikrofon vor dem Flügel live singen, siehe [`microphone.md`](microphone.md).

## Putzlicht (umgesetzt)

Der Kippschalter neben der Tür schaltet das Putzlicht für alle im Raum, wie beim Radio: Der Klick ruft `set_lights` auf (höchstens jede Sekunde), die Tabelle `lights` hält den Zustand und wer zuletzt geschaltet hat, die anderen bekommen eine Meldung. Ohne Eintrag ist es aus, und wenn alle gegangen sind, wird es wieder aus. Die Tabelle hat ein eigenes Abo, damit eine Datenbank ohne sie den Rest des Raums nicht mitreißt. `?debug=light` hält das Licht nur im eigenen Browser an. Optik: `look.md`.

## Tisch verlassen (umgesetzt)

Im **Einstellungs-Panel** (nur Mehrspieler) steht, wer am Tisch sitzt, der Knopf **Tisch verlassen** (`leave_table`): Läuft ein Spiel, kommt erst eine Frage („Du verlierst das Spiel und deinen Einsatz“), und der andere gewinnt beide Einsätze (Grund `left`); sonst wird der Platz sofort frei, ein wartender Bieter rückt nach, und der Verbliebene bekommt ein frisches Rack zum Üben. Wieder setzen geht an der Münzbox (siehe oben).

## Aufräumliste (abdichten)

Beim Durchgehen des Moduls und des Clients gefunden; **offen** ist nur noch Punkt 9 (bewusst: gleiche Namen bleiben erlaubt).

**A. Geister im Raum (wahrscheinlichste Ursache für „andere online, obwohl keiner da ist“) – behoben, siehe unten**
1. *(behoben)* Ein **Zuschauer, der still geworden ist**, wird nie entfernt: `check_timeouts` prüft nur Gäste mit Platz. Nach einem Neuveröffentlichen des Moduls oder einem Absturz bleiben so Zeilen mit `connected = true` und altem `lastSeen` stehen. Sie zählen als „andere im Raum“, nehmen freie Plätze nach Beitrittsreihenfolge (der Neue wird Zuschauer) und lösen Beitritts- und Austrittsmeldungen aus.
2. *(behoben)* Das Aufräumen (`tidyTable`, damals `tidyTable`) entfernt nur Gäste mit `connected = false`. **Vorschlag:** jeder Gast, der länger als 10 Sekunden nichts von sich hören ließ, gilt als weg (in `tidyTable` und `check_timeouts`, für alle, nicht nur für Spieler).
3. *(behoben)* Beim Beitritt mit **derselben Identität** (Token im Browser) kommt man mit altem Platz und altem Spielzustand zurück; ein laufendes Spiel mit einem Geist als Gegner dauert bis zu 10 Sekunden, dann folgen Meldungen („hat nicht geantwortet“) und das Spielende. Beim Beitritt sollte ein Geist **sofort** erkannt und entfernt werden.
4. Nach einem Neuveröffentlichen mit alten Zeilen: einmal `--delete-data` (siehe `spacetime/README.md`).

*Umsetzung von A (`sweep` im Modul):* Ein Gast gilt als **weg**, wenn die Verbindung zu ist oder er **10 Sekunden** nichts von sich hören ließ (`isGone`); das gilt für Zuschauer und Spieler. `sweep` läuft bei **jedem Beitritt** und alle 2 s von den Clients (`check_timeouts`): weggegangene Zuschauer werden entfernt (mit allen Zeilen: Gebot, Angebot, Kit, Kopf, Flügel-Hocker), ein stiller Spieler im laufenden Spiel verliert, sonst räumt `tidyTable` auf und füllt freie Plätze. Hat der Server einen Gast entfernt (Pause, gedrosselter Tab), meldet sich der Client von selbst neu an.

**B. Eingaben prüfen (die Datenbank vertraut dem Browser) – behoben, siehe unten**
5. *(behoben)* `push_chunk`: keine Größengrenze (eine riesige Zeile füllt die Datenbank); Grenze je Häppchen und je Stoß setzen.
6. *(behoben)* `end_shot`: die Listen (`restIds`, `restX`, `restZ`, `pocketed`) haben keine Längen- oder Wertprüfung (Kugel 1 bis 15, gleich lange Listen, höchstens 16 Einträge, endliche Zahlen).
7. *(behoben)* `set_kit`, `set_aim`, `set_presence`, `take_shot`: Texte (Getränk, Marke) und Zahlen (NaN, unendlich, riesig) werden nicht geprüft.
8. *(behoben)* Aufrufhäufigkeit: nichts begrenzte `set_aim`, `set_presence`, `set_kit`, `play_keys`, `set_stake` (Dauerfeuer). Grenze je Gast und Sekunde.
9. *(offen, bewusst)* Der Beitritt mit gleichem Namen ist möglich (zwei „Anna M. Meier“); Anzeige bleibt eindeutig durch die Flagge, aber prüfen, ob das reicht.

*Umsetzung von B:* Häppchen höchstens 32 kB und Nummer unter 1000. `end_shot` nimmt nur Listen an, die ein Tisch geben kann (eindeutige Kugelnummern 1 bis 15 versenkt, 0 bis 15 liegend, je ein Platz, endliche Zahlen); Zahlen aus `take_shot`, `set_aim` und `set_presence` müssen endlich und kleiner als 10 000 sein; das Kit nur mit Getränk aus Kleinbuchstaben, höchstens 10 Schlucken, Packung unter 10 und höchstens 30 Zigaretten. **Aufrufgrenze:** höchstens 100 Aufrufe je Gast und Sekunde (ein Gast braucht etwa 45); zu viele werden verworfen (in der privaten Tabelle `rate` gezählt, sie erscheint nicht im Client). Ungültige Zahlen in `set_aim`, `set_presence` und `set_kit` werden still verworfen, bei `take_shot` und `end_shot` kommt eine Fehlermeldung.

*Frist für den Stoß und für den Zug (behoben):* Wer am Zug ist und nicht **innerhalb von 3 Minuten** stößt, verliert (Grund `idle`, „hat nicht innerhalb von 3 Minuten gestoßen“); die Tabelle `turn` (eine Zeile) hält, wann sein Zug begann, und jeder Client zeigt daneben **neben dem Namen** des Spielers, der dran ist, einen **Countdown** (`m:ss`, in den letzten 30 Sekunden rot und blinkend, nicht während der Stoß rollt; die Uhr der Datenbank wird aus dem Lebenszeichen abgeschätzt). Davor die Frist für den Stoß selbst: Ein Schütze, der nach `take_shot` nie `end_shot` meldet, hielt das Spiel an (die Verbindung bleibt ja da). Jetzt verliert er nach **3 Minuten** (`SHOT_LIMIT_MICROS`, Grund `slow`, Meldung „hat den Stoß nicht in 3 Minuten beendet“); die Prüfung läuft im `sweep`, also alle 2 s von den Clients. Beide bleiben sitzen (wie nach einem Foul).

**C. Geld – behoben, siehe „Geld im Mehrspieler“**
10. *(behoben mit dem Konto auf dem Server)* Das Geld liegt im Browser (`set_money`): jeder kann sich beliebig viel melden, und damit Einsatz und Gebote. Ein Konto auf dem Server wäre der richtige Weg; bis dahin: obere Grenze, und `set_money` nur in kleinen Schritten.
11. *(behoben: der Server hält die Treuhand)* Der **Einsatz wird beim Start abgezogen und dem Sieger beim Spielende gutgeschrieben, beides im Browser**. Lädt der Sieger zwischen Spielende und Meldung neu, ist der Gewinn weg; wer mitten im Spiel neu lädt, hat den Einsatz schon gezahlt. Auf den Server verlagern (Treuhand in der Datenbank) oder zumindest das Spielende mit der Auszahlung als „offener Gewinn“ merken.
12. *(behoben: nur der Server rechnet)* Während des Einsatz-Fensters kann man Geld ausgeben (Getränk, Zigaretten): der Einsatz wird beim Start auf das Geld begrenzt, aber der Browser zieht dann gegebenenfalls zu viel ab (`wallet.spend` schlägt fehl). Prüfen.

**D. Der Client**
13. *(behoben)* `onGameRow` ruft `tellTableNow()` ohne Prüfung auf: nach einem Verbindungsabbruch ist es `null`.
14. *(behoben: „gegangen“ wartet 4 Sekunden; kommt derselbe Gast wieder, gibt es keine der beiden Meldungen, und ein erneutes „beigetreten“ desselben Gasts innerhalb von 4 Sekunden wird nur einmal gemeldet)* Die Meldungen „X ist beigetreten / gegangen“ kommen auch für Geister (siehe A) und für jedes Neuladen eines Gastes in Folge; bündeln oder bei sehr schnellen Wechseln unterdrücken.
15. *(behoben: eine kurze Meldung im Spiel, z. B. „Nicht genug Geld.“, „Am Klavier sitzt schon jemand.“; der Rest bleibt in der Konsole)* Ein abgelehnter Aufruf (die Datenbank sagt Nein) steht nur in der Konsole. Für Einsatz, Tischwette und Hocker eine kurze Meldung im Spiel anzeigen.
16. *(behoben: der Client meldet sich mit dem Schlüssel neu an und betritt den Raum wieder)* Stand nach einem Verbindungsabbruch mit automatischem Wiederverbinden: `roster`, Gesichter und Tabellen werden geleert, der Beitritt (`set_profile`) wird aber nicht neu gesendet; der Gast ist dann ein Geist aus seiner Sicht.
17. *(behoben: Knopf im Einstellungs-Panel)* `leave_table` ist im Client nicht angeschlossen (kein Knopf zum Aufstehen vom Tisch).

**E. Aufräumen**
18. *(behoben)* Docs: der Abschnitt über das Datenbank-Modul war veraltet.
19. *(behoben)* `winnerSeat` wurde im selben Schritt zurückgesetzt, in dem ein Spiel durch Timeout oder Weggang endete: Der Client bekam **kein „Spielende“**, `mpGame.running` blieb hängen, das Rack ließ sich nicht neu aufbauen (auch nicht über die Einstellungen), und die Kugeln blieben liegen. Jetzt bleibt der Sieger in `game`, bis das nächste Spiel beginnt, und der Client meldet das Ende bei jedem Wechsel von „läuft“ zu „läuft nicht“.

## Geld im Mehrspieler: ein Konto auf dem Server (umgesetzt)

Einzelspiel und Mehrspieler haben **getrennte Börsen mit je 15.000 $ am Anfang**. Das Einzelspiel bleibt wie heute im Browser (offline). Im Mehrspieler führt der **Server das Geld**, der Browser zeigt es nur an.

- **Konto:** Tabelle `account` (privat): Schlüssel, Geld, Name, Land, Gesicht. Die Zeile entsteht bei der Anlage (`create_account`) mit 15.000 $; die Verbindung gehört über `link` (privat) zu genau einem Konto. Der Client sagt **nie**, wie viel Geld er hat. `player.money` (und `lobby.money`) ist nur die Anzeige und wird vom Server gesetzt. Das Konto bleibt, auch wenn der Gast den Raum verlässt. Ein Konto hat höchstens **100 Millionen $** (`MAX_MONEY`).
- **Kaufen:** Getränke an der Karte, die neue Packung und das erste Getränk und die erste Packung vom Welcome-Screen laufen über eine Aktion `buy` mit dem Namen der Ware; **die Preise stehen im Modul** (Bier 8 $ … Packung 75 $), der Server zieht ab und lehnt ab, wenn das Geld nicht reicht. Der Client zeigt das Getränk sofort (er kennt sein Geld aus der Anzeige) und korrigiert, wenn der Server Nein sagt.
- **Einsatz (Treuhand):** Beim Spielstart zieht der **Server** den Einsatz bei beiden ab, am Spielende schreibt er dem Sieger beide Beträge gut (auch bei Timeout oder Aufgabe). Der Browser rechnet nichts mehr. Ein Neuladen mitten im Spiel oder nach dem Spielende kostet nichts mehr.
- **Anzeige:** Das Geld in der Anzeige oben ist im Mehrspieler die Zahl des Servers; im Einzelspiel die des Browsers.
- **Konto auf mehreren Geräten (Konto-Schlüssel):** Der Name allein taugt nicht als Schlüssel (er ist öffentlich und erratbar, jeder könnte das Konto übernehmen). Stattdessen bekommt jedes Konto beim ersten Beitritt einen **zufälligen geheimen Schlüssel** (z. B. `K7Q2-9XPD-4MTR-8WNA`), der **einmal groß angezeigt** wird mit einem Knopf zum Kopieren. Der Spieler speichert ihn selbst. Auf einem anderen Gerät gibt er ihn im Welcome-Screen ein („Ich habe einen Schlüssel“), und der Server hängt die neue Identität an dasselbe Konto. Der Schlüssel steht nur in einer **privaten** Tabelle; das Konto hängt am Schlüssel, nicht an der Identität. Der Name im Spiel kann sich ändern, das Konto bleibt. **Der Schlüssel gibt es nur für den Mehrspieler** (das Einzelspiel bleibt im Browser). **Pro Konto gibt es nur eine Verbindung:** Meldet sich das Konto auf einem anderen Gerät an, wird das erste **ausgeloggt** (getrennt). **Warnung:** Gibt jemand auf einem Gerät mit eigenem Konto einen anderen Schlüssel ein, wird das bisherige Konto dieses Geräts aufgegeben (das Geld dort ist weg, wenn dessen Schlüssel nicht gespeichert ist); davor kommt eine Warnung.
- **Name, Land und Gesicht** gehören zum Konto (auf dem Server) und sind **nach dem Anlegen nicht mehr änderbar**; ändern geht später nur gegen echtes Geld (bis dahin ein Dummy-Knopf). Ein Gerät mit Schlüssel bekommt sie vom Konto. Der Ablauf des Welcome-Screens steht in [`welcome-screen.md`](welcome-screen.md).
- **Neu anfangen ist erlaubt:** Wer wenig Geld hat, darf ein **neues Konto** beginnen (15.000 $, neuer Schlüssel). Das ist besser, als erspieltes Geld zu verlieren; wer 20.000 $ hat, behält sein Konto, weil er damit höhere Einsätze machen kann. Das alte Konto bleibt nur erreichbar, wenn sein Schlüssel gespeichert ist.
- **Pleite:** Wer sich ein Getränk samt Packung nicht mehr leisten kann (unter 83 $), kann **nichts mehr kaufen** (kein Trinken, keine neuen Zigaretten). **Spielen und setzen darf er weiter:** Mit „alles, was er hat“ (zum Beispiel 50 $) kann er einen Einsatz oder eine Tischwette machen; hat er alles verloren, bleibt ihm das Zuschauen. Später soll man mit **echtem Bezahlen** mehr Spielgeld kaufen können; bis dahin gibt es nur einen **Dummy-Knopf** „Spielgeld kaufen“, der nichts tut.
- **Obergrenze:** Ein Konto hat höchstens **100 Millionen $** (eine Konstante im Modul); darüber wird nichts mehr gutgeschrieben.
- **Weltrangliste (umgesetzt):** Eine Rangliste nach **Geld**, die **ersten 100** werden angezeigt (Platz, Flagge, Name, Geld). **Jeder steht mit seinem Namen drin, es gibt keinen Schalter zum Ausblenden.** Steht der Spieler selbst nicht unter den ersten 100 (z. B. auf Platz 126), kommt unter der Liste **eine Zeile „…“** und darunter **seine Zeile „Platz 126“**, nicht die 25 Plätze dazwischen. Technisch: `refresh_ranking` schreibt die ersten 100 in die öffentliche Tabelle `ranking` und für jeden angemeldeten Gast seinen Platz in `standing` (höchstens alle 5 Sekunden neu berechnet, nicht bei jeder Geldänderung). **Gelistet** sind die Konten, an denen ein Browser angemeldet ist (ein aufgegebenes Konto steht nicht drin); bei gleichem Geld steht das ältere Konto vorn. Der Knopf **Weltrangliste** steht im Einstellungs-Panel (nur Mehrspieler); solange die Liste offen ist, fragt der Client alle 10 Sekunden neu (`src/ranking-panel.js`).

## Vertrauen

Der Schütze rechnet selbst, also **könnte er schummeln** (falsche Häppchen schicken). Für eine Kneipenrunde unter Freunden genügt Vertrauen; die Datenbank prüft nur grob (Kugeln im Tisch, Anzahl stimmt, Ergebnis passt zur Aufnahme). Echte Absicherung wäre eine **Rechnung auf dem Server** mit derselben Physik, also dieselbe Rapier-Logik ein zweites Mal (z. B. in Rust im Modul oder in einem eigenen Node-Dienst), mit den Häppchen als Ergebnis: **gleiches Protokoll**, nur die Rechnung zieht um (das bräuchte dann doch den Stoß als reine Funktion). Das ist ein späterer Schritt.

## Was dafür im Spiel zuerst nötig wäre

1. Ein **Rekorder** in der Spielschleife (nur lesend): Lage und Drehung der Kugeln etwa 120-mal pro Sekunde, dazu die Ereignisse, in Häppchen.
2. Ein **Abspieler** (Puffer, Interpolation, Töne aus den Ereignissen), den man auch ohne Netz mit einer Aufnahme füttern kann (so lässt er sich allein testen).
3. Zufälliges und zeitabhängiges (Cue-Schwanken, `performance.now`) wird ohnehin **in den Stoßdaten** festgehalten, damit die Cue-Animation bei allen gleich läuft.
4. Danach erst SpacetimeDB (Tabellen, `take_shot`, Zeitabgleich, Häppchen) und die Anzeige der anderen Spieler.

## Das Datenbank-Modul

Das SpacetimeDB-Modul liegt in [`spacetime/`](../spacetime/README.md) (TypeScript, `spacetimedb` 2.14; prüft mit `npm run check`): die Tabellen und Aktionen (Konto, Gäste, Spiel, Kugeln, Stoß, Häppchen, Zielen, Einsatz, Gebote, Flügel, Schlagzeug, Rangliste) mit den hier festgelegten Regeln (Foul, schwarze 8, Spielerwechsel, Einsatz, Tischwette, 10-s-Frist). Die Datenbank auf Maincloud heißt **`backroom-billard-3000`** (Konto `liquid3logic`; Dashboard: <https://spacetimedb.com/backroom-billard-3000>). **Nach jeder Änderung des Moduls** wird es mit den Schritten in `spacetime/README.md` neu veröffentlicht und die Bindings (`src/module_bindings`) werden neu erzeugt (`spacetime generate`, Befehl dort).

## Offene Fragen

- **Nach einem Spiel mit nur zwei Online:** Beide bleiben sitzen, das Einsatz-Fenster öffnet sich wieder (Betrag bleibt stehen), und die neue Runde beginnt, wenn beide Ready drücken (der Verlierer stößt zuerst).
- Wie sieht der Zuschauer-Satz in der Hand aus (dieselben Glas-, Zigaretten- und Feuerzeugmodelle wie am Tisch, nur ohne Tisch)? Und sieht man das Trinken und Rauchen der anderen aus der Ferne (kleine Modelle an ihrem Gesicht)?
