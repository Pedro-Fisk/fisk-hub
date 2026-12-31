/* AS TRAVAS DE TELA DO PORTAL DO PROFESSOR (31/12/2026, auditoria T4 e T5). Roda o sw-conversa.js inteiro e as funções REAIS do
   informe urgente (assets/index.js) com rede, cache, servidor e página de mentira.   node scripts/testes/travas-de-tela.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const R = path.join(__dirname, '../..'), SW = fs.readFileSync(path.join(R, 'sw-conversa.js'), 'utf8'), I = fs.readFileSync(path.join(R, 'assets/index.js'), 'utf8');
const tick = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setImmediate(r)); };
let ok = 0, mal = 0; const L = [], t = (n, f) => L.push([n, f]);

/* ── T4: o trabalhador da Conversação ── */
const RAIZ = 'https://hub.teste/';
function trabalhador(guardados) {
  const o = {}, c = { URL, Promise, Error, location: { origin: 'https://hub.teste' }, relogio: [], Response: { error: () => 'ERRO' }, clearTimeout() {} };
  c.self = { addEventListener: (e, f) => { o[e] = f; }, skipWaiting() {}, clients: { claim() {} } };
  c.setTimeout = f => { c.relogio.push(f); return 1; };
  const semQ = u => u.split('?')[0];
  c.caches = { open: async () => ({ match: async (req, op) => { const k = Object.keys(guardados).find(g => (op && op.ignoreSearch ? semQ(g) === semQ(req.url) : g === req.url)); return k ? guardados[k] : undefined; } }) };
  c.fetch = () => new Promise((s, n) => { c.rede = { chega: s, cai: () => n(new TypeError('Failed to fetch')) }; });
  vm.createContext(c); vm.runInContext(SW, c);
  c.pede = (arq, mode) => { const r = { fim: 'esperando' }; o.fetch({ request: { method: 'GET', url: RAIZ + arq, mode: mode || 'no-cors' }, respondWith: p => p.then(v => { r.fim = v; }) }); return r; };
  c.passam4s = () => c.relogio.forEach(f => f());
  return c;
}
t('T4 · arquivo lento e sem cópia: espera a rede e chega', async () => { const c = trabalhador({}), r = c.pede('assets/kit.js?v=2'); c.passam4s(); await tick(); assert.strictEqual(r.fim, 'esperando'); c.rede.chega('novo'); await tick(); assert.strictEqual(r.fim, 'novo'); });
t('T4 · script de outra versão não entra só porque a rede está lenta', async () => { const c = trabalhador({ [RAIZ + 'assets/kit.js?v=1']: 'velho' }), r = c.pede('assets/kit.js?v=2'); c.passam4s(); await tick(); assert.strictEqual(r.fim, 'esperando'); c.rede.chega('novo'); await tick(); assert.strictEqual(r.fim, 'novo'); });
t('T4 · com a cópia guardada, a rede lenta não segura a aula', async () => { const c = trabalhador({ [RAIZ + 'assets/kit.js?v=2']: 'guardado', [RAIZ + 'conversacao.html']: 'página' }); let r = c.pede('assets/kit.js?v=2'); c.passam4s(); await tick(); assert.strictEqual(r.fim, 'guardado'); r = c.pede('conversacao.html?de=home', 'navigate'); c.passam4s(); await tick(); assert.strictEqual(r.fim, 'página'); });
t('T4 · sem internet: a cópia parecida serve; sem nenhuma, é erro', async () => { let c = trabalhador({ [RAIZ + 'assets/kit.js?v=1']: 'velho' }), r = c.pede('assets/kit.js?v=2'); c.rede.cai(); await tick(); assert.strictEqual(r.fim, 'velho'); c = trabalhador({}); r = c.pede('assets/kit.js?v=2'); c.passam4s(); await tick(); c.rede.cai(); await tick(); assert.strictEqual(r.fim, 'ERRO'); });
t('T4 · rede boa: vale sempre a versão nova', async () => { const c = trabalhador({ [RAIZ + 'assets/kit.js?v=2']: 'guardado' }), r = c.pede('assets/kit.js?v=2'); c.rede.chega('rede'); await tick(); assert.strictEqual(r.fim, 'rede'); });

