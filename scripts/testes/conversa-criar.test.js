/* A SEMANA DO "FAÇA VOCÊ MESMO" NA CONVERSAÇÃO (05/12/2026): o item 'criar' do backend vira o cartão "Criar com o
 * Conversation Maker", que abre o CM (cara nova) por cima da página, num iframe, com a semana, a turma e o token; quando
 * o CM avisa que salvou, a semana é buscada de novo e a atividade do professor aparece nela.
 * Tudo com dublês: a página é servida desta pasta no endereço real, o backend (script.google.com) responde daqui e o
 * CM é uma página de mentira que só registra o endereço e manda o aviso "salvo". Nenhuma IA é chamada.
 * Precisa de um Chromium (Chrome ou Edge do Mac, ou CHROME=) e do puppeteer-core (PUPPETEER=, ou o de
 * Projects/auditoria-engajamento/scripts).
 *   node scripts/testes/conversa-criar.test.js */
const fs = require('fs');
const path = require('path');
const RAIZ = path.resolve(__dirname, '../..');
const PUP = process.env.PUPPETEER || path.resolve(RAIZ, '../auditoria-engajamento/scripts/node_modules/puppeteer-core');
const NAV = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'].find((x) => fs.existsSync(x));
const HUB = 'https://pedro-fisk.github.io/fisk-hub/';
const CM = 'https://conversation-maker.vercel.app';
const SEMANA = 'semana3abrilx2027';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

let ok = 0, falhas = 0;
const t = (n, c, x) => { if (c) { ok++; console.log('  ok  ' + n); } else { falhas++; console.log('  ✗  ' + n + (x ? ' → ' + x : '')); } };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const marca = { id: 'marcacmcriar01', nome: 'Conversation Maker', tipo: 'criar', niveis: [], pronto: false, quando: null };
const pronta = { id: 'pdfdasemana001', nome: 'Ac - Travel - Basic', tipo: 'pdf', niveis: ['Basic'], pronto: true, quando: 1 };
const minha = { id: 'cmjsonnovo123', nome: 'My Dream Trip - Basic - Adultos', tipo: 'cm', niveis: ['Basic', 'Adultos'], quando: 2, pronto: true, origem: 'minha', criadaNaSemana: true };
let salvou = false;
const semana = () => ({ ok: true, semana: { id: SEMANA, nome: 'Semana 3 - de 17 a 23 de abril' }, semanas: [{ id: SEMANA, nome: 'Semana 3 - de 17 a 23 de abril', atual: true }],
  idiomas: { English: salvou ? [marca, pronta, minha] : [marca, pronta] } });

