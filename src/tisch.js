// Der Tisch: zeichnen, Gesten, Bewegungen. Gezeichnet wird nur, wenn sich etwas ändert.
import { zeichnePfad, naehtePfad, zufall } from "./formen.js";
import { NAEHE } from "./spiel.js";
import { unterlage } from "./unterlagen.js";
import { Schale } from "./schale.js";
import { Feldschalen } from "./feldschalen.js";
import { Maus } from "./maus.js";

const V = Math.PI / 2, weich = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), aus = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3), klemme = (x, a, b) => Math.max(a, Math.min(b, x));
const leinwand = (b, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(b)); c.height = Math.max(1, Math.ceil(h)); return c; };

export class Tisch {
  // melde(art): greifen, klick, stand, fertig, sicht
  constructor(canvas, einst, melde) {
    Object.assign(this, { canvas, einst, melde, c: canvas.getContext("2d"), v: { k: 1, x: 0, y: 0 }, zeiger: new Map(), effekte: [], bilder: 0 });
    this.ruhe = leinwand(1, 1); this.takt = this.takt.bind(this);
    const an = (n, f) => canvas.addEventListener(n, f, { passive: false });
    const teile = (finger, maus) => e => e.pointerType === "mouse" ? this[maus](e) : this[finger](e);
    an("pointerdown", teile("runter", "mausRunter")); an("pointermove", teile("bewegt", "mausBewegt")); an("pointerup", teile("hoch", "mausHoch")); an("pointercancel", teile("hoch", "mausHoch"));
    this.mausStart();
    // Safari-Gesten auf der Spielfläche unterbinden: Seitenzoom, Zurückwischen, Textauswahl, Gummiband
    for (const n of ["touchstart", "touchmove", "touchend", "gesturestart", "gesturechange", "gestureend", "contextmenu", "selectstart", "dblclick"]) an(n, e => e.preventDefault());
    new ResizeObserver(() => this.groesse()).observe(canvas);
  }
  ort(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  get wenigBewegung() { return matchMedia("(prefers-reduced-motion: reduce)").matches; }
  // Die Leinwand füllt den ganzen Bildschirm, Leisten decken oben und unten einen Streifen ab
  get frei() { const [o, u] = this.rand?.() || [0, 0], m = this.schaleAn() ? this.schaleMass() : null; return { o, b: this.b - (m?.seite ? m.b : 0), h: Math.max(80, this.h - o - u - (m && !m.seite ? m.h + (this.auswahlHoehe?.() || 0) : 0)) }; }
  get seiten() { return this.frei.b / this.frei.h; }

  oeffne(spiel, bild) {
    Object.assign(this, { spiel, bild, halt: null, film: null, flug: null, effekte: [], modus: null, nurRand: false, vorschau: false, ohneFugen: 0, liste: null, sieb: "alle", rollen: 0, schwungrad: null, wisch: null, feld: null, ziel: null, sammelt: 0, fliegt: [] });
    spiel.lose = () => this.einst().naehe === "aus"; this.mausNull(); this.raeume(); this.zeiger.clear(); this.vorrat = []; this.ruecken = []; this.schatten = []; this.zurueckListe = []; this.vorListe = []; this.ruheV = null; this.traege = false; this.pfade = []; this.vorn = 0;
    this.brett = leinwand(spiel.s.B, spiel.s.H); this.brettFest = new Set();
    this.naehte = spiel.form.naehte.map(k => { const p = new Path2D(); naehtePfad(p, k); return p; });
    this.naehteAlle = null; this.groesse(); this.einpassen();
  }
  // Speicher der Teilbilder sofort freigeben, Safari wartet damit sonst lange
  raeume() { for (const b of this.blaetter || []) b.l.width = b.l.height = 1; this.blaetter = []; }
  schliesse() { this.raeume(); this.spiel = null; this.film = this.flug = this.halt = null; this.vorrat = this.schatten = this.ruecken = []; this.brett = null; this.bild = null; this.ruhe.width = this.ruhe.height = 1; this.neu(); }

  // Platz auf einem Sammelblatt. Viele Teile teilen sich wenige große Leinwände, tausende einzelne wären zu viel für das iPad.
  platz(art, b, h) {
    b = Math.ceil(b); h = Math.ceil(h); let q = this.blaetter.findLast(q => q.art === art);
    if (!q || q.n === q.s * q.z) { const rest = this.spiel.n - this.vorn, s = Math.min(rest, Math.max(1, Math.floor(2048 / b))), z = Math.min(Math.ceil(rest / s), Math.max(1, Math.floor(2048 / h))); q = { art, s, z, n: 0, l: leinwand(s * b, z * h) }; this.blaetter.push(q); }
    const x = q.n % q.s * b, y = Math.floor(q.n / q.s) * h, c = q.l.getContext("2d"); q.n++; c.setTransform(1, 0, 0, 1, x + b / 2, y + h / 2); return [{ l: q.l, x, y, width: b, height: h }, c];
  }
  // Teile einmalig als eigene Bilder vorbereiten, scheibchenweise, damit die Animation nicht stockt
  bereite(ms) {
    const ende = performance.now() + ms, F = this.spiel.form;
    while (this.vorn < this.spiel.n && performance.now() < ende) {
      const f = F.teile[this.vorn], b = F.cb + 2 * F.ueber + 4, h = F.ch + 2 * F.ueber + 4, p = new Path2D(), [l, c] = this.platz("vorn", b, h);
      zeichnePfad(p, f.seiten, f.hx, f.hy); p.closePath();
      c.save(); c.clip(p); c.drawImage(this.bild, f.hx - b / 2, f.hy - h / 2, b, h, -b / 2, -h / 2, b, h);
      const w = Math.max(1.2, F.u * 0.018);
      c.lineWidth = w * 2; c.strokeStyle = "rgba(255,255,255,.42)"; c.translate(w * 0.7, w * 0.7); c.stroke(p); c.strokeStyle = "rgba(0,0,0,.4)"; c.translate(-w * 1.4, -w * 1.4); c.stroke(p); c.restore();
      c.lineWidth = Math.max(0.8, F.u * 0.007); c.strokeStyle = "rgba(20,14,8,.55)"; c.stroke(p);
      const [s, d] = this.platz("schatten", b / 4 + 8, h / 4 + 8); d.scale(0.25, 0.25); d.lineJoin = "round"; d.fillStyle = "rgba(0,0,0,.5)"; d.fill(p); d.strokeStyle = "rgba(0,0,0,.13)";
      for (const q of [0.03, 0.06, 0.09, 0.12]) { d.lineWidth = F.u * q; d.stroke(p); }
      // Rückseite aus Pappe, halbe Auflösung reicht
      const [o, r] = this.platz("hinten", b / 2, h / 2); r.scale(0.5, 0.5); r.save(); r.clip(p); r.fillStyle = "#b8b3aa"; r.fillRect(-b, -h, 2 * b, 2 * h); const zz = zufall(this.vorn + 1); for (let q = 0; q < (this.spiel.n > 300 ? 24 : 90); q++) { r.fillStyle = zz() < 0.5 ? "rgba(70,60,50,.16)" : "rgba(255,255,250,.24)"; r.fillRect((zz() - 0.5) * b, (zz() - 0.5) * h, F.u * (0.02 + zz() * 0.07), F.u * 0.014); }
      r.lineWidth = w * 2; r.strokeStyle = "rgba(0,0,0,.3)"; r.translate(w * 0.7, -w * 0.7); r.stroke(p); r.strokeStyle = "rgba(255,255,255,.5)"; r.translate(-w * 1.4, w * 1.4); r.stroke(p); r.restore(); r.lineWidth = Math.max(1, F.u * 0.009); r.strokeStyle = "rgba(20,14,8,.6)"; r.stroke(p);
      this.ruecken.push(o); this.vorrat.push(l); this.schatten.push(s); this.pfade.push(p); this.vorn++;
    }
    return this.vorn === this.spiel.n;
  }

  // ---------- Ansicht ----------
  groesse() {
    const r = this.canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
    const voll = !this.b || this.folgt && (this.spiel && this.istGanz() || Math.abs(r.width / this.b - 1) > 0.15 || Math.abs(r.height / this.h - 1) > 0.15), mx = this.b ? (this.b / 2 - this.v.x) / this.v.k : 0, my = this.b ? (this.h / 2 - this.v.y) / this.v.k : 0;
    this.b = r.width; this.h = r.height; this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [this.canvas, this.ruhe]) { c.width = Math.round(this.b * this.dpr); c.height = Math.round(this.h * this.dpr); }
    if (this.schaleAn()) this.melde("schale");
    if (this.spiel) { const [o, u] = this.rand?.() || [0, 0]; this.spiel.sicht = [this.b, Math.max(80, this.h - o - u)]; if (!this.film && !this.halt) this.spiel.ordneSchalen(); if (voll || this.film) this.einpassen(); else { this.passend(); this.v.x = this.b / 2 - mx * this.v.k; this.v.y = this.h / 2 - my * this.v.k; } if (!this.film && !this.halt) this.entzerre(); }
    this.bild1();
  }
  // Nach einer Größenänderung sofort zeichnen, sonst blitzt eine leere Fläche auf
  bild1() { this.alt = true; if (this.spiel) this.male(performance.now()); this.neu(); }
  // Lage, in der q ganz zu sehen ist. Ohne q: der Tisch, und wenn etwas außerhalb des Sichtbaren liegt, dieses mit.
  passend(q = null) {
    const f = this.frei, setze = q => { const k = Math.min(f.b / (q.x1 - q.x0), f.h / (q.y1 - q.y0)) * 0.98; return { k, x: f.b / 2 - (q.x0 + q.x1) / 2 * k, y: f.o + f.h / 2 - (q.y0 + q.y1) / 2 * k }; }; if (q) return setze(q);
    // Ein Teil, das gerade aus dem Streifen kommt, zählt noch nicht
    const t = this.spiel.s.tisch, n = this.spiel.umInhalt(this.halt?.neu ? this.halt.set : null); let v = setze(t);
    if (!this.zeigt(n, v, f)) v = setze({ x0: Math.min(t.x0, n.x0), y0: Math.min(t.y0, n.y0), x1: Math.max(t.x1, n.x1), y1: Math.max(t.y1, n.y1) });
    this.passK = v.k; return v;
  }
  zeigt(n, v = this.v, f = this.frei) { const s = this.sichtbarBei(v, f), e = 1 / v.k; return n.x0 >= s.x0 - e && n.y0 >= s.y0 - e && n.x1 <= s.x1 + e && n.y1 <= s.y1 + e; }
  sichtbarBei(v, f = this.frei) { return { x0: -v.x / v.k, y0: (f.o - v.y) / v.k, x1: (f.b - v.x) / v.k, y1: (f.o + f.h - v.y) / v.k }; }
  // Die ganze nutzbare Spielfläche: alles, was bei „Ganzer Tisch“ zu sehen ist, und alles, was gerade zu sehen ist
  flaeche() { const a = this.sichtbarBei(this.passend()), b = this.sichtbarBei(this.v); return { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }; }
  rahmenSicht() { const { B, H } = this.spiel.s, r = Math.max(B, H) * 0.06; return this.passend({ x0: -r, y0: -r, x1: B + r, y1: H + r }); }
  istGanz() { const v = this.passend(); return Math.abs(this.v.k / v.k - 1) < 0.01 && Math.hypot(this.v.x - v.x, this.v.y - v.y) < 6; }
  // Nur auf Wunsch, beim Öffnen und beim Drehen des Geräts. Sonst bleibt die Ansicht, wie sie eingestellt ist.
  // folgt: Ganzer Tisch ist gewählt und gilt auch nach dem Drehen des Geräts. Endet mit dem Vergrößern.
  einpassen() { this.v = this.passend(); this.folgt = true; this.alt = true; this.neu(); this.melde("sicht"); }
  welt(x, y) { return [(x - this.v.x) / this.v.k, (y - this.v.y) / this.v.k]; }
  begrenze(v) {
    const f = this.frei, q = this.flaeche();
    v.k = klemme(v.k, Math.min(this.passK, this.v.k), Math.max(this.passK * 1.5, Math.min(this.b, this.h) * 0.6 / this.spiel.form.u));
    v.x = klemme(v.x, f.b - q.x1 * v.k, -q.x0 * v.k); v.y = klemme(v.y, f.o + f.h - q.y1 * v.k, f.o - q.y0 * v.k); return v;
  }
  zoome(f, x = this.b / 2, y = this.h / 2) { const [wx, wy] = this.welt(x, y), v = this.begrenze({ ...this.v, k: this.v.k * f }); v.x = x - wx * v.k; v.y = y - wy * v.k; this.v = this.begrenze(v); this.folgt = this.v.k < this.passK * 1.02; this.alt = true; this.neu(); this.melde("sicht"); }

