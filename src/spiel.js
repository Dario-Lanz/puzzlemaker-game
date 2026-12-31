// Spiellogik ohne Oberfläche. Ein Stand ist ein einfaches Objekt und lässt sich unverändert speichern.
// Teil: x, y Mitte auf dem Tisch, r Vierteldrehungen, g Gruppe, fest liegt im Rahmen, z Höhe im Stapel,
// w leichte Schräglage bis zum ersten Anfassen, v liegt auf der Vorderseite (Rückseite sichtbar)
import { zerlege, zufall } from "./formen.js";

export const dreh = (r, x, y) => { r = ((r % 4) + 4) % 4; return r === 0 ? [x, y] : r === 1 ? [-y, x] : r === 2 ? [-x, -y] : [y, -x]; };
export const NAEHE = { genau: 0.12, normal: 0.2, leicht: 0.32 };

const inRechteck = v => (x, y, r) => x > v.x0 - r && x < v.x1 + r && y > v.y0 - r && y < v.y1 + r;
export class Spiel {
  constructor(stand) {
    this.s = stand;
    this.form = zerlege(stand);
    if (!stand.teile) {
      const z = zufall(stand.startwert ^ 0x5bd1e995);
      stand.teile = this.form.teile.map((t, i) => ({ x: t.hx, y: t.hy, r: stand.drehen ? Math.floor(z() * 4) : 0, g: i, fest: false, z: i, w: 0, v: false }));
      this.streue(stand.seiten || 1.4, z);
    }
    this.hoch = stand.teile.reduce((m, t) => Math.max(m, t.z), 0);
  }
  get n() { return this.s.teile.length; }
  gruppe(g) { const l = []; this.s.teile.forEach((t, i) => { if (t.g === g) l.push(i); }); return l; }
  verbundene() { const m = new Map(); this.s.teile.forEach((t, i) => m.has(t.g) ? m.get(t.g).push(i) : m.set(t.g, [i])); return m; }
  // Was beim Aufräumen und Wegschieben zusammenbleibt: verbundene Teile, ohne Einrasten auch lose aneinandergelegte.
  // Ob sie zusammengehören, spielt dabei keine Rolle, sonst verriete es etwas.
  gruppen() {
    const m = this.verbundene(); if (!this.lose?.()) return m;
    const T = this.s.teile, { cb, ch, u } = this.form, tol = NAEHE.leicht * u, z = Math.max(cb, ch) + tol, feld = new Map(), chef = new Map([...m.keys()].map(g => [g, g])), wer = g => { while (chef.get(g) !== g) g = chef.get(g); return g; };
    T.forEach((t, i) => { if (t.fest || t.a || t.v || t.w) return; const s = Math.floor(t.x / z) * 8192 + Math.floor(t.y / z); feld.has(s) ? feld.get(s).push(i) : feld.set(s, [i]); });
    for (const [s, l] of feld) for (const q of [0, 1, 8191, 8192, 8193]) for (const i of l) for (const j of feld.get(s + q) || []) {
      const a = T[i], b = T[j]; if (i === j || (a.r - b.r) % 2) continue; const [w, h] = a.r % 2 ? [ch, cb] : [cb, ch], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
      if (Math.hypot(dx - w, dy) <= tol || Math.hypot(dx, dy - h) <= tol) chef.set(wer(a.g), wer(b.g));
    }
    const neu = new Map(); for (const [g, l] of m) { const k = wer(g); neu.has(k) ? neu.get(k).push(...l) : neu.set(k, l); } return neu;
  }
  gelegt() { let n = 0; for (const l of this.verbundene().values()) if (l.length > 1 || this.s.teile[l[0]].fest) n += l.length; return n; }
  // Ohne Einrasten: Liegt jedes Teil richtig neben seinen Nachbarn? Wo auf dem Tisch, ist egal
  liegtFertig() {
    const T = this.s.teile, F = this.form.teile, tol = NAEHE.leicht * this.form.u;
    return T.every((t, i) => !t.a && !t.v && Math.abs(t.w) <= 0.3 && F[i].nachbarn.every(n => { if (n < 0) return true; const [x, y] = dreh(t.r, F[n].hx - F[i].hx, F[n].hy - F[i].hy); return T[n].r === t.r && Math.hypot(T[n].x - t.x - x, T[n].y - t.y - y) <= tol; }));
  }
  fertig() { return this.s.teile.every(t => t.fest); }
  randFertig() {
    const l = this.form.teile.map((f, i) => f.rand ? this.s.teile[i] : null).filter(Boolean);
    return l.every(t => t.fest) || l.every(t => t.g === l[0].g);
  }
  // Halbe Ausdehnung eines Teils samt Nasen, je nach Drehung
  mass(r) { const { cb, ch, ueber } = this.form, b = cb / 2 + ueber, h = ch / 2 + ueber; return r % 2 ? [h, b] : [b, h]; }
  kasten(l) {
    let x0 = 1 / 0, y0 = 1 / 0, x1 = -1 / 0, y1 = -1 / 0;
    for (const i of l) { const t = this.s.teile[i], [b, h] = this.mass(t.r); x0 = Math.min(x0, t.x - b); x1 = Math.max(x1, t.x + b); y0 = Math.min(y0, t.y - h); y1 = Math.max(y1, t.y + h); }
    return { x0, y0, x1, y1 };
  }
  verschiebe(l, dx, dy) { for (const i of l) { this.s.teile[i].x += dx; this.s.teile[i].y += dy; } }
  nachOben(l) { l.slice().sort((a, b) => this.s.teile[a].z - this.s.teile[b].z).forEach(i => { this.s.teile[i].z = ++this.hoch; }); }
  drehe(l, viertel, px, py) {
    for (const i of l) { const t = this.s.teile[i], [x, y] = dreh(viertel, t.x - px, t.y - py); t.x = px + x; t.y = py + y; t.r = (((t.r + viertel) % 4) + 4) % 4; }
  }
  // Randteile legen sich mit ihrer geraden Kante an die Linie des Rahmens, Ecken an beide.
  // Das verrät nicht, ob die Stelle stimmt: Es zählt nur, dass die gerade Kante nach außen zeigt.
  // los: Richtungen, in denen das Teil gerade vom Rand weggezogen wurde. Dort bleibt es frei.
  schmiege(l, tol, los = {}) {
    if (this.s.teile[l[0]].fest || this.s.teile[l[0]].a || this.s.teile[l[0]].v) return false;
    let [mx, my] = this.zurLinie(l, tol); if (los.x) mx = null; if (los.y) my = null;
    if (mx === null && my === null) return false; this.verschiebe(l, mx || 0, my || 0); return true;
  }
  // Weg der geraden Kanten bis zur Linie, null heißt zu weit weg. vx, vy: Lage um so viel versetzt betrachten
  zurLinie(l, tol, vx = 0, vy = 0) {
    const { B, H, spalten, zeilen, teile: T } = this.s, F = this.form.teile, u = this.form.u; let mx = null, my = null;
    for (const i of l) {
      const t = { x: T[i].x + vx, y: T[i].y + vy, r: T[i].r }, f = F[i], s = i % spalten, z = Math.floor(i / spalten);
      if (t.x < -u * 0.6 || t.y < -u * 0.6 || t.x > B + u * 0.6 || t.y > H + u * 0.6) continue;
      for (const [da, x, y] of [[s === 0, -f.hx, 0], [s === spalten - 1, B - f.hx, 0], [z === 0, 0, -f.hy], [z === zeilen - 1, 0, H - f.hy]]) {
        if (!da) continue; const [kx, ky] = dreh(t.r, x, y), quer = Math.abs(kx) > Math.abs(ky), d = quer ? (kx < 0 ? 0 : B) - t.x - kx : (ky < 0 ? 0 : H) - t.y - ky;
        if (Math.abs(d) > tol) continue; if (quer) { if (mx === null || Math.abs(d) < Math.abs(mx)) mx = d; } else if (my === null || Math.abs(d) < Math.abs(my)) my = d;
      }
    }
    return [mx, my];
  }
  // Nach dem Loslassen: einrasten. Liefert die beteiligten Teile oder null.
  // rahmen: false, wenn er ausgeblendet ist. Dann haften Teile nur aneinander, nicht an einer unsichtbaren Stelle
  raste(g, naehe = NAEHE.normal, rahmen = true) {
    if (this.s.teile[this.gruppe(g)[0]].a) return null;
    const T = this.s.teile, F = this.form.teile, tol = naehe * this.form.u; let l = this.gruppe(g), traf = false;
    for (let weiter = true; weiter;) {
      weiter = false;
      if (rahmen && !T[l[0]].fest && T[l[0]].r === 0) {
        const t = T[l[0]], dx = F[l[0]].hx - t.x, dy = F[l[0]].hy - t.y;
        if (!T[l[0]].v && Math.hypot(dx, dy) <= tol) { this.setzeFest(l); traf = true; }
      }
      suche: for (const i of l) for (const n of F[i].nachbarn) {
        if (n < 0 || T[n].g === T[i].g || T[n].r !== T[i].r || T[n].a || T[n].v || T[i].v || Math.abs(T[n].w) > 0.3) continue;
        const [ex, ey] = dreh(T[i].r, F[n].hx - F[i].hx, F[n].hy - F[i].hy), dx = T[n].x - ex - T[i].x, dy = T[n].y - ey - T[i].y;
        if (Math.hypot(dx, dy) > tol) continue;
        const andere = this.gruppe(T[n].g), fest = T[n].fest || T[i].fest;
        if (T[i].fest) this.verschiebe(andere, -dx, -dy); else this.verschiebe(l, dx, dy);
        for (const k of andere) { T[k].g = T[i].g; T[k].w = 0; }
        l = l.concat(andere); traf = weiter = true;
        if (fest) this.setzeFest(l);
        break suche;
      }
    }
    // Ganzes Bild außerhalb des Rahmens fertig: an seinen Platz legen
    if (l.length === this.n && !T[0].fest) { l.forEach(i => { T[i].r = 0; }); this.setzeFest(l); }
    return traf ? l : null;
  }
  setzeFest(l) { for (const i of l) { const t = this.s.teile[i]; t.x = this.form.teile[i].hx; t.y = this.form.teile[i].hy; t.r = 0; t.w = 0; t.fest = true; } }
  wende(i) { const t = this.s.teile[i]; if (!t.v) return false; t.v = false; t.w = 0; return true; }
  // Kleinere Gruppen nicht unter einer großen verschwinden lassen
  kleineNachOben(l) {
    const k = this.kasten(l), rein = [];
    for (const [g, m] of this.gruppen()) {
      if (m.length >= l.length || g === this.s.teile[l[0]].g || this.s.teile[m[0]].fest || this.s.teile[m[0]].a) continue;
      const q = this.kasten(m); if (q.x0 < k.x1 && q.x1 > k.x0 && q.y0 < k.y1 && q.y1 > k.y0) rein.push(...m);
    }
    this.nachOben(rein);
  }
  // Ausgeschüttet: unregelmäßig, schräg, manche verkehrt herum. Teile dürfen sich leicht überdecken, der Rahmen bleibt frei.
  streue(seiten, z) {
    const { B, H } = this.s, u = this.form.u, T = this.s.teile, n = T.length;
    this.verteile(seiten, "mischen", z); const q = this.s.tisch, r = T.map(() => (0.54 + z() * 0.2) * u);
    // Jedes Teil hält einen eigenen Abstand zum Rand, sonst lägen sie dort in einer Reihe
    const abstand = T.map(() => [(0.6 + z() * 0.5) * u, (0.58 + z() * 0.45) * u]);
    for (const t of T) { t.x += (z() - 0.5) * 1.5 * u; t.y += (z() - 0.5) * 1.5 * u; t.w = this.s.drehen ? (z() - 0.5) * Math.PI / 2 : (z() - 0.5) * 0.7; t.v = false; t.z = z(); }
    // Etwa jedes sechste Teil zeigt die Rückseite, Randteile und innere Teile anteilig
    const F = this.form.teile, viele = Math.max(1, Math.round(n / 6)), rand = T.filter((_, i) => F[i].rand), innen = T.filter((_, i) => !F[i].rand), amRand = Math.max(1, Math.round(viele * rand.length / n));
    for (const [l, wieviel] of [[rand, amRand], [innen, viele - amRand]]) for (let k = Math.min(wieviel, l.length); k > 0;) { const t = l[Math.floor(z() * l.length)]; if (!t.v) { t.v = true; k--; } }
    const weite = 1.6 * u;
    for (let k = 0; k < 90; k++) {
      // Nur Teile aus benachbarten Feldern vergleichen, sonst dauert es bei 2000 Teilen zu lange
      const feld = new Map(), fx = t => Math.floor(t.x / weite), fy = t => Math.floor(t.y / weite);
      T.forEach((t, i) => { const s = fx(t) * 4096 + fy(t); feld.has(s) ? feld.get(s).push(i) : feld.set(s, [i]); });
      for (let i = 0; i < n; i++) for (let gx = fx(T[i]) - 1, ex = gx + 2, y0 = fy(T[i]) - 1; gx <= ex; gx++) for (let gy = y0; gy <= y0 + 2; gy++) for (const j of feld.get(gx * 4096 + gy) || []) { if (j <= i) continue; const a = T[i], b = T[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-3, f = r[i] + r[j] - d; if (f > 0) { const m = f * 0.45 / d; a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m; } }
      for (let i = 0; i < n; i++) {
        const t = T[i], [rand, frei] = abstand[i], l = t.x + frei, re = B + frei - t.x, o = t.y + frei, un = H + frei - t.y;
        if (l > 0 && re > 0 && o > 0 && un > 0) { const m = Math.min(l, re, o, un); if (m === l) t.x = -frei; else if (m === re) t.x = B + frei; else if (m === o) t.y = -frei; else t.y = H + frei; }
        t.x = Math.max(q.x0 + rand, Math.min(q.x1 - rand, t.x)); t.y = Math.max(q.y0 + rand, Math.min(q.y1 - rand, t.y));
      }
    }
    T.map((_, i) => i).sort((a, b) => T[a].z - T[b].z).forEach((i, k) => { T[i].z = k; });
  }
  // Schale: a heißt, das Teil liegt nicht auf dem Tisch. Der Tisch schrumpft auf den Rahmen mit etwas Ablage.
  inSchale() {
    const { B, H, teile: T } = this.s, l = Math.max(B, H), m = Math.max(0.05 * l, Math.min(0.11 * l, 1.1 * this.form.u)), q = this.s.tisch = { x0: -m, y0: -m, x1: B + m, y1: H + m }, hinein = []; this.s.schale = true;
    for (const g of this.gruppen().values()) {
      if (T[g[0]].fest || T[g[0]].s && T[g[0]].a) continue; if (g.length === 1) { this.legeInSchale(g[0], 0); hinein.push(g[0]); continue; }
      const k = this.kasten(g); this.verschiebe(g, Math.max(q.x0 - k.x0, Math.min(q.x1 - k.x1, 0)), Math.max(q.y0 - k.y0, Math.min(q.y1 - k.y1, 0)));
    }
    return hinein;
  }
  // Teile in eigenen Schalen (s) bleiben, wo sie sind
  ausSchale() { this.s.schale = false; for (const t of this.s.teile) if (t.a && !t.s) t.a = false; }
  // ---------- Eigene Schalen ----------
  neueSchale(name, farbe, seiten) { const l = this.s.schalen ||= [], id = l.reduce((m, q) => Math.max(m, q.id), 0) + 1; l.push({ id, name, farbe, x: 0, y: 0 }); this.ordneSchalen(seiten); return id; }
  legeInSchale(i, id) { const { B, H } = this.s; Object.assign(this.s.teile[i], { a: true, s: id || 0, v: false, w: 0, x: B / 2, y: H / 2 }); }
  // Der Inhalt wird wieder lose: im Streifen oder auf dem Tisch am Platz vom Anfang
  loescheSchale(id, seiten) {
    const T = this.s.teile, a = this.s.schale ? null : this.anfang(); this.s.schalen = (this.s.schalen || []).filter(q => q.id !== id); this.ordneSchalen(seiten); const q = this.s.basis;
    T.forEach((t, i) => { if (t.s !== id) return; t.s = 0; if (!a) return; const u = a.teile[i], r = this.form.u * 0.6; Object.assign(t, { a: false, w: u.w, x: Math.max(q.x0 + r, Math.min(q.x1 - r, u.x)), y: Math.max(q.y0 + r, Math.min(q.y1 - r, u.y)), z: ++this.hoch }); });
  }
  // Rechteck um alles, was auf dem Tisch liegt, außer dem gerade Angefassten: Teilemitten und Schalen
  umInhalt(ohne = null) {
    const m = 0.35 * this.form.u, g = this.schaleWelt() * 0.38, k = { x0: 1 / 0, y0: 1 / 0, x1: -1 / 0, y1: -1 / 0 }, dazu = (x, y, r) => { k.x0 = Math.min(k.x0, x - r); k.x1 = Math.max(k.x1, x + r); k.y0 = Math.min(k.y0, y - r); k.y1 = Math.max(k.y1, y + r); };
    this.s.teile.forEach((t, i) => { if (!t.a && !ohne?.has(i)) dazu(t.x, t.y, m); }); if (!this.s.schale) for (const q of this.s.schalen || []) if (!ohne?.has(q)) dazu(q.x, q.y, g); return k;
  }
  // Größe einer Schale auf dem Tisch, von ordneSchalen festgelegt
  schaleWelt() { const q = this.s.basis || this.s.tisch; return (this.s.fach || 0.157 * Math.sqrt((q.x1 - q.x0) * (q.y1 - q.y0))) / 1.12; }
  // Schalen stehen in Reihen unter oder rechts neben den Teilen, je nachdem, wobei alles größer bleibt. Der Tisch wächst mit.
  ordneSchalen(seiten = this.s.seiten || 1.4) {
    const s = this.s, l = s.schalen || []; if (s.schale) return; const b = s.basis ||= { ...s.tisch }; const reihen = l.filter(e => !e.frei); if (!l.length) { s.tisch = { ...b }; return; }
    const w = b.x1 - b.x0, h = b.y1 - b.y0, [fb, fh] = this.sicht || [seiten * 800, 800], gut = q => Math.min(fb / (q.x1 - q.x0), fh / (q.y1 - q.y0));
    // Selbst hingestellte Schalen brauchen keinen zusätzlichen Platz
    if (!reihen.length) { s.tisch = { ...b }; s.fach = Math.max(0.157 * Math.sqrt(w * h), Math.min(80, Math.sqrt(0.45 * fb * fh / l.length)) / gut(b)); return; }
    // Alle Reihenlängen unter und neben den Teilen durchrechnen, die mit dem größten Tisch gewinnt.
    // Jede Schale bekommt dabei möglichst 80 Bildpunkte Platz, bei sehr vielen weniger.
    const ziel = Math.min(80, Math.sqrt(0.45 * fb * fh / l.length)), lege = (u, n) => {
      let g = 0.157 * Math.sqrt(w * h), q, k; for (let r = 0; r < 20; r++) { const d = Math.ceil(reihen.length / n) * g, mehr = Math.max(0, n * g - (u ? w : h)) / 2; q = u ? { x0: b.x0 - mehr, x1: b.x1 + mehr, y0: b.y0, y1: b.y1 + d } : { x0: b.x0, x1: b.x1 + d, y0: b.y0 - mehr, y1: b.y1 + mehr }; k = gut(q); if (ziel / k <= g * 1.005) break; g = Math.min(ziel / k, 2 * Math.max(w, h)); }
      return { u, g, n, q, k };
    };
    let best = null; for (let n = 1; n <= reihen.length; n++) for (const u of [true, false]) { const x = lege(u, n); if (!best || x.k > best.k * 1.001) best = x; }
    const { u, g, n, q } = best; s.tisch = q; s.fach = g;
    reihen.forEach((e, i) => {
      const reihe = Math.floor(i / n), m = Math.min(n, reihen.length - reihe * n), lang = (i % n - (m - 1) / 2) * Math.min(g * 1.25, Math.max(g, (u ? w : h) / n)), quer = (reihe + 0.5) * g; [e.x, e.y] = u ? [(b.x0 + b.x1) / 2 + lang, b.y1 + quer] : [b.x1 + quer, (b.y0 + b.y1) / 2 + lang];
    });
  }
  // Teile unter diesen Schalen und ihrem Schild rücken auf den nächsten freien Fleck innerhalb von f, nicht unter die Vorlage v
  raeume(schalen, f, v = null) {
    if (!schalen.length) return; for (const q of schalen) this.gruppenWeg(this.schalenFeld(q), f, v); this.weiche(this.unterSchalen(schalen), v, f, 1.6 * this.schaleWelt());
  }
  schalenFeld(q) { const g = this.schaleWelt(); return { x0: q.x - 0.47 * g, x1: q.x + 0.47 * g, y0: q.y - 0.4 * g, y1: q.y + 0.48 * g }; }
  unterSchalen(l) { const g = this.schaleWelt(); return (x, y, r) => l.some(q => Math.abs(q.x - x) < 0.5 * g + r && y - q.y > -0.42 * g - r && y - q.y < 0.52 * g + r); }
  // Teile unter der Vorlage v (Rechteck auf dem Tisch) rücken daneben. nur: höchstens diese Teile
  raeumeVorlage(v, f, nur = null) {
    this.gruppenWeg(v, f, v, nur); this.weiche(inRechteck(v), v, f, Math.max(v.x1 - v.x0, v.y1 - v.y0) / 2, nur);
  }
  // Verbundene Teile im Rechteck q wandern als Ganzes auf den nächsten Platz, der frei von Schalen und Vorlage v ist. Gibt es keinen, bleiben sie
  gruppenWeg(q, f, v, nur = null) {
    const { teile: T } = this.s, u = this.form.u, sperren = (this.s.schale ? [] : (this.s.schalen || []).map(e => this.schalenFeld(e))).concat(q, v || []), weit = Math.max(f.x1 - f.x0, f.y1 - f.y0);
    for (const l of this.gruppen().values()) {
      if (l.length < 2 || T[l[0]].fest || T[l[0]].a || nur && !nur.has(l[0])) continue; const k = this.kasten(l), auf = (e, x, y) => k.x0 + x < e.x1 && k.x1 + x > e.x0 && k.y0 + y < e.y1 && k.y1 + y > e.y0; if (!auf(q, 0, 0)) continue;
      suche: for (let r = 0.2 * u; r < weit; r += 0.2 * u) for (let w = 0; w < 32; w++) { const x = Math.cos(w * Math.PI / 16) * r, y = Math.sin(w * Math.PI / 16) * r; if (k.x0 + x < f.x0 || k.x1 + x > f.x1 || k.y0 + y < f.y0 || k.y1 + y > f.y1 || sperren.some(e => auf(e, x, y))) continue; this.verschiebe(l, x, y); break suche; }
    }
  }
  // Einzelne Teile, für die weg(x, y, r) gilt, auf den nächsten freien Fleck legen. Was außerhalb des Rahmens lag, kommt nicht hinein.
  weiche(weg, v, f, weit, nur = null) {
    const { B, H, teile: T } = this.s, u = this.form.u, m = 0.45 * u, schale = this.s.schale ? () => false : this.unterSchalen(this.s.schalen || []), vorlage = v ? inRechteck(v) : () => false, zahl = new Set([...this.gruppen().values()].filter(l => l.length > 1).flat()), R = weit + 9 * u, z = 2 * u, feld = new Map(), wo = t => Math.floor(t.x / z) * 8192 + Math.floor(t.y / z);
    T.forEach(t => { if (!t.a) { const s = wo(t); feld.has(s) ? feld.get(s).push(t) : feld.set(s, [t]); } });
    T.forEach((t, i) => {
      if (t.a || t.fest || nur && !nur.has(i) || zahl.has(i) || !weg(t.x, t.y, 0.35 * u)) return; const innen = t.x > -m && t.x < B + m && t.y > -m && t.y < H + m; let best = null;
      for (let r = 0.3 * u; r < R; r += 0.3 * u) { if (best && r / u > best[0]) break; for (let w = 0; w < 24; w++) {
        const x = t.x + Math.cos(w * Math.PI / 12) * r, y = t.y + Math.sin(w * Math.PI / 12) * r; if (x < f.x0 + m || x > f.x1 - m || y < f.y0 + m || y > f.y1 - m || !innen && x > -m && x < B + m && y > -m && y < H + m || weg(x, y, 0.45 * u) || vorlage(x, y, 0.45 * u) || schale(x, y, 0.45 * u)) continue;
        let p = r / u; const a = Math.floor(x / z), b = Math.floor(y / z); for (let j = a - 1; j <= a + 1; j++) for (let k = b - 1; k <= b + 1; k++) for (const o of feld.get(j * 8192 + k) || []) { const d = Math.hypot(o.x - x, o.y - y) / u; if (o !== t && d < 0.95) p += (0.95 - d) * 24; } if (!best || p < best[0]) best = [p, x, y];
      } }
      if (!best) return; const alt = feld.get(wo(t)); alt.splice(alt.indexOf(t), 1); t.x = best[1]; t.y = best[2]; const s = wo(t); feld.has(s) ? feld.get(s).push(t) : feld.set(s, [t]);
    });
  }
  // Alle Schalen zurück in die Reihe, nachdem sich der Tisch geändert hat
  tischNeu(q, seiten) { this.s.basis = { ...q }; this.s.tisch = { ...q }; for (const e of this.s.schalen || []) e.frei = false; this.ordneSchalen(seiten); }
  // Dieselbe Unordnung wie am Anfang, aus dem Startwert
  anfang() { const { B, H, spalten, zeilen, startwert, drehen, seiten } = this.s; return new Spiel({ B, H, spalten, zeilen, startwert, drehen, seiten }).s; }
  // Lose Teile zurück an ihre Plätze vom Anfang. Der Startwert liefert dieselbe Unordnung noch einmal.
  // Gewendet, gedreht und verbunden bleibt, was schon gewendet, gedreht und verbunden ist.
  unordnen(seiten) {
    const { B, H, teile: T } = this.s, a = this.anfang(), q = a.tisch, grosse = [], kleine = [];
    this.ausSchale(); this.tischNeu(q, seiten);
    for (const l of this.gruppen().values()) {
      if (T[l[0]].fest || T[l[0]].a) continue;
      if (l.length === 1) { const t = T[l[0]], u = a.teile[l[0]]; t.x = u.x; t.y = u.y; t.w = u.w; kleine.push(l[0]); continue; }
      // Verbundene Teile: an den Platz eines ihrer Teile, sofern der Rahmen frei bleibt, sonst liegen lassen
      grosse.push(l); const k = this.kasten(l), auf = (x, y) => [Math.max(q.x0 - k.x0, Math.min(q.x1 - k.x1, x)), Math.max(q.y0 - k.y0, Math.min(q.y1 - k.y1, y))];
      const ziel = l.map(i => auf(a.teile[i].x - T[i].x, a.teile[i].y - T[i].y)).find(([x, y]) => k.x1 + x <= 0 || k.x0 + x >= B || k.y1 + y <= 0 || k.y0 + y >= H);
      this.verschiebe(l, ...(ziel || auf(0, 0)));
    }
    for (const l of grosse.sort((x, y) => y.length - x.length)) this.nachOben(l);
    kleine.sort((x, y) => a.teile[x].z - a.teile[y].z).forEach(i => { T[i].z = ++this.hoch; });
  }
  // Lose Teile ohne Überlappung rund um den Rahmen legen. art: mischen, ordnen oder rand (Randteile nach außen)
  verteile(seiten, art, z = zufall((this.s.startwert + this.hoch) >>> 0)) {
    const { B, H } = this.s, F = this.form, T = this.s.teile, platz = 2 * (Math.max(F.cb, F.ch) / 2 + F.ueber) * 1.01, luft = 0.25 * F.u;
    this.ausSchale(); const alle = [...this.gruppen().values()]; for (const t of T) t.w = 0;
    const lose = alle.filter(l => !T[l[0]].fest && !T[l[0]].a).map(l => ({ l, k: this.kasten(l), rand: l.some(i => F.teile[i].rand), zufall: z() }));
    const mx = Math.max(1, Math.floor((B + 2 * luft) / platz)), my = Math.max(1, Math.floor((H + 2 * luft) / platz));
    // Alle Tischgrößen mit genug Plätzen, die mit den größten Teilen auf dem Bildschirm zuerst
    const tische = [];
    for (let li = 0; li < 45; li++) for (let ob = 0; ob < 45; ob++) if ((mx + 2 * li) * (my + 2 * ob) - mx * my >= lose.length) { tische.push([li, ob, Math.min(seiten / (B + 2 * luft + 2 * li * platz), 1 / (H + 2 * luft + 2 * ob * platz)), li + ob]); }
    tische.sort((a, b) => b[2] - a[2] || a[3] - b[3]);
    const linien = (n, m, lang) => { const e = []; for (let i = 0; i <= n; i++) e.push(-luft - (n - i) * platz); for (let i = 1; i <= m; i++) e.push(-luft + (lang + 2 * luft) * i / m); for (let i = 1; i <= n; i++) e.push(lang + luft + i * platz); return e; };
    for (const [li, ob] of tische) {
      const X = linien(li, mx, B), Y = linien(ob, my, H), nx = X.length - 1, ny = Y.length - 1, voll = new Uint8Array(nx * ny);
      for (let y = ob; y < ob + my; y++) for (let x = li; x < li + mx; x++) voll[y * nx + x] = 1;
      const aussen = (x, y) => Math.min(x, y, nx - 1 - x, ny - 1 - y), plaetze = [];
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (!voll[y * nx + x]) plaetze.push([x, y]);
      const nah = plaetze.slice().sort((a, b) => aussen(b[0], b[1]) - aussen(a[0], a[1])), fern = plaetze.slice().sort((a, b) => aussen(a[0], a[1]) - aussen(b[0], b[1]));
      const folge = lose.slice().sort((a, b) => b.l.length - a.l.length || (art === "rand" ? b.rand - a.rand : 0) || (art === "mischen" || art === "rand" ? a.zufall - b.zufall : a.k.y0 - b.k.y0));
      const ziel = []; let alle = true;
      for (const g of folge) {
        const b = g.k.x1 - g.k.x0, h = g.k.y1 - g.k.y0; let fund = null;
        for (const [x, y] of art === "rand" && g.rand ? fern : nah) {
          let ex = x, ey = y; while (ex < nx && X[ex + 1] - X[x] < b - 0.01) ex++; while (ey < ny && Y[ey + 1] - Y[y] < h - 0.01) ey++;
          if (ex >= nx || ey >= ny) continue;
          let frei = true; for (let yy = y; yy <= ey && frei; yy++) for (let xx = x; xx <= ex; xx++) if (voll[yy * nx + xx]) { frei = false; break; }
          if (frei) { fund = [x, y, ex, ey]; break; }
        }
        if (!fund) { alle = false; break; }
        const [x, y, ex, ey] = fund; for (let yy = y; yy <= ey; yy++) for (let xx = x; xx <= ex; xx++) voll[yy * nx + xx] = 1;
        const wx = X[ex + 1] - X[x] - b, wy = Y[ey + 1] - Y[y] - h;
        ziel.push([g.l, X[x] + wx / 2 - g.k.x0, Y[y] + wy / 2 - g.k.y0]);
      }
      if (!alle) continue;
      for (const [l, dx, dy] of ziel) this.verschiebe(l, dx, dy);
      this.tischNeu({ x0: X[0], y0: Y[0], x1: X[nx], y1: Y[ny] }, seiten);
      return;
    }
  }
}
