/* A ABA DO CONVERSATION MAKER, AS PÍLULAS IGUAIS E O ESPANHOL (29/12/2026): a aba aparece sempre, até em semana vazia, e
 * abre o CM com hub=1; as pílulas têm a mesma largura no computador e no celular; o espanhol sai sem 🌍, "ESPAÑOL",
 * com Básico, Intermedio e Avanzado. Com dublês.   node scripts/testes/conversa-aba-maker.test.js */
const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '../..');
const PUP = process.env.PUPPETEER || path.resolve(RAIZ, '../auditoria-engajamento/scripts/node_modules/puppeteer-core');
const NAV = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find((x) => fs.existsSync(x));
const HUB = 'https://pedro-fisk.github.io/fisk-hub/';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

let ok = 0, falhas = 0;
const t = (n, c, x) => { if (c) { ok++; console.log('  ok  ' + n); } else { falhas++; console.log('  ✗  ' + n + (x ? ' → ' + x : '')); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const SEMANA = 'semana4fevx2027';
let vazia = false;
const cm = (id, nome, niveis) => ({ id, nome, tipo: 'pdf', niveis, pronto: true, quando: 1 });
const semana = () => ({ ok: true, semana: { id: SEMANA, nome: 'Semana 4 - de 22 a 27 de fevereiro' }, semanas: [{ id: SEMANA, nome: 'Semana 4 - de 22 a 27 de fevereiro', atual: true }],
  idiomas: vazia ? {} : { English: [cm('ingles0000001', 'Ac - Pets - Basic - Adultos', ['Basic', 'Adultos'])],
    'Español': [cm('espanhol00001', 'Mascotas - Básico', ['Basic']), cm('espanhol00002', 'Mascotas - Intermedio', ['Intermediate']), cm('espanhol00003', 'Mascotas - Avanzado', ['Advanced'])] } });
const minhas = [{ id: 'minha00000001', nome: 'Coffee', nivel: 'Basic', perfil: 'Adultos', quando: 1 }];

(async () => {
  const puppeteer = require(PUP);
  const nav = await puppeteer.launch({ executablePath: NAV, headless: 'new' });
  try {
    const pg = await nav.newPage();
    await pg.setBypassServiceWorker(true);   /* sem isto, a segunda abertura traz a página publicada, não esta cópia */
    await pg.setRequestInterception(true);
    pg.on('request', (q) => {
      const u = q.url();
      if (u.startsWith('https://script.google.com/')) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        const r = b.action === 'conversaSemana' ? semana() : b.action === 'profCheck' ? { ok: true, prof: { name: 'NICOLE' }, direcao: false }
          : b.action === 'conversaLer' ? { ok: false, error: 'dublê' } : b.action === 'cmMinhas' ? { ok: true, itens: minhas } : { ok: true, itens: [] };
        return q.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r) });
      }
      if (u.startsWith(HUB)) {
        const p = decodeURIComponent(new URL(u).pathname).replace(/^\/fisk-hub\//, '/');
        if (p === '/__vazio.html') return q.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!DOCTYPE html><html><body><script src="assets/fisk-shared.js"></script></body></html>' });
        const arq = path.join(RAIZ, p);
        if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) return q.respond({ status: 404, body: '' });
        return q.respond({ status: 200, contentType: MIME[path.extname(arq)] || 'application/octet-stream', body: fs.readFileSync(arq) });
      }
      return q.continue();
    });
    await pg.setViewport({ width: 1366, height: 1100 });
    await pg.goto(HUB + '__vazio.html', { waitUntil: 'networkidle2' });
    await pg.evaluate(() => {
      localStorage.setItem('fisk_prof', JSON.stringify({ name: 'NICOLE', token: 'tok-teste', escolas: ['Caçapava'] }));
      const d = new Date(), min = d.getHours() * 60 + d.getMinutes();
      const turma = { titulo: 'Business English (+18)', tituloInteiro: 'Business English (+18)', escola: 'Caçapava', h: { dias: [d.getDay()], ini: min - 5, fim: min + 60 },
        alunos: [{ nome: 'Ana Souza', book: 'Essentials 2', raf: '1' }] };
      localStorage.setItem('cal:turmas:' + fiskInfvNP('NICOLE'), JSON.stringify({ t: [turma] }));
    });
    await pg.goto(HUB + 'conversacao.html', { waitUntil: 'networkidle2' });
    const abas = () => pg.evaluate(() => [...document.querySelectorAll('[data-aba]')].map((b) => ({ k: b.dataset.aba, tx: b.textContent, w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height), corta: b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight + 2 })));
    const iguais = (l) => l.length > 2 && l.every((x) => Math.abs(x.w - l[0].w) <= 1 && Math.abs(x.h - l[0].h) <= 1 && !x.corta);
    await pg.waitForFunction(() => document.querySelectorAll('[data-aba]').length > 2, { timeout: 20000 }).catch(() => {});
    let a = await abas();
    t('a aba do Conversation Maker vem logo depois da semana, sem contagem', /Conversation Maker$/.test((a[1] || {}).tx || ''), JSON.stringify(a));
    t('pílulas da mesma largura no computador', iguais(a), JSON.stringify(a));
    const es = await pg.evaluate(() => [...document.querySelectorAll('[data-rec^="espanhol"]')].map((c) => c.innerText));
    t('espanhol: três cartões com a palavra em espanhol e sem 🌍', es.length === 3 && es.every((x) => /ESPAÑOL/i.test(x) && !/🌍|Spanish|Espanhol/i.test(x)), JSON.stringify(es));
    t('espanhol: Básico, Intermedio e Avanzado', ['Básico', 'Intermedio', 'Avanzado'].every((n, i) => new RegExp(n, 'i').test((es[i] || '').replace(/Mascotas.*/, ''))), JSON.stringify(es));
    await pg.evaluate(() => [...document.querySelectorAll('[data-aba]')][1].click());
    t('o painel aparece, com o botão', await pg.evaluate(() => !!document.querySelector('[data-grade]:not([hidden]) [data-criar="cm-livre"]')));
    await pg.evaluate(() => document.querySelector('[data-grade]:not([hidden]) [data-criar="cm-livre"]').click()); await espera(300);
    const src = await pg.evaluate(() => { const f = document.querySelector('iframe[src*="novo.html"]'); return f ? f.getAttribute('src') : ''; });
    t('abre o CM com hub=1, sem semana, e o token só no fragmento', /[?&]hub=1/.test(src) && !/[?&]semana=/.test(src) && !/tok-teste/.test(src.split('#')[0]), src);
    await pg.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await espera(1500);   /* o puppeteer recarrega sozinho ao virar celular */
    await pg.goto(HUB + 'conversacao.html', { waitUntil: 'networkidle2' }); await pg.waitForFunction(() => document.querySelectorAll('[data-aba]').length > 2, { timeout: 20000 }).catch(() => {});
    a = await abas(); t('pílulas iguais e sem corte no celular', iguais(a), JSON.stringify(a));
    t('celular sem rolagem de lado', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    vazia = true; await pg.evaluate(() => Object.keys(localStorage).filter((k) => /^conv:/.test(k)).forEach((k) => localStorage.removeItem(k)));
    await pg.reload({ waitUntil: 'networkidle2' }); await espera(500); a = await abas();
    t('semana vazia: a aba continua lá', a.some((x) => /Conversation Maker/.test(x.tx)), JSON.stringify(a));
    if (process.env.FOTO) await pg.screenshot({ path: process.env.FOTO, fullPage: true });
  } finally { await nav.close(); }
  console.log((falhas ? '✗ ' : '✓ ') + ok + ' ok, ' + falhas + ' falha(s)'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
