// Teilformen. Gleicher Startwert ergibt immer dieselben Teile. Maße in Bildpunkten des zugeschnittenen Bilds.

export function zufall(start) {
  let a = start >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ANZAHLEN = [12, 24, 48, 100, 200, 300, 500, 750, 1000, 1500, 2000];
export const KLEINST = 6, GROESST = 2000;

// Spalten und Zeilen zur Wunschzahl. Passt die Zahl nicht zu annähernd quadratischen Teilen, gilt die nächste passende.
export function raster(breite, hoehe, wunsch) {
  let best = null;
  for (let s = 2; s <= 70; s++) for (let z = 2; z <= 70; z++) {
    const n = s * z, schief = Math.abs(Math.log(breite / s / (hoehe / z)));
    if (Math.abs(n - wunsch) > Math.max(2, wunsch * 0.1)) continue;
    const wert = n === wunsch && schief < 0.301 ? schief / 100 : 1 + 4 * Math.abs(n - wunsch) / wunsch + schief;
    if (!best || wert < best.wert) best = { spalten: s, zeilen: z, anzahl: n, wert };
  }
  return { spalten: best.spalten, zeilen: best.zeilen, anzahl: best.anzahl };
}

// Kurve von a nach b mit Nase: Startpunkt und sechs Bezierstücke [c1, c2, Ende]
function naht(a, b, u, z) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), ex = dx / l, ey = dy / l, seite = z() < 0.5 ? -1 : 1;
  const j = w => (z() - 0.5) * 2 * w;
  const m = 0.5 * l + j(0.06) * u, hals = (0.05 + j(0.008)) * u, kopf = (0.105 + j(0.013)) * u, h = (0.235 + j(0.022)) * u;
  const schraeg = j(0.018) * u, tal1 = (-0.03 + j(0.025)) * u, tal2 = (-0.03 + j(0.025)) * u, k = 0.55, my = h - kopf * 0.98;
  const p = (x, y) => [a[0] + ex * x - ey * y * seite, a[1] + ey * x + ex * y * seite];
  const l0 = m - hals, r0 = m + hals, lk = m - kopf + schraeg, rk = m + kopf + schraeg, y0 = 0.045 * u;
  return { start: a, teile: [
    [p(l0 * 0.5, tal1), p(l0 + 0.012 * u, tal1 * 0.8), p(l0, y0)],
    [p(l0 - 0.008 * u, y0 + 0.035 * u), p(lk, my - kopf * k), p(lk, my)],
    [p(lk, my + kopf * k), p(m + schraeg - kopf * k, h), p(m + schraeg, h)],
    [p(m + schraeg + kopf * k, h), p(rk, my + kopf * k), p(rk, my)],
    [p(rk, my - kopf * k), p(r0 + 0.008 * u, y0 + 0.035 * u), p(r0, y0)],
    [p(r0 - 0.012 * u, tal2 * 0.8), p(r0 + (l - r0) * 0.5, tal2), b],
  ] };
}
const gerade = (a, b) => ({ start: a, teile: [[a, b, b]] });
export function umgekehrt(k) {
  const p = [k.start, ...k.teile.map(t => t[2])];
  return { start: p[p.length - 1], teile: k.teile.map((t, i) => [t[1], t[0], p[i]]).reverse() };
}

export function zerlege({ spalten, zeilen, B, H, startwert }) {
  const z = zufall(startwert), cb = B / spalten, ch = H / zeilen, u = Math.min(cb, ch);
  // Innere Ecken leicht versetzen, damit kein Teil dem anderen gleicht
  const ecke = [];
  for (let y = 0; y <= zeilen; y++) for (let x = 0; x <= spalten; x++)
    ecke.push([x * cb + (x && x < spalten ? (z() - 0.5) * 0.09 * u : 0), y * ch + (y && y < zeilen ? (z() - 0.5) * 0.09 * u : 0)]);
  const E = (x, y) => ecke[y * (spalten + 1) + x], waag = [], senk = [];
  for (let y = 0; y <= zeilen; y++) for (let x = 0; x < spalten; x++) waag.push(y && y < zeilen ? naht(E(x, y), E(x + 1, y), u, z) : gerade(E(x, y), E(x + 1, y)));
  for (let y = 0; y < zeilen; y++) for (let x = 0; x <= spalten; x++) senk.push(x && x < spalten ? naht(E(x, y), E(x, y + 1), u, z) : gerade(E(x, y), E(x, y + 1)));
  const teile = [];
  for (let y = 0; y < zeilen; y++) for (let x = 0; x < spalten; x++) {
    const seiten = [waag[y * spalten + x], senk[y * (spalten + 1) + x + 1], umgekehrt(waag[(y + 1) * spalten + x]), umgekehrt(senk[y * (spalten + 1) + x])];
    const i = y * spalten + x;
    teile.push({
      hx: (x + 0.5) * cb, hy: (y + 0.5) * ch, seiten,
      nachbarn: [y ? i - spalten : -1, x < spalten - 1 ? i + 1 : -1, y < zeilen - 1 ? i + spalten : -1, x ? i - 1 : -1],
      rand: !x || !y || x === spalten - 1 || y === zeilen - 1,
    });
  }
  const innen = [...waag.filter((_, i) => i >= spalten && i < zeilen * spalten), ...senk.filter((_, i) => i % (spalten + 1) && i % (spalten + 1) < spalten)];
  return { teile, naehte: innen, cb, ch, u, ueber: 0.32 * u };
}

// Zeichnet die Form in einen Path2D oder Kontext, verschoben um -ox, -oy
export function zeichnePfad(c, seiten, ox = 0, oy = 0) {
  c.moveTo(seiten[0].start[0] - ox, seiten[0].start[1] - oy);
  for (const s of seiten) for (const [a, b, e] of s.teile) c.bezierCurveTo(a[0] - ox, a[1] - oy, b[0] - ox, b[1] - oy, e[0] - ox, e[1] - oy);
}
export const naehtePfad = (c, k) => zeichnePfad(c, [k]);
