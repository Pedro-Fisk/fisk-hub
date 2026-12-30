/* ═══ O CHECKLIST DO PROJETO NA MINHA AULA (Pedro, 29/12/2026, por voz) ═══════════════════════════════════════════════
   "Seria bacana se ele pudesse ter um checklist sobre o projeto no seu portal, dentro da Minha aula, por turma, para saber
   que etapas já foram realizadas (...) e o informe sempre disponível junto desse checklist."

   Uma lista simples por turma, com o informe ao lado para abrir e baixar. A primeira versão tinha etapas, barra de progresso e
   "etapa da vez"; ele achou confusa e pediu "uma lista simples, bem resumida". Não volte a dividir em etapas.
   A lista mora em assets/projetos/<projeto>.js; aqui só o desenho e a gravação.

   A ATIVIDADE DADA SE MARCA SOZINHA: item com `atividade` é marcado pela conversacao.html (assets/projeto-registro.js); aqui ele
   leva a etiqueta "automático" e continua tocável, para corrigir.

   RECOLHÍVEL, E SEMPRE COMEÇA RECOLHIDO (Pedro, 29/12/2026): a cada turma aberta ele volta fechado, sem guardar a escolha. Fechado,
   mostra o título, quantos itens já foram e os botões do informe.

   ONDE GRAVA: a mesma rota do plano de Kids e Teens (planoTurmaMarca, aba _planoTurma), sem nada novo no servidor. O "livro"
   é '#projeto' (o '#' já é tratado como interno: o Portal da Família, a tutoria e o Wrapped pulam essas linhas) e o item é
   '<projeto>:<item>', até 40 caracteres. A marca é da TURMA: vale para quem substituir o professor.
   SEM INTERNET: o tique entra na fila da Minha aula (filaAcao) e sobe sozinho; a última leitura fica no aparelho.
   QUEM VÊ: toda turma com pelo menos um aluno fora dos livros de Kids, na janela do projeto; a direção vê antes dela. */
var PJ_LIVRO = '#projeto';
var PJ_KIDS = /magic\s*way|\bhello\b|\bslide|see.?saw|merry|\bmaze\b|fun\s*at|\bkids\b|tots|\bbaby\b|infantil/i;
var pj = { chave: '', p: null, escola: '', turma: '', marcas: {}, leu: false, fila: {}, aviso: '', aberto: false, seq: 0 };   /* fila = os toques desde que a turma abriu */

function pjDirecao() { var s = sessao() || {}; return !!(s.master || s.viewingAs); }
/* o projeto que vale para a turma: na janela (ou direção) e com alguém fora dos livros de Kids */
function pjProjetoDa(alunos, titulo, dia, direcao) {
  var livros = (alunos || []).map(function (a) { return String(a.book || ''); }).filter(Boolean);
  var serve = livros.length ? livros.some(function (b) { return !PJ_KIDS.test(b); }) : !PJ_KIDS.test(String(titulo || ''));
  if (!serve) return null;
  return (window.FISK_PROJETOS || []).filter(function (p) { return dia <= p.mostraAte && (direcao || dia >= p.mostraDe); })[0] || null;
}
function pjBr(iso) { var x = String(iso || '').split('-'); return x.length === 3 ? x[2] + '/' + x[1] : ''; }

/* do servidor para cá: só as marcas deste projeto, sem o '#projeto|' da frente */
function pjSoDoProjeto(p, marcas) {
  var out = {}, pre = PJ_LIVRO + '|';
  Object.keys(marcas || {}).forEach(function (k) { if (k.indexOf(pre + p.id + ':') === 0) out[k.slice(pre.length)] = marcas[k]; });
  return out;
}
/* a grade da Minha semana guarda só a primeira linha do nome da turma: a comparação é por ela, como no servidor */
function pjLinha1(t) { return String(t || '').split('\n')[0].replace(/\s+/g, ' ').trim().toLowerCase(); }
/* o que está na fila sem internet, e o que foi tocado desde que a turma abriu, vale mais que a leitura (que pode ter saído
   do servidor antes do toque) */
