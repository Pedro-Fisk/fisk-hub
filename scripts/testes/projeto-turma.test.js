/* O CHECKLIST DO PROJETO NA MINHA AULA (29/12/2026). Roda o assets/projeto-turma.js REAL, com a fila sem internet REAL da
   Minha aula, num DOM e num servidor de mentira. Turmas e nomes inventados.   node scripts/testes/projeto-turma.test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const R = path.join(__dirname, '../..'), le = f => fs.readFileSync(path.join(R, f), 'utf8');
const T = le('assets/turma-de-hoje.js'), K = le('assets/fisk-shared.js'), P = le('assets/projeto-turma.js'), D = le('assets/projetos/fisk-talks-2027-1.js');
const entre = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, 'sumiu: ' + a); return s.slice(i, j); };
const tick = async (n) => { for (let i = 0; i < (n || 30); i++) await new Promise(r => setImmediate(r)); };
function loja() { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
function aula(o) {
  o = Object.assign({ hoje: '2027-04-06', book: 'Transitions 1', sessao: { name: 'Prof Exemplo', token: 't' } }, o || {});
  const cx = { hidden: true, innerHTML: '', contains: () => false, querySelector: () => null };
  const c = { localStorage: o.ls || loja(), navigator: { onLine: true }, console, toasts: [], pedidos: [], TypeError, Promise, Date, JSON, Object, Array, String, Number, Error, Math, setTimeout: () => 0, clearTimeout() {},
    document: { addEventListener() {}, activeElement: null }, ouvintes: {}, fiskPollVisivel() {}, $: id => (id === 'projeto-turma' ? cx : null), cx, token: () => 't', sessao: () => o.sessao, hojeIsoTH: () => o.hoje,
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), ptEstado: null, tutLancado: {}, EP: 'x', estado: { escola: 'Escola A', turma: 'Turma Exemplo - 2ª 18h', alunos: [{ raf: 'X1', nome: 'Aluno Um', book: o.book }], dados: {} } };
  c.addEventListener = (n, f) => { c.ouvintes[n] = f; }; c.window = c; c.toast = t => c.toasts.push(t); c.banco = {};
  c.servidor = b => { if (b.action === 'planoTurmaLe') return { ok: true, marcas: JSON.parse(JSON.stringify(c.banco)) }; const k = b.livro + '|' + b.item; if (b.feito) c.banco[k] = { d: b.data, q: 'Prof Exemplo', s: b.semana }; else delete c.banco[k]; return { ok: true }; };
  c.fiskFetch = async (u, b) => { c.pedidos.push(JSON.parse(JSON.stringify(b))); const r = await c.servidor(b); if (r instanceof Error) throw r; return r; };
  vm.createContext(c);
  vm.runInContext([entre(K, 'function fiskEhTimeout', '\n'), entre(K, 'function fiskInfvNP(', '\n'), entre(K, 'function fiskNivelDoLivro(', '/** Todas as turmas do professor'), entre(T, 'function postContexto', '/* o "?" e o texto'), entre(T, "var FILA_K = 'th:fila:v1';", 'function confirmar('), D, P].join('\n'), c);
  return c;
}
const A1 = 'fisk-talks-2027-1:abertura', O1 = 'fisk-talks-2027-1:ideas';
let ok = 0, mal = 0; const L = [], t = (n, f) => L.push([n, f]);

t('a lista: curta, itens únicos, até 40 caracteres, em ordem de data', () => { const c = aula(), p = c.FISK_PROJETOS[0], v = {}; let ant = ''; assert.ok(p.itens.length <= 10);
  p.itens.forEach(i => { const k = p.id + ':' + i.k; assert.ok(k.length <= 40 && !v[k], k); v[k] = 1; assert.ok(i.ate >= ant, i.k); ant = i.ate; }); });
t('Kids não vê; Teens, mista e adultos veem', () => { const v = (b) => { const c = aula({ book: b }); c.projetoTurmaMonta(); return !c.cx.hidden; };
  ['Magic Way Blue', 'Hello A', 'Merry', 'See-Saw', 'Fun at Home'].forEach(b => assert.ok(!v(b), b)); ['Teens Connect 2', 'Essentials 1', 'Fluency 2', 'Inmediato 1', 'In Focus'].forEach(b => assert.ok(v(b), b));
  const c = aula({ book: 'Hello A' }); c.estado.alunos.push({ raf: 'X2', book: 'Teens Connect 1' }); c.projetoTurmaMonta(); assert.ok(!c.cx.hidden); });
t('fora da janela só a direção vê', () => { const c = aula({ hoje: '2026-12-29' }); c.projetoTurmaMonta(); assert.ok(c.cx.hidden);
  const d = aula({ hoje: '2026-12-29', sessao: { name: 'Dir', master: true } }); d.projetoTurmaMonta(); assert.ok(!d.cx.hidden);
  const f = aula({ hoje: '2027-07-11' }); f.projetoTurmaMonta(); assert.ok(f.cx.hidden); });
t('uma lista só, com a data; em espanhol, o nome da atividade em espanhol', async () => { const c = aula(); c.projetoTurmaMonta(); await tick(); const h = c.cx.innerHTML; assert.strictEqual((h.match(/<ul>/g) || []).length, 1); assert.strictEqual((h.match(/data-pjk/g) || []).length, 8); assert.match(h, /Dei a atividade Strong ideas <small>até 30\/04<\/small> <em/);
  const d = aula({ book: 'Inmediato 1' }); d.projetoTurmaMonta(); assert.match(d.cx.innerHTML, /Dei a atividade Ideas fuertes/); });
t('começa recolhido em toda turma, abre e fecha, e o tique não fecha', async () => { const c = aula(), ab = () => [/aria-expanded="true"/.test(c.cx.innerHTML), !/id="pj-lista" hidden/.test(c.cx.innerHTML)];
  c.projetoTurmaMonta(); assert.deepStrictEqual(ab(), [false, false]); await tick(); assert.deepStrictEqual(ab(), [false, false]); assert.match(c.cx.innerHTML, /0 de 8/); c.pjAbre(); assert.deepStrictEqual(ab(), [true, true]);
  c.pjAlterna(O1); await tick(); assert.deepStrictEqual(ab(), [true, true]); assert.match(c.cx.innerHTML, /1 de 8/); c.pjAbre(); assert.deepStrictEqual(ab(), [false, false]); c.pjAbre();
  c.projetoTurmaEsconde(); c.projetoTurmaMonta(); await tick(); assert.deepStrictEqual(ab(), [false, false]); });
t('no plantão não aparece', () => { const c = aula(); c.estado.plantao = true; c.projetoTurmaMonta(); assert.ok(c.cx.hidden); });
t('ticar grava na rota do plano, com #projeto, e volta na próxima leitura', async () => { const c = aula(); c.projetoTurmaMonta(); await tick(); c.pjAlterna(O1); await tick(); const b = c.pedidos.pop();
  assert.deepStrictEqual([b.action, b.livro, b.item, b.semana, b.feito, b.data], ['planoTurmaMarca', '#projeto', O1, '2027-04-30', true, '2027-04-06']);
  c.projetoTurmaEsconde(); c.localStorage.m.clear(); c.projetoTurmaMonta(); await tick(); assert.ok(c.pj.marcas[O1]); c.pjAlterna(O1); await tick(); assert.ok(!c.banco['#projeto|' + O1]); });
t('as marcas do plano de Kids e as de outro projeto não entram', async () => { const c = aula(); c.banco = { 'Hello A|x': { d: '1' }, '#projeto|outro:a': { d: '1' }, ['#projeto|' + A1]: { d: '2027-02-23' } }; c.projetoTurmaMonta(); await tick(); assert.deepStrictEqual(Object.keys(c.pj.marcas), [A1]); });
t('sem internet ou servidor lento: a marca fica, entra na fila e sobe depois', async () => { for (const r of [new TypeError('Failed to fetch'), { ok: false, error: 'ocupado, tente de novo' }]) { const c = aula(), s = c.servidor; c.projetoTurmaMonta(); await tick(); c.servidor = () => r; c.pjAlterna(O1); await tick();
  assert.ok(c.pj.marcas[O1]); assert.strictEqual(c.filaLe().length, 1); c.projetoTurmaEsconde(); c.projetoTurmaMonta(); await tick(); assert.ok(c.pj.marcas[O1], 'reabriu sem internet');
  c.servidor = s; c.filaDrena(false); await tick(); assert.strictEqual(c.filaLe().length, 0); assert.ok(c.banco['#projeto|' + O1]); } });
t('desfazer com internet tira da fila a marca guardada', async () => { const c = aula(), s = c.servidor; c.projetoTurmaMonta(); await tick(); c.servidor = () => new TypeError('Failed to fetch'); c.pjAlterna(O1); await tick(); c.servidor = s; c.pjAlterna(O1); await tick(); assert.strictEqual(c.filaLe().length, 0); assert.ok(!c.banco['#projeto|' + O1]); });
t('o servidor recusou: a marca volta e o professor é avisado', async () => { const c = aula(); c.projetoTurmaMonta(); await tick(); c.servidor = () => ({ ok: false, error: 'sem acesso a esta turma' }); c.pjAlterna(O1); await tick(); assert.ok(!c.pj.marcas[O1]); assert.match(c.toasts[0], /Não salvou/); assert.strictEqual(c.filaLe().length, 0); });
t('toque feito durante a leitura não some quando ela chega', async () => { const c = aula(), s = c.servidor; let solta; c.localStorage.setItem('th:projeto:Escola A|Turma Exemplo - 2ª 18h', '{}'); c.servidor = b => (b.action === 'planoTurmaLe' ? new Promise(r => { solta = () => r({ ok: true, marcas: {} }); }) : s(b)); c.projetoTurmaMonta(); await tick(3); c.pjAlterna(O1); await tick(); solta(); await tick(); assert.ok(c.pj.marcas[O1]); });
t('trocar de turma no meio: a resposta da anterior não pinta a nova', async () => { const c = aula(); const soltas = []; c.servidor = b => new Promise(r => soltas.push(() => r({ ok: true, marcas: b.turma === 'B' ? {} : { ['#projeto|' + A1]: { d: '1' } } }))); c.projetoTurmaMonta(); await tick(3); c.projetoTurmaEsconde(); c.estado.turma = 'B'; c.projetoTurmaMonta(); await tick(3); soltas.reverse().forEach(f => f()); await tick(); assert.deepStrictEqual(Object.keys(c.pj.marcas), []); });
t('as leituras da mesma abertura dividem um pedido, e marcar invalida', async () => { const c = aula(); c.ptLeTurma('E', 'T'); c.ptLeTurma('E', 'T'); await tick(); assert.strictEqual(c.pedidos.length, 1); await c.post({ action: 'planoTurmaMarca', escola: 'E', turma: 'T', nota: 'x' }); c.ptLeTurma('E', 'T'); await tick(); assert.strictEqual(c.pedidos.length, 3); });
t('informe: em preparação sem o id; com ele, ver e baixar', () => { const c = aula(); assert.match(c.pjInforme({ informe: {} }), /em preparação/); const h = c.pjInforme({ informe: { drive: 'abc' } }); assert.match(h, /file\/d\/abc\/view/); assert.match(h, /export=download&id=abc/); });
/* ── a atividade dada se marca sozinha (assets/projeto-registro.js) ── */
const REG = le('assets/projeto-registro.js'), NOME = 'Project 04 - Fisk Talks - Strong ideas - ALL LEVELS';
function tv(o) {
  o = Object.assign({ nome: NOME, sessao: { name: 'Prof Exemplo', token: 't' }, ini: 18 * 60, ls: loja() }, o || {});
  let relogio = new Date(2027, 3, 27, 18, 0).getTime(), tic = null; class R extends Date { constructor(...a) { a.length ? super(...a) : super(relogio); } static now() { return relogio; } }
  const c = { localStorage: o.ls, JSON, Object, Array, String, Number, Error, Math, Promise, Date: R, pedidos: [], etapas: 0, fins: 0, document: { visibilityState: 'visible' }, FISK_HUB_EP: 'x', setInterval: f => { tic = f; return 1; }, clearInterval: () => { tic = null; },
    fiskSessao: () => o.sessao, fiskTurmaDeAgora: () => (o.semTurma ? null : { escola: 'Escola A', turma: 'Turma Exemplo - 2ª 18h', ini: o.ini }) };
  c.window = c; c.fiskFetch = async (u, b) => { if (o.cai) throw new TypeError('Failed to fetch'); c.pedidos.push(b); return { ok: true }; };
  vm.createContext(c); vm.runInContext(D + '\n' + REG, c);
  c.r = c.pjObserva({ etapa: () => c.etapas++, fim: () => c.fins++ }, o.nome); let base = 0;
  c.anda = (min, passos) => { for (let i = 0; i < passos; i++) c.r.etapa(++base, 40); for (let i = 0; i < min * 4; i++) { relogio += 15000; if (tic) tic(); } };
  return c;
}
t('nome da atividade: acha o item certo, em inglês e em espanhol, e só as do projeto', () => { const c = tv(), k = n => { const a = c.pjItemDaAtividade(n); return a && a.i.k; };
  assert.deepStrictEqual(['Project 01 - Fisk Talks - Opening - ALL LEVELS', 'Project 02 - Fisk Talks - Great openings - ESPAÑOL', NOME, 'Project 06 - Fisk Talks - Great endings - ALL LEVELS', 'Project 03 - Fisk Talks - Workshop 1 - ALL LEVELS', 'Ac - Great openings - BASIC', 'Babies - BASIC'].map(k), ['abertura', 'openings', 'ideas', 'endings', null, null, null]); });
