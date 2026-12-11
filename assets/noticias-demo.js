/* A DEMONSTRAÇÃO do Enviar evidências (11/12/2026): noticias.html?demo abre sem login, com uma turma de exemplo,
   dois envios previstos pela escola e duas evidências já enviadas. Nada sai do navegador. Professora de exemplo: CARLA. */
(function () {
  var hoje = new Date(), d = function (n) { var x = new Date(hoje); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  var cor = function (c, t) { return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="' + c + '"/><text x="200" y="165" font-family="Arial" font-size="34" font-weight="700" fill="white" text-anchor="middle">' + t + '</text></svg>'); };
  var FOTOS = { f1: cor('#db2777', 'massinha'), f2: cor('#6d28d9', 'roda'), f3: cor('#0891b2', 'cores') };
  window.NT_DEMO_SESSAO = { token: 'demo', name: 'CARLA', escolas: ['Caçapava'] };
  window.NT_DEMO = function (b) {
    var a = b.action;
    if (a === 'noticiasEstado') return { ok: true, pode: true, aberto: true, revisao: false, maxFotos: 10, dir: false };
    if (a === 'card') return { ok: true, profs: ['CARLA'] };
    if (a === 'panoramaProf') return { ok: true, turmas: [{ turma: 'Kids 2 SEG/QUA 9h' }, { turma: 'Inmediato 1 TER/QUI 10h' }],
      alunos: [1, 2, 3, 4, 5, 6].map(function (i) { return { nome: 'Aluno ' + i, raf: 'A1-00' + i, turma: i < 5 ? 'Kids 2 SEG/QUA 9h' : 'Inmediato 1 TER/QUI 10h', book: i < 5 ? 'Kids 2' : 'Inmediato 1' }; }) };
    if (a === 'noticiasListar') return { ok: true, dias: 60, semImagem: [], noticias: b.turma === 'Kids 2 SEG/QUA 9h' ? [
      { id: 'n1', titulo: 'Massinha das cores', texto: 'Hoje a turma modelou as cores em inglês com massinha. 🎨', data: d(-3), status: 'publicada', fotos: ['f1', 'f2'], capa: 'f1', autor: 'CARLA' },
      { id: 'n2', titulo: 'Roda de música', texto: 'Cantamos e dançamos a música da unidade.', data: d(-1), status: 'publicada', fotos: ['f3'], capa: 'f3', autor: 'CARLA' }] : [] };
    if (a === 'evidEventos') return { ok: true, eventos: b.turma === 'Kids 2 SEG/QUA 9h' ? [
      { id: 'env-m27_valentine', titulo: "Valentine's Week", texto: "Olá, família! 💌\n\nEsta semana foi a *Valentine's Week*: a turma fez cartões para quem ama e aprendeu a dizer *I love you* e *You're my friend*.", data: d(-1), ate: d(4), extra: false, feito: false },
      { id: 'env-m27_carnaval', titulo: 'Carnaval na sala', texto: 'Olá, família! 🎭\n\nA turma montou máscaras e brincou com as cores em inglês antes do feriado.', data: d(1), ate: d(1), extra: true, feito: true }] : [] };
    if (a === 'evidModelos') return { ok: true, modelos: [
      { id: 'm1', grupo: 'Kids', titulo: 'Brincadeira corporal', texto: 'Hoje a turma aprendeu [o vocabulário] brincando de [a brincadeira]. Eles se mexeram muito e riram bastante!', faixa: 'Aprender brincando' },
      { id: 'm2', grupo: 'Kids', titulo: 'Aula com massinha', texto: 'Hoje a turma usou massinha para [o que fizeram], praticando [o vocabulário] em inglês.', faixa: 'Mãos na massa' },
      { id: 'm3', grupo: 'Teens', titulo: 'Apresentação em dupla', texto: 'Hoje as duplas apresentaram [o tema] em inglês para a turma.', faixa: 'Speaking time' }] };
    if (a === 'noticiaFoto') { var u = FOTOS[b.foto] || cor('#94a3b8', 'foto'); return { ok: true, mime: 'image/svg+xml', b64: btoa(unescape(encodeURIComponent(decodeURIComponent(u.split(',')[1])))) }; }
    if (a === 'noticiaFotoSobe') return { ok: true, id: 'demo' + Date.now() };
    return { ok: false, error: 'A demonstração não faz isso: nada foi enviado.' };
  };
})();
