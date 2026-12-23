# Optik — 80er-Backroom

> **Status: umgesetzt** (Raum, Vertäfelung, Deckenleuchten, Wandleuchten, Nebel, Lichtkegel, Möbel, Spiegelungen). Alle Parameter in `src/room-constants.js`. Offene Punkte stehen unten.

Das Spiel spielt in den **80ern** in einem verrauchten, schummrigen Billardcafé. Die Optik soll genau das transportieren: wenig Licht, Rauch in der Luft, ein heller Tisch im Dunkeln.

## Raum

Ein geschlossener Raum mit **Boden, 4 Wänden und Decke**, proportional zum Tisch, aber deutlich größer.

| Teil | Vorgabe |
|------|---------|
| Länge (lange Tischseite) | **30 m** (`ROOM_LENGTH`, Richtung der Tischlänge) |
| Breite | **15 m** (`ROOM_WIDTH`) |
| Höhe | **4,50 m** (`ROOM_HEIGHT`) |
| Boden | **Teppich**, dunkles Weinrot, mit feinem Rauschmuster |
| Decke | **Holz**, Bretter längs |
| Wandvertäfelung | **Glänzendes Holz** (Mahagoni, Klarlack) bis **1,80 m** (`WAINSCOT_HEIGHT`): gerahmte Füllungen (0,8 m breit), unten Fußleiste, oben eine **Abschlussleiste mit Profil** (Platte, Wulst, Rundung). Radio und Sideboard halten den Abstand `WAINSCOT_PROTRUSION`. |
| Wände (darüber) | **Creme-Gelb** („verrauchtes Weiß“), nach oben hin dunkler (Rauch sammelt sich an der Decke) |

Alle Maße und Farben sind Parameter in `src/room-constants.js`. Die freie Kamera bleibt zwischen 1,5 m und 2,3 m Höhe (`FREE_CAM_MIN_Y`, `FREE_CAM_MAX_Y`) und hält 1 m Abstand zu Wänden und Decke (`FREE_CAM_ROOM_MARGIN`).

Mit `C` **fliegt** die Kamera zur anderen Ansicht (weich, `CAMERA_FLIGHT_SECONDS`, 1,1 s): zur freien Kamera an die Stelle, wo sie zuletzt war, zurück zur Spielerkamera hinter der Weißen; währenddessen ist das Umschauen mit der Maus gesperrt. **Die Maus wird in der freien Kamera nicht gefangen** (kein Pointer-Lock): Umschauen geht nur durch Ziehen (Taste halten und bewegen), Klicks auf Radio, Gesichter und Flügel gelten dort, wo der Zeiger ist.

## Tanzfläche

4 × 3 m, quer zwischen Billardtisch und Flügel: Schachbrett aus 48 Fliesen in dunkelgrünem und cremefarbenem Marmor, feine Messingfugen, Messingrahmen. Liegt flach auf dem Teppich, man geht einfach darüber. Werte in `dance-floor-constants.js`.

## Deckenleuchten

**Drei gleiche Leuchten** über dem Tisch, nach der Skizze:

![Skizze der drei Deckenleuchten](img/ceiling-lamps-sketch.png)

- **Form:** Kegel-Lampenschirm (Dreieck im Profil), an einem **schwarzen Kabel** von der Decke hängend.
- **Farben:** außen **blau**, innen **golden**.
- **Licht:** Kegel-Spot (cone light) mit **Softshadow**. Die Lichtkegel der drei Leuchten überlappen sich auf dem Tisch (siehe gestrichelte Linien in der Skizze).
- **Anordnung:** nebeneinander in einer Reihe entlang der Tischlänge, Abstand 0,85 m (`LAMP_SPACING`).

### Höhe als Parameter (umgesetzt)