/* ── T5: o informe urgente ── */
const trecho = (() => { const i = I.indexOf('var URG_VISTO = {};'), j = I.indexOf('/* ── a bolha de um recado ── */', i); assert.ok(i > 0 && j > i, 'sumiu o informe urgente'); return I.slice(i, j); })();
function home(m, nome) {
  m = m || new Map(); let cortina = null;
  const el = () => { const o = {}, e = { o, setAttribute() {}, focus() {}, disabled: false, hidden: true, addEventListener: (n, f) => { o[n] = f; }, remove() { if (cortina === e) cortina = null; } }; e.bt = null; e.querySelector = () => (e.bt = e.bt || el()); return e; };
  const c = { Promise, Date, JSON, Object, String, Error, pedidos: [], msgs: [], online: [], vendoComo: '', servidor: () => ({ ok: true }), chat: { querySelector: () => null }, conta() {}, tx: x => x, esc: String, ddmm: String, texto: String,
    localStorage: { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) },
    document: { querySelector: () => cortina, createElement: el, body: { appendChild: e => { cortina = e; } } }, como: () => c.vendoComo, sess: () => ({ name: nome || 'Joana', token: 't' }) };
  c.window = { addEventListener: (e, f) => { if (e === 'online') c.online.push(f); } };
  c.post = async b => { c.pedidos.push(JSON.parse(JSON.stringify(b))); const r = await c.servidor(b); if (r instanceof Error) throw r; return r; };
  vm.createContext(c); vm.runInContext(trecho, c);
  c.m = m; c.trancada = () => !!cortina; c.li = () => cortina.querySelector('.urg-ok').o.click();
  /* o que a leitura do mural faz: aplica o que o aparelho já sabe e abre o urgente que sobrar */
  c.mural = inf => { if (c.cienteAplica) c.cienteAplica({ informes: inf }); c.urgentes(inf); };
  return c;
}
const inf = id => ({ id: id || 'i1', urgente: true, ciente: false, titulo: 'Reunião hoje', origem: 'direcao', quando: 1 });
t('T5 · abre em tela cheia e só sai com a ciência', async () => { const c = home(); c.mural([inf()]); assert.ok(c.trancada()); });
for (const [n, r] of [['sem internet', new TypeError('Failed to fetch')], ['servidor com erro', { ok: false, error: 'ocupado' }], ['servidor que nunca responde', new Promise(() => {})]])
  t('T5 · ' + n + ': a home abre, e não tranca de novo ao recarregar', async () => { const c = home(); c.servidor = () => r; c.mural([inf()]); c.li(); await tick(); assert.ok(!c.trancada(), 'ficou trancada'); const d = home(c.m); d.mural([inf()]); assert.ok(!d.trancada(), 'voltou ao recarregar'); });
t('T5 · a ciência chega ao servidor depois, uma vez só', async () => { const c = home(); c.servidor = () => new TypeError('x'); c.mural([inf()]); c.li(); await tick(); c.servidor = () => ({ ok: true }); c.online.forEach(f => f()); await tick(); c.cienteManda(); await tick(); assert.deepStrictEqual(c.pedidos.map(p => [p.action, p.id, p.desfaz]), [['informeCiente', 'i1', 0], ['informeCiente', 'i1', 0]]); c.cienteLimpa(Date.now() + 1); assert.strictEqual(c.m.size, 0); });
t('T5 · confirmada: o mural guardado de antes não reabre o informe', async () => { const c = home(); c.mural([inf()]); c.li(); await tick(); const d = home(c.m); d.cienteLimpa(1); d.mural([inf()]); assert.ok(!d.trancada()); });
t('T5 · dois urgentes: um de cada vez, os dois registrados', async () => { const c = home(); c.servidor = () => new TypeError('x'); c.mural([inf('a'), inf('b')]); c.li(); assert.ok(c.trancada()); c.li(); await tick(); assert.ok(!c.trancada()); assert.deepStrictEqual(Object.keys(c.cienteFila()), ['a', 'b']); });
t('T5 · no celular, a Central não abre por cima do informe urgente', async () => {
  const linha = I.split('\n').filter(x => x.includes('if (n && !abriuSozinho'))[0]; assert.ok(linha);
  const roda = cortina => { const c = { n: 1, abriuSozinho: false, largoFixo: () => false, LARGO: { matches: false }, document: { querySelector: () => cortina }, abriu: false, abre: () => { c.abriu = true; } }; vm.createContext(c); vm.runInContext(linha, c); return c.abriu; };
  assert.strictEqual(roda({}), false); assert.strictEqual(roda(null), true);
  const c = home(), na = []; c.conta = () => na.push(c.trancada()); c.mural([inf('a'), inf('b')]); c.li(); c.li(); await tick(); assert.deepStrictEqual(na, [true, false]); });
t('T5 · marcou e desmarcou no meio do envio: vale o último', async () => { const c = home(); let solta; c.servidor = () => new Promise(s => { solta = s; }); c.cienteGuarda('i1', true); await tick(); c.cienteGuarda('i1', false); c.servidor = () => ({ ok: true }); solta({ ok: true }); await tick(); assert.deepStrictEqual(c.pedidos.map(p => p.desfaz), [0, 1]); });
t('T5 · a ciência de um professor não vale para outro no mesmo computador', async () => { const c = home(); c.mural([inf()]); c.li(); await tick(); const d = home(c.m, 'Bia'); d.mural([inf()]); assert.ok(d.trancada()); });
t('T5 · a direção "vendo como" não registra nada', async () => { const c = home(); c.vendoComo = 'Joana'; c.mural([inf()]); c.cienteGuarda('i1', true); await tick(); assert.ok(!c.trancada()); assert.strictEqual(c.pedidos.length + c.m.size, 0); });
(async () => { for (const [n, f] of L) { try { await f(); ok++; console.log('  ok  ' + n); } catch (e) { mal++; console.log('  FALHOU  ' + n + '\n     ' + e.message.split('\n')[0]); } } console.log(ok + ' ok, ' + mal + ' falha(s)'); process.exit(mal ? 1 : 0); })();
