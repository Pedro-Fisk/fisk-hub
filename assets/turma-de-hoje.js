/* turma-de-hoje.html: o JavaScript que morava inline no fim do <body>, na mesma ordem dos blocos <script> de antes;
   extraído em 31/10/2026 (auditoria de 30/10, M6). Cada bloco virou uma seção marcada com "═══ bloco N". As declarações de topo
   (var, let, const, function) continuam globais, como eram entre blocos inline. O ?v= vem do md5 do arquivo (scripts/bump-version.js). */

/* ═══ bloco 1 ═══ */
fiskInitThemeToggle('themeToggle');
fiskInitUserMenu();
fiskRegistrarUso("Minha aula", "minha-aula");   /* o nome da tela e o id fixo do painel de uso (auditoria de 30/10/2026, M8/B7) */

var EP = 'https://script.google.com/macros/s/AKfycbw13tpIVD3Ji9XhWW1VwDSw8qAZOmtMGPV0FI1rlHpEQ7HABumVpi_aMWQXfo7dwkd1/exec';
var $ = function (id) { return document.getElementById(id); };
var CRITERIOS = [['vocabulary', '🔤 Vocabulário'], ['fluency', '💬 Fluência'], ['structure', '🧱 Estrutura'], ['pronunciation', '🗣️ Pronúncia'], ['listening', '👂 Compreensão auditiva']];
/* Os dez gabaritos v2 moram no portal e descem sob demanda, pelo livro: nenhum
   professor precisa dos outros nove. 'Essentials 1' → plano-essentials-1.v2.js
   → window.PLANO_ESSENTIALS_1 (13/09/2026). */
var PLANO_V = '20261219a';   /* 19/12/2026: a Explicação em partes (T2 e Inmediato) */
function livroId(b) { var s = String(b || '').trim().toLowerCase(); if (/focus\s*review|review\s*focus/.test(s)) return 'in-focus-review'; if (/^(grammar\s*)?review\b/.test(s)) return 'review'; if (/pathways/.test(s)) return 'pathways'; return s.replace(/\s+/g, '-'); }   /* os dois Reviews (15/09/2026): o card escreve o nome de vários jeitos */
function planoGlobal(book) { return 'PLANO_' + livroId(book).toUpperCase().replace(/-/g, '_'); }
var planoCarregando = {};
function carregaPlano(book) {
  var id = livroId(book);
  if (!id || window[planoGlobal(book)]) return Promise.resolve(window[planoGlobal(book)] || null);
  if (!planoCarregando[id]) planoCarregando[id] = new Promise(function (res) {
    var sc = document.createElement('script');
    sc.src = 'https://portalfisk.com.br/assets/plano-' + id + '.v2.js?v=' + PLANO_V;
    sc.onload = function () { res(window[planoGlobal(book)] || null); };
    sc.onerror = function () { res(null); };
    document.head.appendChild(sc);
  });
  return planoCarregando[id];
}
var estado = { escola: '', prof: '', turma: '', alunos: [], dados: {}, aberto: '', plano: null, atendidos: {}, visitantes: [] };
/* ── a fila do Planejador e o "aluno atendido" ──
   A ordem vem do que o professor salvou no Planejador (planejamentoLe); quem
   não está na fila vai para o fim, marcado. "Aluno atendido" manda o cartão
   para baixo e o próximo sobe; fica no aparelho, por turma e dia. */
function normNome(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }
/* a chave é do DIA DA AULA (hoje, ontem ou o dia escolhido na chamada kids), no formato de sempre (sem zero à esquerda) */
function chaveAtend() { var p = diaAlvoTH().split('-'); return 'th:atend:' + estado.escola + '|' + estado.prof + '|' + estado.turma + '|' + Number(p[0]) + '-' + Number(p[1]) + '-' + Number(p[2]); }
function lerAtendidos() { try { return JSON.parse(localStorage.getItem(chaveAtend()) || '{}'); } catch (e) { return {}; } }
function guardaAtendidos() { try { localStorage.setItem(chaveAtend(), JSON.stringify(estado.atendidos)); } catch (e) {} }
/* ── ORDEM DE PRIORIDADE NA HORA (Pedro, 15/09/2026, teste da direção) ──
   A mesma régua do Planejador (planejador.html: nível só pelo atraso, 4+ alta, 1-3 média; faltas desempatam; blocos de
   mesma lição), com o que só a Turma de hoje sabe: dentro da faixa, quem terminou a lição e está pronto para o Checking
   sobe. Vale para a turma, os alunos trazidos pela busca e o plantão. Reordena só no clique, nunca sozinha. */
var PRIO_NIVEL = { alta: 0, media: 1, emdia: 2, semdados: 3 };
function podeOrdenar() { return true; }   /* para todos os professores desde 16/09/2026; o piloto (PRIO_TESTE) saiu em 31/10 (B8) */
function prioDados(a) {
  var d = estado.dados[a.raf] || {}, situ = d.situacao || {};
  var atraso = typeof a.aulasAtraso === 'number' ? a.aulasAtraso : (typeof situ.atraso === 'number' ? situ.atraso : null);
  var cels = (situ.cels || []).filter(function (c) { return c.s === 'dada' || c.s === 'falta'; });
  var pct = typeof a.pctFaltas === 'number' ? a.pctFaltas : (cels.length ? Math.round(cels.filter(function (c) { return c.s === 'falta'; }).length / cels.length * 100) : 0);
  var nivel = atraso == null ? 'semdados' : atraso >= 4 ? 'alta' : atraso >= 1 ? 'media' : 'emdia';
  var plano = planoDe(a.book), pronto = false, expl = false, licao = null;
  try {
    var ctx = ctxDe(a), pos = posicaoDe(a, plano, ctx);
    licao = /^L\d+$/.test(pos.id || '') ? +pos.id.slice(1) : null;
    if (plano) {
      var ee = PlannerV2.estadoEtapa(plano, pos.id, ctx), reg = (ctx.planner.plano.checking || {})[pos.id];
      if (ee && ee.aulas.some(function (au) { return au.checking; }) && !(reg && reg.feito)) {
        pronto = ee.aulas.every(function (au) { return au.checking || au.itens.every(function (it) { return it.breve || (it.quem === 'aluno' ? (it.a || it.plat) : true); }); });
      }
      /* ESPERANDO A EXPLANATION (Pedro, 15/09/2026): as duas coisas que só o professor faz na mesa são a
         Exploration/Explanation e o Checking. Se o próximo item da lição é a explicação e ela ainda não foi dada,
         o aluno está parado esperando por ele. */
      if (ee) {
        var espera = null;
        ee.aulas.forEach(function (au) {
          au.itens.forEach(function (it) {
            if (espera || it.breve) return;
            var feito = it.quem === 'aluno' ? (it.a || it.plat) : it.feito;
            if (!feito) espera = it;
          });
        });
        expl = !!(espera && (espera.marca === 'expl' || /^(xa|xb|xp)/.test(String(espera.code || ''))));
      }
    }
  } catch (e) {}
  return { atraso: atraso, pct: pct, nivel: nivel, pronto: pronto, expl: expl, licao: licao, book: String(a.book || '').trim().toLowerCase() };
}
function ordenarPorPrioridade() {
  var lista = estado.alunos.map(function (a, i) { a._prio = prioDados(a); if (a._orig == null) a._orig = i; return a; });   /* a ordem original é gravada UMA vez */
  lista.sort(function (x, y) {
    var ax = fimDe(x), ay = fimDe(y);
    if (ax !== ay) return ax - ay;
    var px = x._prio, py = y._prio;
    return (PRIO_NIVEL[px.nivel] - PRIO_NIVEL[py.nivel]) || ((py.atraso || 0) - (px.atraso || 0)) || (((py.pronto || py.expl) ? 1 : 0) - ((px.pronto || px.expl) ? 1 : 0)) || (py.pct - px.pct) || String(x.nome).localeCompare(String(y.nome), 'pt-BR');
  });
  /* blocos: quem está no mesmo livro e a uma lição de distância sobe para logo depois do mais urgente */
  var out = [], usado = lista.map(function () { return false; });
  for (var i = 0; i < lista.length; i++) {
    if (usado[i]) continue; out.push(lista[i]); usado[i] = true;
    var b = lista[i]._prio; if (b.licao == null || fimDe(lista[i])) continue;
    for (var j = i + 1; j < lista.length; j++) {
      var c = lista[j]._prio;
      if (usado[j] || c.licao == null || c.book !== b.book || Math.abs(c.licao - b.licao) > 1 || fimDe(lista[j])) continue;
      out.push(lista[j]); usado[j] = true;
    }
  }
  out.forEach(function (a, k) { a._rank = fimDe(a) ? null : k + 1; });
  estado.alunos = out;
}
function alternaPrioridade() {
  var antes = {}; document.querySelectorAll('#alunos .al').forEach(function (c) { antes[c.dataset.raf] = c.getBoundingClientRect().top; });
  if (estado.prioridade) {
    estado.prioridade = false;
    estado.alunos.forEach(function (a) { a._rank = null; });
    estado.alunos.sort(function (x, y) { return (x._orig == null ? 9999 : x._orig) - (y._orig == null ? 9999 : y._orig); });
    estado.alunos.forEach(function (a) { delete a._orig; });
    aplicarFila();
  } else {
    estado.prioridade = true;
    ordenarPorPrioridade();
  }
  desenharTurma(); pintaFila();
  /* FLIP bem calmo (Pedro, 16/09/2026): cada cartão é "pego com a mão": levanta, inclina 2 a 3 graus, caminha devagar
     até o lugar novo e é pousado. Os cartões saem um depois do outro, para o professor enxergar a redistribuição.
     No fim, o som e um confete. Quem pediu menos movimento no sistema vê a troca direta. */
  var lento = !window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cards = [].slice.call(document.querySelectorAll('#alunos .al'));
  var moventes = [];
  cards.forEach(function (c) {
    var t0 = antes[c.dataset.raf]; if (t0 == null) return;
    var dy = t0 - c.getBoundingClientRect().top; if (Math.abs(dy) < 1) return;
    moventes.push({ c: c, dy: dy });
  });
  var fim = function () { if (estado.prioridade && moventes.length) { somDeConquista(); confeteDaFila(); try { if (window.FiskAvatarFesta) FiskAvatarFesta.viva({ selo: '✨', som: false, pequena: true }); } catch (e) {} } };
  var total = 0;
  if (lento && moventes.length && document.body.animate) {
    var DUR = 3200, PASSO = 140;
    moventes.forEach(function (m, k) {
      var ang = (m.dy > 0 ? -1 : 1) * (2 + (k % 3) * 0.5);   /* quem sobe inclina para um lado, quem desce para o outro */
      var sombra0 = '0 0 0 rgba(20,22,28,0)', sombra1 = '0 18px 36px rgba(20,22,28,.22)';
      m.c.style.position = 'relative'; m.c.style.zIndex = String(5 + Math.round(Math.abs(m.dy) / 40));
      var atraso = Math.min(k * PASSO, 1800);
      total = Math.max(total, atraso + DUR);
      var an = m.c.animate([
        { transform: 'translateY(' + m.dy + 'px) rotate(0deg) scale(1)', boxShadow: sombra0, offset: 0 },
        { transform: 'translateY(' + m.dy + 'px) rotate(' + ang + 'deg) scale(1.03)', boxShadow: sombra1, offset: 0.16 },
        { transform: 'translateY(0px) rotate(' + ang + 'deg) scale(1.03)', boxShadow: sombra1, offset: 0.84 },
        { transform: 'translateY(0px) rotate(0deg) scale(1)', boxShadow: sombra0, offset: 1 }
      ], { duration: DUR, delay: atraso, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'backwards' });
      an.onfinish = function () { m.c.style.position = ''; m.c.style.zIndex = ''; };
    });
    setTimeout(fim, total + 60);
  } else fim();
  var pri = document.querySelector('#alunos .al');
  if (pri && estado.prioridade) setTimeout(function () { var y = pri.getBoundingClientRect().top + window.scrollY - 90; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }, lento ? total + 100 : 0);
}
/* confete curto que cai por cima da fila quando ela termina de se organizar */
function confeteDaFila() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cores = ['#1d3685', '#d4e909', '#31a889', '#e11d74', '#f59e0b', '#6d28d9'];
  var caixa = document.createElement('div');
  caixa.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:999';
  document.body.appendChild(caixa);
  var larg = window.innerWidth;
  for (var i = 0; i < 90; i++) {
    var p = document.createElement('i');
    var w = 6 + Math.random() * 6;
    p.style.cssText = 'position:absolute;top:-20px;left:' + (Math.random() * larg) + 'px;width:' + w + 'px;height:' + (w * 0.45) + 'px;border-radius:2px;background:' + cores[i % cores.length];
    caixa.appendChild(p);
    var dx = (Math.random() - 0.5) * 220, gira = (Math.random() - 0.5) * 1080;
    p.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: 'translate(' + dx + 'px,' + (window.innerHeight * 0.85) + 'px) rotate(' + gira + 'deg)', opacity: 1, offset: 0.8 },
      { transform: 'translate(' + (dx * 1.2) + 'px,' + (window.innerHeight + 30) + 'px) rotate(' + (gira * 1.2) + 'deg)', opacity: 0 }
    ], { duration: 2200 + Math.random() * 1400, delay: Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'backwards' });
  }
  setTimeout(function () { caixa.remove(); }, 4300);
}
/* um arpejo curto de três notas quando a fila termina de se organizar (sem arquivo de áudio: o navegador sintetiza) */
function somDeConquista() {
  try {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    var ac = somDeConquista._ac || (somDeConquista._ac = new AC());
    if (ac.state === 'suspended') ac.resume();
    var t0 = ac.currentTime + 0.02;
    [[659.25, 0], [830.61, 0.11], [987.77, 0.22]].forEach(function (par) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.value = par[0];
      g.gain.setValueAtTime(0.0001, t0 + par[1]);
      g.gain.exponentialRampToValueAtTime(0.13, t0 + par[1] + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + par[1] + 0.42);
      o.connect(g); g.connect(ac.destination); o.start(t0 + par[1]); o.stop(t0 + par[1] + 0.45);
    });
  } catch (e) {}
}
/* A FALTA NA TURMA DE HOJE (Pedro, 16/09/2026): "Faltou" deixa o cartão cinza, manda para o fim da lista (depois
   dos atendidos) e escreve "a" na célula de hoje do card, só se ela estava vazia ou com o placeholder. O que a
   secretaria ou o professor já lançaram à mão no card manda. No plantão não há botão: lá não é aula. */
function hojeIsoTH() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
/* A AULA DE ONTEM (Pedro, 17/09/2026): quem não conseguiu preencher na aula lança até o fim do dia seguinte. O
   servidor só aceita ontem, só se o aluno não tem aula hoje, só em célula vazia, e registra o lançamento tardio. */
function ontemIsoTH() { var d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
/* estado.dia: a aula de outro dia escolhida na chamada das turmas kids e teens (aaaa-mm-dd; '' = hoje) */
function diaAlvoTH() { return estado.dia || (estado.ontem ? ontemIsoTH() : hojeIsoTH()); }
function rotDiaTH() {
  if (estado.dia) return 'de ' + estado.dia.split('-').reverse().slice(0, 2).join('/');
  return estado.ontem ? 'de ontem (' + ontemIsoTH().split('-').reverse().slice(0, 2).join('/') + ')' : 'de hoje';
}
/* KIDS E TEENS LANÇAM DEPOIS (Pedro, 12/11/2026): "os professores pediram muito que pudessem preencher as informações
   de aula depois da aula ou até outro dia; para turmas infantis essa regra não se aplicaria". A chamada das turmas do
   plano escolhe o dia da aula, de hoje até DIAS_DEPOIS_KIDS para trás (o mesmo PLANO_DIAS_DEPOIS do servidor, que
   confere). Presença, falta e o plano da semana passam a ser os daquele dia; o card só recebe em célula vazia ou com
   placeholder, como sempre, e a direção vê o que entrou depois na _lancadoDepois. */
var DIAS_DEPOIS_KIDS = 7;
function diasDaChamadaKids() {
  var out = [], sem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  for (var i = 0; i <= DIAS_DEPOIS_KIDS; i++) {
    var d = new Date(); d.setDate(d.getDate() - i);
    var iso = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    var br = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2);
    out.push({ iso: iso, rot: i === 0 ? 'Hoje (' + br + ')' : (i === 1 ? 'Ontem (' + br + ')' : sem[d.getDay()] + ' ' + br) });
  }
  return out;
}
function trocaDiaKids(iso) {
  if (Object.keys(pendCard()).length) { toast('Antes de trocar o dia, envie as presenças que ainda não foram para o card.'); desenharTurma(); return; }
  estado.dia = iso === hojeIsoTH() ? '' : iso;
  estado.faltas = {};
  estado.atendidos = lerAtendidos() || {};
  desenharTurma();
  if (ptEstado) { try { ptDesenha(); ptDesenhaAniv(); } catch (e) {} }   /* o plano e os aniversários da semana DAQUELE dia */
  toast(estado.dia ? '📅 Lançando a aula ' + rotDiaTH() + '. Presença e falta vão para a célula desse dia no card, se estiver vazia ou com o placeholder.' : '📅 De volta à aula de hoje.');
}
function alternaOntem() {
  estado.ontem = !estado.ontem;
  estado.faltas = {};
  try { estado.atendidos = JSON.parse(localStorage.getItem(chaveAtend()) || '{}') || {}; } catch (e) { estado.atendidos = {}; }
  if (estado.prioridade) ordenarPorPrioridade(); else aplicarFila();
  desenharTurma(); pintaFila();
  toast(estado.ontem ? '📅 Lançando a aula ' + rotDiaTH() + '. O que você marcar agora vai para a célula de ontem do card.' : '📅 De volta à aula de hoje.');
}
function faltouHoje(a) {
  if (estado.plantao) return false;
  var f = (estado.faltas || {})[a.raf];
  if (f === false) return false;
  if (f) return true;
  var cels = ((estado.dados[a.raf] || {}).situacao || {}).cels || [], h = diaAlvoTH();
  return cels.some(function (c) { return c && c.d === h && c.s === 'falta'; });
}
function fimDe(a) { return faltouHoje(a) ? 2 : (estado.atendidos[a.raf] ? 1 : 0); }
function marcarFalta(a) {
  estado.faltas = estado.faltas || {};
  var desfazer = faltouHoje(a);
  var antes = estado.faltas[a.raf];
  estado.faltas[a.raf] = !desfazer;
  reordenaComAnimacao(a);
  /* turma do plano: a falta também fica guardada para a tutoria (TutoriaPlano.js), que soma a ela o que a turma
     ticou naquele dia. Calado: se falhar, a falta no card continua valendo. */
  if (ptEstado) post({ action: 'planoTurmaFalta', escola: ptEstado.escola, turma: ptEstado.turma, raf: a.raf, nome: a.nome, livro: a.book, data: diaAlvoTH(), faltou: !desfazer }).catch(function () {});
  post({ action: 'plannerFalta', raf: a.raf, book: a.book, desfazer: desfazer }).then(function (r) {
    var c = r.card || {};
    if (c.escreveu != null) toast(desfazer ? '📇 Card: falta ' + rotDiaTH() + ' desfeita.' : '📇 Card: "a" (falta) na aula ' + rotDiaTH() + '.');
    else if (c.jaEstava) toast('📇 O card já tinha "' + c.jaEstava + '" na aula ' + rotDiaTH() + ' e não foi alterado.');
    else if (c.motivo) toast('📇 Card não alterado: ' + c.motivo + '.');
  }).catch(function (e) {
    if (ehDeRede(e)) { filaAcao('falta|' + a.raf, { action: 'plannerFalta', raf: a.raf, book: a.book, desfazer: desfazer }); toast('📴 Sem internet: guardei a falta e envio quando a rede voltar.'); return; }
    if (antes === undefined) delete estado.faltas[a.raf]; else estado.faltas[a.raf] = antes;
    reordenaComAnimacao(a);
    toast('⚠️ Não salvou a falta (' + e.message + '). Tente de novo.');
  });
}
function aplicarFila() {
  var plano = estado.plano, pos = {};
  if (plano && Array.isArray(plano.ordem)) plano.ordem.forEach(function (o, i) { pos[normNome(o.nome)] = { i: i, o: o }; });
  estado.alunos.forEach(function (a) { var p = pos[normNome(a.nome)]; a._plan = p ? p.o : null; if (a.visitante) return; a._pos = p ? p.i : 999; });   /* quem veio pela busca fica na ordem em que chegou, depois da turma */
  estado.alunos.sort(function (x, y) {
    var ax = fimDe(x), ay = fimDe(y);
    if (ax !== ay) return ax - ay;
    if (ax === 1) return (estado.atendidos[x.raf] || 0) - (estado.atendidos[y.raf] || 0);
    return x._pos - y._pos;
  });
}
/* ── O PLANEJADOR DENTRO DA TURMA DE HOJE (Pedro e Natália, 16/09/2026) ──
   O Planejador deixa de ser uma tela à parte. Aqui mesmo o professor ordena (por prioridade ou atendendo), escolhe
   a data da aula e SALVA o roteiro (a mesma aba `_planejamento`: no dia da aula a turma abre nessa ordem), copia a
   ordem simples e grava o PDF na pasta da turma. A "atividade do dia" saiu: o planner já diz onde o aluno está. */
function dataRoteiroPadrao() { var p = estado.plano; if (p && p.data && p.data >= hojeIsoTH()) return p.data; return hojeIsoTH(); }
function pintaFila() {
  if (ptEstado) { var fx = $('fila'); if (fx) { fx.hidden = true; fx.innerHTML = ''; } return; }   /* sem roteiro nem prioridade nas turmas do plano */
  var f = $('fila'); var plano = estado.plano;
  var nAt = Object.keys(estado.atendidos).length;
  f.className = 'fila-info roteiro' + (plano && plano.ordem && plano.ordem.length ? '' : ' sem');
  var info;
  var plTit;
  if (plano && plano.ordem && plano.ordem.length) {
    var na = estado.alunos.filter(function (a) { return a._plan; }).length;
    var d = plano.data ? plano.data.split('-').reverse().join('/') : '';
    plTit = 'Ordem salva' + (plano.hoje ? ' para hoje' : ' em ' + d);
    info = na + ' de ' + estado.alunos.length + ' alunos na ordem';
  } else { plTit = 'Sem ordem salva'; info = 'Os alunos estão na ordem do card'; }
  if (estado.prioridade) info = '⚡ Ordenados por prioridade · ' + info;
  if (estado.ontem) info = '<span class="rt-ontem">📅 <b>Lançando a aula de ontem (' + esc(ontemIsoTH().split('-').reverse().slice(0, 2).join('/')) + ')</b> · presença e falta vão para a célula de ontem do card, só se estiver vazia</span> · ' + info;
  if (nAt) info += ' · <b>' + nAt + ' atendido' + (nAt === 1 ? '' : 's') + '</b>';
  var prio = estado.alunos.length > 1 ? '<button type="button" class="prio-grande" data-prio>' + (estado.prioridade ? '↺ Voltar à ordem ' + (estado.plantao ? 'de chegada' : 'da turma') : '⚡ Ordenar por prioridade') + '</button>' : '';
  /* painel do Planejador (Pedro, 17/09): título e situação em cima; ordenar, data + salvar, e as saídas agrupadas.
     O "Lançar a aula de ontem" saiu da tela até algum professor pedir (o servidor continua aceitando). */
  /* O PROFESSOR VÊ O PLANEJADOR DE SEMPRE até as novidades abrirem (texto, ordem dos botões e desenho de antes) */
  if (!novidades()) {
    var infoV = plano && plano.ordem && plano.ordem.length ? '📋 <b>Ordem salva' + (plano.hoje ? ' para hoje' : ' em ' + esc(plano.data ? plano.data.split('-').reverse().join('/') : '')) + '</b> · ' + estado.alunos.filter(function (a) { return a._plan; }).length + ' de ' + estado.alunos.length + ' na ordem'
      : '📋 <b>Sem ordem salva.</b> Os alunos estão na ordem do card.';
    if (estado.ontem) infoV = '<span class="rt-ontem">📅 <b>Lançando a aula de ontem (' + esc(ontemIsoTH().split('-').reverse().slice(0, 2).join('/')) + ')</b> · presença e falta vão para a célula de ontem do card, só se estiver vazia</span> · ' + infoV;
    if (nAt) infoV += ' · <b>' + nAt + ' atendido' + (nAt === 1 ? '' : 's') + '</b>';
    f.innerHTML = '<div class="pl-topo"><span class="pl-tit">Planejador</span>' +
      '<button type="button" class="btn-recarrega pl-rec" data-recarrega title="Lê de novo o roteiro, as anotações e as marcas dos alunos">↻ Recarregar</button><span class="rt-info">' + infoV + '</span></div>' +
      '<div class="pl-acoes">' + prio.replace('class="prio-grande"', 'class="prio-grande' + (estado.prioridade ? ' on' : '') + '"') +
      (estado.plantao ? '' : '<div class="pl-salvar"><label class="rt-data">Aula de <input type="date" data-rtdata value="' + dataRoteiroPadrao() + '"></label>' +
        '<button type="button" class="rt-btn forte" data-rtsalva title="Guarda esta ordem para a aula da data escolhida">Salvar ordem</button></div>' +
        '<details class="pl-saidas pl-mais"><summary class="rt-btn">⋯ Mais</summary><div class="pl-mais-menu"><button type="button" class="rt-btn" data-rtcopia>📋 Copiar ordem</button>' +
        '<button type="button" class="rt-btn" data-rtpdf title="Grava o PDF da ordem na pasta da turma">💾 Salvar PDF na pasta da turma</button></div></details>') +
      '</div>';
  } else
  /* A MESMA CARA DO CARD DA CONVERSAÇÃO (Pedro, 28/11/2026: "padronizar o tamanho e a estética"): faixa colorida, o
     rótulo em pílula, o título grande, e os botões verdes à direita */
  /* A FAIXA DE BOTÕES NO PÉ (Pedro, 29/11/2026, mock-up C): o texto em cima, na mesma altura do card da conversação; embaixo,
     a data, o Salvar ordem e o Mais à esquerda, e à direita o Recarregar e o ? em bolinhas e o "Ordenar por prioridade" no
     canto inferior DIREITO, o mesmo lugar do "Ir para Conversações" */
  f.className += ' c-novo';
  f.innerHTML = '<div class="pl-topo"><span class="pl-ico">📋</span><div class="pl-txt"><span class="pl-tit">Planejador · ordem dos alunos</span>' +
    '<div class="pl-nome">' + esc(plTit) + '</div><span class="rt-info">' + info + '</span></div></div>' +
    '<div class="c-barra pl-acoes"><span class="c-esq">' +
    (estado.plantao ? '' : '<div class="pl-salvar"><label class="rt-data">Aula de <input type="date" data-rtdata value="' + dataRoteiroPadrao() + '"></label>' +
      '<button type="button" class="rt-btn forte" data-rtsalva title="Guarda esta ordem para a aula da data escolhida">Salvar ordem</button></div>' +
      '<details class="pl-saidas pl-mais"><summary class="rt-btn">⋯ Mais</summary><div class="pl-mais-menu"><button type="button" class="rt-btn" data-rtcopia>📋 Copiar ordem</button>' +
      '<button type="button" class="rt-btn" data-rtpdf title="Grava o PDF da ordem na pasta da turma">💾 Salvar PDF na pasta da turma</button></div></details>') +
    '</span><span class="c-dir"><button type="button" class="btn-recarrega pl-rec" data-recarrega title="Recarregar: lê de novo o roteiro, as anotações e as marcas dos alunos" aria-label="Recarregar">↻</button>' +
    prio.replace('class="prio-grande"', 'class="prio-grande' + (estado.prioridade ? ' on' : '') + '"') + '</span></div>';
  var topo = f.querySelector('.pl-topo'), cDir = f.querySelector('.c-dir'), bPrio = cDir && cDir.querySelector('.prio-grande');
  var DICA_PL = 'O Planejador decide a ORDEM dos alunos nesta tela: por prioridade, ou a que você arrastar. "Salvar ordem" guarda essa fila para a aula do dia.';
  if (topo && cDir) { topo.insertAdjacentElement('afterend', poeDica(cDir, DICA_PL)); if (bPrio) cDir.appendChild(bPrio); }
  else if (topo) topo.insertAdjacentElement('afterend', poeDica(topo, DICA_PL));   /* o professor: o "?" ao lado do título, como sempre (revisão de 29/11/2026) */
  var bp = f.querySelector('[data-prio]');
  if (bp) { bp.title = 'Atraso de conteúdo primeiro (4+ aulas = alta, 1 a 3 = média); dentro da faixa, quem espera a Exploration ou o Checking; faltas desempatam; mesma lição fica junta; atendidos e faltas no fim'; bp.addEventListener('click', function () { alternaPrioridade(); }); }
  f.querySelector('[data-recarrega]').addEventListener('click', function () { recarregarFila(this); });
  var bo = f.querySelector('[data-ontem]'); if (bo) bo.addEventListener('click', alternaOntem);
  var bs = f.querySelector('[data-rtsalva]'); if (bs) bs.addEventListener('click', function () { salvarRoteiro(this); });
  var bc = f.querySelector('[data-rtcopia]'); if (bc) bc.addEventListener('click', function () { copiarRoteiro(this); });
  var bd = f.querySelector('[data-rtpdf]'); if (bd) bd.addEventListener('click', function () { pdfRoteiro(this); });
  f.hidden = false;
}
function dataRoteiro() { var i = document.querySelector('[data-rtdata]'); return (i && i.value) || hojeIsoTH(); }
function ordemRoteiro() {
  return estado.alunos.filter(function (a) { return !faltouHoje(a); }).map(function (a) {
    var pr = null; try { pr = prioDados(a); } catch (e) {}
    return { nome: String(a.nome || '').replace(/\s*\([^)]*\)/g, '').trim(), raf: a.raf, nivel: (pr && pr.nivel) || (a._plan && a._plan.nivel) || '', nota: ((estado.dados[a.raf] || {}).planner || {}).obs || '', a: a };
  });
}
function salvarRoteiro(bt) {
  var ordem = ordemRoteiro(); if (!ordem.length) return;
  var data = dataRoteiro(), velho = bt.textContent;
  bt.disabled = true; bt.textContent = 'Salvando…';
  return post({ action: 'planejamentoSalva', escola: estado.escola, prof: estado.prof, turma: estado.turma, data: data,
    ordem: ordem.map(function (o) { return { nome: o.nome, nivel: o.nivel, atividade: '', nota: '' }; }) })
    .then(function (r) {
      bt.textContent = '✓ Ordem salva para ' + String(r.data || data).split('-').reverse().slice(0, 2).join('/');
      if ((r.data || data) === hojeIsoTH()) estado.plano = { data: r.data || data, hoje: true, quem: r.quem || '', ordem: ordem.map(function (o) { return { nome: o.nome, nivel: o.nivel }; }) };
      setTimeout(function () { bt.disabled = false; bt.textContent = velho; if ((r.data || data) === hojeIsoTH()) { aplicarFila(); pintaFila(); desenharTurma(); } }, 2200);
      return r;
    }).catch(function (e) {
      bt.disabled = false; bt.textContent = velho;
      if (ehDeRede(e)) {
        filaAcao('ordem|' + estado.escola + '|' + estado.prof + '|' + estado.turma + '|' + data, { action: 'planejamentoSalva', escola: estado.escola, prof: estado.prof, turma: estado.turma, data: data,
          ordem: ordem.map(function (o) { return { nome: o.nome, nivel: o.nivel, atividade: '', nota: '' }; }) });
        if (data === hojeIsoTH()) { estado.plano = { data: data, hoje: true, quem: (sessao() || {}).name || '', ordem: ordem.map(function (o) { return { nome: o.nome, nivel: o.nivel }; }) }; aplicarFila(); pintaFila(); desenharTurma(); }
        toast('📴 Sem internet: guardei a ordem e envio quando a rede voltar.'); return;
      }
      toast('⚠️ Não salvou a ordem (' + e.message + ').');
    });
}
function textoRoteiro() {
  var d = dataRoteiro().split('-').reverse().join('/');
  return 'Roteiro · ' + String(estado.turma || '').split('\n')[0] + ' · ' + d + '\n' + ordemRoteiro().map(function (o, i) { return (i + 1) + '. ' + o.nome; }).join('\n');
}
function copiarRoteiro(bt) {
  var txt = textoRoteiro(), velho = bt.textContent;
  var ok = function () { bt.textContent = '✓ Copiado'; setTimeout(function () { bt.textContent = velho; }, 1800); };
  (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(txt) : Promise.reject()).then(ok).catch(function () {
    var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    var foi = false; try { foi = document.execCommand('copy'); } catch (e) {} ta.remove();
    if (foi) ok(); else window.prompt('Copie o roteiro:', txt);
  });
}
function tituloNomeTH(n) { return String(n || '').toLowerCase().replace(/(^|[\s'’-])([a-zà-ÿ])/g, function (m, sep, c) { return sep + c.toUpperCase(); }).trim().replace(/\.+$/, ''); }
async function montarPdfRoteiro() {
  var PDF = PDFLib, W = 540, H = 780, M = 26, CW = W - 2 * M;
  var doc = await PDF.PDFDocument.create();
  var helv = await doc.embedFont(PDF.StandardFonts.Helvetica), bold = await doc.embedFont(PDF.StandardFonts.HelveticaBold), ital = await doc.embedFont(PDF.StandardFonts.HelveticaOblique);
  var PILL_L = PDF.rgb(0.855, 0.925, 0.98), BD = PDF.rgb(0.169, 0.302, 0.439), DARK = PDF.rgb(0.133, 0.243, 0.353), SOFT = PDF.rgb(0.949, 0.965, 0.98),
      INK = PDF.rgb(0.12, 0.12, 0.12), GRAY = PDF.rgb(0.42, 0.46, 0.5), WHITE = PDF.rgb(1, 1, 1);
  var PRICO = { alta: PDF.rgb(0.75, 0.22, 0.17), media: PDF.rgb(0.72, 0.53, 0.04), emdia: PDF.rgb(0.15, 0.53, 0.43) };
  var page, y;
  function um(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().replace(/[^\x20-\x7e\xa0-\xff]/g, ''); }
  function fit(t, f, s, max) { t = um(t); while (t.length > 1 && f.widthOfTextAtSize(t, s) > max) t = t.slice(0, -2) + '…'; return t; }
  function wrap(t, f, s, max) { var out = [], a = ''; um(t).split(' ').forEach(function (w) { var tt = a ? a + ' ' + w : w; if (f.widthOfTextAtSize(tt, s) > max) { if (a) out.push(a); a = w; } else a = tt; }); if (a) out.push(a); return out; }
  function caixa(x, top, w, h, o) { page.drawRectangle(Object.assign({ x: x, y: top - h, width: w, height: h }, o)); }
  function nova(primeira) {
    page = doc.addPage([W, H]); y = H - M;
    if (primeira) {
      caixa(M, y, CW, 26, { color: PILL_L, borderColor: BD, borderWidth: 1 });
      var t = 'ROTEIRO DE ATENDIMENTO'; page.drawText(t, { x: (W - bold.widthOfTextAtSize(t, 12.5)) / 2, y: y - 17, size: 12.5, font: bold, color: DARK }); y -= 36;
      [['Professor(a): ', tituloNomeTH(estado.prof)], ['Turma: ', String(estado.turma || '').split('\n')[0]], ['Data da aula: ', dataRoteiro().split('-').reverse().join('/')]].forEach(function (c) {
        page.drawText(c[0], { x: M, y: y - 10, size: 9.5, font: bold, color: INK });
        page.drawText(fit(c[1], helv, 9.5, CW - 90), { x: M + bold.widthOfTextAtSize(c[0], 9.5), y: y - 10, size: 9.5, font: helv, color: INK }); y -= 15;
      });
      y -= 8;
    }
    caixa(M, y, CW, 15, { color: PILL_L, borderColor: BD, borderWidth: 1 });
    page.drawText('#', { x: M + 7, y: y - 10.5, size: 8, font: bold, color: DARK });
    page.drawText('ALUNO', { x: M + 30, y: y - 10.5, size: 8, font: bold, color: DARK });
    page.drawText('ONDE ESTÁ NO PLANNER', { x: M + 232, y: y - 10.5, size: 8, font: bold, color: DARK });
    y -= 18;
  }
  nova(true);
  ordemRoteiro().forEach(function (o, i) {
    var a = o.a, plano = planoDe(a.book), onde = '';
    try { var ps = posicaoDe(a, plano, ctxDe(a)); onde = (a.book ? a.book + ' · ' : '') + ps.rot + (ps.tema ? ' · ' + ps.tema : ''); } catch (e) {}
    var atras = Number(a.aulasAtraso) || 0; if (atras > 0) onde += ' · ' + atras + ' aula' + (atras === 1 ? '' : 's') + ' atrás';
    var L = wrap(onde, helv, 8, CW - 238), N = o.nota ? wrap(o.nota, ital, 7.5, CW - 238) : [];
    var h = Math.max(24, 12 + L.length * 10 + N.length * 9 + 4);
    if (y - h < M + 8) nova(false);
    if (i % 2 === 1) caixa(M, y, CW, h, { color: SOFT });
    caixa(M + 3, y - (h - 17) / 2, 17, 17, { color: PRICO[o.nivel] || GRAY });
    var rs = String(i + 1); page.drawText(rs, { x: M + 3 + (17 - bold.widthOfTextAtSize(rs, 9)) / 2, y: y - (h - 17) / 2 - 12, size: 9, font: bold, color: WHITE });
    page.drawText(fit(o.nome, bold, 9.5, 196), { x: M + 30, y: y - 14, size: 9.5, font: bold, color: INK });
    var yy = y - 14;
    L.forEach(function (l) { page.drawText(l, { x: M + 232, y: yy, size: 8, font: helv, color: INK }); yy -= 10; });
    N.forEach(function (l) { page.drawText(l, { x: M + 232, y: yy, size: 7.5, font: ital, color: GRAY }); yy -= 9; });
    y -= h + 3;
  });
  return await doc.save();
}
function pdfRoteiro(bt) {
  if (!window.PDFLib) { toast('⚠️ A biblioteca de PDF não carregou. Recarregue a página.'); return; }
  if (typeof fiskEnviarParaPasta !== 'function') { toast('⚠️ O envio ao Drive não carregou. Recarregue a página.'); return; }
  var prof = tituloNomeTH(estado.prof), dm = dataRoteiro().split('-').reverse().slice(0, 2).join('.');
  fiskEnviarParaPasta(bt, async function () {
    var bytes = await montarPdfRoteiro();
    return { token: token(), tipo: 'turma', escola: estado.escola, professor: estado.prof, turma: estado.turma,
      filename: 'Plano de aula do dia ' + dm + (prof ? ' - Prof ' + prof : '') + '.pdf', bytes: bytes,
      substituiPrefixo: 'Plano de aula do dia ', substituiSufixo: prof ? (' - Prof ' + prof + '.pdf') : '.pdf' };
  }).catch(function () {});
}
/* ── recarregar a fila (Pedro, 14/09/2026) ──
   O professor abre a Turma, percebe que não fez o plano, monta a fila no
   Planejador (outra aba) e volta: a ordem, as anotações e as marcas são lidas
   de novo sem recarregar a página (os atendidos ficam). Pelo botão, ou
   sozinho ao voltar para esta aba depois de ter aberto o Planejador por aqui. */
function recarregarFila(bt) {
  if (!estado.alunos.length || estado.recarregando) return;
  if (bt && estado.aberto && !window.confirm('Há um Checking aberto: recarregar descarta o que ainda não foi registrado. Continuar?')) return;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   /* a anotação em digitação salva antes */
  estado.recarregando = true;
  if (bt) { bt.disabled = true; bt.textContent = '↻ Recarregando…'; }
  var turma = estado.turma, escola = estado.escola, prof = estado.prof;
  Promise.all([
    post({ action: 'plannerTurma', alunos: estado.alunos.map(function (a) { return { raf: a.raf, book: a.book, turma: turma }; }) }),
    post({ action: 'planejamentoLe', escola: escola, prof: prof, turma: turma }).catch(function () { return { plano: null }; })
  ]).then(function (rs) {
    if (estado.turma !== turma || estado.escola !== escola) return;
    estado.dados = rs[0].alunos || estado.dados;
    estado.recursos = rs[0].recursos || estado.recursos;
    estado.plano = rs[1] && rs[1].plano || null;
    estado.atendidos = lerAtendidos();
    aplicarFila(); pintaFila(); desenharTurma();
    if (aguia.ov) desenhaAguia();
    toast(estado.plano ? '✓ Fila do Planejador e anotações atualizadas' : 'Ainda não há fila salva no Planejador para esta turma');
  }).catch(function (e) {
    if (bt) { bt.disabled = false; bt.textContent = '↻ Recarregar'; }
    toast('⚠️ Não recarreguei: ' + e.message);
  }).then(function () { estado.recarregando = false; });
}
/* A MINHA AULA SE ATUALIZA SOZINHA (27/10/2026, Pedro: o professor abre no computador e no celular, e as marcas de um
   aparelho têm de aparecer no outro). Relê o planner da turma ao VOLTAR para a aba (depois de 45 s fora) e a cada
   90 s com ela aberta, e redesenha só o cartão do aluno que mudou. Não roda com anotação em digitação, Checking
   aberto ou marca a caminho do servidor, e o que ainda está a caminho é reaplicado por cima (aplicaPendentes). */
var _autoUlt = Date.now(), _autoRodando = false;
/* as travas das duas atualizações (a completa de 90 s e a leve de 15 s) */
function podeAtualizar() {
  if (!estado.alunos.length || estado.recarregando || estado.aberto || estado.plantao) return false;
  var foco = document.activeElement;
  if (foco && /^(TEXTAREA|INPUT|SELECT)$/.test(foco.tagName) && foco.closest('#alunos')) return false;
  if (Object.keys(pendentes).some(function (r) { return Object.keys(pendentes[r] || {}).length; })) return false;
  if (aguia.ov || filaMinhas().length) return false;   /* planner completo aberto, ou marca da fila sem internet que o servidor ainda não tem */
  return true;
}
function atualizaSozinha() {
  if (_autoRodando || !podeAtualizar()) return;
  _autoRodando = true; _autoUlt = Date.now();
  var turma = estado.turma, pedido = _turmaPedido;
  return post({ action: 'plannerTurma', alunos: estado.alunos.map(function (a) { return { raf: a.raf, book: a.book, turma: turma }; }) }).then(function (r) {
    if (pedido !== _turmaPedido || estado.turma !== turma || !r || !r.alunos) return;
    var mudou = [];
    estado.alunos.forEach(function (a) {
      var novo = r.alunos[a.raf]; if (!novo) return;
      if (novo.planner) novo.planner = aplicaNotasPendentes(a.raf, aplicaPendentes(a.raf, novo.planner));
      var assin = function (d) { d = d || {}; return JSON.stringify([d.planner || null, d.feitos || null, d.evidencia || null, d.hist || null, d.atividades || null]); };   /* a situação traz hora: fora */
      if (assin(novo) !== assin(estado.dados[a.raf])) { estado.dados[a.raf] = novo; mudou.push(a); }
    });
    if (!mudou.length) return;
    if (ptEstado) desenharTurma(); else mudou.forEach(redesenhar);
  }).catch(function () { return false; }).then(function (r) { _autoRodando = false; return r; });   /* false = falhou: o poller abre o passo */
}
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible' && Date.now() - _autoUlt > 45000) atualizaSozinha();
});
/* SÓ NA ABA VISÍVEL (auditoria de 30/10/2026): os três relógios que falam com o backend (a releitura de 90 s, as novidades
   de 15 s e a fila das marcas) passam pelo fiskPollVisivel do kit: a aba escondida não pede nada, ao voltar pede na hora se
   já venceu, e uma falha dobra o intervalo (até 8×) até a próxima resposta boa. */
fiskPollVisivel(function () { if (Date.now() - _autoUlt > 85000) return atualizaSozinha(); }, 30000);
/* AS BOLINHAS DO ALUNO EM ~20 s (27/10/2026, Pedro: "os alunos marcam bolinhas, mas demora para aparecer no planner do
   professor"). O aluno grava na hora; quem demorava era esta tela, que só relia a turma a cada 90 s. A cada 15 s ela
   pergunta à rota leve `plannerNovidades` (backend 775) quem teve o planner carimbado desde a última pergunta, e
   recebe o planner só desses. `_novDesde` é do relógio do SERVIDOR (a resposta traz `agora`); a 1ª pergunta depois
   de abrir a turma volta 90 s, para cobrir o tempo que o próprio plannerTurma levou. A completa de 90 s continua:
   a metade da plataforma (atividade feita, áudio ouvido) não mora na aba do planner. */
var _novDesde = 0, _novRodando = false, _novUlt = 0;
function buscaNovidades() {
  if (_novRodando || !_novDesde || _autoRodando || !podeAtualizar()) return;
  _novRodando = true; _novUlt = Date.now();
  var turma = estado.turma, pedido = _turmaPedido;
  return post({ action: 'plannerNovidades', desde: _novDesde, alunos: estado.alunos.map(function (a) { return { raf: a.raf, book: a.book }; }) }).then(function (r) {
    if (pedido !== _turmaPedido || estado.turma !== turma || !r || !r.ok) return;
    if (!podeAtualizar()) return;   /* o professor tocou numa bolinha no meio: fica para a próxima, sem andar o relógio */
    _novDesde = (Number(r.agora) || Date.now()) - 15000;   /* folga: gravação que começou antes do `agora` pode chegar depois */
    var mudou = [];
    Object.keys(r.mudou || {}).forEach(function (raf) {
      var a = estado.alunos.filter(function (x) { return String(x.raf).trim().toUpperCase() === raf; })[0];
      var d = a && estado.dados[a.raf]; if (!d) return;
      var pl = aplicaNotasPendentes(a.raf, aplicaPendentes(a.raf, r.mudou[raf]));
      if (JSON.stringify(pl) !== JSON.stringify(d.planner || null)) { d.planner = pl; mudou.push(a); }
    });
    if (!mudou.length) return;
    if (ptEstado) desenharTurma(); else mudou.forEach(redesenhar);
  }).catch(function () { return false; }).then(function (r) { _novRodando = false; return r; });
}
fiskPollVisivel(function () { if (Date.now() - _novUlt > 15000) return buscaNovidades(); }, 5000);
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible' && Date.now() - _novUlt > 5000) buscaNovidades();
});
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible' || !estado.foiAoPlanejador) return;
  estado.foiAoPlanejador = false;
  if (estado.aberto || aguia.ov) return;   /* não mexe na tela com um Checking ou o planner completo abertos */
  recarregarFila(null);
});
/* O cartão DESCE à vista (Pedro, 14/09/2026): antes a lista era redesenhada e
   o cartão sumia do lugar de uma vez. Agora cada cartão guarda onde estava,
   a lista é redesenhada na ordem nova, e todos deslizam da posição antiga
   para a nova (FLIP): o atendido desce por cima, com sombra, e os outros
   sobem. Quem pediu menos movimento no sistema vê a troca direta. */
