// Maus und Trackpad: ziehen oder klicken und tragen, drehen, Auswahlrahmen, Darüberfahren, Scrollen.
// Getrennt von den Fingern in tisch.js. Gehört zur Klasse Tisch.
const V = Math.PI / 2, M = "maus", weg = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const Maus = {
  mausStart() {
    const c = this.canvas, an = (n, f) => c.addEventListener(n, f, { passive: false });
    this.wahl = new Set(); an("wheel", e => this.rad(e)); an("pointerleave", e => { if (e.pointerType === "mouse" && !this.druck) { this.mp = null; this.schwebe(); } });
    // Safari am Mac meldet das Auseinanderziehen als eigene Geste. Bei Fingern auf dem Bildschirm sind schon Zeiger da.
    let s = 1; an("gesturestart", e => { s = e.scale || 1; }); an("gesturechange", e => { if (!this.spiel || this.film || [...this.zeiger.keys()].some(k => k !== M)) return; const p = this.ort(e); this.zoome(e.scale / s, p.x, p.y); s = e.scale; });
    // Ein getragenes Teil folgt auch über Knöpfen und lässt sich dort ablegen
    const fremd = e => e.pointerType === "mouse" && this.getragen() && e.target !== c;
    document.addEventListener("pointermove", e => { if (fremd(e)) this.mausBewegt(e); }, true);
    document.addEventListener("pointerdown", e => {
      if (!fremd(e)) return; const p = this.ort(e); if (e.button === 2) { e.preventDefault(); return this.dreheGehalten(1); }
      const k = this.schaleAn() ? this.knopfUnter?.(p) : null; this.zeiger.set(M, p); this.mausLege();
      if (k !== null && k !== undefined) { e.preventDefault(); e.stopPropagation(); this.schlucke = performance.now(); }
    }, true);
    document.addEventListener("click", e => { if (this.schlucke && performance.now() - this.schlucke < 700) { e.preventDefault(); e.stopPropagation(); } this.schlucke = 0; }, true);
    document.addEventListener("contextmenu", e => { if (this.getragen()) e.preventDefault(); }, true);
  },
  mausNull() { Object.assign(this, { wahl: new Set(), unter: null, druck: null, kasten: null, mp: null }); this.canvas.style.cursor = ""; },
  // Hängt ein Teil am Zeiger, ohne dass eine Taste gedrückt ist?
  getragen() { return !!this.halt?.maus && !this.druck; },
  gewaehlt() { const T = this.spiel.s.teile; for (const i of this.wahl) if (T[i].fest || T[i].a || !this.sichtbar(i)) this.wahl.delete(i); return this.wahl; },

  // ---------- Tasten der Maus ----------
  mausRunter(e) {
    e.preventDefault(); if (!this.spiel) return; this.melde("greifen"); if (this.film) { if (!this.film.sperre) this.springeVor(); return; } if (this.flug) this.flugEnde();
    if ([...this.zeiger.keys()].some(k => k !== M)) return; const p = this.mp = this.ort(e), links = e.button === 0 && !e.ctrlKey; try { this.canvas.setPointerCapture(e.pointerId); } catch {}
    if (this.halt) { if (links) { this.zeiger.set(M, p); this.mausLege(); } else if (e.button !== 1) this.dreheGehalten(1); return; }
    if (e.button === 2 || e.button === 0 && e.ctrlKey) return this.dreheUnter(1);
    const druck = art => { this.druck = { art, x: p.x, y: p.y, taste: e.button }; }, sicht = () => { this.zeiger.set(M, p); this.sichtStart(); druck("sicht"); this.zeigerbild("grabbing"); };
    if (e.button === 1) return sicht(); if (e.button !== 0) return;
    if (this.inSchale(p)) { druck("fach"); this.druck.i = this.fachBei(p); return; }
    if (e.shiftKey) { druck("rahmen"); return; }
    const i = this.trifft(p.x, p.y, false), q = i < 0 && this.feldBei(p);
    if (i >= 0) { this.zeiger.set(M, p); this.mausGreife(i, p); druck("teil"); }
    else if (q) { druck("feld"); this.feldRunter(e, p, q); }
    else { if (this.wahl.size) { this.wahl.clear(); this.neu(); } sicht(); }
  },
  mausBewegt(e) {
    const p = this.ort(e), d = this.druck; if (!this.spiel || this.film) return; this.mp = p;
    // Eine zweite Taste meldet der Browser nur als Bewegung
    if (d && e.button === 2 && e.buttons & 2 && this.halt) return this.dreheGehalten(1);
    if (d && e.button === d.taste && !(e.buttons & (d.taste === 1 ? 4 : 1))) return this.mausHoch(e);
    if (d && !e.buttons) return this.mausHoch(e);
    if (!d && !this.halt) return this.schwebe();
    if (this.halt) { this.zeiger.set(M, p); if (!d || weg(p, d) > 4) this.halt.bewegt = true; if (this.halt.bewegt) this.ziehe(); return; }
    if (d.art === "fach") { if (d.i >= 0 && weg(p, d) > 5) { this.mausNimm(d.i, p); d.art = "teil"; } }
    else if (d.art === "rahmen") { if (weg(p, d) > 4) this.kasten = [d.x, d.y, p.x, p.y]; this.neu(); }
    else if (d.art === "feld") { if (this.feld) this.feldBewegt(e, p); }
    else if (d.art === "sicht") { this.zeiger.set(M, p); this.schiebeSicht(); }
  },
  mausHoch(e) {
    const d = this.druck, p = this.ort(e); if (!d || !this.spiel) return; this.druck = null;
    if (e.type === "pointercancel" && this.halt) return this.abbruch();
    if (d.art === "teil" && this.halt) {
      const h = this.halt, t = this.spiel.s.teile[h.i]; if (h.bewegt) { this.zeiger.set(M, p); this.mausLege(); }
      else if (this.sammelt) { this.einsammeln(h.i, [this.v.x + t.x * this.v.k, this.v.y + t.y * this.v.k, this.v.k]); this.losgelassen(); }
      else this.zeigerbild("grabbing"); // Klick: das Teil hängt jetzt am Zeiger
    } else if (d.art === "fach") { if (d.i >= 0) if (this.sammelt && !this.offen()) this.einsammeln(d.i, this.fachOrt(d.i)); else this.mausNimm(d.i, p); }
    else if (d.art === "rahmen") this.waehleAus(d, p);
    else if (d.art === "feld") { if (this.feld) this.feldHoch(e); this.modus = null; }
    else this.losgelassen();
    this.neu();
  },

  // ---------- Halten, tragen, ablegen ----------
  mausGreife(i, p) {
    const T = this.spiel.s.teile, w = this.gewaehlt(); this.unter = null; this.greife(i, p); const h = this.halt; h.maus = true; this.zeigerbild("grabbing");
    if (!w.has(i)) { w.clear(); return; } if (w.size === h.l.length) return;
    const l = [...w].sort((a, b) => T[a].z - T[b].z); this.spiel.nachOben(l); for (const j of l) T[j].w = 0; Object.assign(h, { l, set: new Set(l), viele: true, w0: 0 });
  },
  mausNimm(i, p) { this.unter = null; this.wahl.clear(); this.zeiger.set(M, p); this.nimm({ i, finger: false }, p); this.halt.maus = true; this.ziehe(); this.zeigerbild("grabbing"); },
  fachOrt(i) { const [x, y] = this.fach(this.inhalt().indexOf(i)); return [x, y, this.schaleGroesse(this.schaleMass())]; },
  losgelassen() { this.druck = null; this.zeiger.delete(M); this.modus = null; this.zeigerbild(""); this.schwebe(); this.neu(); },
  mausLege() {
    const h = this.halt, z = h.bewegt ? this.zielSchale(this.stelle()) : null; if (z !== null && h.l.length > 1 && !h.viele) this.melde("verbunden");
    if (z !== null && (h.l.length === 1 || h.viele)) this.ablegen(z);
    // Unterwegs darf das Teil über die Leisten, abgelegt wird es auf der Spielfläche
    else { h.maus = false; if (h.bewegt) this.ziehe(); this.lege(true); }
    this.losgelassen();
  },
  // Esc: alles liegt wieder wie vorher, auch in der Schale
  abbruch() { const T = this.spiel.s.teile; if (this.vorher) for (const i of this.halt.l) Object.assign(T[i], this.vorher.teile[i]); this.vorher = null; this.halt = null; this.schaleNeu(); this.alt = true; this.losgelassen(); this.pruefeZiel(); this.melde("stand"); },

  // ---------- Drehen ----------
  dreheGehalten(q) {
    const h = this.halt, T = this.spiel.s.teile, hinten = h.l.filter(i => T[i].v), px = h.wx + h.dx, py = h.wy + h.dy, jetzt = performance.now(); this.spiel.verschiebe(h.l, h.dx, h.dy); let rest = 0;
    if (hinten.length) hinten.forEach(i => this.spiel.wende(i)); else if (h.viele) this.jeGruppe(h.l, l => this.umSich(l, q)); else { rest = this.wenigBewegung ? 0 : this.restwinkel(h, jetzt) - q * V; this.spiel.drehe(h.l, q, px, py); }
    Object.assign(h, { wx: px, wy: py, dx: 0, dy: 0, rest, tRest: jetzt }); this.neuGefasst(); this.ziehe();
  },
  jeGruppe(l, tun) { const T = this.spiel.s.teile, da = new Set(); for (const i of l) if (!da.has(T[i].g)) { da.add(T[i].g); tun(this.spiel.gruppe(T[i].g)); } },
  umSich(l, q) { const k = this.spiel.kasten(l); this.spiel.drehe(l, q, (k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2); },
  // Rechtsklick und Taste R: gehaltenes Teil, sonst das unter dem Zeiger, bei einer Auswahl alle
  dreheUnter(q) {
    if (this.film || !this.spiel) return; if (this.halt) { if (this.halt.maus) this.dreheGehalten(q); return; } if (this.zeiger.size || this.flug) return;
    const u = this.unterZeiger(), T = this.spiel.s.teile; if (!u) return;
    if (u.fach) { this.merke(); T[u.i].r = (T[u.i].r + q + 4) % 4; this.abschluss(); }
    else if (this.gewaehlt().has(u.i) && this.wahl.size > 1) { this.merke(); const l = [...this.wahl], v = l.filter(i => T[i].v); for (const i of l) T[i].w = 0; if (v.length) v.forEach(i => this.spiel.wende(i)); else this.jeGruppe(l, g => this.umSich(g, q)); this.rasteAlle(l); this.abschluss(); }
    else this.viertel(u.i, q);
    this.schwebe();
  },
  rasteAlle(l) { const T = this.spiel.s.teile, da = new Set(); for (const i of l) if (!T[i].fest && !da.has(T[i].g)) { this.einrasten(this.spiel.gruppe(T[i].g)); da.add(T[i].g); } },

  // ---------- Auswahl ----------
  waehleAus(d, p) {
    const T = this.spiel.s.teile, w = this.gewaehlt(), dazu = (i, an) => { for (const j of this.spiel.gruppe(T[i].g)) if (an) w.add(j); else w.delete(j); };
    if (!this.kasten) { const i = this.trifft(p.x, p.y, false); if (i >= 0) dazu(i, !w.has(i)); }
    else { const [a, b, x, y] = this.kasten; for (const i of this.reihe()) { const X = this.v.x + T[i].x * this.v.k, Y = this.v.y + T[i].y * this.v.k; if (X > Math.min(a, x) && X < Math.max(a, x) && Y > Math.min(b, y) && Y < Math.max(b, y)) dazu(i, true); } }
    this.kasten = null; this.schwebe();
  },
  // Taste 1 bis 9: Teil unter dem Zeiger, am Zeiger oder die Auswahl in die Schale mit dieser Stelle in der Liste
  inSchaleNummer(n) {
    if (this.film || this.flug) return; const q = this.schalen()[n - 1]; if (!q) return this.melde("keineSchale"); if (this.halt) { if (!this.halt.maus || this.druck) return; if (this.halt.l.length > 1 && !this.halt.viele) return this.melde("verbunden"); this.ablegen(q.id); return this.losgelassen(); }
    const u = this.unterZeiger(); if (!u) return; if (u.fach) return this.einsammeln(u.i, this.fachOrt(u.i), q.id);
    if (this.gewaehlt().has(u.i) && this.wahl.size > 1) { this.merke(); this.packeEin([...this.wahl], q.id); this.wahl.clear(); this.schaleNeu(); this.abschluss(); return this.schwebe(); }
    const t = this.spiel.s.teile[u.i]; this.einsammeln(u.i, [this.v.x + t.x * this.v.k, this.v.y + t.y * this.v.k, this.v.k], q.id); this.schwebe();
  },
  // Verbundene bleiben auf dem Tisch
  packeEin(l, id) { let blieb = false; this.jeGruppe(l, g => { if (g.length === 1) this.spiel.legeInSchale(g[0], id); else blieb = true; }); if (blieb) this.melde("verbunden"); return blieb; },

  // ---------- Darüberfahren ----------
  unterZeiger() { const p = this.mp; if (!p || !this.spiel || this.film) return null; if (this.inSchale(p)) { const i = this.fachBei(p); return i >= 0 ? { i, fach: true } : null; } const i = this.trifft(p.x, p.y, false); return i >= 0 ? { i } : null; },
  zeigerbild(n) { if (this.canvas.style.cursor !== n) this.canvas.style.cursor = n; },
  schwebe() {
    if (this.schwebt) return; this.schwebt = true;
    requestAnimationFrame(() => { this.schwebt = false; if (!this.spiel || this.halt || this.druck) return; const u = this.unterZeiger(), i = u && !u.fach ? u.i : null; this.zeigerbild(u ? "grab" : this.mp && !this.film && this.feldBei(this.mp) && !this.inSchale(this.mp) ? "pointer" : ""); if (i !== this.unter) { this.unter = i; this.neu(); } });
  },
  maleMaus(c) {
    const T = this.spiel.s.teile, k = 1 / this.v.k, f = (i, farbe, rand) => { if (!this.pfade[i]) return; this.lage(c, T[i].x, T[i].y, this.winkel(i), 1, T[i].v ? -1 : 1); c.fillStyle = farbe; c.fill(this.pfade[i]); if (rand) { c.lineWidth = 2.5 * k; c.strokeStyle = rand; c.stroke(this.pfade[i]); } };
    if (this.wahl.size && !this.halt && !this.schwung) for (const i of this.gewaehlt()) f(i, "rgba(255,190,90,.3)", "#ffd27a");
    const u = this.unter; if (u !== null && u !== undefined && !this.halt && !this.schwung && T[u] && !T[u].a && !T[u].fest) for (const i of this.spiel.gruppe(T[u].g)) f(i, "rgba(255,255,255,.16)", "rgba(255,255,255,.8)");
    if (this.kasten) { const [a, b, x, y] = this.kasten; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.fillStyle = "rgba(255,210,122,.16)"; c.strokeStyle = "#ffd27a"; c.lineWidth = 2; c.fillRect(a, b, x - a, y - b); c.strokeRect(a, b, x - a, y - b); }
  },

  // ---------- Scrollen ----------
  // Ob Mausrad oder Trackpad, verrät der Browser nur über die Art der Schritte. Eine laufende Bewegung behält ihre Art.
  istRad(e) {
    const t = performance.now(), s = this.scroll, w = e.wheelDeltaY; if (s && t - s.t < 250) { s.t = t; return s.rad; }
    const rad = e.deltaMode !== 0 || !e.deltaX && !!w && Math.abs(w) % 120 === 0 && Math.abs(w + 3 * e.deltaY) > 0.5; this.scroll = { t, rad }; return rad;
  },
  rad(e) {
    e.preventDefault(); if (!this.spiel || this.film) return; const p = this.mp = this.ort(e), z = e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? 400 : 1, dx = e.deltaX * z, dy = e.deltaY * z, w = this.einst().scrollen, rad = this.istRad(e);
    if (e.ctrlKey) return this.zoome(Math.exp(-Math.max(-60, Math.min(60, dy)) * 0.012), p.x, p.y);
    if (this.halt?.maus && rad) { const t = performance.now(); if (dy && t - (this.radZeit || 0) > 140) { this.radZeit = t; this.dreheGehalten(Math.sign(dy)); } return; }
    if (this.inSchale(p)) { this.rolle(this.rollen + dx + dy); return this.schwebe(); }
    if (w === "zoomt" || w !== "schiebt" && rad) this.zoome(Math.exp(-Math.max(-120, Math.min(120, dy)) * 0.0025), p.x, p.y);
    else { this.v = this.begrenze({ ...this.v, x: this.v.x - dx, y: this.v.y - dy }); this.alt = true; this.neu(); this.melde("sicht"); }
    if (this.halt?.maus) this.ziehe(); this.schwebe();
  },
};
