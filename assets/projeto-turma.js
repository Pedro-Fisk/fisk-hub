/* ═══ O CHECKLIST DO PROJETO NA MINHA AULA (Pedro, 29/12/2026, por voz) ═══════════════════════════════════════════════
   "Seria bacana se ele pudesse ter um checklist sobre o projeto no seu portal, dentro da Minha aula, por turma, para saber
   que etapas já foram realizadas (...) e o informe sempre disponível junto desse checklist."

   Um card por turma: a etapa da vez com os itens para ticar, a lista inteira em "Ver todas" e o informe para abrir e baixar.
   As etapas moram em assets/projetos/<projeto>.js; aqui só o desenho e a gravação.

   ONDE GRAVA: a mesma rota do plano de Kids e Teens (planoTurmaMarca, aba _planoTurma), sem nada novo no servidor. O "livro"
   é '#projeto' (o '#' já é tratado como interno: o Portal da Família, a tutoria e o Wrapped pulam essas linhas) e o item é
   '<projeto>:<etapa>.<item>', até 40 caracteres. A marca é da TURMA: vale para quem substituir o professor.
   SEM INTERNET: o tique entra na fila da Minha aula (filaAcao) e sobe sozinho; a última leitura fica no aparelho.
   QUEM VÊ: toda turma com pelo menos um aluno fora dos livros de Kids, na janela do projeto; a direção vê antes dela. */
var PJ_LIVRO = '#projeto';
var PJ_KIDS = /magic\s*way|\bhello\b|\bslide|see.?saw|merry|\bmaze\b|fun\s*at|\bkids\b|tots|\bbaby\b|infantil/i;
var pj = { chave: '', p: null, escola: '', turma: '', marcas: {}, leu: false, aberto: false, fila: {}, aviso: '', seq: 0 };   /* fila = os toques desde que a turma abriu */

function pjDirecao() { var s = sessao() || {}; return !!(s.master || s.viewingAs); }
/* o projeto que vale para a turma: na janela (ou direção) e com alguém fora dos livros de Kids */
function pjProjetoDa(alunos, titulo, dia, direcao) {
  var livros = (alunos || []).map(function (a) { return String(a.book || ''); }).filter(Boolean);
  var serve = livros.length ? livros.some(function (b) { return !PJ_KIDS.test(b); }) : !PJ_KIDS.test(String(titulo || ''));
  if (!serve) return null;
  return (window.FISK_PROJETOS || []).filter(function (p) { return dia <= p.mostraAte && (direcao || dia >= p.mostraDe); })[0] || null;
}
/* na turma de espanhol a etapa leva o nome em espanhol, como nos slides */
function pjNome(e) { return pj.es && e.es ? e.es : e.nome; }
function pjItem(p, e, i) { return p.id + ':' + e.id + '.' + i.k; }
function pjFeitos(p, e, marcas) { return e.itens.filter(function (i) { return marcas[pjItem(p, e, i)]; }).length; }
/* a etapa da vez: a primeira que ainda não passou e não está completa; sem nenhuma, a primeira incompleta; tudo feito, null */
function pjDaVez(p, etapas, marcas, dia) {
  var faltam = etapas.filter(function (e) { return pjFeitos(p, e, marcas) < e.itens.length; });
  return faltam.filter(function (e) { return e.ate >= dia; })[0] || faltam[0] || null;
}
function pjBr(iso) { var x = String(iso || '').split('-'); return x.length === 3 ? x[2] + '/' + x[1] : ''; }
function pjSemana(e) { return pjBr(e.de) + ' a ' + pjBr(e.ate) + ' · ' + e.aula; }

/* do servidor para cá: só as marcas deste projeto, sem o '#projeto|' da frente */
function pjSoDoProjeto(p, marcas) {
  var out = {}, pre = PJ_LIVRO + '|';
  Object.keys(marcas || {}).forEach(function (k) { if (k.indexOf(pre + p.id + ':') === 0) out[k.slice(pre.length)] = marcas[k]; });
  return out;
}
/* o que está na fila sem internet, e o que foi tocado desde que a turma abriu, vale mais que a leitura (que pode ter saído
   do servidor antes do toque) */
function pjAplicaFila(marcas) {
  function poe(item, feito, d) { if (feito) marcas[item] = marcas[item] || { d: d, q: '' }; else delete marcas[item]; }
  filaLe().forEach(function (it) {
    var b = it.acao; if (!b || b.action !== 'planoTurmaMarca' || b.livro !== PJ_LIVRO || b.escola !== pj.escola || b.turma !== pj.turma) return;
    poe(b.item, b.feito !== false, b.data);
  });
  Object.keys(pj.fila).forEach(function (k) { poe(k, pj.fila[k].feito, pj.fila[k].data); });
  return marcas;
}
function pjCacheK() { return 'th:projeto:' + pj.chave; }
function pjGuarda() { try { localStorage.setItem(pjCacheK(), JSON.stringify(pj.marcas)); } catch (e) {} }

