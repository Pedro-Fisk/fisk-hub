/* AS PERGUNTAS DO PROFESSOR (Pedro, 14/12/2026: "preciso saber se conseguimos fazer com que o professor possa editar as
   perguntas das atividades que já estão criadas").
   O arquivo da atividade (.cmjson no Drive) NÃO muda. Cada professor guarda no servidor da aula ao vivo
   (portalfisk.com.br/api/aula, ops ajusteLer/ajusteSalvar) só as listas de perguntas que reescreveu, e o Hub troca na hora
   de montar os slides. Este arquivo é puro (sem tela): extrai o que dá para editar, compara com o original e aplica.
     ajuste = { partes?: [ lista | null ], conversa?: lista, aval?: lista }   (null = parte não mexida)
     lista  = [ { q: pergunta, m?: [respostas-modelo], s?: [frases para opinar] } ]
   Atividade com conversaPartes edita as partes (e a conversa corrida acompanha, achatada); sem partes, edita a conversa
   corrida. A avaliação do fim é sempre a mesma lista. Teste: node scripts/testes/conversa-ajuste.test.js */
(function (raiz) {
  'use strict';
  function limpa(x) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim(); }
  function lista(x) { return (Array.isArray(x) ? x : []).map(limpa).filter(Boolean); }
  /* pergunta da lição → { q, m, s } */
  function deLicao(p) {
    var o = { q: limpa(p && p.question) }, m = lista(p && p.modelAnswers), s = lista(p && p.starters);
    if (m.length) o.m = m; if (s.length) o.s = s;
    return o;
  }
  function deLista(l) { return (Array.isArray(l) ? l : []).map(deLicao).filter(function (x) { return x.q; }); }
  function usaPartes(L) { return !!(L && Array.isArray(L.conversaPartes) && L.conversaPartes.some(function (x) { return x && (x.perguntas || []).length; })); }

  /** O que o professor pode editar nesta lição: { partes: [{ titulo, lista }] | null, conversa: lista | null, aval: lista } */
  function extrai(L) {
    L = L || {};
    var out = { partes: null, conversa: null, aval: deLista(L.evaluation) };
    if (usaPartes(L)) out.partes = L.conversaPartes.map(function (x, i) { return { titulo: limpa(x && x.titulo) || ('Part ' + (i + 1)), lista: deLista(x && x.perguntas), so: !(x && (x.perguntas || []).length) }; });
    else out.conversa = deLista(L.conversation);
    return out;
  }
  function normaliza(l) { return JSON.stringify((l || []).map(function (x) { var o = { q: limpa(x.q) }, m = lista(x.m), s = lista(x.s); if (m.length) o.m = m; if (s.length) o.s = s; return o; }).filter(function (x) { return x.q; })); }

  /** O ajuste a guardar: só o que mudou em relação à lição ORIGINAL; null quando nada mudou. */
  function diff(L, ed) {
    var orig = extrai(L), aj = {}, tem = false;
    if (orig.partes && ed.partes) {
      aj.partes = orig.partes.map(function (p, i) { var e = ed.partes[i]; var l = e && (e.lista || e); return l && normaliza(l) !== normaliza(p.lista) ? JSON.parse(normaliza(l)) : null; });
      if (aj.partes.some(Boolean)) tem = true; else delete aj.partes;
    }
    if (orig.conversa && ed.conversa && normaliza(ed.conversa) !== normaliza(orig.conversa)) { aj.conversa = JSON.parse(normaliza(ed.conversa)); tem = true; }
    if (ed.aval && normaliza(ed.aval) !== normaliza(orig.aval)) { aj.aval = JSON.parse(normaliza(ed.aval)); tem = true; }
    return tem ? aj : null;
  }

  /* { q, m, s } → pergunta da lição. Os outros campos (followUp...) vêm da pergunta original de MESMO texto, se houver. */
  function paraLicao(x, origPorTexto) {
    var o = Object.assign({}, origPorTexto[limpa(x.q)] || {});
    o.question = limpa(x.q); o.modelAnswers = lista(x.m);
    var s = lista(x.s); if (s.length) o.starters = s; else delete o.starters;
    return o;
  }
  function indice(l) { var m = {}; (Array.isArray(l) ? l : []).forEach(function (p) { if (p && p.question) m[limpa(p.question)] = p; }); return m; }

  /** A lição com as perguntas do professor. Não mexe na original. Ajuste que não casa (a direção mudou a atividade
      depois: menos partes) aplica o que dá e ignora o resto. */
  function aplica(L, aj) {
    if (!L || !aj) return L;
    var N = Object.assign({}, L);
    if (aj.partes && usaPartes(L)) {
      N.conversaPartes = L.conversaPartes.map(function (p, i) {
        var l = aj.partes[i]; if (!l || !p) return p;
        return Object.assign({}, p, { perguntas: l.map(function (x) { return paraLicao(x, indice(p.perguntas)); }) });
      });
      var todas = indice(L.conversation);
      N.conversation = [];
      N.conversaPartes.forEach(function (p) { (p && p.perguntas || []).forEach(function (q) { N.conversation.push(Object.assign({}, todas[limpa(q.question)] || {}, q)); }); });
    } else if (aj.conversa && !usaPartes(L)) {
      N.conversation = aj.conversa.map(function (x) { return paraLicao(x, indice(L.conversation)); });
    }
    if (aj.aval) N.evaluation = aj.aval.map(function (x) { return paraLicao(x, indice(L.evaluation)); });
    return N;
  }
  /** Quantas perguntas o professor mudou (para o selo e a direção). */
  function conta(L, aj) {
    if (!aj) return 0;
    var o = extrai(L), n = 0;
    var compara = function (a, b) { var x = {}; (a || []).forEach(function (q) { x[normaliza([q])] = 1; }); (b || []).forEach(function (q) { if (!x[normaliza([q])]) n++; }); n += Math.max(0, (a || []).length - (b || []).length); };
    if (aj.partes && o.partes) aj.partes.forEach(function (l, i) { if (l && o.partes[i]) compara(o.partes[i].lista, l); });
    if (aj.conversa) compara(o.conversa, aj.conversa);
    if (aj.aval) compara(o.aval, aj.aval);
    return Math.max(1, n);
  }

  var api = { extrai: extrai, diff: diff, aplica: aplica, conta: conta, usaPartes: usaPartes };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.FiskAjuste = api;
})(this);
