// =====================================================================
//  OIZO – "service worker" : le petit programme qui permet au site de
//  fonctionner sans réseau. Il ne s'active que quand le site est en
//  ligne (https), pas quand on ouvre index.html depuis son ordinateur.
//
//  - Les fichiers du site (pages, données, icônes) sont gardés dans le
//    cache "oizo-site" et mis à jour dès qu'il y a du réseau.
//  - Les photos et les sons ne sont gardés que pour les listes que
//    l'utilisateur a choisi de télécharger (cache "oizo-medias").
// =====================================================================

const CACHE_SITE = 'oizo-site';
const CACHE_MEDIAS = 'oizo-medias';
const FICHIERS_SITE = ['./', './index.html', './donnees.js', './manifest.webmanifest',
  './icones/icone-192.png', './icones/icone-512.png', './icones/apple-touch-icon.png'];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE_SITE).then(c => c.addAll(FICHIERS_SITE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const chemin = new URL(req.url).pathname;
  const estMedia = /\/(medias_web|especes[^/]*)\//.test(chemin);

  if (estMedia) {
    // Photo ou son : d'abord ce qui a été téléchargé, sinon le réseau
    ev.respondWith(caches.open(CACHE_MEDIAS).then(c => c.match(req, { ignoreSearch: true }))
      .then(r => r || fetch(req)));
    return;
  }
  // Fichiers du site : le réseau si possible (pour avoir la dernière version),
  // sinon la copie gardée en mémoire
  ev.respondWith(fetch(req).then(r => {
    if (r.ok) { const copie = r.clone(); caches.open(CACHE_SITE).then(c => c.put(req, copie)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