  // ---------- Gesten ----------
  sichtbar(i) { return !this.nurRand || this.spiel.form.teile[i].rand || this.randGruppen.has(this.spiel.s.teile[i].g); }
  setzeNurRand(an) { this.nurRand = an; this.randMerken(); this.alt = true; this.neu(); }
  randMerken() { this.randGruppen = new Set(this.spiel.s.teile.filter((_, i) => this.spiel.form.teile[i].rand).map(t => t.g)); }
  reihe() { const T = this.spiel.s.teile; return T.map((_, i) => i).filter(i => !T[i].fest && !T[i].a && this.sichtbar(i)).sort((a, b) => T[a].z - T[b].z); }
  trifft(x, y, finger) {
    const [wx, wy] = this.welt(x, y), T = this.spiel.s.teile, F = this.spiel.form, l = this.reihe().reverse(), weit = F.u;
    for (const i of l) { const t = T[i]; if (Math.abs(wx - t.x) > weit * 1.4 || Math.abs(wy - t.y) > weit * 1.4) continue; const a = -this.winkel(i), dx = wx - t.x, dy = wy - t.y; if (this.pfade[i] && this.c.isPointInPath(this.pfade[i], ...this.roh((dx * Math.cos(a) - dy * Math.sin(a)) * (t.v ? -1 : 1), dx * Math.sin(a) + dy * Math.cos(a)))) return i; }
    // Kleine Teile: der Finger darf knapp daneben liegen
    if (!finger) return -1;
    let best = -1, ab = 14 / this.v.k + F.u * 0.4; for (const i of l) { const d = Math.hypot(wx - T[i].x, wy - T[i].y); if (d < ab) { ab = d; best = i; } } return best;
  }
  winkel(i) { const t = this.spiel.s.teile[i]; return t.r * V + t.w; }
  // isPointInPath rechnet mit der aktuellen Lage der Leinwand, deshalb vorher zurücksetzen
  roh(x, y) { this.c.setTransform(1, 0, 0, 1, 0, 0); return [x, y]; }

