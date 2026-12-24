// Die Schale: lose Teile liegen groß in einem Streifen am Rand, der Tisch gehört dem Bild.
// Quer liegt sie rechts, hochkant unten. Diese Methoden gehören zur Klasse Tisch.
import { zufall } from "./formen.js";

const klemme = (x, a, b) => Math.max(a, Math.min(b, x));
// Farbe so umrechnen, dass Abstände dem Auge entsprechen (OKLab)
function auge(r, g, b) {
  const l = x => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; r = l(r); g = l(g); b = l(b);
  const L = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), M = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), Z = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [(0.2105 * L + 0.7936 * M - 0.0041 * Z) * 0.7, 1.978 * L - 2.4286 * M + 0.4506 * Z, 0.0259 * L + 0.7828 * M - 0.8087 * Z];
}
// Teilt die Punkte nach Ähnlichkeit auf höchstens k Gruppen auf, die größte zuerst
export function farbgruppen(rgb, k = 6) {
  const p = rgb.map(f => auge(...f)), ab = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), nah = (q, m) => { let b = 0; for (let i = 1; i < m.length; i++) if (ab(q, m[i]) < ab(q, m[b])) b = i; return b; };
  const schnitt = l => [0, 1, 2].map(i => l.reduce((s, q) => s + q[i], 0) / l.length); const alle = schnitt(p); let m = [p.reduce((b, q) => ab(q, alle) < ab(b, alle) ? q : b)];
  while (m.length < k) { const f = p.reduce((b, q) => { const d = ab(q, m[nah(q, m)]); return d > b[0] ? [d, q] : b; }, [0.05, null])[1]; if (!f) break; m.push(f); }
  for (let r = 0; r < 14; r++) { const g = m.map(() => []); p.forEach(q => g[nah(q, m)].push(q)); m = g.filter(l => l.length).map(schnitt); }
  const von = p.map(q => nah(q, m)), l = m.map((_, i) => von.map((v, j) => v === i ? j : -1).filter(j => j >= 0)).filter(x => x.length).sort((a, b) => b.length - a.length), neu = new Array(p.length);
  l.forEach((x, i) => x.forEach(j => { neu[j] = i; })); return { von: neu, farben: l.map(x => `rgb(${[0, 1, 2].map(i => Math.round(x.reduce((s, j) => s + rgb[j][i], 0) / x.length))})`) };
}