- Die **Aufhängehöhe** (Unterkante der Leuchten über dem Boden) ist der **Parameter `LAMP_HEIGHT`** in `src/room-constants.js`, Standard **2,00 m** (vorher 2,40 m; weil die Leuchten tiefer hängen, sind Lichtstärke und -winkel angepasst, damit der Tisch nicht heller wird). Dort stehen auch Abstand, Kabellänge, Schirm- und Lichtwerte.
- Ändert man ihn (z. B. auf 2,50 m), werden **alle drei Leuchten gemeinsam** höher oder tiefer.
- Das **Kabel** passt sich automatisch an: Es ist so lang (z. B. 10 m), dass es immer **durch die Decke nach oben herausragt** und nie sichtbar endet.
- **Schatten:** Nur die drei Deckenleuchten werfen Schatten, und ihr Lichtkegel reicht nur etwa 2 m um den Tisch. Deshalb werfen nur Dinge dort Schatten (Tisch, Kugeln, Cue, Zigaretten, Feuerzeuge, Gläser); Möbel, Kerzen und das Radio nicht (sie stehen außerhalb der Kegel, ein Schatten wäre nie zu sehen und kostet nur Bildrate). Damit Instrumente und ihre Möbel nicht wie aufgeklebt wirken, liegen unter Schlagzeug, Bass und Klavier weiche dunkle Flecken am Boden (`contact-shadow.js`, kostet kein Licht).
- **Neu zeichnen:** Die drei Schatten-Karten werden nur dann neu gezeichnet, wenn sich etwas im Kegel bewegt hat (Kugeln, Cue, Zigaretten samt Abbrand in 2-%-Schritten, Feuerzeuge). Das langsame Schwanken des Cues folgt höchstens alle 50 ms, der Stoß jedes Bild. Liegt alles still, wird nichts gezeichnet (früher alle 0,5 s). Werte `LAMP_SHADOW_*` in `room-constants.js`.

## Nebel und Lichtkegel (umgesetzt)

- **Code:** `src/atmosphere.js`, Werte in `room-constants.js` (`GROUND_FOG_*`, `CEILING_FOG_*`, `FOG_*`, `SHAFT_*`). Der feste Raumnebel (`FOG_*`, linear, siehe oben) bleibt wie er ist.
- **Licht:** Rauchfaden, Ausatem-Wolke und beide Nebel werden **von den Lampen beleuchtet** (`smoke-light.js`): unter den drei Deckenleuchten (Kegel mit sanftem Abfall) und nahe an den Kerzen sind sie hell und leicht gelblich bzw. warm, sonst bleibt nur der dunkle Grundanteil (`SMOKE_LIGHT_AMBIENT`). Die Wandleuchten zählen dabei nicht mit. Stärken: `SMOKE_LAMP_STRENGTH`, `SMOKE_CANDLE_STRENGTH`, `SMOKE_CANDLE_RADIUS`.
- **Farbe:** Rauch, Ausatem-Wolke, Bodennebel und Deckennebel haben **dieselbe Farbe** (`AIR_SMOKE_COLOR`, ein warmes, leicht „verqualmtes“ Grau, kein reines Weißgrau). Der feste Raumnebel (`FOG_COLOR`) bleibt dunkel.
- **Bodennebel:** 5 durchsichtige Schichten zwischen 5 und 55 cm Höhe, **Deckennebel:** 3 Schichten zwischen 3,6 m und der Decke. Jede Schicht ist ein Rauschen-Shader, das langsam und in eigener Richtung durch den Raum wandert (Schwaden mit Wirbeln). Nahe an der Kamera und in großer Ferne blenden sie aus, damit keine harten Kanten entstehen. Die freie Kamera (zwischen 1,5 m und 2,3 m Höhe) kommt nie in eine Schicht hinein.
- **Lichtkegel:** Unter jeder Deckenleuchte ein weicher Kegel, der **an der Öffnung des Schirms beginnt** (Schirmradius) und sich bis zum Boden verbreitert (additiv, `SHAFT_ANGLE` 0,6 rad). Er ist dort heller, wo der „Dunst“ dicht ist, und wandert mit. Die Stärke ist bewusst niedrig (`SHAFT_INTENSITY`), damit der Raum nicht heller wirkt als bisher.
- **Spiegelung:** Der Nebel entsteht erst nach der Raum-Aufnahme für die Kugeln, ist also in den Kugeln nicht zu sehen.

## Tische und Sessel (umgesetzt)

- **8 runde Tische** (80 cm, Platte, Säule und Sockel aus Mahagoni mit Klarlack) in zwei Reihen links und rechts vom Billardtisch, jeweils mit 3 **Clubsesseln** in grünem Leder (Farbe aller Sitze: `seating-constants.js`; geschlossener Unterbau, geneigte Lehne); die Sessel sind leicht verdreht und teils zurückgeschoben. Lage und Zahl stehen in `furniture-constants.js`, der Bau in `furniture.js` (Sessel als Instanzen).
- **Kein Sperrbereich:** Die Möbel haben keine Kollision und keinen Sperrkreis. Die freie Kamera fliegt zwischen 1,5 m und 2,3 m Höhe und damit über Tischen und Sesseln (entschieden).
- Die Beleuchtung bleibt wie sie ist; im dunklen Raum erscheinen die Möbel nur als gedämpfte Formen.