  runter(e) {
    e.preventDefault(); if (!this.spiel) return;
    this.melde("greifen");
    if (this.film) { if (this.film.sperre) return; this.springeVor(); return; }
    if (this.flug) this.flugEnde();
    // Hängt noch ein Teil an der Maus, wird es zuerst abgelegt
    if (this.halt?.maus) this.mausLege();
    const p = this.ort(e); this.zeiger.set(e.pointerId, { ...p, x0: p.x, y0: p.y, t: performance.now() }); try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    const n = this.zeiger.size;
    if (this.modus === "schale" || this.modus === "feld" && this.feld?.zieht) return; if (n === 1 && this.inSchale(p)) return this.schaleRunter(e, p);
    if (this.modus === "feld") { this.modus = null; this.feld = null; }
    if (n === 1) {
      let i = this.trifft(p.x, p.y, false); const q = i < 0 && this.feldBei(p); if (q) return this.feldRunter(e, p, q); if (i < 0) i = this.trifft(p.x, p.y, true);
      if (i >= 0) this.greife(i, p); else this.sichtStart();
    } else if (this.modus === "dreh") this.neuGefasst();
    // Ein Finger hält das Teil schon: der zweite dreht es, egal wo er aufsetzt. Das Teil bleibt am ersten Finger.
    else if (n === 2 && this.halt && (this.halt.bewegt || performance.now() - this.halt.t > 200)) this.drehe(this.halt.i, this.abstaende(), [...this.zeiger.keys()][0]);
    else {
      // Zwei Finger: auseinander vergrößert, im Kreis dreht das Teil. Was gemeint ist, zeigt die Bewegung. Drei Finger drehen das Teil immer.
      const i = this.gemeint(p), start = this.abstaende();
      if (n > 2 && i >= 0) this.drehe(i, start);
      else if (n === 2 && i >= 0) { const s = this.schwer(), [wx, wy] = this.welt(s.x, s.y); this.modus = "paar"; this.griff = { ...s, wx, wy, v: { ...this.v }, start, i }; }
      else { this.weglegen(); if (!this.film) this.sichtStart(); }
    }
  }
  // Welches Teil meinen die Finger? Das gehaltene, das zwischen den Fingern oder das unter dem letzten Finger
  gemeint(p) {
    const s = this.schwer(); let i = -1; if (s.ab < 95) i = this.trifft(s.x, s.y, false);
    if (i < 0 && this.halt) i = this.halt.i; if (i < 0 && this.modus === "paar") i = this.griff.i;
    if (i < 0) for (const q of [p, ...this.zeiger.values()]) { i = this.trifft(q.x, q.y, false); if (i >= 0) break; }
    return i;
  }
  // Nur berührtes Teil unverändert lassen
  weglegen() { if (this.halt) this.zurueck(); }
  // Punkt, an dem das Teil hängt: der haltende Finger, sonst die Mitte aller Finger
  stelle() { return this.zeiger.get(this.halt?.anker) || this.schwer(); }
  abstaende() { const s = this.schwer(), m = new Map(); for (const [k, p] of this.zeiger) m.set(k, [p.x - s.x, p.y - s.y]); return m; }
  drehe(i, start, anker = null) {
    let s = this.schwer(); if (!this.halt || !this.halt.set.has(i)) { if (this.halt) this.zurueck(); this.greife(i, s); }
    const h = this.halt; h.anker = anker; s = this.stelle(); const [x, y] = this.welt(s.x, s.y); this.spiel.verschiebe(h.l, h.dx, h.dy); Object.assign(h, { rest: 0, wx: x, wy: y, dx: 0, dy: 0, ax: 0, ay: 0, winkel: 0, basis: 0, start, bewegt: true }); this.modus = "dreh"; this.ziehe();
  }
  // Ein Finger kam dazu oder ging weg: Lage und Winkel behalten
  neuGefasst() { const h = this.halt, s = this.stelle(), [x, y] = this.welt(s.x, s.y); h.basis = h.winkel; h.start = this.abstaende(); h.ax = x - h.wx - h.dx; h.ay = y - h.wy - h.dy; }
  // Einmal je Bild, wenn beide Finger ihre neue Stelle gemeldet haben
  entscheide() {
    const g = this.griff, [[ax, ay], [bx, by]] = [...g.start.values()], [a, b] = [...this.zeiger.values()], x0 = bx - ax, y0 = by - ay, l = Math.hypot(x0, y0) || 1, x = b.x - a.x - x0, y = b.y - a.y - y0;
    const laengs = Math.abs(x * x0 + y * y0) / l, quer = Math.abs(y * x0 - x * y0) / l, s = this.schwer(), weg = Math.hypot(s.x - g.x, s.y - g.y);
    if (Math.hypot(x, y) < 12 && weg < 18) return;
    if (quer > laengs * 1.2 && quer > weg * 0.8) return this.drehe(g.i, g.start);
    this.weglegen(); if (this.film) return; this.modus = "sicht"; this.schiebeSicht();
  }
  bewegt(e) {
    const p = this.zeiger.get(e.pointerId); if (!p) return; e.preventDefault(); Object.assign(p, this.ort(e));
    if (this.modus === "schale") this.schaleBewegt(e, p); else if (this.modus === "feld") { if (this.feld) this.feldBewegt(e, p); } else if (this.modus === "sicht") this.schiebeSicht(); else if (this.modus === "paar") this.neu();
    else if (this.halt) { if (Math.hypot(p.x - p.x0, p.y - p.y0) > 6) this.halt.bewegt = true; this.ziehe(); }
  }
  schiebeSicht() {
      const s = this.schwer(), g = this.griff, f = g.ab > 0 && s.ab > 0 ? s.ab / g.ab : 1, v = this.begrenze({ k: g.v.k * f, x: 0, y: 0 });
      v.x = s.x - g.wx * v.k; v.y = s.y - g.wy * v.k; this.v = this.begrenze(v); this.folgt = this.v.k < this.passK * 1.02; this.alt = true; this.neu(); this.melde("sicht");
  }
  hoch(e) {
    if (!this.zeiger.has(e.pointerId)) return; const p = this.zeiger.get(e.pointerId); this.zeiger.delete(e.pointerId);
    if (this.modus === "schale") return this.schaleHoch(e);
    if (this.modus === "feld") { if (this.feld) this.feldHoch(e); return; }
    const z = this.modus === "zieh" && this.halt.bewegt ? this.zielSchale(p) : null; if (z !== null && this.halt.l.length > 1) this.melde("verbunden");
    if (z !== null && this.halt.l.length === 1) this.ablegen(z);
    else if (this.modus === "zieh" && this.sammelt && !this.halt.bewegt && performance.now() - p.t < 450) { const t = this.spiel.s.teile[this.halt.i]; this.einsammeln(this.halt.i, [this.v.x + t.x * this.v.k, this.v.y + t.y * this.v.k, this.v.k]); this.modus = null; }
    else if (this.modus === "zieh") {
      const tipp = !this.halt.bewegt && performance.now() - p.t < 350, i = this.halt.i; this.lege(!tipp); this.modus = null;
      if (tipp) { const g = this.spiel.s.teile[i].g, z = performance.now(); if (this.tipp && this.tipp.g === g && z - this.tipp.t < 420) { this.tipp = null; this.viertel(i); } else this.tipp = { g, t: z }; }
    } else if (this.modus === "paar") {
      // Nichts entschieden, nichts passiert
      this.weglegen(); this.modus = "warten";
    } else if (this.modus === "dreh" && this.zeiger.size > 1) this.neuGefasst();
    else if (this.modus === "dreh") { this.drehEnde();
    } else if (this.modus === "sicht" && this.zeiger.size) this.sichtStart();
    if (!this.zeiger.size) this.modus = null;
    this.neu();
  }
  schwer() { const l = [...this.zeiger.values()], x = l.reduce((s, p) => s + p.x, 0) / l.length, y = l.reduce((s, p) => s + p.y, 0) / l.length; return { x, y, ab: l.length > 1 ? l.reduce((s, p) => s + Math.hypot(p.x - x, p.y - y), 0) / l.length : 0 }; }
  sichtStart() { this.modus = "sicht"; const s = this.schwer(), [wx, wy] = this.welt(s.x, s.y); this.griff = { ...s, wx, wy, v: { ...this.v } }; }
  greife(i, p, bewegt = false) {
    const T = this.spiel.s.teile, l = this.spiel.gruppe(T[i].g), [wx, wy] = this.welt(p.x, p.y), w0 = T[i].w; if (!this.vorher) this.merke(); T[i].w = 0; this.spiel.nachOben(l); l.sort((a, b) => T[a].z - T[b].z);
    this.halt = { i, l, set: new Set(l), wx, wy, dx: 0, dy: 0, ax: 0, ay: 0, basis: 0, winkel: 0, w0, bewegt, innen: true, t: performance.now() }; this.modus = "zieh"; this.alt = true; this.neu();
  }
  ziehe() {
    const h = this.halt, s = this.schwer(), o = this.stelle(), q = h.flaeche ||= this.flaeche(), t = this.spiel.s.teile[h.i], m = 0.4 * this.spiel.form.u, [x, y] = this.welt(o.x, o.y);
    if (h.maus) { h.dx = x - h.ax - h.wx; h.dy = y - h.ay - h.wy; return this.neu(); }
    // Die Mitte des angefassten Teils bleibt auf der sichtbaren Spielfläche
    h.dx = klemme(t.x + x - h.ax - h.wx, q.x0 + m, q.x1 - m) - t.x; h.dy = klemme(t.y + y - h.ay - h.wy, q.y0 + m, q.y1 - m) - t.y;
    if (this.modus === "dreh") {
      // Drehung, die am besten zu allen Fingern passt
      let quer = 0, laengs = 0; for (const [k, p] of this.zeiger) { const o = h.start.get(k); if (!o) continue; quer += o[0] * (p.y - s.y) - o[1] * (p.x - s.x); laengs += o[0] * (p.x - s.x) + o[1] * (p.y - s.y); }
      let w = h.basis + Math.atan2(quer, laengs); w -= Math.round((w - h.winkel) / (2 * Math.PI)) * 2 * Math.PI; h.winkel = w;
    }
    this.neu();
  }
  // Auf 90 Grad einrasten und am verbliebenen Finger weiter verschieben
  drehEnde() {
    const h = this.halt, q = Math.sign(h.winkel) * Math.floor(Math.abs(h.winkel) / V + 0.65), rest = h.winkel - q * V, px = h.wx + h.dx, py = h.wy + h.dy;
    this.spiel.verschiebe(h.l, h.dx, h.dy); this.spiel.drehe(h.l, q, px, py);
    Object.assign(h, { wx: px, wy: py, dx: 0, dy: 0, winkel: 0, rest: this.wenigBewegung ? 0 : rest, tRest: performance.now() }); this.modus = "zieh"; this.neuGefasst(); this.neu();
  }
  // Schwingt nach dem Drehen weich in die gerade Lage
  restwinkel(h, t) { return h.rest ? h.rest * (1 - aus((t - h.tRest) / 170)) : 0; }
  // Doppeltippen: verkehrt liegendes Teil umdrehen, sonst um 90 Grad drehen
  viertel(i, q = 1) {
    const T = this.spiel.s.teile; if (T[i].fest) return; this.merke();
    if (T[i].v) { this.spiel.wende(i); this.spiel.nachOben([i]); if (!this.wenigBewegung) this.schwung = { set: new Set([i]), wende: true, w: 0, x: T[i].x, y: T[i].y, t: performance.now(), dauer: 380 }; this.einrasten([i]); this.abschluss(); return; }
    this.vierteln(i, q);
  }
  vierteln(i, q = 1) { const t = this.spiel.s.teile[i], l = this.spiel.gruppe(t.g), x = t.x, y = t.y; this.spiel.drehe(l, q, x, y); this.schwinge(l, -q * V, x, y); this.einrasten(l); this.abschluss(); }
  schwinge(l, w, x, y) { if (!this.wenigBewegung && Math.abs(w) > 0.01) this.schwung = { set: new Set(l), w, x, y, t: performance.now(), dauer: 170 }; }
  // Abgebrochener Griff: alles liegt wieder wie vorher
  zurueck() { if (this.vorher) for (const i of this.halt.l) { const { x, y, r, w } = this.vorher.teile[i]; Object.assign(this.spiel.s.teile[i], { x, y, r, w }); } this.vorher = null; this.halt = null; this.alt = true; this.neu(); }
  lege(rasten) { const h = this.halt; this.spiel.verschiebe(h.l, h.dx, h.dy); this.halt = null; this.schwinge(h.l, this.restwinkel(h, performance.now()), h.wx + h.dx, h.wy + h.dy); if (rasten) if (h.viele) this.rasteAlle(h.l); else this.einrasten(h.l); if (rasten) this.schiebeUnterVorlage(h.l); this.abschluss(); }
  einrasten(l) {
    if (this.spiel.lose()) { this.spiel.kleineNachOben(l); if (this.spiel.liegtFertig()) this.spiel.setzeFest(this.spiel.s.teile.map((_, i) => i)); return; }
    const T = this.spiel.s.teile, u = this.spiel.form.u, naehe = NAEHE[this.einst().naehe] || NAEHE.normal, rahmen = this.einst().rahmen; let neu = this.spiel.raste(T[l[0]].g, naehe, rahmen);
    // Auf kleinen Bildschirmen mindestens 14 Bildpunkte Spielraum
    if (!neu && rahmen && this.spiel.schmiege(l, Math.min(0.6 * u, Math.max(0.35 * u, 14 / this.v.k)), this.vomRand(l))) neu = this.spiel.raste(T[l[0]].g, naehe); this.spiel.kleineNachOben(this.spiel.gruppe(T[l[0]].g));
    if (neu) { this.effekte.push({ l: neu.length > 40 ? l : neu, t: performance.now() }); this.schwung = null; this.melde("klick"); }
  }
  // Lag das Teil schon am Rand und wurde weggezogen, springt es nicht zurück. Entlang der Linie geschoben bleibt es an ihr, auch bei zittriger Hand.
  vomRand(l) {
    const a = this.vorher?.teile[l[0]], t = this.spiel.s.teile[l[0]]; if (!a || a.a || a.v || a.r !== t.r) return {};
    const dx = t.x - a.x, dy = t.y - a.y, [x, y] = this.spiel.zurLinie(l, 0.5, -dx, -dy), weg = (q, laengs) => Math.abs(q) * this.v.k > 6 && Math.abs(q) * 2 > Math.abs(laengs);
    return { x: x !== null && weg(dx, dy), y: y !== null && weg(dy, dx) };
  }
  // ---------- Zurück und Vor ----------
  abbild() { const s = this.spiel.s; return { teile: s.teile.map(t => ({ ...t })), tisch: { ...s.tisch }, schale: !!s.schale, fach: s.fach, basis: s.basis && { ...s.basis }, schalen: (s.schalen || []).map(q => ({ ...q })) }; }
  merke() { this.vorher = this.abbild(); }
  schritt() {
    const v = this.vorher; this.vorher = null; if (!v) return; const T = this.spiel.s.teile;
    if (v.schale === !!this.spiel.s.schale && JSON.stringify(v.schalen) === JSON.stringify(this.schalen()) && !v.teile.some((a, i) => !!a.a !== !!T[i].a || (a.s || 0) !== (T[i].s || 0) || a.x !== T[i].x || a.y !== T[i].y || a.r !== T[i].r || a.v !== T[i].v || a.g !== T[i].g)) return;
    this.zurueckListe.push(v); if (this.zurueckListe.length > 60) this.zurueckListe.shift(); this.vorListe = []; this.melde("schritte");
  }
  gehe(von, nach) {
    if (this.halt || this.film || !von.length) return; const s = this.spiel.s, alt = this.abbild(), z = von.pop(); nach.push(alt); this.flug = this.schwung = null; this.effekte = [];
    const da = this.schaleAn(), war = !!s.schale; s.teile = z.teile; s.tisch = z.tisch; s.schale = z.schale; s.basis = z.basis; s.fach = z.fach; s.schalen = z.schalen; if (this.sammelt && !this.schaleMit(this.sammelt)) this.sammle(0); this.schaleNeu(); const anders = da !== this.schaleAn() || war !== z.schale; if (anders) this.melde("schale"); this.spiel.hoch = s.teile.reduce((m, t) => Math.max(m, t.z), 0); this.tipp = null;
    this.brett.getContext("2d").clearRect(0, 0, this.brett.width, this.brett.height); this.brettFest.clear(); if (this.nurRand) this.randMerken();
    if (!this.wenigBewegung) this.flug = { von: alt.teile.map(t => [t.x, t.y, t.r * V + t.w]), t: performance.now(), dauer: 320 };
    this.alt = true; this.neu(); this.melde("schritte"); this.melde("stand");
  }
  schrittZurueck() { this.gehe(this.zurueckListe, this.vorListe); }
  schrittVor() { this.gehe(this.vorListe, this.zurueckListe); }