/* SEM BOLINHA NÃO HÁ ATENDIMENTO (Pedro, 08/10/2026): o professor não pode dar por atendido o aluno em quem não
   registrou nada hoje. Vale a marca dele (a metade do professor, ou a do aluno fechada por ele) e o Checking, com o
   carimbo de hoje; a marca que o aluno fez sozinho no portal não conta. Desfazer o atendido continua livre. */
function profMarcouHoje(a) {
  var pl = ((estado.dados[a.raf] || {}).planner) || {}, ini = new Date(); ini.setHours(0, 0, 0, 0); ini = ini.getTime();
  var it = pl.itens || {}, ck = pl.checking || {};
  return Object.keys(it).some(function (k) { var v = it[k] || {}; return (v.p && Number(v.pt) >= ini) || (v.a && v.aq && Number(v.at) >= ini); }) ||
         Object.keys(ck).some(function (k) { var c = ck[k] || {}; return c.feito && Number(c.quando) >= ini; });
}
function atender(a) {
  /* livro sem gabarito transcrito não tem bolinha para marcar: ali a trava não entra */
  if (!estado.atendidos[a.raf] && planoDe(a.book) && !profMarcouHoje(a)) {
    toast('Marque antes o que ' + (String(a.nome || '').trim().split(/\s+/)[0] || 'o aluno') + ' fez hoje: sem nenhuma bolinha ou Checking não dá para dar o aluno como atendido.', 6000);
    return;
  }
  if (estado.atendidos[a.raf]) delete estado.atendidos[a.raf]; else estado.atendidos[a.raf] = Date.now();
  guardaAtendidos();
  if (estado.atendidos[a.raf]) tutRegistra(a, 'atendido');
  reordenaComAnimacao(a, true);
}
/* TUTORIA → DIÁRIO DE BORDO (Pedro, 05/10/2026). No plantão, o aluno atendido entra sozinho no Diário de Bordo
   da escola (a planilha do Drive), na sessão do horário, com o que foi marcado no planner dele. O card NÃO muda:
   tutoria não é aula. A linha nasce na primeira bolinha marcada e é completada no "Aluno atendido", que também
   manda uma linha ao E-counseling do aluno, uma vez por dia. Tudo calado: falha aqui não atrapalha o atendimento. */
var tutLancado = {};
function tutRegistra(a, motivo) {
  if (!estado.plantao || !a || !a.raf) return;
  var desfaz = motivo === 'desfaz';
  if (desfaz && !tutLancado[a.raf]) return;
  tutLancado[a.raf] = !desfaz;
  post({ action: 'tutoriaRegistrar', raf: a.raf, book: a.book || '', escola: estado.escola, desfaz: desfaz ? 1 : 0 }).then(function (r) {
    if (desfaz || !r || !r.aluno) return;
    if (r.novo) toast('📒 ' + String(r.aluno.nome).split(' ')[0] + ' entrou no Diário de Bordo (' + r.hora + ')');
    if (motivo !== 'atendido') return;
    var d = new Date(), k = 'th:tutcsl:' + a.raf + ':' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) {}
    fiskCounseling({ escola: r.aluno.escola, professor: r.aluno.prof, turma: r.aluno.turma, aluno: r.aluno.nome, origem: 'tutoria',
                     campos: { estagio: r.aluno.book || '', hora: r.hora, atividades: r.atividades || '' } });
  }).catch(function () { if (!desfaz) tutLancado[a.raf] = false; });
}
function reordenaComAnimacao(a, foiAtender) {
  if (ptEstado) { desenharTurma(); return; }   /* turma do plano: todos ao mesmo tempo, ninguém muda de lugar */
  var antes = {};
  document.querySelectorAll('#alunos .al').forEach(function (el) { antes[el.dataset.raf] = el.getBoundingClientRect().top; });
  if (estado.prioridade) ordenarPorPrioridade(); else aplicarFila(); reposicionar(a); pintaFila();
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cartoes = Array.prototype.slice.call(document.querySelectorAll('#alunos .al'));
  var maior = 0;
  if (!quieto) {
    cartoes.forEach(function (el) {
      var t0 = antes[el.dataset.raf]; if (t0 == null) return;
      var dy = t0 - el.getBoundingClientRect().top; if (Math.abs(dy) < 1) return;
      maior = Math.max(maior, Math.abs(dy));
      el.style.transition = 'none'; el.style.transform = 'translateY(' + dy + 'px)';
      if (el.dataset.raf === a.raf) { el.style.position = 'relative'; el.style.zIndex = '3'; el.style.boxShadow = '0 22px 48px rgba(15,31,78,.28)'; }
    });
    void document.body.offsetHeight;   /* o navegador pinta a posição antiga antes de soltar */
    var dur = Math.min(450, 300 + maior / 10);   /* revisão de 30/11/2026: acontece a cada aluno atendido; era 650 a 1500 ms */
    cartoes.forEach(function (el) {
      if (!el.style.transform) return;
      el.style.transition = 'transform ' + dur + 'ms cubic-bezier(.77,0,.175,1), box-shadow ' + dur + 'ms ease';
      el.style.transform = '';
      if (el.dataset.raf === a.raf) el.style.boxShadow = '';
    });
    setTimeout(function () { cartoes.forEach(function (el) { el.style.transition = ''; el.style.position = ''; el.style.zIndex = ''; el.style.boxShadow = ''; }); }, dur + 60);
  }
  /* depois que ele desceu, o próximo da fila fica à vista */
  if (estado.atendidos[a.raf] || faltouHoje(a)) setTimeout(function () {
    var prox = document.querySelector('#alunos .al:not(.atendido):not(.faltou)');
    if (prox) { var r = prox.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight * .6) prox.scrollIntoView({ block: 'start', behavior: quieto ? 'auto' : 'smooth' }); }
  }, quieto ? 0 : Math.min(1500, 650 + maior / 8) + 80);
}

function sessao() { try { return JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) { return null; } }
function token() { var s = sessao(); return (s && s.token) || ''; }
function status(msg, err) { var el = $('status'); el.textContent = msg || ''; el.className = 'status' + (err ? ' err' : ''); el.hidden = !msg; }
/* o mesmo status, com HTML já escapado por quem chama (a lista dos alunos sem RAF leva link) */
function statusHtml(html, err) { var el = $('status'); el.innerHTML = html || ''; el.className = 'status' + (err ? ' err' : ''); el.hidden = !html; }
/* O CONTADOR DE SEGUNDOS (auditoria de 30/10/2026, A6): fiskEsperando do kit no status, em toda leitura que segura a
   tela. Um de cada vez: a espera nova encerra a anterior, e `esperaFim()` encerra no sucesso E no erro. */
var _thEsperaFim = null;
/* as novidades de nov/2026 (card da aula com o "Ir", conversação, Planejador novo) só para a direção até janeiro */
function novidades() { return typeof fiskNovidades === 'function' && fiskNovidades(); }
/* o carregamento com animação (Pedro, 28/11/2026: "atualmente é só uma frase"): a rodinha e a barra correndo ao lado */
function espera(frases) { esperaFim(); _thEsperaFim = fiskEsperando(function (t) { if (!novidades()) { status(t); return; } status(String(t).replace(/^🔄\s*/, '')); $('status').classList.add('esperando'); }, frases); }
function esperaFim() { if (_thEsperaFim) { _thEsperaFim(); _thEsperaFim = null; } var el = $('status'); if (el) el.classList.remove('esperando'); }
function get(params) {
  params.token = token();
  var qs = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
  return fiskFetch(EP + '?' + qs).then(function (j) { if (j && (j.erro || j.error)) throw new Error(j.erro || j.error); return j; });
}
/* O CONTEXTO DO CLIQUE (revisão de 29/11/2026): o dia (ontem, o dia escolhido do plano), o `plano` e o `semCard` do
   plantão são postos aqui, no clique. Uma ação que volta da fila de sem-internet já traz os do momento em que foi feita
   (`_fila`) e não é recalculada com o que a tela mostra na hora de enviar. */
function postContexto(body) {
  if (body.action === 'plannerProf' && estado.plantao) body.semCard = true;
  if ((body.action === 'plannerProf' || body.action === 'plannerFalta') && estado.ontem && !estado.plantao) body.data = ontemIsoTH();
  /* a turma do plano: o servidor só aceita outro dia com `plano` (até PLANO_DIAS_DEPOIS dias) */
  if ((body.action === 'plannerFalta' || body.action === 'plannerPresenca' || body.action === 'plannerPresencaLote') && ptEstado && !estado.plantao) { body.plano = 1; if (estado.dia && !body.data) body.data = estado.dia; }
  if (body.action === 'plannerFalta' && !body.quem) body.quem = (sessao() || {}).name || estado.prof || '';   /* plantão não é aula: o card não muda (Pedro, 16/09/2026) */
  return body;
}
/* RECUSA OU TROPEÇO? (28/12/2026, auditoria: a marca guardada sem internet era descartada). `recusa` só quando o servidor leu
   o pedido e disse não. "Ocupado", exceção do Apps Script e página de erro do Google (que nem chega aqui: o fiskJson
   lança sem `recusa`) são passageiros: o mesmo pedido entra na próxima tentativa. */
function erroDoServidor(j) {
  var m = String((j && (j.erro || j.error)) || ''), e = new Error(m || 'Não consegui.');
  e.recusa = !!m && !/ocupado|^\s*(exception|\w*error)\b|timed? ?out|tempo limite|servi[cç]o|service|tente de novo/i.test(m);
  return e;
}
function post(body, opcoes) {
  var daFila = body._fila; delete body._fila;
  if (body.action === 'planoTurmaMarca') _ptLidas = {};   /* a leitura guardada da turma ficou velha (ptLeTurma) */
  if (!daFila) { postContexto(body); filaTiraIgual(body); }
  body.token = token();
  return fiskFetch(EP, body, opcoes)
    .then(function (j) { if (!j || j.ok === false) throw erroDoServidor(j); return j; })
    .then(function (j) {
      /* a primeira marca do monitor no planner do aluno já é a presença dele na tutoria */
      if (body.action === 'plannerProf' && estado.plantao && body.raf && !tutLancado[body.raf]) {
        var al = estado.alunos.filter(function (x) { return x.raf === body.raf; })[0];
        if (al) tutRegistra(al, 'marca');
      }
      return j;
    });
}
/* A LEITURA DA TURMA, UMA SÓ (29/12/2026): as anotações, o plano de Kids e Teens e o checklist do projeto
   (assets/projeto-turma.js) pedem a mesma planoTurmaLe ao abrir a turma; os pedidos dos mesmos 5 s dividem a resposta. */
var _ptLidas = {};
function ptLeTurma(escola, turma) {
  var k = escola + '|' + turma, g = _ptLidas[k];
  if (g && Date.now() - g.t < 5000) return g.p;
  var p = post({ action: 'planoTurmaLe', escola: escola, turma: turma });
  _ptLidas[k] = { t: Date.now(), p: p };
  p.catch(function () { if (_ptLidas[k] && _ptLidas[k].p === p) delete _ptLidas[k]; });
  return p;
}
/* o "?" e o texto que ele abre: o texto nasce escondido e aparece só quando alguém pergunta */
function poeDica(onde, texto) {
  var b = document.createElement('button'); b.type = 'button'; b.className = 'dica'; b.textContent = '?';
  b.setAttribute('aria-label', 'O que é isto'); b.title = texto;
  var tx = document.createElement('div'); tx.className = 'dica-tx'; tx.textContent = texto; tx.hidden = true;
  b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); tx.hidden = !tx.hidden; });
  onde.appendChild(b);
  return tx;
}
function toast(msg, ms) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, ms || 3200); }
/* A BOLINHA QUE NÃO FOI PARA O CARD (08/10/2026). A marca acende na tela mesmo quando o card não muda, e o professor
   saía achando que a presença estava lançada: a secretaria de Taubaté achou as aulas só com o previsto. O caso
   principal é o planner preenchido FORA DO DIA DE AULA do aluno (o card só recebe a aula de hoje, decisão de
   18/09): esse abre um pop-up, uma vez por turma, e depois vira aviso curto por aluno. "Já estava" não avisa: é a
   segunda bolinha do mesmo dia. */
var avisouCardTH = {};
function popupForaDoDiaTH() {
  var ov = document.createElement('div');
  ov.style.cssText = 'position:fixed;inset:0;z-index:200;background:rgba(15,23,60,.55);display:flex;align-items:center;justify-content:center;padding:1rem';
  var cx = document.createElement('div');
  cx.style.cssText = 'background:#fff;border-radius:1.2rem;max-width:30rem;padding:1.4rem 1.5rem;box-shadow:0 18px 50px rgba(0,0,0,.35);text-align:center';
  var h = document.createElement('div'); h.style.cssText = 'font-weight:900;font-size:1.1rem;color:#1d3685;margin-bottom:.6rem';
  h.textContent = '📇 Nada foi lançado no card';
  var p = document.createElement('p'); p.style.cssText = 'margin:0 0 1.1rem;line-height:1.45;color:#2b3350';
  p.textContent = 'Você está preenchendo o planner fora do dia de aula deste aluno. As marcas ficam salvas no planner, mas a presença só vai para o card no próprio dia da aula. Se o aluno veio, lance a aula direto no card.';
  var b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'Entendi';
  b.addEventListener('click', function () { ov.remove(); });
  cx.appendChild(h); cx.appendChild(p); cx.appendChild(b); ov.appendChild(cx); document.body.appendChild(ov); b.focus();
}
function avisoCardTH(a, c) {
  if (!c || c.escreveu != null || c.jaEstava || !c.motivo) return;
  var m = String(c.motivo), pri = String(a.nome || '').trim().split(/\s+/)[0] || 'este aluno';
  var foraDoDia = /sem aula (hoje|ontem)|só dá para lançar/.test(m);
  var k = a.raf + '|' + m + '|' + (estado.ontem ? 'o' : 'h');
  if (avisouCardTH[k]) return; avisouCardTH[k] = 1;
  if (foraDoDia) {
    var kt = 'popup|' + estado.turma + '|' + (estado.ontem ? 'o' : 'h');
    if (!avisouCardTH[kt]) { avisouCardTH[kt] = 1; popupForaDoDiaTH(); return; }
    toast('📇 ' + pri + ': fora do dia de aula, nada foi para o card.', 4500);
    return;
  }
  toast('📇 ' + pri + ': a presença NÃO foi para o card (' + (/não encontrado/.test(m) ? 'não achei o aluno no card' : m) + '). Lance direto no card.', 7000);
}
function esc(s) { return fiskEsc(String(s == null ? '' : s)); }
function rafTag(a) { return a && a.raf ? '<button type="button" class="raf-tag" data-raf-copia="' + esc(a.raf) + '" title="RAF do aluno · toque para copiar">RAF ' + esc(a.raf) + '</button>' : ''; }
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-raf-copia]'); if (!b) return;
  e.stopPropagation();
  var raf = b.getAttribute('data-raf-copia'), ok = function () { b.classList.add('copiado'); b.textContent = '✓ copiado'; setTimeout(function () { b.classList.remove('copiado'); b.textContent = 'RAF ' + raf; }, 1400); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(raf).then(ok, function () {});
}, true);
function planoDe(book) { return window[planoGlobal(book)] || null; }

/* ── a cascata, a mesma do Planejador ── */
function montarSelect(sel, ph, itens) {
  sel.innerHTML = '<option value="" disabled selected>' + ph + '</option>' +
    itens.map(function (i) { return '<option value="' + esc(i.v) + '">' + esc(i.t) + '</option>'; }).join('');
  sel.disabled = false;
}
/* A MINHA AULA É DE TODOS desde 17/09/2026; a trava do lançamento (datas por escola e o piloto) saiu em 31/10/2026
   (auditoria de 30/10, M5): quem estava sem escola na _profs via "em piloto" sem explicação. Sem escola, a cascata
   abre do mesmo jeito e o status diz a causa e a porta. */
function initCascata() {
  var selEscola = $('selEscola'), selProf = $('selProf'), selTurma = $('selTurma');
  /* quem entrou já diz a escola e o professor (pedido do Pedro, 13/09): a
     cascata se preenche sozinha e só a turma fica para escolher; e se o
     relógio bate com o horário de uma turma, ela já vem escolhida */
  var s = sessao() || {};
  var eu = s.master ? (function () { try { return (JSON.parse(localStorage.getItem('fisk_actas') || 'null') || {}).name || ''; } catch (e) { return ''; } })() : (s.name || '');
  var minhas = Array.isArray(s.escolas) ? s.escolas : (s.escolas ? String(s.escolas).split(/[,;]/).map(function (x) { return x.trim(); }) : []);
  if (!minhas.length && !s.master) status('⚠️ Sua conta está sem escola cadastrada: peça à direção para cadastrar sua escola. Até lá, escolha a escola, o professor e a turma aqui.', true);
  /* RÁPIDO (Pedro, 15/09/2026): as listas de escolas, professores e turmas ficam guardadas no aparelho e a cascata se
     monta na hora com elas; a leitura do card corre por trás e só troca as opções se algo mudou. A escola e o professor
     vêm de quem entrou; a turma, SÓ pelo horário: fora da aula nenhuma turma abre sozinha (a última vista não volta mais). */
  /* A TURMA PEDIDA PELO LINK (26/10/2026): o Planejador foi aposentado e o endereço dele encaminha para cá com
     #t=escola|professor|linha (o link da célula e da barra lateral do card). Vale uma vez, antes do horário. */
  var pedida = null;
  if (location.hash.indexOf('#t=') === 0) {
    var pr = decodeURIComponent(location.hash.slice(3)).split('|');
    if (pr[0] && pr[1] && pr[2]) pedida = { escola: pr[0], prof: pr[1], linha: String(pr[2]) };
    history.replaceState(null, '', location.pathname + location.search);
  }
  /* AS LISTAS GUARDADAS VALEM POR UM TEMPO (auditoria de 30/10/2026, A6): escolas e professores mudam raramente (6 h),
     turmas um pouco mais (1 h). Fresca, a lista guardada é a lista, sem reler o card; vencida, pinta na hora e relê por
     trás, como antes. Formato {t, v}; o formato antigo (vetor puro) conta como vencido. Sem lista guardada, o status
     conta os segundos. */
  var LISTA_V = 'th:lista:', LISTA_VALE = { escolas: 6 * 3600000, profs: 6 * 3600000, turmas: 3600000 };
  var LISTA_FRASE = { escolas: 'Lendo as escolas no card…', profs: 'Lendo os professores no card…', turmas: 'Lendo as turmas no card…' };
  function lista(chave, params, campo, pinta) {
    var guardada = null, fresca = false, tipo = chave.split(':')[0];
    try {
      var g = JSON.parse(localStorage.getItem(LISTA_V + chave) || 'null');
      if (Array.isArray(g)) guardada = g;
      else if (g && Array.isArray(g.v)) { guardada = g.v; fresca = Date.now() - (g.t || 0) < (LISTA_VALE[tipo] || 3600000); }
    } catch (e) {}
    if (guardada && guardada.length) { pinta(guardada, true); if (fresca) return; }
    else espera([LISTA_FRASE[tipo] || 'Lendo o card…', 'O card está demorando, mas vem…', 'Ainda lendo o card… em dias de card lento passa de 30 s']);
    get(params).then(function (j) {
      if (!guardada || !guardada.length) esperaFim();
      var nova = j[campo] || [];
      try { localStorage.setItem(LISTA_V + chave, JSON.stringify({ t: Date.now(), v: nova })); } catch (e) {}
      if (!guardada || JSON.stringify(guardada) !== JSON.stringify(nova)) pinta(nova, false);
    }).catch(function (e) { if (!guardada || !guardada.length) { esperaFim(); erro(e); } });
  }
  function escolhe(sel, valor) {
    if (!valor || !Array.prototype.some.call(sel.options, function (o) { return o.value === String(valor); })) return false;
    if (sel.value === String(valor)) return true;
    sel.value = String(valor); sel.dispatchEvent(new Event('change')); return true;
  }
  selEscola.addEventListener('change', function () {
    if (!selEscola.value) return;
    var escola = selEscola.value;
    carregaLC(escola);
    /* aluno trazido pela busca é da OUTRA escola: some junto com a troca (auditoria de 15/09/2026) */
    if (estado.escola && estado.escola !== escola && estado.visitantes.length) { estado.visitantes = []; estado.alunos = estado.alunos.filter(function (a) { return !a.visitante; }); }
    selProf.innerHTML = '<option value="" disabled selected>Carregando…</option>'; selProf.disabled = true;
    selTurma.innerHTML = '<option value="" disabled selected>Turma…</option>'; selTurma.disabled = true;
    lista('profs:' + escola, { action: 'card', fn: 'profs', escola: escola }, 'profs', function (profs) {
      if (selEscola.value !== escola) return;
      var antes = selProf.value;
      montarSelect(selProf, 'Escolha o professor(a)…', profs.map(function (p) { return { v: p, t: p }; }));
      if (antes && profs.indexOf(antes) > -1) { selProf.value = antes; return; }
      var meu = profs.find(function (p) { return eu && p.toLowerCase() === eu.toLowerCase(); }) || profs.find(function (p) { return eu && p.toLowerCase().indexOf(eu.toLowerCase().split(' ')[0]) === 0; });
      var ult = fiskUltimaTurma();
      if (pedida && pedida.escola === escola && escolhe(selProf, pedida.prof)) return;
      escolhe(selProf, meu || (ult && ult.escola === escola && ult.prof));
    });
  });
  selProf.addEventListener('change', function () {
    if (!selProf.value) return;
    var escola = selEscola.value, prof = selProf.value;
    selTurma.innerHTML = '<option value="" disabled selected>Carregando…</option>'; selTurma.disabled = true;
    lista('turmas:' + escola + '|' + prof, { action: 'card', fn: 'turmas', escola: escola, prof: prof }, 'turmas', function (turmas, doCache) {
      if (selEscola.value !== escola || selProf.value !== prof) return;
      var antes = selTurma.value;
      montarSelect(selTurma, 'Escolha a turma…', [{ v: PLANTAO, t: '🙋 Centro de Estudos (alunos da escola, pela busca)' }].concat(turmas.map(function (t) { return { v: t.linhaTitulo, t: t.titulo }; })));
      setTimeout(pintaIr, 0);
      if (antes && (antes === PLANTAO || turmas.some(function (t) { return String(t.linhaTitulo) === antes; }))) { selTurma.value = antes; return; }
      if (pedida && pedida.escola === escola && pedida.prof === prof) {
        var linhaPedida = pedida.linha; pedida = null;
        if (escolhe(selTurma, linhaPedida)) return;
      }
      /* o subcard "Minha Tutoria" do Centro de Estudos (27/10/2026) abre a Minha Aula direto no plantão */
      if (/[?&#]tutoria=1/.test(location.search + location.hash)) { status('🙋 Minha Tutoria: busque cada aluno que chegar pelo nome ou RAF. Kids e teens das turmas do plano mostram o que ficou em aberto pelas faltas.'); escolhe(selTurma, PLANTAO); return; }
      var agora = turmaDoHorario(turmas);
      /* o horário do plantão escrito no card ("LC FIXO - 5ª 15h às 17h30") abre o plantão, não a lista daquela linha */
      /* a tabela das Learning Center sessions diz quem é monitor e quando (Pedro, 16/09/2026) */
      var lc = lcAgora(escola, prof);
      if (lc) { status('🙋 Centro de Estudos (' + lc.inicio + (lc.fim ? '–' + lc.fim : '') + '): busque cada aluno pelo nome ou RAF.'); escolhe(selTurma, PLANTAO); return; }
      if (agora && ehPlantao(agora.titulo)) { status('🕒 Horário do plantão de dúvidas.'); escolhe(selTurma, PLANTAO); return; }
      if (agora) { status('🕒 Turma do horário de agora: ' + agora.titulo.split('\n')[0] + '. Troque acima se for outra.'); escolhe(selTurma, agora.linhaTitulo); return; }
      if (!doCache) status('Fora do horário de aula de ' + prof + ': escolha a turma acima.');
      else status('Fora do horário de aula de ' + prof + ': escolha a turma acima.');
    });
  });
  /* O "IR" (Pedro, 28/11/2026: "às vezes eu clico na turma errada e não quero que já vá gastando tempo para carregar"):
     a turma que o PROFESSOR escolhe na lista só carrega no botão. A que a página escolhe sozinha (o horário de agora, o
     link do card, o Centro de Estudos) continua abrindo na hora: ali não há clique errado. */
  /* O "CARREGAR" DIZ A VERDADE (revisão de 29/11/2026): a turma carregada é a que o carregarTurma está mostrando
     (_thAberta), e não a última clicada. Ela acende quando a carga começa, por qualquer caminho (o botão, o horário, o
     link do card, a aula guardada), e apaga se a carga falhar sem aula guardada para mostrar. */
  var bIr = $('bIrTurma');
  window._thPintaIr = function () { pintaIr(); };
  function abreTurma() {
    if (!selTurma.value) return;
    var titulo = selTurma.options[selTurma.selectedIndex].text;
    _thAberta = selEscola.value + '|' + selProf.value + '|' + selTurma.value; pintaIr();   /* o plantão não passa pelo carregarTurma */
    if (selTurma.value === PLANTAO) { carregarPlantao(selEscola.value, selProf.value); return; }
    fiskLembrarTurma(selEscola.value, selProf.value, selTurma.value, titulo);
    carregarTurma(selEscola.value, selProf.value, selTurma.value, titulo);
  }
  function pintaIr() {
    var aqui = selEscola.value + '|' + selProf.value + '|' + selTurma.value, pronta = !!selTurma.value && !selTurma.disabled, aberta = _thAberta;
    bIr.disabled = !pronta || aqui === aberta;
    bIr.classList.toggle('pede', pronta && aqui !== aberta);
    /* "Carregar" no lugar de "Ir"; carregada, fica só o ✓ cinza (Pedro, 29/11/2026) */
    var feita = pronta && aqui === aberta;
    bIr.textContent = feita ? '✓' : 'Carregar ▶'; bIr.classList.toggle('feita', feita);
    bIr.title = feita ? 'Esta turma já está carregada' : 'Carregar a turma escolhida';
  }
  selTurma.addEventListener('change', function (ev) {
    if (!selTurma.value) return;
    if (ev.isTrusted && novidades()) { pintaIr(); if (!bIr.disabled) status('Turma escolhida: toque em "Carregar".'); return; }
    abreTurma();
  });
  bIr.addEventListener('click', abreTurma);
  [selEscola, selProf].forEach(function (s) { s.addEventListener('change', function () { setTimeout(pintaIr, 0); }); });  /* a primeira lista vem DEPOIS dos três listeners: do cache ela escolhe na hora, e o change precisa de quem ouvir */
  lista('escolas', { action: 'card', fn: 'escolas' }, 'escolas', function (escolas) {
    var antes = selEscola.value;
    montarSelect(selEscola, 'Escolha a escola…', escolas.map(function (e) { return { v: e, t: e }; }));
    var minha = escolas.find(function (e) { return minhas.some(function (m) { return m && e.toLowerCase().indexOf(m.toLowerCase()) > -1; }); }) || (escolas.length === 1 ? escolas[0] : '');
    if (antes && escolas.indexOf(antes) > -1) { selEscola.value = antes; return; }
    var ult = fiskUltimaTurma();
    if (pedida && escolhe(selEscola, pedida.escola)) return;
    escolhe(selEscola, minha || (ult && ult.escola));
  });

}
/* O horário da turma mora no kit desde 26/10/2026 (fiskHorarioDaTurma, assets/fisk-shared.js): o calendário do
   professor usa a mesma leitura, e duas cópias no Hub divergiriam. A cópia do backend (usopHorario_) é testada contra
   o kit em fisk-hub-backend/scripts/testes/uso-professores.test.js. */
function horarioDaTurma(titulo) { return fiskHorarioDaTurma(titulo); }
/* A turma da aula de AGORA: a que está acontecendo (do início ao fim), ou a que começa nos próximos 20 minutos.
   Em aulas seguidas (17h30 às 18h45 e 18h45 às 20h) vale a que já começou. Fora do horário, nenhuma. */
function turmaDoHorario(turmas) {
  var d = new Date(), dia = d.getDay(), min = d.getHours() * 60 + d.getMinutes(), logo = null;
  for (var i = 0; i < turmas.length; i++) {
    var h = horarioDaTurma(turmas[i].titulo);
    if (!h || h.dias.indexOf(dia) < 0) continue;
    if (min >= h.ini && min < h.fim) return turmas[i];
    if (!logo && min >= h.ini - 20 && min < h.ini) logo = turmas[i];
  }
  return logo;
}
function erro(e) {
  var msg = (e && e.message) || 'erro';
  if (fiskEhErroDeSessao(msg)) {
    /* a sessão vencida sai daqui mesmo (o kit apaga): senão o link voltava à home logada e a Minha aula falhava de novo */
    $('status').className = 'status err';
    fiskExigirSessao($('status'), msg);
    return;
  }
  status('⚠️ ' + msg, true);
}

/* ── a turma: os alunos do card (com RAF) e o planner de cada um ── */
/* Cada leitura de turma ganha um número; a resposta que não é da leitura mais recente é jogada fora
   (auditoria de 26/10/2026: trocar de turma no mesmo segundo em que a da hora abria deixava a resposta
   atrasada da primeira vencer, e os cartões da turma B saíam com o planner e a ordem da A). */
var _turmaPedido = 0;
/* A TURMA PRÉ-CARREGADA (30/10/2026, assets/fisk-pre-aula.js): o que a home do Hub guardou aparece na hora e a leitura de
   sempre corre por trás. Até 5 min o professor marca normalmente; mais velho, os cartões ficam travados até atualizar. */
var PRE_USAVEL = 5 * 60000;
function preTrava(on) { var el = $('alunos'); if (el) el.classList.toggle('pre-velho', !!on); }
document.addEventListener('click', function (e) {
  if (!e.target.closest || !e.target.closest('#alunos.pre-velho')) return;
  e.preventDefault(); e.stopPropagation(); status('🕒 Atualizando a turma… as marcas voltam em instantes.');
}, true);
function preHoraTH(t) { return new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
function preMostraTurma(g, meu, escola) {
  estado.alunos = g.alunos; estado.turma = g.nomeTurma; estado.atendidos = lerAtendidos(); estado.pessoais = null;
  estado.dados = g.dados; estado.recursos = g.recursos || []; estado.plano = g.plano || null;
  var livros = {}; estado.alunos.forEach(function (a) { if (a.book) livros[livroId(a.book)] = a.book; });
  estado.capaTurma = capaDaTurma(estado.alunos);
  return Promise.all(Object.keys(livros).map(function (k) { return carregaPlano(livros[k]); })).then(function () {
    if (meu !== _turmaPedido || !g.vivo) return;
    _novDesde = g.t - 90000;
    aplicarFila(); $('legenda').hidden = false; pintaFila(); juntaVisitantes(); desenharTurma();
    planoTurmaMonta(escola, g.nomeTurma);
    pintaBotaoGuardar();
    if (Date.now() - g.t > PRE_USAVEL) preTrava(true);
    status('🕒 Lido às ' + preHoraTH(g.t) + '. Atualizando por trás…');
  });
}
/* ═══ A AULA GUARDADA NO COFRE (Pedro, 28/11/2026): sem internet, a Minha aula abre a aula que o professor guardou
   ("📥 Deixar esta aula offline"), trancada com a senha dele (fiskCofre*, no kit). Na abertura a página destranca as aulas de quem
   está logado; a turma pedida usa o pré-carregamento do dia (FiskPreAula) e, sem ele, a do cofre. Só a direção até janeiro. */
var _thCofre = {}, _thCofreOk = false, _thCofreP = (typeof fiskCofreAulas === 'function' && novidades()) ? fiskCofreAulas().then(function (m) { _thCofre = m || {}; _thCofreOk = true; pintaGuardadas(); }) : null;
if (!_thCofreP) _thCofreOk = true;
function cofreChave(escola, prof, linha) { return escola + '|' + prof + '|' + linha; }
function pintaGuardadas() {
  var box = $('aulasGuardadas'); if (!box) return;
  var ks = Object.keys(_thCofre);
  if (!novidades() || !ks.length) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = '<span class="ag-rot">📴 Offline neste computador:</span>' + ks.map(function (k) {
    var a = _thCofre[k], d = new Date(a._ate || 0);
    return '<button type="button" class="ag-aula" data-guardada="' + esc(k) + '" title="Abre mesmo sem internet. Vale até ' + d.toLocaleDateString('pt-BR') + '">' + esc(String(a.rotulo || a.nomeTurma || k).split('\n')[0]) + '</button>';
  }).join('');
}
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-guardada]'); if (!b) return;
  var a = _thCofre[b.dataset.guardada]; if (!a) return;
  carregarTurma(a.escola, a.prof, a.linha, a.rotulo || a.nomeTurma);
});
function pintaBotaoGuardar() {
  var b = $('bGuardarAula'); if (!b) return;
  var pode = novidades() && typeof fiskCofreGuardaAula === 'function' && !estado.plantao && !ptEstado && estado.escola && estado.alunos && estado.alunos.length;
  b.hidden = !pode;
}
function guardarAula() {
  var b = $('bGuardarAula'), k = cofreChave(estado.escola, estado.prof, estado._linha);
  var g = window.FiskPreAula ? FiskPreAula.le(estado.escola, estado.prof, estado._linha) : null;
  if (!g) { status('Espere a turma terminar de carregar para deixá-la offline.', true); return; }
  var obj = Object.assign({}, g, { escola: estado.escola, prof: estado.prof, linha: estado._linha, rotulo: estado._titulo || estado.turma });
  b.disabled = true; b.textContent = '⏳ Deixando offline…';
  fiskCofreGuardaAula(k, obj).then(function (ate) {
    obj._ate = ate; _thCofre[k] = obj; pintaGuardadas();
    b.textContent = '✓ Offline até ' + new Date(ate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    /* e os arquivos que a aula usa (a régua de cada livro, o kit) ficam guardados pelo service worker */
    if (typeof fiskOfflineLiga === 'function') fiskOfflineLiga(['index.html', 'conversacao.html']);
    setTimeout(function () { b.disabled = false; b.textContent = '📥 Deixar esta aula offline'; }, 6000);
  }).catch(function () {
    b.disabled = false; b.textContent = '📥 Deixar esta aula offline';
    status('Para deixar aulas offline, saia do Hub e entre de novo uma vez (com internet): é a sua senha que tranca a aula neste computador.', true);
  });
}
var _thAberta = '';
function thMarcaAberta(v) { _thAberta = v; try { if (window._thPintaIr) window._thPintaIr(); } catch (e) {} }
function carregarTurma(escola, prof, linha, titulo) {
  /* o cofre ainda destrancando (milissegundos): espera, para a turma do horário não abrir sem a aula guardada */
  if (!_thCofreOk && _thCofreP) { _thCofreP.then(function () { carregarTurma(escola, prof, linha, titulo); }); return; }
  thMarcaAberta(escola + '|' + prof + '|' + linha);
  var meu = ++_turmaPedido;
  preTrava(false);
  estado._linha = linha; estado._titulo = titulo;
  var guardado = window.FiskPreAula ? FiskPreAula.le(escola, prof, linha) : null;
  if (!guardado && _thCofre[cofreChave(escola, prof, linha)]) guardado = Object.assign({}, _thCofre[cofreChave(escola, prof, linha)]);
  planoTurmaDesmonta();
  estado.escola = escola; estado.prof = prof; estado.turma = titulo; estado.plantao = false; estado.prioridade = false; estado.ontem = false; estado.dia = '';
  $('alunos').innerHTML = ''; $('resumo').hidden = true; $('legenda').hidden = true; if ($('conv-card')) $('conv-card').hidden = true;
  notaTurmaSalva(); notaTurmaEsconde(); document.body.classList.remove('th-com-turma');
  if (typeof projetoTurmaEsconde === 'function') projetoTurmaEsconde();
  thEntradaAbre();
  esperaFim();
  if (guardado) { guardado.vivo = true; preMostraTurma(guardado, meu, escola); }
  else espera(['Lendo a turma no card…', 'O card está demorando, mas vem…', 'Ainda lendo o card… em dias de card lento passa de 30 s']);
  /* o panorama é rota de GET no backend (doGet); por POST ele cai na guarda
     genérica de chave e volta "chave inválida" */
  get({ action: 'panoramaProf', escola: escola, prof: prof }).then(function (j) {
    if (meu !== _turmaPedido) return;
    var turmaPan = (j.turmas || []).find(function (t) { return String(t.linhaTitulo) === String(linha); });
    var nomeTurma = turmaPan ? turmaPan.turma : titulo;
    var alunos = (j.alunos || []).filter(function (a) { return !a.saiu && (a.turma === nomeTurma || a.turma === titulo); });
    esperaFim();
    if (!alunos.length) {
      if (guardado) { guardado.vivo = false; $('alunos').innerHTML = ''; $('legenda').hidden = true; preTrava(false); }
      /* turma vazia não pode deixar a anterior na tela: o "Salvar ordem" gravaria os alunos dela como roteiro desta */
      estado.alunos = []; estado.dados = {}; estado.plano = null;
      if ($('fila')) $('fila').hidden = true;
      status('Nenhum aluno ativo nesta turma no card.'); return;
    }
    var semRaf = alunos.filter(function (a) { return !a.raf; }), comRaf = alunos.filter(function (a) { return a.raf; });
    /* com o guardado na tela, nada muda até a leitura terminar: os cartões continuam ligados aos alunos que estão ali */
    if (!guardado) {
      estado.alunos = comRaf;
      espera([comRaf.length + ' alunos. Lendo o planner de cada um…', comRaf.length + ' alunos. O planner está demorando, mas vem…', comRaf.length + ' alunos. Ainda lendo os planners…']);
      estado.turma = nomeTurma; estado.atendidos = lerAtendidos();
      estado.capaTurma = capaDaTurma(estado.alunos);
    }
    var livros = {}; comRaf.forEach(function (a) { if (a.book) livros[livroId(a.book)] = a.book; });
    /* telefone, aniversário e as células de avaliação (o Gerador de Boletins
       escreve lá) vêm da mesma leitura da turma que o Planejador usa; corre
       por fora e só o planner completo espera por ela */
    if (!guardado) estado.pessoais = null;
    get({ action: 'card', fn: 'turma', escola: escola, prof: prof, linha: linha }).then(function (j) {
      if (meu !== _turmaPedido) return;
      estado.pessoais = (j && j.alunos) || [];
      if (aguia.ov) desenhaAguia();
      /* o aniversário mora nesta leitura: se os cartões já foram desenhados sem ela, redesenha uma vez */
      if ($('alunos').children.length && estado.alunos.some(function (a) { return nascMesDia(a); })) desenharTurma();
      ptDesenhaAniv();
    }).catch(function (e) { console.warn('card fn=turma', e); estado.pessoais = []; });
    return Promise.all([
      post({ action: 'plannerTurma', alunos: comRaf.map(function (a) { return { raf: a.raf, book: a.book, turma: nomeTurma }; }) }),
      post({ action: 'planejamentoLe', escola: escola, prof: prof, turma: nomeTurma }).catch(function () { return { plano: null }; }),
      Promise.all(Object.keys(livros).map(function (k) { return carregaPlano(livros[k]); }))
    ]).then(function (rs) {
        if (meu !== _turmaPedido) return;
        esperaFim();
        if (window.FiskPreAula) FiskPreAula.guarda(escola, prof, linha, { nomeTurma: nomeTurma, alunos: comRaf, semRaf: semRaf.length, dados: rs[0].alunos || {}, recursos: rs[0].recursos || [], plano: rs[1] && rs[1].plano || null });
        if (guardado) {
          preTrava(false);
          /* marca a caminho ou anotação aberta: fica como está, e a atualização de 90 s traz o resto sem apagar nada */
          if (!podeAtualizar()) { status(''); return; }
          Object.keys(rs[0].alunos || {}).forEach(function (raf) { var d = rs[0].alunos[raf]; if (d.planner) d.planner = aplicaNotasPendentes(raf, aplicaPendentes(raf, d.planner)); });
          estado.alunos = comRaf; estado.turma = nomeTurma; estado.atendidos = lerAtendidos(); estado.capaTurma = capaDaTurma(estado.alunos);
        }
        /* o visitante fica na tela ao trocar de turma: o planner dele NÃO pode ser apagado pela leitura da turma nova
           (auditoria de 15/09/2026: o cartão voltava para a Introduction e a marca ia para a lição errada) */
        var antes = estado.dados || {};
        estado.dados = rs[0].alunos || {};
        _novDesde = Date.now() - 90000;   /* a consulta leve parte daqui (buscaNovidades) */
        estado.visitantes.forEach(function (v) { if (!estado.dados[v.raf] && antes[v.raf]) estado.dados[v.raf] = antes[v.raf]; });
        estado.recursos = rs[0].recursos || [];
        estado.plano = rs[1] && rs[1].plano || null;
        aplicarFila();
        statusSemRaf(semRaf);
        $('legenda').hidden = false;
        pintaFila();
        juntaVisitantes();
        desenharTurma();
        planoTurmaMonta(escola, nomeTurma);
        pintaBotaoGuardar();
      });
  }).catch(function (e) {
    if (meu !== _turmaPedido) return;
    esperaFim();
    /* sem conseguir atualizar, a turma guardada fica destravada para marcar (os cliques vão para a fila); antes ela ficava
       em "Atualizando a turma…" e nada podia ser marcado sem internet (revisão de 29/11/2026) */
    if (guardado && !/sess[ãa]o/i.test((e && e.message) || '')) { preTrava(false); status('⚠️ Não consegui atualizar. Isto é o que foi lido às ' + preHoraTH(guardado.t) + '.', true); return; }
    if (_thAberta === escola + '|' + prof + '|' + linha) thMarcaAberta('');   /* não carregou: o botão volta a pedir "Carregar" */
    erro(e);
  });
}
/* QUEM FICOU DE FORA, PELO NOME (auditoria de 30/10/2026, M1): o Radar da Turma já dizia "sem RAF no card" em cada um;
   aqui o professor só via o número e não sabia para quem pedir o RAF temporário. Cada nome leva ao RAF temporário do
   Hub já com a busca preenchida (#q=). */
function statusSemRaf(semRaf) {
  if (!semRaf || !semRaf.length) { status(''); return; }
  var itens = semRaf.map(function (a) {
    var nome = String(a.nome || '').replace(/\s*\([^)]*\)/g, '').trim() || '(sem nome)';
    return '<b>' + esc(nome) + '</b> <a href="raf-temporario.html#q=' + encodeURIComponent(nome) + '" target="_blank" rel="noopener">RAF temporário →</a>';
  });
  statusHtml('⚠️ ' + semRaf.length + (semRaf.length === 1 ? ' aluno sem RAF no card ficou de fora: ' : ' alunos sem RAF no card ficaram de fora: ') + itens.join(' · '), true);
}