(async () => {
  const puppeteer = require(PUP);
  const nav = await puppeteer.launch({ executablePath: NAV, headless: 'new' });
  const chamadas = [];
  try {
    const pg = await nav.newPage();
    await pg.setRequestInterception(true);
    pg.on('request', (q) => {
      const u = q.url();
      if (u.startsWith('https://script.google.com/')) {
        let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch (e) {}
        chamadas.push(b.action);
        const r = b.action === 'conversaSemana' ? semana()
          : b.action === 'cmMinhas' ? { ok: true, itens: salvou ? [{ id: minha.id, nome: minha.nome, nivel: 'Basic', perfil: 'Adultos', quando: 2, semana: SEMANA }] : [] }
          : b.action === 'profCheck' ? { ok: true, prof: { name: 'NICOLE' }, direcao: false }
          : b.action === 'conversaLer' ? { ok: false, error: 'dublê' }
          : { ok: true, itens: [] };
        return q.respond({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(r) });
      }
      /* o CM de mentira: guarda o endereço que o Hub montou e avisa que salvou */
      if (u.startsWith(CM + '/')) {
        return q.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!DOCTYPE html><html><body><p id="cm">CM de mentira</p><script>' +
          'setTimeout(function(){ parent.postMessage({ fiskCm: "salvo", id: "cmjsonnovo123", semana: new URLSearchParams(location.search).get("semana"), nome: "My Dream Trip" }, "https://pedro-fisk.github.io"); }, 1200);' +
          '</script></body></html>' });
      }
      /* uma origem estranha tentando o mesmo aviso não pode valer */
      if (u.startsWith(HUB)) {
        const p = decodeURIComponent(new URL(u).pathname).replace(/^\/fisk-hub\//, '/');
        if (p === '/__vazio.html') return q.respond({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!DOCTYPE html><html><body><script src="assets/fisk-shared.js"></script></body></html>' });
        const arq = path.join(RAIZ, p);
        if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) return q.respond({ status: 404, body: '' });
        return q.respond({ status: 200, contentType: MIME[path.extname(arq)] || 'application/octet-stream', body: fs.readFileSync(arq) });
      }
      return q.continue();
    });
    await pg.setViewport({ width: 1366, height: 900 });

    /* a sessão do professor e uma turma de Basic adulto acontecendo agora (a grade da Minha semana) */
    await pg.goto(HUB + '__vazio.html', { waitUntil: 'networkidle2' });
    await pg.evaluate(() => {
      if (!localStorage.getItem('conv_vis')) localStorage.setItem('conv_vis', '{"modo":"compacto"}');   /* as prateleiras com um cartão por atividade; a visão por tema tem teste próprio (conversa-temas) */
      localStorage.setItem('fisk_prof', JSON.stringify({ name: 'NICOLE', token: 'tok-teste', escolas: ['Caçapava'] }));
      const d = new Date(), min = d.getHours() * 60 + d.getMinutes();
      const turma = { titulo: 'Business English (+18)', tituloInteiro: 'Business English (+18)', escola: 'Caçapava', h: { dias: [d.getDay()], ini: min - 5, fim: min + 60 },
        alunos: [{ nome: 'Ana Souza', book: 'Essentials 2', raf: '1' }, { nome: 'Bruno Lima', book: 'Essentials 2', raf: '2' }] };
      localStorage.setItem('cal:turmas:' + fiskInfvNP('NICOLE'), JSON.stringify({ t: [turma] }));
    });
    await pg.goto(HUB + 'conversacao.html', { waitUntil: 'networkidle2' });
    await pg.waitForSelector('.rec.criar', { timeout: 20000 }).catch(() => {});
    const cartao = await pg.evaluate(() => {
      const c = document.querySelector('.rec.criar'); if (!c) return null;
      const grade = c.closest('.grade'), primeiro = grade && grade.querySelector('.rec');
      return { texto: c.textContent, primeiro: primeiro === c, botao: !!c.querySelector('button[data-criar]'), semComecar: !c.querySelector('[data-abre]') };
    });
    t('o item "criar" vira o cartão Criar com o Conversation Maker', !!cartao && /Criar com o Conversation Maker/.test(cartao.texto) && cartao.botao, cartao && cartao.texto);
    t('ele vem primeiro na prateleira e não tem "Começar"', cartao && cartao.primeiro && cartao.semComecar);

    await pg.click('.rec.criar button[data-criar]');
    await espera(800);
    const ov = await pg.evaluate(() => { const f = document.getElementById('cmFrame'), cx = document.getElementById('cmCriar'); return { visivel: !!cx && !cx.hidden && getComputedStyle(cx).display !== 'none', src: f ? f.src : '' }; });
    const url = new URL(ov.src || 'about:blank');
    t('abre o CM por cima da página, num iframe', ov.visivel && url.origin === CM && url.pathname === '/novo.html', ov.src);
    t('com a semana', url.searchParams.get('semana') === SEMANA);
    t('com a turma da hora: inglês, Basic, Adultos', url.searchParams.get('lingua') === 'en' && url.searchParams.get('nivel') === 'basic' && url.searchParams.get('faixa') === 'adults', url.search);
    t('com o nome da semana e o token no fragmento (não vai a servidor)', /Semana 3/.test(url.searchParams.get('semnome') || '') && url.hash === '#proftok=tok-teste', url.hash);

    /* o CM avisa que salvou: a semana é buscada de novo e a atividade aparece nela */
    const antes = chamadas.filter((a) => a === 'conversaSemana').length;
    salvou = true;
    await espera(3500);
    const depois = chamadas.filter((a) => a === 'conversaSemana').length;
    const msg = await pg.evaluate(() => (document.getElementById('cmMsg') || {}).textContent || '');
    t('o aviso do CM busca a semana de novo', depois > antes, antes + ' → ' + depois);
    t('a barra mostra que salvou', /My Dream Trip/.test(msg), msg);
    await pg.click('#cmVolta');
    await espera(800);
    const lista = await pg.evaluate(() => ({ fechado: document.getElementById('cmCriar').hidden, frame: document.getElementById('cmFrame').src,
      minha: [...document.querySelectorAll('.rec')].filter((r) => /My Dream Trip/.test(r.textContent)).map((r) => r.textContent) }));
    t('voltar fecha o CM (e solta o iframe)', lista.fechado && lista.frame === 'about:blank');
    t('a atividade criada aparece na semana, marcada "Criada por você"', lista.minha.some((x) => /Criada por você/.test(x)), JSON.stringify(lista.minha));

    /* um aviso de outra origem é ignorado */
    const n0 = chamadas.filter((a) => a === 'conversaSemana').length;
    await pg.evaluate(() => window.postMessage({ fiskCm: 'salvo', id: 'x', nome: 'Falsa' }, '*'));
    await espera(1200);
    t('aviso de outra origem não faz nada', chamadas.filter((a) => a === 'conversaSemana').length === n0);
    if (process.env.FOTO) await pg.screenshot({ path: process.env.FOTO });
  } finally { await nav.close(); }
  console.log('\n' + ok + ' ok, ' + falhas + ' falha(s)');
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