## Spiegelungen in den Kugeln (umgesetzt)

- **Prinzip:** Beim Start wird der Raum einmal als Würfel-Karte aufgenommen (Tischmitte, Kugelhöhe, noch ohne Kugeln und Cue, HDR). Nur die Kugel-Materialien benutzen sie (`ball-reflection.js`), und zwar nur als Spiegelung, nicht als Licht: Die Kugeln werden dadurch nicht heller.
- **Lampenflecken:** Die Öffnung jeder Deckenleuchte ist in der Aufnahme eine helle Scheibe (`LAMP_REFLECTION_GLOW`), die sonst niemand sieht. Auf jeder Kugel erscheinen die drei Lampen deutlich als helle Flecken.
- **Perspektive:** Die Karte wird wie ein Kasten um den Tisch gelesen (Wände echt, Boden auf Filzhöhe, Decke auf Lampenhöhe), damit die Lampen für jede Kugel an der richtigen Stelle erscheinen.
- **Nicht dabei:** Kugeln spiegeln sich nicht gegenseitig; Holz und Rahmen spiegeln den Raum nicht.
- **Metall:** Chrom, Messing, Stahl und Silber (Hocker, Bar, Schlagzeug, Bass, Klavier, Radio, Lampen, Münzkasten, Cue) sind ganz metallisch und spiegeln den Raum (`metalMaterial` und `reflectMetals`); aber eine eigene Aufnahme neben dem Tisch, mit dem echten Boden als Boden und hellen Lichtstreifen an Wänden und Decke, die nur das Metall sieht (`createStudioStrips`, `METAL_*`). Neue Metallteile mit `metalMaterial` bauen.

## Wandleuchten (umgesetzt)

Dezente Leuchten an den Wänden (`src/wall-lamps.js`, Parameter `WALL_LAMP*` in `src/room-constants.js`):

- **Anzahl:** 2 pro kurzer Wand, 3 pro langer Wand (zusammen 10), gleichmäßig verteilt; die mittlere an der Bar-Wand fehlt, dort steht das Rückbuffet (`_docs/bar.md`), es sind also 9.
- **Form:** derselbe Kegel-Lampenschirm wie die Deckenleuchten (außen blau, innen golden), nur kleiner (Faktor 0,45), an einer **Messing-Halterung**: Wandplatte, Arm (25 cm aus der Wand, `WALL_LAMP_ARM_LENGTH`), kurzer Stiel, Knauf.
- **Höhe:** Schirmunterkante 2,0 m über dem Boden (`WALL_LAMP_HEIGHT`).
- **Licht:** je ein weicher, warmer Kegel nach unten ohne Schatten (Reichweite 7 m, `WALL_LAMP_LIGHT_*`); er wirft einen sanften Lichtkegel auf Wand und Boden. Die Lampen sind **keine Three.js-Lichter**: Neun Lichter mehr würden für jedes Pixel jedes Materials gerechnet (auf einer Grafikkarte etwa 37 ms pro Bild). Stattdessen berechnet `wall-lamp-light.js` ihr Licht mit denselben Formeln (Kegel, Weichzeichnung, Abfall, Beleuchtungsmodell) in den wenigen Materialien, die sie erreichen kann: Wände, Vertäfelung, Teppich, die Lampen selbst, das Radio und die Sessel an der Wand. Alle anderen Materialien zahlen nichts. Ein Bildvergleich vorher/nachher ergab keinen Unterschied. Neue Dinge, die unter einer Wandlampe stehen, brauchen `receiveWallLamps(material)`.

## Wandbilder (umgesetzt)

Drei gerahmte, gemeinfreie Bilder an den langen Wänden (`src/pictures.js`, Maße in `src/pictures-constants.js`, Dateien in `src/pictures/`, Quellen in `_docs/bilder.md`): links vom Radio Klimt (Altgold mit Perlstab), rechts davon Schiele (schmal schwarz mit Passepartout), rechts von der Bar Mucha (Nussholz mit Messingleiste). Gleiche Oberkante (2,4 m), etwa halb über der Vertäfelung. Zwischen Klimt und Radio hängt auf der Vertäfelung eine kleine Fotogalerie aus New Orleans: sieben Bilder, oval und rechteckig, leicht schief (`GALLERY`, Dateien in `src/pictures/gallery/`). Alle Bilder leuchten ganz schwach selbst (`PICTURE_GLOW`), damit man sie im Dunkeln erahnt.

