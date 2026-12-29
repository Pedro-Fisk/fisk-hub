/* ═══ A ATIVIDADE DADA SE MARCA SOZINHA (Pedro, 29/12/2026: "ter um registro para quando o professor der a atividade para a
   turma, já ticar automaticamente esse checklist, e ficar só o que depende manualmente dele") ═════════════════════════════
   Mora na conversacao.html, em volta do registro da TV (fiskApresentacao, no kit), que já sabe a turma da hora pela grade da
   Minha semana. Quando a atividade aberta é uma das do projeto (`atividade` em assets/projetos/<projeto>.js), o item dela é
   marcado no checklist da Minha aula, pela mesma rota do tique à mão (planoTurmaMarca). Nada novo no servidor.

   O QUE CONTA COMO DADA: a atividade em tela por PJ_MIN minutos DENTRO do horário da turma (do início ao fim da aula) e
   PJ_PASSOS avanços de slide nesse tempo. Abrir em casa, antes da aula ou só para espiar não marca. A direção no "ver como"
   também não. SEM INTERNET: entra na fila da Minha aula (th:fila:v1) e sobe quando ela abrir.
   Não marcou (atividade aberta pelo Drive, aula fora do horário da grade)? O professor marca à mão: o item continua tocável. */
var PJ_MIN = 10, PJ_PASSOS = 5;
/* o item do projeto que corresponde ao nome da atividade: "Project 02 - Fisk Talks - Great openings - ALL LEVELS" */
function pjItemDaAtividade(nome) {
  var n = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); };
  var partes = String(nome || '').split(/\s+[-–—]\s+/).map(n), achado = null;
  (window.FISK_PROJETOS || []).forEach(function (p) {
    if (partes.indexOf(n(p.nome)) < 0) return;
    p.itens.forEach(function (i) { if (i.atividade && partes.indexOf(n(i.atividade)) > -1) achado = achado || { p: p, i: i }; });
  });
  return achado;
}
function pjMarcaDada(turma, a) {
  var s = fiskSessao() || {}, d = new Date(), dia = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  var b = { action: 'planoTurmaMarca', escola: turma.escola, turma: turma.turma, livro: '#projeto', semana: a.i.ate || '', item: a.p.id + ':' + a.i.k, feito: true, data: dia };
  /* a Minha aula aberta em outra aba pinta na hora (evento storage) */
  try { localStorage.setItem('th:projeto:dada', JSON.stringify({ escola: b.escola, turma: b.turma, item: b.item, data: dia, em: Date.now() })); } catch (e) {}
  return fiskFetch(FISK_HUB_EP, Object.assign({ token: s.token }, b), { timeoutMs: 25000 }).then(function (j) { if (!j || j.ok === false) throw new Error((j && j.error) || 'erro'); }).catch(function () {
    try {
      var f = JSON.parse(localStorage.getItem('th:fila:v1') || '[]'), chave = 'projeto|' + b.escola + '|' + b.turma + '|' + b.item;
      f = f.filter(function (it) { return it.chave !== chave; });
      f.push({ acao: b, chave: chave, raf: '', quando: Date.now(), data: dia, quem: s.name || '' }); localStorage.setItem('th:fila:v1', JSON.stringify(f.slice(-300)));
    } catch (e) {}
  });
}
/* embrulha o registro da TV: a mesma interface (etapa, fim), com a contagem do projeto por dentro */
function pjObserva(registro, nome) {
  var a = pjItemDaAtividade(nome), s = fiskSessao() || {}, como = null;
  try { como = s.master ? JSON.parse(localStorage.getItem('fisk_actas') || 'null') : null; } catch (e) {}
  if (!a || !registro || s.viewingAs || (como && como.name && como.name !== s.name)) return registro;
  var conta = {}, marca = Date.now(), ultima = null, vivo = true;
  function daHora() { var t = fiskTurmaDeAgora(), d = new Date(); return t && t.turma && t.escola && t.ini != null && d.getHours() * 60 + d.getMinutes() >= t.ini ? t : null; }
  function soma(passo) {
    var agora = Date.now(), dt = Math.max(0, Math.min(60, (agora - marca) / 1000)); marca = agora;
    var t = daHora(); if (!t || document.visibilityState !== 'visible') return;
    var k = t.escola + '|' + t.turma, c = conta[k] = conta[k] || { seg: 0, passos: 0, foi: false };
    c.seg += dt; if (passo) c.passos++;
    if (!c.foi && c.seg >= PJ_MIN * 60 && c.passos >= PJ_PASSOS) { c.foi = true; pjMarcaDada(t, a); }
  }
  var tic = setInterval(function () { if (vivo) soma(false); }, 15000);
  return {
    etapa: function (n, total) { registro.etapa(n, total); var mudou = ultima !== null && n > ultima; ultima = n; soma(mudou); },
    fim: function () { soma(false); vivo = false; clearInterval(tic); registro.fim(); }
  };
}