function projetoTurmaEsconde() { pj.chave = ''; pj.seq++; var cx = $('projeto-turma'); if (cx) { cx.hidden = true; cx.innerHTML = ''; } }
function projetoTurmaMonta() {
  var cx = $('projeto-turma'); if (!cx) return;
  var p = estado.plantao || !estado.turma || !estado.escola ? null : pjProjetoDa(estado.alunos, estado.turma, hojeIsoTH(), pjDirecao());
  if (!p) { projetoTurmaEsconde(); return; }
  var chave = estado.escola + '|' + estado.turma; if (pj.chave === chave) return;
  pj = { chave: chave, p: p, escola: estado.escola, turma: estado.turma, marcas: {}, leu: false, aberto: false, fila: {}, seq: pj.seq + 1,
    es: typeof fiskPerfilDaTurma === 'function' && fiskPerfilDaTurma({ alunos: estado.alunos, titulo: estado.turma }).idioma === 'Español' };
  var g = null; try { g = JSON.parse(localStorage.getItem(pjCacheK()) || 'null'); } catch (e) {}
  if (g) { pj.marcas = pjAplicaFila(pjSoDoProjetoCache(p, g)); pj.leu = true; }
  pjDesenha();
  var seq = pj.seq;
  ptLeTurma(pj.escola, pj.turma).then(function (r) {
    if (seq !== pj.seq) return;
    pj.marcas = pjAplicaFila(pjSoDoProjeto(p, r.marcas)); pj.leu = true; pj.aviso = ''; pjGuarda(); pjDesenha();
  }).catch(function () {
    if (seq !== pj.seq) return;
    /* ticar continua valendo: cada marca diz só "feito" ou "desfeito", não apaga nada que não foi lido */
    pj.aviso = g ? 'Sem conseguir atualizar agora: isto é o que este aparelho leu por último.' : 'Não consegui ler o que já foi marcado nesta turma. O que você marcar agora fica guardado.';
    pj.marcas = pjAplicaFila(pj.marcas); pj.leu = true; pjDesenha();
  });
}
function pjSoDoProjetoCache(p, g) { var o = {}; Object.keys(g).forEach(function (k) { if (k.indexOf(p.id + ':') === 0) o[k] = g[k]; }); return o; }

