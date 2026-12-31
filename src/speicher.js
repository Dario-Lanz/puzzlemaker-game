// Spielstände und Bilder nur auf diesem Gerät: IndexedDB für Puzzles, localStorage für Einstellungen
let offen = null;
const db = () => offen ||= new Promise((ja, nein) => {
  const a = indexedDB.open("puzzlemaker", 1);
  a.onupgradeneeded = () => { a.result.createObjectStore("stand", { keyPath: "id" }); a.result.createObjectStore("bild", { keyPath: "id" }); };
  a.onsuccess = () => { a.result.onclose = () => { offen = null; }; ja(a.result); }; a.onerror = () => { offen = null; nein(a.error); };
});
const tu = async (lager, art, f) => { const d = await db(); return new Promise((ja, nein) => { const v = d.transaction(lager, art), r = f(...lager.map(n => v.objectStore(n))); v.oncomplete = () => ja(r?.result); v.onerror = v.onabort = () => nein(v.error); }); };

export const liste = async () => (await tu(["stand"], "readonly", s => s.getAll())).sort((a, b) => b.zeit - a.zeit);
export const holeBild = async id => { const b = await tu(["bild"], "readonly", s => s.get(id)); return b && new Blob([b.daten], { type: b.art }); };
// Ganzes Foto und Einstellungen für „Noch einmal“, fehlt bei Puzzles von vor 1.6.1
export const holeGanz = async id => (await tu(["bild"], "readonly", s => s.get(id)))?.ganz;
export const neu = (eintrag, daten, art, ganz) => tu(["stand", "bild"], "readwrite", (s, b) => { s.put(eintrag); b.put({ id: eintrag.id, daten, art, ganz }); });
export const sichere = eintrag => tu(["stand"], "readwrite", s => { s.put(eintrag); });
export const loesche = id => tu(["stand", "bild"], "readwrite", (s, b) => { s.delete(id); b.delete(id); });

const VORGABE = { rahmen: true, ton: true, hinweis: true, naehe: "normal", umrisse: false, licht: "auto", unterlage: "holz", wach: true, scrollen: "auto", verdraengt: true, schaleSchiebt: true, vorlage: { an: true, x: 0.5, y: 0.5, b: 0 }, erklaert: false };
export const einst = { ...VORGABE };
try { Object.assign(einst, JSON.parse(localStorage.getItem("puzzlemaker.einst") || "{}")); } catch {}
// Ein Modus stellt nur diese Einstellungen gemeinsam um. Wer eine davon selbst ändert, ist bei „Eigene“
export const MODI = { einfach: { rahmen: true, umrisse: false, hinweis: true, naehe: "normal" }, profi: { rahmen: false, umrisse: false, hinweis: false, naehe: "aus" } };
const auszug = () => Object.fromEntries(Object.keys(MODI.einfach).map(k => [k, einst[k]]));
einst.modus ||= "eigene";
export function setzeModus(m) { if (einst.modus === "eigene") einst.eigene = auszug(); Object.assign(einst, MODI[m] || einst.eigene); setze("modus", m); }
export function setze(k, w) { einst[k] = w; if (k in MODI.einfach) { einst.modus = "eigene"; einst.eigene = auszug(); } try { localStorage.setItem("puzzlemaker.einst", JSON.stringify(einst)); } catch {} }
