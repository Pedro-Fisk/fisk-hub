/* O CARTÃO DA CONVERSAÇÃO NA HOME (29/12/2026): até 18/01/2027 direção e CONV_LIBERADOS veem, os outros
 * professores não; de 18/01 em diante (CONV_ABRE_EM) todo professor vê, nas duas escolas; o informativo
 * abre no mesmo dia, com as novidades; trocar de conta sem recarregar decide de novo. Com dublês.
 *   node scripts/testes/conversa-cartao-home.test.js */
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '../..');
const PUP = process.env.PUPPETEER || path.resolve(RAIZ, '../auditoria-engajamento/scripts/node_modules/puppeteer-core');
const NAV = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find((x) => fs.existsSync(x));
const HUB = 'https://pedro-fisk.github.io/fisk-hub/';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
let falhas = 0; const t = (n, c, x) => { if (!c) falhas++; console.log((c ? '  ok  ' : '  ✗  ') + n + (c ? '' : ' → ' + JSON.stringify(x))); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const nav = await require(PUP).launch({ executablePath: NAV, headless: 'new', args: ['--mute-audio'] });
  try {
    const abre = async (sessao, agora) => {
      const pg = await (await nav.createBrowserContext()).newPage(); pg.erros = []; pg.pedidos = []; pg.on('pageerror', (e) => pg.erros.push(e.message));
      await pg.setBypassServiceWorker(true); await pg.setRequestInterception(true);
      pg.on('request', (q) => {
        const u = q.url();
        if (u.startsWith(HUB)) {
          const f = path.join(RAIZ, decodeURIComponent(u.slice(HUB.length).split(/[?#]/)[0]) || 'index.html');
          return fs.existsSync(f) && fs.statSync(f).isFile() ? q.respond({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : q.respond({ status: 404, body: '' });
        }
        if (u.startsWith('https://script.google.com/')) {
          let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {} pg.pedidos.push(b);
          return q.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b.action === 'profCheck' ? { ok: true, prof: sessao } : { ok: true, itens: [] }) });
        }
        return u.startsWith('data:') ? q.continue() : q.abort();
      });
      await pg.evaluateOnNewDocument((s, a) => {
        if (a) { const D = Date, d = a - D.now(); D.now = ((n) => () => n() + d)(D.now.bind(D)); }
        if (s) localStorage.setItem('fisk_prof', JSON.stringify(s)); else localStorage.removeItem('fisk_prof');
      }, sessao, agora || 0);
      await pg.goto(HUB + 'index.html', { waitUntil: 'domcontentloaded' }); await espera(1200); return pg;
    };
    const ve = (pg) => pg.evaluate(() => { const c = document.querySelector('a.card-conv'), i = document.getElementById('infvHome'); return { conv: c.style.display !== 'none', href: c.getAttribute('href'), infv: !!i && !i.hidden }; });
    const P = (name) => ({ name, token: 'falso', escolas: 'Taubaté' }), FEV = 'conversacao.html?mes=2027-02', ANTES = Date.parse('2026-12-29T15:00:00-03:00'), DEPOIS = Date.parse('2027-02-10T15:00:00-03:00');
    let pg = await abre(P('LEONARDO'), ANTES), r = await ve(pg);
    t('Leonardo vê o cartão, aberto em fevereiro', r.conv && r.href === FEV, r); t('Leonardo não vê o informativo', !r.infv, r); t('sem erros na home', !pg.erros.length, pg.erros);
    r = await pg.evaluate((s) => { localStorage.setItem('fisk_prof', JSON.stringify(s)); window.fiskConvCard(); return document.querySelector('a.card-conv').style.display; }, P('NICOLE')); t('trocou para outra professora sem recarregar: some', r === 'none', r);
    r = await ve(await abre(P('LEONARDO'), DEPOIS)); t('com as aulas de 2027, abre na semana de hoje', r.conv && r.href === 'conversacao.html', r);
    for (const n of ['NICOLE', 'LEONARDO DIAS SILVA', 'ALEX']) { r = await ve(await abre(P(n), ANTES)); t(n + ' não vê', !r.conv && !r.infv, r); }
    r = await ve(await abre(null, ANTES)); t('sem login não vê', !r.conv, r);
    /* a abertura a todos, em 18/01/2027 à meia-noite de Brasília */
    const NA_VESPERA = Date.parse('2027-01-17T23:58:00-03:00'), NO_DIA = Date.parse('2027-01-18T00:00:05-03:00'), AULAS = Date.parse('2027-01-27T00:00:05-03:00');
    r = await ve(await abre(P('NICOLE'), NA_VESPERA)); t('17/01 23h58: professora ainda não vê', !r.conv, r);
    for (const e of ['Taubaté', 'Caçapava']) { pg = await abre(Object.assign(P('NICOLE'), { escolas: e }), NO_DIA); r = await ve(pg); t('18/01: professora de ' + e + ' vê, aberto em fevereiro, com o informativo', r.conv && r.href === FEV && r.infv && !pg.erros.length, [r, pg.erros]); }
    r = await ve(await abre(P('NICOLE'), AULAS)); t('27/01: abre na semana de hoje', r.conv && r.href === 'conversacao.html', r);
    r = await ve(await abre(null, NO_DIA)); t('18/01 sem login: não vê', !r.conv, r);
    r = await ve(await abre(Object.assign(P('PEDRO (DIREÇÃO)'), { master: true }), ANTES)); t('a direção continua vendo, com o informativo', r.conv && r.infv && r.href === 'conversacao.html', r);
    pg = await abre(P('LEONARDO'), ANTES); pg.pedidos.length = 0; await pg.goto(HUB + FEV, { waitUntil: 'domcontentloaded' }); await espera(1500);
    const c = pg.pedidos.find((b) => b.action === 'conversaSemana'); t('a página do Leonardo pede fevereiro de 2027', c && c.mes === '2027-02', c); t('sem erros na página', !pg.erros.length, pg.erros);
  } finally { await nav.close(); }
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
