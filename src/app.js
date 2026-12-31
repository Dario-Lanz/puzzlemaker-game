import { t, VERSION } from "./texte.js";
import { ANZAHLEN, KLEINST, GROESST, raster, zerlege, naehtePfad, zeichnePfad } from "./formen.js";
import { Spiel } from "./spiel.js";
import { FARBEN } from "./feldschalen.js";
import { Tisch } from "./tisch.js";
import * as speicher from "./speicher.js";
import { einst, setze, setzeModus } from "./speicher.js";
import { BEISPIELE, FOTOS, beispiel } from "./beispiele.js";
import * as ton from "./ton.js";
import { muster } from "./unterlagen.js";

const $ = id => document.getElementById(id);
const FOTO_MAX = 2400, BILD_MAX = 2400;
const P = { foto: '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.6"/><path d="M8 6l1.4-2.4h5.2L16 6"/>', menue: '<path d="M4 7h16M4 12h16M4 17h16"/>', auge: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', rand: '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="8" y="8" width="8" height="8" rx="1"/>', nurRand: '<path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/><path d="M8.5 12h7"/>', ordnen: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', alles: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2"/>', frage: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.4a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2.9-1.2 1.9M12 17v.1"/>', regler: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>', spaeter: '<path d="M6 4h12v16l-6-4.5L6 20z"/>', weg: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', kreuz: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>', weiter: '<path d="M8 5l11 7-11 7z"/>', laden: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>', zurueck: '<path d="M15 5l-7 7 7 7"/>', bild: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 18l5.5-5 3.5 3 3-2.5 4.5 4"/>', schale: '<path d="M3 12h18l-2 7a2 2 0 0 1-2 1.5H7A2 2 0 0 1 5 19z"/><rect x="6" y="4" width="5" height="5" rx="1" transform="rotate(-12 8.5 6.5)"/><rect x="13.5" y="3.5" width="5" height="5" rx="1" transform="rotate(16 16 6)"/>', unordnung: '<rect x="3" y="4" width="7" height="7" rx="1.5" transform="rotate(-18 6.5 7.5)"/><rect x="14" y="3" width="7" height="7" rx="1.5" transform="rotate(24 17.5 6.5)"/><rect x="4" y="14" width="7" height="7" rx="1.5" transform="rotate(32 7.5 17.5)"/><rect x="14" y="13.5" width="7" height="7" rx="1.5" transform="rotate(-10 17.5 17)"/>', plus: '<path d="M12 5v14M5 12h14"/>', amRand: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16M18 8v.1M18 12v.1M18 16v.1"/>', aufTisch: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="9" y="7" width="6" height="5"/><ellipse cx="8" cy="16.2" rx="2.2" ry="1.4"/><ellipse cx="16" cy="16.2" rx="2.2" ry="1.4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/>', redo: '<path d="M16 5l4 4-4 4"/><path d="M20 9H10a5.5 5.5 0 0 0 0 11h5"/>', tisch: '<path d="M3 8h18M5 8v11M19 8v11M3 8l3-4h12l3 4"/>' };
const bild = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
const leinwand = (b, h) => { const c = document.createElement("canvas"); c.width = Math.round(b); c.height = Math.round(h); return c; };

let jetzt = null, neueFassung = false, spaet = 0, warnung = false, wachhalter = null, foto = null, fotoDaten = null, schnitt = null;
const tisch = new Tisch($("flaeche"), () => einst, melde);
tisch.rand = () => { const h = $("hilfen"), u = h && getComputedStyle(h).position === "absolute" ? h.offsetHeight : 0; return [$("leiste").offsetHeight, jetzt?.spiel?.fertig() ? 225 : u]; };

// ---------- Grundlagen ----------
function zeige(id) { for (const s of ["start", "einrichten", "puzzle"]) $(s).hidden = s !== id; document.body.classList.toggle("spielt", id === "puzzle"); scrollTo(0, 0); wachen(); }
function aussehen() { const d = einst.licht === "dunkel" || einst.licht === "auto" && matchMedia("(prefers-color-scheme: dark)").matches; Object.assign(document.documentElement.dataset, { licht: d ? "dunkel" : "hell" }); tisch.alt = true; tisch.neu(); document.querySelector("meta[name=theme-color]").content = d ? "#2a2622" : "#fffaf2"; }
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", aussehen);
let meldeUhr = 0; function sage(text, ms = 3500) { const m = $("meldung"); m.textContent = text; m.hidden = false; clearTimeout(meldeUhr); meldeUhr = setTimeout(() => { m.hidden = true; }, ms); }
async function wachen() {
  const soll = einst.wach && jetzt && !$("puzzle").hidden && !document.hidden;
  try { if (soll && !wachhalter && navigator.wakeLock) { wachhalter = await navigator.wakeLock.request("screen"); wachhalter.addEventListener("release", () => { wachhalter = null; }); } else if (!soll && wachhalter) await wachhalter.release(); } catch { wachhalter = null; }
}
let mausDa = false; addEventListener("pointermove", e => { if (e.pointerType === "mouse") mausDa = true; });
// Rechner mit Maus oder Trackpad als Hauptbedienung, feiner Zeiger: irgendeine Maus angeschlossen
const amRechner = () => matchMedia("(hover: hover) and (pointer: fine)").matches, feinerZeiger = () => mausDa || matchMedia("(any-pointer: fine)").matches, istMac = /mac/i.test(navigator.platform || "");
const TASTE = { menue: "Esc", schrittZurueck: istMac ? "⌘Z" : "Strg+Z", schrittVor: istMac ? "⇧⌘Z" : "Strg+Y", vorlage: "V", schalen: "S", ordnung: "O", alles: "0" };
function fenster(html, breit = false) { const f = $("fenster"); f.className = breit ? "breit" : ""; f.innerHTML = `<div class="inhalt">${html}</div>`; if (!f.open) f.showModal(); f.scrollTop = 0; }
const zu = () => { if ($("fenster").open) $("fenster").close(); };
$("fenster").addEventListener("click", e => { if (e.target === $("fenster")) zu(); });
const punkt = (a, s, k, info, haupt) => `<button class="punkt${haupt ? " haupt" : ""}" data-a="${a}">${bild(s)}<span><b>${t(k)}</b>${info ? `<small>${t(info)}</small>` : ""}</span></button>`;
const titel = (k, zurueck) => `<div class="titel">${zurueck ? `<button class="knopf" data-a="${zurueck}">${bild("zurueck")}${t("zurueck")}</button>` : ""}<h2>${t(k)}</h2></div>`;
const schalter = (k, info, an) => `<button class="schalter" role="switch" aria-checked="${!!an}" data-a="schalte" data-k="${k}"><span><b>${t(k)}</b>${info ? `<small>${t(info)}</small>` : ""}</span><i></i></button>`;
// Ohne Einrasten zählt nichts mit, das verriete sonst richtige Teile
const stand = (a, n) => einst.naehe === "aus" ? t("anzahl", n) : t("fortschritt", a, n);
const auswahl = (k, w) => `<div><b>${t(k)}</b><div class="reihe">${w.map(x => `<button data-a="waehle" data-k="${k}" data-w="${x}" aria-pressed="${einst[k] === x}">${t(x)}</button>`).join("")}</div></div>`;

// ---------- Startbildschirm ----------
let bildchen = null;
async function start() {
  jetzt = null; zeige("start"); let l = []; try { l = await speicher.liste(); } catch { warnung = true; }
  $("start").innerHTML = `<div class="kopf"><div><h1>${t("name")}</h1><p class="leise">${t("start")}</p></div><button class="knopf" data-a="menue">${bild("menue")}${t("menue")}</button></div>
    ${neueFassung ? `<button class="knopf" data-a="neuLaden">${bild("laden")}${t("neueVersion")}</button>` : ""}
    <button class="gross" data-a="foto">${bild("foto")}<span><b>${t("fotoWaehlen")}</b><span>${t(amRechner() ? "fotoInfoRechner" : "fotoInfo")}</span></span></button>
    ${l.length ? `<section><h2>${t("angefangen")}</h2><div class="karten">${l.map(e => `<div class="stand"><button class="karte" data-a="oeffne" data-id="${e.id}"><img src="${e.klein}" alt=""><span>${e.fertig ? t("fertigText", e.n) : t("weiter")}</span><span class="leise">${e.fertig ? "" : stand(e.gelegt, e.n)}</span></button><button class="weg" data-a="loescheFrage" data-id="${e.id}" aria-label="${t("loeschen")}">${bild("weg")}</button></div>`).join("")}</div></section>` : ""}
    <section><h2>${t("beispiele")}</h2><div class="karten">${[...FOTOS, ...Object.keys(BEISPIELE)].map(n => `<button class="karte" data-a="beispiel" data-n="${n}"><img ${FOTOS.includes(n) ? `src="assets/klein-${n}.jpg"` : `data-b="${n}"`} alt=""><span>${t(n)}</span><span></span></button>`).join("")}</div></section>
    <div class="fuss leise"><p>${t("privat")}</p>${navigator.standalone === false ? `<p>${t("installieren")}</p>` : ""}<p>${t("urheber")} · ${t("version", VERSION)}</p></div>`;
  if (!bildchen) { await new Promise(r => setTimeout(r, 30)); bildchen = {}; for (const n in BEISPIELE) bildchen[n] = beispiel(n, 480).toDataURL("image/jpeg", 0.85); }
  for (const i of $("start").querySelectorAll("[data-b]")) i.src = bildchen[i.dataset.b];
}
async function ladeBeispiel(n) {
  try { const r = await fetch(`assets/foto-${n}.jpg`); if (!r.ok) throw 0; const d = await r.blob(); if (!$("start").hidden) await ladeFoto(d); }
  catch { fenster(`<p>${t("fehlerBeispiel")}</p><button class="knopf haupt" data-a="zu">${t("schliessen")}</button>`); }
}
async function ladeFoto(datei) {
  const u = URL.createObjectURL(datei);
  try {
    // Das img-Element beachtet die Ausrichtung aus den EXIF-Daten
    const i = new Image(); i.src = u; await i.decode(); const b = i.naturalWidth, h = i.naturalHeight; if (!b || !h) throw 0;
    const k = Math.min(1, FOTO_MAX / Math.max(b, h)), l = leinwand(b * k, h * k), c = l.getContext("2d"); c.imageSmoothingQuality = "high"; c.fillStyle = "#fff"; c.fillRect(0, 0, l.width, l.height); c.drawImage(i, 0, 0, l.width, l.height); einrichten(l);
  } catch { fenster(`<p>${t("fehlerBild")}</p><button class="knopf haupt" data-a="zu">${t("schliessen")}</button>`); } finally { URL.revokeObjectURL(u); }
}
$("datei").addEventListener("change", e => { const d = e.target.files[0]; e.target.value = ""; if (d) ladeFoto(d); });
// Foto ins Fenster ziehen oder einfügen. Während eines Puzzles passiert nichts, auch kein Verlassen der Seite.
{
  const frei = () => $("puzzle").hidden && !$("fenster").open, zeig = an => $("start").querySelector(".gross")?.classList.toggle("ziel", an), nimm = l => { const d = [...l || []].find(d => d.type.startsWith("image/") || /\.hei[cf]$/i.test(d.name)); if (d) ladeFoto(d); else if (l?.length) sage(t("keinBild")); };
  addEventListener("dragover", e => { e.preventDefault(); zeig(frei()); }); addEventListener("dragleave", e => { if (!e.relatedTarget) zeig(false); });
  addEventListener("drop", e => { e.preventDefault(); zeig(false); if (frei()) nimm(e.dataTransfer?.files); });
  addEventListener("paste", e => { if (frei() && e.clipboardData?.files.length) { e.preventDefault(); nimm(e.clipboardData.files); } });
}

// ---------- Ausschnitt und Teilezahl ----------
// wahl: Einstellungen vom letzten Mal, daten: das gespeicherte ganze Foto, damit es nicht jedes Mal neu komprimiert wird
function einrichten(l, wahl = {}, daten = null) {
  foto = l; fotoDaten = daten; const r = l.width / l.height, a = Math.max(r, 1 / r);
  schnitt = { format: a < 1.15 ? "1:1" : a < 1.42 ? "4:3" : "3:2", hoch: r < 1, teile: 24, drehen: true, z: 1, x: l.width / 2, y: l.height / 2, ...wahl, zeiger: new Map(), startwert: Math.floor(Math.random() * 2 ** 31) };
  zeige("einrichten"); $("einrichten").innerHTML = '<div id="zuschnitt"><canvas></canvas></div><div id="wahl"></div>'; const c = $("zuschnitt").firstChild;
  c.addEventListener("pointerdown", e => { e.preventDefault(); c.setPointerCapture(e.pointerId); schnitt.zeiger.set(e.pointerId, [e.clientX, e.clientY]); fasse(); });
  c.addEventListener("pointermove", e => { if (!schnitt?.zeiger.has(e.pointerId)) return; schnitt.zeiger.set(e.pointerId, [e.clientX, e.clientY]); const m = mitte(), g = schnitt.griff, p = passform(); schnitt.z = grenzeZ(g.ab && m.ab ? g.z * m.ab / g.ab : g.z); const k = p.k0 * schnitt.z; schnitt.x = g.px - (m.x - p.mx) / k; schnitt.y = g.py - (m.y - p.my) / k; maleSchnitt(true); });
  for (const n of ["pointerup", "pointercancel"]) c.addEventListener(n, e => { if (schnitt?.zeiger.delete(e.pointerId) && schnitt.zeiger.size) fasse(); });
  c.addEventListener("wheel", e => { e.preventDefault(); schnitt.z = grenzeZ(schnitt.z * Math.exp(-e.deltaY * 0.002)); maleSchnitt(true); }, { passive: false });
  for (const n of ["touchstart", "touchmove", "gesturestart", "gesturechange"]) c.addEventListener(n, e => e.preventDefault(), { passive: false });
  new ResizeObserver(() => maleSchnitt()).observe(c); zeichneWahl(); maleSchnitt();
}
const grenzeZ = z => Math.max(1, Math.min(5, z));
const mitte = () => { const l = [...schnitt.zeiger.values()], r = $("zuschnitt").getBoundingClientRect(), x = l.reduce((s, p) => s + p[0], 0) / l.length, y = l.reduce((s, p) => s + p[1], 0) / l.length; return { x: x - r.left, y: y - r.top, ab: l.length > 1 ? Math.hypot(l[0][0] - x, l[0][1] - y) : 0 }; };
function fasse() { const m = mitte(), p = passform(), k = p.k0 * schnitt.z; schnitt.griff = { z: schnitt.z, ab: m.ab, px: schnitt.x + (m.x - p.mx) / k, py: schnitt.y + (m.y - p.my) / k }; }
const verhaeltnis = () => { const [a, b] = schnitt.format.split(":").map(Number); return schnitt.hoch ? b / a : a / b; };
function passform() { const q = $("zuschnitt").getBoundingClientRect(), r = verhaeltnis(), b = Math.min(q.width * 0.9, q.height * 0.9 * r), h = b / r; return { b, h, mx: q.width / 2, my: q.height / 2, k0: Math.max(b / foto.width, h / foto.height), q }; }
function maleSchnitt(regler) {
  if (!schnitt || $("einrichten").hidden) return; const c = $("zuschnitt").firstChild, p = passform(), d = Math.min(devicePixelRatio || 1, 2), x = c.getContext("2d"); if (!p.q.width) return;
  const k = p.k0 * schnitt.z, hb = p.b / k / 2, hh = p.h / k / 2; schnitt.x = Math.max(hb, Math.min(foto.width - hb, schnitt.x)); schnitt.y = Math.max(hh, Math.min(foto.height - hh, schnitt.y));
  c.width = p.q.width * d; c.height = p.q.height * d; x.scale(d, d); const zeichne = () => x.drawImage(foto, p.mx - schnitt.x * k, p.my - schnitt.y * k, foto.width * k, foto.height * k);
  x.globalAlpha = 0.28; zeichne(); x.globalAlpha = 1; x.save(); x.beginPath(); x.rect(p.mx - p.b / 2, p.my - p.h / 2, p.b, p.h); x.clip(); zeichne();
  const art = [p.b, p.h, schnitt.teile].join(); if (schnitt.art !== art) { schnitt.art = art; const f = schnitt.form = zerlege({ B: p.b, H: p.h, ...raster(p.b, p.h, schnitt.teile), startwert: schnitt.startwert }); schnitt.linien = new Path2D(); for (const n of f.naehte) naehtePfad(schnitt.linien, n); }
  const fein = Math.min(1, schnitt.form.u / 22); x.translate(p.mx - p.b / 2, p.my - p.h / 2); x.lineWidth = 2.4 * fein; x.strokeStyle = "rgba(0,0,0,.3)"; x.stroke(schnitt.linien); x.lineWidth = fein; x.strokeStyle = "rgba(255,255,255,.75)"; x.stroke(schnitt.linien); x.restore(); x.lineWidth = 2; x.strokeStyle = "#fff"; x.strokeRect(p.mx - p.b / 2, p.my - p.h / 2, p.b, p.h);
  if (regler && $("zoom")) $("zoom").value = schnitt.z;
}
function zeichneWahl() {
  const s = schnitt, r = verhaeltnis(), d = (a, k, w, an, text) => `<button data-a="${a}" data-k="${k}" data-w="${w}" aria-pressed="${an}">${text}</button>`;
  $("wahl").innerHTML = `<div><button class="knopf" data-a="start">${bild("zurueck")}${t("zurueck")}</button></div>
    <div><h2>${t("ausschnitt")}</h2><div class="reihe">${["4:3", "3:2", "1:1"].map(f => d("schnitt", "format", f, s.format === f, f)).join("")}${s.format === "1:1" ? "" : ["quer", "hoch"].map(f => d("schnitt", "hoch", f, s.hoch === (f === "hoch"), t(f))).join("")}</div><label for="zoom" class="leise">${t("groesse")}</label><input id="zoom" type="range" min="1" max="5" step="0.01" value="${s.z}" aria-label="${t("groesse")}"></div>
    <div><h2>${t("teile")}</h2><div class="reihe drei">${ANZAHLEN.map(n => d("schnitt", "teile", n, s.teile === n, raster(1000 * r, 1000, n).anzahl)).join("")}<input id="eigene" type="number" inputmode="numeric" min="${KLEINST}" max="${GROESST}" placeholder="${t("eigene")}" aria-label="${t("eigeneInfo", KLEINST, GROESST)}" value="${ANZAHLEN.includes(s.teile) ? "" : s.teile}"></div><p id="teileInfo" class="leise"></p></div>
    <button class="schalter" role="switch" aria-checked="${s.drehen}" data-a="schnitt" data-k="drehen"><span><b>${t("drehen")}</b><small>${t("drehenInfo")}</small></span><i></i></button>
    <button class="knopf haupt" data-a="generiere">${t("generieren")}</button>`;
  $("zoom").addEventListener("input", e => { s.z = +e.target.value; maleSchnitt(); });
  // Beim Tippen nicht neu aufbauen, sonst ginge die Tastatur zu
  $("eigene").addEventListener("input", e => { const n = Math.round(+e.target.value); if (!n) return; s.teile = Math.max(KLEINST, Math.min(GROESST, n)); for (const b of $("wahl").querySelectorAll("[data-k=teile]")) b.setAttribute("aria-pressed", +b.dataset.w === s.teile); teileInfo(); maleSchnitt(); });
  $("eigene").addEventListener("change", e => { if (e.target.value) e.target.value = s.teile; });
  $("eigene").addEventListener("keydown", e => { if (e.key === "Enter") e.target.blur(); });
  teileInfo();
}
function teileInfo() {
  const n = schnitt.teile, r = raster(1000 * verhaeltnis(), 1000, n).anzahl, eigen = !ANZAHLEN.includes(n); $("eigene").classList.toggle("an", eigen);
  $("teileInfo").textContent = [eigen ? t("teileGenau", r) : "", r >= 500 ? t("teileViele") : ""].filter(Boolean).join(" ") || t("eigeneInfo", KLEINST, GROESST);
}

// ---------- Puzzle ----------
function leiste() {
  const b = (a, s, k, an) => `<button data-a="${a}"${an === undefined ? "" : ` aria-pressed="${an}"`}${TASTE[a] && feinerZeiger() ? ` title="${t("taste", TASTE[a])}"` : ""}>${bild(s)}${t(k)}</button>`, f = jetzt?.spiel.fertig();
  $("leiste").innerHTML = `${b("menue", "menue", "menue")}${f ? "" : b("schrittZurueck", "undo", "schrittZurueck") + b("schrittVor", "redo", "schrittVor")}<div id="stand"></div>${f ? "" : `<div id="hilfen">${b("vorlage", "bild", "vorlage", einst.vorlage.an)}${einst.rahmen ? b("vorschau", "auge", "vorschau", tisch.vorschau) : ""}${randKnopf() ? b("nurRand", "nurRand", "nurRand", tisch.nurRand) : ""}${b("schalen", "schale", "schalen")}${b("ordnung", "ordnen", "ordnung")}${b("alles", "alles", "alles")}</div>`}`; zaehle(); schritte(); vorlage(); auswahlleiste();
}
const randKnopf = () => !jetzt.spiel.randFertig() && !jetzt.spiel.s.schale;
// ---------- Schale: Auswahl nach Rand und Farben ----------
tisch.auswahlHoehe = () => $("schale").offsetHeight;
tisch.sicher = () => $("schale").classList.contains("seite") ? parseFloat(getComputedStyle($("schale")).paddingRight) - 8 || 0 : 0;
tisch.vorlageOrt = () => $("vorlage").hidden ? null : $("vorlage").ort;
// Liegt die Vorlage auf einer Schale, gleitet sie auf den nächsten freien Platz. Ist nirgends Platz, bleibt sie
tisch.vorlageWeicht = () => {
  const k = $("vorlage"), r = tisch.vorlageOrt(); if (!r || !tisch.feldAn()) return; const g = tisch.feldGroesse() * tisch.v.k, l = tisch.schalen().map(q => [tisch.v.x + q.x * tisch.v.k, tisch.v.y + q.y * tisch.v.k]), v = einst.vorlage, b0 = $("puzzle").clientWidth, h0 = $("puzzle").clientHeight;
  const frei = (x, y) => l.every(([X, Y]) => X + g * 0.52 <= x || X - g * 0.52 >= x + r.width || Y + g * 0.42 + 14 <= y || Y - g * 0.44 >= y + r.height); if (frei(r.left, r.top)) return;
  const x0 = 8, x1 = tisch.frei.b - r.width - 16, y0 = $("leiste").offsetHeight + 16, y1 = tisch.frei.o + tisch.frei.h - r.height - 16; let best = null;
  for (let a = 0; a <= 60; a++) for (let b = 0; b <= 60; b++) { const x = x0 + (x1 - x0) * a / 60, y = y0 + (y1 - y0) * b / 60, w = Math.hypot(x - r.left, y - r.top); if (x1 >= x0 && y1 >= y0 && (!best || w < best[0]) && frei(x, y)) best = [w, x, y]; }
  if (!best) return; v.x = (best[1] + r.width / 2) / b0; v.y = (best[2] + r.height / 2) / h0; k.classList.add("gleitet"); setTimeout(() => k.classList.remove("gleitet"), 360); vorlage(); setze("vorlage", v);
};
// Vorlage eingeblendet oder bewegt, oder der ganze Tisch ist wieder zu sehen
const vorlageLiegt = still => { if (einst.verdraengt) tisch.macheVorlageFrei(still); else if (einst.schaleSchiebt) tisch.vorlageWeicht(); };
// Hinweis neben den Teilen, die gerade eingerastet sind: nur bei den ersten drei Malen in jedem Puzzle
let sitzen = [], sitztUhr = 0;
const sitztWeg = () => { sitzen = []; $("sitzt").hidden = true; };
function zeigeSitzt() {
  if (!sitzen.length || !tisch.spiel) return; const k = $("sitzt"), F = tisch.spiel.form, v = tisch.v, f = tisch.frei, u = F.u * v.k * 0.7, X = sitzen.map(i => v.x + F.teile[i].hx * v.k), Y = sitzen.map(i => v.y + F.teile[i].hy * v.k);
  const oben = Math.min(...Y) - u - 8, unten = Math.max(...Y) + u + 8, b = k.offsetWidth, h = k.offsetHeight, V = tisch.vorlageOrt(), x = Math.max(8, Math.min(f.b - b - 8, (Math.min(...X) + Math.max(...X) - b) / 2)), passt = y => y >= f.o + 6 && y + h <= f.o + f.h - 6;
  // Lieber darüber. Darunter, wenn oben kein Platz ist oder dort die Vorlage liegt
  const l = [oben - h, unten].filter(passt), frei = l.find(y => !V || x + b < V.left || x > V.right || y + h < V.top || y > V.bottom); k.style.left = x + "px"; k.style.top = (frei ?? l[0] ?? Math.max(f.o + 6, Math.min(f.o + f.h - h - 6, oben - h))) + "px";
}
tisch.sitzt = l => {
  const s = tisch.spiel.s; if (!einst.hinweis || (s.hinweise || 0) >= 3) return; s.hinweise = (s.hinweise || 0) + 1; sitzen = l; const k = $("sitzt"); k.textContent = t("sitzt", l.length); k.hidden = false; k.style.left = "0"; zeigeSitzt(); clearTimeout(sitztUhr); sitztUhr = setTimeout(sitztWeg, 3000);
};
let neueSchalen = false;
$("fenster").addEventListener("close", () => { const q = jetzt?.spiel && !jetzt.spiel.s.schale && tisch.schalen().at(-1); if (neueSchalen && q && !tisch.siehtSchale(q)) sage(t("schaleAbseits"), 6000); neueSchalen = false; });
tisch.nameNeu = id => t("schaleName", id);
// Über welchem Knopf schwebt der Finger? Eigene Schale, "neu", "da" für die übrige Leiste, null daneben
tisch.knopfUnter = p => {
  const e = document.elementFromPoint(p.x, p.y), k = e?.closest("#schale"); if (!k) return null; const q = k.querySelector(".eigen");
  // Lange Reihe wandert mit, wenn ein Teil an ihr Ende gehalten wird
  if (q && e.closest(".eigen")) { const r = q.getBoundingClientRect(), v = p.x < r.left + 36 ? -7 : p.x > r.right - 36 ? 7 : 0, vor = q.scrollLeft; if (v) q.scrollLeft += v; if (q.scrollLeft !== vor) tisch.neu(); }
  const b = e.closest("button"); return b?.dataset.a === "schaleNeu" ? "neu" : /^s\d+$/.test(b?.dataset.w || "") ? +b.dataset.w.slice(1) : b?.dataset.w ? 0 : "da";
};
tisch.knopfOrt = id => { const r = $("schale").querySelector(`[data-w=s${id}]`)?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; };
let leisteStand = "";
function auswahlleiste() {
  const k = $("schale"), an = tisch.schaleAn(), s = jetzt?.spiel?.s; k.hidden = !an; if (!an) { leisteStand = ""; return; } $("vorschlag").hidden = true;
  const z = tisch.schaleZahl(), w = tisch.sieb, offen = tisch.offen(); if (!offen && w !== "alle" && !z[w]) { tisch.sieb = "alle"; tisch.schaleNeu(); }
  const seite = tisch.b > tisch.h * 1.05, zahl = tisch.zaehleSchalen(), l = tisch.schalen(), stand = JSON.stringify([z, zahl, l, tisch.sieb, tisch.sammelt, seite, tisch.b, tisch.h, s.schale]); if (stand === leisteStand) return; leisteStand = stand;
  const weg = k.querySelector(".eigen")?.scrollLeft || 0, hoch = k.scrollTop, d = (w, x, name = "") => `<button data-a="sieb" data-w="${w}" aria-pressed="${tisch.sieb === String(w)}"${name ? ` class="farbe" aria-label="${name}"` : ""}>${x}</button>`;
  const sammeln = `<button data-a="sammle" data-id="${offen}" aria-pressed="${tisch.sammelt === offen}">${t("sammeln")}</button>`;
  k.classList.toggle("seite", seite);
  k.innerHTML = (offen && !s.schale ? `<div class="offen">${sammeln}<b></b><button data-a="sieb" data-w="alle" class="zu" aria-label="${t("schliessenX")}">${bild("x")}</button></div>` : "")
    + (s.schale ? `<div class="auto">${offen ? sammeln : ""}${d("alle", `${t("alle")} <small>${z.alle}</small>`)}${z.rand ? d("rand", `${t("nurRandKurz")} <small>${z.rand}</small>`) : ""}${tisch.farben().farben.map((f, i) => z[i] ? d(i, "<i></i>", t("farbe", i + 1, z[i])) : "").join("")}</div><div class="eigen">${l.map(q => `<button data-a="sieb" data-w="s${q.id}" class="eigene" aria-pressed="${offen === q.id}"><i></i><span></span><small>${zahl[q.id] || 0}</small></button>`).join("")}<button data-a="schaleNeu" class="plus" aria-label="${t("schaleNeu")}">${bild("plus")}${l.length ? "" : `<span>${t("schaleNeu")}</span>`}</button></div>` : "");
  // Farben und Namen einzeln setzen: die Sicherheitsregel verbietet style im HTML, und Namen sind fremder Text
  for (const b of k.querySelectorAll(".farbe")) b.firstChild.style.background = tisch.farben().farben[b.dataset.w];
  k.querySelectorAll(".eigene").forEach((b, i) => { b.children[0].style.background = FARBEN[l[i].farbe]; b.children[1].textContent = l[i].name; });
  const kopf = k.querySelector(".offen b"); if (kopf) kopf.textContent = `${tisch.schaleMit(offen).name} (${zahl[offen] || 0})`;
  if (k.querySelector(".eigen")) k.querySelector(".eigen").scrollLeft = weg; k.scrollTop = hoch;
  const o = $("leiste").offsetHeight, m = tisch.schaleMass(); Object.assign(k.style, seite ? { width: m.b + "px", top: o + "px", bottom: "auto", maxHeight: (tisch.h - o - tisch.rand()[1]) * 0.5 + "px" } : { width: "100%", top: "auto", bottom: tisch.h - m.y + "px", maxHeight: "none" });
}
function zeigeZiel() { for (const b of $("schale").querySelectorAll("[data-w], .plus")) b.classList.toggle("ziel", tisch.ziel === "neu" ? b.classList.contains("plus") : tisch.ziel > 0 && b.dataset.w === "s" + tisch.ziel); }
function sammelhinweis() { const k = $("sammeln"), q = tisch.sammelt && tisch.schaleMit(tisch.sammelt); k.hidden = !q; if (!q) return; k.innerHTML = `<i></i><p></p><button class="knopf haupt" data-a="sammle" data-id="0">${t("schliessen")}</button>`; k.children[0].style.background = FARBEN[q.farbe]; k.children[1].textContent = t("sammelnInfo", q.name); k.style.top = $("leiste").offsetHeight + 10 + "px"; }
// Fenster: eigene Schalen verwalten, darunter der Wechsel zum automatischen Sortieren und zurück
function schalenFenster() {
  const s = jetzt.spiel.s, l = tisch.schalen(), z = tisch.zaehleSchalen(), y = $("fenster").open ? $("fenster").scrollTop : 0;
  fenster(titel("schalen") + `<p class="leise">${t(l.length ? "schalenInfo" : "schalenLeer")}</p><div class="schalenliste">${l.map(q => `<div><button data-a="faerbe" data-id="${q.id}" class="punktfarbe" aria-label="${t("farbeAendern")}"><i></i></button><input type="text" maxlength="20" autocomplete="off" enterkeyhint="done" data-id="${q.id}" aria-label="${t("nameSchale")}"><span class="leise">${z[q.id] || 0}</span><button data-a="schaleWegFrage" data-id="${q.id}" class="kreuz" aria-label="${t("loeschen")}">${bild("x")}</button></div>`).join("")}</div><button class="knopf neu" data-a="schaleNeuF">${bild("plus")}${t("schaleNeu")}</button><button class="punkt ansicht" data-a="ansicht" data-w="${s.schale ? "tisch" : "rand"}">${bild(s.schale ? "aufTisch" : "amRand")}<span><b>${t(s.schale ? "aufTisch" : "amRand")}</b><small>${t(s.schale ? "aufTischInfo" : "amRandInfo")}</small></span></button><button class="knopf haupt" data-a="zu">${t("schliessen")}</button>`);
  $("fenster").querySelectorAll(".schalenliste > div").forEach((d, i) => { d.querySelector("i").style.background = FARBEN[l[i].farbe]; const e = d.querySelector("input"); e.value = l[i].name; e.addEventListener("change", () => { tisch.benenne(l[i].id, e.value); e.value = tisch.schaleMit(l[i].id)?.name || ""; sammelhinweis(); }); e.addEventListener("keydown", x => { if (x.key === "Enter") e.blur(); }); }); $("fenster").scrollTop = y;
}
// Bei sehr kleinen Teilen die Schale anbieten
function schlageVor() {
  const s = jetzt?.spiel, k = $("vorschlag"); if (!s || k.dataset.weg === jetzt.id) return; k.hidden = s.s.schale || s.fertig() || Math.min(s.form.cb, s.form.ch) * tisch.passK >= 38 || s.s.teile.filter(t => !t.fest).length <= 40; if (k.hidden) return;
  k.innerHTML = `<p>${t("vorschlag")}</p><button class="knopf haupt" data-a="schale">${t("vorschlagJa")}</button><button class="knopf" data-a="vorschlagWeg" aria-label="${t("schliessenX")}">${bild("x")}</button>`;
}
// ---------- Vorlage: Originalbild zum Verschieben ----------
// Lage als Anteil des Bildschirms gemerkt, damit sie nach dem Drehen des Geräts noch passt
function vorlage() {
  const k = $("vorlage"), an = einst.vorlage.an && jetzt?.spiel && tisch.bild && !jetzt.spiel.fertig(); k.hidden = !an; if (!an) return;
  const l = k.firstChild, q = tisch.bild, b0 = $("puzzle").clientWidth, h0 = $("puzzle").clientHeight, r = q.width / q.height, v = einst.vorlage;
  if (k.bild !== q) { k.bild = q; const f = Math.min(1, 1100 / Math.max(q.width, q.height)); l.width = q.width * f; l.height = q.height * f; const c = l.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(q, 0, 0, l.width, l.height); $("vorlageZu").innerHTML = bild("x"); $("vorlageZu").setAttribute("aria-label", t("vorlageZu")); $("vorlageZu").dataset.a = "vorlage"; }
  if (!v.b) { const s = jetzt.spiel.s; v.b = Math.max(0.16, s.B * tisch.v.k * 0.62 / b0); v.x = (tisch.v.x + s.B / 2 * tisch.v.k) / b0; v.y = (tisch.v.y + s.H / 2 * tisch.v.k) / h0; }
  const b = Math.max(110, Math.min(v.b * b0, b0 * 0.92, (h0 - 90) * 0.92 * r)), h = b / r, oben = $("leiste").offsetHeight + 16, x = Math.max(8, Math.min(b0 - b - 16, v.x * b0 - b / 2)), y = Math.max(oben, Math.min(h0 - h - 16, v.y * h0 - h / 2));
  Object.assign(k.style, { left: x + "px", top: y + "px", width: b + "px", height: h + "px" }); k.ort = { left: x, top: y, right: x + b, bottom: y + h, width: b, height: h };
}
{
  const k = $("vorlage"), z = new Map(); let g = null;
  const lage = () => { const l = [...z.values()], x = l.reduce((s, p) => s + p[0], 0) / l.length, y = l.reduce((s, p) => s + p[1], 0) / l.length; return { x, y, ab: l.length > 1 ? Math.hypot(l[0][0] - x, l[0][1] - y) : 0 }; };
  const fasse = ecke => { const b0 = $("puzzle").clientWidth, h0 = $("puzzle").clientHeight, r = k.getBoundingClientRect(); g = { ...lage(), ecke, b: r.width, h: r.height, mx: r.left + r.width / 2, my: r.top + r.height / 2, b0, h0 }; };
  k.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; e.preventDefault(); k.setPointerCapture(e.pointerId); z.set(e.pointerId, [e.clientX, e.clientY]); fasse(e.target.id === "vorlageEcke" && z.size === 1); });
  k.addEventListener("pointermove", e => {
    if (!z.has(e.pointerId)) return; z.set(e.pointerId, [e.clientX, e.clientY]); const m = lage(), v = einst.vorlage;
    if (g.ecke) { const f = Math.max(110 / g.b, (g.b + m.x - g.x) / g.b); v.b = g.b * f / g.b0; v.x = (g.mx - g.b / 2 + g.b * f / 2) / g.b0; v.y = (g.my - g.h / 2 + g.h * f / 2) / g.h0; }
    else { const f = g.ab && m.ab ? Math.max(110 / g.b, m.ab / g.ab) : 1; v.b = g.b * f / g.b0; v.x = (m.x + (g.mx - g.x) * f) / g.b0; v.y = (m.y + (g.my - g.y) * f) / g.h0; }
    vorlage();
  });
  for (const n of ["pointerup", "pointercancel"]) k.addEventListener(n, e => { if (z.delete(e.pointerId)) { if (z.size) fasse(false); else { setze("vorlage", einst.vorlage); vorlageLiegt(); } } });
  for (const n of ["touchstart", "touchmove", "gesturestart", "gesturechange", "contextmenu"]) k.addEventListener(n, e => { if (!e.target.closest("button")) e.preventDefault(); }, { passive: false });
  k.addEventListener("wheel", e => { e.preventDefault(); const v = einst.vorlage, b0 = $("puzzle").clientWidth; v.b = Math.max(110 / b0, Math.min(0.92, v.b * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.003)))); vorlage(); clearTimeout(spaet2); spaet2 = setTimeout(() => { setze("vorlage", v); vorlageLiegt(); }, 300); }, { passive: false }); let spaet2 = 0;
  addEventListener("resize", () => { if (jetzt) setTimeout(vorlage, 60); });
}
// Blass, solange der ganze Tisch zu sehen ist
function ganz() { $("leiste").querySelector("[data-a=alles]")?.classList.toggle("matt", !tisch.spiel || tisch.istGanz()); }
function schritte() { ganz(); const a = $("leiste").querySelector("[data-a=schrittZurueck]"), v = $("leiste").querySelector("[data-a=schrittVor]"); if (a) { a.disabled = !tisch.zurueckListe?.length; v.disabled = !tisch.vorListe?.length; } }
function zaehle() { if ($("stand") && jetzt) $("stand").textContent = stand(jetzt.spiel.gelegt(), jetzt.spiel.n); }
async function generiere() {
  const p = passform(), k = p.k0 * schnitt.z, b = p.b / k, h = p.h / k, f = Math.min(schnitt.teile > 300 ? BILD_MAX : 2000, Math.max(schnitt.teile > 300 ? 2000 : 1200, b, h)) / Math.max(b, h), l = leinwand(b * f, h * f), c = l.getContext("2d");
  c.imageSmoothingQuality = "high"; c.drawImage(foto, schnitt.x - b / 2, schnitt.y - h / 2, b, h, 0, 0, l.width, l.height);
  const s = schnitt, ganz = foto; let daten = fotoDaten; foto = fotoDaten = schnitt = null; const id = `${Date.now()}-${s.startwert}`, kl = leinwand(400, 400 * l.height / l.width), kc = kl.getContext("2d"); kc.imageSmoothingQuality = "high"; kc.drawImage(l, 0, 0, kl.width, kl.height);
  const spiel = beginne({ id, klein: kl.toDataURL("image/jpeg", 0.8) }, l, { ...raster(l.width, l.height, s.teile), startwert: s.startwert, drehen: s.drehen });
  const jpeg = async q => (await new Promise(r => q.toBlob(r, "image/jpeg", 0.93))).arrayBuffer(), { format, hoch, teile, drehen, z, x, y } = s;
  try {
    const klein = jetzt?.id === id ? jetzt.klein : kl.toDataURL("image/jpeg", 0.8), b = await jpeg(l); daten ||= await jpeg(ganz).catch(() => null);
    const sichern = g => speicher.neu(eintrag(jetzt?.id === id ? jetzt : { id, spiel, klein }), b, "image/jpeg", g);
    // Reicht der Platz nicht für beides, dann ohne das ganze Foto
    await sichern(daten && { daten, wahl: { format, hoch, teile, drehen, z, x, y, gemischt: true } }).catch(() => sichern(null));
    if (jetzt?.id === id) jetzt.da = true; navigator.storage?.persist?.().catch(() => {});
  } catch { fehlerSpeicher(); }
}
// Zerschneidet das Bild und beginnt
function beginne(wer, l, form) {
  jetzt = { ...wer, spiel: null }; zeige("puzzle"); $("vorschlag").hidden = $("sammeln").hidden = true; $("puzzle").classList.add("film"); $("geschafft").hidden = true;
  $("leiste").innerHTML = `<button>${bild("menue")}${t("menue")}</button><div id="hilfen"><button>${bild("ordnen")}${t("rand")}</button></div>`; tisch.groesse();
  const spiel = new Spiel({ B: l.width, H: l.height, ...form, seiten: tisch.seiten }); jetzt.spiel = spiel; tisch.oeffne(spiel, l); leiste();
  tisch.zerschneide(() => { $("puzzle").classList.remove("film"); leiste(); schlageVor(); if (!einst.erklaert) { setze("erklaert", true); anleitung(); } });
  return spiel;
}
// Fertiges Bild noch einmal: alle Einstellungen wie zuletzt, das ganze Foto. Der fertige Eintrag bleibt, es entsteht ein neuer.
async function nochmal() {
  if (!jetzt?.spiel?.fertig()) return; const { id, spiel: { n } } = jetzt, l = tisch.bild, fertig = sichere(); jetzt = null; tisch.schliesse(); await fertig;
  // Bis 1.6.2 war „Verdrehte Teile“ von sich aus aus. Ein altes „aus“ war also keine Entscheidung und zählt nicht.
  try { const g = await speicher.holeGanz(id); if (g) return einrichten(await ausDaten(new Blob([g.daten], { type: "image/jpeg" })), { ...g.wahl, drehen: g.wahl.gemischt ? g.wahl.drehen : true }, g.daten); } catch {}
  // Vor 1.6.1 gespeichert: nur das zugeschnittene Bild ist da
  einrichten(l, { teile: ANZAHLEN.find(a => raster(l.width, l.height, a).anzahl === n) || n });
}
async function ausDaten(b) { const u = URL.createObjectURL(b), i = new Image(); try { i.src = u; await i.decode(); const l = leinwand(i.naturalWidth, i.naturalHeight); l.getContext("2d").drawImage(i, 0, 0); return l; } finally { URL.revokeObjectURL(u); } }
const eintrag = j => ({ id: j.id, zeit: Date.now(), klein: j.klein, n: j.spiel.n, gelegt: j.spiel.gelegt(), fertig: j.spiel.fertig(), stand: j.spiel.s });
function fehlerSpeicher() { if (!warnung) { warnung = true; sage(t("fehlerSpeicher"), 8000); } }
async function sichere() { clearTimeout(spaet); spaet = 0; if (!jetzt?.da) return; try { await speicher.sichere(eintrag(jetzt)); } catch { fehlerSpeicher(); } }
async function oeffne(id) {
  const e = (await speicher.liste()).find(x => x.id === id), b = e && await speicher.holeBild(id); if (!b) return start();
  const u = URL.createObjectURL(b), i = new Image(); i.src = u; await i.decode(); const l = leinwand(e.stand.B, e.stand.H); l.getContext("2d").drawImage(i, 0, 0, l.width, l.height); URL.revokeObjectURL(u);
  const spiel = new Spiel(e.stand); jetzt = { id, spiel, klein: e.klein, da: true }; zeige("puzzle"); $("vorschlag").hidden = $("sammeln").hidden = true; $("puzzle").classList.remove("film"); $("geschafft").hidden = true; tisch.oeffne(spiel, l); leiste(); tisch.einpassen(); schlageVor(); if (spiel.fertig()) { tisch.v = tisch.rahmenSicht(); tisch.folgt = false; geschafft(); }
}
function geschafft() {
  tisch.vorschau = false; tisch.nurRand = false; leiste(); const g = $("geschafft"); g.hidden = false;
  g.innerHTML = `<h2>${t("geschafft")}</h2><p>${t("geschafftInfo", jetzt.spiel.n)}</p><div><button class="knopf" data-a="fugen">${t(tisch.ohneFugen ? "mitFugen" : "ohneFugen")}</button><button class="knopf" data-a="nochmal">${t("nochmal")}</button><button class="knopf haupt" data-a="start">${t("neu")}</button></div>`;
}
function randPruefen() { if (jetzt?.spiel && !jetzt.spiel.fertig() && $("hilfen") && !!$("leiste").querySelector("[data-a=nurRand]") !== randKnopf()) leiste(); }
// Ist der ganze Tisch zu sehen, soll unter der Vorlage nichts liegen. Vergrößert bleibt alles, wo es ist.
let ruhig = 0;
function melde(art) {
  if (art === "greifen") ton.wecke();
  else if (art === "klick") { if (einst.ton) ton.klick(); }
  else if (art === "sicht") { ganz(); zeigeSitzt(); clearTimeout(ruhig); ruhig = setTimeout(() => { if (jetzt?.spiel && tisch.spiel && !tisch.film && tisch.istGanz()) vorlageLiegt(true); }, 350); }
  else if (art === "sieb") auswahlleiste();
  else if (art === "ziel") zeigeZiel();
  else if (art === "sammeln") { sammelhinweis(); auswahlleiste(); }
  else if (art === "verbunden") sage(t("verbunden"));
  else if (art === "keineSchale") sage(t("keineSchale"));
  else if (art === "schale") { if (jetzt?.spiel) leiste(); }
  else if (art === "stand") { zaehle(); randPruefen(); auswahlleiste(); clearTimeout(spaet); spaet = setTimeout(sichere, 250); }
  else if (art === "schritte") { randPruefen(); schritte(); }
  else if (art === "rand") { leiste(); sage(t("randFertig")); }
  else if (art === "fertig") { sitztWeg(); geschafft(); sichere(); }
}