  // Teile, die durch diesen Zug fest geworden sind
  neuFest() { const v = this.vorher; return v ? this.spiel.s.teile.map((t, i) => t.fest && !v.teile[i].fest ? i : -1).filter(i => i >= 0) : []; }
  abschluss() { const fest = this.neuFest(); if (fest.length && !this.spiel.fertig()) this.sitzt?.(fest); this.schritt(); if (this.nurRand) { this.randMerken(); if (this.spiel.randFertig()) { this.nurRand = false; this.melde("rand"); } } this.alt = true; this.neu(); this.melde("stand"); if (this.spiel.fertig()) this.feier(); }

  ordne(art) {
    if (this.halt || this.film) return; const T = this.spiel.s.teile, von = T.map(t => [t.x, t.y, t.r * V + t.w]), war = this.schaleAn(), orte = this.schalenOrte(); this.merke(); this.spiel.s.schale = false; this.sieb = "alle"; if (war) this.melde("schale"); if (art === "unordnung") this.spiel.unordnen(this.seiten); else this.spiel.verteile(this.seiten, art); this.stelleSchalen(orte); this.schiebeUnterVorlage(); this.schritt();
    if (!this.wenigBewegung) this.flug = { von, t: performance.now(), dauer: 520 };
    this.alt = true; this.neu(); this.melde("stand");
  }
  flugEnde() { this.flug = null; this.alt = true; this.neu(); }