/* ── OUTRO ALUNO NA TURMA (Pedro, 15/09/2026) ──
   Turmas juntadas por falta: o professor busca por nome ou RAF (a mesma busca do Dossiê, `alunoBusca`, na lista de
   matrículas) e o aluno entra no FIM da lista, com borda roxa, sem tirar ninguém da turma. Fica enquanto a tela
   estiver aberta, inclusive se trocar de turma; "Tirar da tela" só esconde (nada é apagado). */
/* O PLANTÃO DE DÚVIDAS (Pedro, 15/09/2026). O monitor atende alunos de todas as turmas da unidade: não há lista
   do card, a tela abre vazia e cada aluno entra pela busca, NA ORDEM em que foi chamado; "Aluno atendido" desce
   para o fim, como na turma. A opção existe para todo professor (quem cobre o plantão um dia também usa); para
   os monitores da lista abaixo ela vem escolhida fora do horário de aula, e para qualquer um no horário de uma
   linha "LC"/"Plantão" do card. */
var PLANTAO = '__plantao';
function nPessoa(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
/* OS MONITORES SÃO A TABELA DO LEARNING CENTER (Pedro, 16/09/2026): a mesma grade que o aluno vê no portal
   (rota aberta plantaoList). Quem está na grade num horário é monitor naquele horário; a Turma de hoje abre
   no plantão. A grade fica guardada no aparelho e é relida a cada visita. */
var LC = {};
function carregaLC(escola) {
  try { var c = JSON.parse(localStorage.getItem('th:lc:' + escola) || 'null'); if (c) LC[escola] = c; } catch (e) {}
  fiskFetch(EP, { action: 'plantaoList', unidade: escola })
    .then(function (j) {
      if (!j || !j.ok) return;
      LC[escola] = j.itens || [];
      try { localStorage.setItem('th:lc:' + escola, JSON.stringify(LC[escola])); } catch (e) {}
    }).catch(function () {});
}
/* a régua é do kit desde 31/10/2026 (fiskMesmaPessoa, M15): a mesma da Minha semana e dos Horários do Centro de Estudos */
function mesmaPessoa(tabela, prof) { return fiskMesmaPessoa(tabela, prof); }
function lcAgora(escola, prof) {
  var itens = LC[escola] || [], s = sessao() || {};
  var d = new Date(), dia = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'][d.getDay()], min = d.getHours() * 60 + d.getMinutes();
  var mm = function (h) { var m = /^(\d{1,2}):(\d{2})/.exec(String(h || '')); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  return itens.find(function (it) {
    if (it.dia !== dia || !(mesmaPessoa(it.professor, prof) || mesmaPessoa(it.professor, s.name))) return false;
    var ini = mm(it.inicio), fim = mm(it.fim); if (ini == null) return false; if (fim == null) fim = ini + 75;
    return min >= ini - 10 && min < fim;
  }) || null;
}
/* os monitores são SÓ a grade do Centro de Estudos (lcAgora): a lista fixa MONITORES, vazia desde 16/09/2026, saiu em 31/10 (B8) */
function ehPlantao(titulo) { return /\bLC\b|plant[aã]o|learning\s*center|centro de estudos/i.test(String(titulo || '')); }
function carregarPlantao(escola, prof) {
  estado.escola = escola; estado.prof = prof; estado.turma = 'Plantão de dúvidas'; estado.plantao = true; estado.prioridade = false; estado.ontem = false;
  estado.alunos = []; estado.dados = estado.dados || {}; estado.plano = null; estado.pessoais = [];
  estado.atendidos = lerAtendidos();
  juntaVisitantes(); aplicarFila();
  $('fila').hidden = true; $('legenda').hidden = false;
  status('🙋 Centro de Estudos em ' + escola + ': busque cada aluno pelo nome ou RAF em "Trazer outro aluno". Eles entram na ordem em que chegam.');
  try { if (typeof fiskGlossarioCentro === 'function') fiskGlossarioCentro(document.querySelector('main')); } catch (e) {}   /* o glossário, uma vez (M8) */
  desenharTurma();
  try { $('qAluno').focus(); } catch (e) {}
}
function juntaVisitantes() {
  estado.visitantes.forEach(function (v) {
    if (!estado.alunos.some(function (a) { return a.raf === v.raf; })) estado.alunos.push(v);
  });
}
/* DUPLA MATRÍCULA (14/12/2026, Marina Bueno Lopes: Inmediato 3 com o Carlos e In Focus com o Leonardo). A busca
   devolvia só a 1ª matrícula, e no plantão o professor nunca chegava ao planner do outro curso. Agora a busca manda
   `mats` (todas as matrículas do RAF): a lista mostra um botão por curso, e o cartão do aluno trazido ganha o botão
   de trocar de curso. A tela guarda UM cartão por RAF (estado.dados é por RAF), então trocar de curso SUBSTITUI o
   cartão, nunca soma dois. */
function matsDe(al) { return (al && al.mats && al.mats.length) ? al.mats : (al ? [{ turma: al.turma, book: al.book, escola: al.escola, prof: al.prof }] : []); }
function comCurso(al, m) { return Object.assign({}, al, { turma: m.turma, book: m.book, escola: m.escola || al.escola, prof: m.prof || al.prof, mats: matsDe(al) }); }
function mesmoLivro(x, y) { return String(x || '').trim().toLowerCase() === String(y || '').trim().toLowerCase(); }
function trocarCursoVisitante(a, m) {
  var al = comCurso({ name: a.nome, raf: a.raf, mats: a.mats }, m);
  estado.visitantes = estado.visitantes.filter(function (v) { return v.raf !== a.raf; });
  estado.alunos = estado.alunos.filter(function (x) { return !(x.visitante && x.raf === a.raf); });
  delete estado.dados[a.raf];   /* o planner do curso anterior não pode pintar o cartão do novo */
  trazerAluno(al);
}
function trazerAluno(al) {
  $('achadosAluno').hidden = true; $('qAluno').value = '';
  var rafN = function (v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  var na = estado.alunos.filter(function (a) { return rafN(a.raf) === rafN(al.raf); })[0];
  if (na && !mesmoLivro(na.book, al.book)) {
    /* o mesmo aluno, no outro curso: o visitante troca de curso; o aluno DA TURMA fica como está (é o curso desta turma) */
    if (na.visitante) { trocarCursoVisitante(na, { turma: al.turma, book: al.book, escola: al.escola, prof: al.prof }); return; }
    var c0 = document.querySelector('.al[data-raf="' + al.raf + '"]'); if (c0) c0.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast(al.name + ' já está na tela pelo ' + (na.book || 'curso desta turma') + ', o curso desta turma. O planner de ' + (al.book || 'outro curso') + ' abre na turma de ' + (al.prof || 'lá') + ' ou no plantão.');
    return;
  }
  if (na) { var c = document.querySelector('.al[data-raf="' + al.raf + '"]'); if (c) { c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } toast(al.name + ' já está na tela.'); return; }
  if (!al.book) { toast('⚠️ ' + al.name + ' está sem livro na lista de matrículas.'); return; }
  var v = { nome: al.name, raf: al.raf, book: al.book, turma: al.turma, mats: matsDe(al), visitante: true, _pos: 1000 + estado.visitantes.length };
  status('🔄 Lendo o planner de ' + al.name + '…');
  estado.dados = estado.dados || {};
  Promise.all([
    post({ action: 'plannerTurma', alunos: [{ raf: al.raf, book: al.book, turma: al.turma }] }),
    carregaPlano(al.book),
    estado.plantao ? tutPendCarrega(al) : null
  ]).then(function (rs) {
    Object.assign(estado.dados, rs[0].alunos || {});
    if (!estado.recursos || !estado.recursos.length) estado.recursos = rs[0].recursos || [];
    estado.visitantes.push(v); estado.alunos.push(v);
    status('');
    $('legenda').hidden = false;
    desenharTurma();
    var c = document.querySelector('.al[data-raf="' + al.raf + '"]'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }).catch(function (e) { status(''); toast('⚠️ Não consegui abrir o planner de ' + al.name + ' (' + e.message + ').'); });
}
/* o botão de trocar de curso no cartão: só no aluno trazido pela busca (o da turma é do curso da turma) */
function botoesCurso(a) {
  if (!a.visitante || !a.mats || a.mats.length < 2) return '';
  return a.mats.map(function (m, i) {
    if (mesmoLivro(m.book, a.book)) return '';
    return '<button type="button" class="troca-curso" data-curso="' + i + '" title="Este aluno também faz ' + esc(m.book || 'outro curso') + (m.prof ? ' com ' + esc(m.prof) : '') + '. Troca o planner do cartão.">⇄ Ver o planner de ' + esc(m.book || 'outro curso') + '</button>';
  }).join('');
}
function tirarVisitante(raf) {
  tutRegistra({ raf: raf }, 'desfaz');   /* puxou o aluno errado: a linha que o Portal lançou no Diário sai */
  estado.visitantes = estado.visitantes.filter(function (v) { return v.raf !== raf; });
  estado.alunos = estado.alunos.filter(function (a) { return !(a.visitante && a.raf === raf); });
  desenharTurma();
}
(function () {
  var q = $('qAluno'), box = $('achadosAluno'), timer = null, ultima = '';
  function mostra(lista, termo) {
    if (q.value.trim() !== termo) return;
    box.hidden = false;
    if (!lista.length) { box.innerHTML = '<div class="vazio">Nenhum aluno com esse nome ou RAF.</div>'; return; }
    /* um botão por CURSO: quem faz inglês e espanhol aparece duas vezes, cada uma com o seu livro e professor */
    var itens = [];
    lista.forEach(function (a) { var ms = matsDe(a); ms.forEach(function (m) { itens.push(ms.length > 1 ? comCurso(a, m) : a); }); });
    box.innerHTML = itens.map(function (a, i) {
      var dois = a.mats && a.mats.length > 1;
      return '<button type="button" data-i="' + i + '"><b>' + esc(a.name) + (dois ? ' <span class="curso2">' + esc(a.book || 'sem livro') + '</span>' : '') + '</b><small>' + esc(a.raf) + ' · ' + esc(a.book || 'sem livro') + (dois && a.prof ? ' · prof. ' + esc(a.prof) : '') + (a.turma ? ' · ' + esc(a.turma) : '') + '</small></button>';
    }).join('');
    box._lista = itens;
  }
  q.addEventListener('input', function () {
    clearTimeout(timer);
    var termo = q.value.trim();
    if (termo.length < 3) { box.hidden = true; return; }
    timer = setTimeout(function () {
      ultima = termo;
      box.hidden = false; box.innerHTML = '<div class="vazio">Procurando…</div>';
      post({ action: 'alunoBusca', q: termo }).then(function (r) { mostra(r.alunos || [], termo); })
        .catch(function (e) { if (q.value.trim() === termo) box.innerHTML = '<div class="vazio">⚠️ ' + esc(e.message) + '</div>'; });
    }, 300);
  });
  box.addEventListener('click', function (ev) {
    var b = ev.target.closest('button[data-i]'); if (!b) return;
    trazerAluno(box._lista[+b.dataset.i]);
  });
  if (novidades()) q.placeholder = 'Outro aluno: nome ou RAF';
  var bt = $('bTrazer'); if (bt) bt.addEventListener('click', function () { q.focus(); if (q.value.trim().length >= 3) q.dispatchEvent(new Event('input')); else { box.hidden = false; box.innerHTML = '<div class="vazio">Escreva o nome completo ou o RAF do aluno.</div>'; } });
  q.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { box.hidden = true; }
    if (ev.key === 'Enter' && box._lista && box._lista.length === 1 && !box.hidden) { ev.preventDefault(); trazerAluno(box._lista[0]); }
  });
  document.addEventListener('click', function (ev) { if (!ev.target.closest('.busca-al')) box.hidden = true; });
})();

function ctxDe(a) {
  var d = estado.dados[a.raf] || { planner: { itens: {}, checking: {} }, feitos: [], atividades: {}, evidencia: [], situacao: null };
  return {
    raf: a.raf, book: a.book,
    salvar: function () {},   /* com `salvar` a régua lê as marcas do servidor, não do aparelho */
    planner: { feitos: d.feitos || [], atividades: d.atividades || {}, evidencia: d.evidencia || [], plano: d.planner || { itens: {}, checking: {} }, simulados: d.simulados || [] },
    cels: (d.situacao && d.situacao.cels) || [],
    situacao: d.situacao || { ultimaLicao: a.ultimaLicao || '', licaoPrevista: a.licaoPrevista || '' }
  };
}
function posicaoDe(a, plano, ctx) {
  if (plano) { var p = PlannerV2.posicao(plano, ctx); return { id: p.etapa.id, rot: p.etapa.rot, tema: p.etapa.tema }; }
  var cod = String((ctx.situacao && ctx.situacao.ultimaLicao) || a.ultimaLicao || '').toUpperCase();
  return { id: cod, rot: cod ? (/^L\d+$/.test(cod) ? 'Lesson ' + cod.slice(1) : cod) : 'sem posição', tema: '' };
}
function licoesDoLivro(plano) {
  if (plano) return plano.etapas.filter(function (e) { return e.aulas.some(function (au) { return au.checking; }); }).map(function (e) { return { v: e.id, t: e.rot + (e.tema ? ' · ' + e.tema : '') }; });
  var out = []; for (var i = 1; i <= 12; i++) out.push({ v: 'L' + i, t: 'Lesson ' + i }); return out;
}

function desenharTurma() { comFocoNaObs(desenharTurma_); }
function desenharTurma_() {
  var caixa = $('alunos'); caixa.innerHTML = '';
  if (ptEstado) { desenharChamadaKids(caixa); return; }
  estado.alunos.forEach(function (a) { var cc = cartaoAluno(a); cc.dataset.raf = cc.dataset.raf || a.raf; caixa.appendChild(cc); });
  pintaResumo();
  /* o botão de prioridade mora na barra do roteiro (pintaFila), grande e numa linha só dele (16/09/2026) */
  ligaArrastar(caixa);
  festaSeTurmaEmDia();
}
/* ═══ A CONVERSAÇÃO DA SEMANA (Pedro, 28/11/2026: "a atividade comunicativa já prevista, num card retangular dentro
   da Minha aula") ═══ A atividade sai do calendário da conversação (rota conversaSemana, a mesma da conversacao.html,
   que guarda a semana em conv:semana:atual: as duas telas dividem o cache) com a MESMA escolha da conversação
   (escolheDestaque de lá): mesmo idioma, mesmo nível (Teens sem atividade própria → Basic Jovens) e o mesmo perfil, pelo
   fiskPerfilDaTurma. O botão abre a ferramenta em outra aba, já na atividade (?id=&semana=). */
var convSemana = null, convPedido = null;
function convLer() {
  var g = null; try { g = JSON.parse(localStorage.getItem('conv:semana:atual') || 'null'); } catch (e) {}
  if (g && g.idiomas) convSemana = g;
  if (convPedido) return convPedido;   /* o pedido em andamento serve também à turma aberta depois (revisão de 29/11/2026) */
  if (g && g._em && Date.now() - g._em < 30 * 6e4) return Promise.resolve(convSemana);
  var s = sessao(); if (!s || !s.token || typeof FISK_HUB_EP === 'undefined') return Promise.resolve(convSemana);
  convPedido = fiskFetch(FISK_HUB_EP, { action: 'conversaSemana', token: s.token, semanaId: '' }, { timeoutMs: 60000 }).then(function (j) {
    if (j && j.ok) { j._em = Date.now(); convSemana = j; try { localStorage.setItem('conv:semana:atual', JSON.stringify(j)); if (j.semana) localStorage.setItem('conv:semana:' + j.semana.id, JSON.stringify(j)); } catch (e) {} }
    return convSemana;
  }).catch(function () { return convSemana; }).then(function (r) { convPedido = null; return r; });
  return convPedido;
}
/* a(s) atividade(s) da turma: a mesma regra da conversacao.html (escolheDestaque). TURMA MISTA (Pedro, 28/11/2026,
   opção A): uma por nível com 2 ou mais alunos (fiskPerfilDaTurma().niveis). Devolve [{ it, nivel, alunos }]. */
function convEscolhe(t, d) {
  if (!t || !d || !d.idiomas) return [];
  var nv = function (it) { return (it.niveis || []).filter(function (n) { return /Teens|Basic|Intermediate|Advanced|Todos/.test(n); })[0] || ''; };
  var pf = function (it) { return (it.niveis || []).filter(function (n) { return /Jovens|Adultos/.test(n); })[0] || ''; };
  var lista = (d.idiomas[t.idioma] || []).filter(function (it) { return it.pronto && (it.papel ? it.papel === 'principal' : !it.grupo); });
  /* na semana de projeto a sugerida é o projeto, para toda turma menos as de Kids (Pedro, 29/12/2026) */
  var projeto = lista.filter(function (it) { return /^(project|projeto|proyecto)\s*\d+\b/i.test(String(it.nome || '').trim()); })[0];
  if (projeto && !/kids|magic\s*way|play\s*(a\s*|and\s*|&\s*)?fun|fun\s*at|infantil|tots|baby/i.test([t.nivel, t.turma, t.livro].join(' '))) return [{ it: projeto, nivel: '', alunos: 0 }];
  if (!t.nivel) return [];
  var um = function (nivel) {
    var perfil = t.perfil;
    if (nivel === 'Teens' && !lista.some(function (it) { return nv(it) === 'Teens'; })) { nivel = 'Basic'; perfil = 'Jovens'; }
    var doNivel = lista.filter(function (it) { return nv(it) === nivel; });
    return doNivel.filter(function (it) { return !pf(it) || pf(it) === perfil; })[0] || doNivel[0] || null;
  };
  var out = [];
  (t.niveis && t.niveis.length > 1 ? t.niveis : [{ nivel: t.nivel, alunos: 0 }]).forEach(function (n) {
    var it = um(n.nivel); if (it && !out.some(function (o) { return o.it === it; })) out.push({ it: it, nivel: n.nivel, alunos: n.alunos });
  });
  return out.slice(0, 2);
}
/* o nome sem "Ac -", o nível e o perfil (o mesmo corte da conversacao.html, em versão curta) */
function convTitulo(nome) {
  var fora = /^(BASIC|BASICO|INTERMEDIATE|INTER|INTERMEDIO|ADVANCED|ADV|AVANZADO|TEENS?|KIDS|ADULTOS?|ADULTS|JOVENS|ALL LEVELS|\d+)$/;
  var p = String(nome || '').replace(/^Ac\s*-\s*/i, '').replace(/^\d+\s*[-–—]\s*/, '').split(/\s+[-–—]\s+/)
    .filter(function (x) { return !fora.test(String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim()); });
  return p.join(' - ') || nome;
}
/* A MINIATURA (Pedro, 28/11/2026: "um thumbnail de prévia da atividade"): o primeiro slide da atividade do Conversation
   Maker (montado pelo assets/tema-slides.js) ou a primeira página do PDF (pdf.js, carregado só quando precisa). O arquivo
   vem da MESMA memória do navegador da conversacao.html (Cache 'fisk-conversa-v1', chave /__conversa/<id>/<quando>):
   atividade já aberta ou guardada lá aparece na hora, e a que vier daqui fica guardada para lá também. */
var CONV_CACHE = 'fisk-conversa-v1', convMinis = {};
function convArquivo(it, ehCm) {
  var k = location.origin + '/__conversa/' + it.id + '/' + it.quando;
  var s = sessao();
  var baixa = function () {
    return fiskFetch(FISK_HUB_EP, { action: 'conversaLer', token: (s && s.token) || '', id: it.id }, { timeoutMs: 120000 }).then(function (j) {
      if (!j || !j.ok || !j.dados || j.preparando) throw new Error('não veio');
      return ehCm ? decodeURIComponent(escape(atob(j.dados))) : Uint8Array.from(atob(j.dados), function (c) { return c.charCodeAt(0); });
    });
  };
  if (!window.caches) return baixa();
  return caches.open(CONV_CACHE).then(function (c) {
    return c.match(k).then(function (r) {
      if (r) return ehCm ? r.text() : r.arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
      return baixa().then(function (d) {
        return c.put(k, new Response(ehCm ? d : d.slice(), { headers: { 'Content-Type': ehCm ? 'application/json' : 'application/pdf' } })).then(function () { return d; }, function () { return d; });
      });
    });
  });
}
function convScript(src) {
  return new Promise(function (ok, falha) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = falha; document.head.appendChild(sc); });
}
/* o desenhista vem com defer no fim da página: espera ele (ou o carrega, se faltou) */
function convTema() {
  if (window.FiskTema) return Promise.resolve();
  if (document.readyState !== 'complete') return new Promise(function (ok) { window.addEventListener('load', ok, { once: true }); }).then(convTema);
  return convScript('assets/tema-slides.js');
}
function convMini(box, it) {
  var ehCm = it.tipo === 'cm';
  if (!convMinis[it.id]) convMinis[it.id] = convArquivo(it, ehCm).then(function (d) {
    if (ehCm) return convTema().then(function () {
      var o = JSON.parse(d); if (!o || !o.lesson || !window.FiskTema) throw new Error('sem desenhista');
      var deck = FiskTema.montar(Object.assign({}, o.lesson, { perfil: o.lesson.ageLabel || o.lesson.perfil || '' }), o.design || {}, { base: '' });
      return { slide: deck.slides[0], total: deck.slides.length };
    });
    var pdfjs = window.pdfjsLib ? Promise.resolve() : convScript('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.min.js').then(function () {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/pdf.worker.min.js'; });
    return pdfjs.then(function () { return pdfjsLib.getDocument({ data: d }).promise; }).then(function (doc) { return { doc: doc, total: doc.numPages }; });
  });
  convMinis[it.id].catch(function () { delete convMinis[it.id]; });
  return convMinis[it.id].then(function (m) {
    if (!box.isConnected) return;
    box.querySelector('.cc-th-msg') && box.querySelector('.cc-th-msg').remove();
    if (m.slide) {
      var el = m.slide.el.cloneNode(true); el.style.pointerEvents = 'none'; box.insertBefore(el, box.firstChild);
      FiskTema.mostrar({ slides: [{ el: el, etapas: m.slide.etapas, tipo: m.slide.tipo }] }, 0, m.slide.etapas);
      FiskTema.encaixar(el, box); requestAnimationFrame(function () { FiskTema.encaixar(el, box); });
      /* o card muda de largura (celular girado, janela redimensionada): o slide acompanha */
      if (window.ResizeObserver) new ResizeObserver(function () { if (el.isConnected) FiskTema.encaixar(el, box); }).observe(box);
    } else return m.doc.getPage(1).then(function (pg) {
      var v1 = pg.getViewport({ scale: 1 }), larg = Math.round(box.clientWidth * (window.devicePixelRatio || 1)) || 400, vp = pg.getViewport({ scale: larg / v1.width });
      var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); box.insertBefore(c, box.firstChild);
      return pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    });
  }).then(function () { var n = box.querySelector('.cc-th-n'); if (n && convMinis[it.id]) convMinis[it.id].then(function (m) { n.textContent = m.total + ' slides'; n.hidden = false; }); })
    .catch(function () { var w = box.querySelector('.cc-th-msg'); if (w) w.textContent = '💬'; });
}
function pintaConversa() {
  var cx = $('conv-card'); if (!cx) return;
  /* o Centro de Estudos (plantão) não tem atividade comunicativa (Pedro, 28/11/2026) */
  if (!novidades() || ptEstado || estado.plantao || !estado.alunos || !estado.alunos.length || typeof fiskPerfilDaTurma !== 'function') { cx.hidden = true; return; }
  var turma = estado.turma;
  var desenha = function (d) {
    if (estado.turma !== turma) return;
    var t = fiskPerfilDaTurma({ alunos: estado.alunos, tituloInteiro: estado.turma, titulo: String(estado.turma || '').split('\n')[0] });
    var sug = convEscolhe(t, d), sem = d && d.semana ? d.semana : null, mista = sug.length > 1;
    var urlDe = function (it) { return 'conversacao.html' + (it ? '?id=' + encodeURIComponent(it.id) + (sem ? '&semana=' + encodeURIComponent(sem.id) : '') : (sem ? '?semana=' + encodeURIComponent(sem.id) : '')); };
    var nivelTxt = mista ? 'turma mista: ' + sug.map(function (x) { return x.nivel + ' (' + x.alunos + ')'; }).join(' + ')
      : [t.idioma === 'Español' ? 'Español' : '', t.nivel, t.perfil].filter(Boolean).join(' · ');
    cx.className = 'conv-card' + (sug.length ? '' : ' cc-vazio') + (mista ? ' cc-duas' : '');
    var assin = sug.map(function (x) { return x.it.id + '|' + x.it.quando; }).join(',');
    if (assin && cx.dataset.mini === assin && cx.querySelector('.cc-th')) { cx.hidden = false; return; }   /* mesmas atividades: não remonta as miniaturas */
    cx.dataset.mini = assin;
    /* as miniaturas lado a lado (na turma mista, uma por nível), cada uma abre a SUA atividade; o card não cresce */
    var ths = sug.length ? '<div class="cc-ths">' + sug.map(function (x) {
      return '<a class="cc-th" href="' + urlDe(x.it) + '" target="_blank" rel="noopener" title="Abrir: ' + esc(convTitulo(x.it.nome)) + '"><span class="cc-th-msg">carregando a prévia…</span>' +
        (mista ? '<span class="cc-th-nv">' + esc(x.nivel) + ' · ' + x.alunos + '</span>' : '') + '<span class="cc-th-n" hidden></span></a>';
    }).join('') + '</div>' : '<span class="cc-ico">💬</span>';
    var nome = !sug.length ? (d ? 'Sem atividade prevista para esta turma nesta semana' : 'Buscando a atividade da semana…')
      : sug.map(function (x) { return convTitulo(x.it.nome); }).join(' · ');
    cx.innerHTML = '<div class="cc-corpo">' + '<div class="cc-txt"><div class="cc-rot">Conversação da semana' + (sem && sem.nome ? ' · ' + esc(String(sem.nome).replace(/\s*-\s*.*$/, '')) : '') + '</div>' +
      '<div class="cc-nome" title="' + esc(nome) + '">' + esc(nome) + '</div>' +
      '<div class="cc-sub">' + esc(nivelTxt || 'nível da turma não identificado') + (sug.length ? (mista ? ' · uma sugestão por nível: toque na prévia para abrir' : ' · sugerida para esta turma: toque na prévia para abrir') : ' · veja todas na ferramenta') + '</div></div>' +
      /* Pedro, 28/11/2026: "deveria se chamar Ir para Conversações, e ser verde como todos os botões da página" */
      ths + '</div>' +
      /* A FAIXA DE BOTÕES NO PÉ (Pedro, 29/11/2026, mock-up C): o botão principal no canto inferior DIREITO, no mesmo lugar
         do "Ordenar por prioridade" do card de baixo */
      '<div class="c-barra"><span class="c-esq"></span><span class="c-dir">' +
      '<a class="cc-abre" href="' + urlDe(sug.length === 1 ? sug[0].it : null) + '" target="_blank" rel="noopener">Ir para Conversações ↗</a></span></div>';
    cx.hidden = false;
    [].forEach.call(cx.querySelectorAll('.cc-th'), function (th, k) { if (sug[k] && sug[k].it.pronto) convMini(th, sug[k].it); });
  };
  var pedido = convLer();   /* lê o cache na hora (síncrono) e, se velho, busca de novo */
  desenha(convSemana);
  pedido.then(desenha);
}
/* AS ANOTAÇÕES DA TURMA AO LADO DOS CARDS (Pedro, 29/11/2026): o mesmo campo da turma de Kids (planoTurmaLe e
   planoTurmaMarca com `nota`, por escola e turma, vale a última), agora para toda turma, à direita da Atividade Comunicativa
   e da Ordem de atendimento. Salva sozinho. Só a direção até janeiro; fora do Centro de Estudos e fora das turmas do plano
   semanal, que já têm o campo dentro do plano. Se a leitura falhar, o campo fica travado: escrever por cima sem ter lido
   apagaria a anotação que já existe. */
var notaT = { chave: '', escola: '', turma: '', salvo: '', timer: null }, notaSeq = 0;
/* o texto que não subiu (sem internet, servidor fora) fica no aparelho e volta quando a turma abrir de novo; o servidor
   recebe na próxima vez (revisão de 29/11/2026) */
function notaPendKey(escola, turma) { return 'tn:pend:' + escola + '|' + turma; }
function notaTurmaEsconde() { var b = $('thNota'); if (b) b.hidden = true; notaT.chave = ''; clearTimeout(notaT.timer); obsLugar(); }
/* sem o bloco das Anotações (Centro de Estudos, turma do plano, antes de carregar), o "Esconder as anotações" vai para a
   cabeceira dos Planners, para nunca ficar fora de alcance (revisão de 29/11/2026) */
function obsLugar() {
  var b = $('obsToggle'), pe = document.querySelector('.tn-pe'), cx = $('thNota'); if (!b || !pe || !novidades()) return;
  var semBloco = !cx || cx.hidden || document.body.classList.contains('pt-ativo');
  var alvo = semBloco ? $('thpPlanners') : pe; if (alvo && b.parentNode !== alvo) alvo.appendChild(b);
}
function notaTurmaSalva() {
  var ta = $('tnTa'), st = $('tnSt'); if (!ta || ta.disabled || !notaT.chave) return;
  var v = ta.value.trim(); if (v === notaT.salvo.trim()) return;
  var chave = notaT.chave, pk = notaPendKey(notaT.escola, notaT.turma); st.textContent = 'Salvando…';
  try { localStorage.setItem(pk, v); } catch (e) {}
  post({ action: 'planoTurmaMarca', escola: notaT.escola, turma: notaT.turma, nota: v })
    .then(function () { try { if (localStorage.getItem(pk) === v) localStorage.removeItem(pk); } catch (e) {} if (notaT.chave !== chave) return; notaT.salvo = v; st.textContent = '✓ Salvo'; })
    .catch(function (e) { if (notaT.chave === chave) st.textContent = '⚠️ Não salvou agora: o texto ficou guardado neste aparelho e sobe na próxima vez.'; });
}
/* A FAIXA DA AULA (Pedro, 29/11/2026, mock-up B): o título é só o nível, o dia e o horário (sem o professor, que é quem
   abriu, e sem a sala); o botão recolhe o topo inteiro e a escolha fica no aparelho (th:recolhido). Sem turma carregada a
   faixa some e o topo volta: o filtro nunca fica escondido quando é ele que falta. */
function faixaTitulo(t, prof) {
  var pn = normNome(prof || '');
  return String(t || '').split('\n')[0].split(/\s+-\s+/).map(function (x) { return x.trim(); })
    .filter(function (x) { return x && normNome(x) !== pn && !/^sala\b/i.test(x); }).join(' · ');
}
function faixaPinta() {
  if (!novidades() || !estado.turma) { document.body.classList.remove('th-com-turma'); return; }
  $('thfTit').textContent = estado.plantao ? 'Centro de Estudos' : faixaTitulo(estado.turma, estado.prof);
  document.body.classList.add('th-com-turma');
}
(function () {
  var bt = $('thfBt'); if (!bt) return;
  function aplica(rec) {
    document.body.classList.toggle('th-recolhido', rec);
    bt.textContent = rec ? '▼ Mostrar' : '▲ Recolher'; bt.setAttribute('aria-expanded', String(!rec));
    try { localStorage.setItem('th:recolhido', rec ? '1' : '0'); } catch (e) {}
  }
  var r = false; try { r = localStorage.getItem('th:recolhido') === '1'; } catch (e) {}
  aplica(r);
  /* O ABRIR E FECHAR SUAVE (Pedro, 29/11/2026): os blocos encolhem até sumir (altura, margens e transparência, 320 ms) e,
     ao mostrar, crescem de volta. Quem pede menos movimento no sistema recebe a troca direta. */
  function blocos() { return ['thpFiltro', null, 'thTopo', 'projeto-turma'].map(function (id) { return id ? $(id) : document.querySelector('.painel.aula-filtro'); }).filter(Boolean); }
  var anda = false;
  function anima(el, abre) {
    var st = getComputedStyle(el), h = el.offsetHeight + 'px';
    var cheio = { height: h, marginTop: st.marginTop, marginBottom: st.marginBottom, paddingTop: st.paddingTop, paddingBottom: st.paddingBottom, opacity: 1 };
    var zero = { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 };
    el.style.overflow = 'hidden';
    var a = el.animate(abre ? [zero, cheio] : [cheio, zero], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
    return a.finished.then(function () { el.style.overflow = ''; });
  }
  /* A FAIXA INTEIRA RECOLHE E MOSTRA (Pedro, 29/11/2026), não só o botão */
  var fx = $('thFaixa');
  if (fx) {
    fx.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('#thfBt')) return; bt.click(); });
    fx.setAttribute('title', 'Clique para recolher ou mostrar o topo da aula');
  }
  bt.addEventListener('click', function () {
    if (anda) return;
    var recolher = !document.body.classList.contains('th-recolhido');
    var calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calmo || !Element.prototype.animate) { aplica(recolher); return; }
    anda = true;
    if (recolher) {
      Promise.all(blocos().map(function (el) { return anima(el, false); })).then(function () { aplica(true); anda = false; });
    } else {
      aplica(false);
      Promise.all(blocos().map(function (el) { return anima(el, true); })).then(function () { anda = false; });
    }
  });
})();
/* os recados da escola: um pedido por visita (5 min de validade), filtrados pela turma aberta */
var _recPedido = null, _recEm = 0;
function recadosLer() {
  if (_recPedido && Date.now() - _recEm < 5 * 60000) return _recPedido;
  _recEm = Date.now();
  var como = ''; try { var ss = sessao() || {}; if (ss.master) como = (JSON.parse(localStorage.getItem('fisk_actas') || 'null') || {}).name || ''; } catch (e) {}
  _recPedido = post(como ? { action: 'informesLer', como: como } : { action: 'informesLer' }).then(function (r) { return (r && r.ok && r.informes) || []; }).catch(function () { _recPedido = null; return []; });
  return _recPedido;
}
function recadosPinta() {
  var cx = $('tnRec'), ul = $('tnRecLista'); if (!cx || !ul) return;
  var chave = notaT.chave, turma = { alunos: estado.alunos, titulo: estado.turma, tituloInteiro: estado.turma };
  recadosLer().then(function (lista) {
    if (notaT.chave !== chave) return;
    var tags = typeof fiskRecadoTagsDaTurma === 'function' ? fiskRecadoTagsDaTurma(turma) : null;
    var rs = lista.filter(function (i) { return i.tipo === 'recado' && (typeof fiskRecadoServe !== 'function' || fiskRecadoServe(i.nivel, tags)); })
      .sort(function (a, b) { return b.quando - a.quando; });
    ul.innerHTML = rs.map(function (i) {
      return '<li><span>' + esc(i.texto) + '</span><small>' + esc(String(i.autor || '').replace(/\s*\((SEC|PROF)\)\s*$/i, '')) + (i.ate ? ' · até ' + esc(i.ate.split('-').reverse().slice(0, 2).join('/')) : '') + '</small></li>';
    }).join('');
    cx.hidden = !rs.length;
  });
}
function notaTurmaMonta() {
  var box = $('thNota'), ta = $('tnTa'), st = $('tnSt'); if (!box || !ta) return;
  if (!novidades() || ptEstado || estado.plantao || !estado.turma || !estado.escola) { notaTurmaEsconde(); return; }
  var chave = estado.escola + '|' + estado.turma; box.hidden = false; obsLugar();
  if (notaT.chave === chave) return;
  setTimeout(recadosPinta, 0);
  notaTurmaSalva();   /* o que estava sendo digitado na turma anterior */
  notaT = { chave: chave, escola: estado.escola, turma: estado.turma, salvo: '', timer: null };
  ta.value = ''; ta.disabled = true; st.textContent = 'Carregando…';
  var seq = ++notaSeq;
  ptLeTurma(notaT.escola, notaT.turma).then(function (r) {
    if (notaT.chave !== chave || seq !== notaSeq) return;   /* só a leitura mais nova escreve no campo */
    notaT.salvo = (r && r.nota && r.nota.texto) || ''; ta.value = notaT.salvo; ta.disabled = false; st.textContent = '';
    var pend = null; try { pend = localStorage.getItem(notaPendKey(notaT.escola, notaT.turma)); } catch (e) {}
    if (pend != null && pend !== notaT.salvo) { ta.value = pend; notaTurmaSalva(); }   /* o que não tinha subido é mais novo: sobe agora */
  }).catch(function (e) { if (notaT.chave === chave) st.textContent = '⚠️ Não consegui abrir: ' + e.message; });
}
(function () {
  var ta = $('tnTa'); if (!ta) return;
  ta.addEventListener('input', function () { $('tnSt').textContent = ''; clearTimeout(notaT.timer); notaT.timer = setTimeout(notaTurmaSalva, 1200); });
  ta.addEventListener('blur', function () { clearTimeout(notaT.timer); notaTurmaSalva(); });
})();
function pintaResumo() {
  var nCk = estado.alunos.filter(function (a) { var ck = (estado.dados[a.raf] || {}).planner; return ck && ck.checking && Object.keys(ck.checking).some(function (k) { return ck.checking[k].feito; }); }).length;
  $('resumo').hidden = false;
  $('resumo').innerHTML = capasDoResumo() + '<b>' + estado.alunos.length + '</b> alunos · <b>' + nCk + '</b> com Checking';   /* a turma já está no menu de cima */
  /* O RESUMO AO LADO DO TÍTULO "PLANNERS" (Pedro, 29/11/2026): o livro, os alunos e o Checking saem da linha solta
     embaixo do card da aula e vão para a cabeceira dos planners. Só a direção até janeiro. */
  faixaPinta();
  var hp = $('thpPlanners');
  if (hp && novidades()) {
    var sp = hp.querySelector('.th-resumo'); if (!sp) { sp = document.createElement('span'); sp.className = 'th-resumo'; hp.appendChild(sp); }
    sp.innerHTML = $('resumo').innerHTML;
  }
  pintaConversa();
  notaTurmaMonta();
  if (typeof projetoTurmaMonta === 'function') projetoTurmaMonta();
}
/* REORDENAR SEM RECONSTRUIR (27/10/2026, "Minha aula mais leve"): atender, ↑ ↓ e arrastar refaziam a turma inteira.
   Agora refaz só o cartão tocado e os que trocaram de número na prioridade, e MOVE os outros para o lugar novo.
   Turma do plano (kids) ou alunos diferentes na tela: aí sim desenha tudo. */
