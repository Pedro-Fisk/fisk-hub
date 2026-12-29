/* A QUARTA PRATELEIRA (19/12/2026): o Level Check do mês (grupo "Level Check" que o backend põe em toda semana do mês)
 * aparece embaixo de Work Talks, com o mês no título e o livro no cartão; não vira aba, não é a sugerida e não some
 * da contagem. Com dublês, como o conversa-criar.test.js.   node scripts/testes/conversa-levelcheck.test.js */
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
const lc = (id, livro, nivel) => ({ id, nome: 'Level Check 1 - ' + livro + ' (2027)', tipo: 'cm', niveis: [nivel], pronto: true, quando: 1, grupo: 'Level Check', levelCheck: { mes: '2027-02', livro } });
const semana = () => ({ ok: true, semana: { id: SEMANA, nome: 'Semana 4 - de 22 a 27 de fevereiro' }, semanas: [{ id: SEMANA, nome: 'Semana 4 - de 22 a 27 de fevereiro', atual: true }],
  idiomas: { English: [
    { id: 'principal0001', nome: 'Ac - Pets - Basic - Adultos', tipo: 'pdf', niveis: ['Basic', 'Adultos'], pronto: true, quando: 1 },
    { id: 'opcional00001', nome: 'Ac - Games - Basic - Adultos', tipo: 'pdf', niveis: ['Basic', 'Adultos'], pronto: true, quando: 1, grupo: 'Opcional' },
    lc('lcessentials1', 'Essentials 1', 'Basic'), lc('lcessentials2', 'Essentials 2', 'Basic'), lc('lcfluency2xxx', 'Fluency 2', 'Advanced')] } });

(async () => {
  const puppeteer = require(PUP);
  const nav = await puppeteer.launch({ executablePath: NAV, headless: 'new' });
  try {
    const pg = await nav.newPage();
    await pg.setRequestInterception(true);
    pg.on('request', (q) => {
      const u = q.url();
      if (u.startsWith('https://script.google.com/')) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        const r = b.action === 'conversaSemana' ? semana() : b.action === 'profCheck' ? { ok: true, prof: { name: 'NICOLE' }, direcao: false }
          : b.action === 'conversaLer' ? { ok: false, error: 'dublê' } : { ok: true, itens: [] };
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
      if (!localStorage.getItem('conv_vis')) localStorage.setItem('conv_vis', '{"modo":"compacto"}');   /* as prateleiras com um cartão por atividade; a visão por tema tem teste próprio (conversa-temas) */
      localStorage.setItem('fisk_prof', JSON.stringify({ name: 'NICOLE', token: 'tok-teste', escolas: ['Caçapava'] }));
      const d = new Date(), min = d.getHours() * 60 + d.getMinutes();
      const turma = { titulo: 'Business English (+18)', tituloInteiro: 'Business English (+18)', escola: 'Caçapava', h: { dias: [d.getDay()], ini: min - 5, fim: min + 60 },
        alunos: [{ nome: 'Ana Souza', book: 'Essentials 2', raf: '1' }] };
      localStorage.setItem('cal:turmas:' + fiskInfvNP('NICOLE'), JSON.stringify({ t: [turma] }));
    });
    await pg.goto(HUB + 'conversacao.html', { waitUntil: 'networkidle2' });
    await pg.waitForSelector('.prat-lc', { timeout: 20000 }).catch(() => {});
    const r = await pg.evaluate(() => {
      const p = document.querySelector('.prat-lc');
      const abas = [...document.querySelectorAll('[data-aba]')].map((b) => b.textContent);
      return { tem: !!p, tit: p ? p.querySelector('h3').textContent : '', cards: p ? [...p.querySelectorAll('.rec')].map((c) => c.textContent) : [],
        ultima: p && p === [...document.querySelectorAll('.prat-opc')].pop(), abas, sug: p ? !!p.querySelector('.rec.sug') : null,
        principal: [...document.querySelectorAll('[data-grade="semana"] > .grade .rec, [data-grade="semana"].grade .rec')].map((c) => c.getAttribute('data-rec')) };
    });
    t('a prateleira do Level Check existe, com o mês', r.tem && /Level Check do mês · Fevereiro/.test(r.tit), r.tit);
    t('os três cartões, com o livro', r.cards.length === 3 && r.cards.some((c) => /Essentials 1 · o mês todo/.test(c)), JSON.stringify(r.cards));
    t('é a última prateleira (embaixo da opcional)', r.ultima);
    t('não vira aba e entra na contagem da semana', r.abas.length === 2 && /· 5$/.test(r.abas[0]) && /Conversation Maker$/.test(r.abas[1]), JSON.stringify(r.abas));
    t('nenhum Level Check é o sugerido', r.sug === false);
    t('nenhum Level Check na prateleira principal', !r.principal.some((id) => /^lc/.test(id)), JSON.stringify(r.principal));
    if (process.env.FOTO) await pg.screenshot({ path: process.env.FOTO, fullPage: true });
  } finally { await nav.close(); }
  console.log((falhas ? '✗ ' : '✓ ') + ok + ' ok, ' + falhas + ' falha(s)'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