## Tür (umgesetzt, nur Attrappe)

Code: `src/door.js`, Werte in `door-constants.js`. Aus Rücksicht auf die Bildrate gibt es **kein Foyer** dahinter; die Tür ist eine Attrappe.

- **Wo:** in der kurzen Wand hinter dem Spieler beim Start (z = +15), zwischen den zwei Wandleuchten. Die Wand hat dort eine Öffnung (1,70 × 2,15 m) mit Laibung (25 cm tief), Schwelle und Zierleisten; die Vertäfelung endet an der Zierleiste. Am Ende der Laibung steht eine helle Platte, die das Licht hinter dem Glas ersetzt.
- **Tür:** alte Doppel-Pendeltür aus dem Holz der Wandvertäfelung (gleiche Maserung und Farbe, lackiert; `wainscotWoodMaterial` in `wood.js`), **ohne Spalten** (`DOOR_GAP` 0). Jeder Flügel hat oben 3 × 3 Scheiben, unten zwei Füllungen, eine schräge Druckstange aus goldenem Chrom und drei kurze Bänder aus Messing. Schatten wirft sie keine. Sie bewegt sich nicht.
- **Glas:** durchsichtiges, **gewelltes Bernsteinglas**, leicht emissiv (0,5). Auf der mittleren Scheibe der Mitte des linken Flügels steht das **gespiegelte goldene B**, auf der gleichen Scheibe des rechten Flügels das **normale B** (`DOOR_LOGO_*`).

## Kleiderständer (umgesetzt, nur Deko)

Links und rechts der Tür je ein Bugholz-Ständer im Thonet-Stil (`coat-stand.js`, Maße und Farben in `coat-stand-constants.js`). Vom Raum aus gesehen links: ein Mantel aus senfgelbem Cord (schlichter Faltenwurf) und zwei Schirme (schwarz, weinrot); rechts: einer aus braunem Leder, einer aus petrolblauem Tweed und ein grüner Schirm.

## Deckenventilator (umgesetzt)

Mittig zwischen Tür und Billardtisch: goldener Ventilator mit fünf Flügeln und leuchtender Kristallschale (`ceiling-fan.js`, Maße und Licht in `ceiling-fan-constants.js`). Die Flügel drehen sich allein nach der Uhr. Sein Licht auf dem Boden rechnet wie das der Wandlampen (`wall-lamp-light.js`), ohne Schatten, damit nichts flackert.

## Neonschild (umgesetzt)

An der kurzen Wand **gegenüber der Tür** (`src/neon-sign.js`, Werte in `src/neon-sign-constants.js`): **BACKROOM** in leuchtendem Blau über **BILLARD** in leuchtendem Gelb, in der Schrift des Titels (Limelight), 1,5 m breit, Mitte auf 2,7 m Höhe. Die Buchstaben sind als **Leuchtröhren** gezeichnet (Umriss mit hellem Kern und Schein) auf einer Fläche, die zum Bild **addiert** wird: kein echtes Licht, also kein Aufwand pro Pixel, und kein Nebel schluckt es. Die Wand bekommt dadurch keinen Lichtschein.

## Kugeln: Farben, volle und halbe, Zahlen (umgesetzt)

- **Farben:** Klassischer Satz: 1/9 gelb, 2/10 blau, 3/11 rot, 4/12 violett, 5/13 orange, 6/14 grün, 7/15 weinrot, 8 schwarz, Weiße cremeweiß. Werte in `ball-constants.js` (`ballColor`).
- **Volle und halbe:** 1–8 sind voll, 9–15 halb (ein farbiger Gürtel von etwa einem Drittel der Kugel auf Elfenbein). Rein optisch, die Regeln kennen keine Gruppen. In der Aufstellung liegen in den hinteren Ecken eine volle und eine halbe Kugel (`RACK_ORDER`).
- **Zahlen:** Auf zwei gegenüberliegenden Seiten am Äquator ein heller Kreis mit der schwarzen Zahl (Roboto fett), 6 und 9 unterstrichen. Bis die Schrift geladen ist, steht eine Ersatzschrift drin, danach wird die Textur neu gezeichnet.
- **Einschlüsse:** Kleine Flecken wie bei Elfenbeinkugeln, damit man sieht, wie sich eine Kugel dreht: etwa 90 winzige Flecken (Radius 0,4–1,2 mm), gleichmäßig über die ganze Kugel verteilt, **für jede Kugel ein anderes Muster** (fest, bei jedem Start gleich). Auf hellem und farbigem Grund dunkelbraun, auf Schwarz hellgrau.
- **Technik:** Eine Canvas-Textur je Kugel (1024 × 512, `src/ball-texture.js`). Geometrie und Material jeder Kugel werden einmal angelegt und bei jeder neuen Aufstellung wiederverwendet (`src/balls.js`). Die versenkten Kugeln im HUD sind runde Punkte in der Kugelfarbe, halbe mit Gürtel.

