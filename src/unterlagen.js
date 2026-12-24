// Selbst gezeichnete, nahtlos wiederholbare Unterlagen, 1024 x 1024
import { zufall } from "./formen.js";
const S = 1024, W = Math.PI * 2;
// Zeichnet über den Rand hinaus und auf der anderen Seite weiter
const rundum = (c, x, y, r, f) => { for (const a of [-S, 0, S]) for (const b of [-S, 0, S]) if (x + a + r > 0 && x + a - r < S && y + b + r > 0 && y + b - r < S) { c.save(); c.translate(x + a, y + b); f(); c.restore(); } };
// Weiche, große Helligkeitsflecken, damit die Fläche nicht wie aufgemalt wirkt
const wolken = (c, z, n, hell, dunkel) => { for (let i = 0; i < n; i++) { const x = z() * S, y = z() * S, r = 140 + z() * 240, f = z() < 0.5 ? hell : dunkel; rundum(c, x, y, r, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(${f})`); g.addColorStop(1, `rgba(${f.replace(/[^,]+$/, "0")})`); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); }); } };
const korn = (c, z, n, staerke, g) => { for (let i = 0; i < n; i++) { c.fillStyle = z() < 0.5 ? `rgba(0,0,0,${staerke * z()})` : `rgba(255,255,255,${staerke * z()})`; const q = g * (0.5 + z()); c.fillRect(z() * S, z() * S, q, q); } };
// Vorgabe: ruhig. Keine Fugen, Dielen, Astlöcher oder kräftigen Linien, nichts soll vom Puzzle ablenken.
const holz = (ton, satt, hell) => c => {
  const z = zufall(ton * 7 + hell); c.fillStyle = `hsl(${ton} ${satt}% ${hell}%)`; c.fillRect(0, 0, S, S); wolken(c, z, 14, "255,235,205,.05", "40,20,5,.05");
  const p = [z() * 7, z() * 7]; for (let k = 0; k < 260; k++) { const y = z() * S, w = 1.5 + z() * 6; c.strokeStyle = z() < 0.55 ? `rgba(50,25,8,${0.015 + z() * 0.035})` : `rgba(255,232,200,${0.015 + z() * 0.035})`; c.lineWidth = w; for (const o of [-S, 0, S]) { c.beginPath(); for (let x = 0; x <= S; x += 16) c.lineTo(x, y + o + 7 * Math.sin(W * x / S + p[0]) + 2 * Math.sin(W * 2 * x / S + p[1])); c.stroke(); } }
};
const stein = c => { const z = zufall(81); c.fillStyle = "#8d8a85"; c.fillRect(0, 0, S, S); wolken(c, z, 40, "255,252,245,.03", "30,28,25,.03"); korn(c, z, 26000, 0.1, 2.2); };
const marmor = c => { const z = zufall(19); c.fillStyle = "#dcd9d4"; c.fillRect(0, 0, S, S); wolken(c, z, 46, "255,255,255,.16", "120,122,132,.075"); korn(c, z, 6000, 0.03, 2); };
const filz = c => { const z = zufall(5); c.fillStyle = "#456a55"; c.fillRect(0, 0, S, S); for (let i = 0; i < 22000; i++) { const x = z() * S, y = z() * S, w = z() * W, l = 3 + z() * 7; c.strokeStyle = z() < 0.5 ? "rgba(12,38,24,.1)" : "rgba(190,230,200,.06)"; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(w) * l, y + Math.sin(w) * l); c.stroke(); } };
const leinen = c => { const z = zufall(9); c.fillStyle = "#d3c7b1"; c.fillRect(0, 0, S, S); wolken(c, z, 16, "255,250,238,.07", "100,80,50,.05"); korn(c, z, 24000, 0.07, 2.4); };

export const UNTERLAGEN = { holz: holz(29, 34, 56), nussbaum: holz(20, 26, 27), stein, marmor, filz, leinen };
const fertig = {};
export function unterlage(name) { if (!UNTERLAGEN[name]) name = "holz"; if (!fertig[name]) { for (const n in fertig) delete fertig[n]; const l = document.createElement("canvas"); l.width = l.height = S; UNTERLAGEN[name](l.getContext("2d")); fertig[name] = l; } return fertig[name]; }
let klein = null;
export function muster() { if (!klein) { klein = {}; for (const n in UNTERLAGEN) { const l = document.createElement("canvas"), k = document.createElement("canvas"); l.width = l.height = S; UNTERLAGEN[n](l.getContext("2d")); k.width = 300; k.height = 200; const c = k.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(l, 0, 0, S, S * 2 / 3, 0, 0, 300, 200); klein[n] = k.toDataURL("image/jpeg", 0.85); l.width = 1; } } return klein; }
