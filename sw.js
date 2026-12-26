// Hält die App für den Start ohne Internet bereit. Fassung und Dateiliste trägt werkzeuge/bau.mjs ein.
const LAGER = "puzzlemaker-978d57db4eb8", DATEIEN = ["./","manifest.webmanifest","src/app.js","src/beispiele.js","src/feldschalen.js","src/formen.js","src/maus.js","src/schale.js","src/speicher.js","src/spiel.js","src/stil.css","src/texte.js","src/tisch.js","src/ton.js","src/unterlagen.js","assets/klein-boote.jpg","assets/klein-bruecke.jpg","assets/klein-falter.jpg","assets/klein-haeuser.jpg","assets/klein-herbstwald.jpg","assets/klein-insel.jpg","assets/klein-markt.jpg","assets/klein-papagei.jpg","assets/klein-tiger.jpg","assets/klein-tulpen.jpg","assets/symbol-180.png","assets/symbol-192.png","assets/symbol-512.png","assets/symbol-rund-512.png"];
// Große Beispielfotos liegen getrennt. Sie kommen nach dem Start im Hintergrund und bleiben über neue Fassungen hinweg.
const BILDER = "puzzlemaker-fotos", FOTOS = ["assets/foto-boote.jpg","assets/foto-bruecke.jpg","assets/foto-falter.jpg","assets/foto-haeuser.jpg","assets/foto-herbstwald.jpg","assets/foto-insel.jpg","assets/foto-markt.jpg","assets/foto-papagei.jpg","assets/foto-tiger.jpg","assets/foto-tulpen.jpg"];
let laeuft = null; const holeFotos = () => laeuft ||= hole().catch(() => {}).finally(() => { laeuft = null; });
const hole = async () => { const c = await caches.open(BILDER), da = (await c.keys()).map(q => q.url), soll = FOTOS.map(d => new URL(d, registration.scope).href); for (const u of da) if (!soll.includes(u)) await c.delete(u); for (const u of soll) if (!da.includes(u)) await c.add(u).catch(() => {}); };
addEventListener("install", e => e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: "reload" })))).then(() => skipWaiting())));
addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith("puzzlemaker-") && n !== LAGER && n !== BILDER).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener("message", e => { if (e.data === "fotos") e.waitUntil(holeFotos()); });
addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(LAGER).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || caches.open(BILDER).then(c => c.match(e.request))).then(r => r || fetch(e.request)));
  // Fehlende Fotos bei jedem Öffnen nachholen
  if (e.request.mode === "navigate") e.waitUntil(holeFotos());
});
