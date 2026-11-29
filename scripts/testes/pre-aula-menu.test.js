const fs = require('fs'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(process.argv[2] || require('path').join(__dirname, '../../assets/fisk-pre-aula.js'), 'utf8');
function cenario(sess, guardado, opts) {
  opts = opts || {};
  const store = Object.assign({}, guardado), pedidos = [];
  const ls = { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  Object.defineProperty(ls, 'keys', { value: () => Object.keys(store) });
  const ctx = { window: {}, localStorage: new Proxy(ls, { ownKeys: () => Object.keys(store), getOwnPropertyDescriptor: (t, k) => ({ enumerable: true, configurable: true, value: store[k] }) }),
    FISK_HUB_EP: 'https://x/exec', setTimeout: (f) => 0, setInterval: () => 0, console, Date, JSON, Promise, Object, String, Array, Math, encodeURIComponent,
    fetch: (u) => { const q = Object.fromEntries(new URL(u).searchParams); pedidos.push(q);
      if (opts.falha) return Promise.resolve({ json: () => ({ erro: 'card lento' }) });
      const r = q.fn === 'escolas' ? { escolas: ['FISK CAÇAPAVA', 'FISK TAUBATÉ'] } : q.fn === 'profs' ? { profs: ['Ana Lima', 'Carla Souza', 'Carla'] } : { turmas: [{ linhaTitulo: 7, titulo: 'TEENS 2 - 2ª 14h' }] };
      return Promise.resolve({ json: () => r }); } };
  ctx.window = ctx; ctx.localStorage.setItem('fisk_prof', JSON.stringify(sess));
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { menu: ctx.FiskPreAula.menu, store, pedidos };
}
const tick = () => new Promise(r => setImmediate(r));
(async () => {
  // 1. professora sem nada guardado: lê as três listas, na escola dela, com o nome dela
  let c = cenario({ name: 'Carla Souza', token: 'T1', escolas: 'CAÇAPAVA' });
  c.menu(); for (let i = 0; i < 10; i++) await tick();
  assert.deepStrictEqual(c.pedidos.map(p => p.fn), ['escolas', 'profs', 'turmas']);
  assert.strictEqual(c.pedidos[2].prof, 'Carla Souza'); assert.strictEqual(c.pedidos[2].escola, 'FISK CAÇAPAVA'); assert.strictEqual(c.pedidos[0].token, 'T1');
  const t = JSON.parse(c.store['th:lista:turmas:FISK CAÇAPAVA|Carla Souza']); assert.ok(t.t > 0 && t.v[0].linhaTitulo === 7);
  assert.ok(JSON.parse(c.store['th:lista:profs:FISK CAÇAPAVA']).v.length === 3 && JSON.parse(c.store['th:lista:escolas']).v.length === 2);
  // 2. segunda chamada com o mesmo token não pede nada
  const n = c.pedidos.length; c.menu(); for (let i = 0; i < 5; i++) await tick(); assert.strictEqual(c.pedidos.length, n);
  console.log('ok 1-2: sem guardado lê escolas → profs → turmas, grava no formato {t,v}; uma passada por token');
  // 3. tudo fresco: nenhum pedido
  const agora = Date.now(), g = { 'th:lista:escolas': JSON.stringify({ t: agora, v: ['FISK CAÇAPAVA'] }), 'th:lista:profs:FISK CAÇAPAVA': JSON.stringify({ t: agora, v: ['Carla Souza'] }), 'th:lista:turmas:FISK CAÇAPAVA|Carla Souza': JSON.stringify({ t: agora, v: [{ linhaTitulo: 1 }] }) };
  c = cenario({ name: 'Carla Souza', token: 'T2', escolas: ['CAÇAPAVA'] }, g); c.menu(); for (let i = 0; i < 10; i++) await tick();
  assert.strictEqual(c.pedidos.length, 0); console.log('ok 3: listas frescas não são relidas');
  // 4. turmas vencida (2 h): só ela é relida
  g['th:lista:turmas:FISK CAÇAPAVA|Carla Souza'] = JSON.stringify({ t: agora - 2 * 3600000, v: [{ linhaTitulo: 1 }] });
  c = cenario({ name: 'Carla Souza', token: 'T3', escolas: 'CAÇAPAVA' }, g); c.menu(); for (let i = 0; i < 10; i++) await tick();
  assert.deepStrictEqual(c.pedidos.map(p => p.fn), ['turmas']); console.log('ok 4: só a lista vencida volta ao card');
  // 5. professor nas duas escolas: as duas
  c = cenario({ name: 'Carla Souza', token: 'T4', escolas: 'CAÇAPAVA, TAUBATÉ' }); c.menu(); for (let i = 0; i < 20; i++) await tick();
  assert.deepStrictEqual(c.pedidos.map(p => p.fn + ':' + (p.escola || '')), ['escolas:', 'profs:FISK CAÇAPAVA', 'turmas:FISK CAÇAPAVA', 'profs:FISK TAUBATÉ', 'turmas:FISK TAUBATÉ']);
  console.log('ok 5: duas escolas, uma de cada vez');
  // 6. direção sem "ver como": nada; viewingAs: nada; direção vendo como Ana: menu da Ana
  c = cenario({ name: 'Pedro', token: 'T5', master: true }); c.menu(); await tick(); assert.strictEqual(c.pedidos.length, 0);
  c = cenario({ name: 'Ana Lima', token: 'T6', viewingAs: 'x' }); c.menu(); await tick(); assert.strictEqual(c.pedidos.length, 0);
  c = cenario({ name: 'Pedro', token: 'T7', master: true, escolas: 'CAÇAPAVA' }, { fisk_actas: JSON.stringify({ name: 'Ana Lima' }) }); c.menu(); for (let i = 0; i < 10; i++) await tick();
  assert.strictEqual(c.pedidos[2] && c.pedidos[2].prof, 'Ana Lima'); console.log('ok 6: direção só com "ver como", no nome de quem ela vê');
  // 7. card com erro: nada é gravado e a próxima passada tenta de novo
  c = cenario({ name: 'Carla Souza', token: 'T8', escolas: 'CAÇAPAVA' }, {}, { falha: true }); c.menu(); for (let i = 0; i < 5; i++) await tick();
  assert.ok(!Object.keys(c.store).some(k => k.indexOf('th:lista:') === 0)); c.menu(); for (let i = 0; i < 5; i++) await tick();
  assert.strictEqual(c.pedidos.length, 2); console.log('ok 7: erro do card não grava lixo e tenta de novo');
})().catch(e => { console.error('FALHOU', e); process.exit(1); });