## Filz: abgenutzt und mit Flecken (umgesetzt)

Der Filz ist nicht mehr einfarbig (`src/felt-texture.js`, Werte in `felt-constants.js`). Eine Farb- und eine Rauigkeits-Textur (je 1024 × 512, ca. 2,5 mm pro Pixel, einmal erzeugt) legen sich nach der Position (u = x, v = z in Metern) über das ganze Spielfeld. **Immer gleiches Aussehen**, nichts ist zufällig. Die Grundfarbe ist die alte (`0x0a4032`), dazu ein feines Faserrauschen (±2).
- **Abgenutzter Kopfpunkt** (dort, wo die weiße Kugel aufgelegt wird, `HEAD_SPOT_Z` in `table-constants.js`), zweiteilig:
  - **Loch:** eine **kleine, dunkle, wulstige Stelle** (ca. 3 cm breit, ein Drittel der früheren), an der der Filz durchgescheuert ist und der dunkle Untergrund zeigt; unregelmäßig gelappt, Rand leicht ausgefranst, minimal neben dem Mittelpunkt der Kugel (`FELT_WEAR`).
  - **Ausgewaschener Fleck** darum: heller und grauer (die Fasern sind flachgedrückt), unregelmäßig gelappt, etwas glatter und mit schwachem Schimmer unter den Lampen, Radius ca. 7,5 cm und nur halb so stark wie in der ersten Fassung (`FELT_WASH`).
  Beide sind mit Absicht deutlicher als die Flecken.
- **Drei Wasserflecken** (Rotwein, vergeblich ausgewaschen): jeder hat einen **unregelmäßigen, langgezogenen, gelappten Umriss** wie eine verlaufene Pfütze (Form, Länge und Drehung je Fleck verschieden), innen minimal heller und grauer, am Rand ein feiner Ring, der **an manchen Stellen kräftig ist und an anderen fehlt**, mit einem schwächeren zweiten Ring innen (einer mit einem Hauch Rot), matt (Rauigkeit 1,0). Sehr dezent, man sieht sie erst beim Hinsehen.
- Rein optisch, die Reibung ändert sich nicht.

## Fester Raumnebel

- **Linearer Nebel von 1 m bis 12 m** (`FOG_NEAR`, `FOG_FAR`): Ab 1 m beginnt er, bei 12 m ist der Dunst am dichtesten (aber nie komplett deckend).
- **Neutral-grauer Dunst** (`FOG_COLOR`, bewusst dunkel). Nebelfarbe wird von Three.js nicht beleuchtet: ein heller Nebel hellt den ganzen Raum auf, deshalb ist er an die dunkle Stimmung angepasst. Er deckt maximal 60 % (`FOG_MAX_OPACITY`). Es gibt keinen Vignetten-Effekt (kein „Taschenlampen-Look“).
- **Beleuchtung des Raums:** Haupt-Lichtquellen sind die drei Deckenleuchten über dem Tisch. Nur ein sehr schwaches, warmes Umgebungslicht (`ROOM_AMBIENT_*`) lässt die Wände als Schemen erahnen. Der Raum bleibt dunkel, gedämpft und weich.

## Offene Punkte

- Wanddekoration (Poster, Tapete, Fenster).
- Die Tür ist eine Attrappe: kein Foyer dahinter (kostete zu viel Bildrate), sie öffnet sich nicht.
- Feintuning von Armlänge, Höhe und Verteilung der Wandleuchten und des Abstands der Deckenleuchten.

## Lichtschalter und Putzlicht

Rechts neben der Tür sitzt ein US-Kippschalter der 50er auf einer Messingplatte mit rotem Kontrolllämpchen (oben = an). Er schaltet das Putzlicht: kaltes Licht von überall, Röhren an der Decke, dünnerer Rauch; beim Start flackern die Röhren kurz. Im Mehrspieler gilt es für alle (Tabelle `lights`). Werte in `src/light-switch-constants.js`, Code in `src/light-switch.js`.