export const Schale = {
  // Sichtbar in der Ansicht am Rand und solange eine eigene Schale geöffnet ist
  schaleAn() { return !this.film && !!this.spiel && (!!this.spiel.s.schale || !!this.offen()); },
  schaleNeu() { this.liste = null; },
  // Lage des Streifens in Bildschirmpunkten. q Kantenlänge eines Fachs, n Fächer nebeneinander
  schaleMass() {
    const seite = this.b > this.h * 1.05, [o, u] = this.rand(), q = Math.min(this.b, this.h) < 600 ? 64 : 86, sicher = this.sicher?.() || 0;
    if (seite) { const n = 2, b = n * q + 14 + sicher, y = o + (this.auswahlHoehe?.() || 0); return { seite, q, n, x: this.b - b, y, b, h: Math.max(q, this.h - u - y) }; }
    const n = this.h > 700 ? 2 : 1, h = n * q + 14 + (u ? 0 : 10); return { seite, q, n, x: 0, y: this.h - u - h, b: this.b, h };
  },
  inSchale(p) { if (!this.schaleAn()) return false; const m = this.schaleMass(); return p.x >= m.x && p.y >= m.y; },
  farben() {
    if (this.farbBild === this.bild) return this.farbe; const { spalten: s, zeilen: z } = this.spiel.s, l = document.createElement("canvas"), c = l.getContext("2d", { willReadFrequently: true });
    l.width = s * 6; l.height = z * 6; c.imageSmoothingQuality = "high"; c.drawImage(this.bild, 0, 0, l.width, l.height); const d = c.getImageData(0, 0, l.width, l.height).data;
    const rgb = this.spiel.s.teile.map((_, i) => { const x0 = i % s * 6, y0 = Math.floor(i / s) * 6, m = [0, 0, 0]; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) for (let k = 0; k < 3; k++) m[k] += d[((y0 + y) * l.width + x0 + x) * 4 + k] / 36; return m; });
    this.farbBild = this.bild; return this.farbe = farbgruppen(rgb);
  },
  passt(i, sieb) { const s = this.spiel.s.teile[i].s || 0; if (s || sieb[0] === "s") return sieb === "s" + s; return sieb === "alle" || (sieb === "rand" ? this.spiel.form.teile[i].rand : this.farben().von[i] === +sieb); },
  inhalt() {
    if (this.liste) return this.liste; const T = this.spiel.s.teile, f = this.farben().von, z = zufall(this.spiel.s.startwert + 77), los = T.map(() => z());
    return this.liste = T.map((_, i) => i).filter(i => T[i].a && this.passt(i, this.sieb)).sort((a, b) => f[a] - f[b] || los[a] - los[b]);
  },
  schaleZahl() { const T = this.spiel.s.teile, l = T.map((_, i) => i).filter(i => T[i].a && !T[i].s), z = { alle: l.length, rand: 0 }; for (const i of l) { if (this.passt(i, "rand")) z.rand++; const f = this.farben().von[i]; z[f] = (z[f] || 0) + 1; } return z; },
  setzeSieb(w) {
    const da = this.schaleAn(), ganz = this.folgt; this.sieb = w; this.rollen = 0; this.schwungrad = null; this.schaleNeu();
    if (da !== this.schaleAn()) { this.melde("schale"); if (ganz) this.einpassen(); } else if (da) this.melde("sieb"); this.alt = true; this.neu();
  },
  rolleBis() { const m = this.schaleMass(); return Math.max(0, Math.ceil(this.inhalt().length / m.n) * m.q + 14 - (m.seite ? m.h : m.b)); },
  rolle(x) { this.rollen = klemme(x, 0, this.rolleBis()); this.neu(); },
  fach(j, m = this.schaleMass()) { const lang = 7 + (Math.floor(j / m.n) + 0.5) * m.q - this.rollen, quer = 7 + (j % m.n + 0.5) * m.q; return m.seite ? [m.x + quer, m.y + lang] : [m.x + lang, m.y + quer]; },
  fachBei(p) { const m = this.schaleMass(), quer = Math.floor(((m.seite ? p.x - m.x : p.y - m.y) - 7) / m.q), lang = Math.floor(((m.seite ? p.y - m.y : p.x - m.x) - 7 + this.rollen) / m.q); return quer < 0 || quer >= m.n || lang < 0 ? -1 : this.inhalt()[lang * m.n + quer] ?? -1; },
  schaleGroesse(m) { const F = this.spiel.form; return m.q * 0.97 / (Math.max(F.cb, F.ch) + 2 * F.ueber); },
  // Ein Teil in Bildschirmpunkten zeichnen, unabhängig von der Vergrößerung des Tischs
  einzeln(c, i, x, y, s, w) {
    const l = this.vorrat[i], d = this.schatten[i]; if (!l) return; const k = s * this.dpr, C = k * Math.cos(w), Z = k * Math.sin(w);
    c.setTransform(C, Z, -Z, C, x * this.dpr, (y + 2) * this.dpr); c.drawImage(d.l, d.x, d.y, d.width, d.height, -d.width * 2, -d.height * 2, d.width * 4, d.height * 4);
    c.setTransform(C, Z, -Z, C, x * this.dpr, y * this.dpr); c.drawImage(l.l, l.x, l.y, l.width, l.height, -l.width / 2, -l.height / 2, l.width, l.height);
  },
  // leer: nur der Streifen, solange die Teile noch hineinfliegen
  maleSchale(c, leer = false) {
    if (!this.schaleAn()) return; const m = this.schaleMass(), dunkel = document.documentElement.dataset.licht === "dunkel", l = this.inhalt(), s = this.schaleGroesse(m), T = this.spiel.s.teile;
    this.rollen = klemme(this.rollen, 0, this.rolleBis()); const h = this.halt, drueber = h && h.l.length === 1 && this.zeiger.size === 1 && this.inSchale(this.stelle());
    c.save(); c.globalAlpha = 1; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.beginPath(); c.rect(m.x, m.y, m.b, m.h); c.clip();
    c.fillStyle = drueber ? dunkel ? "#4a4038" : "#f7dfc9" : dunkel ? "#332e29" : "#e9dfcf"; c.fillRect(m.x, m.y, m.b, m.h); c.fillStyle = dunkel ? "rgba(0,0,0,.35)" : "rgba(70,45,20,.16)"; if (m.seite) c.fillRect(m.x, m.y, 2, m.h); else c.fillRect(m.x, m.y, m.b, 2);
    const a = Math.max(0, Math.floor((this.rollen - 7) / m.q) - 1) * m.n, e = Math.min(l.length, a + (Math.ceil((m.seite ? m.h : m.b) / m.q) + 3) * m.n);
    if (!leer) for (let j = a; j < e; j++) { const [x, y] = this.fach(j, m); this.einzeln(c, l[j], x, y, s, T[l[j]].r * Math.PI / 2); }
    const bis = this.rolleBis(); if (bis > 0) { const g = m.seite ? m.h : m.b, w = Math.max(40, g * g / (g + bis)), o = (g - w) * this.rollen / bis; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.fillStyle = dunkel ? "rgba(255,255,255,.35)" : "rgba(60,40,20,.35)"; if (m.seite) c.fillRect(m.x + 3, m.y + o, 4, w); else c.fillRect(m.x + o, m.y + 3, w, 4); }
    c.restore();
  },
  // Lose Teile wandern in die Schale, mit dem Bild nach oben. Verbundene bleiben auf dem Tisch.
  setzeSchale(an) {
    if (this.halt || this.film || an === !!this.spiel.s.schale) return; if (!an) return this.ordne("unordnung");
    const S = this.spiel, s = S.s, T = s.teile, alt = this.v, von = T.map(t => [alt.x + t.x * alt.k, alt.y + t.y * alt.k, t.r * Math.PI / 2 + t.w]); this.merke(); const hinein = S.inSchale();
    this.nurRand = false; this.sieb = "alle"; this.rollen = 0; this.schaleNeu(); this.schritt(); this.melde("schale"); if (!this.wenigBewegung) this.flug = { hinein, orte: von, k: alt.k, t: performance.now(), dauer: 620 }; this.einpassen(); this.melde("stand");
  },
  maleHinein(c, q) {
    const f = this.flug, m = this.schaleMass(), l = this.inhalt(), s = this.schaleGroesse(m), platz = new Map(l.map((i, j) => [i, j])), T = this.spiel.s.teile, grenze = m.seite ? m.h : m.b;
    for (const i of f.hinein.slice(-500)) { let [x, y] = this.fach(platz.get(i) ?? 0, m); if (m.seite) y = Math.min(y, m.y + grenze + m.q); else x = Math.min(x, m.x + grenze + m.q); const [a, b, w] = f.orte[i], z = T[i].r * Math.PI / 2; this.einzeln(c, i, a + (x - a) * q, b + (y - b) * q - Math.sin(Math.PI * q) * 30, f.k + (s - f.k) * q, w + (z - w) * q); }
  },

  // ---------- Finger in der Schale: längs rollt, zum Tisch hin nimmt ein Teil heraus ----------
  schaleRunter(e, p) { this.modus = "schale"; this.schwungrad = null; this.wisch = { id: e.pointerId, x: p.x, y: p.y, rollen: this.rollen, i: this.fachBei(p), finger: e.pointerType !== "mouse", t: performance.now(), art: null, v: 0, letzt: null }; },
  schaleBewegt(e, p) {
    const w = this.wisch; if (e.pointerId !== w.id) return; const m = this.schaleMass(), dx = p.x - w.x, dy = p.y - w.y, lang = m.seite ? dy : dx, raus = m.seite ? -dx : -dy, da = w.i >= 0 && this.zeiger.size === 1;
    if (da && (!w.art && raus > 9 && raus > Math.abs(lang) * 0.7 || !this.inSchale(p))) return this.nimm(w, p);
    if (!w.art && Math.abs(lang) > 9) { w.art = "rollen"; w.ab = lang; } if (w.art !== "rollen") return;
    const t = performance.now(); if (w.letzt && t > w.letzt[1]) w.v = w.v * 0.6 + 0.4 * (w.letzt[0] - lang) / (t - w.letzt[1]); w.letzt = [lang, t]; this.rolle(w.rollen - (lang - w.ab));
  },
  nimm(w, p) {
    const t = this.spiel.s.teile[w.i], [x, y] = this.welt(p.x, p.y), gross = this.spiel.form.u * this.v.k; this.merke(); t.a = false; t.s = 0; this.schaleNeu();
    // Kleine Teile schweben über dem Finger, sonst sähe man sie nicht
    t.x = x; t.y = y - (w.finger && gross < 64 ? gross / 2 + 34 : 0) / this.v.k; this.greife(w.i, p, true); this.halt.innen = false; this.halt.neu = true; this.ziehe();
  },
  schaleHoch(e) {
    const w = this.wisch; if (e.pointerId === w.id) {
      if (w.art === "rollen") { if (performance.now() - w.letzt[1] < 60 && Math.abs(w.v) > 0.12) this.schwungrad = { v: klemme(w.v, -5, 5), t: performance.now() }; }
      else if (w.i >= 0 && this.sammelt && !this.offen() && performance.now() - w.t < 450) { const [x, y] = this.fach(this.inhalt().indexOf(w.i)); this.einsammeln(w.i, [x, y, this.schaleGroesse(this.schaleMass())]); }
      else if (w.i >= 0 && performance.now() - w.t < 350) { const z = performance.now(); if (this.tipp?.s === w.i && z - this.tipp.t < 420) { this.tipp = null; this.merke(); const t = this.spiel.s.teile[w.i]; t.r = (t.r + 1) % 4; this.abschluss(); } else this.tipp = { s: w.i, t: z }; }
      this.modus = "warten";
    }
    if (!this.zeiger.size) this.modus = null; this.neu();
  },
  rolleAus(t) { const r = this.schwungrad; if (!r) return; const d = klemme(t - r.t, 0, 50); r.t = t; const vor = this.rollen; this.rolle(this.rollen + r.v * d); r.v *= Math.exp(-d / 330); if (Math.abs(r.v) < 0.02 || d && this.rollen === vor) this.schwungrad = null; else this.neu(); },
};
