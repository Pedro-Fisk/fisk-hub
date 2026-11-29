#!/usr/bin/env node
/* O ÍCONE DO TOPO DE CADA FERRAMENTA (Pedro, 29/11/2026: "coloca o ícone da mesma cor, fica mais fácil reconhecer").
   Lê os cards da home (index.html: o desenho dentro de .icon e a página do href) e a cor de cada um (style.css,
   .card-X { --accent }) e grava a tabela FISK_HERO_ICONES dentro do assets/fisk-shared.js (entre os marcadores HERO-ICONES), que a
   pendura no topo da página certa.
   A home é a fonte: mudou o ícone ou a cor de um card, rode de novo
       node scripts/hero-icones.js && node scripts/bump-version.js
   Páginas sem card próprio herdam o da família (APELIDOS). */
var fs = require('fs'), path = require('path');
var raiz = path.join(__dirname, '..');
var html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
var css = fs.readFileSync(path.join(raiz, 'style.css'), 'utf8') + '\n' + fs.readFileSync(path.join(raiz, 'assets/index.css'), 'utf8');   /* o index.css vem depois e vence */
var cor = {};
css.replace(/\.card-([a-z0-9-]+)\s*\{\s*--accent:\s*(#[0-9a-fA-F]{3,8})/g, function (_, c, v) { cor[c] = v; });
var out = {}, re = /<a\b([^>]*\bclass="card (card-[a-z0-9-]+)[^"]*"[^>]*)>([\s\S]*?)<\/a>/g, m;
while ((m = re.exec(html))) {
  var href = (m[1].match(/href="([^"#?]+)/) || [])[1] || '';
  if (!href || /^https?:/.test(href) || !/\.html$/.test(href)) continue;
  var svg = (m[3].match(/<div class="icon">\s*(<svg[\s\S]*?<\/svg>)/) || [])[1];
  var c = cor[m[2].slice(5)] || '#d81f26';   /* sem --accent, o card usa var(--red) */
  if (!svg || !c || out[href]) continue;
  out[href] = { cor: c, svg: svg.replace(/\s+/g, ' ').replace(/> </g, '><').trim() };
}
var APELIDOS = { 'tutoria.html': 'centro-de-estudos.html', 'answer-keys-livro.html': 'answer-keys.html', 'answer-keys-provas.html': 'answer-keys.html',
  'answer-keys-review.html': 'answer-keys.html' };
Object.keys(APELIDOS).forEach(function (k) { if (!out[k] && out[APELIDOS[k]]) out[k] = out[APELIDOS[k]]; });
var kit = path.join(raiz, 'assets/fisk-shared.js'), k = fs.readFileSync(kit, 'utf8');
var INI = '/* HERO-ICONES:INICIO */',
    FIM = '/* HERO-ICONES:FIM */';
var bloco = INI + '\n/* gerado por scripts/hero-icones.js a partir dos cards da home; não edite à mão */\nvar FISK_HERO_ICONES = ' + JSON.stringify(out) + ';\n' + FIM;
var a = k.indexOf(INI), b = k.indexOf(FIM);
if (a < 0 || b < 0) { console.error('marcadores HERO-ICONES não encontrados no fisk-shared.js'); process.exit(1); }
k = k.slice(0, a) + bloco + k.slice(b + FIM.length);
fs.writeFileSync(kit, k);
console.log(Object.keys(out).length + ' páginas com ícone: ' + Object.keys(out).join(', '));
