/* O HUB SEM INTERNET (Pedro, 28/11/2026: "precisaria que o portal funcionasse mesmo sem internet, para poderem abrir as
 * conversações; e o planejamento da Minha aula").
 * REDE PRIMEIRO, com 4 s de paciência: com internet o professor recebe sempre a versão nova (o Hub é publicado várias
 * vezes por semana; cache primeiro prenderia todo mundo numa versão velha). Sem rede, o que ficou guardado no cache
 * 'fisk-hub-v1'. Cada resposta boa da rede é guardada; e a página pede (mensagem 'guarda') para guardar ela mesma, os
 * arquivos que já carregou e as páginas irmãs (a home guarda a Minha aula e as Conversações, com os arquivos delas).
 * As páginas sob ./conversacao continuam com o sw-conversa.js (escopo mais específico ganha).
 * Fora: a API (script.google.com), áudio e vídeo (pesados; e o Range quebraria o player), e pedidos que não são GET.
 * Só registram este worker quem tem as novidades ou um cofre (fiskOfflineLiga, no kit): até janeiro, a direção. */
var CACHE = 'fisk-hub-v1';
var FORA = /script\.google|googleusercontent|\.(mp3|mp4|m4a|wav|webm)(\?|$)/i;
var PODE = /^(https:\/\/(cdn\.jsdelivr\.net|portalfisk\.com\.br|fonts\.googleapis\.com|fonts\.gstatic\.com)\/)/;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function deve(url) { return !FORA.test(url) && (url.indexOf(self.location.origin) === 0 || PODE.test(url)); }
function guardaResp(req, r) {
  if (!r || (!r.ok && r.type !== 'opaque')) return;
  var c = r.clone();
  caches.open(CACHE).then(function (ca) { ca.put(req, c); }).catch(function () {});
}
function doCache(req) {
  return caches.open(CACHE).then(function (c) { return c.match(req).then(function (r) { return r || c.match(req, { ignoreSearch: true }); }); });
}
function comPrazo(p, ms) {
  return new Promise(function (ok, erro) { var t = setTimeout(function () { erro(new Error('lento')); }, ms); p.then(function (r) { clearTimeout(t); ok(r); }, function (e) { clearTimeout(t); erro(e); }); });
}
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.headers.has('range') || !deve(req.url)) return;
  e.respondWith(comPrazo(fetch(req), 4000).then(function (r) { guardaResp(req, r); return r; }).catch(function () {
    return doCache(req).then(function (r) { return r || Response.error(); });
  }));
});

/* guardar uma lista de endereços; das páginas .html, também os arquivos locais que elas carregam (src/href com ?v=) */
function guardaUm(url) {
  if (!deve(url)) return Promise.resolve();
  var cross = url.indexOf(self.location.origin) !== 0;
  return fetch(url, cross ? { mode: 'no-cors' } : {}).then(function (r) {
    if (!r || (!r.ok && r.type !== 'opaque')) return;
    return caches.open(CACHE).then(function (c) { return c.put(url, r.clone()); }).then(function () {
      if (cross || !/\.html?(\?|$)|\/$/.test(url)) return;
      return r.text().then(function (html) {
        var achados = [], re = /(?:src|href)="([^"#:]+\.(?:js|css|png|svg|webp|jpg|jpeg|json)(?:\?[^"]*)?)"/gi, m;
        while ((m = re.exec(html))) achados.push(new URL(m[1], url).href);
        return Promise.all(achados.map(function (a) { return caches.open(CACHE).then(function (c) { return c.match(a); }).then(function (tem) { return tem ? null : guardaUm(a); }); }));
      });
    });
  }).catch(function () {});
}
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.tipo === 'guarda' && Array.isArray(d.urls)) e.waitUntil(Promise.all(d.urls.slice(0, 200).map(guardaUm)));
});
