// Alle Texte an einer Stelle. Für Englisch einen Block „en“ mit denselben Schlüsseln ergänzen.
export const VERSION = "1.0.0";
const TEXTE = {
  de: {
    name: "Puzzle Maker", start: "Mach aus deinem Foto ein Puzzle", fotoWaehlen: "Foto wählen", fotoInfo: "Aus der Mediathek oder mit der Kamera", beispiele: "Oder ein Beispielbild",
    bergsee: "Bergsee", ballons: "Ballons", riff: "Korallenriff",
    angefangen: "Deine Puzzles", weiter: "Weiter puzzeln", fertigText: n => `Geschafft, ${n} Teile`, loeschen: "Löschen", loeschenFrage: "Dieses Puzzle löschen?", loeschenInfo: "Bild und Fortschritt werden von diesem Gerät entfernt.", nein: "Nein",
    ausschnitt: "Ausschnitt", ausschnittInfo: "Bild mit dem Finger verschieben, mit zwei Fingern vergrößern", format: "Format", quer: "Quer", hoch: "Hoch", groesse: "Vergrößern",
    teile: "Wie viele Teile?", drehen: "Teile drehen", drehenInfo: "Schwerer: Teile sind verdreht", generieren: "Generieren", zurueck: "Zurück",
    fortschritt: (a, n) => `${a} von ${n} Teilen`, menue: "Menü", vorschau: "Vorschau", rand: "Rand sortieren", nurRand: "Nur Rand", aufraeumen: "Aufräumen", alles: "Alles zeigen", schrittZurueck: "Zurück", schrittVor: "Vor",
    anleitung: "So geht’s", einstellungen: "Einstellungen", spaeter: "Später weiter", spaeterInfo: "Dein Stand bleibt gespeichert", abbrechen: "Puzzle abbrechen", abbrechenInfo: "Neues Bild und Teilezahl wählen",
    abbrechenFrage: "Puzzle abbrechen?", abbrechenWarnung: "Der Fortschritt geht verloren. Danach kannst du ein neues Bild wählen.", abbrechenJa: "Ja, abbrechen",
    ton: "Klick beim Einrasten", naehe: "Einrasten", genau: "Genau", normal: "Normal", leicht: "Leicht", umrisse: "Umrisse im Rahmen", umrisseInfo: "Zeigt, wo welches Teil hingehört", licht: "Aussehen", auto: "Automatisch", hell: "Hell", dunkel: "Dunkel", unterlage: "Unterlage", unterlageInfo: "Holztisch, Steinboden und mehr", holz: "Holztisch", nussbaum: "Dunkles Holz", stein: "Steinboden", marmor: "Marmor", filz: "Filz", leinen: "Leinen", wach: "Bildschirm bleibt an",
    a1: "Verschieben", a1t: "Teil mit einem Finger ziehen. Passt es, rastet es ein.", a2: "Drehen", a2t: "Zwei Finger auf dem Teil drehen. Doppelt tippen dreht um ein Viertel.", a5: "Umdrehen", a5t: "Liegt ein Teil verkehrt herum, doppelt darauf tippen.", a3: "Vergrößern", a3t: "Drei Finger auseinander- oder zusammenziehen. Auf freier Fläche reichen zwei.", a4: "Hilfen", a4t: "Aufräumen ordnet alle Teile. Mit „Zurück“ liegt alles wieder wie vorher.",
    maus: "Mit der Maus: ziehen, Doppelklick dreht oder wendet, Mausrad vergrößert.", los: "Los geht’s", schliessen: "Fertig",
    geschafft: "Geschafft!", geschafftInfo: n => `Alle ${n} Teile liegen richtig.`, ohneFugen: "Bild ohne Fugen", mitFugen: "Mit Fugen", neu: "Neues Puzzle", randFertig: "Der Rand ist fertig. Alle Teile sind wieder da.",
    fehlerBild: "Dieses Bild lässt sich nicht öffnen. Bitte wähle ein anderes.", fehlerSpeicher: "Der Stand lässt sich gerade nicht speichern. Vielleicht ist der Speicher voll oder ein privates Fenster offen.",
    privat: "Deine Fotos bleiben auf diesem Gerät.", neueVersion: "Neue Version laden", installieren: "Als App: in Safari auf „Teilen“ und „Zum Home-Bildschirm“ tippen.", urheber: "© 2026 Dario Lanz und Kim Wrzesinski", version: v => `Version ${v}`,
  },
};
export const sprache = "de";
export const t = (k, ...w) => { const x = TEXTE[sprache][k]; return typeof x === "function" ? x(...w) : x ?? k; };
