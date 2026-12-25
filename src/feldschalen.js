// Eigene Schalen: anlegen, füllen, einsammeln und auf dem Tisch zeichnen. Gehört zur Klasse Tisch.
export const FARBEN = ["#c8553d", "#3d7ea6", "#5c9a4b", "#d9a441", "#8a5fa8", "#3a9d8f", "#c76b98", "#7a6652", "#5a6b9c", "#9aa03a"];
const klemme = (x, a, b) => Math.max(a, Math.min(b, x));

export const Feldschalen = {
  schalen() { return this.spiel?.s.schalen || []; },
  schaleMit(id) { return this.schalen().find(q => q.id === id); },
  // Nummer der gerade geöffneten eigenen Schale, sonst 0
  offen() { const m = /^s(\d+)$/.exec(this.sieb || ""); return m && this.schaleMit(+m[1]) ? +m[1] : 0; },
  feldAn() { return !this.film && !!this.spiel && !this.spiel.s.schale && this.schalen().length > 0; },
  feldGroesse() { return this.spiel.schaleWelt(); },
  feldBei(p) { if (!this.feldAn()) return null; const [x, y] = this.welt(p.x, p.y), g = this.feldGroesse(); return this.schalen().findLast(q => Math.abs(x - q.x) < g * 0.5 && Math.abs(y - q.y) < g * 0.42) || null; },
  zaehleSchalen() { const z = {}; for (const t of this.spiel.s.teile) if (t.a && t.s) z[t.s] = (z[t.s] || 0) + 1; return z; },

  // ---------- Ändern ----------
  aendere(tun) {
    if (this.halt || this.film) return; const vor = JSON.stringify(this.spiel.s.tisch), da = this.schaleAn(), ganz = this.folgt; this.merke(); const e = tun(); this.schaleNeu(); this.schritt();
    if (da !== this.schaleAn()) this.melde("schale"); if (ganz || vor !== JSON.stringify(this.spiel.s.tisch)) this.einpassen(); this.alt = true; this.neu(); this.melde("stand"); return e;
  },
  baueSchale() { const l = this.schalen(), zahl = FARBEN.map((_, i) => l.filter(q => q.farbe === i).length), id = l.reduce((m, q) => Math.max(m, q.id), 0) + 1; return this.spiel.neueSchale(this.nameNeu?.(id) || String(id), zahl.indexOf(Math.min(...zahl)), this.seiten); },
  neueSchale() { return this.aendere(() => this.baueSchale()); },
  loescheSchale(id) { if (this.sammelt === id) this.sammle(0); this.aendere(() => { this.spiel.loescheSchale(id, this.seiten); if (this.sieb === "s" + id) this.sieb = "alle"; }); },
  benenne(id, name) { const q = this.schaleMit(id); name = name.trim().slice(0, 20); if (q && name && name !== q.name) this.aendere(() => { q.name = name; }); },
  faerbe(id) { const q = this.schaleMit(id); if (q) this.aendere(() => { q.farbe = FARBEN.map((_, i) => (q.farbe + 1 + i) % FARBEN.length).find(i => !this.schalen().some(e => e.farbe === i)) ?? (q.farbe + 1) % FARBEN.length; }); },
  // Einsammeln: angetippte Teile wandern in diese Schale, 0 beendet es
  sammle(id) { this.sammelt = id; if (id && this.offen()) this.setzeSieb("alle"); this.melde("sammeln"); },

  // ---------- Ablegen ----------
  // Wohin fällt ein Teil, das hier losgelassen wird? Nummer, "neu", 0 für die losen Teile im Streifen, sonst null
  zielSchale(p) {
    if (this.schaleAn()) { const k = this.knopfUnter?.(p); if (k !== null && k !== undefined) return k === "da" ? this.offen() : k; if (this.inSchale(p)) return this.offen(); }
    return this.feldBei(p)?.id ?? null;
  },
  pruefeZiel() { const h = this.halt, neu = h?.bewegt && (h.l.length === 1 || h.viele) && this.modus === "zieh" ? this.zielSchale(this.stelle()) : null; if (neu === this.ziel) return; this.ziel = neu; if (this.feldAn()) this.alt = true; this.neu(); this.melde("ziel"); },
  // Losgelassen über einer Schale
  ablegen(z) { const h = this.halt; this.halt = null; if (z === "neu") z = this.baueSchale(); if (h.viele) { this.packeEin(h.l, z); this.wahl.clear(); } else this.spiel.legeInSchale(h.i, z); this.schaleNeu(); this.abschluss(); this.pruefeZiel(); },
  // Angetippt beim Einsammeln: Teil fliegt in die Schale. ort: Bildschirmpunkt und Größe
  einsammeln(i, ort, id = this.sammelt) {
    const T = this.spiel.s.teile; if (this.spiel.gruppe(T[i].g).length > 1) { if (this.halt) this.zurueck(); return this.melde("verbunden"); }
    const w = this.winkel(i), v = T[i].v; if (!this.vorher) this.merke(); this.halt = null; this.spiel.legeInSchale(i, id); this.schaleNeu(); if (!this.wenigBewegung) (this.fliegt ||= []).push({ i, id, ort, w, v, t: performance.now() }); this.abschluss();
  },
  schalenOrt(id) { const q = this.schaleMit(id); if (!q) return null; if (this.feldAn()) return [this.v.x + q.x * this.v.k, this.v.y + q.y * this.v.k]; return this.knopfOrt?.(id) || [this.b / 2, this.h]; },
  maleFlieger(c, t) {
    if (!this.fliegt?.length) return; this.fliegt = this.fliegt.filter(f => t - f.t < 340); const T = this.spiel.s.teile;
    for (const f of this.fliegt) { const n = this.schalenOrt(f.id); if (!n) continue; const q = klemme((t - f.t) / 340, 0, 1), k = q * q * (3 - 2 * q); this.einzeln(c, f.i, f.ort[0] + (n[0] - f.ort[0]) * k, f.ort[1] + (n[1] - f.ort[1]) * k - Math.sin(Math.PI * k) * 40, f.ort[2] * (1 - 0.6 * k), f.w + (T[f.i].r * Math.PI / 2 - f.w) * k); } this.neu();
  },

  // ---------- Finger auf einer Schale: antippen öffnet, ziehen verschiebt ----------
  feldRunter(e, p, q) { const [x, y] = this.welt(p.x, p.y); this.modus = "feld"; this.feld = { id: e.pointerId, q, x: p.x, y: p.y, dx: q.x - x, dy: q.y - y, zieht: false }; },
  feldBewegt(e, p) {
    const f = this.feld; if (e.pointerId !== f.id) return; if (!f.zieht) { if (Math.hypot(p.x - f.x, p.y - f.y) < 9) return; f.zieht = true; this.merke(); this.alt = true; }
    const [x, y] = this.welt(p.x, p.y), t = f.flaeche ||= this.flaeche(), g = this.spiel.schaleWelt(), z = 14 / this.passK;
    // Rand der Schale, Schild und Anzahl bleiben sichtbar
    f.q.x = klemme(x + f.dx, t.x0 + 0.56 * g, t.x1 - 0.56 * g); f.q.y = klemme(y + f.dy, t.y0 + Math.max(0.42 * g, 0.32 * g + z), t.y1 - 0.4 * g - z); f.q.frei = true; this.neu();
  },
  feldHoch(e) { const f = this.feld; if (e.pointerId === f.id) { this.feld = null; this.modus = "warten"; if (f.zieht) { this.schritt(); this.alt = true; this.melde("stand"); } else if (e.type === "pointerup") this.setzeSieb(this.offen() === f.q.id ? "alle" : "s" + f.q.id); } if (!this.zeiger.size) this.modus = null; this.neu(); },

  // ---------- Zeichnen ----------
  maleFeld(c, nur = null) {
    if (!this.feldAn()) return; const zieht = this.feld?.zieht ? this.feld.q : null, inhalt = {}; this.spiel.s.teile.forEach((t, i) => { if (t.a && t.s) (inhalt[t.s] ||= []).push(i); });
    for (const q of this.schalen()) if (nur ? q === nur : q !== zieht) this.maleEine(c, q, inhalt[q.id] || []);
  },
  maleEine(c, q, l) {
    const g = this.feldGroesse() * this.v.k, X = this.v.x + q.x * this.v.k, Y = this.v.y + q.y * this.v.k - g * 0.07, T = this.spiel.s.teile, f = FARBEN[q.farbe] || FARBEN[0], an = this.ziel === q.id || this.sammelt === q.id, voll = (x, y, rx, ry, a = 0, b = 7) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, a, b); };
    if (X < -g || Y < -g || X > this.b + g || Y > this.h + g) return; const grund = () => c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.save(); grund(); c.globalAlpha = 1;
    const s = c.createRadialGradient(X, Y + g * 0.1, g * 0.2, X, Y + g * 0.1, g * 0.56); s.addColorStop(0, "rgba(0,0,0,.5)"); s.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = s; c.fillRect(X - g * 0.6, Y - g * 0.5, g * 1.2, g * 1.2);
    // Außenwand, Rand und Mulde
    voll(X, Y + g * 0.05, g * 0.47, g * 0.36); c.fillStyle = f; c.fill(); c.fillStyle = "rgba(0,0,0,.38)"; c.fill(); voll(X, Y, g * 0.47, g * 0.34); c.fillStyle = f; c.fill(); const h = c.createLinearGradient(0, Y - g * 0.34, 0, Y + g * 0.34); h.addColorStop(0, "rgba(255,255,255,.12)"); h.addColorStop(1, "rgba(255,255,255,.42)"); c.fillStyle = h; c.fill();
    voll(X, Y, g * 0.41, g * 0.285); c.fillStyle = f; c.fill(); const m = c.createLinearGradient(0, Y - g * 0.29, 0, Y + g * 0.29); m.addColorStop(0, "rgba(0,0,0,.55)"); m.addColorStop(1, "rgba(0,0,0,.2)"); c.fillStyle = m; c.fill();
    if (an) { voll(X, Y, g * 0.5, g * 0.37); c.lineWidth = Math.max(3, g * 0.035); c.strokeStyle = "#fff6df"; c.stroke(); }
    // Häufchen: die zuletzt sortierten Teile, höchstens zwölf
    const F = this.spiel.form, gross = g * 0.27 / (Math.max(F.cb, F.ch) + 2 * F.ueber), z = l.slice(-12); z.forEach((i, j) => { const w = j * 2.4 + 0.6, r = z.length === 1 ? 0 : Math.sqrt((j + 0.5) / 12); this.einzeln(c, i, X + Math.cos(w) * r * g * 0.29, Y + Math.sin(w) * r * g * 0.17 - (z.length > 6 ? g * 0.02 : 0), gross, T[i].r * Math.PI / 2 + ((i * 37) % 17 - 8) * 0.07); });
    // Schild mit Name, Anzahl als runde Marke am Rand der Schale
    grund(); c.font = `600 ${Math.max(12, Math.min(16, g * 0.13))}px -apple-system, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; let n = q.name; const breit = Math.max(g * 1.08, 40) - 14; while (n.length > 1 && c.measureText(n).width > breit) n = n.replace(/…$/, "").slice(0, -1) + "…";
    const w = c.measureText(n).width + 14, y = Y + g * 0.47, r = Math.max(9, Math.min(12, g * 0.1)); c.beginPath(); c.roundRect(X - w / 2, y - r, w, 2 * r, r); c.fillStyle = this.offen() === q.id ? "#fff6df" : "rgba(25,18,12,.82)"; c.fill(); c.fillStyle = this.offen() === q.id ? "#2d261e" : "#fff"; c.fillText(n, X, y + 0.5);
    if (l.length) { const zb = Math.max(2 * r, c.measureText(l.length).width + 12), zx = X + g * 0.36, zy = Y - g * 0.25; c.beginPath(); c.roundRect(zx - zb / 2, zy - r, zb, 2 * r, r); c.fillStyle = "#fff6df"; c.fill(); c.fillStyle = "#2d261e"; c.fillText(l.length, zx, zy + 0.5); } c.restore();
  },
};