  // ---------- Filme: Zerschneiden und Abschluss ----------
  zerschneide(fertig) {
    const { B, H } = this.spiel.s, F = this.spiel.form, z = zufall(this.spiel.s.startwert + 5), R = Math.hypot(B, H) / 2;
    const mitte = this.naehte.map((_, i) => { const k = F.naehte[i], e = k.teile[k.teile.length - 1][2]; return Math.hypot((k.start[0] + e[0]) / 2 - B / 2, (k.start[1] + e[1]) / 2 - H / 2) / R; });
    const farben = leinwand(24, 24), c = farben.getContext("2d", { willReadFrequently: true }); c.drawImage(this.bild, 0, 0, 24, 24); const px = c.getImageData(0, 0, 24, 24).data;
    const funken = Array.from({ length: 170 }, () => { const x = z(), y = z(), o = (Math.floor(y * 24) * 24 + Math.floor(x * 24)) * 4, w = Math.atan2(y - 0.5, x - 0.5) + (z() - 0.5) * 0.7, hell = z() < 0.4; return { x: x * B, y: y * H, vx: Math.cos(w), vy: Math.sin(w), v: (0.35 + z() * 0.9) * R, g: (0.02 + z() * 0.05) * F.u + R * 0.003, d: 0.6 + z() * 0.7, f: hell ? "255,240,205" : `${px[o]},${px[o + 1]},${px[o + 2]}` }; });
    const teile = this.spiel.s.teile.map((t, i) => { const f = F.teile[i], ab = Math.hypot(f.hx - B / 2, f.hy - H / 2) / R; return { ab, start: ab * 0.22 + z() * 0.1, kippt: t.v ? 1 : z() < 0.5 ? 2 : 0, umlauf: z() < 0.25 ? 0 : z() < 0.5 ? -1 : 1, bogen: (z() - 0.5) * 0.35, hub: 0.35 + z() * 0.45 }; });
    const ruhig = this.wenigBewegung;
    // Bei vielen Teilen wachsen die Linien ringweise, einzeln gezeichnet würde der Film stocken
    let ringe = mitte.map((m, i) => ({ m, p: this.naehte[i], k: [i] }));
    if (this.spiel.n > 300) { const g = new Map(); mitte.forEach((m, i) => { const q = Math.floor(m * 26); if (!g.has(q)) g.set(q, { m: (q + 0.5) / 26, p: new Path2D(), k: [], n: 0 }); const e = g.get(q); e.p.addPath(this.naehte[i]); if (e.n++ % 9 === 0) e.k.push(i); }); ringe = [...g.values()]; }
    this.film = { art: "schnitt", t: null, ringe, funken, teile, fertig, ruhig, a: ruhig ? 500 : 1250, b: ruhig ? 1 : 480, c: ruhig ? 400 : 1650 };
    this.neu();
  }
  springeVor() { const f = this.film; this.bereite(1e9); this.film = null; if (f.art === "schnitt") { this.v = this.passend(); this.folgt = true; this.melde("sicht"); } this.alt = true; this.neu(); f.fertig(); }
  feier() {
    if (this.sammelt) this.sammle(0); this.spiel.s.schalen = []; this.sieb = "alle"; this.spiel.s.schale = false; this.melde("schale");
    const nach = this.rahmenSicht(); this.zeiger.clear(); this.modus = null;
    this.film = { art: "feier", t: null, von: { ...this.v }, nach, dauer: this.wenigBewegung ? 700 : 2300, fertig: () => { this.v = this.rahmenSicht(); this.folgt = false; this.melde("fertig"); } }; this.neu();
  }

