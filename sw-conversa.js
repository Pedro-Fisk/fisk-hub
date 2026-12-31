/* A CONVERSAÇÃO SEM INTERNET (27/11/2026). Só controla as páginas sob ./conversacao (o resto do Hub segue como sempre).
 * Rede primeiro, com 4 s de paciência; sem rede (ou com ela lenta), o que "Deixar a semana offline" guardou no cache 'fisk-conversa-v1'
 * (a página, o kit, o logo e o leitor de PDF do jsDelivr). Os PDFs das atividades a página lê direto do cache. */
var CACHE = 'fisk-conversa-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function doCache(req, parecido) {
  return caches.open(CACHE).then(function (c) { return c.match(req).then(function (r) { return r || (parecido ? c.match(req, { ignoreSearch: true }) : null); }); });
}
function comPrazo(p, ms) { return new Promise(function (ok, erro) { var t = setTimeout(function () { erro(new Error('lento')); }, ms); p.then(function (r) { clearTimeout(t); ok(r); }, function (e) { clearTimeout(t); erro(e); }); }); }

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin && url.hostname !== 'cdn.jsdelivr.net') return;
  /* CONEXÃO LENTA NÃO É FALTA DE REDE (31/12/2026, auditoria T4; a mesma regra do sw-hub.js): passados 4 s, vale a cópia
     guardada; sem cópia, continua esperando a rede. Antes virava erro, um .js não chegava e a tela ficava em "Buscando as
     atividades" para sempre. A cópia "parecida" (outro ?v=) de um .js só entra quando a rede falhou mesmo: script velho com
     página nova quebra a tela. A PÁGINA pode ser a parecida já aos 4 s: ela pede os arquivos da própria versão. */
  var rede = fetch(req), pagina = req.mode === 'navigate';
  e.respondWith(comPrazo(rede, 4000).catch(function () {
    return doCache(req, pagina).then(function (r) {
      return r || rede.catch(function () {
        return doCache(req, true).then(function (r2) { return r2 || Response.error(); });
      });
    });
  }));
});