function reposicionar(tocado) {
  var caixa = $('alunos');
  if (ptEstado) { desenharTurma(); return; }
  var noAr = {}, n = 0;
  caixa.querySelectorAll(':scope > .al').forEach(function (c) { noAr[c.dataset.raf] = c; n++; });
  if (n !== estado.alunos.length || caixa.children.length !== n || estado.alunos.some(function (a) { return !noAr[a.raf]; })) { desenharTurma(); return; }
  estado.alunos.forEach(function (a, i) {
    var c = noAr[a.raf];
    if (a === tocado || c.dataset.rank !== String(estado.prioridade && a._rank || '')) { redesenhar(a); c = caixa.querySelector(':scope > .al[data-raf="' + a.raf + '"]'); }
    if (caixa.children[i] !== c) caixa.insertBefore(c, caixa.children[i] || null);
  });
  caixa.querySelectorAll('.janela-lic').forEach(function (j) { if (j.realinha) j.realinha(); });
  pintaResumo();
  festaSeTurmaEmDia();
}
/* O AVATAR COMEMORA (Pedro, 26/10/2026; assets/avatar-festa.js do portal): a turma inteira EM DIA no planner é o momento
   grande do professor. Só na virada (alguém saiu do atraso nesta visita), nunca ao abrir uma turma que já estava em dia. */
var TURMA_EM_DIA = {};
function festaSeTurmaEmDia() {
  try {
    if (!window.FiskAvatarFesta || !estado.alunos.length) return;
    var k = estado.escola + '|' + estado.prof + '|' + estado.turma, niveis = estado.alunos.map(function (a) { return prioDados(a).nivel; });
    if (niveis.some(function (n) { return n === 'semdados'; })) return;
    var emDia = niveis.every(function (n) { return n === 'emdia'; });
    if (emDia && TURMA_EM_DIA[k] === false) { try { somDeConquista(); } catch (e) {} FiskAvatarFesta.viva({ selo: '📒', som: false }); }
    TURMA_EM_DIA[k] = emDia;
  } catch (e) {}
}
(function () {
  var s = sessao();
  if (window.FiskAvatarFesta && s && s.name && s.token)
    FiskAvatarFesta.prepara({ raf: 'PROF:' + s.name, profToken: s.token, endpoint: FISK_HUB_EP, appKey: 'fisk_0719bacbecc857f61d1e', base: 'https://portalfisk.com.br/' });
})();
/* ── ARRASTAR A ORDEM (pedido dos professores, 18/09/2026) ──
   Voltou o que o Planejador tinha: o professor segura a alça ⠿ do cartão e arrasta para onde quiser, antes ou depois
   de "Ordenar por prioridade" (a ferramenta sugere, o professor decide). Como os cartões são altos, há também ↑ ↓.
   A ordem nova vale na hora; "Salvar ordem" guarda para a data escolhida, como sempre. */
function aplicaOrdemDaTela(caixa) {
  var pos = {}; caixa.querySelectorAll(':scope > .al').forEach(function (c, i) { pos[c.dataset.raf] = i; });
  estado.alunos.sort(function (x, y) { return (pos[x.raf] == null ? 999 : pos[x.raf]) - (pos[y.raf] == null ? 999 : pos[y.raf]); });
  if (estado.prioridade) estado.alunos.forEach(function (a, k) { a._rank = fimDe(a) ? null : k + 1; });
  estado.ordemManual = true;
  reposicionar(null); pintaFila();
  toast('↕️ Ordem alterada. Toque em "Salvar ordem" para guardar para a aula.');
}
function ligaArrastar(caixa) {
  caixa.querySelectorAll(':scope > .al').forEach(function (card) { ligaCartao(caixa, card); });
}
/* um cartão por vez: o redesenhar() refaz UM cartão, e sem isto o cartão refeito perdia ↑ ↓ e a alça (27/10/2026) */
function ligaCartao(caixa, card) {
  var sobe = card.querySelector('.mover .sobe'), desce = card.querySelector('.mover .desce'), alca = card.querySelector('.mover .arrasta');
  if (sobe) sobe.addEventListener('click', function () { var p = card.previousElementSibling; if (p && p.classList.contains('al')) { caixa.insertBefore(card, p); aplicaOrdemDaTela(caixa); var n = caixa.querySelector('.al[data-raf="' + card.dataset.raf + '"]'); if (n) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  if (desce) desce.addEventListener('click', function () { var nx = card.nextElementSibling; if (nx && nx.classList.contains('al')) { caixa.insertBefore(nx, card); aplicaOrdemDaTela(caixa); var n = caixa.querySelector('.al[data-raf="' + card.dataset.raf + '"]'); if (n) n.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } });
  if (!alca) return;
  alca.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    var y0 = ev.clientY, moveu = false, rolagem = null, ultimoY = ev.clientY;
    try { alca.setPointerCapture(ev.pointerId); } catch (e) {}
    card.classList.add('arrastando');
    function troca(y) {
      var r = card.getBoundingClientRect(), meio = r.top + r.height / 2;
      var p = card.previousElementSibling, nx = card.nextElementSibling;
      if (p && p.classList.contains('al')) { var rp = p.getBoundingClientRect(); if (meio < rp.top + Math.min(rp.height / 2, 160)) { caixa.insertBefore(card, p); y0 -= rp.height + 16; moveu = true; } }
      if (nx && nx.classList.contains('al')) { var rn = nx.getBoundingClientRect(); if (r.bottom > rn.top + Math.min(rn.height / 2, 160)) { caixa.insertBefore(nx, card); y0 += rn.height + 16; moveu = true; } }
      card.style.transform = 'translateY(' + (y - y0) + 'px) rotate(1deg)';
    }
    function mexe(e) {
      ultimoY = e.clientY; troca(e.clientY);
      var borda = 70, h = window.innerHeight;
      clearInterval(rolagem); rolagem = null;
      if (e.clientY < borda || e.clientY > h - borda) {
        var dir = e.clientY < borda ? -1 : 1;
        rolagem = setInterval(function () { window.scrollBy(0, dir * 18); y0 -= dir * 18; troca(ultimoY); }, 16);
      }
    }
    function solta() {
      clearInterval(rolagem);
      alca.removeEventListener('pointermove', mexe); alca.removeEventListener('pointerup', solta); alca.removeEventListener('pointercancel', solta);
      card.classList.remove('arrastando'); card.style.transform = '';
      if (moveu) aplicaOrdemDaTela(caixa);
    }
    alca.addEventListener('pointermove', mexe); alca.addEventListener('pointerup', solta); alca.addEventListener('pointercancel', solta);
  });
}

/* AS CORES DO ESTÁGIO (Pedro, 14/09/2026: "cada estágio terá uma cor diferente"):
   a mesma conta do planoCompleto do planner-v2.js. A cor do livro vira o corpo
   da célula quando é clara, ou a faixa do título quando é escura; o acento
   pinta a Exploration, o Checking e a aula de agora; a aba pinta o livro. */
function lumCor(hex) { var n = parseInt(String(hex || '#1d3685').slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; }
function corDoEstagio(plano) {
  var cor = plano.cor || '#1d3685', tab = plano.corTab || '#912d99', ac = plano.acento || '#d4e909';
  return '--tab:' + tab + ';--ac:' + ac + ';--acTxt:' + (lumCor(ac) > 0.6 ? '#3a3400' : '#fff') + ';--pil:' + (lumCor(cor) < 0.55 ? '#dce6f2' : cor) + ';--mar:' + (lumCor(cor) < 0.55 ? cor : '#1d3685');
}
/* AULA COM OUTRO PROFESSOR (Pedro, 15/09/2026): turma juntada, substituição, reposição. As marcas guardam quem
   marcou e quando; se nos últimos 30 dias alguém que não é você marcou algo deste aluno, o cartão avisa
   "aula com Fulano em dd.mm" (a mais recente de cada um). O corte ("Antes do Planner") não conta. */
/* SEM ATENDIMENTO (Pedro, 15/09/2026): quantas aulas o aluno teve desde a última vez que UM PROFESSOR tocou no
   planner dele (marca, ou Checking registrado). O corte do lançamento não conta como atendimento. Conta pelas aulas
   dadas no card, não por dias: duas semanas de férias não viram abandono. */
/* a conta mora no kit desde 29/11/2026 (fiskSemAtendimento): a home usa a mesma para o "em atenção" da próxima aula */
function semAtendimento(a) { return fiskSemAtendimento(estado.dados[a.raf] || {}); }
/* O SELO DE ATENÇÃO (Pedro, 29/11/2026, mock-up A: "pílula vermelha"). Acende quando o aluno precisa de um olhar a
   mais hoje: 2 ou mais faltas SEGUIDAS nas últimas aulas, 4 ou mais aulas de atraso, ou 3 ou mais aulas sem
   atendimento. Tudo já vem com o card (as células da situação e o planner); nada novo no servidor. Só a direção até
   janeiro (novidades). */
function riscoAluno(a) { return fiskRiscoAluno(a, estado.dados[a.raf] || {}, diaAlvoTH()); }   /* a regra mora no kit (a home usa a mesma) */
/* 📖 a leitura do aluno na Fisk Digital Library (02/01/2027): vem no plannerTurma como `leitura`, já resumida pelo
   servidor. Ausente ou null = NÃO SEI (pacote guardado antes da mudança, ou biblioteca ainda fechada): não mostra nada,
   nunca "não leu". O tempo é o que a página do aluno contou: serve para puxar conversa, não para dar nota. */
function seloLeitura(a) {
  var l = (estado.dados[a.raf] || {}).leitura;
  if (!l) return '';
  if (l.nunca) return '<span class="pill leu nao" title="Este aluno ainda não abriu a Fisk Library">📖 Ainda não abriu a biblioteca</span>';
  var lv = l.livro, onde = lv ? esc(lv.titulo) + (lv.cap && lv.caps > 1 ? ', cap. ' + lv.cap + ' de ' + lv.caps : '') : '';
  var ult = l.ultima ? l.ultima.slice(8, 10) + '/' + l.ultima.slice(5, 7) : '';
  if (l.min7 > 0) return '<span class="pill leu" title="Nos últimos 7 dias, em ' + l.dias7 + ' dia' + (l.dias7 === 1 ? '' : 's') + '. Última leitura: ' + ult + '">📖 Leu ' + l.min7 + ' min' + (onde ? ' · ' + onde : '') + '</span>';
  return '<span class="pill leu nao' + (l.alerta ? ' faz-tempo' : '') + '" title="' + (ult ? 'Última leitura: ' + ult + (onde ? ' · ' + onde : '') : 'Abriu a biblioteca e ainda não leu') + '">📖 ' + (l.alerta ? 'Sem ler há ' + (l.parado == null ? 'muito tempo' : l.parado + ' dias') : 'Não leu nesta semana') + '</span>';
}
function seloRisco(a) {
  if (!novidades()) return '';
  var mot = riscoAluno(a); if (!mot.length) return '';
  return '<span class="pill risco" title="Precisa de um olhar a mais hoje: ' + esc(mot.join(', ')) + '">🚨 Atenção · ' + esc(mot.join(' · ')) + '</span>';
}
function avisoAtendimento(a) {
  var s = semAtendimento(a); if (!s || s.aulas < 2) return '';
  var pri = String(a.nome || '').trim().split(/\s+/)[0];
  var txt = pri + ' não recebe atendimento há ' + s.aulas + ' aula' + (s.aulas === 1 ? '' : 's');
  return '<span class="pill sem-at" title="Nenhuma marca de professor nem Checking no planner deste aluno desde então">⚠️ ' + esc(txt) + '</span>';
}
function prioMotivo(p) {
  var partes = [p.nivel === 'alta' ? 'prioridade alta' : p.nivel === 'media' ? 'prioridade média' : p.nivel === 'emdia' ? 'em dia' : 'sem dados'];
  if (p.atraso) partes.push(p.atraso + ' aula' + (p.atraso === 1 ? '' : 's') + ' atrás');
  if (p.pronto) partes.push('pronto para o Checking');
  if (p.expl) partes.push('esperando a Exploration');
  if (p.pct >= 30) partes.push(p.pct + '% faltas');
  return partes.join(' · ');
}
function outrosProfs(a) {
  var s = sessao() || {};
  var eu = s.master ? (function () { try { return (JSON.parse(localStorage.getItem('fisk_actas') || 'null') || {}).name || ''; } catch (e) { return ''; } })() : (s.name || '');
  var n = function (v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); };
  var meu = n(eu), meuPri = meu.split(' ')[0];
  var itens = (((estado.dados[a.raf] || {}).planner || {}).itens) || {};
  var limite = Date.now() - 30 * 864e5, por = {};
  Object.keys(itens).forEach(function (id) {
    var it = itens[id] || {};
    [[it.pq, it.pt], [it.aq, it.at]].forEach(function (par) {
      var quem = n(par[0]), t = Number(par[1]) || 0;
      if (!quem || !t || t < limite || it.ant === 1 || quem === 'ANTES DO PLANNER') return;
      /* só o nome INTEIRO conta como "sou eu": dois Carlos na escola escondiam o aviso um do outro (auditoria de 15/09/2026).
         Quando a sessão tem um nome de uma palavra só, o primeiro nome ainda serve. */
      if (meu && (quem === meu || (meu.indexOf(' ') < 0 && quem.split(' ')[0] === meuPri))) return;
      if (!por[quem] || por[quem].t < t) { var pn = String(par[0]).trim().split(/\s+/)[0]; por[quem] = { t: t, nome: pn.charAt(0).toUpperCase() + pn.slice(1).toLowerCase() }; }
    });
  });
  var lista = Object.keys(por).map(function (k) { return por[k]; }).sort(function (x, y) { return y.t - x.t; });
  if (!lista.length) return '';
  var dd = function (t) { var d = new Date(t); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2); };
  return '<span class="pill outro-prof" title="Marcas feitas por outro professor nos últimos 30 dias">👥 aula com ' + lista.slice(0, 2).map(function (x) { return esc(x.nome) + ' em ' + dd(x.t); }).join(' · ') + '</span>';
}
/* A JANELA DAS LIÇÕES (Pedro, 19/09/2026: "as 3 aulas rolando num scroll vertical, igual à visão do aluno"):
   todas as lições do livro empilhadas, cada uma com as suas três aulas; a janela mostra uma por vez, encaixa
   ao rolar e abre na lição do aluno. ▲ e ▼ lado a lado descem e sobem uma lição. Sem cadeado: é o professor.
   A lição vista fica guardada, para a janela não voltar ao início quando o cartão se redesenha após uma marca. */
function trilhaDeLicoes(a, plano, ctx, reg, ir) {
  var box = document.createElement('div'); box.className = 'trilha-lic';
  var nav = document.createElement('div'); nav.className = 'nav-lic';
  var setas = document.createElement('span'); setas.className = 'setas';
  var sobe = document.createElement('button'), desce = document.createElement('button');
  [[sobe, '▲', 'Lição anterior'], [desce, '▼', 'Próxima lição']].forEach(function (x) { x[0].type = 'button'; x[0].className = 'btn-seta'; x[0].textContent = x[1]; x[0].setAttribute('aria-label', x[2]); setas.appendChild(x[0]); });
  var vendo = document.createElement('span'); vendo.className = 'vendo';
  var volta = document.createElement('button'); volta.type = 'button'; volta.className = 'btn-nav volta'; volta.textContent = '📍 Voltar à atual'; volta.hidden = true;
  nav.appendChild(setas); nav.appendChild(vendo); nav.appendChild(volta);
  nav.appendChild(poeDica(nav, 'As setas mostram outra lição do livro: dá para explicar e marcar a lição seguinte sem esperar o card mudar. Para o aluno nada fica bloqueado por aqui.'));
  var jan = document.createElement('div'); jan.className = 'janela-lic'; jan.tabIndex = 0; jan.setAttribute('aria-label', 'Lições de ' + a.nome + ', role para ver as outras');
  /* LIÇÕES SOB DEMANDA (27/10/2026, "Minha aula mais leve"): o cartão montava as 18 lições do livro, e uma turma de 16
     passava de 14 mil nós. Agora nascem só as caixas vazias; a grade entra na lição à vista e nas vizinhas (enche). */
  var passos = [];
  plano.etapas.forEach(function (e, i) {
    if (!PlannerV2.estadoEtapa(plano, e.id, ctx)) return;
    var ps = document.createElement('div'); ps.className = 'passo-lic' + (i === ir ? ' atual' : ''); ps.dataset.i = i;
    jan.appendChild(ps); passos.push(ps);   /* sem rótulo: a linha das setas diz a lição que está na janela */
  });
  if (!passos.length) return box;
  var alturaH = 0;
  var enche = function (p) {
    var k = passos.indexOf(p), novo = false;
    [k - 1, k, k + 1].forEach(function (j) {
      var ps = passos[j]; if (!ps || ps.dataset.cheio) return;
      ps.dataset.cheio = '1'; novo = true;
      var i = +ps.dataset.i, g = gradeDaLicao(a, plano, plano.etapas[i].id, ctx, reg, i === ir);
      if (g) ps.appendChild(g);
    });
    return novo;
  };
  /* a altura: a da maior lição já montada, para o encaixe ser sempre de uma lição inteira (as vazias herdam) */
  var mede = function () {
    var cheios = passos.filter(function (p) { return p.dataset.cheio; });
    cheios.forEach(function (p) { p.style.minHeight = ''; });
    var h = Math.max.apply(null, cheios.map(function (p) { return p.offsetHeight; }).concat(alturaH));
    alturaH = h;
    passos.forEach(function (p) { p.style.minHeight = h + 'px'; });
    jan.style.height = h + 'px';
  };
  box.appendChild(nav); box.appendChild(jan);
  var vista = function () {
    var t = jan.scrollTop, melhor = passos[0];
    passos.forEach(function (p) { if (Math.abs(p.offsetTop - jan.offsetTop - t) < Math.abs(melhor.offsetTop - jan.offsetTop - t)) melhor = p; });
    return melhor;
  };
  var marca = function () {
    var p = vista(); if (!p) return;
    if (enche(p)) { mede(); vai(p, false); }
    var i = +p.dataset.i, e = plano.etapas[i];
    estado.verLic = estado.verLic || {}; estado.verLic[a.raf] = e.id;
    vendo.innerHTML = (i === ir ? 'Lição atual: ' : 'Vendo: ') + '<b>' + esc(e.rot) + '</b>' + (e.tema && e.tema !== e.rot ? ' · ' + esc(e.tema) : '') + (i > ir ? ' <em>(à frente)</em>' : i < ir ? ' <em>(anterior)</em>' : '');
    volta.hidden = i === ir;
    var k = passos.indexOf(p); sobe.disabled = k <= 0; desce.disabled = k >= passos.length - 1;
  };
  var vai = function (p, suave) { if (p) jan.scrollTo({ top: p.offsetTop - jan.offsetTop, behavior: suave ? 'smooth' : 'auto' }); };
  /* a seta vai à vizinha já montada, e a de depois dela entra antes de chegar */
  var anda = function (d) { var k = passos.indexOf(vista()) + d, p = passos[k]; if (!p) return; if (enche(p)) mede(); vai(p, true); };
  sobe.addEventListener('click', function () { anda(-1); });
  desce.addEventListener('click', function () { anda(1); });
  var atual = function () { return passos.filter(function (p) { return +p.dataset.i === ir; })[0]; };
  volta.addEventListener('click', function () { var p = atual(); if (p && enche(p)) mede(); vai(p, true); });
  var t0; jan.addEventListener('scroll', function () { clearTimeout(t0); t0 = setTimeout(marca, 80); }, { passive: true });
  var alvo = function () {
    var guardada = (estado.verLic || {})[a.raf];
    return passos.filter(function (p) { return plano.etapas[+p.dataset.i].id === guardada; })[0] || atual() || passos[0];
  };
  /* abre na guardada ou na atual. A atual ±1 já nasce montada (é onde o professor trabalha) */
  enche(alvo()); var pa = atual(); if (pa) enche(pa);
  var ajusta = function () {
    if (!jan.isConnected) { requestAnimationFrame(ajusta); return; }
    mede(); vai(alvo(), false); marca();
  };
  requestAnimationFrame(ajusta);
  /* mover o cartão no DOM (reposicionar) pode zerar a rolagem da janela: volta à lição que estava à vista */
  jan.realinha = function () { if (jan.isConnected && alturaH) { vai(alvo(), false); marca(); } };
  return box;
}
/* as três aulas de UMA lição (a grade), para qualquer lição do livro: a Minha aula empilha várias numa
   janela que rola na vertical, como o carrossel do aluno (Pedro, 19/09/2026) */
function gradeDaLicao(a, plano, etapaId, ctx, reg, ehAtual) {
  var est = PlannerV2.estadoEtapa(plano, etapaId, ctx);
  if (!est) return null;
  var ckL = reg[etapaId];
  /* "agora" e o contorno da aula atual só na lição em que o aluno está: nas outras, o estadoEtapa também marca uma */
  var grade = document.createElement('div'); grade.className = 'aulas';
  var datas = datasDasAulas(plano, etapaId, ctx);
  var ksTudo = PlannerV2.keepStudying ? PlannerV2.keepStudying(plano, etapaId, ctx, { hist: (estado.dados[a.raf] || {}).hist, recuo: 21 }) : null;
  var ksSug = ksTudo && ksTudo.sugeridos;
  est.aulas.forEach(function (au, ai) {
    var col = document.createElement('div'); col.className = 'aula' + ((ehAtual && au.atual) ? ' atual' : '');
    col.innerHTML = '<div class="t">Class ' + au.n + ' <b>' + esc(au.papel) + '</b>' + pilulaData(datas[ai], (ehAtual && au.atual)) + '</div>';
    var lista = document.createElement('div'); lista.className = 'lista'; col.appendChild(lista);
    au.itens.forEach(function (it) { if (!it.breve) lista.appendChild(linhaItem(a, it)); });   /* o Pre-Checking desligado não aparece */
    /* o Checking mora na aula em que acontece (pedido do Pedro, 13/09) */
    if (au.checking) {
      /* o Checking REALIZADO aparece na aula como estado, e não só como o
         botão "Editar" (Pedro, 14/09/2026): o verde-amarelo do CHECK do
         planner completo, a bolinha verde de quem marcou, o
         critério melhor, o dia e o professor. Editar vira botão de contorno. */
      var ckFeito = !!(ckL && ckL.feito);
      if (ckFeito) col.classList.add('ck-ok');   /* a aula inteira muda de cor quando o Checking já foi feito */
      if (ckFeito) {
        var quando = ckL.quando ? (function (d) { return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2); })(new Date(ckL.quando)) : '';
            var bons = (ckL.melhores && ckL.melhores.length ? ckL.melhores : (ckL.melhor ? [ckL.melhor] : []));
            var melhor = bons.map(function (v) { var c = CRITERIOS.find(function (x) { return x[0] === v; }); return c ? c[1].replace(/^\S+\s/, '').toLowerCase() : ''; }).filter(Boolean).join(', ');
        var partes = [melhor ? 'melhor em ' + esc(melhor) : '', esc(quando), ckL.quem ? esc(String(ckL.quem).trim().split(/\s+/)[0]) : ''].filter(Boolean);
        var estudar = ckL.resultado === 'estudar';
        var feitoBox = document.createElement('div'); feitoBox.className = 'ck-feito' + (estudar ? ' estudar' : '');
        feitoBox.innerHTML = '<span class="mk cheia-prof"></span><span class="ck-tx"><b>' + (estudar ? '📚 Estude mais · refazer o Checking' : '✓ Checking aprovado') + '</b>' + (partes.length ? '<small>' + partes.join(' · ') + '</small>' : '') + '</span>';
        lista.appendChild(feitoBox);
      }
      var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'btn ' + (ckFeito ? 'btn-ck-editar' : 'btn-ck'); bt.dataset.ck = etapaId;
      bt.textContent = ckFeito ? (estudar ? 'Refazer Checking' : 'Editar Checking') : 'Registrar Checking';
      if (ckFeito && estudar) bt.className = 'btn btn-ck';   /* o Estude mais pede um Checking NOVO, na tela grande */
      lista.appendChild(bt);
      if (ehAtual) lista.appendChild(poeDica(lista, 'O Checking é a conversa do fim da lição, toda falada: o aluno ouve e responde. No fim você escolhe Aprovado ou Estude mais, e nos dois pode marcar o que ele precisa melhorar e deixar pedidos. Aprovado libera a próxima lição e paga F$ 250.'));
      var prox = plano.etapas[plano.etapas.indexOf(plano.etapas.find(function (e) { return e.id === etapaId; })) + 1];
      if (prox) { var lb = document.createElement('p'); lb.className = 'libera'; lb.textContent = (ckL && ckL.feito ? (ckL.resultado === 'estudar' ? 'Estude mais: a ' + prox.rot + ' fica fechada até um novo Checking aprovado.' : 'Checking aprovado: ' + prox.rot + ' liberada para o aluno.') : 'Com o Aprovado, a ' + prox.rot + ' é liberada para o aluno.'); lista.appendChild(lb); }
    }
    /* UMA SUGESTÃO POR AULA (17/09/2026): o mesmo bloco verde que o aluno vê */
    var sug1 = (ksSug || []).filter(function (x) { return x.aula === ai; })[0];
    if (sug1) {
      var sb = document.createElement('div'); sb.className = 'sug1' + (sug1.feito ? ' ok' : '');
      sb.dataset.id = sug1.id; sb.dataset.tool = sug1.tool;
      sb.innerHTML = '<span class="st">Extra</span><span class="nm">' + sug1.icone + ' ' + esc(sug1.nm) + '</span>' +
        (sug1.feito ? '<span class="pct">' + (typeof sug1.pct === 'number' ? Math.round(sug1.pct) + '%' : '✓') + '</span>' : '');
      col.appendChild(sb);
    }
    grade.appendChild(col);
  });
  return grade;
}
/* AS CAPAS DOS LIVROS (Pedro, 29/10/2026). Na turma acadêmica todos estão no mesmo livro: uma bolinha só, no resumo
   de cima, e nenhuma na linha (quinze capas iguais não dizem nada). Na turma personalizada, cada aluno ganha a dele
   na própria linha. O aluno de fora (visitante, plantão) com livro diferente do da turma também ganha a dele. */