  // ---------- Zeichnen ----------
  neu() { if (!this.laeuft) { this.laeuft = true; requestAnimationFrame(this.takt); } }
  takt(t) {
    this.laeuft = false; if (!this.spiel || !this.b) { this.c.setTransform(1, 0, 0, 1, 0, 0); return this.c.clearRect(0, 0, this.canvas.width, this.canvas.height); }
    this.bilder++; if (this.modus === "paar" && !this.film && this.zeiger.size === 2) this.entscheide();
    // Zwei Bilder nacheinander über 28 ms beim Zoomen: ab jetzt sparsam zeichnen
    if (this.modus === "sicht") { const d = t - (this.zuletzt || t); this.zuletzt = t; this.lahm = d > 28 && d < 250 ? (this.lahm || 0) + 1 : 0; if (this.lahm > 1) this.traege = true; } else this.zuletzt = 0;
    if (this.film) { this.filmBild(t); return; }
    if (!this.bereite(this.spiel.n > 300 ? 40 : 12)) this.neu();
    this.rolleAus(t); if (this.halt) this.schiebeAmRand(); this.pruefeZiel();
    this.male(t);
    if (this.effekte.length || this.schwung || this.flug) this.neu();
  }
  // Beim Ziehen an den Bildschirmrand wandert die vergrößerte Fläche mit
  schiebeAmRand() {
    if (this.v.k < this.passK * 1.1 || !this.halt.bewegt || this.modus !== "zieh") return;
    const p = this.schwer(), f = this.frei, z = 34, d = (a, l) => a < z ? (z - a) / z : a > l - z ? Math.max(-1, (l - z - a) / z) : 0, dx = d(p.x, f.b) * 9, dy = d(p.y, this.schaleAn() ? f.o + f.h : this.h) * 9; if (!dx && !dy) { this.halt.innen = true; return; }
    // Aus der Schale gezogen: erst schieben, wenn der Finger einmal auf dem Tisch war
    if (!this.halt.innen || this.inSchale(p)) return;
    const v = this.begrenze({ ...this.v, x: this.v.x + dx, y: this.v.y + dy }); if (v.x === this.v.x && v.y === this.v.y) return; this.v = v; this.alt = true; this.ziehe();
  }
  // sx staucht in der Breite: 1 Vorderseite, -1 gespiegelt, dazwischen beim Umdrehen
  lage(c, x = 0, y = 0, w = 0, m = 1, sx = 1) { const k = this.v.k * this.dpr, a = k * m * Math.cos(w), b = k * m * Math.sin(w); c.setTransform(a * sx, b * sx, -b, a, (this.v.x + x * this.v.k) * this.dpr, (this.v.y + y * this.v.k) * this.dpr); }
  teil(c, i, x, y, w, m = 1, sx = this.spiel.s.teile[i].v ? -1 : 1) { const hinten = sx < 0, l = (hinten ? this.ruecken : this.vorrat)[i], g = hinten ? 1 : 0.5; if (!l) return; this.lage(c, x, y, w, m, sx); c.drawImage(l.l, l.x, l.y, l.width, l.height, -l.width * g, -l.height * g, l.width * g * 2, l.height * g * 2); }
  wurf(c, i, x, y, w, m, tief, sx = this.spiel.s.teile[i].v ? -1 : 1) { const s = this.schatten[i]; if (!s) return; this.lage(c, x, y + tief, w, m, sx); c.drawImage(s.l, s.x, s.y, s.width, s.height, -s.width * 2, -s.height * 2, s.width * 4, s.height * 4); }
  rahmen(c, sicht = 1) {
    if (!this.einst().rahmen) return;
    const { B, H } = this.spiel.s, r = this.spiel.form.u * 0.05 + 3; this.lage(c); c.globalAlpha = sicht;
    c.fillStyle = "rgba(0,0,0,.16)"; c.fillRect(-r, -r, B + 2 * r, H + 2 * r); c.fillStyle = "rgba(0,0,0,.1)"; c.fillRect(0, 0, B, H);
    c.lineWidth = 1.5 / this.v.k; c.strokeStyle = "rgba(255,255,255,.35)"; c.strokeRect(-r, -r, B + 2 * r, H + 2 * r);
    if (this.vorschau) { c.globalAlpha = 0.42 * sicht; c.drawImage(this.bild, 0, 0); c.globalAlpha = sicht; }
    if (this.einst().umrisse) { c.lineWidth = 1.2 / this.v.k; c.strokeStyle = "rgba(255,255,255,.4)"; if (!this.naehteAlle) { this.naehteAlle = new Path2D(); for (const p of this.naehte) this.naehteAlle.addPath(p); } c.stroke(this.naehteAlle); }
    c.globalAlpha = 1;
  }
  fest(c) {
    const T = this.spiel.s.teile, b = this.brett.getContext("2d");
    for (let i = 0; i < T.length; i++) if (T[i].fest && !this.brettFest.has(i) && this.vorrat[i]) { const f = this.spiel.form.teile[i], l = this.vorrat[i]; b.drawImage(l.l, l.x, l.y, l.width, l.height, f.hx - l.width / 2, f.hy - l.height / 2, l.width, l.height); this.brettFest.add(i); }
    if (this.brettFest.size) { this.lage(c); c.drawImage(this.brett, 0, 0); }
  }
  // Ruhende Teile liegen in einem eigenen Bild. Beim Ziehen kommt nur das gegriffene Teil dazu.
  male(t) {
    const T = this.spiel.s.teile, c = this.c;
    if (this.flug) {
      const q = (t - this.flug.t) / this.flug.dauer; if (q >= 1) this.flug = null;
      else if (this.flug.hinein) { this.leer(c); this.rahmen(c); this.fest(c); for (const i of this.reihe()) this.teil(c, i, T[i].x, T[i].y, this.winkel(i)); this.maleSchale(c, true); this.maleHinein(c, weich(q)); this.alt = true; return; }
      else { const k = weich(q); this.leer(c); this.rahmen(c); this.fest(c); this.maleFeld(c); const l = this.reihe(), o = i => { const a = this.flug.von[i]; let w = a[2] - this.winkel(i); w -= Math.round(w / (2 * Math.PI)) * 2 * Math.PI; return [a[0] + (T[i].x - a[0]) * k, a[1] + (T[i].y - a[1]) * k, this.winkel(i) + w * (1 - k)]; }; for (const i of l) this.wurf(c, i, ...o(i), 1, this.tief); for (const i of l) this.teil(c, i, ...o(i)); this.maleSchale(c); this.alt = true; return; }
    }
    if (this.schwung && t - this.schwung.t > this.schwung.dauer) { this.schwung = null; this.alt = true; }
    const lose = this.halt ? this.halt.set : this.schwung ? this.schwung.set : null;
    // Schafft das Gerät die Bildrate nicht, dann während der Geste das letzte Bild mitskalieren und am Ende scharf nachzeichnen
    if (this.alt && this.modus === "sicht" && this.traege && this.ruheV) {
      const o = this.ruheV, q = this.v.k / o.k, x = this.v.x - o.x * q, y = this.v.y - o.y * q;
      if (q > 0.85 && q < 2.2 && x < this.b * 0.12 && y < this.h * 0.12 && x + this.b * q > this.b * 0.88 && y + this.h * q > this.h * 0.88) { this.leer(c); c.setTransform(q, 0, 0, q, x * this.dpr, y * this.dpr); c.drawImage(this.ruhe, 0, 0); this.maleSchale(c); return; }
    }
    if (this.alt || this.loseAlt !== lose) {
      const r = this.ruhe.getContext("2d"); this.leer(r); this.rahmen(r); this.fest(r); this.maleFeld(r);
      // Gruppenweise: erst alle Schatten einer Gruppe, dann ihre Teile, sonst fielen Schatten auf die eigenen Nachbarn
      const weit = Math.max(this.spiel.form.cb, this.spiel.form.ch) * this.v.k, da = i => { const x = this.v.x + T[i].x * this.v.k, y = this.v.y + T[i].y * this.v.k; return x > -weit && y > -weit && x < this.b + weit && y < this.h + weit; };
      const l = this.reihe().filter(i => (!lose || !lose.has(i)) && da(i));
      for (let a = 0; a < l.length;) { let e = a; while (e < l.length && T[l[e]].g === T[l[a]].g) e++; for (let j = a; j < e; j++) this.wurf(r, l[j], T[l[j]].x, T[l[j]].y, this.winkel(l[j]), 1, this.tief); for (let j = a; j < e; j++) this.teil(r, l[j], T[l[j]].x, T[l[j]].y, this.winkel(l[j])); a = e; }
      this.alt = this.vorn < this.spiel.n; this.loseAlt = lose; this.ruheV = { ...this.v };
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); c.drawImage(this.ruhe, 0, 0); if (this.feld?.zieht) this.maleFeld(c, this.feld.q); this.maleSchale(c);
    if (lose) {
      const h = this.halt, s = this.schwung, px = h ? h.wx : s.x, py = h ? h.wy : s.y, q = h ? 0 : klemme((t - s.t) / s.dauer, 0, 1), w = h ? h.winkel + this.restwinkel(h, t) : s.w * (1 - aus(q)), m = h ? 1 + 0.045 * aus((t - h.t) / 120) : s.wende ? 1 + 0.22 * Math.sin(Math.PI * q) : 1, sx = s && s.wende ? -Math.cos(Math.PI * weich(q)) : undefined, gerade = h ? h.w0 * (1 - aus((t - h.t) / 150)) : 0, C = Math.cos(w) * m, S = Math.sin(w) * m;
      if (h && (t - h.t < 160 || h.rest && t - h.tRest < 180)) this.neu();
      const l = [...lose], o = i => { const x = T[i].x - px, y = T[i].y - py; return [px + (h ? h.dx : 0) + x * C - y * S, py + (h ? h.dy : 0) + x * S + y * C]; };
      for (const i of l) this.wurf(c, i, ...o(i), T[i].r * V + w + gerade, m, h || sx !== undefined ? this.tief * 3 : this.tief, sx); for (const i of l) this.teil(c, i, ...o(i), T[i].r * V + w + gerade, m, sx);
    }
    this.effekte = this.effekte.filter(e => t - e.t < 420);
    for (const e of this.effekte) { const q = Math.max(0, (t - e.t) / 420); c.fillStyle = `rgba(255,250,225,${0.5 * (1 - q)})`; for (const i of e.l) { if (!this.pfade[i]) continue; this.lage(c, T[i].x, T[i].y, T[i].r * V); c.fill(this.pfade[i]); } }
    this.maleMaus(c); this.maleFlieger(c, t);
    if (this.ohneFugen) { this.lage(c); c.drawImage(this.bild, 0, 0); }
  }
  get tief() { return this.spiel.form.u * 0.05; }
  // Unterlage: wandert und wächst mit der Ansicht wie ein echter Tisch
  leer(c) {
    const u = this.einst(), s = this.spiel.s, m = Math.max(s.B, s.H) / 1300, k = this.v.k * this.dpr * m, l = unterlage(u.unterlage); c.globalAlpha = 1; c.setTransform(k, 0, 0, k, this.v.x * this.dpr, this.v.y * this.dpr); if (this.grundBild !== l) { this.grundBild = l; this.grund = c.createPattern(l, "repeat"); }
    c.fillStyle = this.grund; const x = -this.v.x * this.dpr / k, y = -this.v.y * this.dpr / k, b = c.canvas.width / k, h = c.canvas.height / k; c.fillRect(x, y, b, h);
    if (document.documentElement.dataset.licht === "dunkel") { c.fillStyle = "rgba(0,0,0,.42)"; c.fillRect(x, y, b, h); }
  }

