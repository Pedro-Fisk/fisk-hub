/* Gera assets/wrapped/titulos.js: o título (e o artista) de cada filme e música do Portal, pelo id que o backend
   devolve no Wrapped do professor ('mp:<livro>:<id>' e 'sp:<livro>:<id>'). Os catálogos inteiros têm 3 MB e o
   Wrapped só precisa do nome: este retrato é de dezembro de 2026, para uma tela que vive até janeiro.
   Rodar com o portal-aluno-fisk ao lado:  node scripts/wrapped-titulos.js */
var fs = require('fs'), path = require('path');
var portal = path.join(__dirname, '../../portal-aluno-fisk/assets/');
function carrega(arq, nome) { global.window = {}; require(path.join(portal, arq)); return global.window[nome]; }
var M = carrega('movies-data.js', 'MOVIES_DATA'), S = carrega('songs-data.js', 'SONGS_DATA');
var out = { filmes: {}, musicas: {} };
Object.values(M.books).forEach(function (b) { (b.movies || []).forEach(function (m) { out.filmes[m.id] = [m.title, b.id]; }); });
Object.values(S.books).forEach(function (b) { (b.songs || []).forEach(function (m) { out.musicas[m.id] = [m.title, m.artist || '', b.id]; }); });
fs.writeFileSync(path.join(__dirname, '../assets/wrapped/titulos.js'),
  '/* GERADO por scripts/wrapped-titulos.js a partir dos catálogos do Portal. Não edite à mão. */\n' +
  'window.WRAPPED_TITULOS = ' + JSON.stringify(out) + ';\n');
console.log(Object.keys(out.filmes).length + ' filmes, ' + Object.keys(out.musicas).length + ' músicas');