// ---------- Menü und Anleitung ----------
const menue = () => fenster(titel("menue") + (jetzt ? punkt("zu", "weiter", "weiter", "", true) : "") + punkt("anleitung", "frage", "anleitung") + punkt("unterlage", "tisch", "unterlage", "unterlageInfo") + punkt("einstellungen", "regler", "einstellungen") + (jetzt ? punkt("start", "spaeter", "spaeter", "spaeterInfo") + punkt("abbrechen", "kreuz", "abbrechen", "abbrechenInfo") : `<button class="knopf" data-a="zu">${t("schliessen")}</button>`));
const ordnung = () => fenster(titel("ordnung") + punkt("ordnen", "ordnen", "aufraeumen", "aufraeumenInfo") + (jetzt.spiel.randFertig() ? "" : punkt("rand", "rand", "rand", "randInfo")) + punkt("unordnung", "unordnung", "unordnung", "unordnungInfo") + `<button class="knopf" data-a="zu">${t("schliessenX")}</button>`);
// Die Erklärung der Modi ist zu, bis man auf das Fragezeichen tippt
let hilfe = false;
const modusWahl = () => { const m = ["eigene", "einfach", "profi"]; return auswahl("modus", m).replace("</b>", `</b><button class="hilfe" data-a="modusHilfe" aria-expanded="${hilfe}" aria-label="${t("modusHilfe")}">?</button>`).replace("<div>", `<div class="modus">`) + (hilfe ? `<dl class="erklaert">${m.map(x => `<dt>${t(x)}</dt><dd>${t(x + "Info")}</dd>`).join("")}</dl>` : ""); };
const einstellungen = () => { const y = $("fenster").scrollTop; fenster(titel("einstellungen", "menue") + modusWahl() + schalter("rahmen", "rahmenInfo", einst.rahmen) + (einst.rahmen ? schalter("umrisse", "umrisseInfo", einst.umrisse) : "") + schalter("hinweis", "hinweisInfo", einst.hinweis) + auswahl("naehe", ["aus", "genau", "normal", "leicht"]) + schalter("ton", "", einst.ton) + schalter("verdraengt", "verdraengtInfo", einst.verdraengt) + schalter("schaleSchiebt", "schaleSchiebtInfo", einst.schaleSchiebt) + schalter("wach", "", einst.wach) + auswahl("licht", ["auto", "hell", "dunkel"]) + (feinerZeiger() ? auswahl("scrollen", ["auto", "schiebt", "zoomt"]) : "") + `<p class="version leise">${t("version", VERSION)}<br>${t("urheber")}</p>`); $("fenster").scrollTop = y; };
const unterlagen = () => { const m = muster(); fenster(titel("unterlage", "menue") + `<div class="unterlagen">${Object.keys(m).map(n => `<button data-a="unterlageWahl" data-w="${n}" aria-pressed="${einst.unterlage === n}"><img src="${m[n]}" alt="">${t(n)}</button>`).join("")}</div><button class="knopf haupt" data-a="zu">${t("schliessen")}</button>`); };
let steinPfad = "";
function stein() { if (!steinPfad) { const f = zerlege({ B: 156, H: 156, spalten: 3, zeilen: 3, startwert: 4 }).teile[4]; let d = ""; zeichnePfad({ moveTo: (x, y) => { d += `M${x} ${y}`; }, bezierCurveTo: (...a) => { d += `C${a.map(x => x.toFixed(1)).join(" ")}`; } }, f.seiten, f.hx - 100, f.hy - 60); steinPfad = d + "z"; } return `<path class="stein" d="${steinPfad}"/>`; }
function anleitung() {
  const pc = amRechner(), fi = (x, y) => pc ? `<path class="pfeil" d="M${x} ${y}l0 26 6.5-6 4.5 10.5 5-2-4.5-10.5 9-.5z"/>` : `<circle class="finger" cx="${x}" cy="${y}" r="11"/>`, g = (s, a) => `<div class="geste"><svg viewBox="0 0 200 120" aria-hidden="true">${s}</svg><b>${t(a)}</b><p class="leise">${t(a + "t")}</p></div>`;
  const schalen = `<rect x="34" y="66" width="20" height="20" rx="4" fill="#5b8fc7" transform="rotate(-12 44 76)"/><rect x="122" y="64" width="20" height="20" rx="4" fill="#6fa05a" transform="rotate(10 132 74)"/><rect x="146" y="65" width="20" height="20" rx="4" fill="#6fa05a" transform="rotate(-8 156 75)"/><path class="bogen" d="M70 34V74"/><g class="g5"><rect x="59" y="8" width="22" height="22" rx="4" fill="#5b8fc7"/>${fi(70, 19)}</g><path d="M20 80H92L84 106Q82 110 78 110H34Q30 110 28 106Z" fill="#35618f"/><path d="M108 80H180L172 106Q170 110 166 110H122Q118 110 116 106Z" fill="#47703a"/>`;
  const taste = (x, y, z) => `<rect class="taste" x="${x}" y="${y}" width="30" height="30" rx="7"/><text x="${x + 15}" y="${y + 21}" text-anchor="middle">${z}</text>`, karten = pc
    ? `${g(`<path class="bogen" d="M50 108H150"/><g class="g1">${stein()}${fi(100, 60)}</g>`, "m1")}${g(`<path class="bogen" d="M100 8A52 52 0 0 1 152 60"/><g class="g2">${stein()}</g>${fi(100, 58)}${taste(20, 45, "R")}`, "m2")}${g(`<rect class="rahmen" x="42" y="16" width="104" height="80" rx="4"/><rect class="stein" x="58" y="30" width="24" height="24" rx="5"/><rect class="stein" x="96" y="38" width="24" height="24" rx="5"/><rect class="stein" x="70" y="62" width="24" height="24" rx="5"/><rect class="blass" x="162" y="40" width="24" height="24" rx="5"/>${fi(146, 88)}`, "m3")}${g(`<rect class="blass" x="46" y="20" width="108" height="80" rx="8"/><g class="g3"><circle class="finger" cx="64" cy="78" r="11"/><circle class="finger" cx="136" cy="42" r="11"/></g>`, "m4")}${g(`<rect class="blass" x="40" y="14" width="120" height="92" rx="8"/><g class="g1"><rect x="68" y="34" width="64" height="48" rx="5" fill="#fffdf8" stroke="#a8472a" stroke-width="3"/><path class="stein" d="M73 77l18-20 13 12 9-8 14 16z"/><circle class="stein" cx="114" cy="48" r="5"/>${fi(100, 60)}</g>`, "a4")}${g(schalen, "m6")}`
    : `${g(`<path class="bogen" d="M50 108H150"/><g class="g1">${stein()}${fi(104, 66)}</g>`, "a1")}${g(`<g class="pappe g4b">${stein()}</g><g class="g4">${stein()}</g>${fi(100, 60)}<circle class="bogen" cx="100" cy="60" r="19"/>`, "a5")}${g(`<path class="bogen" d="M100 8A52 52 0 0 1 152 60"/><g class="g2">${stein()}${fi(72, 60)}${fi(128, 60)}</g>`, "a2")}${g(`<rect class="blass" x="46" y="20" width="108" height="80" rx="8"/><g class="g3">${fi(64, 78)}${fi(136, 42)}</g>`, "a3")}${g(`<rect class="blass" x="40" y="14" width="120" height="92" rx="8"/><g class="g1"><rect x="68" y="34" width="64" height="48" rx="5" fill="#fffdf8" stroke="#a8472a" stroke-width="3"/><path class="stein" d="M73 77l18-20 13 12 9-8 14 16z"/><circle class="stein" cx="114" cy="48" r="5"/>${fi(100, 60)}</g>`, "a4")}${g(schalen, "a6")}`;
  fenster(titel("anleitung") + `<div class="gesten">${karten}</div>${pc ? `<p class="leise">${t("tasten", istMac)}</p>` : feinerZeiger() ? `<p class="leise">${t("maus")}</p>` : ""}<button class="knopf haupt" data-a="zu">${t(jetzt ? "los" : "schliessen")}</button>`, true);
}
const frage = (k, info, ja, id = "") => fenster(titel(k) + `<p>${t(info)}</p><div class="paar"><button class="knopf" data-a="zu">${t("nein")}</button><button class="knopf haupt" data-a="${ja}" data-id="${id}">${t(ja === "abbrechenJa" ? "abbrechenJa" : "loeschen")}</button></div>`);
async function verlasse(loeschen) { zu(); sitztWeg(); const id = jetzt?.id, da = jetzt?.da; if (loeschen) { clearTimeout(spaet); jetzt = null; if (id) await speicher.loesche(id).catch(() => {}); } else if (da) await sichere(); tisch.schliesse(); await start(); }