t('10 minutos na aula, passando os slides: marca uma vez, pela rota do tique', async () => { const c = tv(); c.anda(9, 8); await tick(); assert.strictEqual(c.pedidos.length, 0); c.anda(20, 8); await tick(); assert.strictEqual(c.pedidos.length, 1); const b = c.pedidos[0];
  assert.deepStrictEqual([b.action, b.livro, b.item, b.turma, b.feito, b.data], ['planoTurmaMarca', '#projeto', O1, 'Turma Exemplo - 2ª 18h', true, '2027-04-27']); assert.strictEqual(c.etapas, 16); c.r.fim(); assert.strictEqual(c.fins, 1); });
t('não marca: antes da aula, sem turma na hora, sem passar slide, aba escondida, direção no "ver como"', async () => { const n = async (o, f) => { const c = tv(o); if (f) f(c); c.anda(15, o.parado ? 2 : 10); await tick(); assert.strictEqual(c.pedidos.length, 0, JSON.stringify(o)); };
  await n({ ini: 18 * 60 + 20 }); await n({ semTurma: true }); await n({ parado: true }); await n({}, c => { c.document.visibilityState = 'hidden'; }); const ls = loja(); ls.setItem('fisk_actas', '{"name":"Outro"}'); await n({ sessao: { name: 'Dir', master: true, token: 't' }, ls }); await n({ nome: 'Babies - BASIC' }); });
