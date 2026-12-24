// Alle Texte an einer Stelle. Für Englisch einen Block „en“ mit denselben Schlüsseln ergänzen.
export const VERSION = "1.3.1";
const TEXTE = {
  de: {
    name: "Puzzle Maker", start: "Mach aus deinem Foto ein Puzzle", fotoWaehlen: "Foto wählen", fotoInfo: "Aus der Mediathek oder mit der Kamera", beispiele: "Oder ein Beispielbild",
    bergsee: "Bergsee", ballons: "Ballons", riff: "Korallenriff",
    angefangen: "Deine Puzzles", weiter: "Weiter puzzeln", fertigText: n => `Geschafft, ${n} Teile`, loeschen: "Löschen", loeschenFrage: "Dieses Puzzle löschen?", loeschenInfo: "Bild und Fortschritt werden von diesem Gerät entfernt.", nein: "Nein",
    ausschnitt: "Ausschnitt", ausschnittInfo: "Bild mit dem Finger verschieben, mit zwei Fingern vergrößern", format: "Format", quer: "Quer", hoch: "Hoch", groesse: "Vergrößern",
    teile: "Wie viele Teile?", eigene: "Eigene", eigeneInfo: (a, b) => `Oder eine eigene Zahl von ${a} bis ${b}.`, teileGenau: n => `Ergibt ${n} Teile.`, teileViele: "Die Teile sind klein, zum Puzzeln mit zwei Fingern vergrößern.", drehen: "Verdrehte Teile", drehenInfo: "Schwerer: Teile liegen auch auf der Seite oder auf dem Kopf", generieren: "Generieren", zurueck: "Zurück",
    fortschritt: (a, n) => `${a} von ${n} Teilen`, menue: "Menü", vorlage: "Vorlage", vorlageZu: "Vorlage schließen", vorschau: "Im Rahmen", rand: "Rand sortieren", nurRand: "Nur Rand", aufraeumen: "Aufräumen", aufraeumenInfo: "Alle Teile liegen gerade nebeneinander", randInfo: "Randteile liegen ganz außen", unordnung: "Unordnung", unordnungInfo: "Alles liegt wieder wie am Anfang", ordnung: "Ordnen",
    schalen: "Schalen", schaleName: n => `Schale ${n}`, schaleNeu: "Neue Schale", eigeneSchalen: "Deine Schalen", schalenLeer: "Noch keine. Lege eine an und sortiere Teile hinein.", amRand: "Am Rand", aufTisch: "Auf dem Tisch", farbeAendern: "Farbe ändern", nameSchale: "Name der Schale",
    sammeln: "Einsammeln", sammelnInfo: n => `Teile antippen: Sie fliegen in „${n}“`, verbunden: "Verbundene Teile bleiben auf dem Tisch.", schaleWegFrage: "Diese Schale löschen?", schaleWegInfo: "Die Teile darin liegen danach wieder lose.",
    alle: "Alle", nurRandKurz: "Rand", farbe: (i, n) => `Farbe ${i}, ${n} Teile`, vorschlag: "Die Teile sind hier sehr klein.", vorschlagJa: "In die Schale legen", schliessenX: "Schließen", alles: "Ganzer Tisch", allesDa: "Du siehst schon den ganzen Tisch. Der Knopf hilft, wenn du vergrößert hast.", schrittZurueck: "Zurück", schrittVor: "Vor",
    anleitung: "So geht’s", einstellungen: "Einstellungen", spaeter: "Später weiter", spaeterInfo: "Dein Stand bleibt gespeichert", abbrechen: "Puzzle abbrechen", abbrechenInfo: "Neues Bild und Teilezahl wählen",
    abbrechenFrage: "Puzzle abbrechen?", abbrechenWarnung: "Der Fortschritt geht verloren. Danach kannst du ein neues Bild wählen.", abbrechenJa: "Ja, abbrechen",
    ton: "Klick beim Einrasten", naehe: "Einrasten", genau: "Genau", normal: "Normal", leicht: "Leicht", umrisse: "Umrisse im Rahmen", umrisseInfo: "Zeigt, wo welches Teil hingehört", licht: "Aussehen", auto: "Automatisch", hell: "Hell", dunkel: "Dunkel", unterlage: "Unterlage", unterlageInfo: "Holztisch, Steinboden und mehr", holz: "Holztisch", nussbaum: "Dunkles Holz", stein: "Steinboden", marmor: "Marmor", filz: "Filz", leinen: "Leinen", wach: "Bildschirm bleibt an",
    a1: "Verschieben", a1t: "Teil mit einem Finger ziehen. Passt es, rastet es ein. Randteile legen sich an die Linie an.", a2: "Drehen", a2t: "Teil mit einem Finger halten, zweiten Finger dazulegen und drehen. Doppelt tippen dreht um ein Viertel.", a5: "Umdrehen", a5t: "Liegt ein Teil verkehrt herum, doppelt darauf tippen.", a3: "Vergrößern", a3t: "Zwei Finger auseinander- oder zusammenziehen.", a4: "Vorlage", a4t: "Das Originalbild. Du kannst es verschieben und vergrößern.", a6: "Schalen", a6t: "Halten viele Teile in Ordnung. Lege eigene an, zieh Teile hinein und wieder heraus.",
    maus: "Mit der Maus: ziehen, Doppelklick dreht oder wendet, Mausrad vergrößert.", los: "Los geht’s", schliessen: "Fertig",
    geschafft: "Geschafft!", geschafftInfo: n => `Alle ${n} Teile liegen richtig.`, ohneFugen: "Bild ohne Fugen", mitFugen: "Mit Fugen", neu: "Neues Puzzle", randFertig: "Der Rand ist fertig. Alle Teile sind wieder da.",
    fehlerBild: "Dieses Bild lässt sich nicht öffnen. Bitte wähle ein anderes.", fehlerSpeicher: "Der Stand lässt sich gerade nicht speichern. Vielleicht ist der Speicher voll oder ein privates Fenster offen.",
    privat: "Deine Fotos bleiben auf diesem Gerät.", neueVersion: "Neue Version laden", installieren: "Als App: in Safari auf „Teilen“ und „Zum Home-Bildschirm“ tippen.", urheber: "© 2026 Dario Lanz", version: v => `Version ${v}`,
  },
};
export const sprache = "de";
export const t = (k, ...w) => { const x = TEXTE[sprache][k]; return typeof x === "function" ? x(...w) : x ?? k; };