  filmBild(t) {
    const f = this.film, c = this.c, { B, H } = this.spiel.s, T = this.spiel.s.teile, F = this.spiel.form; if (f.t === null) f.t = t;
    let s = t - f.t; this.neu();
    if (f.art === "feier") {
      const q = s / f.dauer; if (q >= 1) { this.film = null; f.fertig(); this.alt = true; return; }
      const k = weich(Math.min(1, q * 1.8)); for (const n of ["k", "x", "y"]) this.v[n] = f.von[n] + (f.nach[n] - f.von[n]) * k;
      this.alt = true; this.male(t); this.lage(c); c.globalAlpha = weich((q - 0.45) / 0.35); c.drawImage(this.bild, 0, 0); c.globalAlpha = 1;
      const g = weich((q - 0.3) / 0.3) * (1 - weich((q - 0.65) / 0.35));
      c.save(); c.beginPath(); c.rect(0, 0, B, H); c.clip(); c.globalCompositeOperation = "lighter"; const x = -0.4 * B + weich((q - 0.3) / 0.7) * 1.9 * B, v = c.createLinearGradient(x - B * 0.35, 0, x + B * 0.05, H * 0.35); v.addColorStop(0, "rgba(255,236,190,0)"); v.addColorStop(0.5, `rgba(255,240,205,${0.5 * g + 0.06})`); v.addColorStop(1, "rgba(255,236,190,0)"); c.fillStyle = v; c.fillRect(0, 0, B, H); c.fillStyle = `rgba(255,240,210,${0.16 * g})`; c.fillRect(0, 0, B, H); c.restore(); return;
    }
    // Teile während der Linien vorbereiten. Reicht die Zeit nicht, wartet der nächste Abschnitt.
    if (!this.bereite(7) && s > f.a - 40) { f.t = t - f.a + 40; s = f.a - 40; }
    const R = Math.hypot(B, H) / 2, von = this.rahmenSicht(), nach = this.passend(), sc = s - f.a - f.b, kk = weich(sc / (f.c * 0.62));
    for (const n of ["k", "x", "y"]) this.v[n] = von[n] + (nach[n] - von[n]) * kk; this.alt = true; this.leer(c);
    if (s < f.a) {
      // a) Glühende Schnittlinien wachsen von der Mitte nach außen
      const q = s / f.a, u = F.u; this.lage(c); c.fillStyle = "rgba(0,0,0,.22)"; c.fillRect(-u * 0.05, u * 0.02, B + u * 0.1, H + u * 0.08); c.drawImage(this.bild, 0, 0);
      c.lineCap = "round"; const koepfe = [];
      for (const ring of f.ringe) {
        const p = f.ruhig ? q * 1.5 : (q * 1.45 - ring.m * 0.95) / 0.42; if (p <= 0) continue; const a = Math.min(1, p), l = u * 2.1, glut = p < 1 ? 1 : Math.max(0, 1 - (p - 1) * 1.1);
        if (!f.ruhig) c.setLineDash([l * a, l * 2]); c.globalAlpha = f.ruhig ? a : 1;
        c.lineWidth = Math.max(1.2 / this.v.k, u * 0.02); c.strokeStyle = "rgba(25,16,8,.6)"; c.stroke(ring.p);
        if (glut > 0 && !f.ruhig) { c.lineWidth = Math.max(5 / this.v.k, u * 0.07); c.strokeStyle = `rgba(255,190,90,${0.28 * glut})`; c.stroke(ring.p); c.lineWidth = Math.max(1.6 / this.v.k, u * 0.022); c.strokeStyle = `rgba(255,248,225,${0.95 * glut})`; c.stroke(ring.p); }
        if (p < 1 && !f.ruhig) for (const i of ring.k) { const e = F.naehte[i], k = Math.min(5.999, a * 6), j = Math.floor(k), g = k - j, h = 1 - g, st = e.teile[j], an = j ? e.teile[j - 1][2] : e.start; koepfe.push([0, 1].map(n => h * h * h * an[n] + 3 * h * h * g * st[0][n] + 3 * h * g * g * st[1][n] + g * g * g * st[2][n])); }
      }
      c.setLineDash([]); c.globalAlpha = 1; c.globalCompositeOperation = "lighter"; const gr = Math.max(u * 0.11, 5 / this.v.k); for (const [x, y] of koepfe) { c.drawImage(this.glanz(), x - gr, y - gr, gr * 2, gr * 2); } c.globalCompositeOperation = "source-over"; return;
    }
    if (sc >= f.c) return this.springeVor();
    if (f.ruhig) { const q = weich(sc / f.c); this.rahmen(c); this.lage(c); c.globalAlpha = 1 - q; c.drawImage(this.bild, 0, 0); c.globalAlpha = q; for (const i of this.reihe()) this.teil(c, i, T[i].x, T[i].y, this.winkel(i)); c.globalAlpha = 1; return; }
    // b) Teile lösen sich wellenförmig, c) Druckwelle, Teile wirbeln nach außen und landen weich
    const lb = weich((s - f.a) / f.b); if (sc > 0) this.rahmen(c, weich(sc / 500));
    const orte = T.map((e, i) => {
      const h = F.teile[i], o = f.teile[i], heb = weich(lb * 1.6 - o.ab * 0.6), x0 = B / 2 + (h.hx - B / 2) * (1 + 0.07 * heb), y0 = H / 2 + (h.hy - H / 2) * (1 + 0.07 * heb);
      if (sc <= 0) return { i, x: x0, y: y0, w: 0, m: 1 + 0.02 * heb, tief: this.tief * (0.4 + 1.6 * heb), hoch: heb };
      const q = klemme((sc / f.c - o.start) / (1 - 0.32), 0, 1), k = aus(q), b = Math.sin(Math.PI * k), dx = e.x - x0, dy = e.y - y0, ziel = this.winkel(i), sx = Math.cos(Math.PI * o.kippt * weich(k * 1.08)), w = ziel + (0 - ziel - o.umlauf * 2 * Math.PI) * (1 - k), hoch = Math.sin(Math.PI * Math.pow(k, 0.75)) * o.hub;
      return { i, x: x0 + dx * k - dy * b * o.bogen, y: y0 + dy * k + dx * b * o.bogen, w, m: 1 + hoch + 0.02 * (1 - k), tief: this.tief * (2 * (1 - k) + k + hoch * 9), hoch, sx: Math.abs(sx) < 0.04 ? 0.04 : sx };
    }).sort((a, b) => a.hoch - b.hoch || T[a.i].z - T[b.i].z);
    if (sc > 0) this.welle(c, sc / 900, R);
    for (const o of orte) { c.globalAlpha = Math.max(0.35, 1 - o.hoch * 0.7); if (sc <= 0 || T.length <= 800) this.wurf(c, o.i, o.x, o.y, o.w, o.m, o.tief, o.sx ?? 1); c.globalAlpha = 1; if (sc > 0) this.teil(c, o.i, o.x, o.y, o.w, o.m, o.sx); }
    if (sc <= 0) for (const o of orte) this.teil(c, o.i, o.x, o.y, o.w, o.m, 1);
    if (sc > 0) {
      const z = sc / 1000; this.lage(c);
      for (const p of f.funken) { const q = z / p.d; if (q >= 1) continue; const w = p.v * aus(q); c.fillStyle = `rgba(${p.f},${0.95 * (1 - q) * (1 - q)})`; c.beginPath(); c.arc(p.x + p.vx * w, p.y + p.vy * w + q * q * R * 0.08, p.g * (1 - q * 0.6), 0, 7); c.fill(); }
      if (sc < 260) { c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.pow(1 - sc / 260, 2) * 0.75; c.drawImage(this.glanz(), B / 2 - R * 1.3, H / 2 - R * 1.3, R * 2.6, R * 2.6); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    }
  }
  welle(c, q, R) { if (q >= 1) return; const r = R * (0.2 + 1.9 * aus(q)); this.lage(c); for (const [b, a] of [[0.16, 0.1], [0.06, 0.2], [0.014, 0.5]]) { c.lineWidth = R * b * (1 - q * 0.6); c.strokeStyle = `rgba(255,244,215,${a * (1 - q)})`; c.beginPath(); c.arc(this.spiel.s.B / 2, this.spiel.s.H / 2, r, 0, 7); c.stroke(); } }
  glanz() { if (!this.glanzBild) { const l = this.glanzBild = leinwand(128, 128), c = l.getContext("2d"), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,245,1)"); g.addColorStop(0.2, "rgba(255,235,180,.75)"); g.addColorStop(0.5, "rgba(255,190,90,.22)"); g.addColorStop(1, "rgba(255,170,60,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); } return this.glanzBild; }
}
Object.assign(Tisch.prototype, Schale, Feldschalen, Maus);
