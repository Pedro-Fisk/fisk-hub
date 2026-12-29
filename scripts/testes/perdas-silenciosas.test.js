/* AS PERDAS SILENCIOSAS DO PORTAL DO PROFESSOR (28/12/2026, auditoria T1, T2 e T3). Extrai as funções REAIS da Minha aula
   e do kit e roda com localStorage, servidor e caixa de texto de mentira.   node scripts/testes/perdas-silenciosas.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const R = path.join(__dirname, '../..'), T = fs.readFileSync(path.join(R, 'assets/turma-de-hoje.js'), 'utf8'), K = fs.readFileSync(path.join(R, 'assets/fisk-shared.js'), 'utf8');
const entre = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, 'sumiu: ' + a); return s.slice(i, j); };
const tick = async (n) => { for (let i = 0; i < (n || 30); i++) await new Promise(r => setImmediate(r)); };
function loja(m) { m = m || new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] || null, get length() { return m.size; } }; }
function aula(m) {
  const ls = loja(m), c = { localStorage: ls, sessionStorage: loja(), navigator: { onLine: true }, console: { log() {}, error() {} }, toasts: [], pedidos: [], TypeError, Promise, Date, JSON, Object, Array, String, Number, Error, Math,
    setTimeout: () => 0, clearTimeout() {}, document: { addEventListener() {}, activeElement: null }, addEventListener() {}, fiskPollVisivel() {}, $: () => null, token: () => 't', sessao: () => ({ name: 'Joana' }), hojeIsoTH: () => '2026-12-01',
    estado: { alunos: [{ raf: 'R1', nome: 'Bia Souza (Bolsista)', book: 'Fluency 1' }], dados: { R1: { planner: { itens: {}, obs: 'antiga' } } } }, pendentes: {}, tutLancado: {}, EP: 'x', ptEstado: null, redesenhar() {}, tutRegistra() {} };
  c.window = c; c.toast = t => c.toasts.push(t); c.servidor = () => ({ ok: true });
  c.fiskFetch = async (u, b) => { c.pedidos.push(JSON.parse(JSON.stringify(b))); const r = await c.servidor(b); if (r instanceof Error || r instanceof TypeError) throw r; return r; };
  vm.createContext(c);
  vm.runInContext([entre(K, 'function fiskEhTimeout', '\n'), entre(T, 'function postContexto', '/* o "?" e o texto'), entre(T, 'function aplicaPendentes', '/* Um toque, um POST'),
    entre(T, 'var pendNotas = {};', 'function salvaNota'), entre(T, "var FILA_K = 'th:fila:v1';", 'function confirmar('), entre(T, 'var obsTimer = {};', 'function caixaObs')].join('\n'), c);
  return c;
}
function caixa(c) { const o = {}, ta = { value: '', addEventListener: (e, f) => { (o[e] = o[e] || []).push(f); } }, st = {}; c.ligaObs(ta, st, c.estado.alunos[0]);
  return { ta, st, digita: v => { ta.value = v; o.input.forEach(f => f()); }, sai: () => o.blur.forEach(f => f()) }; }
const marca = (id, q) => ({ raf: 'R1', book: 'Fluency 1', patch: { itens: { [id]: { p: 1 } } }, quando: q });
let ok = 0, mal = 0; const L = [], t = (n, f) => L.push([n, f]);

for (const [nome, r] of [['ocupado', { ok: false, error: 'ocupado, tente de novo' }], ['página de erro do Google', new Error('O servidor do Google não respondeu')], ['exceção do Apps Script', { ok: false, error: 'Exception: Service Spreadsheets timed out' }]])
  t('T1 · ' + nome + ': a marca continua guardada', async () => { const c = aula(); c.filaEnfileira(marca('l3.a1.x', 1)); c.servidor = () => r; c.filaDrena(false); await tick(); assert.strictEqual(c.filaLe().length, 1); assert.strictEqual(c.toasts.length, 0); c.servidor = () => ({ ok: true }); c.filaDrena(false); await tick(); assert.strictEqual(c.filaLe().length, 0); });
t('T1 · o servidor recusou a marca: sai, e o aviso diz de quem e de qual lição', async () => { const c = aula(); c.filaEnfileira(marca('l3.a1.x', 1)); c.servidor = () => ({ ok: false, error: 'item desconhecido' }); c.filaDrena(false); await tick(); assert.strictEqual(c.filaLe().length, 0); assert.match(c.toasts[0], /Lesson 3 de Bia Souza \(01\/12\).*item desconhecido/); });
t('T1 · um pedido que não passa não prende os outros', async () => { const c = aula(); c.filaEnfileira(marca('l1.x', 1)); c.filaEnfileira(marca('l2.x', 2)); c.servidor = b => (b.patch.itens['l1.x'] ? { ok: false, error: 'ocupado' } : { ok: true }); c.filaDrena(false); await tick(); c.filaDrena(false); await tick(); assert.deepStrictEqual(c.filaLe().map(x => Object.keys(x.patch.itens)[0]), ['l1.x']); });
t('T1 · sessão vencida e sem internet continuam guardando', async () => { for (const r of [{ ok: false, error: 'sessão expirada' }, new TypeError('Failed to fetch')]) { const c = aula(); c.filaEnfileira(marca('l1.x', 1)); c.servidor = () => r; c.filaDrena(false); await tick(); assert.strictEqual(c.filaLe().length, 1); } });

t('T3 · redesenhar no meio da escrita mantém o texto novo', async () => { const c = aula(), a = caixa(c); a.digita('texto novo'); const b = caixa(c); assert.strictEqual(b.ta.value, 'texto novo'); b.sai(); await tick(); assert.deepStrictEqual(c.pedidos.map(p => p.patch.obs), ['texto novo']); assert.strictEqual(Object.keys(c.obsRasc).length, 0); });
t('T3 · resposta atrasada de uma bolinha não traz a anotação antiga', async () => { const c = aula(), a = caixa(c); a.digita('nova'); a.sai(); await tick(); c.estado.dados.R1.planner = c.aplicaPendentes('R1', { itens: {}, obs: 'antiga' }); assert.strictEqual(caixa(c).ta.value, 'nova'); });
t('T3 · servidor lento ou sem internet: vai para a fila, aparece na tela e chega', async () => { for (const r of [{ ok: false, error: 'ocupado' }, new TypeError('Failed to fetch')]) { const c = aula(), a = caixa(c); c.servidor = () => r; a.digita('guardar'); a.sai(); await tick(); assert.strictEqual(c.filaLe().length, 1); assert.strictEqual(caixa(c).ta.value, 'guardar'); c.servidor = () => ({ ok: true }); c.filaDrena(false); await tick(); assert.strictEqual(c.filaLe().length, 0); assert.strictEqual(caixa(c).ta.value, 'guardar'); } });
t('T3 · recusa: o texto não some', async () => { const c = aula(), a = caixa(c); c.servidor = () => ({ ok: false, error: 'planner cheio' }); a.digita('importante'); a.sai(); await tick(); assert.match(a.st.textContent, /planner cheio/); assert.strictEqual(caixa(c).ta.value, 'importante'); });
t('T3 · digitou mais enquanto salvava: o resto também é salvo', async () => { const c = aula(), a = caixa(c); a.digita('um'); a.sai(); a.digita('um dois'); a.sai(); await tick(); assert.deepStrictEqual(c.pedidos.map(p => p.patch.obs), ['um', 'um dois']); });
t('T3 · fechar a página com texto por salvar põe na fila', async () => { const c = aula(), a = caixa(c); a.digita('no meio'); c.guardaObsPendentes(); assert.strictEqual(c.filaLe()[0].acao.patch.obs, 'no meio'); });
t('T3 · apagar a anotação e sair sem mudar nada', async () => { const c = aula(), a = caixa(c); a.sai(); await tick(); assert.strictEqual(c.pedidos.length, 0); a.digita(''); a.sai(); await tick(); assert.strictEqual(c.pedidos[0].patch.obs, ''); assert.strictEqual(caixa(c).ta.value, ''); });

function kit(ch) { const c = { localStorage: loja(new Map(Object.entries(ch))), sessionStorage: loja(), Date, JSON, Object, Array, RegExp }; c.window = c; vm.createContext(c); vm.runInContext(entre(K, 'var FISK_PREFIXOS_LOCAIS', '/* ══ CACHES COM VALIDADE') + entre(K, 'function fiskPerguntaDeSaida', '\n}\n') + '\n}', c); return c; }
const chave = d => { const x = new Date(Date.now() - d * 864e5); return 'th:atend:FISK|Joana|Kids|' + [x.getFullYear(), x.getMonth() + 1, x.getDate()].join('-'); };
t('T2 · sair guarda a chamada que não foi ao card, e só ela', async () => { const H = chave(0), V = chave(20), O = chave(1);
  const c = kit({ [H]: '{"R1":1}', [H + ':pend']: '{"R1":1,"R2":1}', [O]: '{"R3":1}', [O + ':pend']: '{}', [V]: '{"R4":1}', [V + ':pend']: '{"R4":1}', 'th:lista:x': '1', 'cal:turmas:y': '1', fisk_prof: '{}' });
  assert.match(c.fiskPerguntaDeSaida(), /2 marcas/); assert.strictEqual(c.fiskLimparAoSair(), 2); assert.deepStrictEqual([...c.localStorage.m.keys()].sort(), [H, H + ':pend'].sort()); });
t('T2 · a página manda a chamada ANTES de a sessão sumir', async () => { const c = kit({ fisk_prof: '{"token":"t"}' }); let tinha; c.fiskAntesDeSair = () => { tinha = c.localStorage.getItem('fisk_prof'); }; c.fiskLimparAoSair(); assert.ok(tinha); assert.strictEqual(c.localStorage.m.size, 0); });
t('T2 · nada pendente: a pergunta é a de sempre e tudo sai', async () => { const c = kit({ 'th:fila:v1': '[]', 'th:lista:x': '1' }); assert.ok(!/ainda não/.test(c.fiskPerguntaDeSaida())); c.fiskLimparAoSair(); assert.strictEqual(c.localStorage.m.size, 0); });
(async () => { for (const [n, f] of L) { try { await f(); ok++; console.log('  ok  ' + n); } catch (e) { mal++; console.log('  FALHOU  ' + n + '\n     ' + e.message); } } console.log(ok + ' ok, ' + mal + ' falha(s)'); process.exit(mal ? 1 : 0); })();