t('sem internet: vai para a fila, aparece no checklist da Minha aula e sobe com a dela', async () => { const ls = loja(), c = tv({ ls, cai: true }); c.anda(11, 6); await tick(); const m = aula({ ls, hoje: '2027-04-27' }); m.estado.turma += '\nSala 3'; const s = m.servidor; m.servidor = () => new TypeError('Failed to fetch'); m.projetoTurmaMonta(); await tick(); assert.ok(m.pj.marcas[O1]); m.servidor = s; m.filaDrena(false); await tick(); assert.ok(m.banco['#projeto|' + O1]); assert.strictEqual(m.filaLe().length, 0); });
t('Minha aula aberta em outra aba: a marca aparece na hora', async () => { const c = aula(); c.projetoTurmaMonta(); await tick(); c.ouvintes.storage({ key: 'th:projeto:dada', newValue: JSON.stringify({ escola: 'Escola A', turma: 'Turma Exemplo - 2ª 18h', item: O1, data: '2027-04-27' }) }); assert.ok(c.pj.marcas[O1]); });
(async () => { for (const [n, f] of L) { try { await f(); ok++; console.log('  ok  ' + n); } catch (e) { mal++; console.log('  FALHOU  ' + n + '\n     ' + e.stack.split('\n').slice(0, 4).join('\n')); } } console.log(ok + ' ok, ' + mal + ' falha(s)'); process.exit(mal ? 1 : 0); })();
