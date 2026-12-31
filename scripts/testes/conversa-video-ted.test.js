/* O clique no vídeo do TED dentro de um PDF da conversação (conversacao.html): onde vale, onde não vale.
 *   node scripts/testes/conversa-video-ted.test.js */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.resolve(__dirname, '../../conversacao.html'), 'utf8');
const ini = html.indexOf('  var VIDEO_FOLGA'), fim = html.indexOf('  function videoDoClique');
assert(ini > 0 && fim > ini);
const { pdfVideos, videoNoPonto } = new Function(html.slice(ini, fim) + '; return { pdfVideos: pdfVideos, videoNoPonto: videoNoPonto };')();
let n = 0; const ok = (s) => { n++; console.log('  ✓ ' + s); };
const v1 = { width: 960, height: 540, convertToViewportRectangle: (r) => [r[0], 540 - r[1], r[2], 540 - r[3]] };
const TED = 'https://www.ted.com/talks/terry_moore_how_to_tie_your_shoes';
const link = (url, rect) => ({ subtype: 'Link', url, rect });
const vs = pdfVideos([link(TED, [243, 245, 387, 389]), link('https://fisk.com.br/', [0, 0, 960, 540]), link('http://www.ted.com/x', [0, 0, 960, 540]),
  link('https://ted.com.exemplo.com/', [0, 0, 960, 540]), link('javascript:alert(1)', [0, 0, 960, 540]), { subtype: 'Widget', url: TED, rect: [0, 0, 960, 540] }, link(undefined, [0, 0, 1, 1])], v1);
assert(vs.length === 1 && vs[0].url === TED); ok('só os links https do ted.com');
const tela = { left: 0, top: 0, width: 1920, height: 1080 }, em = (x, y, c) => videoNoPonto(vs, x, y, c || tela, 1920, 1080);
assert.strictEqual(em(630, 446).url, TED); ok('no botão vermelho: abre');
assert.strictEqual(em(630, 650).url, TED); ok('no "Click to open the video": abre');
assert(!em(1500, 300) && !em(100, 446) && !em(630, 900)); ok('fora dele: continua passando o slide');
const alta = { left: 100, top: 0, width: 960, height: 1080 };   /* tela em pé: faixa preta em cima e embaixo (270 px) */
assert(em(100 + 315, 270 + 223, alta) && !em(100 + 315, 100, alta)); ok('com faixa preta em volta do slide, o ponto continua certo');
assert(!videoNoPonto(undefined, 1, 1, tela, 1920, 1080) && !videoNoPonto(vs, 630, 446, tela, 0, 0)); ok('página sem link ou ainda sem desenho: nada');
assert(/videoDoClique\(e\); if \(vd\) \{ window\.open\(vd\.url, '_blank', 'noopener'\); return; \} \(e\.clientX/.test(html)); ok('o clique no vídeo vem antes do passar de slide');
console.log('conversa-video-ted: ' + n + ' ok');
