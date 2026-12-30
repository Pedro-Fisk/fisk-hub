/* AS NOVIDADES ABREM A TODOS EM 18/01/2027 (Pedro, 30/12/2026): a mesma data em todos os lugares, e cada página aberta como
 * professora na véspera (desenho antigo) e no dia (desenho novo, sem erro de JavaScript). Com dublês, nada vai à rede.
 *   node scripts/testes/novidades-18-janeiro.test.js     (PUPPETEER e CHROME, como no conversa-cartao-home) */
const fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '../..');
const PUP = process.env.PUPPETEER || path.resolve(RAIZ, '../auditoria-engajamento/scripts/node_modules/puppeteer-core');
const NAV = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find((x) => fs.existsSync(x));
const HUB = 'https://pedro-fisk.github.io/fisk-hub/', FOTOS = process.env.FOTOS || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
let falhas = 0; const t = (n, c, x) => { if (!c) falhas++; console.log((c ? '  ok  ' : '  ✗  ') + n + (c ? '' : ' → ' + JSON.stringify(x))); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms)), le = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const DATA = '2027-01-18T00:00:00-03:00';

const paginas = fs.readdirSync(RAIZ).filter((f) => f.endsWith('.html') && /classList\.add\('fk-novo'\)/.test(le(f)));
t('19 páginas ligam as novidades', paginas.length === 19, paginas);
t('todas com a data', paginas.every((f) => le(f).includes("Date.now() >= Date.parse('" + DATA + "') || (fkS &&")), paginas.filter((f) => !le(f).includes(DATA)));
t('a mesma data no kit e nas Conversações', le('assets/fisk-shared.js').includes("FISK_NOVIDADES_ABRE = Date.parse('" + DATA + "')") && le('assets/index.js').includes("CONV_ABRE_EM = Date.parse('" + DATA + "')"));
t('o Fisk Talks abre no mesmo dia', le('assets/projetos/fisk-talks-2027-1.js').includes("mostraDe: '" + DATA.slice(0, 10) + "'"));

(async () => {
  const nav = await require(PUP).launch({ executablePath: NAV, headless: 'new', args: ['--mute-audio', '--no-sandbox'] });
  const PROF = { name: 'NICOLE', token: 'falso', escolas: 'Caçapava' };
  async function abre(pagina, quando, foto) {
    const pg = await (await nav.createBrowserContext()).newPage(); pg.erros = []; pg.on('pageerror', (e) => pg.erros.push(e.message)); pg.on('dialog', (d) => d.dismiss());
    await pg.setViewport({ width: 1280, height: 900 }); await pg.setBypassServiceWorker(true); await pg.setRequestInterception(true);
    pg.on('request', (q) => {
      const u = q.url();
      if (u.startsWith(HUB)) {
        const f = path.join(RAIZ, decodeURIComponent(u.slice(HUB.length).split(/[?#]/)[0]) || 'index.html');
        return fs.existsSync(f) && fs.statSync(f).isFile() ? q.respond({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : q.respond({ status: 404, body: '' });
      }
      if (u.startsWith('https://script.google.com/')) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        return q.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(b.action === 'profCheck' ? { ok: true, prof: PROF } : { ok: true, itens: [] }) });
      }
      return u.startsWith('data:') ? q.continue() : q.abort();
    });
    await pg.evaluateOnNewDocument((s, a) => { const D = Date, d = a - D.now(), n = D.now.bind(D); D.now = () => n() + d; localStorage.setItem('fisk_prof', JSON.stringify(s)); }, PROF, quando);
    await pg.goto(HUB + pagina, { waitUntil: 'domcontentloaded' }); await espera(1500);
    const r = await pg.evaluate(() => { const v = (s) => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; }, i = document.getElementById('infvHome');
      return { novo: document.documentElement.classList.contains('fk-novo'), slides: v('#card-slides'), conv: v('a.card-conv'), buddy: v('.card-buddy-helper'), infv: !!i && !i.hidden }; });
    if (foto && FOTOS) await pg.screenshot({ path: path.join(FOTOS, foto) });
    r.erros = pg.erros; await pg.close(); return r;
  }
  try {
    const VESPERA = Date.parse('2027-01-17T23:58:00-03:00'), DIA = Date.parse('2027-01-18T08:00:00-03:00');
    for (let i = 0; i < paginas.length; i += 4) await Promise.all(paginas.slice(i, i + 4).map(async (p) => {
      const a = await abre(p, VESPERA, 'antes-' + p + '.png'), d = await abre(p, DIA, 'depois-' + p + '.png');
      const novos = d.erros.filter((e) => !a.erros.includes(e));
      t(p + ': antigo na véspera, novo no dia, sem erro que não existisse antes', !a.novo && d.novo && !novos.length, { a, d });
      if (p === 'index.html') {
        t('na véspera a professora não vê Slide Studio, Conversações, Buddy Helper nem o informativo', !a.slides && !a.conv && !a.buddy && !a.infv, a);
        t('no dia vê os quatro', d.slides && d.conv && d.buddy && d.infv, d);
      }
    }));
  } finally { await nav.close(); }
  console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