function capaImg(book, px, cls) {
  try { var h = window.FiskCapas ? window.FiskCapas.img(book, 'cv-livro' + (cls ? ' ' + cls : ''), book) : ''; return h ? h.replace('<img ', '<img width="' + px + '" height="' + px + '" ') : ''; } catch (e) { return ''; }
}
function capaDaTurma(alunos) {
  if (!window.FiskCapas) return null;
  var ids = {}; (alunos || []).forEach(function (a) { var id = FiskCapas.id(a.book); if (id) ids[id] = a.book; });
  var k = Object.keys(ids);
  return k.length === 1 ? { id: k[0], book: ids[k[0]] } : null;
}
function capasDoResumo() {
  if (!window.FiskCapas) return '';
  if (estado.capaTurma) return '<span class="cv-resumo">' + capaImg(estado.capaTurma.book, 40) + '<b>' + esc(estado.capaTurma.book) + '</b></span> · ';
  var vistos = {}, h = '';
  estado.alunos.forEach(function (a) { var id = FiskCapas.id(a.book); if (id && !vistos[id]) { vistos[id] = 1; h += capaImg(a.book, 30, 'empilha'); } });
  return h ? '<span class="cv-resumo cv-varios">' + h + '<b>' + Object.keys(vistos).length + ' livros</b></span> · ' : '';
}
function capaNaLinha(a) {
  if (!window.FiskCapas) return '';
  var id = FiskCapas.id(a.book);
  if (!id || (estado.capaTurma && estado.capaTurma.id === id)) return '';
  return capaImg(a.book, 34, 'na-linha');
}
function cartaoAluno(a) {
  var plano = planoDe(a.book);
  var ctx = ctxDe(a);
  var pos = posicaoDe(a, plano, ctx), posReal = pos;
  /* a lição real do aluno no livro: a janela das lições abre nela */
  var idxReal = plano ? plano.etapas.findIndex(function (e) { return e.id === posReal.id; }) : -1;
  var reg = ctx.planner.plano.checking || {};
  var ckAtual = reg[pos.id];
  var card = document.createElement('section'); card.className = 'al'; card.dataset.raf = a.raf;
  card.dataset.rank = estado.prioridade && a._rank || '';   /* o reposicionar refaz o cartão quando o número muda */
  if (plano) card.style.cssText = corDoEstagio(plano);   /* cada estágio com a sua cor, a mesma do planner completo */
  var cab = document.createElement('div'); cab.className = 'al-cab';
  var atras = Number(a.aulasAtraso) || 0;
  var plan = a._plan;
  var nivelRot = { alta: 'prioridade alta', media: 'prioridade média', emdia: 'em dia', semdados: 'sem dados' };
  if (estado.atendidos[a.raf]) card.classList.add('atendido');
  if (faltouHoje(a)) card.classList.add('faltou');
  if (a.visitante) card.classList.add('visitante');
  var aniv = anivSemanaCalendario(a), anivHoje = aniv && anivEhHoje(a);
  if (aniv) card.classList.add('aniv');
  cab.innerHTML = '<span class="mover"><button type="button" class="arrasta" aria-label="Arrastar ' + esc(a.nome) + ' para outra posição" title="Segure e arraste para mudar a ordem">⠿</button><button type="button" class="sobe" aria-label="Subir ' + esc(a.nome) + '" title="Subir uma posição">↑</button><button type="button" class="desce" aria-label="Descer ' + esc(a.nome) + '" title="Descer uma posição">↓</button></span><span class="nome">' + (aniv ? '🎂 ' : '') + esc(a.nome) + '</span>' + rafTag(a) +
    (aniv ? '<span class="ak-aniv' + (anivHoje ? ' hoje' : '') + '">🎉 ' + (anivHoje ? 'Aniversário HOJE!' : 'Aniversário ' + esc(aniv)) + '</span>' : '') + (a.visitante ? '<span class="visita" title="Aluno trazido pela busca">' + (estado.plantao ? 'plantão' : 'de outra turma') + (a.turma ? ' · ' + esc(String(a.turma).split('\n')[0]) : '') + '</span><button type="button" class="tirar" data-tirar="' + esc(a.raf) + '">Tirar da tela</button>' : '') + botoesCurso(a) + capaNaLinha(a) + '<span class="livro' + (plano ? ' cor' : '') + '">' + esc(a.book || '') + '</span>' +
    (estado.prioridade ? '' : plan ? '<span class="pill nv-' + esc(plan.nivel || 'emdia') + '">' + esc(nivelRot[plan.nivel] || plan.nivel || '') + '</span>' : (estado.plano ? '<span class="pill fora">fora do roteiro</span>' : '')) +
    (estado.prioridade && a._rank ? '<span class="pill prio nv-' + esc(a._prio.nivel) + '" title="' + esc(prioMotivo(a._prio)) + '">⚡ ' + a._rank + 'º · ' + esc(prioMotivo(a._prio)) + '</span>' : '') +
    seloRisco(a) +
    seloLeitura(a) +
    avisoAtendimento(a) +
    outrosProfs(a) +
    (plano ? '' : '<span class="pill pos">📍 ' + esc(posReal.rot) + '</span>') +   /* com planner, a linha das setas já diz a lição */
    (atras > 0 ? '<span class="pill atras">' + atras + ' aula' + (atras === 1 ? '' : 's') + ' atrás do plano</span>' : '') +
    (ckAtual && ckAtual.feito ? '<span class="pill chk">✓ Checking ' + esc(pos.id) + '</span>' : '') +   /* pendente: o botão Registrar Checking já diz */
    (plano ? '' : '<span class="acoes"><button type="button" class="btn btn-ck" data-ck>' + (ckAtual && ckAtual.feito ? 'Editar Checking' : 'Registrar Checking') + '</button></span>') +
    (plano ? '<button type="button" class="pill aguia" data-aba title="O plano de curso inteiro, numa aba nova do navegador">🦅 Ver planner completo ↗</button>' : '');
  card.appendChild(cab);
  var btTirar = cab.querySelector('[data-tirar]'); if (btTirar) btTirar.addEventListener('click', function () { tirarVisitante(a.raf); });
  cab.querySelectorAll('[data-curso]').forEach(function (b) { b.addEventListener('click', function () { var m = (a.mats || [])[+b.dataset.curso]; if (m) trocarCursoVisitante(a, m); }); });
  /* o planner completo abre sempre numa aba nova (Pedro, 16/09/2026) */
  var btAba = cab.querySelector('[data-aba]');
  if (btAba) btAba.addEventListener('click', function () { abrirEmOutraAba(a); });
  var corpo = document.createElement('div'); corpo.className = 'al-corpo';
  var esq = document.createElement('div'); esq.className = 'esq';
  corpo.appendChild(esq); corpo.appendChild(caixaObs(a));
  card.appendChild(corpo);
  /* daqui para baixo, tudo o que é da lição entra na coluna da esquerda */
  var cardReal = card; card = { appendChild: function (n) { esq.appendChild(n); }, querySelectorAll: function (q) { return cardReal.querySelectorAll(q); }, classList: cardReal.classList, dataset: cardReal.dataset, querySelector: function (q) { return cardReal.querySelector(q); } };
  /* a nota da foto da fila só aparece enquanto a anotação do servidor está
     vazia: desde 14/09/2026 as duas são o mesmo campo, e o Planejador grava lá */
  var obsSrv = ((estado.dados[a.raf] || {}).planner || {}).obs || '';
  var notaFila = plan && plan.nota && !obsSrv ? plan.nota : '';
  if (false && plan && (plan.atividade || notaFila)) {   /* a atividade do dia saiu com o Planejador (16/09/2026) */
    var pa = document.createElement('div'); pa.className = 'plano-ativ';
    pa.innerHTML = (plan.atividade ? '🎯 ' + esc(plan.atividade) : '') + (notaFila ? ' <i>· ' + esc(notaFila) + '</i>' : '');
    card.appendChild(pa);
  }

  if (plano) {
    var est = PlannerV2.estadoEtapa(plano, pos.id, ctx);
    if (est) {
      card.appendChild(trilhaDeLicoes(a, plano, ctx, reg, idxReal));
      var ks = quadroKS(a, plano, pos, ctx); if (ks) card.appendChild(ks);
    }
  } else if (estado.plantao && estado.tutPend && estado.tutPend[a.raf]) {
    card.appendChild(tutPendCaixa(a));
  } else {
    var sp = document.createElement('div'); sp.className = 'sem-plano';
    sp.textContent = 'O gabarito do ' + (a.book || 'livro') + ' ainda não foi transcrito: por enquanto só o Checking é registrado aqui.';
    card.appendChild(sp);
  }
  /* aluno atendido: vai para o fim da fila e o próximo sobe */
  var at = document.createElement('div'); at.className = 'atend';
  var ba = document.createElement('button'); ba.type = 'button'; ba.className = 'btn btn-atend';
  ba.textContent = estado.atendidos[a.raf] ? '↺ Desfazer atendido' : '✓ Aluno atendido';
  ba.addEventListener('click', function () { atender(a); });
  at.appendChild(ba);
  if (!estado.plantao) {
    var bf = document.createElement('button'); bf.type = 'button'; bf.className = 'btn btn-falta';
    bf.textContent = faltouHoje(a) ? '↺ Desfazer falta' : '✗ Faltou';
    bf.title = 'Lança "a" na aula de hoje do card, se a célula ainda estiver vazia ou só com o placeholder';
    bf.addEventListener('click', function () { marcarFalta(a); });
    at.appendChild(bf);
  }
  if (estado.atendidos[a.raf]) { var q = document.createElement('span'); q.className = 'quando'; var dt = new Date(estado.atendidos[a.raf]); q.textContent = 'Atendido às ' + ('0' + dt.getHours()).slice(-2) + ':' + ('0' + dt.getMinutes()).slice(-2); at.appendChild(q); }
  card.appendChild(at);
  /* por delegação: as lições fora da vista só ganham os botões quando entram na janela (trilhaDeLicoes) */
  cardReal.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-ck]'); if (!b || !cardReal.contains(b)) return;
    var e = plano && plano.etapas.find(function (x) { return x.id === b.dataset.ck; }); iniciarChecking(cardReal, a, plano, e ? { id: e.id, rot: e.rot, tema: e.tema } : pos);
  });
  if (estado.aberto === a.raf) abrirChecking(cardReal, a, plano, pos);
  return cardReal;
}

/* ── o quadro do Keep Studying (Pedro, 14/09/2026: "junta atividades feitas e
   keep studying num quadro só") ──
   Eram duas linhas soltas embaixo das aulas, e o professor não via a diferença
   entre elas. Agora é uma célula só, no verde da coluna do planner completo:
   em cima o que o gabarito sugere para a lição, com ✓ e a melhor
   nota; embaixo o que MAIS o aluno fez no portal desde a primeira aula dela
   (sem aula dada no card, nos últimos 21 dias). O que já está ticado em cima
   não se repete embaixo. A conta é do PlannerV2.keepStudying, a mesma do
   planner completo, para as duas telas nunca discordarem. */
function quadroKS(a, plano, pos, ctx) {
  if (!PlannerV2.keepStudying) return null;   /* planner-v2.js de antes do quadro, preso num cache */
  var ks = PlannerV2.keepStudying(plano, pos.id, ctx, { hist: (estado.dados[a.raf] || {}).hist, recuo: 21 });
  var o = ks && ks.outros, mostraMais = !!(o && (o.grupos.length || !o.total));
  /* AS SUGESTÕES SAÍRAM DAQUI (17/09/2026): cada uma mora na sua aula. Aqui fica o que ele fez ALÉM delas. */
  if (!mostraMais) return null;
  var cel = document.createElement('div'); cel.className = 'aula ks';
  cel.innerHTML = '<div class="t" title="O que o aluno fez no portal além da prática sugerida de cada aula">Também fez no portal</div>';
  var lista = document.createElement('div'); lista.className = 'lista';
  if (mostraMais) {
    var desde = o.recuo ? 'nos últimos ' + o.recuo + ' dias' : 'desde ' + o.ini.split('-').reverse().slice(0, 2).join('.');
    var mais = document.createElement('div'); mais.className = 'ks-mais';
    mais.innerHTML = o.total
      ? '<b>' + desde + '</b>' + o.grupos.map(function (g) {
          return '<span' + (g.ids && g.ids.length ? ' title="' + esc(g.ids.join(', ')) + '"' : '') + '>' + g.icone + ' ' + esc(g.rot.pt) + ' ×' + g.n + (g.best !== null ? ' <i>' + Math.round(g.best) + '%</i>' : '') + '</span>';
        }).join('')
      : '<b>Nada no portal ' + desde + '</b>';
    lista.appendChild(mais);
  }
  cel.appendChild(lista);
  return cel;
}
/* a data de cada aula, do card: a mesma régua do planner do aluno (datasDaEtapa) */
function datasDasAulas(plano, etapaId, ctx) {
  var etapa = plano.etapas.find(function (e) { return e.id === etapaId; }); if (!etapa) return [];
  var cels = (ctx.cels || []).filter(function (c) { return c && c.c && (PlannerV2.temCel ? PlannerV2.temCel(etapa.celulas, c.c) : etapa.celulas.indexOf(c.c) > -1) && (c.s === 'dada' || c.s === 'plano' || c.s === 'falta'); });
  return etapa.aulas.map(function (a, i) { return cels[i] || null; });
}
function pilulaData(d, atual) {
  var hoje = new Date(); var iso = hoje.getFullYear() + '-' + ('0' + (hoje.getMonth() + 1)).slice(-2) + '-' + ('0' + hoje.getDate()).slice(-2);
  if (!d || !d.d) return atual ? '<span class="agora">agora</span>' : '';   /* "sem data" é o normal da aula futura */
  var p = d.d.split('-'), rot = p[2] + '.' + p[1];
  if (d.d === iso) return '<span class="agora">hoje · ' + rot + '</span>';
  if (d.s === 'dada') return '<span class="dt dada">' + rot + ' · dada</span>';
  if (d.s === 'falta') return '<span class="dt falta">' + rot + ' · falta</span>';
  return '<span class="dt' + (d.d < iso ? ' tarde' : '') + '">' + rot + (d.d < iso ? ' · prevista' : '') + '</span>';
}
/* ── a anotação livre do professor (pedido do Pedro, 13/09) ──
   Fica na linha do planner do aluno (`obs`), só o professor lê. Salva ao
   parar de escrever (1,2 s) e ao sair do campo.

   ── O E-COUNSELING ENTROU AQUI EM 20/09/2026 ─────────────────────────────
   O botão era promessa desde 13/09 e agora cumpre, e é DESTA tela que ele
   faz mais sentido: é aqui que o professor está durante a aula, com o aluno
   na frente. Dois gestos diferentes, de propósito:

   · "💬 Counseling" abre o documento do aluno numa gaveta, por cima desta
     tela, sem perder a turma de vista.
   · "➕ Registrar no counseling" leva o que está escrito na anotação para a
     mesma gaveta, JÁ NO CAMPO, para o professor conferir e salvar.

   A anotação NÃO vira registro sozinha, e isso é decisão: ela é rascunho do
   dia ("trazer o livro", "faltou de novo"), some quando o professor apaga, e
   o counseling é registro permanente que ninguém apaga. Copiar tudo
   automaticamente encheria o documento do aluno de bilhete de recado. */
var obsTimer = {};
/* O TEXTO QUE AINDA NÃO CHEGOU AO SERVIDOR (28/12/2026, auditoria): a caixa nascia sempre do planner lido, e qualquer
   redesenho no meio da escrita (a resposta de uma bolinha, a releitura) trocava o texto novo pelo antigo, que ia por cima
   no blur. Agora: `obsRasc` guarda o que está sendo digitado, a fila guarda o que ficou sem internet, e `obsSalva` segura
   o recém-gravado contra uma resposta que saiu do servidor antes dele. */
var obsRasc = {}, obsSalva = {}, obsIndo = {}, obsVez = {}, obsSt = {};
function obsNaFila(raf) {
  var it = filaLe().filter(function (x) { return x.acao && x.acao.raf === raf && x.acao.patch && 'obs' in x.acao.patch; }).pop();
  return it ? it.acao.patch.obs : null;
}
function obsGravada(raf) { var f = obsNaFila(raf); return f != null ? f : ((estado.dados[raf] || {}).planner || {}).obs || ''; }
function obsAtual(raf) { return obsRasc[raf] ? obsRasc[raf].v : obsGravada(raf); }
function obsDigita(a, v) { obsRasc[a.raf] = { v: v, book: a.book }; }
function salvaObs(a) {
  var r = obsRasc[a.raf]; if (!r) return;
  var v = r.v.trim();
  if (obsIndo[a.raf] === v) return;                                    /* o timer e o blur chegam juntos */
  if (obsIndo[a.raf] == null && v === obsGravada(a.raf)) { delete obsRasc[a.raf]; return; }
  obsIndo[a.raf] = v; diz('Salvando…');
  /* uma por vez: duas gravações soltas podiam chegar fora de ordem, e a antiga ficava */
  obsVez[a.raf] = (obsVez[a.raf] || Promise.resolve()).then(function () {
    return post({ action: 'plannerProf', raf: a.raf, book: a.book, patch: { obs: v } });
  }).then(function (resp) {
    obsSalva[a.raf] = { v: v, t: Date.now() };
    if (resp.planner) estado.dados[a.raf] = Object.assign(estado.dados[a.raf] || {}, { planner: aplicaNotasPendentes(a.raf, aplicaPendentes(a.raf, resp.planner)) });
    else { var dd = estado.dados[a.raf] = estado.dados[a.raf] || {}; dd.planner = dd.planner || {}; dd.planner.obs = v; }
    diz(v ? '✓ Anotação salva' : '✓ Anotação apagada');
    fim(true);
  }, function (e) {
    if (ehDeRede(e) || ehLento(e)) {
      filaAcao('obs|' + a.raf, { action: 'plannerProf', raf: a.raf, book: a.book, patch: { obs: v } });
      diz(ehDeRede(e) ? '📴 Guardada sem internet: vai quando a rede voltar' : '⏳ Guardada neste aparelho: o servidor está lento e ela vai sozinha');
      fim(true); return;
    }
    diz('⚠️ Não salvou: ' + e.message + '. O texto continua aqui.');
    toast('⚠️ A anotação de ' + (nomeDoRaf(a.raf) || a.raf) + ' não salvou: ' + e.message + '. O texto continua na caixa.', 9000);
    fim(false);
  });
  function diz(m) { if (obsSt[a.raf]) obsSt[a.raf].textContent = m; }   /* na caixa que está na tela agora: o redesenho troca a caixa */
  function fim(guardou) {
    if (obsIndo[a.raf] === v) delete obsIndo[a.raf];
    if (guardou && obsRasc[a.raf] && obsRasc[a.raf].v.trim() === v) delete obsRasc[a.raf];   /* digitou mais: o resto continua por salvar */
  }
}
/* liga a caixa de texto (a do planner e a da chamada kids) */
function ligaObs(ta, st, a) {
  ta.value = obsAtual(a.raf); obsSt[a.raf] = st;
  ta.addEventListener('input', function () { obsDigita(a, ta.value); st.textContent = ''; clearTimeout(obsTimer[a.raf]); obsTimer[a.raf] = setTimeout(function () { salvaObs(a); }, 1200); });
  ta.addEventListener('blur', function () { clearTimeout(obsTimer[a.raf]); salvaObs(a); });
}
/* fechou a página com texto por salvar: ele entra na fila do aparelho */
function guardaObsPendentes() {
  Object.keys(obsRasc).forEach(function (raf) {
    var r = obsRasc[raf], v = r.v.trim();
    if (v !== obsGravada(raf)) filaAcao('obs|' + raf, { action: 'plannerProf', raf: raf, book: r.book, patch: { obs: v } });
  });
}
window.addEventListener('pagehide', guardaObsPendentes);
/* redesenhar com o professor escrevendo: o cursor volta para onde estava */
function comFocoNaObs(fn) {
  var el = document.activeElement, dono = el && el.tagName === 'TEXTAREA' && el.closest && el.closest('.obs, .ak-obs') ? el.closest('.al[data-raf]') : null;
  var raf = dono && dono.dataset.raf, i = dono && el.selectionStart, f = dono && el.selectionEnd;
  fn();
  if (!raf) return;
  var novo = document.querySelector('.al[data-raf="' + raf + '"] .obs textarea, .al[data-raf="' + raf + '"] .ak-obs textarea');
  if (novo && novo !== document.activeElement) { novo.focus({ preventScroll: true }); try { novo.setSelectionRange(i, f); } catch (e) {} }
}
function caixaObs(a) {
  var box = document.createElement('div'); box.className = 'obs';
  box.innerHTML = '<label>📝 Anotações · só professores</label>' +
    '<textarea maxlength="600" placeholder="Ex.: aniversário na próxima aula; conversar com a família; pediu mais exercícios de listening…"></textarea>' +
    '<div class="st"></div>' +
    '<div class="ec-linha">' +
      '<button type="button" class="ec" data-ec="abrir">💬 Counseling</button>' +
      '<button type="button" class="ec" data-ec="mandar" hidden>➕ Registrar no counseling</button>' +
    '</div>';
  var ta = box.querySelector('textarea'), st = box.querySelector('.st');
  var btAbrir = box.querySelector('[data-ec=abrir]'), btMandar = box.querySelector('[data-ec=mandar]');
  function ctxCounseling(texto) {
    return { escola: estado.escola, professor: estado.prof, turma: estado.turma,
             aluno: a.nome, estagio: a.book || '', texto: texto || '' };
  }
  btAbrir.addEventListener('click', function () { fiskCounselingGaveta(ctxCounseling('')); });
  btMandar.addEventListener('click', function () { fiskCounselingGaveta(ctxCounseling(ta.value.trim())); });
  function pintaEc() { btMandar.hidden = !ta.value.trim(); }
  ta.addEventListener('input', pintaEc);
  ligaObs(ta, st, a);
  pintaEc();
  return box;
}

function linhaItem(a, it) {
  /* a marca e o toque vêm da régua do portal (PlannerV2.marcaClasses e
     toqueProf, 14/09/2026): o professor vê a mesma bolinha que o aluno, e o
     toque anda em três tempos: a metade dele → a bolinha inteira, com a do
     aluno em nome dele → vazia. Video Activity, QR Code, tarefa e o que a
     plataforma já provou não têm toque. */
  var classes = it.classes || [], toque = it.toque || null;
  var feito = it.quem === 'aluno' ? (it.a || it.plat) : it.feito;
  var b = document.createElement('button'); b.type = 'button'; b.dataset.id = it.id;   /* o id do gabarito: a sincronia com o papel e as outras vistas é conferida por ele */
  b.className = 'it' + (toque ? ' pode' : '') + (feito ? ' feito' : '') + (it.marca === 'expl' || /^(bi|pi|po|qi)$/.test(it.code || '') ? ' xp' : '') + (it.breve ? ' breve' : '');
  if (it.breve) b.disabled = true;   /* o Pre-Checking desligado (Pedro, 14/09/2026): cinza, "soon" */
  /* A EXPLICAÇÃO EM PARTES (Pedro, 19/12/2026): uma bolinha por ponto de explicação, cada uma com o toque dela, e o
     "✓ todas" no fim da linha. O planner-v2.js do portal manda as partes prontas (classes, título e toque). */
  var partes = (it.partes && it.partes.length > 1) ? it.partes : null;
  if (partes) toque = null;   /* a linha inteira não toca: quem toca é cada bolinha */
  var mk = partes
    ? '<span class="mks' + (partes.length > 4 ? ' muitas' : '') + '">' + partes.map(function (x, k) { return '<span class="mk ' + x.classes.join(' ') + '" data-parte="' + k + '" role="button" tabindex="0" title="' + esc(x.titulo || '') + '"></span>'; }).join('') + '</span>'
    : '<span class="mk ' + classes.join(' ') + '"></span>';
  var qd = it.pt ? (function (d) { return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2); })(new Date(it.pt)) : '';
  var capa = '';
  if (it.code === 'va') { var ep = (String(it.nm).match(/(\d+)/) || [])[1] || '1'; capa = '<img class="capa" alt="" src="https://portalfisk.com.br/assets/img/videobook/' + livroId(a.book) + '/' + ep + '-cover.jpg" onerror="this.remove()">'; }
  /* só o primeiro nome na linha miúda; o nome inteiro fica no title */
  var quem = it.ant === 1 ? '<span class="quem" title="Aula dada antes do lançamento do Planner (pelo card)">antes do Planner</span>' : it.pq ? '<span class="quem" title="' + esc('Confirmado por ' + it.pq + (qd ? ' em ' + qd : '')) + '">✓ ' + esc(String(it.pq).trim().split(/\s+/)[0]) + (qd ? ' · ' + qd : '') + '</span>' : '';
  b.innerHTML = mk + capa + '<span class="tx' + (quem ? ' com-quem' : '') + '">' + esc(it.nm) + (it.breve ? ' · soon' : '') + quem + '</span>' + (it.pg ? '<span class="pg">' + esc(it.pg) + '</span>' : '');
  if (partes) {
    var cheias = partes.every(function (x) { return x.prof; });
    b.innerHTML += '<span class="todas" role="button" tabindex="0" title="' + (cheias ? 'Esvazia todas as partes da explicação' : 'Marca todas as partes da explicação de uma vez') + '">' + (cheias ? '↩ limpar' : '✓ todas') + '</span>';
    b.classList.add('com-partes');
    var tocaParte = function (k) {
      var x = partes[k]; if (x && x.toque) confirmar(a, it.id, x.toque);
    };
    var tocaTodas = function () { confirmar(a, it.id, cheias ? { p: 0 } : { p: 1 }); };
    b.querySelectorAll('.mk[data-parte]').forEach(function (s) {
      var k = +s.dataset.parte;
      s.addEventListener('click', function (ev) { ev.stopPropagation(); tocaParte(k); });
      s.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); tocaParte(k); } });
    });
    var bt = b.querySelector('.todas');
    bt.addEventListener('click', function (ev) { ev.stopPropagation(); tocaTodas(); });
    bt.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); tocaTodas(); } });
    b.title = 'Toque em cada bolinha (uma por parte da explicação) ou em ✓ todas';
    return b;
  }
  b.title = toque ? 'Toque: a sua metade, depois a bolinha inteira, depois vazia'
    : (it.marca === 'tri' ? 'A tarefa é só do aluno' : (it.marca === 'aluno' ? 'Só o aluno marca: o professor não tem como ver' : (it.plat || it.marca === 'plataforma' ? 'A plataforma preenche' : '')));
  if (toque) b.addEventListener('click', function () { confirmar(a, it.id, toque); });
  return b;
}

/* ── a metade do professor: um toque, um POST; a resposta é o planner fundido ── */
var salvando = {};
/* as marcas ainda a caminho, por aluno: a resposta de UMA gravação traz o
   planner inteiro do servidor, e sem isto ela apagava da tela a bolinha
   clicada logo depois, que ainda não tinha chegado lá (Pedro, 14/09/2026) */
var pendentes = {};
function aplicaPendentes(raf, planner) {
  var p = pendentes[raf] || {};
  planner.itens = planner.itens || {};
  /* resposta que saiu do servidor antes da anotação ser gravada não traz a antiga de volta */
  if (obsSalva[raf]) { if (Date.now() - obsSalva[raf].t < 60000) planner.obs = obsSalva[raf].v; else delete obsSalva[raf]; }
  Object.keys(p).forEach(function (id) {
    var marca = p[id], it = Object.assign({}, planner.itens[id] || {});
    delete it.ant; if ('p' in marca) { delete it.pp; if (marca.p) { it.p = 1; it.pq = it.pq || (sessao() || {}).name || 'você'; it.pt = it.pt || Date.now(); } else { delete it.p; delete it.pq; delete it.pt; } }
    if ('pp' in marca) { if ((marca.pp || []).some(Boolean)) { it.p = 1; it.pq = it.pq || (sessao() || {}).name || 'você'; it.pt = it.pt || Date.now(); it.pp = marca.pp.slice(); } else { delete it.p; delete it.pq; delete it.pt; delete it.pp; } }
    if ('a' in marca) { if (marca.a) { it.a = 1; it.aq = it.aq || (sessao() || {}).name || 'você'; it.at = it.at || Date.now(); } else { delete it.a; delete it.at; delete it.aq; } }
    if (it.p || it.a) planner.itens[id] = it; else delete planner.itens[id];
  });
  return planner;
}
/* Um toque, um POST. A trava é por ITEM (não por aluno): o Apps Script pode
   levar até 30 s numa fila de gravações, e a trava por aluno fazia os toques
   seguintes morrerem em silêncio ("toca e nada acontece", Claudinei,
   13/09/2026). Passou de 1,5 s, avisa que está gravando; passou de 25 s,
   desiste e avisa. Tudo vai para o console também. */
/* OTIMISTA (pedido do Pedro, 13/09): a bolinha muda na hora, e o servidor
   confirma por trás. Se o servidor recusar ou demorar mais de 25 s, a marca
   volta e o professor é avisado. Toques seguidos no mesmo item vão em fila. */
/* ── a fila de quando a internet cai ──────────────────────────────────────
   Antes, marca que não salvou voltava atrás e o professor tinha que tocar de
   novo depois da aula. Agora, quando o erro é de REDE (e só nesse caso), a
   marca fica na tela e o pedido espera no aparelho. A fila é enviada quando a
   rede volta, a cada 20 s e ao abrir a página. Erro do servidor continua
   desfazendo a marca: ali o problema não é esperar. */
var FILA_K = 'th:fila:v1';
function filaLe() { try { return JSON.parse(localStorage.getItem(FILA_K) || '[]'); } catch (e) { return []; } }
function filaGrava(f) { try { localStorage.setItem(FILA_K, JSON.stringify(f.slice(-300))); } catch (e) {} pintaFilaOff(); }
/* Rede CAÍDA é só isto: o navegador diz que está offline, ou o fetch falhou de fato (TypeError "Failed to
   fetch" / "Load failed" / "NetworkError"). O TEMPO LIMITE não entra aqui (auditoria de 30/10/2026, A1): em dia
   de card lento, cada marca estourava os 25 s, a tela dizia "📴 Sem internet" com internet e reenviava um pedido
   que quase sempre já tinha gravado. */
function ehDeRede(e) {
  if (navigator.onLine === false) return true;
  if (typeof fiskEhTimeout === 'function' && fiskEhTimeout(e)) return false;
  var m = String((e && e.message) || e || '');
  return (e instanceof TypeError) || /failed to fetch|load failed|networkerror|network request/i.test(m);
}
/* demorou, está ocupado ou respondeu uma página de erro: não é recusa e não é falta de internet */
function ehLento(e) { return (typeof fiskEhTimeout === 'function' && fiskEhTimeout(e)) || (!!e && !e.recusa && !ehDeRede(e) && !/sess[ãa]o/i.test(e.message || '')); }
/* Auditoria de 26/10/2026, três regras novas:
   · cada marca guardada leva a DATA da aula e o NOME de quem marcou. Sem a data, a marca de segunda enviada
     na quarta caía na aula de quarta; com ela, o servidor grava no planner e recusa o card fora do dia;
   · uma marca nova no mesmo item substitui a guardada (senão a antiga voltava depois de o professor desfazer);
   · só sai com a sessão de quem marcou, e erro de sessão não descarta: espera a pessoa entrar de novo. */
function filaChave(it) { if (it.acao) return 'a:' + it.chave; return it.raf + '|' + Object.keys((it.patch && it.patch.itens) || {}).join(','); }
/* A FILA VALE PARA TODO CLIQUE DA AULA (Pedro, 28/11/2026: "o computador precisaria armazenar os cliques no planner, o
   checking, para quando voltar a internet jogar para o servidor"): além das bolinhas, a falta, a presença, o checking, a
   anotação, a nota no card e o "Salvar ordem" entram aqui quando a rede cai. `chave` diz o que uma ação nova substitui
   (o último clique no mesmo aluno e no mesmo assunto vale); o pedido sai depois igualzinho, com a data do clique. */
var FILA_COM_DATA = { plannerFalta: 1, plannerPresenca: 1, plannerProf: 1 };
function filaAcao(chave, body) {
  var b = {}; Object.keys(body).forEach(function (k) { if (k !== 'token') b[k] = body[k]; });
  postContexto(b);   /* o dia e o plano do momento do clique */
  filaEnfileira({ acao: b, chave: chave, raf: b.raf || '', quando: Date.now() });
}
/* O CLIQUE NOVO VENCE O GUARDADO (revisão de 29/11/2026): se a mesma coisa (a falta, a presença, a anotação, o checking,
   a nota, a ordem da turma) for feita de novo COM internet, a versão guardada sem internet sai da fila. Antes ela subia
   depois e desfazia o que acabou de ser feito (a falta desfeita voltava). */
function filaAssunto(b) {
  if (!b || !b.action) return '';
  if (b.action === 'planejamentoSalva') return b.action + '|' + b.escola + '|' + b.turma + '|' + (b.data || '');
  if (b.action === 'plannerProf') return b.action + '|' + b.raf + '|' + Object.keys(b.patch || {}).sort().join(',') + (b.patch && b.patch.checking ? '|' + b.patch.checking.licao : '');
  if (/^planner(Falta|Presenca|NotaCard)$/.test(b.action)) return b.action + '|' + b.raf;
  if (b.action === 'planoTurmaMarca' && b.item) return b.action + '|' + b.escola + '|' + b.turma + '|' + b.livro + '|' + b.item;
  return '';
}
function filaTiraIgual(body) {
  var a = filaAssunto(body); if (!a) return;
  var f = filaLe(), g = f.filter(function (it) { return !(it.acao && filaAssunto(it.acao) === a); });
  if (g.length !== f.length) { filaGrava(g); try { pintaFilaOff(); } catch (e) {} }
}
function filaTira(raf, id) {
  var f = filaLe(), g = f.filter(function (it) { return filaChave(it) !== raf + '|' + id; });
  if (g.length !== f.length) filaGrava(g);
}
function filaEnfileira(item) {
  item.data = item.data || hojeIsoTH(); item.quem = item.quem || (sessao() || {}).name || '';
  if (!item.nome && item.raf) item.nome = nomeDoRaf(item.raf);
  var f = filaLe().filter(function (it) { return filaChave(it) !== filaChave(item); });
  f.push(item); filaGrava(f);
}
function filaMinhas() { var eu = (sessao() || {}).name || ''; return filaLe().filter(function (it) { return !it.quem || it.quem === eu; }); }
function pintaFilaOff() {
  var el = $('fila-off'); if (!el) return;
  var f = filaMinhas();
  if (!f.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = '<span>⏳ ' + f.length + ' marca' + (f.length === 1 ? '' : 's') + ' esperando a internet ou o servidor. Elas estão guardadas neste aparelho e vão sozinhas quando a rede voltar ou o servidor responder.</span>' +
    '<button type="button" data-fila-agora>Tentar agora</button>';
  el.querySelector('[data-fila-agora]').addEventListener('click', function () { filaDrena(true); });
}
var filaEnviando = false;
function nomeDoRaf(raf) { var a = (estado.alunos || []).filter(function (x) { return x.raf === raf; })[0]; return a ? String(a.nome || '').replace(/\s*\([^)]*\)/g, '').trim() : ''; }
/* o que era, de quem e de que dia: se o servidor recusar, o professor precisa saber o que refazer */
function filaDescreve(it) {
  var b = it.acao || { action: 'plannerProf', patch: it.patch || {} }, p = b.patch || {}, ids = Object.keys(p.itens || {}), o;
  if (b.action === 'plannerFalta') o = b.desfazer ? 'a falta desfeita' : 'a falta';
  else if (b.action === 'plannerPresenca') o = 'a presença';
  else if (b.action === 'plannerNotaCard') o = 'a anotação para o card';
  else if (b.action === 'planoTurmaMarca') o = 'a marca do projeto na turma ' + String(b.turma || '').split('\n')[0];
  else if (b.action === 'planejamentoSalva') o = 'a ordem da turma ' + (b.turma || '');
  else if (p.checking) o = 'o Checking ' + (p.checking.licao || '');
  else if ('obs' in p) o = 'a anotação';
  else if (p.notas) o = 'a nota';
  else { var l = /(?:^|[^a-z])l(\d+)/i.exec(ids[0] || ''); o = 'a marca' + (l ? ' da Lesson ' + l[1] : ids[0] ? ' ' + ids[0] : ''); }
  var d = String(it.data || '').split('-');
  return o + (it.nome || it.raf ? ' de ' + (it.nome || it.raf) : '') + (d.length === 3 ? ' (' + d[2] + '/' + d[1] + ')' : '');
}
function filaDrena(avisar) {
  if (filaEnviando) return;
  var f = filaMinhas(); if (!f.length) return;
  filaEnviando = true;
  var item = f[0], chave = filaChave(item);
  function tira() { filaGrava(filaLe().filter(function (it) { return !(filaChave(it) === chave && it.quando === item.quando); })); }
  var pedido = item.acao ? Object.assign({ _fila: 1 }, item.acao, FILA_COM_DATA[item.acao.action] && !item.acao.data ? { data: item.data || '' } : {})
    : { action: 'plannerProf', raf: item.raf, book: item.book, patch: item.patch, data: item.data || '' };
  post(pedido).then(function (r) {
    tira();
    filaEnviando = false;
    if (pedido.patch && 'obs' in pedido.patch) {   /* a anotação saiu da fila: a tela passa a tê-la como gravada */
      obsSalva[pedido.raf] = { v: pedido.patch.obs, t: Date.now() };
      var de = estado.dados[pedido.raf]; if (de && de.planner) de.planner.obs = pedido.patch.obs;
    }
    if (r && r.card && r.card.ok === false && /aula de hoje/.test(r.card.motivo || '')) toast('📇 Uma marca guardada de outro dia foi para o planner, mas não para o card: lance a presença no card à mão.', 7000);
    if (filaMinhas().length) filaDrena(avisar); else toast('✓ Marcas guardadas enviadas.');
  }).catch(function (e) {
    filaEnviando = false;
    if (/sess[ãa]o/i.test(e.message || '')) { if (avisar) toast('⚠️ Sua sessão expirou. Entre de novo no Hub: as marcas guardadas continuam aqui e vão depois.', 7000); return; }
    if (ehLento(e)) {
      /* vai para o fim da fila: se for só este pedido que não passa, os outros não ficam presos atrás dele */
      var resto = filaLe(), i = resto.findIndex(function (it) { return filaChave(it) === chave && it.quando === item.quando; });
      if (i > -1 && resto.length > 1) { resto.push(resto.splice(i, 1)[0]); filaGrava(resto); }
      if (avisar) toast('⏳ O servidor ainda está lento. As marcas continuam guardadas e vão na próxima tentativa.');
      return;
    }
    if (!ehDeRede(e)) { tira(); toast('⚠️ O servidor não aceitou ' + filaDescreve(item) + ': ' + e.message + '. Lance de novo.', 15000); if (filaMinhas().length) setTimeout(function () { filaDrena(false); }, 1500); }
    else if (avisar) toast('⚠️ Ainda sem internet. As marcas continuam guardadas.');
  });
}
window.addEventListener('online', function () { filaDrena(false); });
fiskPollVisivel(function () { if (filaMinhas().length) filaDrena(false); }, 20000);
document.addEventListener('DOMContentLoaded', function () { pintaFilaOff(); setTimeout(function () { filaDrena(false); }, 1500); });

