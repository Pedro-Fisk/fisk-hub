/* A DEMONSTRAÇÃO do Enviar evidências (11/12/2026): noticias.html?demo abre sem login, com uma turma de exemplo,
   dois envios previstos pela escola e duas evidências já enviadas. Nada sai do navegador. Professora de exemplo: CARLA. */
(function () {
  var hoje = new Date(), d = function (n) { var x = new Date(hoje); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  var cor = function (c, t) { return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="' + c + '"/><text x="200" y="165" font-family="Arial" font-size="34" font-weight="700" fill="white" text-anchor="middle">' + t + '</text></svg>'); };
  var FOTOS = { f1: cor('#db2777', 'massinha'), f2: cor('#6d28d9', 'roda'), f3: cor('#0891b2', 'cores') };
  /* quatro turmas, três Kids: a Valentine's Week já postada em duas */
  var TURMAS = [['Kids 2 SEG/QUA 9h', 'Kids 2'], ['Kids 2 TER/QUI 14h', 'Kids 2'], ['Kids 3 SEX 10h', 'Kids 3'], ['Kids 1 SÁB 9h', 'Kids 1'], ['Inmediato 1 TER/QUI 10h', 'Inmediato 1']];
  var FEITAS = ['Kids 2 TER/QUI 14h', 'Kids 1 SÁB 9h'];
  window.NT_DEMO_SESSAO = { token: 'demo', name: 'CARLA', escolas: ['Caçapava'] };
  window.NT_DEMO = function (b) {
    var a = b.action;
    if (a === 'noticiasEstado') return { ok: true, pode: true, aberto: true, revisao: false, maxFotos: 10, dir: false, teste: { escola: 'Equipe Fisk', turma: 'Turma de teste da equipe' } };
    if (a === 'card') return { ok: true, profs: ['CARLA'] };
    if (a === 'panoramaProf') return { ok: true, turmas: TURMAS.map(function (t) { return { turma: t[0] }; }),
      alunos: [].concat.apply([], TURMAS.map(function (t, k) { return [1, 2, 3].map(function (i) { return { nome: 'Aluno ' + k + i, raf: 'A' + k + '-00' + i, turma: t[0], book: t[1] }; }); })) };
    if (a === 'noticiasListar') return { ok: true, dias: 60, semImagem: [], noticias: b.turma === 'Kids 2 SEG/QUA 9h' ? [
      { id: 'n1', titulo: 'Massinha das cores', texto: 'Hoje a turma modelou as cores em inglês com massinha. 🎨', data: d(-3), status: 'publicada', fotos: ['f1', 'f2'], capa: 'f1', autor: 'CARLA' },
      { id: 'n2', titulo: 'Roda de música', texto: 'Cantamos e dançamos a música da unidade.', data: d(-1), status: 'publicada', fotos: ['f3'], capa: 'f3', autor: 'CARLA' }] : [] };
    if (a === 'evidEventosProf') return { ok: true, eventos: (function () { var por = {}, ord = [];
      (b.turmas || []).forEach(function (t, i) { (window.NT_DEMO({ action: 'evidEventos', turma: t.turma }).eventos || []).forEach(function (e) {
        if (!por[e.id]) { por[e.id] = { id: e.id, titulo: e.titulo, data: e.data, ate: e.ate, extra: e.extra, turmas: [] }; ord.push(e.id); }
        por[e.id].turmas.push({ i: i, feito: e.feito }); }); });
      return ord.map(function (id) { return por[id]; }); })() };
    if (a === 'evidEventos' && b.escola === 'Equipe Fisk') return { ok: true, eventos: [{ id: 'env-equipe_valentine', titulo: "Valentine's Day: my friends at Fisk", texto: "Olá, família Fisk! 💌\n\nHoje, na reunião de equipe, fizemos o nosso *Valentine's Day*: cada um escreveu um cartão para um amigo da Fisk e treinamos *You're my friend* e *Thank you for being my friend*.", data: '2027-01-19', ate: '2027-01-19', extra: false, feito: false, teste: true }] };
    if (a === 'evidEventos') return { ok: true, eventos: /^Kids/.test(b.turma) ? [
      { id: 'env-m27_valentine', titulo: "Valentine's Week", texto: "Olá, família! 💌\n\nEsta semana foi a *Valentine's Week*: a turma fez cartões para quem ama e aprendeu a dizer *I love you* e *You're my friend*.", data: d(-1), ate: d(4), extra: false, feito: FEITAS.indexOf(b.turma) > -1 },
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
