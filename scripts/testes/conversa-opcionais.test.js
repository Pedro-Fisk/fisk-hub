/* MAIS DE UMA OPCIONAL NA SEMANA (29/12/2026): a prateleira opcional ganha o nome de cada tema em cima dos seus cartões
 * quando um idioma tem dois temas ou mais; com uma opcional só, ou um filme por nível, nada muda. Com dublês.
 *   node scripts/testes/conversa-opcionais.test.js      REAL=<json id→arquivo .cmjson> e FOTO=<prefixo> para a prévia */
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
const SEMANA = 'semana1fevx2027';
const REAL = process.env.REAL ? JSON.parse(fs.readFileSync(process.env.REAL, 'utf8')) : {};
const NIV = [['Advanced', 'Jovens'], ['Basic', 'Adultos'], ['Basic', 'Jovens'], ['Intermediate', 'Jovens'], ['Teens', 'Pré-adolescentes']];
const lote = (pre, nome, grupo) => NIV.map((n, i) => ({ id: pre + 'xxxxxxxx' + i, nome: nome + ' (2027) - ' + n.join(' - '), tipo: 'cm', niveis: i === 4 ? ['Teens'] : n, pronto: true, quando: 1, grupo: grupo }));
const esp = (pre, nome, grupo) => ['Advanced', 'Basic'].map((n, i) => ({ id: pre + 'xxxxxxxx' + i, nome: nome + ' (2027) - Español - ' + (i ? 'Básico' : 'Avanzado') + ' - Jóvenes', tipo: 'cm', niveis: [n, 'Jovens'], pronto: true, quando: 1, grupo: grupo }));
const VAL = lote('val', "Valentine's Day 12 - Friendship", ''), CAR = lote('car', 'Carnival 08 - Party or Pause', 'Opcional'), HP = lote('hpo', 'Movies & Series - Harry Potter - The Letter', 'Opcional');
const SV = esp('sva', 'San Valentín - Amistad', ''), CV = esp('cvl', 'Carnaval', 'Opcional');
const FILMES = ['Inside Out 2', 'Wicked', 'The Wild Robot'].map((f, i) => ({ id: 'filmexxxxxx' + i, nome: 'Movies & Series - ' + f + ' (2027) - ' + NIV[i].join(' - '), tipo: 'cm', niveis: NIV[i], pronto: true, quando: 1, grupo: 'Opcional' }));
const MAKER = { id: 'makerxxxxxx1', nome: 'Conversation Maker', tipo: 'criar', niveis: [], pronto: true, quando: 1, grupo: 'Opcional' };
const semana = (en, es) => ({ ok: true, semana: { id: SEMANA, nome: 'Semana 1 - de 30 de janeiro a 06 de fevereiro' }, semanas: [{ id: SEMANA, nome: 'Semana 1 - de 30 de janeiro a 06 de fevereiro', atual: true }], idiomas: { English: en, 'Español': es } });

const ler = (id) => ({ ok: true, dados: fs.readFileSync(REAL[id]).toString('base64') });