function confirmar(a, id, marca) {
  var d = estado.dados[a.raf] = estado.dados[a.raf] || { planner: { itens: {}, checking: {} } };
  d.planner = d.planner || { itens: {}, checking: {} }; d.planner.itens = d.planner.itens || {};
  var antes = JSON.stringify(d.planner.itens[id] || null);
  var it = d.planner.itens[id] = Object.assign({}, d.planner.itens[id] || {});
  delete it.ant; if ('p' in marca) { delete it.pp; if (marca.p) { it.p = 1; it.pq = (sessao() || {}).name || 'você'; it.pt = Date.now(); } else { delete it.p; delete it.pq; delete it.pt; } }
  /* a Explicação em partes (19/12/2026): pp diz quais partes o professor marcou */
  if ('pp' in marca) { if ((marca.pp || []).some(Boolean)) { it.p = 1; it.pq = (sessao() || {}).name || 'você'; it.pt = Date.now(); it.pp = marca.pp.slice(); } else { delete it.p; delete it.pq; delete it.pt; delete it.pp; } }
  if ('a' in marca) { if (marca.a) { it.a = 1; it.aq = (sessao() || {}).name || 'você'; it.at = Date.now(); } else { delete it.a; delete it.at; delete it.aq; } }
  if (!it.p && !it.a) delete d.planner.itens[id];
  redesenhar(a);   /* já com a marca nova */
  filaTira(a.raf, id);   /* o toque novo vale mais que uma marca guardada no mesmo item */
  var patch = { itens: {} }; patch.itens[id] = marca;
  pendentes[a.raf] = pendentes[a.raf] || {}; pendentes[a.raf][id] = marca;
  var k = a.raf + '|' + id;
  var anterior = salvando[k] || Promise.resolve();
  salvando[k] = anterior.then(function () {
    /* o teto de 25 s mora no fiskFetch: estourou, o pedido é abortado aqui e o erro chega com code 'timeout' */
    return post({ action: 'plannerProf', raf: a.raf, book: a.book, patch: patch }, { timeoutMs: 25000 });
  }).then(function (r) {
    console.log('plannerProf', id, marca, r);
    if (pendentes[a.raf] && pendentes[a.raf][id] === marca) delete pendentes[a.raf][id];
    if (r.planner) { estado.dados[a.raf].planner = aplicaNotasPendentes(a.raf, aplicaPendentes(a.raf, r.planner)); redesenhar(a); }
    /* bolinha de lição anterior (Pedro, 08/10/2026): o card recebe de novo a lição em que o aluno está, e o professor
       fica sabendo que não foi a da bolinha */
    if (r.card && r.card.escreveu && r.card.fora === 'anterior') toast('📇 Card: ' + r.card.escreveu + ' na aula ' + rotDiaTH() + ', a lição em que o aluno está (você marcou algo da ' + (r.card.marcou || 'lição anterior') + ').', 6000);
    else if (r.card && r.card.escreveu) toast('📇 Card: ' + r.card.escreveu + ' na aula ' + rotDiaTH() + '.');
    else avisoCardTH(a, r.card);
  }).catch(function (e) {
    if (pendentes[a.raf] && pendentes[a.raf][id] === marca) delete pendentes[a.raf][id];
    console.error('plannerProf falhou', id, e);
    if (ehLento(e)) {   /* o servidor demorou: a marca fica na tela e a fila confirma depois (o patch é idempotente) */
      filaEnfileira({ raf: a.raf, book: a.book, patch: patch, quando: Date.now() });
      toast('⏳ O servidor está lento; a marca ficou guardada e será confirmada.', 5000);
      return;
    }
    if (ehDeRede(e)) {   /* rede caiu de verdade: a marca fica na tela e o pedido espera no aparelho */
      filaEnfileira({ raf: a.raf, book: a.book, patch: patch, quando: Date.now() });
      toast('📴 Sem internet: guardei a marca e envio quando a rede voltar.');
      return;
    }
    var v = JSON.parse(antes); if (v) estado.dados[a.raf].planner.itens[id] = v; else delete estado.dados[a.raf].planner.itens[id];
    redesenhar(a);
    toast('⚠️ Não salvou (' + e.message + '). A marca voltou; tente de novo.');
  });
}
function redesenhar(a) {
  var velho = document.querySelector('.al[data-raf="' + a.raf + '"]');
  var novo = cartaoAluno(a);
  comFocoNaObs(function () { if (velho) velho.replaceWith(novo); else $('alunos').appendChild(novo); });
  if (novo.classList.contains('al')) ligaCartao($('alunos'), novo);
  if (aguia.raf === a.raf) desenhaAguia();
}

/* ── o planner completo POR CIMA da turma (pedido do Pedro, 14/09/2026) ──
   Antes ele abria o plano-curso.html numa aba nova, e o "← Turma de hoje" de
   lá recarregava a turma inteira: a cascata, o panorama do card e o planner
   de cada aluno, dezenas de segundos. Aqui ele abre sobre a própria turma,
   com os dados que ela já leu. Abrir e voltar são instantâneos, sem cache
   para envelhecer: a marca feita lá passa pelo mesmo `confirmar` e já está no
   cartão do aluno quando a camada fecha. O Voltar do navegador e o Esc
   também fecham. */
var aguia = { raf: '', ov: null };
function abrirAguia(a) {
  if (!planoDe(a.book) || !window.PlannerV2) return;
  if (aguia.ov) fecharAguia();
  var ov = document.createElement('div'); ov.className = 'aguia-ov';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Planner completo de ' + a.nome);
  ov.innerHTML = '<div class="aguia-topo"><button type="button" class="voltar" data-voltar>← Voltar à turma</button>' +
    '<h2>🦅 Planner completo</h2><span class="sub">' + esc(a.nome) + ' · ' + esc(a.book || '') + ' · ' + esc(a.raf) + '</span>' +
    '<button type="button" class="obs-toggle" data-obs-toggle></button></div><div class="aguia-corpo"></div>';   /* sem Imprimir (Pedro, 14/09/2026); o esconder da TV também aqui, porque a camada cobre o botão da página */
  document.body.appendChild(ov); document.body.classList.add('com-aguia');
  aguia.raf = a.raf; aguia.ov = ov;
  ov.querySelector('[data-voltar]').addEventListener('click', voltarDaAguia);
  var tgl = ov.querySelector('[data-obs-toggle]');
  function pintaTgl() { tgl.textContent = document.body.classList.contains('sem-obs') ? '👁️ Mostrar notas' : '🙈 Esconder notas (TV)'; }
  pintaTgl();
  tgl.addEventListener('click', function () { var b = $('obsToggle'); if (b) b.click(); else document.body.classList.toggle('sem-obs'); pintaTgl(); });
  desenhaAguia();
  try { history.pushState({ aguia: a.raf }, ''); } catch (e) {}
  ov.querySelector('[data-voltar]').focus({ preventScroll: true });
}
function desenhaAguia() {
  if (!aguia.ov) return;
  var a = estado.alunos.find(function (x) { return x.raf === aguia.raf; });
  if (!a) { fecharAguia(); return; }
  var y = aguia.ov.scrollTop;
  var pes = pessoaisDe(a) || {};
  PlannerV2.planoCompleto(aguia.ov.querySelector('.aguia-corpo'), planoDe(a.book), ctxDe(a), {
    nome: a.nome, raf: a.raf, prof: estado.prof, turma: estado.turma, escola: estado.escola,
    hist: (estado.dados[a.raf] || {}).hist || [],
    /* a coluna do nome no card carrega anotação da secretaria, "(Bolsista)", "(Tem asma)": nunca sai daqui */
    aluno: { nome: String(pes.nome || a.nome || '').replace(/\s*\([^)]*\)/g, '').trim(), nascimento: pes.nascimentoTxt || pes.nascimento || '', telefone: pes.telAluno || '', respNome: pes.respNome || '', respTel: pes.respTel || '' },
    notas: notasDe(a, pes),
    /* as refações só viram campo quando o servidor guarda notas (recurso 'notas') */
    aoNota: (estado.recursos || []).indexOf('notas') > -1 ? function (t, crit, k, v) { salvaNota(a, t, crit, k, v); } : null,
    /* a metade do professor, inclusive em aula antiga: o mesmo toque da turma */
    aoClicar: function (it, st, etapa, aula, parte) { var marca = PlannerV2.toqueProf(it, st, parte); if (marca) confirmar(a, it.id, marca); }
  });
  aguia.ov.scrollTop = y;
}
/* O PLANNER COMPLETO EM OUTRA ABA (Pedro, 15/09/2026). A página avulsa (plano-curso.html) lê o planner do servidor;
   o que só a leitura da turma do card tem (as células das provas) vai pelo localStorage, que as duas abas
   dividem, e nunca pela URL. Auditoria de 30/10/2026 (A3): telefone e nascimento NÃO vão mais (ficavam para
   sempre no computador da sala); só o nome, o responsável e as notas, que são o que o plano de curso usa. A chave
   é apagada por quem lê, e antes de gravar varre as que sobraram de abas que nunca abriram. */
function abrirEmOutraAba(a) {
  var pes = pessoaisDe(a) || {};
  try {
    var velhas = []; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf('pc:') === 0) velhas.push(k); }
    velhas.forEach(function (k) { localStorage.removeItem(k); });
    localStorage.setItem('pc:' + a.raf, JSON.stringify({ t: Date.now(), nome: String(pes.nome || a.nome || '').replace(/\s*\([^)]*\)/g, '').trim(), respNome: pes.respNome || '', notasAv1: pes.notasAv1 || '', notasAv2: pes.notasAv2 || '' }));
  } catch (e) {}
  var q = new URLSearchParams({ raf: a.raf, book: a.book || '', prof: estado.prof || '', turma: estado.turma || '', escola: estado.escola || '' });
  if (estado.plantao) q.set('plantao', '1');
  window.open('plano-curso.html?' + q.toString(), '_blank');
}
/* o aluno na leitura da turma do card: pelo RAF quando ela traz, senão pelo
   nome sem as anotações entre parênteses da secretaria */
function pessoaisDe(a) {
  var lista = estado.pessoais || [];
  var alvoRaf = String(a.raf || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  var porRaf = lista.find(function (x) { return x.raf && String(x.raf).toUpperCase().replace(/[^A-Z0-9]/g, '') === alvoRaf; });
  if (porRaf) return porRaf;
  var nome = function (n) { return normNome(String(n || '').replace(/\([^)]*\)/g, '')); };
  var alvo = nome(a.nome);
  return lista.find(function (x) { return nome(x.nome) === alvo; }) || null;
}
/* A célula de avaliação do card, nos dois formatos que o Gerador de Boletins
   escreve (boletim-fisk/card-sync.js). O atual: "prova de escuta: 9 / prova de
   escrita: 5,5 / média (com todos os critérios do boletim): 8,2". O antigo:
   "[EST] … · média 8,2" e a última linha "A9 B5,5 C8 D8 E9 F10 G9 H10", onde
   Oral = média de C, D, E e Participação = média de F, G, H, a mesma conta do
   boletim. Célula preenchida = boletim criado, mesmo sem número legível. */
/* a média da célula (auditoria de 15/09/2026): a busca solta pegava a PRIMEIRA aparição da palavra, e uma observação
   da secretaria ("média baixa: conversar com a mãe 2 vezes") virava a nota. A linha que COMEÇA com "média" manda. */
function mediaDaCelula(t) {
  var linhas = String(t || '').split('\n'), re = /m[ée]dia[^0-9\n]{0,60}([0-9]+(?:[.,][0-9]+)?)/i, achou = null;
  linhas.forEach(function (l) { var m = re.exec(l); if (m && (/^\s*m[ée]dia/i.test(l) || !achou)) achou = m; });
  return achou;
}
function notasDaCelula(txt) {
  var t = String(txt || '').trim(); if (!t) return null;
  var num = function (x) { return x == null ? null : Number(String(x).replace(',', '.')); };
  var o = { card: true, cardCrit: {}, l: null, w: null, o: null, p: null, media: null };
  var mE = t.match(/prova de escuta:\s*([0-9]+(?:[.,][0-9]+)?)/i), mW = t.match(/prova de escrita:\s*([0-9]+(?:[.,][0-9]+)?)/i), mM = mediaDaCelula(t);
  if (mE) { o.l = num(mE[1]); o.cardCrit.l = 1; }
  if (mW) { o.w = num(mW[1]); o.cardCrit.w = 1; }
  if (mM) { o.media = num(mM[1]); o.cardCrit.media = 1; }
  /* oral e participação: o Gerador grava as duas desde 16/10/2026 (antes a 1ª coluna delas ficava vazia) */
  var mO = t.match(/^\s*oral:\s*([0-9]+(?:[.,][0-9]+)?)/im), mP = t.match(/^\s*participa[çc][ãa]o:\s*([0-9]+(?:[.,][0-9]+)?)/im);
  if (mO) { o.o = num(mO[1]); o.cardCrit.o = 1; }
  if (mP) { o.p = num(mP[1]); o.cardCrit.p = 1; }
  /* a data do lançamento: "Lançamento de nota - dd/mm/aaaa" (a linha "Report Card N · created on" do planner) */
  var mD = t.match(/(\d{2})\/(\d{2})\/\d{4}/); if (mD) o.data = mD[1] + '/' + mD[2];
  if (!mE && !mW) {
    /* a linha das letras pode não ser a última (observação escrita depois do lançamento): vale a que tiver mais letras */
    var linhas = t.split('\n'), re = /(?:^|\s)([A-H])\s*([0-9]+(?:[.,][0-9]+)?)/g, m, L = {}, melhor = '', nMelhor = 0;
    linhas.forEach(function (l) { var n = (l.match(/(?:^|\s)[A-H]\s*[0-9]/g) || []).length; if (n > nMelhor) { nMelhor = n; melhor = l; } });
    while ((m = re.exec(melhor))) L[m[1]] = num(m[2]);
    var med = function (xs) { return xs.every(function (x) { return x != null; }) ? xs.reduce(function (s, x) { return s + x; }, 0) / xs.length : null; };
    if (L.A != null) { o.l = L.A; o.cardCrit.l = 1; }
    if (L.B != null) { o.w = L.B; o.cardCrit.w = 1; }
    var or = med([L.C, L.D, L.E]), pa = med([L.F, L.G, L.H]);
    if (or != null) { o.o = or; o.cardCrit.o = 1; }
    if (pa != null) { o.p = pa; o.cardCrit.p = 1; }
  }
  return o;
}
/* as notas do cabeçalho: a 1ª coluna de cada prova vem do card; as refações
   (e o que o card não tem) vêm do planner, digitadas pelo professor */
function notasDe(a, pes) {
  var guardadas = (((estado.dados[a.raf] || {}).planner || {}).notas) || {};
  var out = {};
  [['T1', pes && pes.notasAv1], ['T2', pes && pes.notasAv2]].forEach(function (par) {
    var t = par[0], c = notasDaCelula(par[1]), g = guardadas[t] || {};
    var n = { card: !!c, data: c && c.data || null, cardCrit: c ? c.cardCrit : {}, media: [c ? c.media : null, null, null], corrigida: {}, cardOrig: {} };
    ['l', 'w', 'o', 'p'].forEach(function (k) {
      var arr = [null, null, null];
      [0, 1, 2].forEach(function (i) { var v = g[k] && g[k][i]; if (typeof v === 'number') arr[i] = v; });
      /* a 1ª coluna vem do card, a não ser que o professor tenha corrigido (15/09/2026) */
      if (c && c.cardCrit[k]) { if (arr[0] != null && arr[0] !== c[k]) { n.corrigida[k] = 1; n.cardOrig[k] = c[k]; } else arr[0] = c[k]; }
      n[k] = arr;
    });
    out[t] = n;
  });
  return out;
}
var pendNotas = {};
function aplicaNotasPendentes(raf, planner) {
  var p = pendNotas[raf] || {};
  Object.keys(p).forEach(function (chave) {
    var q = chave.split('|'), t = q[0], crit = q[1], k = +q[2];
    planner.notas = planner.notas || {}; planner.notas[t] = planner.notas[t] || {};
    var arr = (planner.notas[t][crit] || [null, null, null]).slice(); arr[k] = p[chave]; planner.notas[t][crit] = arr;
  });
  return planner;
}
function salvaNota(a, t, crit, k, v) {
  var d = estado.dados[a.raf] = estado.dados[a.raf] || { planner: { itens: {}, checking: {} } };
  d.planner = d.planner || { itens: {}, checking: {} };
  var chave = t + '|' + crit + '|' + k;
  pendNotas[a.raf] = pendNotas[a.raf] || {}; pendNotas[a.raf][chave] = v;
  aplicaNotasPendentes(a.raf, d.planner);
  desenhaAguia();
  var patch = { notas: {} }; patch.notas[t] = {}; patch.notas[t][crit] = {}; patch.notas[t][crit][k] = v;
  post({ action: 'plannerProf', raf: a.raf, book: a.book, patch: patch }).then(function (r) {
    if (pendNotas[a.raf] && pendNotas[a.raf][chave] === v) delete pendNotas[a.raf][chave];
    if (r.planner) { estado.dados[a.raf].planner = aplicaPendentes(a.raf, aplicaNotasPendentes(a.raf, r.planner)); }
  }).catch(function (e) {
    if (ehDeRede(e)) { filaAcao('nota|' + a.raf + '|' + chave, { action: 'plannerProf', raf: a.raf, book: a.book, patch: patch }); toast('📴 Sem internet: guardei a nota e envio quando a rede voltar.'); return; }
    if (pendNotas[a.raf]) delete pendNotas[a.raf][chave];
    toast('⚠️ A nota não salvou (' + e.message + '). Digite de novo.');
    desenhaAguia();
  });
}
function fecharAguia() {
  if (!aguia.ov) return;
  var raf = aguia.raf;
  aguia.ov.remove(); aguia.ov = null; aguia.raf = '';
  document.body.classList.remove('com-aguia');
  var bt = document.querySelector('.al[data-raf="' + raf + '"] [data-aguia]');
  if (bt) bt.focus({ preventScroll: true });
}
function voltarDaAguia() {
  if (history.state && history.state.aguia) history.back();   /* o popstate fecha */
  else fecharAguia();
}
window.addEventListener('popstate', function () { if (aguia.ov) fecharAguia(); });
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && aguia.ov) voltarDaAguia(); });

/* ── o guia do Checking: o roteiro da mesa, bloco a bloco (GUIA_CHECKING_E1) ── */
function guiaDe(book) {
  /* o guia do livro: Essentials 1 → GUIA_CHECKING_E1, Essentials 2 → E2 (14/09/2026) */
  var m = String(book || '').toLowerCase().replace(/\s+/g, ' ').trim().match(/^(essentials|transitions|fluency) ([12])$/);
  if (/^in focus(?!\s*review)/.test(String(book || '').toLowerCase().trim())) return window.GUIA_CHECKING_IF || null;
  var mEs = String(book || '').toLowerCase().trim().match(/inmediato\s*([123])/);
  if (mEs) return window['GUIA_CHECKING_I' + mEs[1]] || null;
  return (m && window['GUIA_CHECKING_' + m[1].charAt(0).toUpperCase() + m[2]]) || null;
}
/* ── o Checking ── */
/* REGISTRAR = TELA GRANDE (Pedro, 15/10/2026): os professores fazem o Checking virando a tela para o aluno, então o
   Registrar já abre a tela grande numa aba nova, sem passar pelo guia em letra normal. O feedback é salvo lá; esta
   aba fica sabendo pelo canal 'fisk-checking' e, se o aviso se perder (aba congelada, outra janela), pergunta ao
   servidor quando o professor volta para cá. O formulário daqui ficou para EDITAR um Checking aprovado e para o
   livro que ainda não tem guia. O Estude mais pede um Checking novo: volta para a tela grande. */
