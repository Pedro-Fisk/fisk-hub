/* UM CARTÃO POR TEMA (29/12/2026): a visão principal das conversações, no lugar dos blocos grandes. Confere o agrupamento,
 * a moldura de cada prateleira, os óculos da realidade aumentada, o menu com três visões e o sinal único de offline
 * (que tem de sobreviver a um redesenho e só ficar verde com os vídeos guardados). Com dublês.
 *   node scripts/testes/conversa-temas.test.js */
const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '../..');
const PUP = process.env.PUPPETEER || path.resolve(RAIZ, '../auditoria-engajamento/scripts/node_modules/puppeteer-core');
const NAV = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find((x) => fs.existsSync(x));
const HUB = 'https://pedro-fisk.github.io/fisk-hub/';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
let ok = 0, falhas = 0;
const t = (n, c, x) => { if (c) { ok++; console.log('  ok  ' + n); } else { falhas++; console.log('  ✗  ' + n + ' → ' + JSON.stringify(x)); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const NIV = [['Advanced', 'Jovens'], ['Basic', 'Adultos'], ['Basic', 'Jovens'], ['Intermediate', 'Jovens'], ['Teens', 'Pré-adolescentes']];
const lote = (pre, nome, grupo, n) => NIV.slice(0, n || 5).map((v, i) => ({ id: pre + 'xxxxxxxx' + i, nome: nome + ' (2027) - ' + v.join(' - '), tipo: 'cm', niveis: i === 4 ? ['Teens'] : v, pronto: true, quando: 1, grupo: grupo }));
const esp = (pre, nome, grupo) => ['Advanced', 'Basic'].map((n, i) => ({ id: pre + 'xxxxxxxx' + i, nome: nome + ' (2027) - Español - ' + (i ? 'Básico' : 'Avanzado') + ' - Jóvenes', tipo: 'cm', niveis: [n, 'Jovens'], pronto: true, quando: 1, grupo: grupo }));
const SEM = { id: 'semana1fevx2027', nome: 'Semana 1 - de 30 de janeiro a 06 de fevereiro' };
const EN = [...lote('val', "Valentine's Day 12 - Friendship", ''), ...lote('hpo', 'Movies & Series - Harry Potter - The Letter', 'Opcional'), ...lote('wtk', 'Work Talks 01 - First Day at Work', 'Adultos', 3),
  { id: 'lchxxxxxxxx1', nome: 'Level Check - Essentials 1 (2027)', tipo: 'cm', niveis: ['Basic'], pronto: true, quando: 1, grupo: 'Level Check', levelCheck: { mes: '2027-02', livro: 'Essentials 1' } }];
const ES = esp('sva', 'San Valentín - Amistad', '');
/* a atividade de mentira: a de Valentine Basic Jovens tem QR de realidade aumentada; a do Harry Potter Teens pede um vídeo */
const licao = (id) => ({ lesson: { coverTitle: 'Capa ' + id, coverLevel: 'Basic', topic: 'x', slides: [], ar: id === 'valxxxxxxxx2' ? { qr: 'data:,' } : null, video: id === 'hpoxxxxxxxx4' ? { drive: 'videoA', offline: true } : null }, design: {} });

(async () => {
  const nav = await require(PUP).launch({ executablePath: NAV, headless: 'new', args: ['--mute-audio'] });
  let videoOk = false, demora = 0;
  const abre = async (vis, tela) => {
    const pg = await (await nav.createBrowserContext()).newPage(); pg.erros = []; pg.on('pageerror', (e) => pg.erros.push(e.message));
    await pg.setBypassServiceWorker(true); await pg.setRequestInterception(true);
    pg.on('request', async (q) => {
      const u = q.url();
      if (u.startsWith('https://script.google.com/')) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        if (b.action === 'conversaLer' && demora) await espera(demora);
        const r = b.action === 'conversaSemana' ? { ok: true, semana: SEM, semanas: [Object.assign({ atual: true }, SEM)], idiomas: { English: EN, 'Español': ES } } : b.action === 'profCheck' ? { ok: true, prof: { name: 'NICOLE' } }
          : b.action === 'conversaLer' ? { ok: true, dados: Buffer.from(JSON.stringify(licao(b.id))).toString('base64') } : b.action === 'conversaVideo' ? (videoOk ? { ok: true, dados: 'AAAA', partes: 1, total: 3, mime: 'video/mp4' } : { ok: false, error: 'dublê' }) : { ok: true, itens: [] };
        return q.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r) });
      }
      if (u.startsWith(HUB)) {
        const p = decodeURIComponent(new URL(u).pathname).replace(/^\/fisk-hub\//, '/'), arq = path.join(RAIZ, p);
        if (p === '/__vazio.html') return q.respond({ status: 200, contentType: 'text/html', body: '<html></html>' });
        if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) return q.respond({ status: 404, body: '' });
        return q.respond({ status: 200, contentType: MIME[path.extname(arq)] || 'application/octet-stream', body: fs.readFileSync(arq) });
      }
      return q.continue();
    });
    await pg.setViewport(tela || { width: 1366, height: 1100 });
    await pg.goto(HUB + '__vazio.html');
    await pg.evaluate((v) => { localStorage.setItem('fisk_prof', JSON.stringify({ name: 'NICOLE', token: 'tok-teste', escolas: ['Caçapava'] })); if (v) localStorage.setItem('conv_vis', JSON.stringify({ modo: v })); }, vis || '');
    await pg.goto(HUB + 'conversacao.html', { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('.tm, .rec', { timeout: 20000 }).catch(() => {});
    return pg;
  };
  const botao = (pg) => pg.evaluate(() => { const b = document.getElementById('bOff'); return { c: b.className, t: b.innerText, d: b.disabled }; });
  const pronto = async (pg) => { for (let i = 0; i < 150; i++) { if (!(await botao(pg)).d) return; await espera(200); } };
  try {
    const pg = await abre();
    const l = await pg.evaluate(() => [...document.querySelectorAll('.tm')].map((c) => c.querySelector('h4').firstChild.textContent.trim() + '/' + c.querySelector('.tm-mold b').textContent + '/' + c.querySelectorAll('.nv').length));
    t('um cartão por tema, com o espanhol junto e a palavra da moldura', l.join() === "Valentine's Day/Principal/7,Harry Potter/Opcional/5,First Day at Work/Trabalho/3,Level Check/Mini avaliação/1", l);
    await pg.evaluate(async () => { for (let y = 0; y < 4000; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 200)); } scrollTo(0, 0); }); await espera(1500);
    const ar = await pg.evaluate(() => [...document.querySelectorAll('.tm')].map((c) => +!c.querySelector('.tm-ar').hidden + '' + c.querySelectorAll('.nv-ar:not([hidden])').length).join());
    t('óculos só na capa e no nível que têm realidade aumentada', ar === '11,00,00,00', ar);
    t('nenhum sinal de offline por atividade', await pg.evaluate(() => !document.querySelector('.tm [data-off]')));
    await pg.click('#bVis'); const m = await pg.evaluate(() => [...document.querySelectorAll('[data-vismodo]')].map((x) => x.dataset.vismodo + (x.classList.contains('on') ? '*' : '')).join());
    t('três visões, com a por tema escolhida', m === 'tema*,compacto,lista', m); await pg.keyboard.press('Escape');
    await pg.close();   /* uma página por vez: as capas são animadas e pesam */
    const velho = await abre('blocos'); t('quem usava os blocos grandes vê os temas', await velho.evaluate(() => document.querySelectorAll('.tm').length) === 4);
    await velho.close(); const comp = await abre('compacto'); t('blocos compactos continuam', await comp.evaluate(() => document.querySelectorAll('.rec').length >= 16 && !document.querySelector('.tm')));

    await comp.close();

    /* offline: a barra sobrevive ao redesenho; com um vídeo faltando não fica verde, nem depois de reabrir */
    const of = await abre(); demora = 1500; await of.evaluate(() => { document.getElementById('bOff').click(); }); await espera(400);
    const antes = await botao(of); await of.evaluate(() => { document.querySelector('[data-vismodo="lista"]').click(); }); await espera(200);
    const dep = await botao(of); t('a barra continua depois de a lista se redesenhar', /baixando/.test(antes.c) && /baixando/.test(dep.c) && dep.d, [antes, dep]);
    await pronto(of); const falta = await botao(of); t('faltou um vídeo: avisa e não fica verde', /nao/.test(falta.c) && /vídeo/.test(falta.t), falta);
    demora = 0; await of.reload({ waitUntil: 'domcontentloaded' }); await espera(1500); const reab = await botao(of); t('reaberta com o vídeo faltando: segue pedindo para baixar', /nao/.test(reab.c), reab);
    videoOk = true; await of.evaluate(() => { document.getElementById('bOff').click(); }); await espera(300); await pronto(of); const verde = await botao(of);
    t('com tudo guardado fica verde', /tira/.test(verde.c) && /Semana baixada/.test(verde.t), verde);
    await of.reload({ waitUntil: 'domcontentloaded' }); await espera(1500); const v2 = await botao(of); t('e continua verde ao reabrir', /tira/.test(v2.c), v2);

    await of.close(); const cel = await abre('', { width: 390, height: 844, isMobile: true, hasTouch: true });
    t('celular sem rolagem de lado', await cel.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0);
    const er = [pg, velho, comp, of, cel].map((x) => x.erros).flat(); t('sem erro de página', !er.length, er);
  } finally { await nav.close(); }
  console.log((falhas ? '✗ ' : '✓ ') + ok + ' ok, ' + falhas + ' falha(s)'); process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
