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
    if (this.halt || this.film) return; const da = this.schaleAn(), orte = this.schalenOrte(); this.merke(); const e = tun(); this.stelleSchalen(orte); this.entzerre(); this.schaleNeu(); this.schritt();
    if (da !== this.schaleAn()) this.melde("schale"); this.alt = true; this.neu(); this.melde("stand"); return e;
  },
  schalenOrte() { return new Map(this.schalen().filter(q => q.x || q.y).map(q => [q, [q.x, q.y]])); },
  // Neue Schalen auf einen freien Platz stellen, am liebsten im sichtbaren Bereich. orte: bisherige Plätze, die bleiben
  stelleSchalen(orte = new Map()) {
    const S = this.spiel, l = this.schalen(); if (S.s.schale || !l.some(q => !q.frei)) return; const neu = l.filter(q => !q.frei); for (const q of neu) q.frei = true; S.ordneSchalen();
    for (const [q, o] of orte) if (neu.includes(q)) [q.x, q.y] = o;
    for (const q of neu) if (!orte.has(q)) { const da = l.filter(e => e !== q && (!neu.includes(e) || orte.has(e) || neu.indexOf(e) < neu.indexOf(q))), o = this.freierPlatz(this.sichtbarBei(this.v), this.v.k, da) || this.freierPlatz(this.sichtbarBei(this.passend()), this.passK, da); if (o) [q.x, q.y] = o; else q.frei = false; }
    S.ordneSchalen(); this.schiebeUnterSchalen(neu.filter(q => q.frei));
  },
  // Überdecken sich Schalen, weicht die spätere auf den nächsten freien Platz aus. vorn bleibt in jedem Fall stehen
  entzerre(vorn = null) {
    if (!this.feldAn() || !this.einst().schaleSchiebt) return; const l = this.schalen().slice().sort((a, b) => (b === vorn) - (a === vorn)), g = this.spiel.schaleWelt(), f = this.sichtbarBei(this.passend()), weg = [];
    l.forEach((q, i) => { const da = l.slice(0, i); if (!da.some(e => Math.abs(e.x - q.x) < 0.8 * g && Math.abs(e.y - q.y) < 0.7 * g)) return; const o = this.freierPlatz(f, this.passK, l.filter(e => e !== q), q); if (o) { [q.x, q.y] = o; q.frei = true; weg.push(q); } });
    this.schiebeUnterSchalen(weg);
  },
  // Einstellung „Schalen schieben Teile weg“: erst rückt die Vorlage, dann die Teile
  schiebeUnterSchalen(l) { if (!l.length || !this.einst().schaleSchiebt || this.spiel.s.schale) return; this.vorlageWeicht?.(); this.spiel.raeume(l, this.flaeche(), this.vorlageFeld()); },
  // Die Vorlage als Rechteck auf dem Tisch. null: ausgeblendet, soll nichts verdrängen oder ist so groß, dass daneben kaum Platz bleibt
  vorlageFeld() {
    const r = this.einst().verdraengt && this.vorlageOrt?.(), f = this.frei; if (!r || r.width * r.height > 0.5 * f.b * f.h) return null; const [x0, y0] = this.welt(r.left, r.top), [x1, y1] = this.welt(r.right, r.bottom); return { x0, y0, x1, y1 };
  },
  // Teile und Schalen unter der Vorlage rücken daneben. nur: höchstens diese Teile
  schiebeUnterVorlage(nur = null) {
    const v = this.vorlageFeld(), S = this.spiel; if (!v || S.fertig()) return; const f = this.flaeche(), g = S.schaleWelt(), weg = [];
    if (!nur && this.feldAn()) for (const q of this.schalen()) if (q.x + 0.4 * g > v.x0 && q.x - 0.4 * g < v.x1 && q.y + 0.4 * g > v.y0 && q.y - 0.36 * g < v.y1) { const o = this.freierPlatz(this.sichtbarBei(this.v), this.v.k, this.schalen().filter(e => e !== q), q); if (o) { [q.x, q.y] = o; q.frei = true; weg.push(q); } }
    S.raeumeVorlage(v, f, nur && new Set(nur)); if (this.einst().schaleSchiebt) S.raeume(weg, f, v);
  },
  // Vorlage eingeblendet, bewegt oder wieder der ganze Tisch zu sehen. still: ohne eigenen Schritt für Zurück
  macheVorlageFrei(still = false) { this.raeumeAuf(() => this.schiebeUnterVorlage(), still); },
  // Einstellung für die Schalen eben eingeschaltet
  macheSchalenFrei() { this.raeumeAuf(() => { this.entzerre(); this.schiebeUnterSchalen(this.schalen()); this.schiebeUnterVorlage(); }); },
  raeumeAuf(tun, still = false) {
    if (!this.spiel || this.halt || this.film || this.zeiger.size || this.feld) return; const T = this.spiel.s.teile, vor = this.abbild(), von = T.map((t, i) => [t.x, t.y, this.winkel(i)]); tun();
    if (!T.some((t, i) => t.x !== vor.teile[i].x || t.y !== vor.teile[i].y) && !this.schalen().some((q, i) => q.x !== vor.schalen[i].x || q.y !== vor.schalen[i].y)) return;
    if (!still) { this.vorher = vor; this.schritt(); } if (!this.wenigBewegung) { this.schwung = null; this.flug = { von, t: performance.now(), dauer: 320 }; } this.alt = true; this.neu(); this.melde("stand");
  },
  // Platz im Bereich f mit den wenigsten Teilen darunter, nie auf dem Rahmen oder einer anderen Schale. nah: möglichst dicht bei dieser Stelle
  freierPlatz(f, k, da, nah = null) {
    const { B, H, teile: T } = this.spiel.s, g = this.spiel.schaleWelt(), u = this.spiel.form.u, z = 14 / k, x0 = f.x0 + 0.56 * g, x1 = f.x1 - 0.56 * g, y0 = f.y0 + Math.max(0.42 * g, 0.32 * g + z), y1 = f.y1 - 0.4 * g - z; if (x1 < x0 || y1 < y0) return null;
    const zahl = new Map(); for (const t of T) zahl.set(t.g, (zahl.get(t.g) || 0) + 1); const lose = T.filter(t => !t.a && !t.fest), V = this.vorlageOrt?.(), n = 36; let best = null;
    for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) {
      const x = x0 + (x1 - x0) * a / n, y = y0 + (y1 - y0) * b / n; if (x > -0.54 * g && x < B + 0.54 * g && y > -0.4 * g - z && y < H + 0.42 * g) continue; if (da.some(q => Math.abs(q.x - x) < 1.06 * g && Math.abs(q.y - y) < g)) continue;
      let w = 0; for (const t of lose) if (Math.abs(t.x - x) < 0.5 * g + 0.3 * u && Math.abs(t.y - y) < 0.44 * g + 0.3 * u) w += zahl.get(t.g) > 1 ? 6 : 1;
      if (V) { const X = this.v.x + x * this.v.k, Y = this.v.y + y * this.v.k, r = g * this.v.k / 2; if (X + r > V.left && X - r < V.right && Y + r > V.top && Y - r < V.bottom) { if (nah) continue; w += 40; } }
      if (nah) w = 0.2 * w + 8 * Math.hypot(nah.x - x, nah.y - y) / g;
      // Bei Gleichstand nah am Rand des Bereichs und bei den anderen Schalen
      w += 0.5 * Math.min(a, n - a, b, n - b) / n; if (da.length) w += Math.min(...da.map(q => Math.hypot(q.x - x, q.y - y))) / Math.hypot(x1 - x0, y1 - y0); if (!best || w < best[0]) best = [w, x, y];
    }
    return best && [best[1], best[2]];
  },
  // Ist diese Schale gerade ganz zu sehen?
  siehtSchale(q) { const g = this.spiel.schaleWelt() * 0.4, s = this.sichtbarBei(this.v); return q.x - g > s.x0 && q.x + g < s.x1 && q.y - g > s.y0 && q.y + g < s.y1; },
  baueSchale() { const l = this.schalen(), zahl = FARBEN.map((_, i) => l.filter(q => q.farbe === i).length), id = l.reduce((m, q) => Math.max(m, q.id), 0) + 1; return this.spiel.neueSchale(this.nameNeu?.(id) || String(id), zahl.indexOf(Math.min(...zahl)), this.seiten); },
  neueSchale() { return this.aendere(() => this.baueSchale()); },
  loescheSchale(id) { if (this.sammelt === id) this.sammle(0); this.aendere(() => { this.spiel.loescheSchale(id, this.seiten); if (!this.spiel.s.schale) { this.schiebeUnterSchalen(this.schalen()); this.schiebeUnterVorlage(); } if (this.sieb === "s" + id) this.sieb = "alle"; }); },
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

  // ---------- Finger auf einer Schale: antippen öffnet, ziehen verschiebt. Teile darunter weichen aus ----------
  feldRunter(e, p, q) { const [x, y] = this.welt(p.x, p.y); this.modus = "feld"; this.feld = { id: e.pointerId, q, x: p.x, y: p.y, dx: q.x - x, dy: q.y - y, zieht: false }; },
  feldBewegt(e, p) {
    const f = this.feld; if (e.pointerId !== f.id) return; if (!f.zieht) { if (Math.hypot(p.x - f.x, p.y - f.y) < 9) return; f.zieht = true; this.merke(); this.alt = true; }
    const [x, y] = this.welt(p.x, p.y), t = f.flaeche ||= this.flaeche(), g = this.spiel.schaleWelt(), z = 14 / this.passK;
    // Rand der Schale, Schild und Anzahl bleiben sichtbar
    f.q.x = klemme(x + f.dx, t.x0 + 0.56 * g, t.x1 - 0.56 * g); f.q.y = klemme(y + f.dy, t.y0 + Math.max(0.42 * g, 0.32 * g + z), t.y1 - 0.4 * g - z); f.q.frei = true; this.neu();
  },
  feldHoch(e) { const f = this.feld; if (e.pointerId === f.id) { this.feld = null; this.modus = "warten"; if (f.zieht) { this.schiebeUnterSchalen([f.q]); this.entzerre(f.q); this.schiebeUnterVorlage(); this.schritt(); this.alt = true; this.melde("stand"); } else if (e.type === "pointerup") this.setzeSieb(this.offen() === f.q.id ? "alle" : "s" + f.q.id); } if (!this.zeiger.size) this.modus = null; this.neu(); },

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