function iniciarChecking(card, a, plano, pos) {
  var r = ((((estado.dados[a.raf] || {}).planner || {}).checking || {})[pos.id]) || {};
  var g = guiaDe(a.book), temGuia = !!(g && g.licoes.some(function (x) { return x.id === pos.id; }));
  if (!temGuia || (r.feito && r.resultado !== 'estudar')) { abrirChecking(card, a, plano, pos); return; }
  var url = 'checking-guia.html?book=' + encodeURIComponent(a.book || '') + '&licao=' + encodeURIComponent(pos.id) + '&aluno=' + encodeURIComponent(a.nome || '') + '&raf=' + encodeURIComponent(a.raf || '');
  window.open(url, '_blank', 'noopener');
  estado.ckFora = { raf: a.raf, book: a.book, turma: a.turma || estado.turma, licao: pos.id, desde: Date.now(), antes: Number(r.quando) || 0 };
  toast('🖥️ Checking de ' + String(a.nome || '').split(' ')[0] + ' aberto na tela grande, numa aba nova. Ao salvar, volte para cá.', 5000);
}
/* a volta da tela grande: se o canal não trouxe o Checking, o servidor diz se ele foi salvo */
function conferirCheckingFora() {
  var p = estado.ckFora; if (!p || estado.ckConferindo) return;
  if (Date.now() - p.desde > 3 * 3600 * 1000) { estado.ckFora = null; return; }
  estado.ckConferindo = true;
  post({ action: 'plannerTurma', alunos: [{ raf: p.raf, book: p.book, turma: p.turma }] }).then(function (r) {
    var d = (r.alunos || {})[p.raf]; if (!d || !d.planner || estado.ckFora !== p) return;
    var c = (d.planner.checking || {})[p.licao] || {};
    if (!(c.feito && Number(c.quando) > p.antes)) return;   /* ainda não salvou: a aba pode estar aberta */
    checkingDaTelaGrande({ tipo: 'checking', raf: p.raf, planner: d.planner });
  }).catch(function () {}).then(function () { estado.ckConferindo = false; });
}
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') conferirCheckingFora(); });
window.addEventListener('focus', conferirCheckingFora);
function abrirChecking(card, a, plano, pos) {
  var jaAberto = card.querySelector('.ck');
  if (jaAberto) { jaAberto.remove(); estado.aberto = ''; return; }
  document.querySelectorAll('.ck').forEach(function (x) { x.remove(); });
  estado.aberto = a.raf;
  var reg = ((estado.dados[a.raf] || {}).planner || {}).checking || {};
  var licoes = licoesDoLivro(plano);
  var licao = (licoes.some(function (l) { return l.v === pos.id; }) ? pos.id : (licoes[0] || {}).v) || 'L1';
  var ck = document.createElement('div'); ck.className = 'ck';
  ck.innerHTML =
    '<h4>Checking de ' + esc(a.nome) + '</h4>' +
    '<div class="registrado" data-reg hidden></div>' +
    '<div class="lin"><label class="rot">Lição</label><select data-licao>' + licoes.map(function (l) { return '<option value="' + esc(l.v) + '"' + (l.v === licao ? ' selected' : '') + '>' + esc(l.t) + '</option>'; }).join('') + '</select></div>' +
    /* O RESULTADO (Pedro, 21/09/2026). Os elogios, o que melhorar e os pedidos
       continuam valendo nos DOIS: quase todo aluno é aprovado com ajustes. O que
       muda é a próxima lição: Aprovado libera e paga os F$; Estude mais segura. */
    '<div class="lin crit res"><label class="rot">🏁 Resultado (obrigatório)</label><span data-res>' +
      '<button type="button" class="chip" data-v="aprovado">✅ Aprovado</button>' +
      '<button type="button" class="chip" data-v="estudar">📚 Estude mais</button></span></div>' +
    '<div class="lin crit bom"><label class="rot">👍 Em que foi melhor (quantos quiser; o aluno vê)</label><span data-melhor>' + CRITERIOS.map(function (c) { return '<button type="button" class="chip" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</span></div>' +
    '<div class="lin crit ruim"><label class="rot">👎 O que precisa melhorar (o aluno vê como pedidos)</label><span data-melhorar>' + CRITERIOS.map(function (c) { return '<button type="button" class="chip" data-v="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</span></div>' +
    '<div class="lin"><label class="rot">Pedidos para o aluno (até 8): toque nos prontos, que chegam com o botão do material, ou escreva. O que combina com o que precisa melhorar ganha ● e, se não depende do ponto, entra sozinho; na estrutura, escolha o vídeo e o Quick Practice do ponto fraco</label><span class="prontos" data-prontos></span><span class="pedidos" data-pedidos></span><input type="text" data-novo placeholder="Ou escreva um pedido e aperte Enter" maxlength="80"></div>' +
    '<div class="lin"><label class="rot">Bilhete (até 400 letras; o aluno lê no planner)</label><textarea data-bilhete maxlength="400" placeholder="Good job on pronunciation. Study Do / Does before Lesson 4."></textarea></div>' +
    '<div class="fim"><button type="button" class="btn btn-ck" data-salvar>Registrar Checking</button><button type="button" class="btn btn-ghost" data-fechar>Fechar</button><span class="aviso" data-aviso>Aprovado libera a próxima lição e paga F$ 250, uma vez por lição. Estude mais segura a próxima lição até um novo Checking aprovado.</span></div>';
  card.appendChild(ck);
  var f = {
    licao: ck.querySelector('[data-licao]'), res: ck.querySelector('[data-res]'), melhor: ck.querySelector('[data-melhor]'), melhorar: ck.querySelector('[data-melhorar]'),
    pedidos: ck.querySelector('[data-pedidos]'), novo: ck.querySelector('[data-novo]'),
    bilhete: ck.querySelector('[data-bilhete]'), reg: ck.querySelector('[data-reg]'), aviso: ck.querySelector('[data-aviso]'), salvar: ck.querySelector('[data-salvar]'),
    prontos: ck.querySelector('[data-prontos]')
  };
  var pedidos = [];
  /* a ligação dimensão → pedido (PlannerV2.pedidosSugeridos): o que entrou
     sozinho sai sozinho quando a dimensão é desmarcada; o que o professor
     tirou à mão não volta */
  var autoPed = [], recusados = [];
  function dimensoesMarcadas() { return Array.prototype.map.call(f.melhorar.querySelectorAll('.chip.on'), function (c) { return c.dataset.v; }); }
  function nomeCrit(v) { var c = CRITERIOS.find(function (x) { return x[0] === v; }); return c ? c[1] : v; }
  function sugestoes(aplicar) {
    if (!(plano && window.PlannerV2 && PlannerV2.pedidosSugeridos)) return;
    var s = PlannerV2.pedidosSugeridos(plano, f.licao.value, dimensoesMarcadas(), recusados);
    if (aplicar) {
      autoPed = autoPed.filter(function (id) {
        if (s.auto.indexOf(id) > -1) return true;
        var i = pedidos.indexOf(id); if (i > -1) pedidos.splice(i, 1);
        return false;
      });
      s.auto.forEach(function (id) { if (pedidos.indexOf(id) < 0 && recusados.indexOf(id) < 0 && pedidos.length < 8) { pedidos.push(id); autoPed.push(id); } });
    }
    f.prontos.querySelectorAll('.chip').forEach(function (c) {
      var d = s.destaque[c.dataset.id];
      c.classList.toggle('sug', !!d);
      c.title = d ? 'Sugerido para ' + d.map(nomeCrit).join(', ') : '';
    });
    if (aplicar) pintaPedidos();
  }
  /* os pedidos prontos da lição: o id viaja, o aluno recebe a frase com o
     botão do material (PlannerV2.pedidosDa, a mesma lista que o portal usa) */
  function prontos() { return (plano && window.PlannerV2 && PlannerV2.pedidosDa) ? PlannerV2.pedidosDa(plano, f.licao.value) : []; }
  function rotuloDe(p) { var c = prontos().find(function (x) { return x.id === p; }); return c ? c.pt : p; }
  function pintaPedidos() {
    f.pedidos.innerHTML = pedidos.map(function (p, i) { return '<span class="ped">' + esc(rotuloDe(p)) + '<button type="button" data-i="' + i + '" aria-label="tirar">×</button></span>'; }).join('');
    f.pedidos.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', function () { var id = pedidos.splice(+b.dataset.i, 1)[0]; var ia = autoPed.indexOf(id); if (ia > -1) { autoPed.splice(ia, 1); recusados.push(id); } pintaPedidos(); }); });
    f.prontos.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', pedidos.indexOf(c.dataset.id) > -1); });
  }
  function pintaProntos() {
    var lista = prontos();
    f.prontos.innerHTML = lista.map(function (c) { return '<button type="button" class="chip" data-id="' + esc(c.id) + '">' + (c.tipo === 'extra' ? '★ ' : (c.code === 'ex' ? '▶ ' : '🎧 ')) + esc(c.pt) + '</button>'; }).join('');
    f.prontos.querySelectorAll('.chip').forEach(function (c) { c.addEventListener('click', function () {
      var i = pedidos.indexOf(c.dataset.id);
      if (i > -1) { pedidos.splice(i, 1); var ia = autoPed.indexOf(c.dataset.id); if (ia > -1) { autoPed.splice(ia, 1); recusados.push(c.dataset.id); } }
      else if (pedidos.length < 8) { pedidos.push(c.dataset.id); recusados = recusados.filter(function (x) { return x !== c.dataset.id; }); }
      pintaPedidos();
    }); });
  }
  function carregaLicao() {
    var r = reg[f.licao.value] || {};
    /* O GUIA EM LETRA NORMAL SAIU (Pedro, 15/10/2026): os professores fazem o Checking na tela grande, que abre
       sozinha no Registrar. Este formulário ficou para editar um Checking aprovado, e para o livro sem guia. */
    pintaProntos();
    /* VÁRIOS ELOGIOS (Pedro, 19/09/2026): era um critério só; `melhores` é a lista e `melhor` continua com o primeiro, para os registros antigos e para quem lê o campo velho */
    var jaBons = (r.melhores && r.melhores.length ? r.melhores : (r.melhor ? [r.melhor] : []));
    f.melhor.querySelectorAll('.chip').forEach(function (c) { var on = jaBons.indexOf(c.dataset.v) > -1; c.classList.toggle('on', on); c.classList.toggle('melhor', on); });
    f.melhorar.querySelectorAll('.chip').forEach(function (c) { var on = (r.melhorar || []).indexOf(c.dataset.v) > -1; c.classList.toggle('on', on); c.classList.toggle('pior', on); });
    pedidos = (r.pedidos || []).slice(); autoPed = []; recusados = []; pintaPedidos(); sugestoes(false);
    f.bilhete.value = r.bilhete || '';
    var jaRes = r.resultado || (r.feito ? 'aprovado' : '');   /* Checking de antes da mudança = aprovado (Pedro, 21/09/2026) */
    f.res.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c.dataset.v === jaRes); });
    f.reg.hidden = !r.feito;
    if (r.feito) f.reg.textContent = '✓ Registrado' + (r.quem ? ' por ' + r.quem : '') + (r.quando ? ' em ' + new Date(r.quando).toLocaleDateString('pt-BR') : '') + '. Editar aqui atualiza o registro.';
    f.salvar.textContent = r.feito ? 'Salvar alterações' : 'Registrar Checking';
  }
  f.licao.addEventListener('change', carregaLicao);
  f.melhor.querySelectorAll('.chip').forEach(function (c) { c.addEventListener('click', function () {
    var on = !c.classList.contains('on');
    c.classList.toggle('on', on); c.classList.toggle('melhor', on);
    if (on) { var m = f.melhorar.querySelector('.chip[data-v="' + c.dataset.v + '"]'); if (m) m.classList.remove('on', 'pior'); }
    sugestoes(true);
  }); });
  f.melhorar.querySelectorAll('.chip').forEach(function (c) { c.addEventListener('click', function () {
    var on = !c.classList.contains('on'); c.classList.toggle('on', on); c.classList.toggle('pior', on);
    if (on) { var m = f.melhor.querySelector('.chip[data-v="' + c.dataset.v + '"]'); if (m) m.classList.remove('on', 'melhor'); }
    sugestoes(true);
  }); });
  f.novo.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter') return; ev.preventDefault();
    var v = f.novo.value.trim(); if (!v || pedidos.length >= 8) return;
    pedidos.push(v.slice(0, 80)); f.novo.value = ''; pintaPedidos();
  });
  ck.querySelector('[data-fechar]').addEventListener('click', function () { ck.remove(); estado.aberto = ''; });
  f.res.querySelectorAll('.chip').forEach(function (c) { c.addEventListener('click', function () {
    f.res.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); });
    f.aviso.className = 'aviso';
  }); });
  f.salvar.addEventListener('click', function () {
    var melhores = Array.prototype.map.call(f.melhor.querySelectorAll('.chip.on'), function (c) { return c.dataset.v; }); var melhorar = Array.prototype.map.call(f.melhorar.querySelectorAll('.chip.on'), function (c) { return c.dataset.v; });
    if (f.novo.value.trim() && pedidos.length < 8) { pedidos.push(f.novo.value.trim().slice(0, 80)); f.novo.value = ''; }
    var resEl = f.res.querySelector('.chip.on'), resultado = resEl ? resEl.dataset.v : '';
    if (!resultado) { f.aviso.textContent = '⚠️ Escolha o resultado: Aprovado ou Estude mais.'; f.aviso.className = 'aviso err'; f.res.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    var checking = { licao: f.licao.value, feito: 1, resultado: resultado, melhores: melhores, melhor: melhores[0] || null, melhorar: melhorar, pedidos: pedidos.slice(), bilhete: f.bilhete.value.trim() };
    /* A NOTA SAIU (pedido dos professores, 19/09/2026): o Checking registrado é que libera a próxima lição */
    f.salvar.disabled = true; f.aviso.textContent = 'Registrando…'; f.aviso.className = 'aviso';
    post({ action: 'plannerProf', raf: a.raf, book: a.book, patch: { checking: checking } }).then(function (r) {
      if (r.planner) estado.dados[a.raf] = Object.assign(estado.dados[a.raf] || {}, { planner: r.planner });
      var fd = r.fd;
      if (resultado === 'estudar') toast('📚 Checking ' + checking.licao + ' registrado: Estude mais. A próxima lição fica fechada até um novo Checking aprovado.');
      else toast(fd && fd.credito > 0 ? '✓ Checking ' + checking.licao + ' aprovado · F$ ' + fd.credito + ' para ' + a.nome.split(' ')[0]
           : (fd && fd.jaPago ? '✓ Checking ' + checking.licao + ' atualizado (já tinha sido pago)'
           : (fd && fd.espelho ? '✓ Checking ' + checking.licao + ' registrado (aluno em piloto: sem F$)' : '✓ Checking ' + checking.licao + ' registrado')));
      estado.aberto = '';
      redesenhar(a);
    }).catch(function (e) {
      if (ehDeRede(e)) {
        /* sem internet: o Checking fica feito na tela e o pedido espera no computador (o F$ sai quando o servidor receber) */
        filaAcao('ck|' + a.raf + '|' + checking.licao, { action: 'plannerProf', raf: a.raf, book: a.book, patch: { checking: checking } });
        var dd = estado.dados[a.raf] = estado.dados[a.raf] || {}; dd.planner = dd.planner || {}; dd.planner.checking = dd.planner.checking || {}; dd.planner.checking[checking.licao] = checking;
        toast('📴 Sem internet: guardei o Checking ' + checking.licao + ' e envio quando a rede voltar.');
        estado.aberto = ''; redesenhar(a); return;
      }
      f.salvar.disabled = false; f.aviso.textContent = '⚠️ ' + e.message; f.aviso.className = 'aviso err';
    });
  });
  carregaLicao();
  ck.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

/* esconder as anotações quando a tela vai para a TV; a escolha fica no aparelho */
(function () {
  var b = $('obsToggle'); if (!b) return;
  function pinta() { var off = document.body.classList.contains('sem-obs'); b.textContent = off ? '👁️ Mostrar as anotações' : '🙈 Esconder as anotações (tela na TV)'; }
  try { if (localStorage.getItem('th:obs') === 'off') document.body.classList.add('sem-obs'); } catch (e) {}
  pinta();
  b.addEventListener('click', function () { document.body.classList.toggle('sem-obs'); try { localStorage.setItem('th:obs', document.body.classList.contains('sem-obs') ? 'off' : 'on'); } catch (e) {} pinta(); });
  /* OS TRÊS BOTÕES NO LUGAR DE CADA UM (Pedro, 29/11/2026): o card da aula fica só com o filtro. O "Esconder as anotações"
     vai para o pé das Anotações da turma (e passa a esconder também elas e os recados), o "Deixar esta aula offline" para a
     cabeceira da Ordem de atendimento e a "Legenda das marcas" para a cabeceira dos Planners. Só a direção até janeiro. */
  if (novidades()) {
    var box = document.querySelector('#thNota .tn-box'), leg = document.querySelector('#legenda .leg-det'), gu = $('bGuardarAula');
    if (box) { var pe = document.createElement('div'); pe.className = 'tn-pe'; pe.appendChild(b); box.appendChild(pe); }
    if (gu && $('thpOrdem')) $('thpOrdem').appendChild(gu);
    if (leg && $('thpPlanners')) { $('thpPlanners').appendChild(leg); var sm = leg.querySelector('summary'); if (sm) sm.textContent = '? Legenda'; }
    if ($('legenda')) $('legenda').classList.add('fk-vazia');
  }
})();
/* a tela grande salvou o feedback: atualiza o aluno aqui sem recarregar.
   ⚠️ O aviso chega pelo BroadcastChannel (09/10/2026): a tela grande é aberta com `rel="noopener"`, então ela não
   tem `window.opener` e o postMessage antigo nunca chegava. O canal só alcança abas desta MESMA origem. O ouvinte
   de `message` fica para uma tela grande antiga em cache, e agora confere a origem de quem falou. */
function checkingDaTelaGrande(d) {
  d = d || {};
  if (d.tipo !== 'checking' || !d.raf || !d.planner) return;
  var a = estado.alunos.find(function (x) { return x.raf === d.raf; });
  if (!a) return;
  if (estado.ckFora && estado.ckFora.raf === d.raf) estado.ckFora = null;
  estado.dados[a.raf] = Object.assign(estado.dados[a.raf] || {}, { planner: d.planner });
  estado.aberto = '';
  redesenhar(a);
  toast('✓ Checking de ' + a.nome.split(' ')[0] + ' registrado pela tela grande.');
}
try { new BroadcastChannel('fisk-checking').onmessage = function (ev) { checkingDaTelaGrande(ev.data); }; } catch (e) {}
window.addEventListener('message', function (ev) {
  if (ev.origin !== location.origin) return;
  checkingDaTelaGrande(ev.data);
});

/* A MINHA AULA DENTRO DA FICHA DO ALUNO (Pedro, 29/11/2026: "o acesso ao planner, mas não ao planner inteiro, somente
   aquela linha de 3 aulas, igual o professor vê"). O Radar do Aluno embute esta página com #ficha=<RAF>: ela não monta o
   filtro de turmas nem abre a turma do horário; traz só aquele aluno (trazerAluno, a mesma busca do "Outro aluno") e
   esconde o resto da tela (body.th-ficha). A altura vai para a página de fora (postMessage), para o quadro embutido não
   ter rolagem própria. */
/* liga a classe e manda a altura para a página de fora sempre que ela muda (uma vez só) */
function fichaLiga() {
  if (document.body.classList.contains('th-ficha')) return;
  document.body.classList.add('th-ficha');
  /* mede até o fim do conteúdo, e não o scrollHeight, que nunca fica menor que o próprio quadro (só cresceria) */
  function altura() { try { var m = document.querySelector('main'); parent.postMessage({ fkFichaAltura: Math.ceil((m ? m.getBoundingClientRect().bottom : document.body.scrollHeight) + window.scrollY) + 6 }, location.origin); } catch (e) {} }
  if (window.ResizeObserver) new ResizeObserver(altura).observe(document.body); else setInterval(altura, 1000);
  setTimeout(altura, 50);
}
function fichaAviso(t) { var a = $('alunos'); if (a && !a.querySelector('.al')) a.innerHTML = '<p class="ficha-aviso">' + esc(t) + '</p>'; }
function fichaModo() {
  var m = String(location.hash || '').match(/[#&]ficha=([^&]+)/); if (!m) return false;
  var raf = decodeURIComponent(m[1]); fichaLiga();
  var rafN = function (v) { return String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  fichaAviso('🔄 Lendo o planner…');
  post({ action: 'alunoBusca', q: raf }).then(function (r) {
    var al = (r.alunos || []).filter(function (a) { return rafN(a.raf) === rafN(raf); })[0];
    if (!al) { fichaAviso('⚠️ Não achei este RAF na lista de matrículas.'); return; }
    if (!al.book) { fichaAviso('Este aluno está sem livro na lista de matrículas: sem planner para mostrar.'); return; }
    trazerAluno(al);
  }).catch(function (e) { fichaAviso('⚠️ Não consegui ler o planner (' + e.message + ').'); });
  return true;
}
(function () {
  var s = sessao();
  if (/[#&]ficha=/.test(location.hash)) fichaLiga();   /* antes de tudo: dentro da Ficha nunca aparece o topo */
  if (!s || !s.token) { $('status').className = 'status err'; fiskExigirSessao($('status')); if (document.body.classList.contains('th-ficha')) fichaAviso('🔒 Entre no Fisk Hub para ver o planner.'); return; }   /* a mesma guarda das outras telas (B2) */
  if (!window.PlannerV2) { status('⚠️ Não consegui carregar a régua do Planner (portalfisk.com.br). Recarregue a página.', true); return; }
  if (fichaModo()) return;   /* a Ficha do aluno: um aluno só, sem o filtro de turmas */
  initCascata();
  var bGA = $('bGuardarAula'); if (bGA) bGA.addEventListener('click', guardarAula);
  if (typeof fiskOfflineLiga === 'function') fiskOfflineLiga(['index.html', 'conversacao.html']);   /* a Minha aula sem internet (só a direção até janeiro) */
})();

/* A CHAMADA DAS TURMAS DO PLANO (Pedro, 23/10/2026): "Presenças dos alunos", uma linha por aluno com a cor do livro
   dele. "Veio" é o "Aluno atendido" de sempre com outro nome (aqui todos são atendidos juntos); "Faltou" lança o "a"
   no card como antes. As anotações ficam recolhidas e, abertas, podem ir ao counseling ou à célula da aula de hoje
   no card (como nota da célula: plannerNotaCard no backend). */
function desenharChamadaKids(caixa) {
  var lista = estado.alunos.slice().sort(function (x, y) { return normNome(x.nome) < normNome(y.nome) ? -1 : 1; });
  var nVeio = lista.filter(function (a) { return estado.atendidos[a.raf]; }).length, nFalta = lista.filter(faltouHoje).length;
  var cab = document.createElement('div'); cab.className = 'ak-cab';
  cab.innerHTML = '🙋 Presenças dos alunos <span class="cont">' + lista.length + ' alunos</span><span class="cont v">✓ ' + nVeio + ' vieram</span><span class="cont f">✗ ' + nFalta + ' faltaram</span>' +
    '<label class="ak-dia">📅 Aula de <select>' + diasDaChamadaKids().map(function (o) { return '<option value="' + o.iso + '"' + (o.iso === diaAlvoTH() ? ' selected' : '') + '>' + o.rot + '</option>'; }).join('') + '</select></label>';
  cab.querySelector('.ak-dia select').addEventListener('change', function () { trocaDiaKids(this.value); });
  /* "marcar todos" (Pedro, 27/10/2026): marca Veio em quem ainda não tem nem Veio nem Faltou; depois é só desmarcar
     quem não veio. A tela muda na hora; o card é escrito um aluno por vez, para não disputar a planilha. */
  var semMarca = lista.filter(function (a) { return !estado.atendidos[a.raf] && !faltouHoje(a); });
  if (semMarca.length > 1) {
    var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'ak-todos'; bt.textContent = '✓ Marcar todos que vieram';
    bt.title = 'Marca Veio em ' + semMarca.length + ' alunos; depois desmarque quem não veio';
    bt.addEventListener('click', function () { presencaTodosKids(semMarca); });
    cab.appendChild(bt);
  }
  caixa.appendChild(cab);
  if (estado.dia) {
    var av = document.createElement('div'); av.className = 'ak-pend ak-depois';
    av.innerHTML = '<span>📅 Você está lançando a aula ' + esc(rotDiaTH()) + '. O que marcar aqui vai para a célula desse dia no card.</span><button type="button">Voltar para hoje</button>';
    av.querySelector('button').addEventListener('click', function () { trocaDiaKids(hojeIsoTH()); });
    caixa.appendChild(av);
  }
  var nPend = Object.keys(pendCard()).length;
  if (nPend) {
    var fx = document.createElement('div'); fx.className = 'ak-pend';
    fx.innerHTML = '<span>⏳ ' + nPend + ' presença' + (nPend > 1 ? 's' : '') + ' ainda não ' + (nPend > 1 ? 'foram' : 'foi') + ' para o card. Desmarque quem não veio; o envio é automático em menos de um minuto sem mexer na chamada (ou ao sair da tela).</span>' +
      '<button type="button"' + (envioCard.rodando ? ' disabled' : '') + '>' + (envioCard.rodando ? 'Enviando…' : '📇 Enviar ao card agora') + '</button>';
    fx.querySelector('button').addEventListener('click', enviarPendentesCard);
    caixa.appendChild(fx);
    if (!envioCard.timer && !envioCard.rodando) agendaEnvioCard();
  }
  lista.forEach(function (a) {
    var veio = !!estado.atendidos[a.raf], faltou = faltouHoje(a);
    var obs = obsAtual(a.raf);
    var nome = tituloNomeTH(String(a.nome || '').replace(/\([^)]*\)/g, ''));
    var aniv = anivDaSemana(a);
    var el = document.createElement('section'); el.className = 'al al-kids' + (veio ? ' veio' : '') + (faltou ? ' faltou' : '') + (aniv ? ' aniv' : ''); el.dataset.raf = a.raf;
    el.setAttribute('style', ptCorVars(ptCor(a.book)));
    el.innerHTML = '<div class="ak-lin"><span class="ak-av" aria-hidden="true">' + esc(nome.charAt(0)) + '</span>' +
      '<span class="ak-id"><span class="nome">' + (aniv ? '🎂 ' : '') + esc(nome) + '</span>' + (veio && pendCard()[a.raf] ? ' <span class="ak-indo" title="Marcado aqui, ainda não está no card">⏳ indo para o card</span>' : '') + (aniv ? ' <span class="ak-aniv' + (anivEhHoje(a) ? ' hoje' : '') + '">🎉 ' + (anivEhHoje(a) ? 'Aniversário HOJE!' : 'Aniversário ' + esc(aniv)) + '</span>' : '') + '<br><span class="livro">' + esc(a.book || '') + '</span>' + rafTag(a) + '</span>' +
      '<span class="ak-bts"><button type="button" class="ak-veio' + (veio ? ' on' : '') + '"><span class="bx">' + (veio ? '✓' : '') + '</span>Veio</button>' +
      '<button type="button" class="ak-falta' + (faltou ? ' on' : '') + '">✗ Faltou</button></span></div>' +
      '<button type="button" class="ak-nota' + (obs ? ' tem' : '') + '">📝 Anotações sobre o aluno' + (obs ? ' · tem anotação' : '') + '</button>';
    var nota = document.createElement('div'); nota.className = 'ak-obs'; nota.hidden = true;
    el.appendChild(nota);
    if (obsRasc[a.raf]) { montaNotaKids(nota, a); nota.hidden = false; }   /* anotação no meio: o redesenho não a fecha */
    el.querySelector('.ak-veio').addEventListener('click', function () {
      if (faltouHoje(a)) { toast('Desfaça a falta antes de marcar que veio.'); return; }
      if (tiraPendente(a)) { desenharTurma(); return; }   /* do "marcar todos" e ainda fora do card: só sai da tela */
      presencaKids(a);
    });
    el.querySelector('.ak-falta').addEventListener('click', function () {
      tiraPendente(a);   /* nada no card para desfazer: o "a" vai direto */
      /* veio (e a presença já foi ao card) e depois faltou: o servidor devolve o placeholder e escreve o "a" num pedido
         só (12/11/2026). Antes eram dois, e o "desfazer" dependia do cache: quando ele tinha perdido a presença, a
         falta não sobrepunha e o aluno ficava com presença. */
      if (estado.atendidos[a.raf]) { delete estado.atendidos[a.raf]; guardaAtendidos(); }
      marcarFalta(a);
    });
    el.querySelector('.ak-nota').addEventListener('click', function () { if (!nota.firstChild) montaNotaKids(nota, a); nota.hidden = !nota.hidden; if (!nota.hidden) { var ta = nota.querySelector('textarea'); if (ta) ta.focus(); } });
    caixa.appendChild(el);
  });
}
/* O "VEIO" ESCREVE NO CARD (Pedro, 23/10/2026, pedido das secretárias): as turmas kids e teens deixaram o "p" e o "."
   e têm placeholder (".L7") nas aulas futuras. Marcar que o aluno veio tira o ponto do placeholder de hoje ("L7");
   célula vazia recebe a lição da semana do plano. Desmarcar devolve o que estava (plannerPresenca no backend). */
function licaoDeHoje(a, dia) {
  if (!ptEstado) return '';
  var b = ptBlocoDe(ptEstado.P, a.book); if (!b) return '';
  var nome = ptLivroNoPlano(b, a.book), i = ptIndiceSemana(b, dia || diaAlvoTH());
  var L = ((b.semanas[i] || {}).livros || {})[nome] || {};
  var adv = String(L.licao || '').match(/^\s*Adv\s*(\d)/i); if (adv) return 'Adv' + adv[1];
  var n = ptLicaoVigente(b, nome, i); return n ? 'L' + n : '';
}
/* O "MARCAR TODOS" SÓ VAI AO CARD NO FIM (Pedro, 27/10/2026): o professor marca todos e depois desmarca quem faltou.
   Gravar na hora deixava a presença no card antes da falta chegar, e a falta não sobrescreve presença. Então a leva
   fica pendente (na tela e no localStorage, ao lado dos atendidos): desmarcar só tira da tela, Faltou lança o "a"
   direto, e o card recebe as presenças pelo botão ou sozinho depois de um tempo sem mexer na chamada.
   O Veio de um aluno só continua gravando na hora.
   A LEVA NUM PEDIDO SÓ (26/11/2026, caso Nicole): a leva ia um aluno por vez, ~8 s cada, e morria quando a aba
   fechava ou o celular travava; a tela seguia mostrando "Veio" e a chave é do dia, então nada reenviava. Provado na
   _presencaTH × card (6 de 8 em 17/11, 2 de 7 em 24/11). Agora: a chamada inteira vai num pedido só
   (plannerPresencaLote), a espera caiu de 3 min para 45 s, a página escondida ou fechando manda na hora (keepalive),
   o aluno pendente mostra ⏳ e, ao abrir a turma, o que ficou no aparelho de até 7 dias atrás vai para o card. */
var ENVIO_CARD_MS = 45 * 1000;
var envioCard = { timer: 0, rodando: false };
function chavePend(dia) {
  var p = String(dia || diaAlvoTH()).split('-');
  return 'th:atend:' + estado.escola + '|' + estado.prof + '|' + estado.turma + '|' + Number(p[0]) + '-' + Number(p[1]) + '-' + Number(p[2]);
}
function pendCard() {
  var k = chaveAtend() + ':pend';
  if (estado._pendK !== k) { estado._pendK = k; try { estado.pendCard = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { estado.pendCard = {}; } }
  return estado.pendCard;
}
function guardaPendCard() { try { localStorage.setItem(estado._pendK, JSON.stringify(estado.pendCard)); } catch (e) {} }
function tiraPendente(a) {
  var p = pendCard(); if (!p[a.raf]) return false;
  delete p[a.raf]; delete estado.atendidos[a.raf]; guardaPendCard(); guardaAtendidos(); agendaEnvioCard();
  return true;
}
function agendaEnvioCard() {
  clearTimeout(envioCard.timer); envioCard.timer = 0;
  if (Object.keys(pendCard()).length) envioCard.timer = setTimeout(enviarPendentesCard, ENVIO_CARD_MS);
}
function presencaTodosKids(lista) {
  var p = pendCard();
  lista.forEach(function (a) { estado.atendidos[a.raf] = Date.now(); p[a.raf] = 1; });
  guardaAtendidos(); guardaPendCard(); agendaEnvioCard(); desenharTurma();
  toast('✓ ' + lista.length + ' alunos marcados. Desmarque quem não veio; o card recebe as presenças em seguida.');
}
/* um pedido com a chamada inteira; keepalive: a página está escondendo ou fechando, o navegador termina o envio */
function postLote(itens, dia, keepalive) {
  var body = { action: 'plannerPresencaLote', itens: itens, quem: (sessao() || {}).name || estado.prof || '', token: token() };
  if (ptEstado && !estado.plantao) body.plano = 1;
  if (dia && dia !== hojeIsoTH()) body.data = dia;
  var pr = keepalive
    ? fetch(EP, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(fiskJson)
    : fiskFetch(EP, body, { timeoutMs: 120000 });
  return pr.then(function (j) {
    if (!j || j.ok === false) { var e = new Error((j && (j.erro || j.error)) || 'Não consegui.'); if (/desconhecida/.test(e.message)) e.semLote = true; throw e; }
    return j.itens || [];
  });
}
/* o que voltou do lote: tira da leva quem o card respondeu (escreveu, já estava, ou recusou com motivo) e junta os
   recusados num aviso só; quem deu erro de escrita fica pendente para a próxima tentativa */
function aplicaRespostaLote(p, itens, porRaf) {
  var recusados = [], escritos = 0;
  itens.forEach(function (x) {
    var c = x.card || {}, raf = Object.keys(p).filter(function (r) { return normRaf(r) === normRaf(x.raf); })[0];
    if (!raf || c.erro) return;
    delete p[raf];
    if (c.escreveu) escritos++;
    else if (c.ok === false && c.motivo) recusados.push({ a: porRaf[raf], motivo: c.motivo });
  });
  return { escritos: escritos, recusados: recusados };
}
function normRaf(r) { return String(r || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase(); }
function avisaRecusados(recusados, dia) {
  if (!recusados.length) return;
  var nomes = recusados.map(function (x) { return (String((x.a || {}).nome || '').trim().split(/\s+/)[0] || 'aluno') + ' (' + String(x.motivo).replace(/:\s*lance (no|direto no) card\.?$/i, '') + ')'; });
  toast('📇 ' + recusados.length + (recusados.length > 1 ? ' presenças NÃO foram' : ' presença NÃO foi') + ' para o card' + (dia ? ' (aula de ' + dia.split('-').reverse().slice(0, 2).join('/') + ')' : '') + ': ' + nomes.join('; ') + '. Lance no card.', 9000);
}
function enviarPendentesCard(opcoes) {
  opcoes = opcoes || {};
  if (envioCard.rodando) return;
  clearTimeout(envioCard.timer); envioCard.timer = 0;
  var p = pendCard(), porRaf = {}, dia = diaAlvoTH();
  estado.alunos.forEach(function (a) { porRaf[a.raf] = a; });
  var fila = Object.keys(p).map(function (r) { return porRaf[r]; }).filter(function (a) { return a && estado.atendidos[a.raf] && !faltouHoje(a); });
  Object.keys(p).forEach(function (r) { if (!porRaf[r] || !estado.atendidos[r]) delete p[r]; });   /* trocou de turma ou já saiu */
  guardaPendCard();
  if (!fila.length) { desenharTurma(); return; }
  envioCard.rodando = true; if (!opcoes.keepalive) desenharTurma();
  var itens = fila.map(function (a) { return { raf: a.raf, book: a.book, lic: licaoDeHoje(a, dia) }; });
  postLote(itens, dia, opcoes.keepalive).then(function (volta) {
    var r = aplicaRespostaLote(p, volta, porRaf); guardaPendCard();
    envioCard.rodando = false; desenharTurma();
    var sobrou = Object.keys(p).length;
    if (r.recusados.length) avisaRecusados(r.recusados);
    else if (sobrou) { toast('⚠️ ' + sobrou + ' presença' + (sobrou > 1 ? 's não foram' : ' não foi') + ' para o card. Tente "Enviar ao card agora" de novo.'); agendaEnvioCard(); }
    else toast('📇 Card atualizado com as presenças.');
  }).catch(function (e) {
    if (e && e.semLote) return enviarUmAUm(fila, p);   /* servidor ainda sem a rota em lote */
    envioCard.rodando = false; desenharTurma();
    toast('⚠️ As presenças não foram para o card (' + e.message + '). Elas continuam guardadas: tente "Enviar ao card agora".');
    agendaEnvioCard();
  });
}
/* o caminho antigo, um aluno por vez, só para o caso de o servidor ainda não ter o lote */
function enviarUmAUm(fila, p) {
  var falhas = 0;
  fila.reduce(function (pr, a) {
    return pr.then(function () {
      if (!p[a.raf] || !estado.atendidos[a.raf]) return;
      return presencaKids(a, true, true).then(function () { delete p[a.raf]; guardaPendCard(); }, function () { falhas++; });
    });
  }, Promise.resolve()).then(function () {
    envioCard.rodando = false; desenharTurma();
    if (falhas) { toast('⚠️ ' + falhas + ' presença' + (falhas > 1 ? 's não foram' : ' não foi') + ' para o card. Tente "Enviar ao card agora" de novo.'); agendaEnvioCard(); }
    else toast('📇 Card atualizado com as presenças.');
  });
}
/* a página escondendo (trocou de app, travou o celular) ou fechando: manda já, sem esperar */
function enviaAoSair() { if (estado.turma && !envioCard.rodando && Object.keys(pendCard()).length) enviarPendentesCard({ keepalive: true }); }
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') enviaAoSair(); });
window.addEventListener('pagehide', enviaAoSair);
/* o Sair chama isto ANTES de apagar a sessão (fiskLimparAoSair): depois dela o pedido ia sem token e a chamada se perdia */
window.fiskAntesDeSair = function () { guardaObsPendentes(); enviaAoSair(); };
window.addEventListener('beforeunload', function (e) {
  if (estado.turma && Object.keys(pendCard()).length) { enviaAoSair(); e.preventDefault(); e.returnValue = ''; }
});
/* O QUE FICOU NO APARELHO (26/11/2026): ao abrir a turma do plano, a leva de uma aula de até DIAS_DEPOIS_KIDS dias
   atrás que nunca chegou ao card vai agora, na célula daquele dia (o servidor confere a data e só escreve em célula
   vazia ou com placeholder). A de hoje segue o caminho de sempre. */
function reenviaPendentesAntigos() {
  if (!ptEstado || estado.plantao) return;
  var hojeK = chaveAtend(), porRaf = {};
  estado.alunos.forEach(function (a) { porRaf[a.raf] = a; });
  diasDaChamadaKids().slice(1).reduce(function (pr, o) {
    return pr.then(function () {
      var k = chavePend(o.iso); if (k === hojeK) return;
      var p, at;
      try { p = JSON.parse(localStorage.getItem(k + ':pend') || '{}') || {}; at = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return; }
      var fila = Object.keys(p).filter(function (r) { return porRaf[r] && at[r]; }).map(function (r) { return porRaf[r]; });
      if (!fila.length) { if (Object.keys(p).length) localStorage.removeItem(k + ':pend'); return; }
      return postLote(fila.map(function (a) { return { raf: a.raf, book: a.book, lic: licaoDeHoje(a, o.iso) }; }), o.iso).then(function (volta) {
        var r = aplicaRespostaLote(p, volta, porRaf);
        if (Object.keys(p).length) localStorage.setItem(k + ':pend', JSON.stringify(p)); else localStorage.removeItem(k + ':pend');
        if (r.escritos) toast('📇 ' + r.escritos + (r.escritos > 1 ? ' presenças' : ' presença') + ' da aula de ' + o.iso.split('-').reverse().slice(0, 2).join('/') + ' que tinham ficado no aparelho foram para o card.', 6000);
        avisaRecusados(r.recusados, o.iso);
      }).catch(function () {});
    });
  }, Promise.resolve());
}
/* quieto: sem o aviso de sucesso e com o erro devolvido (o "marcar todos" avisa uma vez no fim);
   jaMarcado: a tela já mostra Veio, falta só o card */
function presencaKids(a, quieto, jaMarcado) {
  var desfazer = !jaMarcado && !!estado.atendidos[a.raf];
  if (!jaMarcado) { if (desfazer) delete estado.atendidos[a.raf]; else estado.atendidos[a.raf] = Date.now(); guardaAtendidos(); desenharTurma(); }
  return post({ action: 'plannerPresenca', raf: a.raf, book: a.book, lic: licaoDeHoje(a), desfazer: desfazer }).then(function (r) {
    var c = r.card || {};
    if (quieto) return;
    if (c.escreveu) toast('📇 Card: "' + c.escreveu + '" na aula ' + rotDiaTH() + '.');
    else if (c.desfez) toast('📇 Card: presença ' + rotDiaTH() + ' desfeita.');
    else if (c.jaEstava) toast('📇 O card já tinha "' + c.jaEstava + '" na aula ' + rotDiaTH() + ' e não foi alterado.');
    else if (c.motivo) toast('📇 Card não alterado: ' + c.motivo + '.');
  }).catch(function (e) {
    if (jaMarcado) throw e;   /* da leva pendente: continua Veio na tela e pendente, para tentar de novo */
    if (ehDeRede(e)) { filaAcao('pres|' + a.raf, { action: 'plannerPresenca', raf: a.raf, book: a.book, lic: licaoDeHoje(a), desfazer: desfazer }); if (!quieto) toast('📴 Sem internet: guardei a presença e envio quando a rede voltar.'); return; }
    if (desfazer) estado.atendidos[a.raf] = Date.now(); else delete estado.atendidos[a.raf];
    guardaAtendidos(); desenharTurma();
    if (quieto) throw e;
    toast('⚠️ Não salvou a presença (' + e.message + '). Tente de novo.');
  });
}
/* o dia e o mês do aniversário: a célula de DATA chega do backend em ISO (aaaa-mm-dd, sem ambiguidade); a de TEXTO
   é DIA/MÊS, a convenção da escola (Pedro, 06/11/2026; o cabeçalho dos cards virou "DD/MM/AAAA"), e só vira mês/dia
   quando o segundo número passa de 12. Devolve 'mm-dd' ou ''. */
function nascMesDia(a) {
  var pes = pessoaisDe(a) || {}, iso = String(pes.nascimento || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[2] + '-' + iso[3];
  var m = String(pes.nascimentoTxt || pes.nascimento || '').match(/(\d{1,2})\/(\d{1,2})/); if (!m) return '';
  var x = Number(m[1]), y = Number(m[2]), dia = x, mes = y;
  if (y > 12 && x <= 12) { mes = x; dia = y; }
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return '';
  return ('0' + mes).slice(-2) + '-' + ('0' + dia).slice(-2);
}
function mdBr(md) { return md ? md.slice(3) + '/' + md.slice(0, 2) : ''; }
/* o aniversariante da semana na chamada (Pedro, 23/10/2026: "com o nome bem destacado"): a semana do plano do livro
   dele, pela data de nascimento do card */
/* A SEMANA DO CALENDÁRIO (segunda a domingo) que contém o dia da aula: vale para as turmas de adulto, que não têm
   o plano por semana do livro. Atravessa a virada do ano (semana de 29/12 a 04/01). */
function anivSemanaCalendario(a) {
  var mmdd = nascMesDia(a); if (!mmdd) return '';
  var p = diaAlvoTH().split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
  var seg = new Date(d); seg.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  for (var i = 0; i < 7; i++) {
    var x = new Date(seg); x.setDate(seg.getDate() + i);
    if (('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2) === mmdd) return mdBr(mmdd);
  }
  return '';
}
function anivEhHoje(a) { var md = nascMesDia(a); return !!md && diaAlvoTH().slice(5) === md; }
function anivDaSemana(a) {
  if (!ptEstado) return anivSemanaCalendario(a);
  var b = ptBlocoDe(ptEstado.P, a.book); if (!b) return anivSemanaCalendario(a);
  var s = (b.semanas || [])[ptIndiceSemana(b, diaAlvoTH())]; if (!s) return anivSemanaCalendario(a);
  var mmdd = nascMesDia(a); if (!mmdd) return '';
  return (s.de.slice(5) <= mmdd && mmdd <= s.ate.slice(5)) ? mdBr(mmdd) : '';
}
function montaNotaKids(box, a) {
  box.innerHTML = '<textarea maxlength="600" placeholder="Ex.: participou muito no storytelling; esqueceu o livro; conversar com a família…"></textarea>' +
    '<div class="st"></div><div class="acoes"><button type="button" data-ak="ec">💬 Enviar anotação para o counseling</button><button type="button" data-ak="card">📇 Enviar anotação para o card</button></div>';
  var ta = box.querySelector('textarea'), st = box.querySelector('.st');
  ligaObs(ta, st, a);
  box.querySelector('[data-ak=ec]').addEventListener('click', function () {
    fiskCounselingGaveta({ escola: estado.escola, professor: estado.prof, turma: estado.turma, aluno: a.nome, estagio: a.book || '', texto: ta.value.trim() });
  });
  box.querySelector('[data-ak=card]').addEventListener('click', function () {
    var v = ta.value.trim(), bt = this;
    if (!v) { toast('Escreva a anotação antes de mandar para o card.'); return; }
    bt.disabled = true; st.textContent = 'Mandando para o card…';
    post({ action: 'plannerNotaCard', raf: a.raf, book: a.book, nota: v, quem: (sessao() || {}).name || estado.prof || '' }).then(function (r) {
      var c = r.card || {};
      st.textContent = c.nota ? '📇 Anotação na célula da aula de hoje, no card (como nota da célula).' : '📇 Card não alterado: ' + (c.motivo || 'não achei a aula de hoje') + '.';
    }).catch(function (e) {
      if (ehDeRede(e)) { filaAcao('notacard|' + a.raf, { action: 'plannerNotaCard', raf: a.raf, book: a.book, nota: v, quem: (sessao() || {}).name || estado.prof || '' }); st.textContent = '📴 Guardado sem internet: vai para o card quando a rede voltar'; return; }
      st.textContent = '⚠️ Não mandou: ' + e.message;
    }).then(function () { bt.disabled = false; });
  });
}
/* ══ O PLANO DA TURMA (kids e teens, 23/10/2026) ══════════════════════════════
   As turmas infantis e teens não usam o planner do aluno: seguem o plano de aula
   semanal da coordenação (o .pptx do semestre, convertido por
   scripts/plano-turma/converter.py em assets/plano-turma/<AAAA-S>.js). Aqui ele
   vira a aula do professor: a parte comum da semana (músicas, storytelling,
   atividade comunicativa, material, aniversariantes) e um cartão por LIVRO
   presente na turma, com os alunos daquele bloco. O professor tica cada
   atividade UMA vez para o bloco inteiro (PlanoTurma.js no backend, aba
   _planoTurma). PILOTO: só as turmas abaixo, e a direção (master) em qualquer
   turma que tenha livro no plano. */
/* O SEMESTRE PELA DATA (14/12/2026): o 1º de 2027 entra no dia 2 de janeiro, antes da volta (30/01), para a direção
   conferir o plano que a coordenação editou. ?plano=2027-1 na URL força um semestre (a direção confere antes). */
var PLANO_TURMA_SEMS = [['2027-01-02', '2027-1'], ['0000-00-00', '2026-2']];
var PLANO_TURMA_SEM = (function () {
  var f = ''; try { f = (new URLSearchParams(location.search).get('plano') || ''); } catch (e) {}
  if (/^\d{4}-[12]$/.test(f)) return f;
  var hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  return PLANO_TURMA_SEMS.filter(function (x) { return hoje >= x[0]; })[0][1];
})();
var PLANO_TURMA_V = '20261229a';
/* O PLANO EDITÁVEL (Pedro, 14/12/2026): desde 2027 a coordenação ajusta o plano no Portal da Direção até o semestre
   começar (PlanoTurma-editavel.js, rota planoTurmaPlano). O arquivo assets/plano-turma/<sem>.js vira a SEMENTE: vale
   enquanto ninguém gravou e quando o servidor não responde. A versão do servidor fica 6 h guardada no aparelho. */
var PLANO_TURMA_EDITAVEL = { '2027-1': 1 };
var PLANO_TURMA_PILOTO = [
  { escola: 'Caçapava', turma: /kids\s*multilevel\s*\(at[eé]\s*2º\s*ano\)\s*-\s*3ª\s*8h30/i },
  { escola: 'Taubaté', turma: /^teens\s*connect\s*2\s*-\s*3ª\s*15h/i }
];
/* ABERTURA A TODOS (Pedro, 27/10/2026): o piloto vale até quinta, 29/10/2026, às 13h; dali em diante toda turma com
   livro no plano abre a Minha Aula com o plano (o subcard "Minha Tutoria" do Centro de Estudos abre no mesmo instante). */
var PLANO_TURMA_ABRE = Date.parse('2026-10-29T13:00:00-03:00');
/* O COMEÇO (Pedro, 27/10/2026): o que o plano previa ANTES desta data não é atraso de ninguém, as turmas ainda não
   usavam o plano. Semana que terminou antes fica em cinza e não alimenta as atrasadas. */
var PT_INICIO = '2026-10-27';
/* O LANÇAMENTO (Pedro, 06/11/2026): o plano só abriu de verdade para as duas turmas do piloto (as de cima). Para as
   outras, o lançamento oficial é a reunião de professores da quinta, 12/11/2026: tudo o que o plano previa até ali
   conta como feito. A semana que começou antes de 12/11 (a do lançamento inclusive) não alimenta as atrasadas, e a que
   terminou antes fica em cinza. As duas do piloto seguem com o começo de 27/10. */
var PT_LANCA = '2026-11-12';
function ptEhPiloto() {
  return !!ptEstado && PLANO_TURMA_PILOTO.some(function (p) { return normNome(p.escola) === normNome(ptEstado.escola) && p.turma.test(String(ptEstado.turma || '').trim()); });
}
function ptInicioTurma() { return ptEhPiloto() ? PT_INICIO : PT_LANCA; }
/* a semana não gera atrasada: no piloto, a que terminou antes de 27/10; nas outras, a que começou antes de 12/11 */
function ptSemanaSemAtraso(sp) { return ptEhPiloto() ? sp.ate < PT_INICIO : sp.de < PT_LANCA; }
var ptEstado = null;
var ptCarregando = null;
var ptDoServidor = null;
function ptSemente() {
  if (window.PLANO_TURMA && window.PLANO_TURMA[PLANO_TURMA_SEM]) return Promise.resolve(window.PLANO_TURMA[PLANO_TURMA_SEM]);
  return new Promise(function (res) {
    var sc = document.createElement('script');
    sc.src = 'assets/plano-turma/' + PLANO_TURMA_SEM + '.js?v=' + PLANO_TURMA_V;
    sc.onload = function () { res((window.PLANO_TURMA || {})[PLANO_TURMA_SEM] || null); };
    sc.onerror = function () { res(null); };
    document.head.appendChild(sc);
  });
}
/* a versão da direção: { v, plano } do aparelho (até 6 h) ou do servidor; null = vale a semente */
function ptServidor() {
  if (!PLANO_TURMA_EDITAVEL[PLANO_TURMA_SEM]) return Promise.resolve(null);
  var ck = 'pt:plano:' + PLANO_TURMA_SEM, g = null;
  try { g = JSON.parse(localStorage.getItem(ck) || 'null'); } catch (e) {}
  if (g && g._em && Date.now() - g._em < 6 * 3600e3) return Promise.resolve(g.plano ? g : null);
  var s = sessao(); if (!s || !s.token || typeof FISK_HUB_EP === 'undefined') return Promise.resolve(g && g.plano ? g : null);
  return fiskFetch(FISK_HUB_EP, { action: 'planoTurmaPlano', token: s.token, sem: PLANO_TURMA_SEM }, { timeoutMs: 20000 }).then(function (j) {
    if (!j || !j.ok) return g && g.plano ? g : null;
    var r = { v: j.v || 0, plano: j.plano || null, _em: Date.now() };
    try { localStorage.setItem(ck, JSON.stringify(r)); } catch (e) {}
    return r.plano ? r : null;
  }).catch(function () { return g && g.plano ? g : null; });
}
function ptCarregaDados() {
  if (ptDoServidor) return Promise.resolve(ptDoServidor);
  if (!ptCarregando) ptCarregando = Promise.all([ptSemente(), ptServidor()]).then(function (r) {
    var P = r[1] && r[1].plano ? r[1].plano : r[0];
    if (P && r[1] && r[1].plano) { P.musicas = P.musicas || (r[0] && r[0].musicas) || {}; P.materiais = P.materiais || (r[0] && r[0].materiais) || {}; ptDoServidor = P; }
    if (!P) ptCarregando = null;
    return P || null;
  });
  return ptCarregando;
}
function ptNoPiloto(escola, turma) {
  var s = sessao() || {};
  if (s.master || Date.now() >= PLANO_TURMA_ABRE) return true;
  return PLANO_TURMA_PILOTO.some(function (p) { return normNome(p.escola) === normNome(escola) && p.turma.test(String(turma || '').trim()); });
}
function planoTurmaDesmonta() {
  ptEstado = null;
  document.body.classList.remove('pt-ativo');
  var cx = $('plano-turma'); if (cx) { cx.hidden = true; cx.innerHTML = ''; }
}
function planoTurmaMonta(escola, turma) {
  if (!ptNoPiloto(escola, turma) || estado.plantao) return;
  ptCarregaDados().then(function (P) {
    if (!P || estado.escola !== escola || estado.turma !== turma) return;
    var porLivro = {};
    estado.alunos.forEach(function (a) { if (a.book) (porLivro[a.book] = porLivro[a.book] || []).push(a); });
    var livros = Object.keys(porLivro).filter(function (b) { return ptBlocoDe(P, b); });
    if (!livros.length) return;   /* turma sem livro no plano (adultos, personalizado): a tela segue a de sempre */
    ptEstado = { P: P, escola: escola, turma: turma, porLivro: porLivro, livros: ptOrdena(escola, turma, livros), off: 0, marcas: {}, carregou: false };
    document.body.classList.add('pt-ativo');
    $('legenda').hidden = true;
    ptDesenha(); pintaFila(); desenharTurma();
    /* a pasta Kids e Teens da semana chega pela rota da conversação: lida, o plano se redesenha com as orientações */
    convLer().then(function (d) { if (d && d.kidsTeens && ptEstado && ptEstado.turma === turma) ptDesenha(); });
    reenviaPendentesAntigos();
    ptLeTurma(escola, turma).then(function (r) {
      if (!ptEstado || ptEstado.turma !== turma) return;
      ptEstado.marcas = r.marcas || {}; ptEstado.nota = r.nota || null; ptEstado.carregou = true;
      if (ptEstado.notaEl) { var ta = ptEstado.notaEl.querySelector('textarea'); if (ta && !ta.value) ta.value = (ptEstado.nota && ptEstado.nota.texto) || ''; ta.disabled = false; }
      ptEstado.notasLivro = r.notasLivro || {};
      Object.keys(ptEstado.notaLivroEl || {}).forEach(function (lv) { var tl = ptEstado.notaLivroEl[lv].querySelector('textarea'); if (tl && !tl.value) tl.value = (ptEstado.notasLivro[ptNotaLivroChave(lv)] || {}).texto || ''; if (tl) tl.disabled = false; if (ptEstado.notaLivroEl[lv]._marca) ptEstado.notaLivroEl[lv]._marca(); });
      ptDesenha();
    }).catch(function (e) { toast('⚠️ Não li as marcas do plano (' + e.message + ').'); if (ptEstado) { ptEstado.carregou = true; ptDesenha(); } });
  });
}
function ptBlocoDe(P, livro) {
  var n = normNome(livro);
  return (P.blocos || []).find(function (b) { return (b.livros || []).some(function (x) { return normNome(x) === n; }); }) || null;
}
function ptLivrosDoBloco(b) { return ptEstado.livros.filter(function (l) { return ptBlocoDe(ptEstado.P, l) === b; }).join(', '); }
function ptLivroNoPlano(bloco, livro) { var n = normNome(livro); return (bloco.livros || []).find(function (x) { return normNome(x) === n; }) || livro; }
/* a semana da aula: a que contém o dia (a mais curta, se duas contiverem: o "SÁB 1 DE AGOSTO" dentro de "1 a 7"); fora
   de qualquer semana (feriado, recesso), a última que já começou */
function ptIndiceSemana(bloco, dia) {
  var ss = bloco.semanas || [], best = -1, bestLen = 1e9;
  ss.forEach(function (s, i) { if (s.de <= dia && dia <= s.ate) { var len = Date.parse(s.ate) - Date.parse(s.de); if (len < bestLen || (len === bestLen && i > best)) { best = i; bestLen = len; } } });
  if (best < 0) ss.forEach(function (s, i) { if (s.de <= dia) best = i; });
  return Math.max(0, best);
}
function ptSemana(bloco) {
  var i = ptIndiceSemana(bloco, diaAlvoTH()) + (ptEstado ? ptEstado.off : 0);
  i = Math.max(0, Math.min((bloco.semanas || []).length - 1, i));
  return { i: i, s: bloco.semanas[i] };
}
function ptDataBr(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
function ptDrive(id) { return id ? 'https://drive.google.com/file/d/' + id + '/view' : ''; }
function ptPasta(id) { return id ? 'https://drive.google.com/drive/folders/' + id : ''; }
function ptLink(url, txt) { return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(txt) + '</a>'; }
function ptPrimeiro(nome) { var n = String(nome || '').replace(/\([^)]*\)/g, '').trim().split(/\s+/)[0] || ''; return n.charAt(0).toUpperCase() + n.slice(1).toLowerCase(); }
/* a faixa do cabeçalho: cada aluno pela semana do bloco do livro dele (a que o cabeçalho mostra, com as setas);
   desenhada à parte porque o aniversário chega depois, na leitura da turma do card */
function ptDesenhaAniv() {
  var el = $('pt-aniv'); if (!el || !ptEstado) return;
  var hojeMd = diaAlvoTH().slice(5), vistos = {}, lista = [];
  (estado.alunos || []).forEach(function (a) {
    var md = nascMesDia(a); if (!md || vistos[a.raf]) return;
    var b = ptBlocoDe(ptEstado.P, a.book), s = b && ptSemana(b).s;
    var ok = s ? (s.de.slice(5) <= md && md <= s.ate.slice(5)) : (!ptEstado.off && !!anivSemanaCalendario(a));
    if (ok) { vistos[a.raf] = 1; lista.push({ nome: ptPrimeiro(a.nome), md: md, hoje: !ptEstado.off && md === hojeMd }); }
  });
  lista.sort(function (x, y) { return x.md < y.md ? -1 : x.md > y.md ? 1 : 0; });
  el.hidden = !lista.length;
  el.innerHTML = lista.length ? '<span class="tit">🎂 Aniversariante' + (lista.length > 1 ? 's' : '') + ' da semana</span>' +
    lista.map(function (x) { return '<span class="nm' + (x.hoje ? ' hoje' : '') + '">' + esc(x.nome) + '<small>' + (x.hoje ? 'HOJE! 🎉' : mdBr(x.md)) + '</small></span>'; }).join('') : '';
}
function ptMarca(livro, k) { return ptEstado && ptEstado.marcas[livro + '|' + k]; }
function ptTick(livro, k, semana) {
  var m = ptMarca(livro, k);
  return '<button type="button" class="pt-tick' + (m ? ' on' : '') + '" data-ptl="' + esc(livro) + '" data-ptk="' + esc(k) + '" data-pts="' + esc(semana) + '"' +
    (ptEstado.carregou ? '' : ' disabled') + ' aria-label="' + (m ? 'Desmarcar' : 'Marcar como feito') + '">' + (m ? '✓' : '') + '</button>';
}
function ptQuando(livro, k) { var m = ptMarca(livro, k); return m && m.d ? '<span class="pt-quando">' + (m.d === diaAlvoTH() ? 'hoje' : ptDataBr(m.d)) + '</span>' : ''; }
var PT_TIPO = { te: 'TE', sb: 'SB', md: 'MD', video: 'VÍDEO', app: 'APP', digital: 'DIGITAL', extra: 'EXTRA', outro: '' };   /* sem HW: desde out/2026 a tarefa é feita em aula */
/* a cor de cada livro: a mesma do card do estágio no Modo Kids do portal (KIDS.livros); teens com as deles */
var PT_CORES = [[/magic\s*way\s*yellow/i, '#EAB308'], [/magic\s*way\s*blue/i, '#2563EB'], [/magic\s*way\s*red/i, '#DC2626'], [/magic\s*way\s*green/i, '#16A34A'],
  [/hello\s*a\b/i, '#EC4899'], [/hello\s*b\b/i, '#A855F7'], [/slide/i, '#F97316'], [/see.?saw/i, '#0EA5A0'], [/merry/i, '#E11D48'], [/maze/i, '#6366F1'],
  [/fun\s*at\s*home/i, '#B45309'], [/fun\s*at\s*school/i, '#0284C7'], [/teens\s*connect/i, '#7C3AED'], [/teens\s*elem/i, '#EA580C']];
function ptCor(livro) { var c = PT_CORES.find(function (p) { return p[0].test(String(livro || '')); }); return c ? c[1] : '#475569'; }
function ptCorVars(hex) {
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255, k = lum > 0.55 ? 0.5 : 0.72;
  var esc2 = function (v) { return Math.round(v * k); };
  return '--lc:' + hex + ';--lc-bg:rgba(' + r + ',' + g + ',' + b + ',.10);--lc-soft:rgba(' + r + ',' + g + ',' + b + ',.28);--lc-tx:rgb(' + esc2(r) + ',' + esc2(g) + ',' + esc2(b) + ')';
}
/* as músicas de transição do mês (Hello, Snack, Clean up, Bye), das ORIENTAÇÕES GERAIS do plano */
var PT_TRANS = [['hello', '👋', 'Hello'], ['snack', '🍎', 'Snack'], ['clean', '🧹', 'Clean up'], ['bye', '🌈', 'Bye']];
function ptTransicoes(b, s, mus) {
  var tr = b.transicao; if (!tr) return '';
  var mes = String(Number(s.de.slice(5, 7)));
  return PT_TRANS.map(function (p) {
    var t = tr[p[0]]; if (!t) return '';
    var ns = t.meses ? (t.meses[mes] || []) : (t.todos || []);
    return ns.map(function (n) {
      var m = mus[n], rot = p[1] + ' ' + p[2];
      return m && m.id ? '<a href="' + esc(ptDrive(m.id)) + '" target="_blank" rel="noopener" title="' + esc(n + ' · ' + m.nome) + '">' + rot + ' ▶</a>' : '<span title="música ' + n + '">' + rot + '</span>';
    }).join('');
  }).join('');
}
/* o material vem do plano como texto, uma linha por estágio ("Hello B: ...", "MWG - ..."): vira um bloco por
   estágio, na cor do livro, com um item por vírgula. Linha sem rótulo fica sem título. */
var PT_MAT_SIGLAS = { MWG: 'Magic Way Green', MWB: 'Magic Way Blue', MWY: 'Magic Way Yellow', MWR: 'Magic Way Red' };
function ptMaterial(txt) {
  return '<div class="pt-mat">' + String(txt || '').split(/\n+/).map(function (lin) {
    lin = lin.trim(); if (!lin) return '';
    var m = lin.match(/^([A-Za-z][\w-]*(?: [A-Za-z][\w-]*)?)\s*[:\-–]\s+(.*)$/), rot = m ? m[1] : '', resto = m ? m[2] : lin;
    var nome = PT_MAT_SIGLAS[rot.toUpperCase()] || rot;
    var itens = [], cur = '', fundo = 0;   /* vírgula dentro de parênteses não separa: "(sugar, rice or sand)" */
    resto.replace(/\s+\/\s+/g, '|').split('').forEach(function (ch) {
      if (ch === '(') fundo++; else if (ch === ')' && fundo) fundo--;
      if (!fundo && /[,;|]/.test(ch)) { itens.push(cur); cur = ''; } else cur += ch;
    });
    itens.push(cur);
    itens = itens.map(function (x) { return x.trim().replace(/[.,]+$/, ''); }).filter(Boolean);
    if (!itens.length) return '';
    return '<div class="pt-mat-est" style="' + ptCorVars(ptCor(nome)) + '">' + (nome ? '<h5>' + esc(nome) + '</h5>' : '') +
      '<ul>' + itens.map(function (x) { return '<li>' + esc(x.charAt(0).toUpperCase() + x.slice(1)) + '</li>'; }).join('') + '</ul></div>';
  }).join('') + '</div>';
}
function ptMomento(cls, ic, titulo, txt, tick) {
  return '<div class="pt-mom ' + cls + '">' + (tick || '') + '<div class="ic" aria-hidden="true">' + ic + '</div><h4>' + titulo + '</h4><div class="txt">' + txt + '</div></div>';
}
function ptDesenha() {
  var cx = $('plano-turma'); if (!cx || !ptEstado) return;
  var P = ptEstado.P, html = '', off = ptEstado.off;
  var blocos = []; ptEstado.livros.forEach(function (l) { var b = ptBlocoDe(P, l); if (blocos.indexOf(b) < 0) blocos.push(b); });
  var s0 = ptSemana(blocos[0]).s;
  html += '<div class="pt-cab"><h2>📘 Plano da turma</h2><div class="sub">Semana de ' + ptDataBr(s0.de) + ' a ' + ptDataBr(s0.ate) +
    (off ? ' · ' + (off > 0 ? off + ' semana' + (off > 1 ? 's' : '') + ' à frente' : (-off) + ' semana' + (off < -1 ? 's' : '') + ' atrás') : ' · a semana desta aula') + '</div>' +
    '<div class="nav"><button type="button" data-ptoff="-1">‹ Anterior</button><button type="button" data-ptoff="0">Esta semana</button><button type="button" data-ptoff="1">Próxima ›</button></div></div>' +
    '<div class="pt-aniv" id="pt-aniv" hidden></div>';
  blocos.forEach(function (b) {
    var s = ptSemana(b).s, mus = (P.musicas && P.musicas[Object.keys(P.musicas)[0]]) || {};
    html += '<div class="pt-titulo">🎶 Momentos da aula' + (blocos.length > 1 ? ' <span class="cont">' + esc(ptLivrosDoBloco(b)) + '</span>' : '') + '</div>';
    var trans = ptTransicoes(b, s, mus);
    if (trans) html += '<div class="pt-trans">' + trans + '</div>';
    var moms = '';
    var musTxt = (s.musicas || []).map(function (n) { var m = mus[n]; return m && m.id ? ptLink(ptDrive(m.id), '▶ ' + m.nome) : esc(n + (m ? ' · ' + m.nome : '')); }).join('\n');
    var links = (s.links || []).map(function (u) { return ptLink(u, '▶ abrir o vídeo'); }).join('\n');
    if (s.warmup || musTxt) moms += ptMomento('m-warm', '🎵', 'Warm-up', (musTxt || esc(String(s.warmup || '').replace(/https?:\/\/\S+/g, '').trim())) + (links ? '\n' + links : '') + ptQuando('*', 'warmup:' + s.de), ptTick('*', 'warmup:' + s.de, s.de));
    if (s.storytelling) moms += ptMomento('m-story', '📖', 'Storytelling', esc(s.storytelling) + (s.storytellingArq && s.storytellingArq.id ? '\n' + ptLink(ptDrive(s.storytellingArq.id), '📄 Reading Activity') : '') + ptQuando('*', 'story:' + s.de), ptTick('*', 'story:' + s.de, s.de));
    var comPasta = s.comunicativaPasta && s.comunicativaPasta.id && (s.comunicativaPasta.arquivos || []).length ? ptLink(ptPasta(s.comunicativaPasta.id), '📁 atividades da semana') : '';
    /* A PASTA KIDS E TEENS DA SEMANA (Pedro, 14/12/2026): as orientações por escrito da coordenação aparecem aqui por
       extenso, e as atividades dela como link; vêm da mesma rota da conversação (convSemana), só para a semana de hoje */
    var kt = !off && convSemana && convSemana.kidsTeens ? convSemana.kidsTeens : null, ktTxt = '';
    if (kt) ktTxt = (kt.orientacoes || []).map(function (o) { return '<b>' + esc(o.nome) + '</b>\n' + esc(o.texto || ''); }).join('\n\n') +
      (kt.itens || []).map(function (it) { return '\n' + ptLink('conversacao.html?id=' + encodeURIComponent(it.id) + (convSemana.semana ? '&semana=' + encodeURIComponent(convSemana.semana.id) : ''), '💬 ' + convTitulo(it.nome)); }).join('');
    if (s.comunicativa || comPasta || ktTxt) moms += ptMomento('m-com', '💬', 'Atividade comunicativa', esc(s.comunicativa || '') + (s.comunicativa && (comPasta || ktTxt) ? '\n' : '') + comPasta + (comPasta && ktTxt ? '\n' : '') + ktTxt + ptQuando('*', 'com:' + s.de), ptTick('*', 'com:' + s.de, s.de));
    if (s.geral) moms += ptMomento('m-geral', '📚', 'Livro nesta semana', esc(s.geral));
    if (s.material) moms += ptMomento('m-mat', '🧺', 'Material da semana', ptMaterial(s.material));
    html += moms ? '<div class="pt-momentos">' + moms + '</div>' : '<div class="pt-nada" style="text-align:center">Nada além do livro nesta semana.</div>';
  });
  html += '<div class="pt-titulo">📚 Livros da turma</div><div class="pt-livros">';
  ptEstado.livros.forEach(function (livro) {
    var b = ptBlocoDe(P, livro), nome = ptLivroNoPlano(b, livro), sw = ptSemana(b), s = sw.s;
    var L = (s.livros || {})[nome] || null, corpo = '';
    if (!L || (!L.itens.length && !(L.games || []).length)) corpo = '<div class="pt-nada">' + (s.geral ? esc(s.geral) : 'Sem atividade de livro nesta semana.') + '</div>';
    else {
      var item = function (it) { return '<div class="pt-it">' + ptTick(nome, it.k, s.de) + '<span class="t">' + (PT_TIPO[it.tipo] ? '<span class="pt-tipo ' + esc(it.tipo) + '">' + PT_TIPO[it.tipo] + '</span>' : '') + esc(it.t) + ptQuando(nome, it.k) + '</span></div>'; };
      var ex = ptExtras(L, s.de);
      corpo += ex.obrig.map(item).join('');
      if (ex.extras.length) corpo += '<div class="pt-extras"><div class="tit">🎲 Games e extras</div>' + ex.extras.map(function (it) { return item(it.tipo === 'extra' ? { k: it.k, t: it.t, tipo: '' } : it); }).join('') + '</div>';
    }
    var vigente = ptLicaoVigente(b, nome, sw.i);
    corpo = ptAtrasadas(b, nome, livro, sw, vigente) + corpo;
    var cor = ptCor(livro), claro = parseInt(cor.slice(1), 16), lum = (0.299 * (claro >> 16) + 0.587 * ((claro >> 8) & 255) + 0.114 * (claro & 255)) / 255;
    var iL = ptEstado.livros.indexOf(livro), nL = ptEstado.livros.length;
    var mover = nL > 1 ? '<span class="mover"><button type="button" data-ptmv="-1" data-ptlv="' + esc(livro) + '"' + (iL === 0 ? ' disabled' : '') + ' aria-label="Subir ' + esc(livro) + '" title="Fazer antes">↑</button>' +
      '<button type="button" data-ptmv="1" data-ptlv="' + esc(livro) + '"' + (iL === nL - 1 ? ' disabled' : '') + ' aria-label="Descer ' + esc(livro) + '" title="Fazer depois">↓</button>' +
      '<span class="alca" title="Segure e arraste para mudar a ordem" aria-hidden="true">⠿</span></span>' : '';
    var inicio = ptInicioTurma(), antes = s.ate < inicio;
    if (antes && L && L.itens.length) corpo = '<div class="pt-antes-nota">Semana anterior a ' + ptDataBr(inicio) + ', quando o plano começou a ser usado: o que ficou sem tique aqui não conta como atrasado.</div>' + corpo;
    else if (L && L.itens.length && ptSemanaSemAtraso(s)) corpo = '<div class="pt-antes-nota">Semana do lançamento do plano (' + ptDataBr(PT_LANCA) + '): o que ficar sem tique aqui não conta como atrasado.</div>' + corpo;
    html += '<div class="pt-livro' + (antes ? ' pt-antes' : '') + '" draggable="' + (nL > 1) + '" data-ptlivro="' + esc(livro) + '" style="' + ptCorVars(cor) + '"><div class="topo"' + (lum > 0.6 ? ' style="color:#3a2e00"' : '') + '><h3>' + esc(livro) + '</h3>' + (L && L.licao ? '<span class="lic"' + (L.licaoInferida ? ' title="Lição deduzida pelas páginas do livro (o plano traz só as páginas)"' : '') + '>' + esc(L.licao) + '</span>' : '') + mover + '</div>' +
      '<div class="quem">' + ptEstado.porLivro[livro].map(function (a) { return '<span>' + esc(ptPrimeiro(a.nome)) + '</span>'; }).join('') + '</div>' +
      '<div class="corpo">' + corpo + ptBotoesMaterial(livro, vigente) + '</div></div>';
  });
  html += '</div>';
  if (!ptEstado.carregou) html += '<div class="pt-nada" style="text-align:center">🔄 Lendo o que já foi feito…</div>';
  cx.innerHTML = html; cx.hidden = false;
  ptDesenhaAniv();
  var cab = cx.querySelector('.pt-aniv') || cx.querySelector('.pt-cab'); if (cab) cab.parentNode.insertBefore(ptNotaTurma(), cab.nextSibling);
  cx.querySelectorAll('.pt-livro').forEach(function (el) { var c = el.querySelector('.corpo'); if (c) c.appendChild(ptNotaLivro(el.dataset.ptlivro)); });
  cx.querySelectorAll('[data-ptoff]').forEach(function (bt) { bt.addEventListener('click', function () { var v = Number(bt.dataset.ptoff); ptEstado.off = v === 0 ? 0 : ptEstado.off + v; ptDesenha(); }); });
  cx.querySelectorAll('.pt-tick').forEach(function (bt) { bt.addEventListener('click', function () { ptAlterna(bt.dataset.ptl, bt.dataset.ptk, bt.dataset.pts); }); });
  cx.querySelectorAll('[data-ptmv]').forEach(function (bt) { bt.addEventListener('click', function () { ptMoveLivro(bt.dataset.ptlv, Number(bt.dataset.ptmv)); }); });
  ptLigaArrastarLivros(cx);
}
/* AS ATRASADAS (professores, 27/10/2026): a atividade do livro que ficou sem tique numa semana anterior vem para o
   TOPO do cartão da semana que está na tela, em vermelho e com a semana de onde veio, para o professor não ter de
   voltar semana a semana caçando bolinha perdida. Tiquei hoje: ela fica à vista, marcada, até o fim do dia. Só a partir
   do primeiro tique do livro (antes disso a turma não usava o plano aqui, e acusar o semestre inteiro seria só ruído).
   Se a atrasada é de outra lição, os áudios e vídeos DAQUELA lição vêm junto. */
/* OS EXTRAS (Pedro, 06/11/2026): os Games e extras do plano e o game solto da lista do livro ficam num bloco embaixo,
   e o que é CONCRETO (recortar, colar, montar, jogar na sala) é para fazer: sem tique, vira atrasada como o resto. Só o
   que é DIGITAL (Cyber Mission, app, link, Wordwall, Baamboozle...) aparece apenas na semana prevista e não atrasa nem
   vira pendência de tutoria: quase nunca há computador na sala. O texto de games vem do plano em linhas soltas; cada
   pedaço (separado por " | " ou " + ") vai para o lado concreto (tique "games:<semana>", o mesmo de antes) ou para o
   digital (tique "gamesd:<semana>"). */
var PT_DIGITAL = /cyber|\bapps?\b|aplicativo|digital|\blinks?\b|https?:\/\/|www\.|\.com\b|\.net\b|online|\bsite\b|comput|tablet|celular|wordwall|kahoot|quizlet|gartic|baa?mboo?zle|youtube|qr ?code/i;
function ptEhDigital(it) { return !!it && (it.tipo === 'app' || it.tipo === 'digital' || (it.tipo === 'outro' && PT_DIGITAL.test(it.t || ''))); }
function ptExtras(L, de) {
  var obrig = [], extras = [], conc = [], dig = [], linhas = [];
  (L.itens || []).forEach(function (it) {
    if (ptEhDigital(it)) extras.push(it);
    else if (it.tipo === 'outro' && /\bgames?\b/i.test(it.t || '')) extras.push(it);
    else obrig.push(it);
  });
  (L.games || []).forEach(function (g) {
    g = String(g || '').trim(); if (!g || /^[-–.]+$/.test(g)) return;
    if (linhas.length && /:\s*$/.test(linhas[linhas.length - 1])) linhas[linhas.length - 1] += ' ' + g; else linhas.push(g);
  });
  linhas.forEach(function (g) {
    if (/^no extra/i.test(g)) return;
    g.split(/\s+[|+]\s+/).forEach(function (pd) { pd = pd.trim(); if (pd) (PT_DIGITAL.test(pd) ? dig : conc).push(pd); });
  });
  var lista = conc.length ? [{ k: 'games:' + de, tipo: 'extra', t: conc.join('\n') }] : [];
  if (dig.length) extras.push({ k: 'gamesd:' + de, tipo: 'digital', t: dig.join('\n') });
  return { obrig: obrig, extras: lista.concat(extras.filter(function (it) { return !ptEhDigital(it); }), extras.filter(ptEhDigital)) };
}
function ptAtrasadas(b, nome, livro, sw, vigente) {
  if (!ptEstado.carregou) return '';
  var desde = '', hoje = diaAlvoTH(), lista = [], lics = [];
  Object.keys(ptEstado.marcas).forEach(function (ch) { var m = ptEstado.marcas[ch]; if (ch.indexOf(nome + '|') === 0 && m.s && (!desde || m.s < desde)) desde = m.s; });
  if (!desde) return '';
  (b.semanas || []).slice(0, sw.i).forEach(function (sp, i) {
    var Lp = (sp.livros || {})[nome]; if (sp.de < desde || ptSemanaSemAtraso(sp) || !Lp || sp.de >= sw.s.de) return;
    var aberta = false;
    var ex = ptExtras(Lp, sp.de);
    ex.obrig.concat(ex.extras).forEach(function (it) {
      if (ptEhDigital(it)) return;
      var m = ptMarca(nome, it.k);
      if (!m) aberta = true;
      if (!m || (m.d === hoje && m.s === sp.de)) lista.push({ s: sp, it: it });
    });
    var lic = aberta && ptLicaoVigente(b, nome, i);
    if (lic && lic !== vigente && lics.indexOf(lic) < 0) lics.push(lic);
  });
  var abertas = lista.filter(function (p) { return !ptMarca(nome, p.it.k); }).length;
  if (!lista.length) return '';
  var mostra = lista.slice(-40), escondidas = lista.length - mostra.length;
  function quando(sp) {
    var n = Math.round((Date.parse(sw.s.de) - Date.parse(sp.de)) / (7 * 864e5));
    return n <= 1 ? 'da semana passada' : n === 2 ? 'da semana retrasada' : 'de ' + n + ' semanas atrás';
  }
  return '<div class="pt-atras"><div class="tit">⏰ ' + (abertas ? abertas + ' atividade' + (abertas > 1 ? 's' : '') + ' atrasada' + (abertas > 1 ? 's' : '') : 'Atrasadas em dia ✓') +
    '<small>ficaram sem tique em aulas anteriores</small></div>' +
    (escondidas ? '<div class="pt-nada">+ ' + escondidas + ' mais antiga' + (escondidas > 1 ? 's' : '') + ' (volte nas semanas para ver)</div>' : '') +
    mostra.map(function (p) {
      var Lp = p.s.livros[nome];
      return '<div class="pt-it">' + ptTick(nome, p.it.k, p.s.de) + '<span class="t"><span class="pt-atr">atrasada ' + quando(p.s) + ' · ' + esc(ptDataBr(p.s.de)) + (Lp.licao ? ' · ' + esc(Lp.licao) : '') + '</span>' +
        (PT_TIPO[p.it.tipo] ? '<span class="pt-tipo ' + esc(p.it.tipo) + '">' + PT_TIPO[p.it.tipo] + '</span>' : '') + esc(p.it.t) + ptQuando(nome, p.it.k) + '</span></div>';
    }).join('') +
    lics.map(function (l) { return ptBotoesMaterial(livro, l); }).join('') + '</div>';
}
/* A MINHA TUTORIA (professores via Pedro, 27/10/2026): no plantão, o aluno kids ou teens de turma do plano
   mostra o que ficou em aberto pelas faltas (TutoriaPlano.js): para cada falta, as atividades que a turma fez
   naquele dia, e o professor do plantão tica o que o aluno fez aqui. O tique registra a presença na tutoria
   (Diário de Bordo, aviso ao professor, nota no card) com a lista do que foi feito. */
function tutPendCarrega(al) {
  return ptCarregaDados().then(function (P) {
    if (!P || !ptBlocoDe(P, al.book)) return null;
    return post({ action: 'tutoriaPendencias', raf: al.raf }).then(function (r) {
      estado.tutPend = estado.tutPend || {};
      estado.tutPend[al.raf] = { P: P, faltas: r.faltas || [] };
    });
  }).catch(function () { return null; });
}
function tutItemDoPlano(P, livro, k) {
  var b = ptBlocoDe(P, livro); if (!b) return null;
  for (var i = 0; i < b.semanas.length; i++) {
    var L = (b.semanas[i].livros || {})[livro]; if (!L) continue;
    for (var j = 0; j < L.itens.length; j++) if (L.itens[j].k === k) return { it: L.itens[j], L: L, i: i, b: b };
  }
  return null;
}
function tutPendCaixa(a) {
  var tp = estado.tutPend[a.raf], P = tp.P, box = document.createElement('div'); box.className = 'tp-box';
  var abertas = 0, html = '';
  tp.faltas.forEach(function (f) {
    var lics = [], itens = '';
    f.itens.forEach(function (x) {
      var d = tutItemDoPlano(P, x.livro, x.item); if (!d || ptEhDigital(d.it)) return;
      if (!x.feito) abertas++;
      var lic = ptLicaoVigente(d.b, x.livro, d.i); if (lic && lics.indexOf(lic) < 0) lics.push(lic);
      itens += '<div class="pt-it" style="' + ptCorVars(ptCor(x.livro)) + '"><button type="button" class="pt-tick' + (x.feito ? ' on' : '') + '" data-tpd="' + esc(f.data) + '" data-tpl="' + esc(x.livro) + '" data-tpk="' + esc(x.item) + '" aria-label="' + (x.feito ? 'Desmarcar' : 'Feito na tutoria') + '">' + (x.feito ? '✓' : '') + '</button><span class="t">' +
        (PT_TIPO[d.it.tipo] ? '<span class="pt-tipo ' + esc(d.it.tipo) + '">' + PT_TIPO[d.it.tipo] + '</span>' : '') + esc(d.it.t) +
        (x.feito ? '<span class="pt-quando">feito na tutoria ' + (x.feito.d === hojeIsoTH() ? 'hoje' : ptDataBr(x.feito.d)) + '</span>' : '') + '</span></div>';
    });
    html += '<div class="tp-falta"><h5>Faltou em ' + esc(ptDataBr(f.data)) + (lics.length ? ' · Lesson ' + esc(lics.join(', ')) : '') + '</h5>' +
      (itens || '<div class="pt-nada">A turma não ticou nenhuma atividade do livro nesse dia.</div>') +
      lics.map(function (l) { return ptBotoesMaterial(f.livro, l); }).join('') + '</div>';
  });
  box.innerHTML = '<div class="tit">📌 ' + (tp.faltas.length ? (abertas ? abertas + ' atividade' + (abertas > 1 ? 's' : '') + ' em aberto pelas faltas' : 'Tudo em dia ✓') : 'Nenhuma falta registrada na Minha Aula') +
    '<small>' + (tp.faltas.length ? 'o que a turma fez nos dias em que ' + esc(ptPrimeiro(a.nome)) + ' faltou' : 'as faltas entram aqui a partir de 27/10/2026, marcadas pelo professor da turma') + '</small></div>' + html;
  box.querySelectorAll('[data-tpk]').forEach(function (bt) { bt.addEventListener('click', function () { tutPendAlterna(a, bt.dataset.tpd, bt.dataset.tpl, bt.dataset.tpk); }); });
  return box;
}
function tutPendAlterna(a, data, livro, k) {
  var tp = estado.tutPend[a.raf], f = tp.faltas.filter(function (x) { return x.data === data; })[0];
  var x = f && f.itens.filter(function (y) { return y.livro === livro && y.item === k; })[0]; if (!x) return;
  var antes = x.feito, feito = !antes;
  x.feito = feito ? { d: hojeIsoTH(), q: (sessao() || {}).name || '' } : null;
  desenharTurma();
  post({ action: 'tutoriaPlanoMarca', raf: a.raf, nome: a.nome, livro: livro, item: k, data: data, feito: feito }).then(function () {
    tutPendDiario(a);
  }).catch(function (e) { x.feito = antes; desenharTurma(); toast('⚠️ Não salvou (' + e.message + '). Tente de novo.'); });
}
/* o Diário de Bordo recebe a lista do que foi feito hoje; vários tiques seguidos viram uma escrita só */
var tutPendTimer = {};
function tutPendDiario(a) {
  clearTimeout(tutPendTimer[a.raf]);
  tutPendTimer[a.raf] = setTimeout(function () {
    var tp = estado.tutPend[a.raf], partes = [];
    tp.faltas.forEach(function (f) { f.itens.forEach(function (x) {
      if (!x.feito || x.feito.d !== hojeIsoTH()) return;
      var d = tutItemDoPlano(tp.P, x.livro, x.item); if (d) partes.push(d.it.t);
    }); });
    var primeira = !tutLancado[a.raf];
    tutLancado[a.raf] = true;
    post({ action: 'tutoriaRegistrar', raf: a.raf, book: a.book || '', escola: estado.escola, atividades: partes.length ? 'Em aberto por falta: ' + partes.join(', ') : '' }).then(function (r) {
      if (primeira && r && r.novo && r.aluno) toast('📒 ' + String(r.aluno.nome).split(' ')[0] + ' entrou no Diário de Bordo (' + r.hora + ')');
    }).catch(function () { if (primeira) tutLancado[a.raf] = false; });
  }, 2500);
}
/* Os botões do material abrem o PORTAL (Modo Kids para os livros infantis, a chave do professor para os Teens, que
   ficam fora do Modo Kids) já no livro, nos áudios com a lição da semana aberta, ou nos vídeos com os dela em
   destaque (materialIrConsome no portal-app.js). Sem lição no plano, abre o livro inteiro. */
var PT_SEM_VIDEO = /fun\s*at\s*(home|school)|merry/i;
function ptSlugLivro(livro) { return String(livro || '').toLowerCase().replace(/\s*book\s*$/, '').trim().replace(/\s+/g, '-'); }
function ptUrlMaterial(livro, ir, licao) {
  var kids = !/teens/i.test(livro);
  return 'https://portalfisk.com.br/#raf=' + (kids ? 'KIDS' : '0000-000&curso=en') + '&matlivro=' + encodeURIComponent(ptSlugLivro(livro)) + '&matir=' + ir + (licao ? '&matlicao=' + licao : '');
}
/* a lição da semana; se a semana não disser (só páginas), a última que o plano deu para o livro */
function ptLicaoVigente(b, nome, ate) {
  for (var i = ate; i >= 0; i--) { var Lx = ((b.semanas[i] || {}).livros || {})[nome]; var m = Lx && String(Lx.licao || '').match(/L\s*(\d+)(?!.*L\s*\d)/i); if (m) return m[1]; }
  return '';
}
function ptBotoesMaterial(livro, licao) {
  var rot = licao ? ' da Lesson ' + licao : ' do livro';
  return '<div class="pt-botoes">' + ptLink(ptUrlMaterial(livro, 'audios', licao), '🎧 Áudios' + rot) +
    (PT_SEM_VIDEO.test(livro) ? '' : ptLink(ptUrlMaterial(livro, 'videos', licao), '📺 Vídeos' + rot)) + '</div>';
}
/* A ANOTAÇÃO DA TURMA (Pedro, 23/10/2026): um campo só, que atravessa todas as semanas, para o professor guardar o que
   vale para a turma (combinados, quem precisa de atenção, o que ficou para depois). Salva sozinho, no servidor
   (planoTurmaMarca com `nota`, a última vale). O nó é criado uma vez e reaproveitado a cada redesenho do plano. */
function ptNotaTurma() {
  if (ptEstado.notaEl) return ptEstado.notaEl;
  var box = document.createElement('div'); box.className = 'pt-nota';
  box.innerHTML = '<label for="pt-nota-ta">📝 Anotações da turma <small>ficam aqui em todas as semanas</small></label>' +
    '<textarea id="pt-nota-ta" maxlength="4000" placeholder="Ex.: combinados da turma, quem precisa de mais atenção, o que ficou para a próxima aula…"></textarea><div class="st"></div>';
  var ta = box.querySelector('textarea'), st = box.querySelector('.st'), timer = null;
  var salvo = (ptEstado.nota && ptEstado.nota.texto) || '';
  ta.value = salvo; ta.disabled = !ptEstado.carregou;
  var turma = ptEstado.turma, escola = ptEstado.escola;
  function salvar() {
    var v = ta.value.trim();
    if (v === salvo.trim()) return;
    st.textContent = 'Salvando…';
    post({ action: 'planoTurmaMarca', escola: escola, turma: turma, nota: v }).then(function () { salvo = v; st.textContent = '✓ Salvo'; })
      .catch(function (e) { st.textContent = '⚠️ Não salvou: ' + e.message; });
  }
  ta.addEventListener('input', function () { st.textContent = ''; clearTimeout(timer); timer = setTimeout(salvar, 1200); });
  ta.addEventListener('blur', function () { clearTimeout(timer); salvar(); });
  ptEstado.notaEl = box;
  return box;
}
/* A ANOTAÇÃO DO LIVRO (Pedro, 23/10/2026): o mesmo campo da turma, embaixo do cartão de cada livro, para o que vale só
   para aquele livro ou aquele grupo de alunos. Também atravessa as semanas e salva sozinho (planoTurmaMarca com
   `notaLivro`). Um nó por livro, reaproveitado a cada redesenho, para não perder o que está sendo digitado. */
function ptNotaLivroChave(livro) { return String(livro || '').trim().slice(0, 40); }
function ptNotaLivro(livro) {
  ptEstado.notaLivroEl = ptEstado.notaLivroEl || {};
  if (ptEstado.notaLivroEl[livro]) return ptEstado.notaLivroEl[livro];
  var box = document.createElement('div'); box.className = 'pt-nota pt-nota-livro';
  /* recolhida, como a anotação de cada aluno (professores, 27/10/2026): o botão avisa quando já tem texto */
  box.innerHTML = '<button type="button" class="pt-nota-bt" aria-expanded="false">📝 Anotações deste livro<span class="tem"></span><span class="seta" aria-hidden="true">▾</span></button>' +
    '<div class="pt-nota-corpo" hidden><small>valem para ' + esc(livro) + ', em todas as semanas</small>' +
    '<textarea maxlength="4000" placeholder="Ex.: o grupo deste livro precisa revisar a Lesson 3, quem está atrasado, o que ficou para a próxima…"></textarea><div class="st"></div></div>';
  var bt = box.querySelector('.pt-nota-bt'), corpoN = box.querySelector('.pt-nota-corpo');
  bt.addEventListener('click', function () {
    corpoN.hidden = !corpoN.hidden; bt.setAttribute('aria-expanded', String(!corpoN.hidden)); box.classList.toggle('aberta', !corpoN.hidden);
    if (!corpoN.hidden) box.querySelector('textarea').focus();
  });
  box._marca = function () { var tem = !!box.querySelector('textarea').value.trim(); bt.classList.toggle('tem', tem); bt.querySelector('.tem').textContent = tem ? ' · tem anotação' : ''; };
  var ta = box.querySelector('textarea'), st = box.querySelector('.st'), timer = null;
  var salvo = ((ptEstado.notasLivro || {})[ptNotaLivroChave(livro)] || {}).texto || '';
  ta.value = salvo; ta.disabled = !ptEstado.carregou; box._marca();
  var turma = ptEstado.turma, escola = ptEstado.escola;
  function salvar() {
    var v = ta.value.trim(); box._marca();
    if (v === salvo.trim()) return;
    st.textContent = 'Salvando…';
    post({ action: 'planoTurmaMarca', escola: escola, turma: turma, nota: v, notaLivro: ptNotaLivroChave(livro) }).then(function () { salvo = v; st.textContent = '✓ Salvo'; })
      .catch(function (e) { st.textContent = '⚠️ Não salvou: ' + e.message; });
  }
  ta.addEventListener('input', function () { st.textContent = ''; clearTimeout(timer); timer = setTimeout(salvar, 1200); });
  ta.addEventListener('blur', function () { clearTimeout(timer); salvar(); });
  /* o cartão é arrastável: arrastar a partir do campo selecionaria o cartão em vez do texto */
  ta.addEventListener('mousedown', function () { var c = box.closest('.pt-livro'); if (c) c.setAttribute('draggable', 'false'); });
  ta.addEventListener('mouseup', function () { var c = box.closest('.pt-livro'); if (c && ptEstado.livros.length > 1) c.setAttribute('draggable', 'true'); });
  ptEstado.notaLivroEl[livro] = box;
  return box;
}
/* A ORDEM DOS LIVROS (Pedro, 23/10/2026): começa na ordem da Tabela de Progresso Acadêmico, do livro dos menores para
   o dos maiores (a ordem de PT_CORES), e o professor pode trocar pelas setas ou arrastando o cartão. A escolha fica
   no aparelho, por turma. Não há prioridade aqui: a turma inteira é atendida ao mesmo tempo, o que muda é por qual
   grupo começar. */
function ptChaveOrdem(escola, turma) { return 'pt:ordem:' + normNome(escola) + '|' + normNome(turma); }
function ptIndiceTabela(livro) { var i = PT_CORES.findIndex(function (p) { return p[0].test(String(livro || '')); }); return i < 0 ? 99 : i; }
function ptOrdena(escola, turma, livros) {
  var salvo = []; try { salvo = JSON.parse(localStorage.getItem(ptChaveOrdem(escola, turma)) || '[]') || []; } catch (e) {}
  return livros.slice().sort(function (a, b) {
    var sa = salvo.indexOf(a), sb = salvo.indexOf(b);
    if (sa > -1 && sb > -1) return sa - sb;
    if (sa > -1 || sb > -1) return sa > -1 ? -1 : 1;
    return ptIndiceTabela(a) - ptIndiceTabela(b);
  });
}
function ptGuardaOrdem() { try { localStorage.setItem(ptChaveOrdem(ptEstado.escola, ptEstado.turma), JSON.stringify(ptEstado.livros)); } catch (e) {} }
function ptMoveLivro(livro, delta) {
  var l = ptEstado.livros, i = l.indexOf(livro), j = i + delta;
  if (i < 0 || j < 0 || j >= l.length) return;
  l.splice(i, 1); l.splice(j, 0, livro); ptGuardaOrdem(); ptDesenha();
  var el = document.querySelector('.pt-livro[data-ptlivro="' + livro.replace(/"/g, '') + '"]'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function ptLigaArrastarLivros(cx) {
  var arrastado = null;
  cx.querySelectorAll('.pt-livro[draggable="true"]').forEach(function (el) {
    el.addEventListener('dragstart', function (e) { arrastado = el.dataset.ptlivro; el.classList.add('arrastando'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', arrastado); } catch (x) {} });
    el.addEventListener('dragend', function () { el.classList.remove('arrastando'); cx.querySelectorAll('.pt-livro.alvo').forEach(function (o) { o.classList.remove('alvo'); }); });
    el.addEventListener('dragover', function (e) { if (!arrastado || arrastado === el.dataset.ptlivro) return; e.preventDefault(); el.classList.add('alvo'); });
    el.addEventListener('dragleave', function () { el.classList.remove('alvo'); });
    el.addEventListener('drop', function (e) {
      e.preventDefault(); el.classList.remove('alvo');
      var alvo = el.dataset.ptlivro; if (!arrastado || arrastado === alvo) return;
      var l = ptEstado.livros, de = l.indexOf(arrastado); l.splice(de, 1); l.splice(l.indexOf(alvo) + (de <= l.indexOf(alvo) ? 1 : 0), 0, arrastado);
      arrastado = null; ptGuardaOrdem(); ptDesenha();
    });
  });
}
function ptAlterna(livro, k, semana) {
  if (!ptEstado) return;
  var chave = livro + '|' + k, antes = ptEstado.marcas[chave], feito = !antes;
  if (feito) ptEstado.marcas[chave] = { d: diaAlvoTH(), q: (sessao() || {}).name || '', s: semana }; else delete ptEstado.marcas[chave];
  ptDesenha();
  post({ action: 'planoTurmaMarca', escola: ptEstado.escola, turma: ptEstado.turma, livro: livro, semana: semana, item: k, feito: feito, data: diaAlvoTH() })
    .catch(function (e) {
      if (!ptEstado) return;
      if (antes) ptEstado.marcas[chave] = antes; else delete ptEstado.marcas[chave];
      ptDesenha(); toast('⚠️ Não salvou (' + e.message + '). Tente de novo.');
    });
}


/* ═══ A ENTRADA SUAVE DOS CARDS (Pedro, 30/11/2026: "tudo simplesmente aparece na tela") ════════════════════════════
   Quando a turma carrega, a atividade comunicativa, o roteiro, o plano da turma e os cartões dos alunos entram subindo
   10 px e aparecendo (320 ms, ease-out forte), um depois do outro (40 ms, até 360 ms). Só na CHEGADA da turma: a janela
   fica aberta 2,5 s depois do primeiro card aparecer, e cada card (pelo RAF ou pelo id) entra uma vez só. Os redesenhos
   depois disso (aluno atendido, Carregar, aniversário) não animam: acontecem dezenas de vezes por aula. Quem pediu menos
   movimento no sistema vê os cards aparecerem direto. */
var _thEntra = { aberta: false, de: 0, vistos: {} };
function thEntradaAbre() { _thEntra = { aberta: true, de: 0, vistos: {} }; }
(function () {
  var raiz = document.querySelector('main'); if (!raiz || !window.MutationObserver) return;
  var calmo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ALVOS = [['#conv-card', 'conv'], ['#fila', 'fila'], ['#projeto-turma', 'projeto'], ['#plano-turma', 'plano']];
  var pendente = false;
  function varre() {
    pendente = false;
    if (!_thEntra.aberta || calmo) return;
    var agora = Date.now(), novos = [];
    ALVOS.forEach(function (x) { var el = document.querySelector(x[0]); if (el && !el.hidden && el.offsetHeight && !_thEntra.vistos[x[1]]) novos.push([el, x[1]]); });
    [].forEach.call(document.querySelectorAll('#alunos > .al'), function (el) { var k = 'al:' + (el.dataset.raf || ''); if (!_thEntra.vistos[k]) novos.push([el, k]); });
    if (!novos.length) return;
    if (!_thEntra.de) _thEntra.de = agora;
    if (agora - _thEntra.de > 2500) { _thEntra.aberta = false; return; }
    novos.forEach(function (n, i) {
      _thEntra.vistos[n[1]] = true;
      if (!n[0].animate) return;
      n[0].animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
        { duration: 320, delay: Math.min(i * 40, 360), easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' });
    });
  }
  new MutationObserver(function () { if (!pendente) { pendente = true; requestAnimationFrame(varre); } })
    .observe(raiz, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
})();
