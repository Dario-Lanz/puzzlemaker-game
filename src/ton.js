// Leiser, selbst erzeugter Klick beim Einrasten
let k = null;
export function wecke() { try { k ||= new (window.AudioContext || window.webkitAudioContext)(); if (k.state !== "running") k.resume(); } catch {} }
export function klick() {
  if (!k || k.state !== "running") return; const t = k.currentTime;
  for (const [f, l, d] of [[1500, 0.05, 0.03], [420, 0.09, 0.07]]) { const o = k.createOscillator(), g = k.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + d); g.gain.setValueAtTime(l, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(k.destination); o.start(t); o.stop(t + d + 0.02); }
}
