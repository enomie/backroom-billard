# Mikrofonplatz für die Sängerin (Planung)

> **Status: geplant, nichts davon umgesetzt.**

## Ziel

Neben den Instrumenten steht ein Mikrofon. Wer dort Platz nimmt, wird **live** von allen im Multiplayer-Raum gehört, mit dem Ton **vom Mikrofon aus** (Richtung und Entfernung folgen der Kamera, wie beim Flügel).

## Technik

- **Ton:** WebRTC (Opus), direkt vom Browser der Sängerin zu jedem Gast im Raum. **Nicht** durch SpacetimeDB.
- **SpacetimeDB vermittelt nur:** wer am Mikrofon steht (Tabelle `mic` mit `sit_mic` / `leave_mic`, Regeln wie beim Flügel) und die Nachrichten zum Verbindungsaufbau (Angebot, Antwort, ICE-Kandidaten), jeweils nur an den Empfänger.
- **Eigener Server:** nichts Neues, nur HTTPS (ohne das gibt der Browser kein Mikrofon frei).
- **Wiedergabe:** eingehender Strom → `MediaStreamAudioSourceNode` → Panner am Mikrofon (`createSoundPanner` in `audio.js`) → Master. In Chrome muss der Strom vermutlich zusätzlich an einem stummen `<audio>` hängen, damit er durch Web Audio läuft.
- **Aufnahme:** `getUserMedia` erst beim Hinsetzen. Für Gesang Rauschunterdrückung und automatische Pegelregelung **aus**.

## Verhalten

- Es steht immer nur **eine** Person am Mikrofon. Aufstehen, Verlassen des Raums oder 10 s ohne Lebenszeichen geben es frei und stoppen die Aufnahme.
- Wer am Billardtisch dran ist, kann nicht ans Mikrofon (wie beim Flügel).
- Wer später dazukommt, bekommt sofort eine Verbindung.
- Die Sängerin hört sich nicht selbst über den Raum und trägt **Kopfhörer** (sonst Echo).
- Jeder Gast sieht, wer singt, und kann das Mikrofon **für sich stumm schalten** (es ist die echte Stimme einer fremden Person).
- Einzelspieler: kein Mikrofon.

## Offene Punkte

- **Gleichlauf mit dem Flügel:** Die Sängerin hört die Töne verspätet, ihre Stimme kommt nochmals verspätet an. Bei den Zuhörern hängt die Stimme also hinter dem Klavier. Idee: Instrumente bei den Zuhörern um denselben Betrag verzögern, solange jemand singt. Erst messen.
- **IP-Adressen:** Bei Direktverbindungen sehen sich die Gäste gegenseitig. Alternative: alles über einen TURN-Server leiten (`iceTransportPolicy: "relay"`).
- **TURN-Anbieter:** für Netze ohne Direktverbindung (Mobilfunk, Firmen) nötig; extern, mit kurzlebigen Zugangsdaten. Anbieter und Kosten offen.
- **Zuhörerzahl:** Die Sängerin lädt für jeden einzeln hoch. Grenze im Test bestimmen; darüber bräuchte es einen externen Medienserver.
- **Aussehen und Platz:** Mikrofon mit Ständer, wo im Raum, Kamerablick, Kopf der Sängerin am Mikrofon.

## Schritte

1. **Test ohne Spiel-Umbau:** eine Sängerin, ein Zuhörer, zwei verschiedene Netze. Verbindung, Klang und Verzögerung messen, mit und ohne Flügel.
2. Modul: `mic`-Tabelle und Verbindungsnachrichten.
3. Client: Aufnahme, Verbindungen, Wiedergabe im Raum, Stummschalter.
4. Mikrofon-Modell, Sitzplatz, Texte in allen Sprachen.