(async () => {
  const puppeteer = require(PUP);
  const nav = await puppeteer.launch({ executablePath: NAV, headless: 'new', args: ['--mute-audio'] });
  const abre = async (en, es, dir, foto, tela) => {
    const pg = await (await nav.createBrowserContext()).newPage(), erros = []; pg.on('pageerror', (e) => erros.push(e.message));
    await pg.setRequestInterception(true);
    pg.on('request', (q) => {
      const u = q.url();
      if (u.startsWith('https://script.google.com/')) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        const r = b.action === 'conversaSemana' ? semana(en, es) : b.action === 'profCheck' ? { ok: true, prof: { name: 'NICOLE' }, direcao: dir }
          : b.action === 'conversaLer' ? (REAL[b.id] ? ler(b.id) : { ok: false, error: 'dublê' }) : { ok: true, itens: [] };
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
    await pg.setViewport(tela || { width: 1366, height: 1100 });
    await pg.goto(HUB + '__vazio.html', { waitUntil: 'networkidle2' });
    await pg.evaluate(() => {
      if (!localStorage.getItem('conv_vis')) localStorage.setItem('conv_vis', '{"modo":"compacto"}');   /* as prateleiras com um cartão por atividade; a visão por tema tem teste próprio (conversa-temas) */
      localStorage.setItem('fisk_prof', JSON.stringify({ name: 'NICOLE', token: 'tok-teste', escolas: ['Caçapava'] }));
      const d = new Date(), min = d.getHours() * 60 + d.getMinutes();
      const turma = { titulo: 'Business English (+18)', tituloInteiro: 'Business English (+18)', escola: 'Caçapava', h: { dias: [d.getDay()], ini: min - 5, fim: min + 60 },
        alunos: [{ nome: 'Joana Souza', book: 'Essentials 2', raf: '1' }] };
      localStorage.setItem('cal:turmas:' + fiskInfvNP('NICOLE'), JSON.stringify({ t: [turma] }));
    });
    await pg.goto(HUB + 'conversacao.html', { waitUntil: process.env.FOTO ? 'domcontentloaded' : 'networkidle2' });
    await pg.waitForSelector('.rec', { timeout: 20000 }).catch(() => {});
    const le = () => pg.evaluate(() => { const o = [...document.querySelectorAll('[data-grade="semana"] .prat-opc')].find((x) => x.querySelector('.prat-tema') || /opciona/i.test(x.querySelector('h3').textContent));
      return o ? [...o.querySelectorAll('.prat-tema, .rec')].map((x) => x.classList.contains('rec') ? x.dataset.rec.slice(0, 3) : '# ' + x.querySelector('span').textContent + ' ' + x.querySelector('small').textContent) : []; });
    return { pg, le, erros };
  };
  const seq = (r) => r.filter((x, i) => x !== r[i - 1]).join(' | ');
  const DUAS = '# Carnival 08 - Party or Pause 5 | car | # Movies & Series - Harry Potter - The Letter 5 | hpo | # Carnaval 2 | cvl';
  try {
    if (process.env.FOTO) {   /* só a prévia: REAL + FOTO, e CEL=1 para o celular */
      const c = await abre([...VAL, ...CAR, ...HP], [...SV, ...CV], false, '', process.env.CEL ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5 } : { width: 1366, height: 900 });
      for (let k = 0; k < 24; k++) { const f = await c.pg.evaluate((k) => { scrollTo(0, (k % 8) * innerHeight * .8); return document.querySelectorAll('.th .carrega').length; }, k); if (!f) break; await espera(1200); }
      await c.pg.evaluate(() => scrollTo(0, 0)); await espera(500);
      await c.pg.screenshot({ path: process.env.FOTO, fullPage: true }); return;
    }
    const casos = await Promise.all([
      abre([...VAL, ...CAR, ...HP], [...SV, ...CV], false), abre([...VAL, ...CAR], [...SV, ...CV], false), abre([...VAL, ...FILMES], SV, false),
      abre([...VAL, MAKER, ...CAR, ...HP], SV, false), abre([...VAL, ...CAR, ...HP], [...SV, ...CV], false, '', { width: 390, height: 844, isMobile: true, hasTouch: true }),
      abre([...VAL, ...CAR, ...HP], [...SV, ...CV], true)]);
    const r = await Promise.all(casos.map((c) => c.le()));
    t('duas opcionais: cada tema com o seu título, sem misturar', seq(r[0]) === DUAS, seq(r[0]));
    t('uma opcional só (com o par em espanhol): sem título, como antes', r[1].length === 7 && !r[1].some((x) => /^#/.test(x)), seq(r[1]));
    t('um filme por nível: sem título', r[2].length === 3 && !r[2].some((x) => /^#/.test(x)), seq(r[2]));
    t('o Conversation Maker vem antes, sem título', /^mak \| # Carnival/.test(seq(r[3])), seq(r[3]));
    t('no celular também', seq(r[4]) === DUAS, seq(r[4]));
    const pr = await casos[0].pg.evaluate(() => [...document.querySelectorAll('[data-grade="semana"] > .grade .rec')].map((x) => x.dataset.rec.slice(0, 3)).join());
    t('a principal continua só com Valentine e San Valentín', /^(val|sva)(,(val|sva)){6}$/.test(pr), pr);
    const lar = await casos[4].pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    t('celular sem rolagem de lado', lar <= 0, lar);
    /* a direção: títulos dentro da prateleira de soltar; arrastar um tema para a principal leva só o cartão */
    const d = casos[5].pg; t('direção: mesmos títulos', seq(r[5]) === DUAS, seq(r[5]));
    const mv = await d.evaluate(async () => {
      const a = document.querySelector('[data-prat="opcional"]'), p = document.querySelector('[data-prat="principal"]'); if (!a || !p) return 'sem prateleira de soltar';
      const c = a.querySelector('[data-rec^="hpo"]'), id = c.dataset.rec, dt = new DataTransfer(), ev = (n, e) => e.dispatchEvent(new DragEvent(n, { bubbles: true, cancelable: true, dataTransfer: dt }));
      ev('dragstart', c); await new Promise((q) => setTimeout(q, 50)); ev('dragover', p); ev('drop', p);
      const na = !!document.querySelector('[data-prat="principal"] [data-rec="' + id + '"]');
      return na + ' ' + [...document.querySelectorAll('[data-prat="opcional"] .prat-tema small')].map((x) => x.textContent).join();
    });
    t('direção: soltar na principal tira do tema e refaz a conta', mv === 'true 5,4,2', mv);
    /* compacto e lista: o título ocupa a linha inteira */
    const larg = await casos[3].pg.evaluate(() => ['v-compacto', 'v-lista'].map((m) => { const b = document.getElementById('corpo'); b.className = 'corpo ' + m; const h = document.querySelector('.prat-tema'), g = h.parentNode; const n = h.nextElementSibling; return Math.abs(h.offsetWidth - g.clientWidth) < 4 && n.getBoundingClientRect().top >= h.getBoundingClientRect().bottom - 1; }).join());
    t('compacto e lista: título na linha inteira, sem cobrir cartão', larg === 'true,true', larg);
    const sob = await Promise.all([0, 4].map((i) => casos[i].pg.evaluate(() => [...document.querySelectorAll('.prat-tema')].every((h) => h.nextElementSibling.getBoundingClientRect().top >= h.getBoundingClientRect().bottom - 1))));
    t('título não encosta no cartão de baixo', sob.every(Boolean), sob.join());
    const tit = await casos[1].pg.evaluate(() => [...document.querySelectorAll('.prat-opc h3')].map((x) => x.textContent).join());
    t('a prateleira se chama Atividades opcionais', /^✨ ?Atividades opcionais$/.test(tit.trim()), tit);
    t('sem erro de página', casos.every((c) => !c.erros.length), JSON.stringify(casos.map((c) => c.erros)));
  } finally { await nav.close(); }
  console.log((falhas ? '✗ ' : '✓ ') + ok + ' ok, ' + falhas + ' falha(s)'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