const TUN = {
  menue, einstellungen: () => { hilfe = false; einstellungen(); }, modusHilfe: () => { hilfe = !hilfe; einstellungen(); }, anleitung, zu,
  foto: () => $("datei").click(), beispiel: e => FOTOS.includes(e.n) ? ladeBeispiel(e.n) : einrichten(beispiel(e.n)), start: () => { foto = schnitt = null; return verlasse(false); }, oeffne: e => oeffne(e.id),
  loescheFrage: e => frage("loeschenFrage", "loeschenInfo", "loesche", e.id), loesche: async e => { zu(); await speicher.loesche(e.id); start(); },
  abbrechen: () => frage("abbrechenFrage", "abbrechenWarnung", "abbrechenJa"), abbrechenJa: () => verlasse(true),
  schnitt: e => { if (e.k === "drehen") schnitt.drehen = !schnitt.drehen; else if (e.k === "hoch") schnitt.hoch = e.w === "hoch"; else schnitt[e.k] = e.k === "teile" ? +e.w : e.w; zeichneWahl(); maleSchnitt(true); },
  nochmal,
  generiere, schalte: e => { setze(e.k, !einst[e.k]); if (e.k === "wach") wachen(); if (e.k === "hinweis") sitztWeg(); if (e.k === "rahmen" && jetzt?.spiel) { tisch.vorschau = false; leiste(); } if (e.k === "ton" && einst.ton) { ton.wecke(); setTimeout(ton.klick, 60); } if (e.k === "verdraengt" && einst.verdraengt) tisch.macheVorlageFrei(); if (e.k === "schaleSchiebt" && einst.schaleSchiebt) tisch.macheSchalenFrei(); tisch.alt = true; tisch.neu(); einstellungen(); }, waehle: e => { if (e.k === "modus") { setzeModus(e.w); if (e.w === "profi") setze("vorlage", { ...einst.vorlage, an: false }); } else setze(e.k, e.w); if (jetzt?.spiel) { if (!einst.rahmen) tisch.vorschau = false; leiste(); } tisch.alt = true; tisch.neu(); aussehen(); einstellungen(); },
  vorlage: () => { setze("vorlage", { ...einst.vorlage, an: !einst.vorlage.an }); leiste(); vorlageLiegt(); },
  unterlage: unterlagen, unterlageWahl: e => { setze("unterlage", e.w); tisch.alt = true; tisch.neu(); for (const b of $("fenster").querySelectorAll("[data-w]")) b.setAttribute("aria-pressed", b.dataset.w === e.w); }, schrittZurueck: () => { sitztWeg(); tisch.schrittZurueck(); }, schrittVor: () => tisch.schrittVor(),
  vorschau: () => { tisch.vorschau = !tisch.vorschau; tisch.alt = true; tisch.neu(); leiste(); }, ordnung, rand: () => { zu(); tisch.ordne("rand"); }, ordnen: () => { zu(); tisch.ordne("ordnen"); }, unordnung: () => { zu(); tisch.ordne("unordnung"); },
  schalen: () => schalenFenster(), schale: () => { tisch.setzeSchale(true); leiste(); }, sieb: e => tisch.setzeSieb(e.w), ansicht: e => { zu(); tisch.setzeSchale(e.w === "rand"); leiste(); },
  schaleNeu: () => tisch.neueSchale(), schaleNeuF: () => { tisch.neueSchale(); schalenFenster(); neueSchalen = true; }, faerbe: e => { tisch.faerbe(+e.id); schalenFenster(); sammelhinweis(); }, sammle: e => tisch.sammle(tisch.sammelt === +e.id ? 0 : +e.id),
  schaleWegFrage: e => { if (tisch.zaehleSchalen()[e.id]) frage("schaleWegFrage", "schaleWegInfo", "schaleWeg", e.id); else TUN.schaleWeg(e); }, schaleWeg: e => { tisch.loescheSchale(+e.id); schalenFenster(); }, vorschlagWeg: () => { $("vorschlag").hidden = true; $("vorschlag").dataset.weg = jetzt?.id; }, nurRand: () => { tisch.setzeNurRand(!tisch.nurRand); leiste(); }, alles: () => { if (tisch.istGanz()) sage(t("allesDa")); tisch.einpassen(); },
  fugen: () => { tisch.ohneFugen = !tisch.ohneFugen; tisch.neu(); geschafft(); }, neuLaden: () => location.reload(),
};
document.addEventListener("click", e => { const k = e.target.closest("[data-a]"); if (k) TUN[k.dataset.a]?.(k.dataset); });
document.addEventListener("keydown", e => {
  if ($("puzzle").hidden || $("fenster").open || !tisch.spiel || tisch.film || e.target.closest?.("input, textarea")) return; const k = e.key.toLowerCase(), los = () => { if (tisch.halt?.maus) tisch.mausLege(); };
  if ((e.metaKey || e.ctrlKey) && !e.altKey) {
    const zurueck = k === "z" && !e.shiftKey, vor = k === "z" && e.shiftKey || k === "y"; if (!zurueck && !vor) return; e.preventDefault();
    // Mitten im Tragen heißt Zurück: doch nicht
    if (tisch.halt?.maus) { if (!tisch.druck) tisch.abbruch(); } else if (zurueck) tisch.schrittZurueck(); else tisch.schrittVor(); return;
  }
  if (e.altKey || e.metaKey) return;
  if (k === "r") tisch.dreheUnter(e.shiftKey ? -1 : 1);
  // Ohne preventDefault schlösse derselbe Tastendruck das Menü gleich wieder
  else if (k === "escape") { e.preventDefault(); if (tisch.halt?.maus) tisch.abbruch(); else if (tisch.wahl.size) { tisch.wahl.clear(); tisch.neu(); } else if (tisch.sammelt) tisch.sammle(0); else menue(); }
  else if (e.repeat && !"+=-".includes(k)) return;
  else if (k === "+" || k === "=") tisch.zoome(1.25); else if (k === "-") tisch.zoome(0.8); else if (k === "0") TUN.alles();
  else if (/^[1-9]$/.test(k)) tisch.inSchaleNummer(+k);
  else if (k === "v" && !tisch.spiel.fertig()) TUN.vorlage();
  else if ((k === "s" || k === "o") && !tisch.spiel.fertig()) { los(); TUN[k === "s" ? "schalen" : "ordnung"](); }
});
// Auf dem Trackpad auseinanderziehen vergrößert nur den Tisch, nie die ganze Seite
document.addEventListener("wheel", e => { if (e.ctrlKey && !$("puzzle").hidden) e.preventDefault(); }, { passive: false });
for (const n of ["gesturestart", "gesturechange"]) document.addEventListener(n, e => { if (!$("puzzle").hidden) e.preventDefault(); }, { passive: false });
document.addEventListener("visibilitychange", () => { if (document.hidden) sichere(); else { wachen(); tisch.alt = true; tisch.neu(); } });
addEventListener("pagehide", sichere);

// ---------- App ohne Internet ----------
if ("serviceWorker" in navigator && document.querySelector("meta[name=fassung]")) {
  navigator.serviceWorker.ready.then(r => r.active?.postMessage("fotos"));
  const s = navigator.serviceWorker; let lief = !!s.controller, zuletzt = Date.now();
  s.addEventListener("controllerchange", () => { if (lief) { neueFassung = true; if (!$("start").hidden) start(); } lief = true; });
  s.register("sw.js").then(r => document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - zuletzt > 36e5) { zuletzt = Date.now(); r.update().catch(() => {}); } })).catch(() => {});
}
aussehen(); start();
if (new URLSearchParams(location.search).has("test")) window.TEST = { tisch, jetzt: () => jetzt, einst };