/* ── o desenho ── */
function pjTique(e, i) {
  var k = pjItem(pj.p, e, i), m = pj.marcas[k];
  return '<li><button type="button" class="pj-it' + (m ? ' on' : '') + '" role="checkbox" aria-checked="' + !!m + '" data-pjk="' + esc(k) + '"' + (pj.leu ? '' : ' disabled') +
    (m && m.q ? ' title="Marcado por ' + esc(m.q) + '"' : '') + '><span class="pj-bx" aria-hidden="true">' + (m ? '✓' : '') + '</span><span class="pj-t">' + esc(i.t) + '</span>' +
    (m && m.d ? '<small>' + (m.d === hojeIsoTH() ? 'hoje' : pjBr(m.d)) + '</small>' : '') + '</button></li>';
}
function pjInforme(p) {
  var f = p.informe || {}, id = String(f.drive || '');
  if (!id) return '<span class="pj-inf pj-espera">📄 Informe em preparação</span>';
  return '<a class="pj-inf" data-pj-informe="ver" href="https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view" target="_blank" rel="noopener">📄 Ver o informe</a>' +
    '<a class="pj-inf pj-sec" data-pj-informe="baixar" href="https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id) + '" target="_blank" rel="noopener">⬇ Baixar</a>';
}
function pjDesenha() {
  var cx = $('projeto-turma'); if (!cx || !pj.chave) return;
  var p = pj.p, dia = hojeIsoTH(), es = p.etapas, feitas = es.filter(function (e) { return pjFeitos(p, e, pj.marcas) === e.itens.length; }).length;
  var vez = pjDaVez(p, es, pj.marcas, dia);
  /* o que ficou de semanas que já passaram, fora a etapa da vez */
  var antes = es.filter(function (e) { return e !== vez && e.ate < dia && pjFeitos(p, e, pj.marcas) < e.itens.length; });
  var foco = document.activeElement && cx.contains(document.activeElement) ? document.activeElement.dataset : null, fk = foco && foco.pjk, fv = foco && foco.pjVer;
  var h = '<div class="pj-cab"><span class="pj-ico" aria-hidden="true">🎤</span><div class="pj-tit"><small>Projeto do semestre</small><h2>' + esc(p.nome) + '</h2></div>' +
    '<div class="pj-infs">' + pjInforme(p) + '</div></div>' +
    '<div class="pj-prog"><div class="pj-barra" aria-hidden="true">' + es.map(function (e) { var n = pjFeitos(p, e, pj.marcas); return '<i class="' + (n === e.itens.length ? 'ok' : e === vez ? 'vez' : '') + '"></i>'; }).join('') + '</div>' +
    '<b>' + (pj.leu ? feitas + ' de ' + es.length + ' etapas' : 'Lendo…') + '</b></div>';
  if (pj.aviso) h += '<p class="pj-aviso">' + esc(pj.aviso) + '</p>';
  if (!pj.aberto) {
    if (vez) h += '<div class="pj-et pj-vez"><h3>' + esc(pjNome(vez)) + '<small>' + (vez.ate < dia ? 'ficou da semana de ' : vez.de <= dia ? 'agora · ' : 'próxima etapa · ') + esc(pjSemana(vez)) + '</small></h3><ul>' + vez.itens.map(function (i) { return pjTique(vez, i); }).join('') + '</ul></div>';
    else h += '<p class="pj-fim">🎉 Todas as etapas feitas com esta turma.</p>';
    if (antes.length) h += '<p class="pj-antes">Ficou algo sem marcar em: ' + antes.map(function (e) { return '<b>' + esc(pjNome(e)) + '</b>'; }).join(', ') + '.</p>';
  } else {
    h += '<ol class="pj-lista">' + es.map(function (e) {
      var n = pjFeitos(p, e, pj.marcas), ok = n === e.itens.length;
      return '<li class="pj-et' + (ok ? ' pj-ok' : '') + (e === vez ? ' pj-vez' : '') + '"><h3>' + esc(pjNome(e)) + '<small>' + esc(pjSemana(e)) + (ok ? ' · feita' : e.ate < dia ? ' · falta marcar' : '') + '</small></h3><ul>' + e.itens.map(function (i) { return pjTique(e, i); }).join('') + '</ul></li>';
    }).join('') + '</ol>';
  }
  h += '<button type="button" class="pj-ver" data-pj-ver="1" aria-expanded="' + pj.aberto + '">' + (pj.aberto ? '▲ Ver só a etapa da vez' : '▼ Ver as ' + es.length + ' etapas') + '</button>';
  cx.innerHTML = h; cx.hidden = false;
  var volta = fv ? cx.querySelector('.pj-ver') : fk ? cx.querySelector('[data-pjk="' + fk + '"]') || cx.querySelector('.pj-it') : null; if (volta) volta.focus({ preventScroll: true });
}

/* ── o tique ── um pedido por toque; dois toques no mesmo item saem em ordem; só o último resultado mexe na tela */
var pjSaindo = {};
function pjAlterna(k) {
  if (!pj.chave || !pj.leu) return;
  var antes = pj.marcas[k] || null, feito = !antes, eu = (sessao() || {}).name || '', dia = hojeIsoTH(), chave = pj.chave;
  var e = pj.p.etapas.filter(function (x) { return k.indexOf(pj.p.id + ':' + x.id + '.') === 0; })[0] || {};
  var corpo = { action: 'planoTurmaMarca', escola: pj.escola, turma: pj.turma, livro: PJ_LIVRO, semana: e.de || '', item: k, feito: feito, data: dia };
  if (feito) pj.marcas[k] = { d: dia, q: eu }; else delete pj.marcas[k];
  var meu = pj.fila[k] = { feito: feito, data: dia };
  pjGuarda(); pjDesenha();
  var sk = chave + '|' + k, minha = pj;
  pjSaindo[sk] = (pjSaindo[sk] || Promise.resolve()).then(function () { return post(corpo, { timeoutMs: 25000 }); }).catch(function (err) {
    if (minha.fila[k] !== meu) return;   /* um toque mais novo no mesmo item já está a caminho */
    if (ehDeRede(err) || ehLento(err) || /sess[ãa]o/i.test((err && err.message) || '')) {
      filaAcao('projeto|' + corpo.escola + '|' + corpo.turma + '|' + k, corpo);
      toast(ehDeRede(err) ? '📴 Sem internet: guardei a marca e envio quando a rede voltar.' : '⏳ Guardei a marca neste aparelho; ela sobe sozinha daqui a pouco.', 5000);
      return;
    }
    delete minha.fila[k];
    if (antes) minha.marcas[k] = antes; else delete minha.marcas[k];
    if (pj === minha && pj.chave) { pjGuarda(); pjDesenha(); }
    toast('⚠️ Não salvou (' + err.message + '). A marca voltou; tente de novo.');
  });
}
document.addEventListener('click', function (ev) {
  var b = ev.target.closest && ev.target.closest('#projeto-turma button'); if (!b) return;
  if (b.dataset.pjk) pjAlterna(b.dataset.pjk);
  else if (b.dataset.pjVer) { pj.aberto = !pj.aberto; pjDesenha(); }
});