function pjAplicaFila(marcas) {
  function poe(item, feito, d) { if (feito) marcas[item] = marcas[item] || { d: d, q: '' }; else delete marcas[item]; }
  filaLe().forEach(function (it) {
    var b = it.acao; if (!b || b.action !== 'planoTurmaMarca' || b.livro !== PJ_LIVRO || b.escola !== pj.escola || pjLinha1(b.turma) !== pjLinha1(pj.turma)) return;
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
  pj = { chave: chave, p: p, escola: estado.escola, turma: estado.turma, marcas: {}, leu: false, fila: {}, aberto: false, seq: pj.seq + 1,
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
function pjTique(i) {
  var k = pj.p.id + ':' + i.k, m = pj.marcas[k];
  return '<li><button type="button" class="pj-it' + (m ? ' on' : '') + '" role="checkbox" aria-checked="' + !!m + '" data-pjk="' + esc(k) + '"' + (pj.leu ? '' : ' disabled') +
    (m && m.d ? ' title="Marcado em ' + pjBr(m.d) + (m.q ? ' por ' + esc(m.q) : '') + '"' : '') + '><span class="pj-bx" aria-hidden="true">' + (m ? '✓' : '') + '</span><span>' + esc(pj.es && i.es ? i.es : i.t) +
    ' <small>até ' + pjBr(i.ate) + '</small>' + (i.atividade ? ' <em title="Marca sozinho quando você dá a atividade para a turma pelas Conversações">automático</em>' : '') + '</span></button></li>';
}
function pjInforme(p) {
  var f = p.informe || {}, id = String(f.drive || '');
  if (!id) return '<span class="pj-inf pj-espera">📄 Informe em preparação</span>';
  return '<a class="pj-inf" data-pj-informe="ver" href="https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view" target="_blank" rel="noopener">📄 Ver o informe</a>' +
    '<a class="pj-inf pj-sec" data-pj-informe="baixar" href="https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id) + '" target="_blank" rel="noopener">⬇ Baixar</a>';
}
function pjDesenha() {
  var cx = $('projeto-turma'); if (!cx || !pj.chave) return;
  var at = document.activeElement, dentro = at && cx.contains(at), foco = !dentro ? '' : at.dataset.pjk ? '[data-pjk="' + at.dataset.pjk + '"]' : at.dataset.pjInforme ? '[data-pj-informe="' + at.dataset.pjInforme + '"]' : '.pj-abre';
  var feitos = pj.p.itens.filter(function (i) { return pj.marcas[pj.p.id + ':' + i.k]; }).length;
  cx.innerHTML = '<div class="pj-cab"><h2><button type="button" class="pj-abre" aria-expanded="' + pj.aberto + '" aria-controls="pj-lista"><span class="pj-seta" aria-hidden="true">▸</span><span>Checklist ' + esc(pj.p.nome) +
    (pj.leu ? ' <small>' + feitos + ' de ' + pj.p.itens.length + '</small>' : '') + '</span></button></h2><div class="pj-infs">' + pjInforme(pj.p) + '</div></div>' +
    '<div id="pj-lista"' + (pj.aberto ? '' : ' hidden') + '>' + (pj.aviso ? '<p class="pj-aviso">' + esc(pj.aviso) + '</p>' : '') + '<ul>' + pj.p.itens.map(pjTique).join('') + '</ul></div>';
  cx.hidden = false;
  var volta = foco && cx.querySelector(foco); if (volta) volta.focus({ preventScroll: true });
}
function pjAbre() { if (!pj.chave) return; pj.aberto = !pj.aberto; pjDesenha(); }

/* ── o tique ── um pedido por toque; dois toques no mesmo item saem em ordem; só o último resultado mexe na tela */
var pjSaindo = {};
function pjAlterna(k) {
  if (!pj.chave || !pj.leu) return;
  var antes = pj.marcas[k] || null, feito = !antes, eu = (sessao() || {}).name || '', dia = hojeIsoTH(), chave = pj.chave;
  var i = pj.p.itens.filter(function (x) { return k === pj.p.id + ':' + x.k; })[0] || {};
  var corpo = { action: 'planoTurmaMarca', escola: pj.escola, turma: pj.turma, livro: PJ_LIVRO, semana: i.ate || '', item: k, feito: feito, data: dia };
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
  if (!ev.target.closest) return;
  var b = ev.target.closest('#projeto-turma [data-pjk]'); if (b) { pjAlterna(b.dataset.pjk); return; }
  if (ev.target.closest('#projeto-turma .pj-abre')) pjAbre();
});
/* a atividade dada agora, em outra aba (assets/projeto-registro.js): pinta sem reler o servidor */
window.addEventListener('storage', function (ev) {
  if (ev.key !== 'th:projeto:dada' || !ev.newValue || !pj.chave) return;
  var d = null; try { d = JSON.parse(ev.newValue); } catch (e) {}
  if (!d || d.escola !== pj.escola || pjLinha1(d.turma) !== pjLinha1(pj.turma) || d.item.indexOf(pj.p.id + ':') !== 0 || pj.marcas[d.item]) return;
  pj.marcas[d.item] = { d: d.data, q: '' }; pj.fila[d.item] = { feito: true, data: d.data }; pjGuarda(); pjDesenha();
});
