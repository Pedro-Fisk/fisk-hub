/* ============================================================
   FISK — helpers compartilhados
   Fonte: github.com/Pedro-Fisk/fisk-hub/assets/fisk-shared.js
   Publicado via jsDelivr (tag de versão) e consumido pelas outras
   ferramentas do Hub. Sem dependências externas.
   ============================================================ */

/* ── O BANNER DE NATAL (Pedro, 26/11/2026) ─────────────────────────────────
   De 01 a 25/12 (as mesmas datas da entrada de Natal do Hub, hubNatal no index.js) o .hero de toda página do Hub veste
   a imagem de Natal (assets/natal-hero.jpg, feita pelo Pedro). A classe vai no <html>, que já existe quando este
   arquivo carrega no <head>, para o banner não piscar preto antes. O desenho mora no fisk-shared.css (html.hub-natal).
   Para ver antes da data: ?natal=1 ou #natal=1 no endereço. A data é a do aparelho. */
(function () {
  try {
    var d = new Date(), md = ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    if ((md >= '12-01' && md <= '12-25') || /[?&#]natal=1\b/.test(location.href)) document.documentElement.classList.add('hub-natal');
  } catch (e) {}
})();

/* ── Resposta do servidor que NÃO é JSON ──────────────────────────────────
 * O Apps Script responde uma PÁGINA HTML (<!DOCTYPE …>) toda vez que a
 * execução não chega ao fim por conta dele: tempo estourado, cota do dia,
 * deployment fora do ar, sessão do Google pedindo login. Quem chamava
 * `resp.json()` direto recebia a exceção crua do parser —
 *
 *     Unexpected token '<', "<!DOCTYPE "... is not valid JSON
 *
 * — e ela ia parar na tela do professor, que não tem como saber que aquilo
 * quer dizer "tente de novo em alguns instantes". Aconteceu em 06/08/2026 no
 * Abridor de Planners, ao abrir a turma no card.
 *
 * A ponte no servidor (cardProxy_) já traduz o HTML que vem DO CARD, mas ela
 * não pode traduzir o HTML que o Google gera quando é a execução do próprio
 * Hub que morre — aí não sobra código nosso rodando. Por isso a última
 * defesa mora aqui, no navegador.
 *
 * Uso: fetch(url).then(fiskJson).then(...)
 */
function fiskJson(resp) {
  return resp.text().then(function (txt) {
    var limpo = String(txt || '').replace(/^\uFEFF/, '').trim();
    var inicio = limpo.charAt(0);
    if (inicio === '{' || inicio === '[') {
      try { return JSON.parse(limpo); }
      catch (e) { throw new Error(fiskMsgRespostaEstranha(resp, limpo)); }
    }
    throw new Error(fiskMsgRespostaEstranha(resp, limpo));
  });
}

/* Frase única para o professor, com a pista técnica escondida no fim para
   quem for depurar. Separada do fiskJson porque o fisk-drive.js das outras
   ferramentas usa a mesma frase por outro caminho (POST). */
function fiskMsgRespostaEstranha(resp, corpo) {
  var http = resp && resp.status ? resp.status : 0;
  var ehLogin = /accounts\.google\.com|Fa(ç|c)a login|Sign in/i.test(String(corpo || ''));
  if (ehLogin) {
    return 'O Google pediu login para responder. Abra o Fisk Hub numa aba, entre com a ' +
           'conta da escola e tente de novo.';
  }
  return 'O servidor não respondeu com dados (o Google devolveu uma página de erro' +
         (http ? ', HTTP ' + http : '') + '). Quase sempre é a leitura estourando o ' +
         'tempo do Google: espere alguns instantes e tente de novo. Se insistir, ' +
         'avise o Pedro — pode ser o backend precisando ser publicado de novo.';
}

/* ── PEDIDO COM TEMPO LIMITE (auditoria de 30/10/2026, B9) ────────────────
 * Nenhuma página do Hub tinha teto para um pedido ao Apps Script: um script
 * travado (até 6 min) deixava "Procurando…" girando para sempre. Aqui o
 * pedido ganha um AbortController com 45 s por padrão (o card lento leva até
 * 40 s, fisk-shared.js:283), a resposta passa pelo fiskJson e o tempo
 * estourado vira UM erro reconhecível:
 *
 *     { code: 'timeout', message: 'O servidor demorou mais de 45 s' }
 *
 * Quem chama decide o que fazer com ele (a Minha aula guarda a marca; as
 * telas de documento mostram a causa). O pedido abortado aqui PODE ter chegado
 * ao servidor e ser gravado lá: quem reenvia precisa ser idempotente.
 *
 * Uso:  fiskFetch(url)                      → GET
 *       fiskFetch(url, { action: 'x' })     → POST, corpo em texto puro (sem preflight)
 *       fiskFetch(url, body, { timeoutMs: 25000 })
 * Só acrescenta: fetch + fiskJson continuam valendo onde já estão.
 */
var FISK_FETCH_TIMEOUT_MS = 45000;
function fiskFetch(url, body, opts) {
  opts = opts || {};
  var ms = opts.timeoutMs > 0 ? opts.timeoutMs : FISK_FETCH_TIMEOUT_MS;
  var init = { method: opts.method || (body == null ? 'GET' : 'POST') };
  if (body != null) {
    init.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
  if (ctrl) init.signal = ctrl.signal;
  var estourou = false;
  var timer = setTimeout(function () { estourou = true; if (ctrl) ctrl.abort(); }, ms);
  return fetch(url, init)
    .then(function (r) { clearTimeout(timer); return fiskJson(r); })
    .catch(function (e) {
      clearTimeout(timer);
      if (estourou || (e && e.name === 'AbortError')) {
        var et = new Error('O servidor demorou mais de ' + Math.round(ms / 1000) + ' s');
        et.code = 'timeout';
        throw et;
      }
      throw e;
    });
}
/** O erro veio do tempo limite do fiskFetch? */
function fiskEhTimeout(e) { return !!(e && (e.code === 'timeout' || e.name === 'AbortError')); }

/** Liga um botão de alternar modo escuro/claro, com persistência em localStorage. */
function fiskInitThemeToggle(buttonId, opts) {
  opts = opts || {};
  var storageKey = opts.storageKey || 'fisk_theme';
  var darkClass = opts.darkClass || 'theme-dark';
  var btn = document.getElementById(buttonId);
  if (!btn) return;

  function apply(dark) {
    document.body.classList.toggle(darkClass, dark);
    btn.textContent = dark ? '☀️' : '🌙';
    btn.setAttribute('aria-label', dark ? 'Alternar modo claro' : 'Alternar modo escuro');
    btn.setAttribute('title', dark ? 'Alternar modo claro' : 'Alternar modo escuro');
  }

  var saved = null;
  try { saved = localStorage.getItem(storageKey); } catch (e) {}
  var dark = saved ? saved === 'dark' : !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  apply(dark);

  btn.addEventListener('click', function () {
    var next = !document.body.classList.contains(darkClass);
    apply(next);
    try { localStorage.setItem(storageKey, next ? 'dark' : 'light'); } catch (e) {}
  });
}

/** Liga um botão "Limpar formulário" a um modal de confirmação padrão. */
function fiskInitClearConfirm(opts) {
  opts = opts || {};
  var trigger = document.getElementById(opts.triggerId);
  var modal = document.getElementById(opts.modalId);
  var confirmBtn = document.getElementById(opts.confirmId);
  var cancelBtn = document.getElementById(opts.cancelId);
  if (!trigger || !modal || !confirmBtn || !cancelBtn) return;

  trigger.addEventListener('click', function () { modal.classList.add('open'); });
  cancelBtn.addEventListener('click', function () { modal.classList.remove('open'); });
  modal.addEventListener('click', function (e) {
    if (e.target === modal) modal.classList.remove('open');
  });
  confirmBtn.addEventListener('click', function () {
    modal.classList.remove('open');
    if (typeof opts.onConfirm === 'function') opts.onConfirm();
  });
}

/** Confirma antes de fechar a aba se hasUnsavedChangesFn() retornar true. */
function fiskInitBeforeUnloadGuard(hasUnsavedChangesFn) {
  window.addEventListener('beforeunload', function (e) {
    var dirty = typeof hasUnsavedChangesFn === 'function' ? hasUnsavedChangesFn() : true;
    if (dirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

/* ============================================================
   SALVAR PDF NO DRIVE (pasta da turma / do aluno)
   Faz POST do PDF (base64) para o mesmo App da Web do card (API_URL).
   O Apps Script (ver apps-script/Code.gs, em `salvarPdfNoDrive`) localiza a pasta
   por NOME no drive compartilhado e grava o arquivo; se não achar,
   devolve code:'pasta_nao_encontrada' e o professor é avisado.
   ============================================================ */

/* URL do App da Web do endpoint de salvamento — projeto Apps Script SEPARADO
   "fisk-hub-backend" (script 1AlWF9j-…, o mesmo backend do Portal do Aluno),
   NÃO é o API_URL do card. O handler mora no doPost de lá, em `salvarPdfNoDrive`
   (fonte documentada: apps-script/Code.gs). */
var FISK_SAVE_URL = 'https://script.google.com/macros/s/AKfycbw13tpIVD3Ji9XhWW1VwDSw8qAZOmtMGPV0FI1rlHpEQ7HABumVpi_aMWQXfo7dwkd1/exec';

/** Converte um Uint8Array em base64 (em blocos, evita estourar a pilha). */
function fiskBytesToBase64(bytes) {
  var bin = '', chunk = 0x8000;
  for (var i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

/**
 * Envia um PDF para o App da Web salvar na pasta certa.
 * opts: { endpoint, key, tipo:'turma'|'aluno', escola, professor, turma,
 *         aluno, filename, bytes(Uint8Array) }
 * Resolve com { ok:true, url, pasta }. Rejeita com Error cujo .code pode
 * ser 'pasta_nao_encontrada'.
 */
/* ── A PASTA DO HOMÔNIMO (contrato novo do backend, achado 20 da auditoria de 30/10/2026) ──
 * Quando a pasta do aluno não existe na turma do card, o backend achava UMA pasta com o mesmo nome em qualquer
 * turma/professor da escola e gravava lá só com um aviso: aluno novo sem pasta + homônimo em outra turma = termo,
 * 2nd chance e counseling na pasta do outro. Pelo contrato novo ele responde
 *     { ok:false, cod:'pasta_fora_da_turma', aviso, pastaNome, pastaCaminho }
 * e só grava ali se o pedido voltar com confirmaPasta:true. Aqui o professor vê o caminho e decide num confirm;
 * recusou, o erro sai com code 'pasta_recusada'. Enquanto o backend não mandar esse cod, nada muda. */
function fiskEhPastaFora(j) { return !!(j && j.ok === false && (j.cod || j.code) === 'pasta_fora_da_turma'); }
function fiskConfirmarPastaFora(j, pergunta) {
  var txt = '⚠️ ' + (j.aviso || 'A pasta do aluno não foi encontrada na turma; existe uma com o mesmo nome em outro lugar.') +
    '\n\nPasta: ' + (j.pastaNome || '?') + (j.pastaCaminho ? '\n' + j.pastaCaminho : '') +
    '\n\n' + (pergunta || 'Salvar mesmo assim nessa pasta?');
  return window.confirm(txt);
}
function fiskErroPastaRecusada(j, recusa) {
  var e = new Error(recusa || 'não salvou: pasta do aluno não encontrada na turma');
  e.code = 'pasta_recusada'; e.resposta = j;
  return e;
}
/* fazer(extra) faz o pedido com os campos extra; se a resposta pedir confirmação, pergunta e repete com
   { confirmaPasta: true }. Devolve a resposta final; recusa rejeita com code 'pasta_recusada'. */
function fiskComPastaConfirmada(fazer, pergunta, recusa) {
  return Promise.resolve().then(function () { return fazer({}); }).then(function (j) {
    if (!fiskEhPastaFora(j)) return j;
    if (!fiskConfirmarPastaFora(j, pergunta)) throw fiskErroPastaRecusada(j, recusa);
    return fazer({ confirmaPasta: true });
  });
}

async function fiskSalvarNoDrive(opts) {
  var endpoint = opts.endpoint || FISK_SAVE_URL;
  if (!endpoint) { var ec = new Error('URL de salvamento não configurada (defina FISK_SAVE_URL em fisk-shared.js após publicar o endpoint)'); ec.code = 'sem_endpoint'; throw ec; }
  var payload = {
    fn: 'salvarPdf', key: opts.key, token: opts.token || '', tipo: opts.tipo,
    escola: opts.escola || '', professor: opts.professor || '',
    turma: opts.turma || '', aluno: opts.aluno || '',
    filename: opts.filename || 'documento.pdf', mime: 'application/pdf',
    dados: fiskBytesToBase64(opts.bytes)
  };
  /* Substituição por padrão: usada quando o nome do arquivo muda a cada versão
     (o plano de aula leva a data no nome). Sem isso, o servidor só troca
     arquivos de nome IDÊNTICO e os antigos se acumulam na pasta. */
  if (opts.substituiPrefixo) payload.substituiPrefixo = opts.substituiPrefixo;
  if (opts.substituiSufixo) payload.substituiSufixo = opts.substituiSufixo;
  // corpo como string simples (text/plain) evita preflight CORS no Apps Script; teto de 90 s porque o PDF
  // vai em base64 e o Drive ainda escreve (auditoria de 30/10/2026, B9/M3)
  var j = await fiskFetch(endpoint, JSON.stringify(payload), { timeoutMs: opts.timeoutMs || 90000 });
  /* pasta só achada em outra turma/professor: o professor confirma pelo caminho, ou não salva */
  if (fiskEhPastaFora(j) && !payload.confirmaPasta) {
    if (!fiskConfirmarPastaFora(j)) throw fiskErroPastaRecusada(j);
    payload.confirmaPasta = true;
    j = await fiskFetch(endpoint, JSON.stringify(payload), { timeoutMs: opts.timeoutMs || 90000 });
  }
  if (!j || j.ok !== true) {
    var err = new Error((j && j.erro) || 'falha ao salvar no Drive');
    err.code = (j && j.code) || '';
    throw err;
  }
  return j;
}

/**
 * Liga um botão ao envio para o Drive, com feedback padrão e — o mais
 * importante — NOTIFICA o professor de forma clara quando a pasta não é
 * encontrada (para ele não achar que salvou sem ter salvo).
 * getOpts() deve devolver as opts de fiskSalvarNoDrive (inclui bytes já
 * gerados). Retorna Promise.
 */
async function fiskEnviarParaPasta(buttonEl, getOpts) {
  if (!buttonEl) return;
  var old = buttonEl.textContent;
  buttonEl.disabled = true; buttonEl.textContent = '⏳ Enviando ao Drive…';
  var opts;
  try {
    opts = (typeof getOpts === 'function') ? await getOpts() : getOpts;
    if (!opts) { buttonEl.disabled = false; buttonEl.textContent = old; return; }
    var r = await fiskSalvarNoDrive(opts);
    // mostra ONDE salvou: a pasta é escolhida por aproximação (dia+horário no
    // caso da turma), então o professor tem de conseguir conferir num relance
    buttonEl.textContent = r && r.pasta ? '✓ Salvo em "' + r.pasta + '"' : '✓ Salvo na pasta';
    setTimeout(function () { buttonEl.textContent = old; buttonEl.disabled = false; }, 4000);
    /* Salvou, MAS fora do lugar previsto pelo card (aluno que trocou de turma
       ou de professor e a pasta não acompanhou). O documento chegou ao aluno —
       por isso é aviso e não erro —, e quem organiza as pastas precisa saber. */
    if (r && r.aviso) fiskAvisoDePasta(buttonEl, r.aviso);
    return r;
  } catch (e) {
    buttonEl.textContent = old; buttonEl.disabled = false;
    /* Sem alert (auditoria de 30/10/2026, M3): o pop-up genérico igualava pasta inexistente (secretaria) a
       escrita negada (Pedro), e ao fechá-lo sobrava "não salvou". A causa e a porta ficam na página, ao lado do
       botão, e viajam em e.motivo para a linha de status de quem chamou. */
    e.motivo = fiskMotivoDePasta(e, opts && opts.tipo);
    fiskAvisoDePasta(buttonEl, 'NÃO salvou: ' + e.motivo + '. O PDF continua no botão de baixar.', { tentar: buttonEl });
    throw e;
  }
}

/* A CAUSA DE NÃO TER SALVO, com a porta (quem resolve): pasta inexistente é a secretaria; escrita recusada é o
   Pedro (setupDriveEscrita); tempo estourado é esperar. Serve às linhas de status do 2nd Chance e do Termo. */
function fiskMotivoDePasta(e, tipo) {
  var code = (e && e.code) || '', msg = String((e && e.message) || e || '');
  var quem = tipo === 'turma' ? 'da turma' : 'do aluno';
  if (code === 'pasta_nao_encontrada') return 'pasta ' + quem + ' não encontrada: peça à secretaria para criar';
  if (code === 'pasta_recusada') return 'não salvou: pasta do aluno não encontrada na turma';
  if (code === 'timeout') return 'o servidor demorou (' + msg + '): confira a pasta antes de tentar de novo';
  if (code === 'sem_endpoint') return 'o salvamento no Drive não está configurado: avise o Pedro';
  if (/permiss|autoriza|negad|denied|insufficient|escrita|setupDrive/i.test(msg)) return 'o Drive recusou a escrita: avise o Pedro';
  if (/sess[ãa]o/i.test(msg)) return 'sua sessão expirou: entre de novo no Hub';
  if (/não respondeu com dados|página de erro|pediu login/i.test(msg)) return 'o servidor não respondeu: tente de novo em instantes';
  return msg || 'não salvou';
}

/**
 * Desabilita o botão, troca o conteúdo por um spinner + rótulo enquanto
 * asyncFn roda, e restaura o botão ao final (sucesso ou erro).
 */
async function fiskWithSpinner(buttonEl, asyncFn, opts) {
  opts = opts || {};
  var originalHtml = buttonEl.innerHTML;
  buttonEl.disabled = true;
  buttonEl.innerHTML = '';

  var spinner = document.createElement('span');
  spinner.className = 'spinner';
  buttonEl.appendChild(spinner);

  var label = document.createElement('span');
  label.textContent = opts.label || 'Gerando...';
  buttonEl.appendChild(label);

  try {
    return await asyncFn();
  } finally {
    buttonEl.disabled = false;
    buttonEl.innerHTML = originalHtml;
  }
}

/* ============================================================================
   MENU DO PROFESSOR — mesmo canto, mesma cara, em toda ferramenta.
   Mostra quem está logado e reúne os atalhos e o "Sair". Antes, só a home do
   Hub tinha isso: quem entrava numa ferramenta perdia a identidade de vista e
   não tinha como sair sem voltar.
   Chame fiskInitUserMenu() no fim do script da página (o CSS vem deste kit).
   ============================================================================ */

/* ── O QUE O HUB GUARDOU NO APARELHO SAI JUNTO COM A SESSÃO (auditoria de 30/10/2026, M12) ──
 * O "Sair" apagava só fisk_prof, fisk_actas e fisk_minidash; ficavam no computador da sala as listas de alunos
 * com RAF (cal:turmas:*, th:lista:*), os atendimentos (th:atend:*), o que a Minha aula deixa para o plano de
 * curso (pc:*), o uso (hub:*) e a grade da tutoria (tut:*). Aqui varre tudo isso, no localStorage e no
 * sessionStorage. A fila de marcas não enviadas (th:fila:v1) é a exceção: com itens pendentes ela FICA, porque
 * são presenças que ainda não chegaram ao servidor e vão sozinhas quando a pessoa entrar de novo.
 * Devolve quantas marcas ficaram guardadas. */
var FISK_PREFIXOS_LOCAIS = ['pc:', 'cal:', 'th:', 'hub:', 'tut:', 'fisk_buddy_fab', 'fisk_buddy_mini', 'fisk_buddy_aberto', 'fisk_aniv_lista'];
var FISK_FILA_MARCAS = 'th:fila:v1';
/* A CHAMADA KIDS QUE AINDA NÃO FOI AO CARD (28/12/2026, auditoria): o "Marcar todos" espera até 45 s em
   th:atend:<escola>|<prof>|<turma>|<ano-mês-dia>:pend, e o Sair apagava. Devolve { chave: quantos alunos } das levas de até
   8 dias (a Minha aula reenvia até 7 dias atrás; a mais velha não serve mais e sai). */
function fiskChamadasPendentes() {
  var out = {};
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i), m = /^th:atend:.*\|(\d+)-(\d+)-(\d+):pend$/.exec(k || '');
      if (!m || Date.now() - new Date(+m[1], +m[2] - 1, +m[3]).getTime() > 8 * 864e5) continue;
      var n = 0; try { n = Object.keys(JSON.parse(localStorage.getItem(k) || '{}') || {}).length; } catch (e) {}
      if (n) out[k] = n;
    }
  } catch (e) {}
  return out;
}
function fiskMarcasNaFila() {
  try { var f = JSON.parse(localStorage.getItem(FISK_FILA_MARCAS) || '[]'); return Array.isArray(f) ? f.length : 0; } catch (e) { return 0; }
}
function fiskMarcasPendentes() {
  var c = fiskChamadasPendentes();
  return fiskMarcasNaFila() + Object.keys(c).reduce(function (s, k) { return s + c[k]; }, 0);
}
function fiskLimparAoSair() {
  /* a página aberta manda o que falta enquanto ainda há sessão (assets/turma-de-hoje.js) */
  try { if (typeof window.fiskAntesDeSair === 'function') window.fiskAntesDeSair(); } catch (e) {}
  var pendentes = fiskMarcasPendentes(), naFila = fiskMarcasNaFila(), chamadas = fiskChamadasPendentes();
  ['fisk_prof', 'fisk_actas', 'fisk_minidash', 'fisk_cofre_k'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });   /* a chave ABERTA do cofre sai junto; o cofre trancado fica */
  [localStorage, sessionStorage].forEach(function (st) {
    var tirar = [];
    try {
      for (var i = 0; i < st.length; i++) {
        var k = st.key(i);
        if (!k) continue;
        if (k === FISK_FILA_MARCAS && naFila) continue;
        if (chamadas[k] || chamadas[k + ':pend']) continue;   /* a leva e o "Veio" dela: sem o segundo, a primeira era descartada na volta */
        for (var p = 0; p < FISK_PREFIXOS_LOCAIS.length; p++) if (k.indexOf(FISK_PREFIXOS_LOCAIS[p]) === 0) { tirar.push(k); break; }
      }
      tirar.forEach(function (k) { st.removeItem(k); });
    } catch (e) {}
  });
  return pendentes;
}
/* ══ CACHES COM VALIDADE E DONO (auditoria de 30/10/2026, A4 e A5) ═══════════════════════════════════════════════
 * O Hub abre toda ferramenta em outra aba, e o sessionStorage é por aba: o que uma página guardava ali a próxima
 * refazia. Tudo o que é resposta do servidor que pode ser reaproveitada mora no localStorage, no formato
 * {t, dono, v}: `t` é quando foi guardado, `dono` são os 12 primeiros caracteres do token (outra conta no mesmo
 * aparelho não lê o que não é dela) e `v` é o valor. `fiskCacheLe` devolve null quando venceu ou é de outro dono.
 * As chaves entram em FISK_PREFIXOS_LOCAIS, e o "Sair" apaga. */
function fiskDono() { var s = fiskSessao(); return s && s.token ? String(s.token).slice(0, 12) : ''; }
function fiskCacheLe(chave, maxMs) {
  try {
    var g = JSON.parse(localStorage.getItem(chave) || 'null');
    if (!g || typeof g !== 'object' || !('v' in g) || g.dono !== fiskDono()) return null;
    if (maxMs != null && Date.now() - (g.t || 0) > maxMs) return null;
    return g.v;
  } catch (e) { return null; }
}
function fiskCacheGuarda(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify({ t: Date.now(), dono: fiskDono(), v: valor })); } catch (e) {}   /* sem espaço: só não guarda */
  return valor;
}
function fiskCacheApaga(chave) { try { localStorage.removeItem(chave); } catch (e) {} }
var FISK_CACHE_30MIN = 30 * 60000, FISK_CACHE_DIA = 24 * 3600000;

/* ══ POLLING SÓ NA ABA VISÍVEL (auditoria de 30/10/2026) ════════════════════════════════════════════════════════
 * Troca o setInterval que fala com o backend: a aba escondida não pede nada, e ao voltar a aparecer o próximo
 * pedido sai quando o prazo vencer (na hora, se já venceu). `fn` devolve uma promessa (ou false): rejeitada ou
 * false, o intervalo dobra até `max` (8× por padrão); resolvida, volta ao de sempre. Devolve {parar, agora}. */
function fiskPollVisivel(fn, ms, opts) {
  opts = opts || {};
  var base = ms, atual = ms, max = opts.max || ms * 8, timer = null, ultimo = Date.now(), rodando = false;
  function agenda(d) { clearTimeout(timer); timer = setTimeout(roda, Math.max(0, d)); }
  function roda() {
    timer = null;
    if (document.hidden) return;   /* escondida: dorme; o visibilitychange acorda */
    if (rodando) { agenda(atual); return; }
    var r; rodando = true; ultimo = Date.now();
    try { r = fn(); } catch (e) { r = Promise.reject(e); }
    Promise.resolve(r).then(function (ok) { atual = ok === false ? Math.min(atual * 2, max) : base; }, function () { atual = Math.min(atual * 2, max); })
      .then(function () { rodando = false; if (!document.hidden) agenda(atual); });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { clearTimeout(timer); timer = null; return; }
    if (!timer && !rodando) agenda(atual - (Date.now() - ultimo));
  });
  agenda(atual);
  return { parar: function () { clearTimeout(timer); timer = null; }, agora: function () { agenda(0); } };
}

/* A pergunta do "Sair", com o aviso das marcas guardadas quando há alguma. */
function fiskPerguntaDeSaida() {
  var n = fiskMarcasPendentes();
  return 'Sair da sua conta neste computador?' + (n ? '\n\n⏳ ' + n + ' marca' + (n === 1 ? '' : 's') + ' da aula (presença, bolinha ou anotação) ainda não ' + (n === 1 ? 'chegou' : 'chegaram') + ' ao servidor. ' +
    (n === 1 ? 'Ela fica guardada' : 'Elas ficam guardadas') + ' neste aparelho e ' + (n === 1 ? 'vai sozinha' : 'vão sozinhas') + ' quando você abrir a turma de novo na Minha aula.' : '');
}

/* ── SESSÃO EXIGIDA, SESSÃO VENCIDA: uma rotina para as quatro telas (auditoria de 30/10/2026, M4) ──
 * Termo, 2nd Chance e Minha aula tinham cada uma a sua; o E-counseling montava a cascata, chamava o backend sem
 * sessão e escrevia "sessão expirada" sem link. Dois usos:
 *   fiskExigirSessao(el)        → devolve a sessão; sem ela, escreve "🔒 Entre no Fisk Hub…" com o link e devolve null
 *   fiskExigirSessao(el, msg)   → o servidor recusou a sessão: escreve msg com "Entrar de novo →", apaga a sessão
 *                                 velha (senão o link voltava à home logada e a tela falhava de novo) e avisa a home
 * `el` é a linha de status da página (innerHTML). */
function fiskEhErroDeSessao(e) { return /sess[ãa]o/i.test(String((e && e.message) || e || '')); }
function fiskExigirSessao(el, msg) {
  var s = fiskSessao();
  if (s && s.token && !msg) return s;
  var base = fiskHubBase();
  if (el) {
    el.innerHTML = msg
      ? '⚠️ ' + fiskEsc(msg) + ' <a href="' + base + 'index.html" style="font-weight:800">Entrar de novo →</a>'
      : '🔒 Entre no Fisk Hub para abrir esta ferramenta. <a href="' + base + 'index.html" style="font-weight:800">Entrar →</a>';
    el.hidden = false;
  }
  if (msg) fiskSessaoCai();   /* a sessão e a chave aberta do cofre, juntas */
  return null;
}

/* ═══ AS NOVIDADES DE NOVEMBRO/2026: PARA TODOS OS PROFESSORES A PARTIR DE 18/01/2027 (Pedro, 30/12/2026: "Libera todas as
   novidades no dia 18.01"). Abre sozinho à meia-noite de Brasília; até lá, só a direção vê. A MESMA DATA está na linha de
   pré-pintura das 19 páginas (procure por fk-novo) e no Fisk Talks (assets/projetos/fisk-talks-2027-1.js, mostraDe). Para
   adiar ou antecipar, mude nos três (o teste novidades-18-janeiro confere que são iguais) e rode o bump-version.
   A história: SÓ PARA A DIREÇÃO, ATÉ JANEIRO (Pedro, 28/11/2026: "quero que agora eles continuem
   vendo o portal como sempre foi; só vou publicar essas mudanças para eles em janeiro") ═══
   A classe `fk-novo` no <html> liga o desenho e o comportamento novos (Minha aula, Radar da Turma, Radar do Aluno,
   Corretor MET, Impressões). Quem a põe é a linha de pré-pintura logo depois do <body> de cada uma dessas páginas
   (a direção: master ou "ver como"), para não piscar o desenho novo; o kit repete aqui para o caso de a linha faltar. */
var FISK_NOVIDADES_ABRE = Date.parse('2027-01-18T00:00:00-03:00');
var FISK_NOVIDADES_TODOS = Date.now() >= FISK_NOVIDADES_ABRE;
function fiskNovidades() {
  if (FISK_NOVIDADES_TODOS) return true;
  try { var s = JSON.parse(localStorage.getItem('fisk_prof') || 'null'); return !!(s && (s.master || s.viewingAs)); } catch (e) { return false; }
}
try { if (fiskNovidades()) document.documentElement.classList.add('fk-novo'); } catch (e) {}

/* ═══ O COFRE DO PROFESSOR: O HUB SEM INTERNET (Pedro, 28/11/2026) ═══
   "Às vezes um professor deu aula com o login dele, o próximo vem dar a aula que já tinha guardado no usuário dele, e entre
   as aulas fica sem internet: ele não consegue logar." A resposta, aprovada por ele: cada professor tem um COFRE neste
   computador, trancado com a SENHA dele, e a aula guardada mora lá dentro.
   · No login COM internet, o Hub cria (ou reabre) o cofre: uma chave aleatória K, trancada com uma chave tirada da senha
     (PBKDF2, 200 mil voltas, sal próprio) e guardada embaralhada (AES-GCM) em `fkcofre:<nome>`, junto da sessão dele.
     Enquanto a sessão está aberta, K fica em `fisk_cofre_k` (o Sair apaga).
   · SEM internet, o login confere a senha destrancando o cofre: abriu, é ele (e a sessão volta); não abriu, senha errada.
     Nada sai do computador e nada fica legível para quem não sabe a senha.
   · As aulas guardadas ficam em `fkaula:<nome>:<escola|prof|linha>`, embaralhadas com K, por 7 dias. O Sair de OUTRO
     professor não as apaga (fiskLimparAoSair só leva prefixos de dado aberto; `fk...` não está lá).
   · Senha trocada: o cofre velho não abre com a nova; o login com internet cria outro e as aulas antigas somem.
   · Até janeiro, só a direção tem cofre (fiskNovidades). */
var FK_COFRE_DIAS = 7;
function fkNP(v) { return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
function fkB64(buf) { var u = new Uint8Array(buf), s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
function fkDeB64(t) { return Uint8Array.from(atob(t), function (c) { return c.charCodeAt(0); }); }
function fkCofreDisponivel() { return !!(window.crypto && crypto.subtle && window.TextEncoder); }
function fkChaveDaSenha(senha, sal) {
  return crypto.subtle.importKey('raw', new TextEncoder().encode(String(senha)), 'PBKDF2', false, ['deriveKey']).then(function (b) {
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 200000, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  });
}
function fkTranca(chave, bytes) {
  var iv = crypto.getRandomValues(new Uint8Array(12));
  return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, chave, bytes).then(function (c) { return { i: fkB64(iv), d: fkB64(c) }; });
}
function fkDestranca(chave, pac) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fkDeB64(pac.i) }, chave, fkDeB64(pac.d)); }
function fkChaveK(raw) { return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']); }
function fiskCofreTem(nome) { try { return !!localStorage.getItem('fkcofre:' + fkNP(nome)); } catch (e) { return false; } }
function fiskCofreAlgum() { try { for (var i = 0; i < localStorage.length; i++) if (String(localStorage.key(i)).indexOf('fkcofre:') === 0) return true; } catch (e) {} return false; }
/** login COM internet deu certo: cria o cofre (ou reabre o que já existe com esta senha) e guarda a sessão dentro */
function fiskCofreCria(nome, senha, prof) {
  if (!fkCofreDisponivel() || !nome || !senha || !prof) return Promise.resolve(false);
  var chaveCofre = 'fkcofre:' + fkNP(nome), velho = null;
  try { velho = JSON.parse(localStorage.getItem(chaveCofre) || 'null'); } catch (e) {}
  var reabre = velho ? fkChaveDaSenha(senha, fkDeB64(velho.s)).then(function (kek) { return fkDestranca(kek, velho.w).then(function (raw) { return { kek: kek, raw: new Uint8Array(raw), sal: fkDeB64(velho.s) }; }); }).catch(function () { return null; }) : Promise.resolve(null);
  return reabre.then(function (r) {
    if (r) return r;
    /* cofre novo (ou senha trocada): as aulas trancadas com a chave antiga não abrem mais, saem */
    fiskCofreApagaAulas(nome);
    var sal = crypto.getRandomValues(new Uint8Array(16)), raw = crypto.getRandomValues(new Uint8Array(32));
    return fkChaveDaSenha(senha, sal).then(function (kek) { return { kek: kek, raw: raw, sal: sal, novo: true }; });
  }).then(function (r) {
    return Promise.all([r.novo || !velho ? fkTranca(r.kek, r.raw) : Promise.resolve(velho.w), fkChaveK(r.raw)]).then(function (x) {
      /* SEM O TOKEN (revisão de 29/11/2026): o token da sessão vale dias no servidor e o Sair não o revoga; guardado no
         cofre, ele sobrava no computador, protegido só pela senha. Sem internet não há servidor para usar o token mesmo. */
      var guarda = {}; Object.keys(prof).forEach(function (k) { if (k !== 'token') guarda[k] = prof[k]; });
      return fkTranca(x[1], new TextEncoder().encode(JSON.stringify(guarda))).then(function (pp) {
        localStorage.setItem(chaveCofre, JSON.stringify({ s: fkB64(r.sal), w: x[0], p: pp, t: Date.now() }));
        localStorage.setItem('fisk_cofre_k', fkB64(r.raw));
        return true;
      });
    });
  }).catch(function () { return false; });
}
/** login SEM internet: a senha destranca o cofre; devolve a sessão guardada (ou null, senha errada/sem cofre) */
function fiskCofreEntra(nome, senha) {
  var c = null; try { c = JSON.parse(localStorage.getItem('fkcofre:' + fkNP(nome)) || 'null'); } catch (e) {}
  if (!c || !fkCofreDisponivel()) return Promise.resolve(null);
  return fkChaveDaSenha(senha, fkDeB64(c.s)).then(function (kek) { return fkDestranca(kek, c.w); }).then(function (raw) {
    return fkChaveK(raw).then(function (k) { return fkDestranca(k, c.p); }).then(function (pb) {
      /* a sessão offline leva um token de mentira: quando a internet volta, a primeira conferência no servidor (profCheck) o
         recusa e pede o login de verdade; a fila de cliques guardados fica e sobe depois do login */
      var prof = JSON.parse(new TextDecoder().decode(pb)); delete prof.token; prof.offline = true; prof.token = 'offline';
      localStorage.setItem('fisk_cofre_k', fkB64(raw));
      return prof;
    });
  }).catch(function () { return null; });
}
function fkKSessao() { try { var t = localStorage.getItem('fisk_cofre_k'); return t ? fkChaveK(fkDeB64(t)) : null; } catch (e) { return null; } }
function fkNomeSessao() { var s = fiskSessao(); if (!s) return ''; if (s.master) { try { var a = JSON.parse(localStorage.getItem('fisk_actas') || 'null'); if (a && a.name) return s.name + '>' + a.name; } catch (e) {} } return s.name || ''; }
/** guarda uma aula no cofre de quem está logado (precisa da sessão aberta com o cofre); devolve a data de validade */
function fiskCofreGuardaAula(chave, obj) {
  var kp = fkKSessao(), nome = fkNomeSessao(); if (!kp || !nome) return Promise.reject(new Error('sem cofre'));
  var ate = Date.now() + FK_COFRE_DIAS * 86400000;
  return kp.then(function (k) { return fkTranca(k, new TextEncoder().encode(JSON.stringify(obj))); }).then(function (pac) {
    pac.t = Date.now(); pac.ate = ate; pac.r = obj && obj.rotulo || '';
    localStorage.setItem('fkaula:' + fkNP(nome) + ':' + chave, JSON.stringify(pac));
    return ate;
  });
}
/** as aulas guardadas de quem está logado: { chave: obj }; as vencidas saem */
function fiskCofreAulas() {
  var kp = fkKSessao(), nome = fkNomeSessao(), pre = 'fkaula:' + fkNP(nome) + ':', out = {}, ks = [];
  if (!kp || !nome) return Promise.resolve(out);
  try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(pre) === 0) ks.push(k); } } catch (e) {}
  return kp.then(function (key) {
    return Promise.all(ks.map(function (k) {
      var pac = null; try { pac = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
      if (!pac || (pac.ate && pac.ate < Date.now())) { try { localStorage.removeItem(k); } catch (e) {} return null; }
      return fkDestranca(key, pac).then(function (b) { var o = JSON.parse(new TextDecoder().decode(b)); o._ate = pac.ate; out[k.slice(pre.length)] = o; }).catch(function () {});
    }));
  }).then(function () { return out; }).catch(function () { return out; });
}
function fiskCofreApagaAulas(nome) {
  /* só as desta pessoa: "PEDRO" não apaga as de "PEDRO HENRIQUE" (revisão de 29/11/2026). As chaves são
     fkaula:<NOME>:<turma> e, na direção vendo como alguém, fkaula:<NOME>><OUTRO>:<turma> */
  var pre = 'fkaula:' + fkNP(nome), tirar = [];
  try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && (k.indexOf(pre + ':') === 0 || k.indexOf(pre + '>') === 0)) tirar.push(k); } tirar.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
}
/** A SESSÃO CAIU (revisão de 29/11/2026): sai a sessão E a chave aberta do cofre, juntas, em todo caminho que derruba a
    sessão. Antes só o Sair tirava a chave, e ela sobrava em texto ao lado das aulas trancadas. */
function fiskSessaoCai() {
  ['fisk_prof', 'fisk_actas', 'fisk_cofre_k'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
  try { sessionStorage.setItem('fisk_sessao_caiu', '1'); } catch (e) {}
}
/** o service worker do Hub (sw-hub.js): a home e a Minha aula abrem sem internet. Só para quem tem as novidades/cofre */
function fiskOfflineLiga(paginas) {
  if (!('serviceWorker' in navigator)) return;
  /* só para quem tem as novidades (revisão de 29/11/2026): antes bastava haver um cofre no computador, e o worker passava a
     servir as páginas a todo professor que usasse aquela máquina. Para os outros, um worker que tenha ficado sai. */
  if (!fiskNovidades()) {
    try { navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { var w = r.active || r.waiting || r.installing; if (w && /\/sw-hub\.js/.test(w.scriptURL)) r.unregister(); }); }).catch(function () {}); } catch (e) {}
    return;
  }
  var raiz = (location.pathname.replace(/[^/]*$/, ''));
  navigator.serviceWorker.register(raiz + 'sw-hub.js', { scope: raiz }).then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
    var urls = [location.href].concat((paginas || []).map(function (p) { return new URL(p, location.href).href; }));
    try { performance.getEntriesByType('resource').forEach(function (e) { if (/^https?:/.test(e.name) && !/script\.google/.test(e.name)) urls.push(e.name); }); } catch (e) {}
    if (reg.active) reg.active.postMessage({ tipo: 'guarda', urls: urls });
  }).catch(function () {});
}

/** Sessão do professor gravada pelo login do Hub. */
function fiskSessao() {
  try { return JSON.parse(localStorage.getItem('fisk_prof') || 'null'); } catch (e) { return null; }
}

/* ── O AVATAR COMEMORA (Pedro, 27/10/2026: "leva também para o Hub dos professores") ──────────────────────────────
 * fiskFesta('📚') no momento GRANDE (sobe sempre); fiskFesta('📄', true) no PEQUENO (sobe na 3ª, 6ª, 9ª… do dia, com a
 * fitinha "3 hoje!"). É o mesmo avatar 3D do portal, com a roupa que o professor montou no My Avatar (sem avatar, o Buddy),
 * e a mesma fanfarra curta. O módulo mora no portal (assets/avatar-festa.js) e só baixa na primeira comemoração da
 * visita; a roupa vem da rota avVisual, e a primeira vez espera por ela (até 4 s) para não mostrar o Buddy por engano.
 * Sem sessão do Hub, não faz nada. Quem pediu "menos movimento" no sistema vê o avatar parado.
 * ============================================================================ */
var _fiskFesta = null;
function fiskFesta(selo, pequena) {
  try {
    var s = fiskSessao();
    if (!s || !s.name || !s.token) return;
    if (!_fiskFesta) {
      _fiskFesta = new Promise(function (ok, nao) {
        if (window.FiskAvatarFesta) return ok();
        var sc = document.createElement('script');
        sc.src = 'https://portalfisk.com.br/assets/avatar-festa.js?v=2026-10-27';
        sc.onload = ok; sc.onerror = nao; document.head.appendChild(sc);
      }).then(function () {
        var p = window.FiskAvatarFesta.prepara({ raf: 'PROF:' + s.name, profToken: s.token, endpoint: FISK_HUB_EP,
          appKey: 'fisk_0719bacbecc857f61d1e', base: 'https://portalfisk.com.br/' });
        return Promise.race([p, new Promise(function (ok) { setTimeout(ok, 4000); })]);
      });
      _fiskFesta.catch(function () { _fiskFesta = null; });
    }
    _fiskFesta.then(function () { window.FiskAvatarFesta.viva({ selo: selo || '🏅', pequena: !!pequena }); }).catch(function () {});
  } catch (e) {}
}

/* ── ESPERA COM SINAL DE VIDA ───────────────────────────────────────────────
 * Ler o card leva de 5 a 40 segundos, e a tela parada nesse tempo parece
 * travada — foi a queixa depois que a Visão Geral passou a fazer uma leitura
 * única, sem o "3/11" para mostrar. O texto conta os segundos e muda conforme
 * a espera passa; `escrever` é quem sabe pintar o status daquela página.
 * Devolve a função que encerra: chame-a no sucesso E no erro.
 */
function fiskEsperando(escrever, frases) {
  var t0 = Date.now();
  function pinta() {
    var seg = Math.round((Date.now() - t0) / 1000);
    var i = seg < 8 ? 0 : (seg < 20 ? 1 : 2);
    escrever('🔄 ' + frases[Math.min(i, frases.length - 1)] + (seg >= 3 ? ' (' + seg + 's)' : ''));
  }
  pinta();
  var timer = setInterval(pinta, 1000);
  return function () { clearInterval(timer); };
}

/* O HORÁRIO DA TURMA, lido do título do card (Pedro, 15/09/2026: abrir sozinho a turma da aula de agora).
   Os títulos são escritos à mão e variam: "ADVANCED - 2ª/4ª 17h30 às 18h45", "Básico (+18) - 4ª 18h45/21h15",
   "Teens Connect 2 - Sáb - 10:30 ás 13:00", "Acadêmico Essentials 1- 2/4ª 17h30 as 18h45", "INTER/ADV - 5º 8h30 às 11h",
   "Basic (+18) - Sábado 08h/10h30", "Teens Elementary 2 Acad - 5ª 08h30 às 11". Usado pela Turma de hoje e pelo calendário do professor. Devolve {dias:[0-6], ini, fim} em minutos, ou null. */
function fiskHorarioDaTurma(titulo) {
  var t = String(titulo || '').split(/\n/)[0].replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  var mT = /(\d{1,2})\s*(?:[h:]|hr)\s*(\d{2})?/i.exec(t);
  if (!mT) return null;
  var antes = t.slice(0, mT.index), depois = t.slice(mT.index);
  var PAL = { 'dom': 0, 'seg': 1, 'segunda': 1, 'ter': 2, 'terca': 2, 'qua': 3, 'quarta': 3, 'qui': 4, 'quinta': 4, 'sex': 5, 'sexta': 5, 'sab': 6, 'sabado': 6 };
  var pedacos = antes.split(/\s[-–]\s?|[-–]\s|\s[-–]/).map(function (p) { return p.trim(); }).filter(Boolean);
  var dias = [];
  for (var i = pedacos.length - 1; i >= 0 && !dias.length; i--) {
    var p = pedacos[i].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    (p.match(/[a-z]+/g) || []).forEach(function (w) { if (w in PAL && dias.indexOf(PAL[w]) < 0) dias.push(PAL[w]); });
    if (/[ªº°]|\d[aA]?\s*(\/|e\s)\s*\d/.test(pedacos[i])) (pedacos[i].match(/[2-7](?=\s*(?:[ªº°aA]|\/|e\s|$))/g) || []).forEach(function (d) { var n = (+d) - 1; if (dias.indexOf(n) < 0) dias.push(n); });
  }
  if (!dias.length) return null;
  var horas = [], re = /(\d{1,2})\s*(?:(?:[h:]|hr)\s*(\d{2})?h?|(?=\s*$))/gi, m;
  while ((m = re.exec(depois)) && horas.length < 2) { var h = +m[1], mi = +(m[2] || 0); if (h <= 23 && mi < 60) horas.push(h * 60 + mi); }
  if (!horas.length) return null;
  var ini = horas[0], fim = horas[1] && horas[1] > ini ? horas[1] : ini + (dias.length > 1 ? 75 : 150);
  return { dias: dias.sort(), ini: ini, fim: fim };
}

/* ── A ÚLTIMA TURMA ─────────────────────────────────────────────────────────
 * Toda ferramenta que lê o card começa pela mesma cascata: escola →
 * professor(a) → turma. Quem dá dez aulas repetia as três escolhas a cada
 * troca de ferramenta, e ainda esperava uma leitura do card em cada passo.
 * A escolha fica guardada aqui, COMPARTILHADA entre as ferramentas: sair do
 * planejador e abrir o termo cai na mesma turma, que é o caminho real de uso.
 *
 * Guarda também DE QUEM é a memória: a direção atua como vários professores, e
 * repor a turma de outro seria pior do que não repor nada. E tem prazo — 45
 * dias cobrem o semestre em andamento; passado isso, o card já é outro. */
var FISK_TURMA_CHAVE = 'fisk_ultima_turma';
var FISK_TURMA_VALIDADE_MS = 45 * 24 * 60 * 60 * 1000;

function fiskLembrarTurma(escola, prof, linha, titulo) {
  if (!escola || !prof || linha == null || linha === '') return;
  var s = fiskSessao();
  try {
    localStorage.setItem(FISK_TURMA_CHAVE, JSON.stringify({
      escola: String(escola), prof: String(prof), linha: String(linha),
      titulo: String(titulo || ''), quem: (s && s.name) || '', quando: Date.now()
    }));
  } catch (e) {}
}

/** A última turma, ou null se não houver, se venceu, ou se é de outra pessoa. */
function fiskUltimaTurma() {
  var m = null;
  try { m = JSON.parse(localStorage.getItem(FISK_TURMA_CHAVE) || 'null'); } catch (e) {}
  if (!m || !m.escola || !m.prof) return null;
  if (!m.quando || Date.now() - m.quando > FISK_TURMA_VALIDADE_MS) return null;
  var s = fiskSessao();
  if (m.quem && s && s.name && m.quem !== s.name) return null;
  return m;
}

/**
 * Repõe um degrau da cascata. Chame depois de MONTAR cada select, com o campo
 * correspondente ('escola', 'prof' ou 'linha'): se o valor guardado estiver
 * entre as opções, ele é escolhido e o `change` dispara — é o próprio change
 * que carrega o degrau seguinte, então a cascata se remonta sozinha.
 * Devolve true quando repôs, para a ferramenta poder ajustar o texto da tela.
 */
function fiskReporTurma(sel, campo) {
  var m = fiskUltimaTurma();
  if (!sel || !m || !m[campo]) return false;
  var alvo = String(m[campo]);
  var existe = Array.prototype.some.call(sel.options, function (o) { return String(o.value) === alvo; });
  if (!existe) return false;   // turma que saiu do card, professor que mudou de escola
  sel.value = alvo;
  sel.dispatchEvent(new Event('change'));
  return true;
}

/**
 * Raiz do Fisk Hub a partir de QUALQUER ferramenta. As páginas do próprio
 * repo carregam o kit por caminho relativo ('assets/…'); as de fora (boletim,
 * planner, conversation maker) pegam do CDN. É esse detalhe que diz se os
 * atalhos podem ser relativos ou precisam da URL de produção.
 */
function fiskHubBase() {
  var link = document.querySelector('link[href*="fisk-shared.css"]');
  var href = link ? link.getAttribute('href') || '' : '';
  var externo = /^https?:/i.test(href);
  return externo ? 'https://pedro-fisk.github.io/fisk-hub/' : '';
}

/* ---------- O logo do cabeçalho leva à CASA de quem está logado ----------
 * Um ponto só para todas as páginas que usam o kit: o `.hero-logo` ganha um
 * link em volta. As páginas de fora (boletim, planner, conversation maker)
 * recebem a URL de produção pelo fiskHubBase().
 * A CASA (Pedro, 30/10/2026: "o logo tem que apontar para a home de onde a
 * pessoa pertence"): o professor volta à home do Hub; a DIREÇÃO (acesso master,
 * vinda do Painel da Direção) volta ao Painel da Direção, inclusive da própria
 * home do Hub. O "Ver como professor" é visita, não master: segue como o
 * professor. Os logos escritos à mão (.hub-home, .inicio, .tn-home) seguem a
 * mesma regra. A home chama window.fiskLigaLogo() depois do login. */
(function () {
  var PAINEL_DIRECAO = 'https://portalfisk.com.br/diretor.html';
  function liga() {
    var base = fiskHubBase(), s = fiskSessao(), dir = !!(s && s.master);
    var naHome = !base && /(^|\/)(index\.html)?$/.test(location.pathname);
    var alvo = dir ? PAINEL_DIRECAO : base + 'index.html', rot = dir ? 'Painel da Direção' : 'Fisk Hub';
    var marca = function (a) { a.href = alvo; a.title = rot; a.setAttribute('aria-label', 'Voltar ao ' + rot); };
    var logos = document.querySelectorAll('.hero .hero-logo');
    for (var i = 0; i < logos.length; i++) {
      var img = logos[i], ja = img.closest('a');
      if (ja) { if (ja.classList.contains('hero-home')) { if (naHome && !dir) { ja.parentNode.insertBefore(img, ja); ja.remove(); } else marca(ja); } continue; }
      if (naHome && !dir) continue;   /* na home do Hub, o professor já está em casa */
      var a = document.createElement('a');
      a.className = 'hero-home'; marca(a);
      img.parentNode.insertBefore(a, img);
      a.appendChild(img);
    }
    var maos = document.querySelectorAll('a.hub-home, a.inicio, a.tn-home');
    for (var j = 0; j < maos.length; j++) if (dir) { if (!maos[j].dataset.casaHub) maos[j].dataset.casaHub = maos[j].getAttribute('href'); marca(maos[j]); }
      else if (maos[j].dataset.casaHub) maos[j].setAttribute('href', maos[j].dataset.casaHub);
  }
  window.fiskLigaLogo = liga;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', liga);
  else liga();
})();

var FISK_IDIOMAS = [
  { id: 'pt', rot: 'PT' },
  { id: 'en', rot: 'EN' },
  { id: 'es', rot: 'ES' }
];

/* ---------- Idioma do professor: UMA chave só (09/10/2026) ----------
 * Havia duas: `fisk-lang` (a home, padrão `en`) e `fisk_lang` (este kit,
 * padrão `pt`). Ficou `fisk_lang`, e todo mundo lê e grava por aqui.
 *
 * MIGRAÇÃO: quem tem a chave antiga `fisk-lang` tem o valor dela copiado e a
 * antiga apagada. Ela ganha da nova de propósito: era a da home, ou seja, a
 * língua que o professor de fato via na tela.
 *
 * O PADRÃO VOLTOU A SER `pt` em 31/10/2026 (auditoria de 30/10, tema 8: o login
 * estava em inglês e todas as ferramentas em português). O Hub inteiro fala
 * português; `en` e `es` continuam no seletor do menu, e quem já escolheu
 * mantém a escolha (a chave `fisk_lang` gravada vale antes do padrão). */
var FISK_LANG_PADRAO = 'pt';
function fiskIdiomaValido(l) { return l === 'pt' || l === 'en' || l === 'es'; }

/** Idioma escolhido pelo professor: vale para todas as páginas. */
function fiskIdioma() {
  try {
    var antiga = localStorage.getItem('fisk-lang');
    if (antiga !== null) {
      if (fiskIdiomaValido(antiga)) localStorage.setItem('fisk_lang', antiga);
      localStorage.removeItem('fisk-lang');
    }
    var l = localStorage.getItem('fisk_lang');
    return fiskIdiomaValido(l) ? l : FISK_LANG_PADRAO;
  } catch (e) { return FISK_LANG_PADRAO; }
}

/** Guarda o idioma escolhido. Devolve o que ficou valendo. */
function fiskDefinirIdioma(lang) {
  if (!fiskIdiomaValido(lang)) return fiskIdioma();
  try { localStorage.setItem('fisk_lang', lang); localStorage.removeItem('fisk-lang'); } catch (e) {}
  return lang;
}

/**
 * Monta o menu do professor no cabeçalho.
 * opts.onIdioma(lang) — chamado quando o professor troca de idioma; se a
 * página não passa nada, a escolha é só guardada e vale na próxima que souber
 * traduzir (o idioma é do PROFESSOR, não da página). O seletor aparece em
 * TODA página desde 09/10/2026 (pedido do Pedro: o idioma volta ao menu).
 * opts.onSair() — substitui o "sair" padrão. O Hub usa para tratar o modo
 * visita da direção, que volta ao painel do diretor em vez do login.
 */
function fiskInitUserMenu(opts) {
  opts = opts || {};
  var hero = document.querySelector('.hero');
  var s = fiskSessao();
  if (!hero || !s || !s.name || document.querySelector('.fisk-user')) return null;

  var base = fiskHubBase();
  var primeiro = String(s.fullName || s.name).trim().split(/\s+/)[0];
  var escolas = String(s.escolas || s.escola || '');

  var wrap = document.createElement('div');
  wrap.className = 'fisk-user';

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fisk-user-btn';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Menu de ' + primeiro);
  /* o nome vai num span próprio: no celular ele some e fica só 👤▾ */
  btn.innerHTML = '<span class="fu-ico">👤</span><span class="fu-nome">' + fiskEsc(primeiro) +
    '</span><span class="fu-seta">▾</span>';

  var menu = document.createElement('div');
  menu.className = 'fisk-user-menu';
  menu.setAttribute('role', 'menu');
  menu.innerHTML =
    '<div class="fu-head"><b>' + fiskEsc(s.fullName || s.name) + '</b>' +
      (escolas ? '<span>' + fiskEsc(escolas.split(',').join(' + ')) + '</span>' : '') + '</div>' +
    '<a class="fu-item" href="' + base + 'index.html">🏠 Fisk Hub</a>' +
    '<a class="fu-item" href="' + base + 'visao-geral.html">📊 Radar da Turma</a>' +
    /* O E-COUNSELING DE QUALQUER TELA (Pedro, 20/09/2026). Não é mais um
       atalho para uma página: é a busca pelo nome do aluno aqui dentro, e a
       gaveta abre por cima do que o professor estava fazendo. Vive no menu
       porque o menu é a única coisa que existe nas vinte telas. */
    '<button type="button" class="fu-item fu-csl">💬 E-counseling de um aluno</button>' +
    '<a class="fu-item" href="' + base + 'treinamentos.html">🎓 Treinamentos</a>' +
    /* A GAMIFICAÇÃO DO PROFESSOR NUM LUGAR SÓ (auditoria de 30/10/2026, B6): casa, avatar, personagem, festa e
       aniversário estavam em cinco camadas sem nada que explicasse de onde vinham. O item abre o fiskTrofeus. */
    '<button type="button" class="fu-item fu-trofeus">🎮 Meus troféus e personagens</button>' +
    /* O IDIOMA VOLTOU AO MENU (Pedro, 09/10/2026), em toda página. Onde a
       página sabe traduzir (a home), troca na hora; nas outras a escolha
       fica guardada e vale quando ele voltar à home. */
    '<div class="fu-sep"></div><div class="fu-lang-rot">🌐 Idioma</div>' +
    '<div class="fu-langs" role="group" aria-label="Idioma">' + FISK_IDIOMAS.map(function (l) {
      return '<button type="button" class="fu-lang" data-lang="' + l.id + '">' + l.rot + '</button>';
    }).join('') + '</div>' +
    '<div class="fu-sep"></div>' +
    '<button type="button" class="fu-item fu-sair">🚪 Sair desta conta</button>';

  /* A LUPA NO TOPO (Pedro, 30/11/2026: "um ícone de lupa, talvez uma pílula branca, ao lado do menu do meu nome"): abre a
     mesma busca do Ctrl+K, para quem não sabe do atalho. Só onde a busca existe (fiskNovidades: a direção até janeiro). */
  if (fiskNovidades() && s.token) {
    var lupa = document.createElement('button');
    lupa.type = 'button'; lupa.className = 'fisk-busca-btn';
    lupa.setAttribute('aria-label', 'Buscar aluno, telefone, turma, atividade comunicativa ou ferramenta');
    /* um CAMPO, e não um botãozinho (Pedro, 30/11/2026: "um cilindro maior, para ver que é campo de pesquisa", com o texto em
       itálico cinza; "Pesquisar…", pedido de 30/11/2026). Continua sendo um botão: o clique abre a janela da busca, com o teclado já nela. */
    lupa.innerHTML = '<span aria-hidden="true">🔍</span><span class="fb-rot">Pesquisar…</span><kbd>' + (/Mac|iP(hone|ad)/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K') + '</kbd>';
    lupa.addEventListener('click', function () { if (typeof window.fiskBuscaAbre === 'function') window.fiskBuscaAbre(); });
    wrap.appendChild(lupa); wrap.classList.add('com-busca');
  }
  wrap.appendChild(btn); wrap.appendChild(menu);
  hero.appendChild(wrap);

  function marcarIdioma() {
    var atual = fiskIdioma();
    menu.querySelectorAll('.fu-lang').forEach(function (b) {
      b.classList.toggle('is-on', b.getAttribute('data-lang') === atual);
    });
  }
  marcarIdioma();

  function fechar() { wrap.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    var abrindo = !wrap.classList.contains('is-open');
    wrap.classList.toggle('is-open', abrindo);
    btn.setAttribute('aria-expanded', abrindo ? 'true' : 'false');
  });
  document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) fechar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

  menu.querySelectorAll('.fu-lang').forEach(function (b) {
    b.addEventListener('click', function () {
      var lang = b.getAttribute('data-lang');
      fiskDefinirIdioma(lang);
      marcarIdioma();
      if (typeof opts.onIdioma === 'function') opts.onIdioma(lang);
      fechar();
    });
  });

  menu.querySelector('.fu-csl').addEventListener('click', function () {
    fechar();
    fiskCounselingBusca();
  });
  menu.querySelector('.fu-trofeus').addEventListener('click', function () {
    fechar();
    fiskTrofeus();
  });

  menu.querySelector('.fu-sair').addEventListener('click', function () {
    if (typeof opts.onSair === 'function') { fechar(); opts.onSair(); return; }
    if (!window.confirm(fiskPerguntaDeSaida())) return;
    fiskLimparAoSair();   /* sessão E o que o Hub guardou sobre os alunos neste aparelho */
    location.href = base + 'index.html';
  });

  return wrap;
}

/* ══ MEUS TROFÉUS E PERSONAGENS (auditoria de 30/10/2026, B6) ═══════════════════════════════════════════════════════
 * A gamificação do professor tem cinco camadas, cada uma nascida numa campanha: a casa (Cerimônia de Seleção, 09/2026),
 * o My Avatar (15/10), o personagem do Fisk Worlds, a festa do avatar (27/10) e a semana de aniversário (28/10). Quem
 * entrou depois via a faixa colorida e o item do menu sem saber de onde vieram. Esta tela reúne as cinco, com três
 * linhas por camada e o link para onde cada uma se ganha. Só leitura: nada aqui grava. */
function fiskTrofeus() {
  var s = fiskSessao() || {};
  var base = fiskHubBase();
  var CASAS = { g: 'Grifinória (Gryffindor)', r: 'Corvinal (Ravenclaw)', h: 'Lufa-Lufa (Hufflepuff)', s: 'Sonserina (Slytherin)' };
  var casa = null;
  try {
    var reg = JSON.parse(localStorage.getItem('hw_casa_' + ('PROF:' + String(s.name || '')).replace(/[^A-Za-z0-9]/g, '').toUpperCase()) || 'null');
    if (reg && CASAS[reg.casa]) casa = CASAS[reg.casa];
  } catch (e) {}
  var temDados = !!document.querySelector('.fu-eq');
  var camadas = [
    { ico: '🏰', t: 'Sua casa', casa: true,
      p: ['A Cerimônia de Seleção (campanha de setembro) pôs você numa das quatro casas.',
          'É ela que pinta a faixa preta do topo com as cores e o brasão, em todas as telas do Hub.',
          casa ? 'Você é da casa <b>' + fiskEsc(casa) + '</b>. Para ligar ou desligar as cores: 👤 → 🎨 Cores da minha casa.' : 'Você ainda não fez a Cerimônia, por isso a faixa do topo está preta.'],
      a: { href: base + 'hogwarts.html', rot: casa ? 'Rever a Cerimônia' : 'Fazer a Cerimônia de Seleção' } },
    { ico: '🧑‍🎨', t: 'My Avatar',
      p: ['O boneco 3D que você monta peça por peça, o mesmo motor do My Avatar dos alunos.',
          'Ele aparece nas comemorações do Hub e em datas especiais ganha peças novas (o Halloween, por exemplo).',
          'Sem avatar montado, quem comemora por você é o Buddy.'],
      a: { href: base + 'avatar.html', rot: 'Montar o meu avatar' } },
    { ico: '🧙', t: 'Meu personagem do Fisk Worlds',
      p: ['O Fisk Worlds é o jogo 3D do Portal do Aluno, em inglês e em espanhol.',
          'Seu personagem é como você aparece lá dentro: o corpo é o mesmo para todos, a cor, o chapéu e o que segura são seus.',
          'Para jogar, use a faixa Fisk Worlds da home do Hub.'],
      a: { href: base + 'meu-personagem.html', rot: 'Montar o meu personagem' } },
    { ico: '🎉', t: 'A festa do avatar',
      p: ['Em alguns momentos o seu avatar sobe na tela e comemora com uma fanfarra curta.',
          'Os grandes (um Checking registrado, um documento salvo na pasta) sobem sempre; os pequenos, na 3ª, 6ª, 9ª vez do dia, com a fitinha.',
          'Não se ganha nem se perde: é o Hub reconhecendo o que você acabou de fazer. Quem pediu menos movimento vê o avatar parado.'] },
    { ico: '🎂', t: 'Sua semana de aniversário',
      p: ['Na semana do seu aniversário o Hub inteiro fica em festa: faixa, balões e um confete por dia.',
          'No dia abre a cortina de parabéns em nome da escola, e o avatar comemora ao fechá-la.',
          'Quem decide é a data que você preencheu em 🪪 Meus dados (no menu 👤). Sem data, nada aparece.'],
      a: temDados ? { fn: function () { var b = document.querySelector('.fu-eq'); if (b) b.click(); }, rot: 'Conferir os meus dados' } : { href: base + 'index.html', rot: 'Preencher em Meus dados (na home)' } }
  ];
  var old = document.getElementById('fkTrofeus'); if (old) old.remove();
  if (!document.getElementById('fkTrofeusCss')) {
    var st = document.createElement('style'); st.id = 'fkTrofeusCss';
    st.textContent = '#fkTrofeus{position:fixed;inset:0;z-index:9400;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(12,12,14,.5)}' +
      '#fkTrofeus .tf-cx{background:#fff;color:#1d3349;border-radius:18px;max-width:640px;width:100%;max-height:calc(100vh - 32px);overflow:auto;box-shadow:0 24px 60px rgba(0,0,0,.35);padding:1.1rem 1.2rem 1.2rem;font-size:15px;line-height:1.5}' +
      '#fkTrofeus h2{margin:0 0 .25rem;font-family:var(--font-heading,inherit);font-size:1.25rem;display:flex;align-items:center;gap:.5rem}' +
      '#fkTrofeus .tf-sub{margin:0 0 .8rem;color:#5b6b7b;font-size:.92rem}' +
      '#fkTrofeus .tf-x{margin-left:auto;border:0;background:none;font-size:1.2rem;cursor:pointer;color:inherit;min-width:44px;min-height:44px;border-radius:10px}' +
      '#fkTrofeus .tf-x:hover{background:rgba(0,0,0,.06)}' +
      '#fkTrofeus .tf-it{display:flex;gap:.8rem;padding:.75rem 0;border-top:1px solid #e5e9f0}' +
      '#fkTrofeus .tf-ico{font-size:1.7rem;flex:0 0 2.2rem;text-align:center;line-height:1.2}' +
      '#fkTrofeus .tf-it b.tf-t{display:block;font-size:1rem;margin-bottom:.15rem}' +
      '#fkTrofeus .tf-it p{margin:0 0 .15rem;font-size:.92rem}' +
      '#fkTrofeus .tf-a{display:inline-flex;align-items:center;min-height:44px;margin-top:.2rem;padding:0 .9rem;border-radius:999px;border:1.5px solid #1d3685;color:#1d3685;background:#fff;font:inherit;font-weight:800;font-size:.88rem;text-decoration:none;cursor:pointer}' +
      '#fkTrofeus .tf-a:hover{background:#eef4ff}' +
      '#fkTrofeus .tf-casa{display:inline-block;padding:.1rem .5rem;border-radius:999px;background:#eef4ff;font-weight:800}' +
      'body.theme-dark #fkTrofeus .tf-cx{background:#1c1a1a;color:#f2efef}body.theme-dark #fkTrofeus .tf-sub{color:#b8c0c8}' +
      'body.theme-dark #fkTrofeus .tf-it{border-color:#333}body.theme-dark #fkTrofeus .tf-a{background:#2a2626;color:#dbe6f3;border-color:#5b6b7b}' +
      'body.theme-dark #fkTrofeus .tf-a:hover{background:#3a3535}body.theme-dark #fkTrofeus .tf-x:hover{background:rgba(255,255,255,.08)}';
    document.head.appendChild(st);
  }
  var m = document.createElement('div'); m.id = 'fkTrofeus'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Meus troféus e personagens');
  var html = '<div class="tf-cx"><h2>🎮 Meus troféus e personagens<button type="button" class="tf-x" aria-label="Fechar">✕</button></h2>';   /* o subtítulo saiu (Pedro, 26/11/2026) */
  camadas.forEach(function (c, i) {
    html += '<div class="tf-it"><div class="tf-ico">' + c.ico + '</div><div><b class="tf-t">' + c.t + '</b>' +
      c.p.map(function (l) { return '<p>' + l + '</p>'; }).join('') +
      (c.a ? (c.a.href ? '<a class="tf-a" href="' + c.a.href + '">' + c.a.rot + ' →</a>' : '<button type="button" class="tf-a" data-fn="' + i + '">' + c.a.rot + ' →</button>') : '') +
      '</div></div>';
  });
  m.innerHTML = html + '</div>';
  document.body.appendChild(m);
  var fecha = function () { m.remove(); document.removeEventListener('keydown', esc); };
  var esc = function (e) { if (e.key === 'Escape') fecha(); };
  document.addEventListener('keydown', esc);
  m.addEventListener('click', function (e) { if (e.target === m) fecha(); });
  m.querySelector('.tf-x').addEventListener('click', fecha);
  m.querySelectorAll('button[data-fn]').forEach(function (b) { b.addEventListener('click', function () { var c = camadas[+b.getAttribute('data-fn')]; fecha(); if (c && c.a && c.a.fn) c.a.fn(); }); });
  return m;
}

function fiskEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}


/* ============================================================================
   REGISTRO DE USO DA FERRAMENTA (log do professor, visão da direção)
   Cada página avisa o backend que foi aberta. Vira duas coisas: o retrato da
   sessão atual (_acessos_prof, uma linha por professor) e o histórico que
   alimenta o painel de uso da direção (_uso_ferramentas, uma linha por
   abertura). Silencioso de propósito: se falhar, a ferramenta segue
   funcionando.

   O PULSO mede o tempo logado. Ele só sai quando a aba está VISÍVEL e houve
   atividade de verdade nos últimos FISK_PULSO_OCIO minutos — uma aba
   esquecida aberta a tarde inteira não pode virar "cinco horas de uso", nem
   consumir a cota diária do Apps Script batendo no servidor à toa.
   ============================================================================ */
var FISK_HUB_EP = 'https://script.google.com/macros/s/AKfycbw13tpIVD3Ji9XhWW1VwDSw8qAZOmtMGPV0FI1rlHpEQ7HABumVpi_aMWQXfo7dwkd1/exec';
var FISK_PULSO_MIN = 5;    // de quanto em quanto tempo o pulso sai
var FISK_PULSO_OCIO = 10;  // sem toque nenhum por este tempo, o pulso para

/* UM ID ESTÁVEL POR FERRAMENTA (auditoria de 30/10/2026, B7): o painel de uso da direção agrupa pelo texto, e a
   ferramenta que muda de nome ("Turma de hoje" → "Minha aula") virava duas linhas. O `id` é um slug fixo que não muda
   com o rótulo; o nome continua indo junto, legível. O backend que ainda não conhece o campo ignora e nada quebra.
   A tabela está documentada no CLAUDE.md: id novo entra aqui E lá. */
/* ── O INFORMATIVO DO MÊS (Pedro, 26/11/2026; backend Informativo.js) ──────────────────────────────────────────
   Usado pela página da TV (informativo-tv.html) e pela home, que já baixa o PDF durante a tela de carregamento: quando o
   carrossel abre, o arquivo já está no aparelho. O PDF fica no Cache Storage com a data do envio na chave; a pergunta ao
   servidor é só a data (soInfo), e o arquivo só desce de novo quando a secretaria trocar. */
var FISK_INFV_ESCOLAS = ['Caçapava', 'Taubaté'], FISK_INFV_CACHE = 'fisk-informativo-v1', _fiskInfvVoando = {};
function fiskInfvNP(v) { return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
function fiskInfvNormEscola(e) { var n = fiskInfvNP(e); return FISK_INFV_ESCOLAS.filter(function (x) { return fiskInfvNP(x) === n; })[0] || ''; }
/** A escola pela aula: a turma de agora, senão a próxima de hoje (grade da Minha semana, cal:turmas:<nome>); sem aula,
    a escola do professor se for uma só. Devolve { escola, porque } ou null (duas escolas e nenhuma aula: ele escolhe). */
function fiskInfvEscolaDaAula(s, forcada) {
  if (forcada && fiskInfvNormEscola(forcada)) return { escola: fiskInfvNormEscola(forcada), porque: '' };
  if (!s) return null;
  var nome = s.name || '';
  if (s.master) { try { var a = JSON.parse(localStorage.getItem('fisk_actas') || 'null'); if (a && a.name) nome = a.name; } catch (e) {} }
  var g = null; try { g = JSON.parse(localStorage.getItem('cal:turmas:' + fiskInfvNP(nome)) || 'null'); } catch (e) {}
  var turmas = (g && g.t) || [], d = new Date(), wd = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
  var hoje = turmas.filter(function (t) { return t.h && t.h.dias.indexOf(wd) > -1 && t.h.fim > min; }).sort(function (x, y) { return x.h.ini - y.h.ini; });
  if (hoje[0] && fiskInfvNormEscola(hoje[0].escola)) return { escola: fiskInfvNormEscola(hoje[0].escola), porque: hoje[0].h.ini <= min ? 'pela aula de agora' : 'pela sua próxima aula de hoje' };
  var minhas = String(s.escolas || s.escola || '').split(/[,;]/).map(fiskInfvNormEscola).filter(String);
  return minhas.length === 1 ? { escola: minhas[0], porque: '' } : null;
}
/** O PDF do informativo da escola: { vazio } ou { nome, quando, bytes (Uint8Array) }. Guardado no aparelho por data. */
function fiskInfvObter(escola) {
  if (_fiskInfvVoando[escola]) return _fiskInfvVoando[escola];
  var s = (typeof fiskSessao === 'function' && fiskSessao()) || {}, info;
  var pede = function (so) { return fiskFetch(FISK_HUB_EP, { action: 'informativoLer', token: s.token || '', escola: escola, soInfo: so ? 1 : 0 }, { timeoutMs: 90000 })
    .then(function (j) { if (!j || !j.ok) throw new Error((j && (j.error || j.erro)) || 'não veio'); return j; }); };
  var b64 = function (d) { return Uint8Array.from(atob(d), function (c) { return c.charCodeAt(0); }); };
  var pre = location.origin + '/__informativo/' + encodeURIComponent(fiskInfvNP(escola)) + '/';
  /* SEM INTERNET (Pedro, 27/11/2026): o último informativo guardado desta escola, mesmo sem saber se há um mais novo */
  var guardado = function () {
    return caches.open(FISK_INFV_CACHE).then(function (c) {
      return c.keys().then(function (ks) {
        var meus = ks.filter(function (q) { return q.url.indexOf(pre) === 0; }); if (!meus.length) throw new Error('sem internet e sem informativo guardado');
        var k = meus[meus.length - 1];
        return c.match(k).then(function (r) { return r.arrayBuffer(); }).then(function (ab) { return { ok: true, escola: escola, nome: 'Informativo', quando: k.url.slice(pre.length), bytes: new Uint8Array(ab), offline: true }; });
      });
    });
  };
  var p = !window.caches ? pede(false).then(function (j) { if (!j.vazio) j.bytes = b64(j.dados); return j; }) : pede(true).catch(function (e) { return guardado().then(function (g) { g._ok = true; return g; }, function () { throw e; }); }).then(function (j) {
    if (j._ok) return j;
    info = j; if (j.vazio) return j;
    var k = pre + j.quando;
    return caches.open(FISK_INFV_CACHE).then(function (c) {
      return c.match(k).then(function (r) {
        if (r) return r.arrayBuffer().then(function (ab) { info.bytes = new Uint8Array(ab); return info; });
        return pede(false).then(function (full) {
          info.bytes = b64(full.dados);
          c.keys().then(function (ks) { ks.forEach(function (q) { if (q.url.indexOf(pre) === 0 && q.url !== k) c.delete(q); }); }).catch(function () {});
          return c.put(k, new Response(info.bytes, { headers: { 'Content-Type': 'application/pdf' } })).then(function () { return info; }, function () { return info; });
        });
      });
    }).catch(function () { return pede(false).then(function (full) { info.bytes = b64(full.dados); return info; }); });
  });
  _fiskInfvVoando[escola] = p;
  p.catch(function () { delete _fiskInfvVoando[escola]; });
  return p;
}

var FISK_FERRAMENTAS = {
  'hub-inicio': 'Fisk Hub (início)', 'busca-hub': 'Busca do Hub', 'minha-aula': 'Minha aula', 'radar-turma': 'Radar da Turma', 'radar-aluno': 'Radar do Aluno',
  'centro-estudos': 'Centro de Estudos', 'centro-estudos-frequencia': 'Centro de Estudos: frequência', 'centro-estudos-horarios': 'Centro de Estudos: horários',
  'slide-studio': 'Slide Studio', 'answer-keys': 'Answer Keys', '2nd-chance': '2nd Chance', 'termo-atraso': 'Termo de Atraso', 'buddy': 'Buddy auxiliar', 'buddy-ajustes': 'Ajustes do Buddy',
  'calendario': 'Minha semana', 'counseling': 'E-counseling', 'treinamentos': 'Treinamentos', 'apps': 'Apps', 'avatar': 'My Avatar',
  'personagem': 'Meu personagem', 'personagem-salvou': 'Meu personagem (salvou)', 'hogwarts': 'Cerimônia de Seleção', 'noticias': 'Notícias da turma',
  'plano-curso': 'Plano de curso', 'checking-guia': 'Guia do Checking', 'raf-temporario': 'RAF temporário', 'corretor-met': 'Corretor do MET',
  'central-pedidos': 'Central de Pedidos', 'informativo-tv': 'Informativo na TV', 'boletins': 'Boletins', 'quick-practice': 'Quick Practice', 'treino-met': 'Treino MET', 'treino-siele': 'Treino SIELE',
  'wrapped': 'Fisk Wrapped', 'leitura-turma': 'Leitura da turma'
};
/* O GLOSSÁRIO DO CENTRO DE ESTUDOS (auditoria de 30/10/2026, M8): o mesmo lugar tinha quatro nomes (Centro de Estudos,
   Learning Center, plantão de dúvidas, tutoria). Fica UM nome nos rótulos, Centro de Estudos, e estas três linhas
   aparecem na primeira abertura (uma vez por aparelho, chave fisk_glos_centro) para quem conhecia pelos outros. */
function fiskGlossarioCentro(onde) {
  try { if (localStorage.getItem('fisk_glos_centro') === '1') return null; } catch (e) {}
  if (!onde) return null;
  var box = document.createElement('div');
  box.className = 'fk-glossario';
  box.style.cssText = 'margin:.8rem auto;max-width:860px;padding:.7rem 1rem;border-radius:12px;border:1.5px solid #cddcf5;background:#eef4ff;color:#1f2d57;font-size:.9rem;line-height:1.5;position:relative';
  box.innerHTML = '<b>Centro de Estudos = Learning Center = plantão de dúvidas.</b><br>' +
    'É o mesmo lugar: o horário em que o aluno vem tirar dúvidas com um monitor, fora da aula.<br>' +
    'A Frequência mostra quem veio; os Horários, o quadro; a Minha aula atende quem chega.' +
    '<button type="button" aria-label="Entendi" style="position:absolute;top:.3rem;right:.4rem;border:0;background:none;font-size:1rem;cursor:pointer;color:inherit;min-width:44px;min-height:44px">✕</button>';
  box.querySelector('button').addEventListener('click', function () { box.remove(); try { localStorage.setItem('fisk_glos_centro', '1'); } catch (e) {} });
  if (document.body.classList.contains('theme-dark')) { box.style.background = '#16233a'; box.style.borderColor = '#2e4560'; box.style.color = '#dbe6f3'; }
  onde.insertBefore(box, onde.firstChild);
  return box;
}
function fiskIdDaFerramenta(nome) {
  for (var k in FISK_FERRAMENTAS) if (FISK_FERRAMENTAS[k] === nome) return k;
  return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function fiskRegistrarUso(ferramenta, id) {
  try {
    var s = fiskSessao();
    if (!s || !s.token || !ferramenta) return;
    fetch(FISK_HUB_EP, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'usoFerramenta', token: s.token, ferramenta: ferramenta, id: id || fiskIdDaFerramenta(ferramenta) })
    }).catch(function () {});
    fiskPulso(ferramenta);
  } catch (e) {}
}

/* ============================================================================
   E-COUNSELING — a linha que a ferramenta escreve sozinha (20/09/2026)

   O documento de counseling do aluno vive na pasta dele no Drive, e até aqui
   o professor copiava à mão o que o sistema já sabia: as notas do simulado, o
   termo enviado, a nota lançada. No documento do Nicolas dava para ver três
   simulados do MET digitados um a um.

   Daqui em diante quem escreve é a própria ferramenta, logo depois de fazer o
   que já fazia. Três regras:

   1. É SILENCIOSO E NÃO ATRAPALHA. O termo já foi gerado e registrado no card
      quando esta chamada sai; se ela falhar, o professor não perde nada e não
      leva um susto por causa de um registro secundário. Quem quiser mostrar o
      resultado passa um `aoTerminar`.
   2. A FORMA DO TEXTO É DO SERVIDOR. Aqui só viajam os campos crus
      (`origem` + `campos`); quem monta a linha é o Counseling.js. São cinco
      ferramentas escrevendo no mesmo documento, e cinco formatos diferentes
      seriam cinco dialetos no documento do aluno.
   3. NÃO DUPLICA. O servidor recusa linha idêntica, então clicar duas vezes,
      ou gerar o mesmo termo de novo, não repete o registro.
   ============================================================================ */
function fiskCounseling(opts) {
  try {
    var s = fiskSessao();
    if (!s || !s.token) return Promise.resolve(null);
    if (!opts || !opts.aluno || !opts.escola) return Promise.resolve(null);
    return fiskComPastaConfirmada(function (mais) {
        var corpo = {
          action: 'counselingEscrever', token: s.token,
          escola: opts.escola, professor: opts.professor || '',
          turma: String(opts.turma || '').split('\n')[0],
          aluno: opts.aluno, origem: opts.origem || 'manual', campos: opts.campos || {}
        };
        Object.keys(mais).forEach(function (k) { corpo[k] = mais[k]; });
        return fiskFetch(FISK_HUB_EP, corpo);
      }, 'Registrar mesmo assim no counseling dessa pasta?')
      .catch(function (e) { return (e && e.code === 'pasta_recusada') ? { ok: false, code: 'pasta_recusada', erro: e.message } : null; })
      .then(function (j) { if (typeof opts.aoTerminar === 'function') opts.aoTerminar(j); return j; })
      .catch(function () { return null; });
  } catch (e) { return Promise.resolve(null); }
}

function fiskPulso(ferramenta) {
  if (window.__fiskPulso) return;          // uma página, um pulso
  window.__fiskPulso = true;
  var ultimoToque = Date.now();
  ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { ultimoToque = Date.now(); }, { passive: true });
  });
  fiskPollVisivel(function () {
    try {
      if (Date.now() - ultimoToque > FISK_PULSO_OCIO * 60000) return;
      var s = fiskSessao();
      if (!s || !s.token) return;
      return fetch(FISK_HUB_EP, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'usoPulso', token: s.token, ferramenta: ferramenta || '' })
      });
    } catch (e) {}
  }, FISK_PULSO_MIN * 60000);
}

/**
 * Aviso de pasta fora do lugar, mostrado ao lado do botão que salvou.
 * NÃO usa alert de propósito: o salvamento deu certo, e um pop-up depois do
 * sucesso treina o professor a fechar sem ler. Fica visível na página, some
 * sozinho na próxima tentativa e serve a todas as ferramentas, porque todas
 * salvam por aqui.
 */
function fiskAvisoDePasta(buttonEl, texto, opts) {
  try {
    var id = 'fisk-aviso-pasta';
    var box = document.getElementById(id);
    if (!box) {
      box = document.createElement('div');
      box.id = id;
      box.style.cssText = 'margin-top:.6rem;padding:.6rem .75rem;border-radius:8px;' +
        'border:1px solid #e3c07a;background:#fdf6e6;color:#7a5a12;' +
        'font-size:14px;line-height:1.45;font-weight:600;max-width:52ch';
      (buttonEl.parentNode || document.body).insertBefore(box, buttonEl.nextSibling);
    }
    box.textContent = '⚠️ ' + texto;
    /* a porta (auditoria de 30/10/2026, M3): quando foi erro, um botão para tentar de novo ali mesmo, sem procurar o
       botão original nem recarregar a página; tempo estourado e Drive instável resolvem-se assim na maioria das vezes */
    if (opts && opts.tentar) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = '↻ Tentar de novo';
      b.style.cssText = 'display:inline-block;margin-left:.6rem;min-height:36px;padding:0 .8rem;border-radius:999px;border:1.5px solid #b8890f;background:#fff;color:#6b4d0f;font:inherit;font-weight:800;cursor:pointer';
      b.addEventListener('click', function () { box.hidden = true; opts.tentar.click(); });
      box.appendChild(b);
    }
    box.hidden = false;
  } catch (e) { /* aviso nunca pode derrubar o salvamento */ }
}


/* ============================================================================
   CAMPANHAS DA DIREÇÃO (equipe)

   A direção cria a pergunta no painel dela e ela aparece aqui — sem publicar
   código. Mesmo desenho do pop-up do Portal do Aluno: um botão discreto no
   canto e o card só quando o professor clica. Card fixo empurraria a
   ferramenta para baixo todo dia, e a pergunta é de um minuto.

   O voto vai autenticado pelo token da sessão do Hub. Não há bônus em F$ do
   lado da equipe: carteira é coisa de aluno.
   ============================================================================ */
var FISK_CAMP_CACHE_MS = 30 * 60 * 1000;

function fiskCampanha() {
  var s = fiskSessao();
  if (!s || !s.token || s.viewingAs) return;      // visita da direção não responde pela equipe

  var cache = null;
  try { cache = JSON.parse(localStorage.getItem('fisk_camps_equipe') || 'null'); } catch (e) {}
  if (cache && Date.now() - cache.t < FISK_CAMP_CACHE_MS) return montar(cache.v || []);

  fetch(FISK_HUB_EP, {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'campAtivas', publico: 'equipe' })
  }).then(fiskJson).then(function (j) {
    var lista = (j && j.ok && j.campanhas) ? j.campanhas : [];
    try { localStorage.setItem('fisk_camps_equipe', JSON.stringify({ t: Date.now(), v: lista })); } catch (e) {}
    montar(lista);
  }).catch(function () {});

  function jaRespondeu(c) {
    try { return !!localStorage.getItem('fisk_camp_' + c.id); } catch (e) { return false; }
  }

  function montar(lista) {
    if (!lista.length) return;
    /* mais de uma no ar: a que fecha primeiro, para não perder o prazo */
    var ordenada = lista.slice().sort(function (a, b) {
      return String(a.ate || '9999').localeCompare(String(b.ate || '9999'));
    });
    var c = ordenada.filter(function (x) { return !jaRespondeu(x); })[0] || ordenada[0];

    var estilo = document.createElement('style');
    estilo.textContent =
      '.fk-camp-fab{position:fixed;right:1rem;bottom:1rem;z-index:9990;border:none;border-radius:999px;' +
      'background:#0EA5A0;color:#fff;font:inherit;font-weight:800;font-size:.88rem;padding:.65rem 1.1rem;' +
      'box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}' +
      '.fk-camp-modal{position:fixed;inset:0;z-index:9991;background:rgba(15,12,12,.6);display:flex;' +
      'align-items:center;justify-content:center;padding:1rem}' +
      '.fk-camp-card{position:relative;background:var(--surface,#fff);color:var(--text,#161414);' +
      'border-radius:16px;border-left:5px solid #0EA5A0;padding:1.2rem 1.3rem;max-width:32rem;width:100%;' +
      'box-shadow:0 16px 44px rgba(0,0,0,.32);max-height:85vh;overflow:auto}' +
      '.fk-camp-card h3{font-size:1.05rem;line-height:1.3;margin:0 0 .3rem}' +
      '.fk-camp-card .d{font-size:.88rem;color:var(--text-soft,#6f6a6a);line-height:1.5}' +
      '.fk-camp-opts{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.9rem}' +
      '.fk-camp-opt{border:2px solid var(--border,#ececec);background:var(--surface-2,#f7f6f6);color:inherit;' +
      'border-radius:999px;padding:.5rem .9rem;font:inherit;font-size:.88rem;font-weight:700;cursor:pointer}' +
      '.fk-camp-opt.on{border-color:#0EA5A0;background:rgba(14,165,160,.14)}' +
      '.fk-camp-txt{width:100%;margin-top:.7rem;border:2px solid var(--border,#ececec);border-radius:12px;' +
      'padding:.6rem .8rem;font:inherit;font-size:.9rem;background:var(--surface-2,#f7f6f6);color:inherit}' +
      '.fk-camp-foot{display:flex;justify-content:space-between;align-items:center;gap:.8rem;margin-top:.9rem}' +
      '.fk-camp-ok{background:#0EA5A0;color:#fff;border:none;border-radius:12px;padding:.6rem 1.4rem;' +
      'font:inherit;font-weight:800;cursor:pointer}.fk-camp-ok:disabled{opacity:.45;cursor:not-allowed}' +
      '.fk-camp-x{position:absolute;top:.5rem;right:.7rem;background:none;border:none;font-size:1rem;' +
      'color:var(--text-soft,#6f6a6a);cursor:pointer}';
    document.head.appendChild(estilo);

    var fab = document.createElement('button');
    fab.className = 'fk-camp-fab';
    fab.textContent = jaRespondeu(c) ? '📣 Resposta enviada' : '📣 ' + (c.titulo.length > 34 ? 'Responder à direção' : c.titulo);
    document.body.appendChild(fab);

    var modal = document.createElement('div');
    modal.className = 'fk-camp-modal';
    modal.hidden = true;
    modal.innerHTML = '<div class="fk-camp-card"><button class="fk-camp-x" aria-label="Fechar">✕</button><div class="fk-camp-corpo"></div></div>';
    document.body.appendChild(modal);
    var corpo = modal.querySelector('.fk-camp-corpo');

    function fechar() { modal.hidden = true; }
    fab.addEventListener('click', function () { modal.hidden = false; desenhar(); });
    modal.querySelector('.fk-camp-x').addEventListener('click', fechar);
    modal.addEventListener('click', function (e) { if (e.target === modal) fechar(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });

    var sel = [];
    function desenhar() {
      corpo.innerHTML = '';
      if (jaRespondeu(c)) {
        corpo.innerHTML = '<h3>' + fiskEsc(c.titulo) + '</h3>' +
          '<p class="d" style="margin-top:.5rem">✅ Sua resposta foi registrada. Obrigado!</p>';
        var trocar = document.createElement('button');
        trocar.className = 'fk-camp-opt'; trocar.style.marginTop = '.8rem';
        trocar.textContent = 'Mudar minha resposta';
        trocar.addEventListener('click', function () {
          try { localStorage.removeItem('fisk_camp_' + c.id); } catch (e) {}
          sel = []; desenhar();
        });
        corpo.appendChild(trocar);
        return;
      }
      corpo.innerHTML = '<h3>' + fiskEsc(c.titulo) + '</h3>' +
        (c.texto ? '<div class="d">' + fiskEsc(c.texto) + '</div>' : '');
      var opts = document.createElement('div');
      opts.className = 'fk-camp-opts';
      (c.opcoes || []).forEach(function (o) {
        var b = document.createElement('button');
        b.className = 'fk-camp-opt'; b.type = 'button';
        b.textContent = (o.ic ? o.ic + ' ' : '') + o.t;
        b.addEventListener('click', function () {
          var i = sel.indexOf(o.id);
          if (i >= 0) sel.splice(i, 1);
          else if (sel.length < (c.max || 1)) sel.push(o.id);
          else if ((c.max || 1) === 1) sel = [o.id];      // escolha única troca em vez de travar
          else return;
          pintar();
        });
        opts.appendChild(b);
      });
      corpo.appendChild(opts);
      var txt = null;
      if (c.outro !== false) {
        txt = document.createElement('input');
        txt.className = 'fk-camp-txt'; txt.type = 'text'; txt.maxLength = 300;
        txt.placeholder = 'Quer escrever algo? (opcional)';
        txt.addEventListener('input', pintar);
        corpo.appendChild(txt);
      }
      var foot = document.createElement('div');
      foot.className = 'fk-camp-foot';
      var conta = document.createElement('span');
      conta.className = 'd';
      var ok = document.createElement('button');
      ok.className = 'fk-camp-ok'; ok.type = 'button'; ok.textContent = 'Enviar';
      foot.append(conta, ok); corpo.appendChild(foot);

      function pintar() {
        [].forEach.call(opts.children, function (b, i) {
          b.classList.toggle('on', sel.indexOf((c.opcoes[i] || {}).id) >= 0);
        });
        conta.textContent = (c.opcoes || []).length ? sel.length + '/' + (c.max || 1) : '';
        ok.disabled = !sel.length && !(txt && txt.value.trim());
      }
      pintar();

      ok.addEventListener('click', function () {
        ok.disabled = true; conta.textContent = 'enviando…';
        fetch(FISK_HUB_EP, {
          method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ action: 'campVotar', token: s.token, campanha: c.id,
                                 opcoes: sel, outro: (txt && txt.value.trim()) || '' })
        }).then(fiskJson).then(function (j) {
          if (!j || !j.ok) { ok.disabled = false; conta.textContent = (j && j.error) || 'não deu para enviar'; return; }
          try { localStorage.setItem('fisk_camp_' + c.id, '1'); } catch (e) {}
          fab.textContent = '📣 Resposta enviada';
          desenhar();
        }).catch(function () { ok.disabled = false; conta.textContent = 'erro de conexão'; });
      });
    }
  }
}

/* ⚠️ MEXEU NESTE ARQUIVO? SUBA O `?v=` NAS PÁGINAS.
   Todas as páginas do Hub carregam o kit com `?v=AAAA-MM-DD`. Sem subir esse
   carimbo, o navegador do professor continua servindo a versão em cache e a
   função nova simplesmente não existe lá — sem erro visível, porque quem
   chama testa `typeof` antes. Já aconteceu com o CSS em 03/08/2026:
   regra nova, campo sem formatação, e meia hora procurando no lugar errado.
     grep -l 'fisk-shared.js?v=' *.html   → todas devem ter a MESMA data. */

/* ═══════════════════════════════════════════════════════════════════════════
   PONTE NOME → RAF (+ atividade no portal)
   ═══════════════════════════════════════════════════════════════════════════
 * O card NÃO conhece RAF: ele guarda nome, atraso, faltas e notas. Quem tem
 * a correspondência é a matrícula do backend. Sem essa ponte, nenhuma
 * ferramenta que lista alunos consegue mandar o professor para o Acompanhamento do Aluno —
 * que era exatamente o caso do Planejador, do Termo e do 2nd Chance: três
 * telas cheias de nomes e nenhuma saída.
 *
 * Fica AQUI, no kit, e não copiada em cada ferramenta: são três consumidores
 * com a mesma necessidade, e três cópias divergem — a primeira que alguém
 * corrigir deixa as outras duas para trás.
 *
 * De brinde vem a ATIVIDADE de cada aluno (última atividade concluída e
 * quantas nos últimos 7 dias), que é o mesmo `acessosProf` já usado pela
 * Visão Geral. Uma chamada serve às duas coisas.
 */
var _fiskAlunos = null;          // promessa, para várias chamadas não repetirem o pedido

function fiskChaveAluno(nome) {
  return String(nome || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ').trim();
}

/**
 * Carrega os alunos do professor logado (ou do escolhido no "ver como
 * professor") e devolve um índice por nome normalizado.
 * Falha de rede devolve índice VAZIO em vez de estourar: o nome fica em
 * texto puro e a ferramenta continua funcionando — a ponte é um bônus, não
 * um requisito para gerar documento.
 */
function fiskAlunosDoProf() {
  if (_fiskAlunos) return _fiskAlunos;
  var s = fiskSessao();
  if (!s || !s.token) return (_fiskAlunos = Promise.resolve({}));
  var prof = '';
  try { prof = (JSON.parse(localStorage.getItem('fisk_actas') || 'null') || {}).name || ''; } catch (e) {}
  _fiskAlunos = fetch(FISK_HUB_EP, {
    method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'acessosProf', token: s.token, prof: prof })
  }).then(fiskJson).then(function (res) {
    var idx = {};
    if (res && res.ok) {
      (res.acessos || []).forEach(function (a) {
        if (a && a.name && a.raf) idx[fiskChaveAluno(a.name)] = a;
      });
    }
    return idx;
  }).catch(function () { return {}; });
  return _fiskAlunos;
}

/* ═══ "ESTA PESSOA DA GRADE É QUEM ESTÁ LOGADO?" (auditoria de 30/10/2026, M15) ═══════════════════════════════════
 * A Minha aula, a Minha semana e os Horários do Centro de Estudos tinham cada um a sua régua para dizer se o nome
 * escrito na grade de monitores ("Prof. Nicole", "Teacher Carlos", "Nicole") é o professor da sessão ("NICOLE",
 * "CARLOS ALBERTO DA SILVA"). Três cópias discordavam sobre quais plantões eram dele. Fica UMA:
 *   fiskMesmaPessoa(nomeDaGrade, nomeDaSessao) → true quando é a mesma pessoa.
 * Regras: sem acento, sem "Prof./Professora/Teacher", maiúsculas; iguais, ou um começa com o outro mais espaço, ou
 * a grade traz só o primeiro nome e ele bate com o primeiro da sessão. */
function fiskNormPessoa(v) { return String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase(); }
function fiskMesmaPessoa(nomeDaGrade, nomeDaSessao) {
  var t = fiskNormPessoa(nomeDaGrade).replace(/^(PROF(A|ESSORA?)?\.?\s+|TEACHER\s+)/, ''), p = fiskNormPessoa(nomeDaSessao);
  if (!t || !p) return false;
  if (t === p || p.indexOf(t + ' ') === 0 || t.indexOf(p + ' ') === 0) return true;
  return t.indexOf(' ') < 0 && p.split(' ')[0] === t;
}

/* ═══ A IDENTIDADE DO ALUNO VAI NO FRAGMENTO (auditoria de 30/10/2026, B1) ═══════════════════════════════════════
 * `counseling.html?aluno=NOME` e `aluno.html?raf=1234` deixavam o nome e o RAF no histórico e no Referer. Desde
 * 31/10/2026 os links do Hub levam `#aluno=` e `#raf=` (o que o Portal do Aluno já faz, identidade-no-fragmento), e o
 * fragmento é apagado da barra depois de lido, como o `#dirtok=` do Painel. A QUERY CONTINUA ACEITA por um tempo:
 * links antigos (favoritos, o Painel da Direção que monta `aluno.html?raf=…#dirtok=`) seguem abrindo.
 *   fiskParamUrl('raf') → o valor, do fragmento ou da query, ou ''. */
function fiskParamUrl(nome, opts) {
  var v = '';
  try {
    var m = new RegExp('[#&]' + nome + '=([^&]*)').exec(location.hash || '');
    if (m) v = decodeURIComponent(m[1].replace(/\+/g, ' '));
    else v = new URLSearchParams(location.search).get(nome) || '';
    if (m && !(opts && opts.manter)) {
      var resto = (location.hash || '').replace(/^#/, '').split('&').filter(function (p) { return p && p.indexOf(nome + '=') !== 0; }).join('&');
      history.replaceState(null, '', location.pathname + location.search + (resto ? '#' + resto : ''));
    }
  } catch (e) {}
  return v;
}

/** URL do Radar de um aluno, ou '' se ainda não sabemos o RAF dele. */
function fiskLinkDossie(idx, nome) {
  var a = idx && idx[fiskChaveAluno(nome)];
  return a ? (fiskHubBase() + 'aluno.html#raf=' + encodeURIComponent(a.raf)) : '';
}

/** Rótulo curto do estudo em casa, para as telas que listam alunos. */
function fiskEstudoEmCasa(idx, nome) {
  var a = idx && idx[fiskChaveAluno(nome)];
  if (!a) return null;
  var ua = a.ultimaAtividade || null;
  var dias = ua ? Math.floor((Date.now() - ua) / 86400000) : null;
  return {
    raf: a.raf,
    fez: !!a.totalAtividades,
    entrou: !!a.last,
    dias: dias,
    naSemana: a.atividade7d || 0,
    /* 'sumido' é o caso que interessa ao professor: o aluno que está
       atrasado E não faz nada em casa. Quem está atrasado mas estudando
       precisa de tempo, não de cobrança — são situações diferentes. */
    estado: !a.totalAtividades ? (a.last ? 'nada' : 'nunca')
          : (dias != null && dias <= 7 ? 'ativo' : 'sumido')
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   PAINEL LATERAL DO ACOMPANHAMENTO DO ALUNO
   ═══════════════════════════════════════════════════════════════════════════
 * POR QUE (04/08/2026, pedido do Pedro): o professor está olhando a turma
 * inteira, clica num aluno e PERDE a lista — a página do acompanhamento
 * substitui a que ele estava lendo, e voltar significa recarregar tudo. Como
 * o uso real é comparar vários alunos em sequência, isso cobra o preço da
 * navegação a cada nome. Agora o acompanhamento abre numa gaveta à direita e
 * a lista continua ali, atrás.
 *
 * POR QUE UM IFRAME, e não a tela redesenhada dentro de cada página: o
 * conteúdo do acompanhamento tem ~400 linhas de renderização (atividades,
 * tentativas, tópicos, notas, KPIs). Reescrevê-lo como componente para cinco
 * páginas criaria a quinta cópia de uma tela que muda toda semana. Com o
 * iframe existe UMA implementação — a própria `aluno.html`, no modo
 * `embed=1` —, e ela continua servindo de página cheia para quem chega por
 * link. Mesma origem, então a sessão do localStorage vale lá dentro sem
 * precisar passar token pela URL.
 *
 * O QUE ISTO CUSTA: uma carga de página por aluno aberto. É aceitável porque
 * o backend do acompanhamento já não tem cache de propósito (o caso de uso é
 * "ele acabou de fazer?"), então a consulta aconteceria de qualquer jeito.
 */
/* A MECÂNICA DA GAVETA, sem saber o que vai dentro (20/09/2026).
 * Nasceu no Acompanhamento e foi extraída quando o E-counseling passou a
 * abrir do mesmo jeito: o fundo, o painel que desliza, o Esc, o clique fora e
 * o "zerar o src ao fechar" são os mesmos nos dois, e mantê-los em duas
 * cópias garantiria que um dia só um deles ganhasse a próxima correção. */
function fiskGaveta_(cfg) {
  var g = document.getElementById(cfg.id);
  if (!g) {
    g = document.createElement('div');
    g.id = cfg.id;
    g.className = 'fk-gaveta';
    g.innerHTML =
      '<div class="fk-acomp-fundo"></div>' +
      '<aside class="fk-acomp-painel" role="dialog" aria-label="' + cfg.rotulo + '">' +
        '<div class="fk-acomp-topo">' +
          '<b class="fk-gaveta-nome">' + cfg.rotulo + '</b>' +
          '<span style="flex:1"></span>' +
          '<a class="fk-acomp-abrir fk-gaveta-full" target="_blank" rel="noopener" ' +
             'title="Abrir em página inteira">⤢</a>' +
          '<button type="button" class="fk-acomp-x" aria-label="Fechar">✕</button>' +
        '</div>' +
        '<iframe class="fk-gaveta-frame" title="' + cfg.rotulo + '"></iframe>' +
      '</aside>';
    document.body.appendChild(g);
    var fecha = function () {
      g.classList.remove('on');
      document.body.classList.remove('fk-acomp-aberto');
      /* zera o src ao fechar: sem isso o próximo aluno aparece por um instante
         com os dados do anterior, que é o erro que mais confunde numa tela de
         conferência. */
      setTimeout(function () {
        if (!g.classList.contains('on')) g.querySelector('.fk-gaveta-frame').src = 'about:blank';
      }, 250);
    };
    g.querySelector('.fk-acomp-fundo').addEventListener('click', fecha);
    g.querySelector('.fk-acomp-x').addEventListener('click', fecha);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && g.classList.contains('on')) fecha();
    });
  }
  var fr = g.querySelector('.fk-gaveta-frame');
  /* a identidade vai no fragmento (B1): trocar só o #raf= num iframe NÃO recarrega a página de dentro, então, se o
     que mudou foi só o fragmento, o iframe é recarregado à mão; de about:blank (o fechar zera) carrega normal */
  var antes = String(fr.getAttribute('src') || '').split('#')[0], depois = String(cfg.url).split('#')[0];
  fr.src = cfg.url;
  if (antes && antes === depois) { try { fr.contentWindow.location.reload(); } catch (e) { fr.src = 'about:blank'; setTimeout(function () { fr.src = cfg.url; }, 0); } }
  g.querySelector('.fk-gaveta-full').href = cfg.urlCheia || cfg.url;
  g.querySelector('.fk-gaveta-nome').textContent = cfg.titulo || cfg.rotulo;
  g.classList.add('on');
  document.body.classList.add('fk-acomp-aberto');
  return g;
}

/* ═══════════════════════════════════════════════════════════════════════════
   O E-COUNSELING ONDE O PROFESSOR JÁ ESTÁ (Pedro, 20/09/2026)
   ═══════════════════════════════════════════════════════════════════════════
 * Uma tela dedicada de counseling é quase o mesmo esforço que abrir o Doc no
 * Drive: nos dois casos o professor larga o que estava fazendo, procura o
 * aluno de novo e volta. O valor está em registrar DE ONDE ELE JÁ ESTÁ — da
 * Minha aula, do Planejador, da lista da turma.
 *
 * É a mesma `counseling.html`, em `embed=1`: uma implementação só, que
 * continua servindo de página cheia para quem chega por link. Mesma origem,
 * então a sessão do localStorage vale lá dentro sem token na URL.
 *
 * ctx: { escola, professor, turma, aluno }
 */
/* ══ DOCUMENTOS EM LOTE (27/10/2026, pedido do Pedro: "que dentro de cada página da ferramenta ele pudesse ter a
 * opção de criar em lote") ══════════════════════════════════════════════════════════════════════════════════════
 * O motor é um só e mora aqui; cada ferramenta (Termo de atraso, 2nd Chance) diz só COMO gerar o PDF de um aluno e
 * COMO salvá-lo. A lista nasce com os sinalizados já marcados, o lote anda um aluno por vez (o Apps Script tem trava
 * e fila; dez alunos em paralelo virariam erro) e cada aluno ganha a linha de resultado dele: um erro não para o resto.
 * No fim, um PDF só com todos, para imprimir de uma vez.
 *   cfg = { alunos: [{ id, nome, detalhe, marcado }], doc: 'termo' (o nome no botão), plural: 'termos',
 *           gerar: async function (id) -> { bytes, filename },
 *           salvar: async function (id, pdf) -> { linhas: ['📁 …', '📇 …'], falhou: bool },
 *           arquivoJunto: 'termos.pdf', antes: function () -> texto de erro ou '' (validação da tela) } */
function fiskLote(caixa, cfg) {
  if (!caixa || !cfg) return;
  var e = fiskEsc, rodando = false, gerados = [];
  caixa.innerHTML =
    '<div class="fl-barra"><b class="fl-n"></b><span class="fl-sp"></span>' +
    '<button type="button" class="fl-mini" data-fl="todos">Marcar todos</button><button type="button" class="fl-mini" data-fl="nenhum">Desmarcar</button></div>' +
    '<div class="fl-lista">' + cfg.alunos.map(function (a, i) {
      return '<label class="fl-al"><input type="checkbox" data-i="' + i + '"' + (a.marcado ? ' checked' : '') + '>' +
        '<span class="fl-nm">' + e(a.nome) + '</span><span class="fl-det">' + e(a.detalhe || '') + '</span><span class="fl-res" id="flr' + i + '"></span></label>';
    }).join('') + '</div>' +
    '<div class="fl-acoes"><button type="button" class="btn-generate fl-ir"></button><button type="button" class="btn-sec fl-junto" hidden>⬇ Baixar todos num PDF só (para imprimir)</button></div>' +
    '<p class="fl-st"></p>';
  if (!document.getElementById('fl-css')) {
    var st = document.createElement('style'); st.id = 'fl-css';
    st.textContent = '.fl-barra{display:flex;align-items:center;gap:.5rem;margin:.2rem 0 .5rem}.fl-sp{flex:1}' +
      '.fl-mini{font:inherit;font-size:.78rem;font-weight:700;border:1px solid var(--blue-bd,#9db6cb);background:var(--white,#fff);color:inherit;border-radius:99px;padding:.25rem .7rem;cursor:pointer}' +
      '.fl-lista{border:1px solid var(--surface-border-color,#dfe6ef);border-radius:12px;overflow:hidden}' +
      '.fl-al{display:flex;align-items:center;gap:.6rem;padding:.6rem .8rem;border-bottom:1px solid var(--surface-border-color,#dfe6ef);cursor:pointer;flex-wrap:wrap}' +
      '.fl-al:last-child{border-bottom:0}.fl-al input{width:18px;height:18px;flex:none}.fl-nm{font-weight:700}' +
      '.fl-det{font-size:.8rem;color:var(--gray)}.fl-res{margin-left:auto;font-size:.8rem;font-weight:700}' +
      '.fl-res.ok{color:#1e8f4e}.fl-res.err{color:#b8860b}.fl-res.vai{color:var(--gray)}' +
      '.fl-acoes{display:flex;gap:.6rem;flex-wrap:wrap;margin-top:.8rem}.fl-st{font-size:.86rem;font-weight:700;margin:.5rem 0 0}' +
      '@media (max-width:560px){.fl-res{margin-left:1.6rem;width:100%}}';
    document.head.appendChild(st);
  }
  var ir = caixa.querySelector('.fl-ir'), junto = caixa.querySelector('.fl-junto'), stx = caixa.querySelector('.fl-st');
  function marcados() { return Array.prototype.filter.call(caixa.querySelectorAll('.fl-lista input'), function (c) { return c.checked; }).map(function (c) { return +c.dataset.i; }); }
  function conta() {
    var n = marcados().length;
    caixa.querySelector('.fl-n').textContent = n + ' de ' + cfg.alunos.length + ' marcados';
    ir.textContent = '📦 Gerar ' + n + ' ' + (n === 1 ? cfg.doc : cfg.plural) + ' e salvar';
    ir.disabled = rodando || !n;
  }
  caixa.addEventListener('change', conta);
  caixa.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-fl]'); if (!b || rodando) return;
    caixa.querySelectorAll('.fl-lista input').forEach(function (c) { c.checked = b.dataset.fl === 'todos'; }); conta();
  });
  ir.addEventListener('click', async function () {
    var lista = marcados(); if (!lista.length || rodando) return;
    var erro = cfg.antes ? cfg.antes() : ''; if (erro) { alert(erro); return; }
    if (!confirm('Gerar ' + lista.length + ' ' + (lista.length === 1 ? cfg.doc : cfg.plural) + ' e salvar cada um na pasta do aluno, no card e no E-counseling?')) return;
    rodando = true; gerados = []; junto.hidden = true; conta();
    caixa.querySelectorAll('.fl-lista input').forEach(function (c) { c.disabled = true; });
    var ok = 0, comAviso = 0;
    for (var k = 0; k < lista.length; k++) {
      var i = lista[k], a = cfg.alunos[i], res = document.getElementById('flr' + i);
      stx.textContent = '⏳ ' + (k + 1) + ' de ' + lista.length + ': ' + a.nome;
      res.className = 'fl-res vai'; res.textContent = '⏳ gerando…';
      try {
        var pdf = await cfg.gerar(a.id);
        gerados.push(pdf);
        res.textContent = '⏳ salvando…';
        var r = await cfg.salvar(a.id, pdf);
        res.className = 'fl-res ' + (r && r.falhou ? 'err' : 'ok');
        res.textContent = (r && r.linhas || ['✓']).join('  ·  ');
        if (r && r.falhou) comAviso++; else ok++;
      } catch (err) {
        res.className = 'fl-res err'; res.textContent = '⚠️ ' + ((err && err.message) || 'não gerou'); comAviso++;
      }
    }
    rodando = false;
    caixa.querySelectorAll('.fl-lista input').forEach(function (c) { c.disabled = false; });
    if (ok && !comAviso) fiskFesta('📚', ok < 3);   /* lote inteiro sem aviso: o avatar comemora (grande a partir de 3 alunos) */
    stx.textContent = '✓ Pronto: ' + ok + ' completo' + (ok === 1 ? '' : 's') + (comAviso ? ', ' + comAviso + ' com aviso (veja a linha do aluno)' : '') + '.';
    junto.hidden = !gerados.length; conta();
  });
  junto.addEventListener('click', async function () {
    if (!gerados.length || typeof PDFLib === 'undefined') return;
    var doc = await PDFLib.PDFDocument.create();
    for (var i = 0; i < gerados.length; i++) {
      var src = await PDFLib.PDFDocument.load(gerados[i].bytes);
      (await doc.copyPages(src, src.getPageIndices())).forEach(function (pg) { doc.addPage(pg); });
    }
    var url = URL.createObjectURL(new Blob([await doc.save()], { type: 'application/pdf' }));
    var l = document.createElement('a'); l.href = url; l.download = cfg.arquivoJunto || 'documentos.pdf'; document.body.appendChild(l); l.click();
    setTimeout(function () { URL.revokeObjectURL(url); l.remove(); }, 2000);
  });
  conta();
}

/* O DOCUMENTO DO COUNSELING DIRETO NO DOCS (Pedro, 26/10/2026, sobre a Minha semana: "que esse fosse o próprio botão
 * do counseling, sem passar pela ferramenta dentro do portal e sem passar pela pasta do aluno"). A aba nova abre NO
 * TOQUE (aberta depois da resposta, o navegador a bloquearia como pop-up) com "Abrindo…", e vai para o Google Docs
 * quando o servidor devolve o endereço (counselingLer, que acha a pasta do aluno e o documento dentro dela). Aluno
 * ainda sem documento, ou pasta não achada: a mesma aba cai na ferramenta do counseling, que sabe criar e explicar. */
function fiskCounselingAbrirDoc(ctx) {
  if (!ctx || !ctx.aluno) return;
  var s = fiskSessao() || {};
  var turma = String(ctx.turma || '').split('\n')[0];
  var ferramenta = fiskHubBase() + 'counseling.html?escola=' + encodeURIComponent(ctx.escola || '') + '&prof=' + encodeURIComponent(ctx.professor || '') +
    '&turma=' + encodeURIComponent(turma) + (ctx.estagio ? '&estagio=' + encodeURIComponent(ctx.estagio) : '') + '#aluno=' + encodeURIComponent(ctx.aluno);   /* o nome no fragmento (B1) */
  var w = window.open('', '_blank');
  if (!w) { location.href = ferramenta; return; }   /* pop-up bloqueado: abre na própria aba */
  try {
    w.document.write('<!doctype html><meta charset="utf-8"><title>E-counseling</title><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;color:#223e5a;background:#f4f6fb">' +
      '<p style="font-size:1.05rem;text-align:center;padding:16px">💬 Abrindo o counseling de <b>' + fiskEsc(ctx.aluno) + '</b>…<br><small style="color:#6b7a8c">procurando o documento na pasta do aluno</small></p></body>');
    w.document.close();
  } catch (e) {}
  fiskComPastaConfirmada(function (mais) {
      var corpo = { action: 'counselingLer', token: s.token || '', escola: ctx.escola || '', professor: ctx.professor || '', turma: turma, aluno: ctx.aluno };
      Object.keys(mais).forEach(function (k) { corpo[k] = mais[k]; });
      return fiskFetch(FISK_HUB_EP, corpo);
    }, 'Abrir mesmo assim o documento dessa pasta?')
    .then(function (j) { w.location.href = (j && j.ok && j.docUrl) ? j.docUrl : ferramenta; })
    .catch(function () { w.location.href = ferramenta; });
}

function fiskCounselingGaveta(ctx) {
  if (!ctx || !ctx.aluno) return;
  var q = 'embed=1' +
    '&escola=' + encodeURIComponent(ctx.escola || '') +
    '&prof=' + encodeURIComponent(ctx.professor || '') +
    '&turma=' + encodeURIComponent(String(ctx.turma || '').split('\n')[0]) +
    (ctx.estagio ? '&estagio=' + encodeURIComponent(ctx.estagio) : '') +
    (ctx.texto ? '&texto=' + encodeURIComponent(ctx.texto) : '');
  var frag = '#aluno=' + encodeURIComponent(ctx.aluno);   /* o nome no fragmento (B1) */
  var base = fiskHubBase() + 'counseling.html?';
  return fiskGaveta_({
    id: 'fiskCounselingGaveta', rotulo: 'E-counseling',
    titulo: '💬 ' + ctx.aluno,
    url: base + q + frag,
    urlCheia: base + q.replace('embed=1&', '') + frag
  });
}

/* A BUSCA QUE ABRE O COUNSELING, de qualquer tela do Hub (20/09/2026).
 *
 * Um campo, os alunos do professor logado e um clique. A lista vem do
 * `fiskAlunosDoProf`, que a própria página já costuma ter carregado para a
 * ponte nome→RAF, então digitar não custa ida à rede.
 *
 * ⚠️ A UNIDADE NÃO VIAJA daqui: a lista de acessos traz nome, turma e livro,
 * mas não a escola. Quem resolve isso é o servidor, que procura nas duas e
 * recusa quando o nome aparece nas duas (homônimo em unidades diferentes
 * existe, e escrever no documento errado é pior do que pedir a escola).
 */
function fiskCounselingBusca() {
  var cx = document.getElementById('fiskCslBusca');
  if (!cx) {
    cx = document.createElement('div');
    cx.id = 'fiskCslBusca';
    cx.className = 'fk-busca';
    cx.innerHTML =
      '<div class="fk-busca-fundo"></div>' +
      '<div class="fk-busca-cx" role="dialog" aria-label="Abrir o E-counseling de um aluno">' +
        '<label for="fkCslQ">💬 E-counseling · qual aluno?</label>' +
        '<input id="fkCslQ" type="search" autocomplete="off" placeholder="Nome ou RAF do aluno…">' +
        '<div class="fk-busca-lista" id="fkCslLista"></div>' +
      '</div>';
    document.body.appendChild(cx);
    var fechaB = function () { cx.classList.remove('on'); };
    cx.querySelector('.fk-busca-fundo').addEventListener('click', fechaB);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && cx.classList.contains('on')) fechaB();
    });
    var campo = cx.querySelector('#fkCslQ'), lista = cx.querySelector('#fkCslLista'), t = null;
    campo.addEventListener('input', function () {
      clearTimeout(t);
      var q = campo.value.trim();
      if (q.length < 2) { lista.innerHTML = ''; return; }
      lista.innerHTML = '<p class="fk-busca-vazio">procurando…</p>';
      t = setTimeout(function () {
        fiskBuscaMeusAlunos(q).then(function (achados) {
          if (!achados.length) {
            lista.innerHTML = '<p class="fk-busca-vazio">Nenhum aluno seu com esse nome. ' +
              'Pela turma, use a Minha aula ou a Visão Geral.</p>';
            return;
          }
          lista.innerHTML = achados.map(function (a) {
            return '<button type="button" class="fk-busca-item" data-nome="' + fiskEsc(a.name) +
              '" data-turma="' + fiskEsc(a.turma || '') + '" data-book="' + fiskEsc(a.book || '') + '">' +
              '<b>' + fiskEsc(a.name) + '</b><span>' + fiskEsc(a.turma || '') +
              (a.book ? ' · ' + fiskEsc(a.book) : '') + '</span></button>';
          }).join('');
        });
      }, 180);
    });
    lista.addEventListener('click', function (ev) {
      var b = ev.target.closest('.fk-busca-item');
      if (!b) return;
      fechaB();
      fiskCounselingGaveta({ escola: '', professor: '', turma: b.dataset.turma,
                             aluno: b.dataset.nome, estagio: b.dataset.book });
    });
  }
  cx.classList.add('on');
  var inp = cx.querySelector('#fkCslQ');
  inp.value = ''; cx.querySelector('#fkCslLista').innerHTML = '';
  setTimeout(function () { inp.focus(); }, 30);
}

function fiskAcompanhamento(raf, opts) {
  if (!raf) return;
  opts = opts || {};
  var q = 'embed=1' + (opts.turma ? '&turma=' + encodeURIComponent(opts.turma) : '');
  var frag = '#raf=' + encodeURIComponent(raf);   /* o RAF no fragmento (B1) */
  var base = fiskHubBase() + 'aluno.html?';
  return fiskGaveta_({
    id: 'fiskAcompGaveta', rotulo: 'Radar do Aluno',   /* o mesmo nome da página e do card (auditoria de 30/10/2026, M9) */
    titulo: opts.nome || 'Radar do Aluno',
    url: base + q + frag, urlCheia: base + q.replace('embed=1&', '').replace('embed=1', '') + frag
  });
}

/** Liga a gaveta a uma lista: todo clique em `seletor` dentro de `raiz` abre o
 *  painel em vez de navegar. Usa data-raf / data-nome / data-turma do próprio
 *  elemento. Devolve false quando não há RAF, para o link seguir seu caminho. */
function fiskLigarAcompanhamento(raiz, seletor) {
  (raiz || document).addEventListener('click', function (ev) {
    var el = ev.target.closest(seletor);
    if (!el) return;
    var raf = el.dataset.raf || (el.getAttribute('href') || '').split('raf=')[1];
    if (!raf) return;
    raf = decodeURIComponent(String(raf).split('&')[0]);
    /* ctrl/cmd/meio = o professor QUER outra aba; não sequestrar isso. */
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button === 1) return;
    ev.preventDefault();
    fiskAcompanhamento(raf, { nome: el.dataset.nome || el.textContent.trim(), turma: el.dataset.turma || '' });
  });
}

/* Busca INSTANTÂNEA entre os alunos do professor logado.
 * A busca do servidor varre a escola inteira (regra do Pedro: substituição é
 * frequente), e isso é uma ida à rede a cada tecla. Mas em 9 de 10 consultas
 * o aluno é de uma turma DELE — e essa lista já está na memória, porque o
 * `acessosProf` foi carregado para a ponte nome→RAF. Então respondemos daqui
 * na hora e deixamos o servidor completar depois com o resto da escola.
 * Casa por trecho, sem acento e sem caixa, no nome ou no RAF. */
function fiskBuscaMeusAlunos(q) {
  var t = fiskChaveAluno(q);
  if (t.length < 2) return Promise.resolve([]);
  return fiskAlunosDoProf().then(function (idx) {
    var out = [];
    Object.keys(idx).forEach(function (k) {
      var a = idx[k];
      if (!a || !a.raf) return;
      if (k.indexOf(t) > -1 || String(a.raf).toUpperCase().indexOf(t) > -1) out.push(a);
    });
    out.sort(function (x, y) { return String(x.name||'').localeCompare(String(y.name||''), 'pt'); });
    return out.slice(0, 12);
  }).catch(function () { return []; });
}

/* ══ A CASA DO PROFESSOR VESTE O HUB ═══════════════════════════════════════
 * A Cerimônia de Seleção (campanha de 09/2026) dá uma casa de Hogwarts ao
 * professor, e a faixa preta do topo passa a usar as cores dela, igual ao que
 * acontece no Portal do Aluno. O desenho mora em `assets/casa-tema.css`.
 *
 * ⚠️ ISTO VIVE NO FISK-SHARED PORQUE SÃO DEZESSETE PÁGINAS. A casa é do
 * professor, não de uma tela: pendurar o bloco em cada HTML seria dezessete
 * lugares para esquecer um.
 *
 * ⚠️ A IDENTIDADE É `PROF:<nome>`, e não um RAF: professor não tem matrícula.
 * A chave do cache passa pela MESMA régua do Portal e do backend (letra e
 * número, maiúsculas), senão o Hub procuraria a casa numa chave que o quiz
 * nunca escreveu.
 *
 * ⚠️ O CACHE VEM PRIMEIRO E O SERVIDOR CONFIRMA. Quem respondeu neste
 * computador pinta a tela sem esperar rede; quem respondeu no celular e abriu
 * o Hub na escola descobre a casa numa chamada só, que fica guardada. Falha de
 * rede não faz nada aparecer nem desaparecer: sem casa, a faixa é a preta de
 * sempre.
 *
 * O interruptor é o botão na barra do professor, e ele guarda `hw_tema`, a
 * MESMA chave do Portal — quem desligou a pintura lá não a encontra ligada
 * aqui, e isso é o certo: é uma preferência da pessoa, não da página. */
(function () {
  var LS = 'hw_casa_', TEMA = 'hw_tema';
  var EP  = 'https://script.google.com/macros/s/AKfycbw13tpIVD3Ji9XhWW1VwDSw8qAZOmtMGPV0FI1rlHpEQ7HABumVpi_aMWQXfo7dwkd1/exec';
  var KEY = 'fisk_0719bacbecc857f61d1e';   // pública por desenho: só autoriza gravar
  var CASAS = { g:'Gryffindor', r:'Ravenclaw', h:'Hufflepuff', s:'Slytherin' };

  function nomeDoProf() {
    try {
      var s = (typeof fiskSessao === 'function') ? fiskSessao() : null;
      return s && (s.name || s.nome) ? String(s.name || s.nome) : '';
    } catch (e) { return ''; }
  }
  function chave(nome) {
    return LS + ('PROF:' + nome).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  }
  function ligado() {
    try { return localStorage.getItem(TEMA) !== 'off'; } catch (e) { return true; }
  }
  function pinta(casa) {
    if (!CASAS[casa]) return;
    document.body.setAttribute('data-casa', casa);
    document.body.classList.toggle('hw-sem-casa', !ligado());
    interruptor(casa);
  }

  /* O interruptor mora no MENU DO PROFESSOR (o `fiskInitUserMenu`), ao lado
     do idioma e do "Sair desta conta", que é exatamente onde ele fica no
     Portal do Aluno. A barra fixa do canto não serve: ela é escondida para
     professor comum e só reaparece na visita da direção.
     ⚠️ O MENU NASCE DEPOIS DAQUI em várias páginas (cada uma chama o
     `fiskInitUserMenu` no seu próprio tempo), então isto espera por ele em vez
     de desistir na primeira tentativa. Dez tentativas, e para. */
  function interruptor(casa) {
    var tentativas = 0;
    var t = setInterval(function () {
      var menu = document.querySelector('.fisk-user-menu');
      if (!menu) { if (++tentativas > 10) clearInterval(t); return; }
      clearInterval(t);
      if (document.getElementById('hwTema')) return;
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'hwTema'; b.className = 'fu-item hw-tema-item';
      function rotulo() {
        b.textContent = '🎨 ' + (ligado() ? 'Cores da minha casa' : 'Cores da casa desligadas');
        b.setAttribute('aria-pressed', ligado() ? 'true' : 'false');
      }
      rotulo();
      b.title = CASAS[casa];
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();          // o menu não fecha: quem clica quer VER a mudança
        try { localStorage.setItem(TEMA, ligado() ? 'off' : 'on'); } catch (e) {}
        document.body.classList.toggle('hw-sem-casa', !ligado());
        rotulo();
      });
      var sep = menu.querySelector('.fu-sep');
      if (sep) menu.insertBefore(b, sep); else menu.appendChild(b);
    }, 300);
  }

  function comeca() {
    var nome = nomeDoProf();
    if (!nome) return;                       // ninguém logado: nada a vestir
    var k = chave(nome), reg = null;
    try { reg = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) {}
    if (reg && CASAS[reg.casa]) { pinta(reg.casa); return; }

    /* POST, e não GET: as rotas das casas moram no `doPost` do Code.js. Pelo
       GET o servidor responde "chave inválida", que é a mensagem mais
       enganosa possível, porque a chave está certa. */
    fetch(EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'hwGet', key: KEY, raf: 'PROF:' + nome }) })
      .then(fiskJson)
      .then(function (j) {
        if (!j || !j.ok || !CASAS[j.casa]) return;
        try { localStorage.setItem(k, JSON.stringify({ casa: j.casa, em: j.em || null })); } catch (e) {}
        pinta(j.casa);
      })
      .catch(function () {});                // sem rede a faixa fica preta, e tudo bem
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', comeca);
  else comeca();
})();

/* ══ O BUDDY EM QUALQUER TELA (Pedro, 06/10/2026) ══════════════════════════
 * A bolinha do urso no canto de baixo, à direita, SÓ NA HOME do Hub (até
 * 27/11/2026 era em toda página que carrega este kit; cobria os slides). Clicar abre uma janelinha com a conversa (buddy.html em
 * modo `mini`, dentro de um iframe). A CONVERSA ACOMPANHA O PROFESSOR de página
 * em página (a janelinha guarda o que foi dito nesta aba e redesenha ao abrir;
 * se ela estava aberta, reabre sozinha). Só recomeça em "Nova conversa". O
 * histórico de conversas antigas e as perguntas frequentes moram na página do
 * Buddy, que a janelinha oferece em "⤢ Página do Buddy".
 *
 * Só aparece para quem o servidor diz que pode usar o Buddy (`buddyInfo`), e a
 * resposta fica 30 minutos no aparelho (localStorage, com dono: fiskCacheLe) para
 * as outras páginas e as outras abas não perguntarem de novo; a página do Buddy
 * lê o mesmo cache. Na home a resposta vem dentro do `profHome` (window.__fiskProfHome):
 * se esse pedido está no ar, espera por ele em vez de perguntar de novo. Não aparece
 * na própria página do Buddy, dentro de iframe (gavetas), nem para quem não tem sessão.
 * ═══════════════════════════════════════════════════════════════════════════ */
var FISK_BUDDY_INFO_CHAVE = 'fisk_buddy_fab', FISK_ANIV_LISTA_CHAVE = 'fisk_aniv_lista';
/* guarda a resposta do buddyInfo (a mesma para a bolinha e para a página do Buddy) e devolve {ok, q, info} */
function fiskBuddyInfoGuarda(j) {
  var g = { ok: !!(j && j.ok === true && j.piloto && j.chave), q: Date.now(), info: (j && j.ok === true) ? j : null };
  fiskCacheGuarda(FISK_BUDDY_INFO_CHAVE, g);   /* o "não pode" também fica, por 5 min (quem lê decide) */
  return g;
}
(function () {
  if (window.parent !== window) return;
  /* SÓ NA HOME desde 27/11/2026 (Pedro: a bolinha ficava em cima dos slides da conversação; "poderia estar só na home") */
  if (!/(^|\/)(index\.html)?$/.test(location.pathname)) return;
  var s = (typeof fiskSessao === 'function') ? fiskSessao() : null;
  if (!s || !s.token) return;
  function pode() {
    /* o "pode" vale 30 min; o "não pode" só 5, para a abertura com hora marcada chegar logo a quem já estava no Hub */
    var g = fiskCacheLe(FISK_BUDDY_INFO_CHAVE, FISK_CACHE_30MIN);
    if (g && (g.ok || Date.now() - g.q < 5 * 60000)) return Promise.resolve(!!g.ok);
    var pedido = window.__fiskProfHome
      ? window.__fiskProfHome.then(function (r) { if (r && r.buddy && r.buddy.ok === true) return r.buddy; throw new Error('sem buddy no profHome'); })
      : Promise.reject();
    return pedido.catch(function () {
      return fetch(FISK_HUB_EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'buddyInfo', token: s.token }) }).then(fiskJson);
    }).then(function (j) { return fiskBuddyInfoGuarda(j).ok; }).catch(function () { return false; });
  }
  function monta() {
    if (document.getElementById('fkBuddyFab')) return;
    var base = (typeof fiskHubBase === 'function') ? fiskHubBase() : '';
    var st = document.createElement('style');
    st.textContent =
      '#fkBuddyFab{position:fixed;z-index:9990;right:16px;bottom:16px;width:60px;height:60px;border-radius:50%;border:0;padding:0;cursor:pointer;background:#fff;' +
        'box-shadow:0 6px 20px rgba(37,99,235,.45),0 0 0 3px #2563eb;transition:transform .15s ease}' +
      '#fkBuddyFab:hover{transform:scale(1.07)}#fkBuddyFab span{display:block;width:100%;height:100%;border-radius:50%;overflow:hidden}' +
      '#fkBuddyFab img{display:block;width:100%;height:100%;transform:scale(1.35);transform-origin:50% 45%}' +
      '#fkBuddyJan{position:fixed;z-index:9991;right:16px;bottom:88px;width:420px;height:min(640px,calc(100vh - 110px));border-radius:18px;overflow:hidden;background:#fff;' +
        'box-shadow:0 18px 50px rgba(15,23,42,.38),0 0 0 1px rgba(37,99,235,.35);display:none}' +
      '#fkBuddyJan iframe{width:100%;height:100%;border:0;display:block}' +
      'body.fk-buddy-aberto #fkBuddyJan{display:block}' +
      /* na home o mural minimizado também mora nesse canto: ele sobe um degrau */
      'body.fk-buddy .av-sino{bottom:88px}' +
      '@media (max-width:560px){#fkBuddyJan{right:0;bottom:0;left:0;top:0;width:auto;height:auto;border-radius:0}body.fk-buddy-aberto #fkBuddyFab{display:none}}' +
      '@media print{#fkBuddyFab,#fkBuddyJan{display:none !important}}';
    document.head.appendChild(st);
    var bt = document.createElement('button');
    bt.id = 'fkBuddyFab'; bt.type = 'button'; bt.title = 'Perguntar ao Buddy'; bt.setAttribute('aria-label', 'Perguntar ao Buddy');
    bt.innerHTML = '<span><img alt="" src="https://portalfisk.com.br/assets/icons/buddy.png"></span>';
    var jan = document.createElement('div'); jan.id = 'fkBuddyJan';
    document.body.appendChild(jan); document.body.appendChild(bt);
    document.body.classList.add('fk-buddy');
    var fr = null;
    function abre(sim) {
      document.body.classList.toggle('fk-buddy-aberto', !!sim);
      /* aberta numa página, aberta na próxima: quem está conversando não precisa reabrir a cada tela */
      if (sim) fiskCacheGuarda('fisk_buddy_aberto', 1); else fiskCacheApaga('fisk_buddy_aberto');
      if (!sim || fr) return;
      fr = document.createElement('iframe'); fr.title = 'Buddy, auxiliar do professor'; fr.allow = 'microphone';
      fr.src = base + 'buddy.html?mini=1'; jan.appendChild(fr);
    }
    bt.addEventListener('click', function () { abre(!document.body.classList.contains('fk-buddy-aberto')); });
    /* a origem é conferida dos dois lados (auditoria de 30/10/2026, B15): o buddy.html manda para location.origin e aqui só vale de lá */
    window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.fiskBuddy === 'fecha') abre(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('fk-buddy-aberto')) abre(false); });
    if (fiskCacheLe('fisk_buddy_aberto', 6 * 3600000)) abre(true);   /* aberta numa ferramenta, aberta na próxima (6 h, o fio da conversa no servidor) */
    balaoAniversario(bt, abre);
  }
  /* O URSO AVISA DOS ANIVERSÁRIOS (Pedro, 23/10/2026): um balão saindo da bolinha, uma vez por dia, com os alunos do
     professor que fazem aniversário nesta semana (rota aniversariantesProf; a lista fica 30 min no aparelho). O ✕
     guarda o dia; clicar no balão leva à home, onde o cartão "Aniversariantes da semana" tem a lista inteira. */
  function balaoAniversario(bt) {
    var hoje = new Date(), dia = hoje.getFullYear() + '-' + (hoje.getMonth() + 1) + '-' + hoje.getDate();
    var CH = 'fisk_aniv_balao:' + dia + ':' + String(s.token).slice(0, 12);
    try { if (localStorage.getItem(CH) === '1') return; } catch (e) {}
    var lista = fiskCacheLe(FISK_ANIV_LISTA_CHAVE, FISK_CACHE_30MIN);
    var doHome = window.__fiskProfHome
      ? window.__fiskProfHome.then(function (r) { if (r && r.aniversariantes && r.aniversariantes.ok) return r.aniversariantes; throw new Error('sem aniversariantes no profHome'); })
      : Promise.reject();
    var pega = lista ? Promise.resolve(lista) : doHome.catch(function () {
      return fetch(FISK_HUB_EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'aniversariantesProf', token: s.token }) }).then(fiskJson);
    }).then(function (j) { var l = (j && j.ok && j.aniversariantes) || []; if (j && j.ok) fiskCacheGuarda(FISK_ANIV_LISTA_CHAVE, l); return l; }).catch(function () { return []; });
    pega.then(function (l) {
      if (!l || !l.length || document.getElementById('fkAnivBalao')) return;
      var dd = function (a) { return ('0' + a.dia).slice(-2) + '/' + ('0' + a.mes).slice(-2); };
      var prim = function (n) { return String(n || '').trim().split(/\s+/)[0]; };
      var hojeL = l.filter(function (a) { return a.hoje; });
      var txt = hojeL.length
        ? '🎂 Hoje é aniversário de <b>' + hojeL.map(function (a) { return fiskEsc(prim(a.nome)); }).join(', ') + '</b>!' + (l.length > hojeL.length ? ' E mais ' + (l.length - hojeL.length) + ' nesta semana.' : '')
        : '🎂 Aniversário nesta semana: ' + l.slice(0, 3).map(function (a) { return '<b>' + fiskEsc(prim(a.nome)) + '</b> (' + dd(a) + ')'; }).join(', ') + (l.length > 3 ? ' e mais ' + (l.length - 3) : '') + '.';
      var st = document.createElement('style');
      st.textContent = '#fkAnivBalao{position:fixed;z-index:9989;right:16px;bottom:88px;max-width:290px;background:#fff;border:2px solid #f5c542;border-radius:16px 16px 4px 16px;' +
        'padding:.7rem 2rem .7rem .85rem;font:inherit;font-size:.92rem;line-height:1.4;color:#3b2a00;box-shadow:0 10px 26px rgba(146,64,14,.22);cursor:pointer;animation:fkAniv .4s ease}' +
        '#fkAnivBalao button{position:absolute;top:.35rem;right:.4rem;border:0;background:none;font-size:1rem;cursor:pointer;color:#92400e}' +
        /* com o Buddy aberto o balão não some (B15): sai de trás da janela e fica à esquerda dela; no celular a janela ocupa a tela toda, aí sim some */
        'body.fk-buddy-aberto #fkAnivBalao{right:452px;bottom:16px}@media (max-width:760px){body.fk-buddy-aberto #fkAnivBalao{display:none}}@keyframes fkAniv{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
        'body.theme-dark #fkAnivBalao{background:#2b2513;color:#fde68a;border-color:#6d5a23}@media print{#fkAnivBalao{display:none}}';
      document.head.appendChild(st);
      var b = document.createElement('div'); b.id = 'fkAnivBalao'; b.setAttribute('role', 'status');
      b.innerHTML = '<span>' + txt + '</span><button type="button" aria-label="Fechar">✕</button>';
      document.body.appendChild(b);
      var fecha = function () { b.remove(); try { localStorage.setItem(CH, '1'); } catch (e) {} };
      b.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); fecha(); });
      b.addEventListener('click', function () {
        fecha();
        var card = document.getElementById('anCard');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        else location.href = ((typeof fiskHubBase === 'function') ? fiskHubBase() : '') + 'index.html';
      });
    });
  }
  function vai() {
    /* na home nova (só a direção até janeiro) o canto é do sino da Central de Informes, e o Buddy é o card "Buddy Helper" */
    if (document.getElementById('avisos') && document.documentElement.classList.contains('fk-novo')) return;
    pode().then(function (ok) { if (ok) monta(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vai); else vai();
})();

/* ══ A SEMANA DE ANIVERSÁRIO DO PROFESSOR (Pedro, 28/10/2026) ═══════════════════════════════════════════════════════
 * "O Hub inteiro dele colorido e animado na semana", como o Portal do Aluno já faz na semana do aluno. Na semana
 * (segunda a domingo, a régua do Portal) toda página do Hub ganha a faixa de festa, balões subindo pelas bordas e um
 * confete por dia; NO DIA (ou no primeiro acesso depois dele, dentro da semana) abre a cortina de parabéns em nome da
 * escola, e ao fechar o avatar do professor comemora (fiskFesta).
 * Quem decide é o SERVIDOR (rota profAniversario, Equipe.js no backend), pela data que a pessoa preencheu na cortina
 * dos dados da equipe. A resposta vale o dia inteiro no aparelho: uma chamada por dia, não por página. Sem data
 * preenchida, sem rede ou com qualquer defeito: nada aparece, e o Hub segue igual (falha fechada).
 * Prévia da direção: entre com a conta de direção e abra qualquer página com #ver-aniversario (não grava nada).
 * Quem pediu "menos movimento" no sistema vê a festa parada: a faixa sem movimento, sem balões e sem confete.
 * ============================================================================ */
(function () {
  if (window.parent !== window) return;
  var s = (typeof fiskSessao === 'function') ? fiskSessao() : null;
  if (!s || !s.token || !s.name) return;
  var previa = /ver-aniversario/.test(location.hash) && !!s.master;
  if (s.viewingAs && !previa) return;   /* a direção "vendo como" um professor não herda a festa de ninguém */
  var agora = new Date(), DIA = agora.getFullYear() + '-' + ('0' + (agora.getMonth() + 1)).slice(-2) + '-' + ('0' + agora.getDate()).slice(-2);
  var QUEM = String(s.name).toUpperCase().replace(/[^A-Z0-9]/g, '');
  var CH = 'fisk_aniv_prof:' + QUEM;
  var parado = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var TX = {
    pt: { fita: '🎂 É a semana do seu aniversário, {n}! O Hub está em festa com você.', fitaDia: '🎉 Hoje é o seu dia, {n}! Feliz aniversário!',
          titulo: 'Feliz aniversário, {n}!', sub: 'Hoje o dia é todo seu.', titPassou: 'Parabéns pelo seu dia, {n}!',
          subPassou: 'O seu aniversário foi nesta semana, e a festa continua até domingo.',
          carta: 'Toda a equipe da <b>{e}</b> deseja um feliz aniversário! Obrigado por cada aula, por cada aluno acolhido e por cada conquista que passa pelas suas mãos. Que o seu novo ano venha com muita saúde, alegria e realizações.',
          assina: 'Com carinho, a equipe {e}', fechar: 'Obrigado! 🎉', abrir: 'Abrir a mensagem de parabéns' },
    en: { fita: '🎂 It\'s your birthday week, {n}! The Hub is celebrating with you.', fitaDia: '🎉 Today is your day, {n}! Happy birthday!',
          titulo: 'Happy birthday, {n}!', sub: 'Today is all about you.', titPassou: 'Happy birthday, {n}!',
          subPassou: 'Your birthday was this week, and the party goes on until Sunday.',
          carta: 'Everyone at <b>{e}</b> wishes you a very happy birthday! Thank you for every class, every student you welcome and every achievement that goes through your hands. May your new year bring health, joy and many accomplishments.',
          assina: 'With love, the {e} team', fechar: 'Thank you! 🎉', abrir: 'Open the birthday message' },
    es: { fita: '🎂 ¡Es la semana de tu cumpleaños, {n}! El Hub está de fiesta contigo.', fitaDia: '🎉 ¡Hoy es tu día, {n}! ¡Feliz cumpleaños!',
          titulo: '¡Feliz cumpleaños, {n}!', sub: 'Hoy el día es todo tuyo.', titPassou: '¡Felicidades por tu día, {n}!',
          subPassou: 'Tu cumpleaños fue esta semana, y la fiesta sigue hasta el domingo.',
          carta: '¡Todo el equipo de <b>{e}</b> te desea un feliz cumpleaños! Gracias por cada clase, por cada alumno que recibes y por cada logro que pasa por tus manos. Que tu nuevo año venga con mucha salud, alegría y realizaciones.',
          assina: 'Con cariño, el equipo {e}', fechar: '¡Gracias! 🎉', abrir: 'Abrir el mensaje de cumpleaños' }
  };
  function tx() { var l = (typeof fiskIdioma === 'function') ? fiskIdioma() : 'pt'; return TX[l] || TX.pt; }
  function ler() { try { var g = JSON.parse(localStorage.getItem(CH) || 'null'); if (g && g.d === DIA && g.r) return g.r; } catch (e) {} return null; }
  function pega() {
    if (previa) return Promise.resolve({ ok: true, semana: true, hoje: true, nome: String(s.fullName || s.name).replace(/\s*\(.*?\)/g, '').trim().split(/\s+/)[0], escola: 'Caçapava' });
    var r = ler(); if (r) return Promise.resolve(r);
    return fetch(FISK_HUB_EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'profAniversario', token: s.token }) })
      .then(fiskJson).then(function (j) {
        if (!j || j.ok !== true) return null;
        try { localStorage.setItem(CH, JSON.stringify({ d: DIA, r: j })); } catch (e) {}
        return j;
      }).catch(function () { return null; });
  }

  function estilo() {
    if (document.getElementById('fkAnivProfCss')) return;
    var st = document.createElement('style'); st.id = 'fkAnivProfCss';
    st.textContent =
      '#fkAnivFita{position:relative;z-index:50;display:flex;align-items:center;justify-content:center;gap:.5rem;padding:.55rem max(16px,env(safe-area-inset-right,0px)) .55rem max(16px,env(safe-area-inset-left,0px));' +
        'font:inherit;font-weight:700;font-size:.95rem;line-height:1.35;text-align:center;color:#3b1d00;border:0;width:100%;cursor:default;' +
        'background:linear-gradient(90deg,#ffd6e8,#ffe9a8,#c9f2d7,#cfe3ff,#e6d4ff,#ffd6e8);background-size:300% 100%;animation:fkAnivFita 14s linear infinite;' +
        'box-shadow:inset 0 -3px 0 rgba(0,0,0,.06)}' +
      '#fkAnivFita.dia{cursor:pointer}#fkAnivFita.dia:hover{filter:saturate(1.2)}' +
      '@keyframes fkAnivFita{from{background-position:0 0}to{background-position:300% 0}}' +
      /* o fundo: confete parado, bem leve, atrás do conteúdo */
      '#fkAnivFundo{position:fixed;inset:0;z-index:-1;pointer-events:none;opacity:.55;' +
        'background-image:radial-gradient(circle at 12% 18%,#f472b6 0 3px,transparent 4px),radial-gradient(circle at 78% 12%,#facc15 0 3px,transparent 4px),' +
        'radial-gradient(circle at 40% 70%,#34d399 0 3px,transparent 4px),radial-gradient(circle at 88% 64%,#60a5fa 0 3px,transparent 4px),' +
        'radial-gradient(circle at 24% 92%,#a78bfa 0 3px,transparent 4px),radial-gradient(circle at 62% 40%,#fb923c 0 2px,transparent 3px);background-size:260px 260px}' +
      /* os balões sobem pelas bordas, por cima de tudo mas sem pegar clique */
      '.fkBalao{position:fixed;bottom:-140px;z-index:9000;pointer-events:none;width:46px;height:58px;border-radius:50% 50% 48% 52%/58% 58% 42% 42%;opacity:.88;' +
        'box-shadow:inset -7px -9px 0 rgba(0,0,0,.12),inset 6px 6px 0 rgba(255,255,255,.35);animation:fkAnivSobe linear infinite}' +
      '.fkBalao:before{content:"";position:absolute;left:50%;bottom:-5px;margin-left:-4px;border:4px solid transparent;border-bottom-color:inherit;border-top:0;filter:brightness(.9)}' +
      '.fkBalao:after{content:"";position:absolute;left:50%;top:100%;width:1px;height:62px;background:rgba(100,100,100,.45)}' +
      '@keyframes fkAnivSobe{0%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-62vh) rotate(4deg)}100%{transform:translateY(-130vh) rotate(-3deg)}}' +
      '@media (max-width:640px){.fkBalao.b4,.fkBalao.b5,.fkBalao.b6{display:none}.fkBalao{width:36px;height:46px}}' +
      /* a cortina do dia */
      '#fkAnivCort{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(30,16,48,.55);backdrop-filter:blur(3px);animation:fkAnivAbre .35s ease}' +
      '#fkAnivCort .c{position:relative;width:min(460px,100%);max-height:calc(100vh - 32px);overflow:auto;border-radius:22px;padding:2rem 1.6rem 1.5rem;text-align:center;color:#2a1838;' +
        'background:linear-gradient(160deg,#fff7fb 0%,#fffaf0 55%,#f3fbff 100%);box-shadow:0 24px 60px rgba(30,16,48,.4),0 0 0 3px #f9c4dd}' +
      '#fkAnivCort .bolo{font-size:3.6rem;line-height:1;margin-bottom:.4rem;animation:fkAnivPula 1.6s ease-in-out infinite}' +
      '#fkAnivCort h2{margin:.2rem 0 .25rem;font-size:1.65rem;line-height:1.2;text-wrap:balance;color:#9d174d}' +
      '#fkAnivCort .sub{margin:0 0 1rem;font-size:1rem;color:#6b4a7a}' +
      '#fkAnivCort .carta{margin:0 0 .9rem;font-size:1rem;line-height:1.55;text-align:left;background:#fff;border:1px dashed #f3a8c9;border-radius:14px;padding:.9rem 1rem}' +
      '#fkAnivCort .assina{margin:0 0 1.2rem;font-style:italic;color:#7c5a8c;font-size:.92rem}' +
      '#fkAnivCort button{font:inherit;font-weight:700;font-size:1rem;border:0;border-radius:999px;padding:.75rem 1.6rem;cursor:pointer;color:#fff;' +
        'background:linear-gradient(90deg,#db2777,#f59e0b);box-shadow:0 6px 16px rgba(219,39,119,.35)}' +
      '@keyframes fkAnivAbre{from{opacity:0}to{opacity:1}}@keyframes fkAnivPula{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}' +
      'body.theme-dark #fkAnivFita{color:#2a1400}body.theme-dark #fkAnivFundo{opacity:.3}' +
      'body.theme-dark #fkAnivCort .c{background:linear-gradient(160deg,#2a1d33,#2b2417 60%,#18242e);color:#f5e9ff;box-shadow:0 24px 60px rgba(0,0,0,.6),0 0 0 3px #7a2e57}' +
      'body.theme-dark #fkAnivCort h2{color:#f9a8d4}body.theme-dark #fkAnivCort .sub,body.theme-dark #fkAnivCort .assina{color:#d8c2e6}' +
      'body.theme-dark #fkAnivCort .carta{background:rgba(255,255,255,.05);border-color:#7a2e57}' +
      '@media (prefers-reduced-motion:reduce){#fkAnivFita,.fkBalao,#fkAnivCort .bolo{animation:none}.fkBalao{display:none}}' +
      '@media print{#fkAnivFita,#fkAnivFundo,.fkBalao,#fkAnivCort,#fkAnivConf{display:none !important}}';
    document.head.appendChild(st);
  }

  function baloes() {
    var cores = ['#f472b6', '#facc15', '#34d399', '#60a5fa', '#a78bfa', '#fb923c'];
    var lados = [3, 94, 8, 89, 1.5, 96.5];   /* % da largura: só nas bordas, longe do texto */
    cores.forEach(function (c, i) {
      var b = document.createElement('div'); b.className = 'fkBalao b' + (i + 1); b.setAttribute('aria-hidden', 'true');
      b.style.left = lados[i] + '%'; b.style.background = c; b.style.borderBottomColor = c;
      b.style.animationDuration = (19 + i * 3) + 's'; b.style.animationDelay = (-i * 4.3) + 's';
      document.body.appendChild(b);
    });
  }

  function confete() {
    if (parado || document.getElementById('fkAnivConf')) return;
    var cv = document.createElement('canvas'); cv.id = 'fkAnivConf';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:10060;pointer-events:none';
    document.body.appendChild(cv);
    var W = cv.width = innerWidth, H = cv.height = innerHeight, ctx = cv.getContext('2d');
    var cores = ['#f472b6', '#facc15', '#34d399', '#60a5fa', '#a78bfa', '#fb923c', '#ef4444'], P = [];
    for (var i = 0; i < 160; i++) P.push({ x: Math.random() * W, y: -20 - Math.random() * H * .5, vx: (Math.random() - .5) * 3, vy: 2 + Math.random() * 4,
      r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: cores[i % cores.length] });
    var t0 = performance.now();
    (function passo(t) {
      var dt = t - t0; ctx.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .04; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, dt - 2600) / 900); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * .6); ctx.restore(); });
      if (dt < 3500) requestAnimationFrame(passo); else cv.remove();
    })(t0);
  }

  function cortina(r) {
    if (document.getElementById('fkAnivCort')) return;
    var T = tx(), nome = fiskEsc(r.nome || ''), esc = 'Fisk' + (r.escola ? ' ' + fiskEsc(r.escola) : '');
    var passou = r.passou && !r.hoje;
    var d = document.createElement('div'); d.id = 'fkAnivCort'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'fkAnivTit');
    d.innerHTML = '<div class="c"><div class="bolo" aria-hidden="true">🎂</div>' +
      '<h2 id="fkAnivTit">' + (passou ? T.titPassou : T.titulo).replace('{n}', nome) + '</h2>' +
      '<p class="sub">' + (passou ? T.subPassou : T.sub) + '</p>' +
      '<p class="carta">' + T.carta.replace('{e}', esc) + '</p>' +
      '<p class="assina">' + T.assina.replace('{e}', esc) + '</p>' +
      '<button type="button">' + T.fechar + '</button></div>';
    document.body.appendChild(d);
    confete();
    var bt = d.querySelector('button'); try { bt.focus(); } catch (e) {}
    function fecha() {
      d.remove(); document.removeEventListener('keydown', esc_);
      try { if (!previa) localStorage.setItem(CH + ':cortina', String(new Date().getFullYear())); } catch (e) {}
      try { if (typeof fiskFesta === 'function') fiskFesta('🎂'); } catch (e) {}
    }
    function esc_(e) { if (e.key === 'Escape') fecha(); }
    bt.addEventListener('click', fecha);
    d.addEventListener('click', function (e) { if (e.target === d) fecha(); });
    document.addEventListener('keydown', esc_);
  }

  function festa(r) {
    if (!r || !r.semana || document.getElementById('fkAnivFita')) return;
    estilo();
    document.body.classList.add('fk-aniv');
    var T = tx(), nome = fiskEsc(r.nome || ''), noDia = r.hoje || r.passou;
    var f = document.createElement(noDia ? 'button' : 'div'); f.id = 'fkAnivFita';
    if (noDia) { f.type = 'button'; f.className = 'dia'; f.title = T.abrir; f.addEventListener('click', function () { cortina(r); }); }
    f.innerHTML = (r.hoje ? T.fitaDia : T.fita).replace('{n}', nome);
    document.body.insertBefore(f, document.body.firstChild);
    var fundo = document.createElement('div'); fundo.id = 'fkAnivFundo'; fundo.setAttribute('aria-hidden', 'true'); document.body.appendChild(fundo);
    baloes();
    var ano = String(new Date().getFullYear()), viu = '';
    try { viu = localStorage.getItem(CH + ':cortina') || ''; } catch (e) {}
    if (noDia && (viu !== ano || previa)) { setTimeout(function () { cortina(r); }, 700); return; }
    /* um confete por dia, na primeira página que abrir */
    var CC = CH + ':confete:' + DIA, ja = '';
    try { ja = localStorage.getItem(CC) || ''; } catch (e) {}
    if (!ja || previa) { setTimeout(confete, 600); try { localStorage.setItem(CC, '1'); } catch (e) {} }
  }

  function vai() { pega().then(festa).catch(function () {}); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vai); else vai();
})();

/* ── O QUE PASSOU NA TV (Pedro, 27/11/2026: controle da direção) ─────────────────────────────────────────────────
 * fiskApresentacao({ ferramenta: 'conversa'|'informativo', atividade, atividadeId, semana, semanaCerta, escola })
 * devolve { etapa(n, total), fim() }. Conta o tempo com a página VISÍVEL e, dentro dele, o tempo em TELA CHEIA; a
 * turma é a da hora, pela grade da Minha semana (cal:turmas). O estado vai ao servidor (apresRegistro, Apresentacoes.js
 * do backend) a cada minuto, ao esconder a aba e ao fechar; sem internet fica na fila 'fisk_apres_fila' e vai depois.
 * Cada envio troca a linha da mesma sessão no servidor (sid), então reenviar não dobra o tempo. */
function fiskTurmaDeAgora(s) {
  s = s || fiskSessao(); if (!s) return null;
  var nome = s.name || '';
  if (s.master) { try { var a = JSON.parse(localStorage.getItem('fisk_actas') || 'null'); if (a && a.name) nome = a.name; } catch (e) {} }
  var g = null; try { g = JSON.parse(localStorage.getItem('cal:turmas:' + fiskInfvNP(nome)) || 'null'); } catch (e) {}
  var d = new Date(), wd = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
  var t = ((g && g.t) || []).filter(function (t) { return t.h && t.h.dias.indexOf(wd) > -1 && t.h.ini - 15 <= min && min <= t.h.fim + 10; })
    .sort(function (a, b) { return Math.abs(a.h.ini - min) - Math.abs(b.h.ini - min); })[0];
  return t ? fiskPerfilDaTurma(t) : null;
}
/* o nível de conversação de um livro do card (Essentials = Basic, Transitions = Intermediate, Fluency e Focus = Advanced) */
function fiskNivelDoLivro(livro) {
  var L = fiskInfvNP(livro || '');
  return /TEENS/.test(L) ? 'Teens' : /ESSENTIAL/.test(L) ? 'Basic' : /TRANSITION/.test(L) ? 'Intermediate' : /FLUENCY|FOCUS/.test(L) ? 'Advanced' : '';
}
/* A turma vista pela conversação (Pedro, 27/11/2026): o NÍVEL sai do livro mais comum entre os alunos (Teens Connect =
   Teens; Essentials 1 e 2 = Basic; Transitions 1 e 2 = Intermediate; Fluency 1 e 2 e Focus = Advanced) e o PERFIL,
   que é outro eixo, do título: "(+18)" ou "[+18]" = Adultos; o resto, Jovens. Livro do espanhol = Español.
   (A idade dos alunos ajudaria, mas o card só guarda dia e mês do nascimento.) */
function fiskPerfilDaTurma(t) {
  var conta = {}; (t.alunos || []).forEach(function (a) { if (a.book) conta[a.book] = (conta[a.book] || 0) + 1; });
  var livro = Object.keys(conta).sort(function (x, y) { return conta[y] - conta[x]; })[0] || '';
  var L = fiskInfvNP(livro), tit = String(t.tituloInteiro || t.titulo || '');
  var nivel = fiskNivelDoLivro(livro);
  var idioma = /INMEDIATO|ESPANOL|SPANISH|AVANZA|SIELE/.test(L) ? 'Español' : 'English';
  /* TURMA MISTA (Pedro, 28/11/2026, opção A): os níveis que têm PELO MENOS 2 alunos, do maior para o menor. Com dois ou
     mais, a conversação destaca a atividade de cada um e o professor escolhe; um aluno sozinho noutro livro não conta. */
  var porNivel = {}; Object.keys(conta).forEach(function (b) { var n = fiskNivelDoLivro(b); if (n) porNivel[n] = (porNivel[n] || 0) + conta[b]; });
  var niveis = Object.keys(porNivel).filter(function (n) { return porNivel[n] >= 2; }).sort(function (x, y) { return porNivel[y] - porNivel[x]; })
    .map(function (n) { return { nivel: n, alunos: porNivel[n] }; });
  return { escola: t.escola || '', turma: t.titulo || t.tituloInteiro || '', livro: livro, nivel: nivel, idioma: idioma, niveis: niveis,
           perfil: /[(\[]\s*\+\s*18\s*[)\]]/.test(tit) ? 'Adultos' : 'Jovens', ini: t.h ? t.h.ini : null,
           /* os RAFs da turma (27/11/2026): a conversação libera a aula no portal de cada aluno (portal-aluno-fisk/api/aula.js) */
           rafs: (t.alunos || []).map(function (a) { return String(a.raf || '').trim(); }).filter(Boolean),
           /* o sorteio da conversação (27/11/2026): primeiro nome e a inicial do sobrenome, como a TV mostra */
           nomes: (t.alunos || []).filter(function (a) { return a && a.nome && !a.saiu; }).map(function (a) {
             var p = String(a.nome).trim().split(/\s+/); return p[0] + (p.length > 1 ? ' ' + p[p.length - 1].charAt(0) + '.' : ''); }),
           /* os dias da semana da turma (0 = domingo): a conversação fica aberta no celular até a PRÓXIMA aula */
           dias: t.h && t.h.dias ? t.h.dias.slice() : [],
           /* a chamada rápida do fim da conversação (07/12/2026): RAF e nome juntos, só quem está na turma */
           alunos: (t.alunos || []).filter(function (a) { return a && a.raf && !a.saiu; }).map(function (a) { return { raf: String(a.raf).trim(), nome: String(a.nome || '').trim() }; }) };
}
/** Todas as turmas do professor (a grade da Minha semana), para a chamada da conversação fora do horário da turma. */
function fiskTurmasDoProf(s) {
  s = s || fiskSessao(); if (!s) return [];
  var nome = s.name || '';
  if (s.master) { try { var a = JSON.parse(localStorage.getItem('fisk_actas') || 'null'); if (a && a.name) nome = a.name; } catch (e) {} }
  var g = null; try { g = JSON.parse(localStorage.getItem('cal:turmas:' + fiskInfvNP(nome)) || 'null'); } catch (e) {}
  return ((g && g.t) || []).filter(function (t) { return t && (t.alunos || []).length; }).map(fiskPerfilDaTurma);
}
/* OS RECADOS DA ESCOLA (Pedro, 29/11/2026): a secretaria marca para que turmas vale o recado (kids, teens, jovens,
   adultos, espanhol; nenhuma = todas). O servidor não sabe o nível de uma turma, então quem decide é a tela: a Minha aula
   pela turma aberta, a Central de Informes pelas turmas do professor (a grade da Minha semana, cal:turmas:<nome>). Sem a
   grade no aparelho, o recado aparece: na dúvida, sobra um lembrete, nunca falta. */
function fiskRecadoTagsDaTurma(t) {
  var p = fiskPerfilDaTurma(t || {}), tit = fiskInfvNP((t && (t.tituloInteiro || t.titulo)) || ''), L = fiskInfvNP(p.livro || '');
  if (p.idioma === 'Español' || /ESPANHOL|ESPANOL|INMEDIATO/.test(tit)) return ['espanhol'];
  if (/KIDS|MAGIC WAY|FUN AT|INFANTIL|TOTS|BABY/.test(tit + ' ' + L)) return ['kids'];
  if (p.nivel === 'Teens' || /TEENS/.test(tit)) return ['teens'];
  return [p.perfil === 'Adultos' ? 'adultos' : 'jovens'];
}
function fiskRecadoTagsDoProf(nome) {
  var g = null; try { g = JSON.parse(localStorage.getItem('cal:turmas:' + fiskInfvNP(nome || '')) || 'null'); } catch (e) {}
  var ts = (g && g.t) || []; if (!ts.length) return null;
  var out = []; ts.forEach(function (t) { fiskRecadoTagsDaTurma(t).forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); }); });
  return out;
}
function fiskRecadoServe(nivel, tags) {
  if (!nivel || !tags) return true;
  var ns = String(nivel).split('|'); return tags.some(function (x) { return ns.indexOf(x) > -1; });
}
/* a próxima turma de hoje (para quando não há aula agora) */
function fiskTurmaProxima(s) {
  s = s || fiskSessao(); if (!s) return null;
  var nome = s.name || '';
  if (s.master) { try { var a = JSON.parse(localStorage.getItem('fisk_actas') || 'null'); if (a && a.name) nome = a.name; } catch (e) {} }
  var g = null; try { g = JSON.parse(localStorage.getItem('cal:turmas:' + fiskInfvNP(nome)) || 'null'); } catch (e) {}
  var d = new Date(), wd = d.getDay(), min = d.getHours() * 60 + d.getMinutes();
  var t = ((g && g.t) || []).filter(function (t) { return t.h && t.h.dias.indexOf(wd) > -1 && t.h.ini > min; }).sort(function (a, b) { return a.h.ini - b.h.ini; })[0];
  return t ? fiskPerfilDaTurma(t) : null;
}
var FISK_APRES_FILA = 'fisk_apres_fila';
function fiskApresEnviar(usarBeacon) {
  var s = fiskSessao(); if (!s || !s.token) return;
  var fila = []; try { fila = JSON.parse(localStorage.getItem(FISK_APRES_FILA) || '[]'); } catch (e) {}
  if (!fila.length) return;
  var corpo = JSON.stringify({ action: 'apresRegistro', token: s.token, regs: fila.slice(-30) });
  var limpa = function (enviados) {
    try {
      var agora = JSON.parse(localStorage.getItem(FISK_APRES_FILA) || '[]');
      var resto = agora.filter(function (r) { return !enviados.some(function (e) { return e.sid === r.sid && e.ultimo >= r.ultimo; }); });
      localStorage.setItem(FISK_APRES_FILA, JSON.stringify(resto));
    } catch (e) {}
  };
  if (usarBeacon && navigator.sendBeacon) { if (navigator.sendBeacon(FISK_HUB_EP, new Blob([corpo], { type: 'text/plain' }))) limpa(fila); return; }
  fetch(FISK_HUB_EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: corpo, keepalive: true })
    .then(function (r) { return r.json(); }).then(function (j) { if (j && j.ok) limpa(fila); }).catch(function () {});
}
function fiskApresentacao(o) {
  var ag = function () { return Date.now(); };
  var turma = fiskTurmaDeAgora() || {};
  var reg = { sid: ag().toString(36) + Math.random().toString(36).slice(2, 8), ferramenta: o.ferramenta, atividade: o.atividade || '', atividadeId: o.atividadeId || '',
              semana: o.semana || '', semanaCerta: o.semanaCerta, escola: turma.escola || o.escola || '', turma: turma.turma || '',
              inicio: ag(), ultimo: ag(), segAberta: 0, segCheia: 0, etapa: 0, etapas: 0 };
  var marca = ag(), vivo = true;
  function conta() {
    var t = ag(), dt = Math.max(0, Math.min(120, (t - marca) / 1000)); marca = t;
    if (document.visibilityState === 'visible') { reg.segAberta += dt; if (document.fullscreenElement) reg.segCheia += dt; }
    reg.ultimo = t;
  }
  function guarda() {
    conta();
    try {
      var fila = JSON.parse(localStorage.getItem(FISK_APRES_FILA) || '[]').filter(function (r) { return r.sid !== reg.sid; });
      fila.push(JSON.parse(JSON.stringify(reg))); localStorage.setItem(FISK_APRES_FILA, JSON.stringify(fila.slice(-60)));
    } catch (e) {}
  }
  var tic = setInterval(function () { if (!vivo) return; guarda(); fiskApresEnviar(false); }, 60000);
  document.addEventListener('fullscreenchange', conta);
  document.addEventListener('visibilitychange', function () { if (!vivo) return; guarda(); if (document.visibilityState === 'hidden') fiskApresEnviar(true); else marca = ag(); });
  window.addEventListener('pagehide', function () { if (!vivo) return; guarda(); fiskApresEnviar(true); });
  window.addEventListener('online', function () { fiskApresEnviar(false); });
  guarda(); fiskApresEnviar(false);
  return {
    etapa: function (n, total) { conta(); if (n > reg.etapa) reg.etapa = n; if (total) reg.etapas = total; },
    fim: function () { if (!vivo) return; guarda(); vivo = false; clearInterval(tic); fiskApresEnviar(false); }
  };
}

/* ── A SEMANA DE CONVERSAÇÃO JÁ BAIXADA (Pedro, 27/11/2026: "uma coisa a menos para o professor se preocupar") ───
 * Ao abrir o Hub, as atividades da semana descem sozinhas, em segundo plano e sem perguntar, para o computador da sala
 * ter tudo antes da aula mesmo que a internet caia. Mesmo cache e mesmas chaves da conversacao.html ('fisk-conversa-v1',
 * <origem>/__conversa/<id>/<quando>), então lá elas abrem na hora e aparecem como "✓ offline". Uma atividade por vez,
 * pulando o que já está guardado; tenta de novo no máximo a cada 6 h. Não roda com "economia de dados" ligada. */
var FISK_CONV_CACHE = 'fisk-conversa-v1';
function fiskConvBaixarSemana(opts) {
  opts = opts || {};
  var s = fiskSessao(); if (!s || !s.token || !window.caches) return Promise.resolve(null);
  try { if (navigator.connection && navigator.connection.saveData) return Promise.resolve(null); } catch (e) {}
  var CH = 'conv:baixou', agora = Date.now();
  try { if (!opts.forcar && agora - Number(localStorage.getItem(CH) || 0) < 6 * 36e5) return Promise.resolve(null); localStorage.setItem(CH, String(agora)); } catch (e) {}
  var base = location.href.replace(/[^\/]*([?#].*)?$/, ''), PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/';
  /* a lista de uma semana (vazio = a de hoje), guardada como a conversacao.html guarda (conv:semana:<id>, com a hora) */
  function lista(id) {
    return fiskFetch(FISK_HUB_EP, { action: 'conversaSemana', token: s.token, semanaId: id || '' }, { timeoutMs: 60000 }).then(function (j) {
      if (!j || !j.ok) return null;
      j._em = Date.now();
      try { if (!id) localStorage.setItem('conv:semana:atual', JSON.stringify(j)); if (j.semana) localStorage.setItem('conv:semana:' + j.semana.id, JSON.stringify(j)); } catch (e) {}
      return j;
    }).catch(function () { return null; });
  }
  function pdfs(j, c) {
    var itens = []; Object.keys((j && j.idiomas) || {}).forEach(function (k) { itens = itens.concat(j.idiomas[k].filter(function (i) { return i.pronto && i.tipo !== 'cm'; })); });
    var cadeia = Promise.resolve(), baixadas = 0;
    itens.forEach(function (it) {
      var k = location.origin + '/__conversa/' + it.id + '/' + it.quando;
      cadeia = cadeia.then(function () {
        return c.match(k).then(function (r) {
          if (r) return;
          return fiskFetch(FISK_HUB_EP, { action: 'conversaLer', token: s.token, id: it.id }, { timeoutMs: 120000 }).then(function (x) {
            if (!x || !x.ok || !x.dados) return;
            var u = Uint8Array.from(atob(x.dados), function (ch) { return ch.charCodeAt(0); });
            baixadas++;
            return c.put(k, new Response(u, { headers: { 'Content-Type': 'application/pdf' } }));
          }).catch(function () {});
        });
      });
    });
    return cadeia.then(function () { return { total: itens.length, baixadas: baixadas }; });
  }
  /* A SEMANA DE HOJE PRIMEIRO, DEPOIS A ANTERIOR E A PRÓXIMA (Pedro, 27/11/2026: trocar de semana sem espera nem
     "Failed to fetch"). Primeiro as três listas, depois os PDFs, sempre um por vez e em segundo plano. */
  return lista('').then(function (j) {
    if (!j || !j.idiomas) return null;
    var ss = j.semanas || [], i = ss.map(function (x) { return x.id; }).indexOf(j.semana && j.semana.id);
    var viz = [ss[i - 1], ss[i + 1]].filter(Boolean).map(function (x) { return x.id; });
    return caches.open(FISK_CONV_CACHE).then(function (c) {
      /* a própria página e o leitor de PDF, para abrir sem internet */
      fiskGuardarPaginaOffline('conversacao.html');
      var outras = [];
      return viz.reduce(function (p, id) { return p.then(function () { return lista(id).then(function (x) { if (x) outras.push(x); }); }); }, Promise.resolve())
        .then(function () { return pdfs(j, c); })
        .then(function (r) { return outras.reduce(function (p, x) { return p.then(function (acc) { return pdfs(x, c).then(function (q) { return { total: acc.total + q.total, baixadas: acc.baixadas + q.baixadas }; }); }); }, Promise.resolve(r)); });
    });
  }).catch(function () { return null; });
}

/* ── PÁGINA QUE ABRE SEM INTERNET (Pedro, 27/11/2026: conversação e informativo) ─────────────────────────────────
 * Guarda a página (sempre a versão de agora), o kit nas versões (?v=) que ELA pede, o logo e o leitor de PDF no cache
 * 'fisk-conversa-v1'; o sw-conversa.js (registrado pela própria página) serve daqui quando a rede falhar. */
function fiskGuardarPaginaOffline(pagina) {
  if (!window.caches) return Promise.resolve();
  var base = location.href.replace(/[^\/]*([?#].*)?$/, ''), PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/';
  return caches.open('fisk-conversa-v1').then(function (c) {
    var guarda = function (url) { return c.match(url).then(function (r) { if (!r) return fetch(url).then(function (x) { if (x.ok) return c.put(url, x); }).catch(function () {}); }); };
    return Promise.all([guarda(PDFJS + 'pdf.min.js'), guarda(PDFJS + 'pdf.worker.min.js'), guarda(base + 'assets/fisk-logo.png'),
      fetch(base + pagina, { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) return;
        return r.clone().text().then(function (html) {
          return c.put(base + pagina, r).then(function () {
            return Promise.all((html.match(/(?:href|src)="(assets\/[^"]+)"/g) || []).map(function (m) { return guarda(base + m.replace(/^(?:href|src)="|"$/g, '')); }));
          });
        });
      }).catch(function () {})]);
  }).catch(function () {});
}


/* ═══ CARREGAMENTO É ANIMAÇÃO (Pedro, 29/11/2026; regra das secretárias de 09/11: "bolinha girando, nunca texto parado") ═══
   Dezessete páginas mostram "Carregando…" só em texto, num <p>, num <td>, num <span> ou na primeira <option> de um
   <select>. Em vez de mexer em cada uma, o kit marca sozinho: todo elemento-folha cujo texto começa com "Carregando" ou
   "Buscando" ganha `fk-carregando` (a bolinha girando antes do texto), e o <select> que está mostrando uma opção assim
   ganha `fk-sel-carregando` (a bolinha no lugar da setinha). Quando o texto muda, a marca sai. Só a direção até janeiro
   (fiskNovidades); quem pede menos movimento vê a bolinha girando devagar (parada pareceria tela travada). */
(function () {
  if (!fiskNovidades() || !window.MutationObserver) return;
  var RE = /^\s*(Carregando|Buscando)\b/;
  var css = '@keyframes fkGiro{to{transform:rotate(360deg)}}' +
    '.fk-carregando::before{content:"";display:inline-block;vertical-align:-3px;width:16px;height:16px;margin-right:.5rem;border-radius:50%;' +
      'border:2.5px solid rgba(100,116,139,.3);border-top-color:#d81f26;animation:fkGiro .8s linear infinite;box-sizing:border-box}' +
    'body.theme-dark .fk-carregando::before{border-color:rgba(226,232,240,.25);border-top-color:#fde047}' +
    'select.fk-sel-carregando{background-image:url("data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="none" stroke="#cbd5e1" stroke-width="2.5"/>' +
      '<path d="M9 2a7 7 0 0 1 7 7" fill="none" stroke="#d81f26" stroke-width="2.5" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 9 9" to="360 9 9" dur=".8s" repeatCount="indefinite"/></path></svg>') +
      '")!important;background-repeat:no-repeat!important;background-position:right .8rem center!important;background-size:18px 18px!important}' +
    '@media (prefers-reduced-motion:reduce){.fk-carregando::before{animation-duration:2.4s}}';
  function folha(el) { return el.nodeType === 1 && !el.firstElementChild && !/^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|TITLE)$/.test(el.tagName); }
  function marca(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.tagName === 'OPTION' || el.tagName === 'OPTGROUP') el = el.closest('select') || el;
    if (el.tagName === 'SELECT') {
      var o = el.options[el.selectedIndex] || el.options[0];
      var sim = !!(o && RE.test(o.textContent || ''));
      if (sim !== el.classList.contains('fk-sel-carregando')) el.classList.toggle('fk-sel-carregando', sim);
      return;
    }
    if (!folha(el)) return;
    var sim2 = RE.test(el.textContent || '') && (el.textContent || '').length < 90;
    /* quem já tem o seu próprio desenho de espera (um ::before, como o .status.esperando da Minha aula) fica como está */
    if (sim2 && !el.classList.contains('fk-carregando')) { var cb = getComputedStyle(el, '::before').content; if (cb && cb !== 'none' && cb !== 'normal') return; }
    if (sim2 !== el.classList.contains('fk-carregando')) el.classList.toggle('fk-carregando', sim2);
  }
  function varre(raiz) {
    if (!raiz || raiz.nodeType !== 1) return;
    marca(raiz);
    var l = raiz.querySelectorAll('select, p, div, span, td, li, small, b, em, strong, label');
    for (var i = 0; i < l.length; i++) marca(l[i]);
  }
  function liga() {
    var st = document.createElement('style'); st.id = 'fkCarregandoCss'; st.textContent = css; document.head.appendChild(st);
    varre(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i], alvo = m.type === 'characterData' ? m.target.parentElement : m.target;
        marca(alvo);
        if (alvo && alvo.parentElement && alvo.parentElement.tagName === 'SELECT') marca(alvo.parentElement);
        for (var j = 0; j < m.addedNodes.length; j++) varre(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, characterData: true, subtree: true });
    document.addEventListener('change', function (e) { if (e.target && e.target.tagName === 'SELECT') marca(e.target); }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', liga); else liga();
})();

/* ═══ A BUSCA ÚNICA DO HUB: Ctrl+K (Pedro, 29/11/2026, mock-up A: "janela no meio") ═══
   De qualquer página, Ctrl+K (⌘K no Mac) abre uma janela por cima com três grupos:
   · ALUNOS: primeiro os do professor, na hora (fiskBuscaMeusAlunos, sem rede), depois o resto da escola pela mesma
     leitura do Radar do Aluno (alunoBusca). Enter abre o Radar do Aluno daquele RAF.
   · TURMAS: a grade da Minha semana guardada no aparelho (cal:turmas:<nome>). Enter abre a Minha aula já com a turma
     (#t=escola|prof|linha, o mesmo link da célula do card).
   · FERRAMENTAS: as páginas do Hub, pelo nome e por apelidos.
   · ATIVIDADES COMUNICATIVAS (Pedro, 22/12/2026): as do ano inteiro, pelo tema, nível, idioma ou mês. O índice (rota
     conversaIndice) desce uma vez, fica guardado neste computador e é filtrado aqui. Enter abre a atividade na semana dela.
   Setas escolhem, Enter abre (numa aba nova), Esc fecha. Só nas páginas do próprio Hub (o kit também é lido por outros repositórios),
   fora de iframe, com sessão, e só a direção até janeiro (fiskNovidades). */
var FISK_BUSCA_FERR = [
  ['🏠', 'Fisk Hub (início)', 'index.html', 'home inicio'], ['📒', 'Minha aula', 'turma-de-hoje.html', 'turma de hoje planner aula'],
  ['🎯', 'Radar da Turma', 'visao-geral.html', 'visao geral turma'], ['👤', 'Radar do Aluno', 'aluno.html', 'dossie aluno'],
  ['📚', 'Centro de Estudos', 'centro-de-estudos.html', 'learning center plantao tutoria'], ['🗓️', 'Centro de Estudos: frequência', 'tutoria.html', 'frequencia plantao learning center'],
  ['💬', 'Conversações', 'conversacao.html', 'atividade comunicativa ac conversa'],
  ['🔑', 'Answer Keys', 'answer-keys.html', 'gabarito respostas'], ['📄', '2nd Chance', '2nd-chance.html', 'segunda chance prova'],
  ['⏰', 'Termo de Atraso', 'termo-atraso.html', 'atraso termo'], ['🧭', 'E-counseling', 'counseling.html', 'counseling aconselhamento'],
  ['🖨️', 'Central de Pedidos', 'imprimir.html', 'impressao imprimir pedidos'], ['🧪', 'Corretor do MET', 'corretor-met.html', 'met simulado corrigir'],
  ['🎫', 'RAF temporário', 'raf-temporario.html', 'raf provisorio'], ['📸', 'Revisão das evidências', 'revisao-evidencias.html', 'evidencias fotos'],
  ['🤖', 'Buddy Helper', 'buddy.html', 'buddy ia assistente'], ['🎓', 'Treinamentos', 'treinamentos.html', 'videos reuniao'],
  ['📊', 'Boletins', 'boletins.html', 'boletim notas'], ['📱', 'Apps', 'apps.html', 'aplicativos'], ['📺', 'Informativo na TV', 'informativo-tv.html', 'informativo tv'],
  ['📰', 'Notícias da turma', 'noticias.html', 'noticias familia'], ['🗺️', 'Plano de curso', 'plano-curso.html', 'plano curso'],
  ['✅', 'Guia do Checking', 'checking-guia.html', 'checking guia'], ['🧙', 'My Avatar', 'avatar.html', 'avatar personagem']
];
(function () {
  try {
    if (window.top !== window.self) return;
    var meu = document.querySelector('script[src*="fisk-shared.js"]');
    if (!meu || /^https?:/i.test(meu.getAttribute('src') || '')) return;   /* outro repositório lendo o kit */
  } catch (e) { return; }
  var aberto = null, itens = [], sel = 0, seq = 0, timer = null;
  function sem(v) { return String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pode() { var s = fiskSessao(); return !!(s && s.token && fiskNovidades()); }
  function css() {
    if (document.getElementById('fkBuscaCss')) return;
    var st = document.createElement('style'); st.id = 'fkBuscaCss';
    st.textContent =
      '#fkBusca{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.48);display:flex;justify-content:center;align-items:flex-start;padding:12vh 1rem 1rem;font-family:var(--font-body,system-ui,sans-serif)}' +
      '#fkBusca .fb-cx{width:min(640px,100%);background:#fff;color:#14161c;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,.35);overflow:hidden;animation:fbEntra .16s ease-out}' +
      '@keyframes fbEntra{from{transform:translateY(-8px) scale(.98);opacity:0}}' +
      '#fkBusca .fb-in{display:flex;align-items:center;gap:.6rem;padding:.85rem 1rem;border-bottom:1px solid #e2e8f0}' +
      '#fkBusca input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:800 1.08rem var(--font-body,inherit);color:inherit}' +
      '#fkBusca .fb-k{font:800 .7rem var(--font-body,inherit);background:#eef2f8;color:#475569;border-radius:6px;padding:.2rem .45rem;border:0;cursor:pointer}' +
      '#fkBusca .fb-l{max-height:min(60vh,460px);overflow:auto;padding:.2rem 0 .5rem}' +
      '#fkBusca .fb-g{padding:.55rem 1rem .2rem;font:900 .66rem var(--font-body,inherit);letter-spacing:.06em;text-transform:uppercase;color:#d81f26}' +
      '#fkBusca .fb-i{display:flex;align-items:center;gap:.6rem;width:100%;border:0;background:none;text-align:left;padding:.5rem 1rem;font:700 .92rem var(--font-body,inherit);color:inherit;cursor:pointer}' +
      '#fkBusca .fb-i .fb-ic{width:28px;height:28px;flex:none;border-radius:8px;display:inline-grid;place-items:center;background:#eef2f8;font-size:.9rem}' +
      '#fkBusca .fb-i .fb-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#fkBusca .fb-i small{margin-left:auto;flex:none;color:#64748b;font-weight:700;font-size:.76rem;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#fkBusca .fb-i.on{background:#eef3ff;box-shadow:inset 3px 0 #1d3685}' +
      '#fkBusca .fb-v{padding:1rem;color:#64748b;font-weight:700;font-size:.9rem}' +
      '#fkBusca .fb-pe{display:flex;gap:1rem;padding:.5rem 1rem;border-top:1px solid #e2e8f0;color:#64748b;font:700 .74rem var(--font-body,inherit)}' +
      'body.theme-dark #fkBusca .fb-cx{background:#161b26;color:#e4e7ec}body.theme-dark #fkBusca .fb-in,body.theme-dark #fkBusca .fb-pe{border-color:#2a3242}' +
      'body.theme-dark #fkBusca .fb-k,body.theme-dark #fkBusca .fb-i .fb-ic{background:#232b3b;color:#cbd5e1}body.theme-dark #fkBusca .fb-i.on{background:#1e2a44;box-shadow:inset 3px 0 #7cb3ff}' +
      'body.theme-dark #fkBusca .fb-g{color:#f87171}' +
      /* no celular o detalhe desce para baixo do nome, que aparece inteiro (o nível fica no fim dele) */
      '@media (max-width:560px){#fkBusca .fb-i{display:grid;grid-template-columns:28px 1fr;column-gap:.6rem}#fkBusca .fb-i .fb-ic{grid-row:1/span 2}#fkBusca .fb-i .fb-n{white-space:normal;align-self:end}' +
      '#fkBusca .fb-i .fb-n:last-child{grid-row:1/span 2;align-self:center}#fkBusca .fb-i small{margin:0;max-width:none;grid-column:2}}' +
      '@media (prefers-reduced-motion:reduce){#fkBusca .fb-cx{animation:none}}';
    document.head.appendChild(st);
  }
  function turmas() {
    var s = fiskSessao() || {}, nomes = [s.name], out = [];
    try { var va = JSON.parse(localStorage.getItem('fisk_actas') || 'null'); if (va && va.name) nomes.unshift(va.name); } catch (e) {}
    nomes.forEach(function (n) {
      if (!n || out.length) return;
      try { var g = JSON.parse(localStorage.getItem('cal:turmas:' + fiskInfvNP(n)) || 'null'); (g && g.t || []).forEach(function (t) { if (t && t.linha) out.push(t); }); } catch (e) {}
    });
    return out;
  }
  function ferramentas(q) {
    return FISK_BUSCA_FERR.filter(function (f) { return !q || sem(f[1] + ' ' + f[3]).indexOf(q) > -1; })
      .map(function (f) { return { g: 'Ferramentas', ic: f[0], n: f[1], d: '', url: f[2] }; });
  }
  function daTurma(t) {
    return { g: 'Turmas', ic: '📒', n: t.titulo || ('Turma ' + t.linha), d: [t.escola, t.prof].filter(Boolean).join(' · ') + ' · Minha aula',
      url: 'turma-de-hoje.html#t=' + encodeURIComponent([t.escola, t.prof, t.linha].join('|')) };
  }
  function doAluno(a, meu) {
    return { g: 'Alunos', ic: '👤', n: a.name || a.nome || a.raf, d: [a.turma, meu ? 'sua turma' : (a.escola || ''), 'Radar'].filter(Boolean).join(' · '),
      url: 'aluno.html#raf=' + encodeURIComponent(a.raf), raf: a.raf };
  }
  /* ── as atividades comunicativas ── */
  var CH_IND = 'conv:indice', IND_VALE = 30 * 6e4, indice = null, indPede = null, indFalhou = false;
  var NIV = { Basic: 'basico', Intermediate: 'intermediario intermedio', Advanced: 'avancado avanzado', Todos: 'all levels' };
  var MES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  /* o professor pensa em português e a atividade está em inglês ou espanhol: [no nome, como se procura] */
  var TEMAS = [[/birthday|cumple/, 'aniversario'], [/christmas|navidad/, 'natal'], [/easter|pascua/, 'pascoa'], [/halloween/, 'dia das bruxas'], [/carniva|mardi/, 'carnaval'],
    [/valentine|enamorados/, 'dia dos namorados'], [/independence|4th of july/, 'independencia'], [/thanksgiving/, 'acao de gracas'], [/winter|invierno/, 'inverno'], [/summer|verano/, 'verao'],
    [/vacation|vacaciones|holiday/, 'ferias viagem'], [/travel|viaje|airport/, 'viagem'], [/breakfast|desayuno/, 'cafe da manha comida'], [/food|eating|comer|comida|restaurant/, 'comida restaurante'],
    [/doctor|medico|health/, 'medico saude'], [/family|familia/, 'familia'], [/song|cancion|music/, 'musica'], [/trailer|movie|pelicula/, 'filme cinema'], [/dogs?\b|cats?\b|animal|pets?\b/, 'animais bichos'],
    [/work talks|\bjobs?\b|trabajo/, 'trabalho'], [/school|escuela/, 'escola'], [/earth day|planet/, 'dia da terra planeta'], [/ice age/, 'era do gelo'], [/football|soccer|futbol|world cup/, 'futebol']];
  var MUDAS = /^(a|o|as|os|de|do|da|dos|das|e|em|para|atividades?|comunicativas?|ac|acs|nivel)$/;
  function indLe() { if (!indice) try { indice = JSON.parse(localStorage.getItem(CH_IND) || 'null'); } catch (e) {} return indice; }
  function indPrepara() {   /* o guardado vale na hora; velho ou ausente, busca por trás e redesenha */
    var g = indLe(), s = fiskSessao() || {};
    if ((g && Date.now() - g.lido < IND_VALE) || indPede) return;
    indFalhou = false;
    indPede = fiskFetch(FISK_HUB_EP, { action: 'conversaIndice', token: s.token }, { timeoutMs: 60000 }).then(function (r) { return r.json ? r.json() : r; })
      .then(function (r) { if (!r || !r.ok || !r.itens) throw 0; indice = { lido: Date.now(), itens: r.itens }; try { localStorage.setItem(CH_IND, JSON.stringify(indice)); } catch (e) {} })
      .catch(function () { indFalhou = true; })
      .then(function () { indPede = null; if (aberto && aoChegar) aoChegar(); });
  }
  var aoChegar = null;
  function doConversationMaker() {   /* as que o professor criou e o acervo dos colegas: a cópia que a Conversação já guardou aqui */
    var out = [], vistos = {};
    [['conv:minhas', 'Minhas conversações'], ['conv:acervo', 'Acervo dos professores']].forEach(function (c) {
      try { (JSON.parse(localStorage.getItem(c[0]) || '[]') || []).forEach(function (m) { if (m && m.id && !vistos[m.id]) { vistos[m.id] = 1; out.push({ id: m.id, n: m.nome, l: [m.nivel, m.perfil].filter(Boolean), i: '', g: c[1], cm: 1 }); } }); } catch (e) {}
    });
    return out;
  }
  function nomeAtiv(x) { return String(x.t || x.n || '').replace(/^Ac\s*-\s*/i, '').replace(/^\d+\s*[-–—]\s*/, '').replace(/\s*[-–—]\s*Pedro Luz.*$/i, ''); }
  function atividades(q) {
    var ps = q.split(/[^a-z0-9]+/).filter(function (p) { return p && !MUDAS.test(p); }), hoje = new Date().toISOString().slice(0, 10); if (ps.join('').length < 3) return [];   /* duas letras ainda são começo de nome de aluno */
    return ((indLe() || {}).itens || []).concat(doConversationMaker()).filter(function (x) {
      if (!x._b) { var m = +String(x.m || '').slice(5, 7);
        var nm = sem(x.t + ' ' + x.n);
        x._b = ' ' + sem([x.t, x.n, x.g, x.i, x.i === 'English' ? 'ingles' : x.i === 'Español' ? 'espanhol' : '', TEMAS.filter(function (c) { return c[0].test(nm); }).map(function (c) { return c[1]; }).join(' '), x.w, m ? MES[m - 1] : '', (x.l || []).map(function (l) { return l + ' ' + (NIV[l] || ''); }).join(' ')].join(' ')).replace(/[^a-z0-9]+/g, ' '); }
      return ps.every(function (p) { return x._b.indexOf(' ' + p) > -1; });
    }).sort(function (a, b) {   /* a desta semana e as próximas primeiro, na ordem do ano; depois as que passaram, da mais nova à mais velha */
      var fa = !a.cm && a.b >= hoje, fb = !b.cm && b.b >= hoje;
      return (a.cm ? 1 : 0) - (b.cm ? 1 : 0) || (fb ? 1 : 0) - (fa ? 1 : 0) || (fa ? 1 : -1) * String(a.a || '').localeCompare(String(b.a || '')) || nomeAtiv(a).localeCompare(nomeAtiv(b));
    });
  }
  function daAtividade(x) {
    var d = function (iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); };
    var quando = x.cm ? x.g : x.g === 'Level Check' ? 'Level Check · ' + d(x.b).slice(3) + '/' + x.a.slice(0, 4) : (x.w ? x.w + ' · ' : '') + d(x.a) + ' a ' + d(x.b) + (x.a.slice(0, 4) !== String(new Date().getFullYear()) ? '/' + x.b.slice(0, 4) : '');
    /* PowerPoint ainda sem a versão de cliques não abre: leva à semana dele */
    var url = 'conversacao.html?' + (x.p ? '' : 'id=' + encodeURIComponent(x.id) + '&') + (x.cm ? '' : 'semana=' + encodeURIComponent(x.s) + '&mes=' + x.m + '&n=' + encodeURIComponent(x.n));
    return { g: 'Atividades comunicativas', ic: '💬', n: nomeAtiv(x), d: quando + (x.p ? ' · em preparação' : ''), url: url.replace(/&$/, '') };
  }
  function pinta(lista, aviso) {
    if (!aberto) return;
    itens = lista; if (sel >= itens.length) sel = Math.max(0, itens.length - 1);
    var html = '', g = '';
    itens.forEach(function (it, i) {
      if (it.g !== g) { g = it.g; html += '<div class="fb-g">' + esc(g) + '</div>'; }
      html += '<button type="button" class="fb-i' + (i === sel ? ' on' : '') + '" data-i="' + i + '"><span class="fb-ic" aria-hidden="true">' + it.ic + '</span><span class="fb-n">' + esc(it.n) + '</span>' + (it.d ? '<small>' + esc(it.d) + '</small>' : '') + '</button>';
    });
    if (aviso) html += '<div class="fb-v">' + esc(aviso) + '</div>';
    aberto.querySelector('.fb-l').innerHTML = html || '<div class="fb-v">Nada com esse nome.</div>';
    var on = aberto.querySelector('.fb-i.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  }
  /* O TELEFONE (Pedro, 30/11/2026: "copiar o telefone de um responsável que me mandou mensagem, colar na caixa e descobrir de
     quem é"). Sem letra e com 8 dígitos ou mais, a caixa procura o número no card das duas escolas (rota contatoBusca,
     Contatos.js): o responsável, o pedagógico ou o próprio aluno. O resultado abre a Ficha do aluno. */
  function ehFone(t) { return !/[a-z]/i.test(t) && String(t).replace(/\D/g, '').length >= 8; }
  function buscaFone(bruto, minha) {
    pinta([], 'Procurando o telefone no card das duas escolas…');
    clearTimeout(timer);
    timer = setTimeout(function () {
      var s = fiskSessao() || {};
      fiskFetch(FISK_HUB_EP, { action: 'contatoBusca', token: s.token, q: bruto }).then(function (r) { return r.json ? r.json() : r; })
        .then(function (r) {
          if (minha !== seq || !aberto) return;
          var l = (r && r.achados) || [];
          pinta(l.map(function (a) {
            var DOAL = { aluno: 'o próprio aluno', 'aluno-maior': 'o próprio aluno (maior de idade)', 'resp-proprio': 'o próprio aluno, responsável por si' };
            var doAl = !!DOAL[a.quem];
            var nome = doAl ? a.aluno + ' · ' + DOAL[a.quem] : (a.nome || 'sem nome no card') + ' · ' + (a.rotulo || 'Responsável').toLowerCase() + ' de ' + a.aluno;
            return { g: 'Telefone ' + (l[0] && l[0].fone || ''), ic: doAl ? '👤' : '👪', n: nome,
                     d: [a.turma, a.escola, a.ativo ? '' : 'não está ativo'].filter(Boolean).join(' · '), url: 'aluno.html#raf=' + encodeURIComponent(a.raf), raf: a.raf };
          }), l.length ? (r.parcial ? 'Uma das escolas não respondeu agora: pode faltar resultado.' : '') : 'Este telefone não está no card de nenhum aluno.');
        })
        .catch(function () { if (minha === seq && aberto) pinta([], 'Sem conexão para procurar o telefone.'); });
    }, 300);
  }
  function busca() {
    var bruto = aberto.querySelector('input').value.trim(), q = sem(bruto), minha = ++seq;
    if (ehFone(bruto)) { buscaFone(bruto, minha); return; }
    var tl = turmas().filter(function (t) { return !q || sem([t.titulo, t.escola, t.prof].join(' ')).indexOf(q) > -1; }).slice(0, q ? 6 : 8).map(daTurma);
    var fl = ferramentas(q).slice(0, q ? 8 : 6);
    if (q.length < 2) { aoChegar = null; pinta(tl.concat(fl), ''); return; }
    indPrepara();
    var LIM = 10, at = atividades(q), ult = 'Procurando alunos…';
    function avisoAt() { return [ult, indPede && !indLe() ? 'Procurando as atividades…' : '', indFalhou && !indLe() ? 'Não consegui ler as atividades comunicativas agora.' : '',
      at.length > LIM ? 'Mais ' + (at.length - LIM) + (at.length - LIM === 1 ? ' atividade' : ' atividades') + ': escreva também o nível, o idioma ou o mês.' : ''].filter(Boolean).join(' '); }
    function tudo() { return alunos.concat(tl, at.slice(0, LIM).map(daAtividade), fl); }
    var alunos = [], vistos = {};
    function junta(l, meu) { (l || []).forEach(function (a) { if (a && a.raf && !vistos[a.raf] && alunos.length < 8) { vistos[a.raf] = 1; alunos.push(doAluno(a, meu)); } }); }
    aoChegar = function () { if (minha !== seq) return; at = atividades(q); pinta(tudo(), avisoAt()); };
    pinta(tudo(), avisoAt());
    var fim = 0;
    function passo(aviso) { if (minha !== seq || !aberto) return; ult = aviso; pinta(tudo(), avisoAt()); }
    (typeof fiskBuscaMeusAlunos === 'function' ? fiskBuscaMeusAlunos(bruto) : Promise.resolve([])).then(function (l) { junta(l, true); if (!fim) passo('Procurando na escola…'); });
    clearTimeout(timer);
    timer = setTimeout(function () {
      var s = fiskSessao() || {};
      fiskFetch(FISK_HUB_EP, { action: 'alunoBusca', token: s.token, q: bruto }).then(function (r) { return r.json ? r.json() : r; })
        .then(function (r) { fim = 1; junta(r && r.alunos, false); passo(''); })
        .catch(function () { fim = 1; passo(alunos.length ? '' : 'Sem conexão para buscar alunos da escola.'); });
    }, 220);
  }
  /* o resultado abre em OUTRA aba (Pedro, 29/11/2026: "claro que abriria numa outra aba"): o professor não perde a tela em
     que estava. Se o navegador barrar a aba nova, abre aqui mesmo. */
  function abreItem(it) {
    if (!it) return; fecha();
    var w = null; try { w = window.open(it.url, '_blank'); if (w) w.opener = null; } catch (e) {}
    if (!w) location.href = it.url;
  }
  function fecha() { if (!aberto) return; aberto.remove(); aberto = null; document.documentElement.style.overflow = ''; }
  function abre() {
    if (aberto || !pode()) return;
    css(); sel = 0;
    aberto = document.createElement('div'); aberto.id = 'fkBusca'; aberto.setAttribute('role', 'dialog'); aberto.setAttribute('aria-modal', 'true'); aberto.setAttribute('aria-label', 'Buscar no Hub');
    aberto.innerHTML = '<div class="fb-cx"><div class="fb-in"><span aria-hidden="true">🔎</span><input type="search" autocomplete="off" spellcheck="false" placeholder="Aluno, turma, atividade, telefone ou ferramenta" aria-label="Buscar no Hub"><button type="button" class="fb-k" data-x>Esc</button></div>' +
      '<div class="fb-l" role="listbox"></div><div class="fb-pe"><span>↑ ↓ escolhe</span><span>Enter abre em outra aba</span><span>Esc fecha</span></div></div>';
    document.body.appendChild(aberto); document.documentElement.style.overflow = 'hidden';
    var inp = aberto.querySelector('input');
    inp.addEventListener('input', function () { sel = 0; busca(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!itens.length) return; sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + itens.length) % itens.length; pinta(itens, ''); }
      else if (e.key === 'Enter') { e.preventDefault(); abreItem(itens[sel]); }
    });
    aberto.addEventListener('click', function (e) {
      if (e.target === aberto || e.target.closest('[data-x]')) return fecha();
      var b = e.target.closest('.fb-i'); if (b) abreItem(itens[+b.dataset.i]);
    });
    aberto.addEventListener('mousemove', function (e) { var b = e.target.closest('.fb-i'); if (b && +b.dataset.i !== sel) { sel = +b.dataset.i; aberto.querySelectorAll('.fb-i').forEach(function (x, i) { x.classList.toggle('on', i === sel); }); } });
    busca(); inp.focus(); indPrepara();
    try { fiskRegistrarUso('Busca do Hub', 'busca-hub'); } catch (e) {}
  }
  window.fiskBuscaAbre = abre;
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && (e.key === 'k' || e.key === 'K')) { if (!pode()) return; e.preventDefault(); aberto ? fecha() : abre(); }
    else if (e.key === 'Escape' && aberto) { e.preventDefault(); fecha(); }
  }, true);
})();

/* ═══ OS AVISOS NO DESENHO DA CASA (Pedro, 29/11/2026: "nada de alert/confirm") ═══
   fiskAviso(texto) e fiskConfirma(texto, { sim, nao }) trocam o alert e o confirm do navegador por um cartão branco no meio
   da tela, com o botão verde da ação. Os dois devolvem Promise (o fiskConfirma resolve true ou false), então quem
   pergunta faz `if (!(await fiskConfirma('…'))) return;`. Enter confirma, Esc cancela. Para quem não é da direção,
   até janeiro, continuam o alert e o confirm de sempre (fiskNovidades). */
function fiskAviso(texto, opts) { return fiskCaixa_(texto, Object.assign({ so: true }, opts || {})).then(function () {}); }
function fiskConfirma(texto, opts) { return fiskCaixa_(texto, opts || {}); }
function fiskCaixa_(texto, o) {
  if (!fiskNovidades() || !document.body) return Promise.resolve(o.so ? (window.alert(texto), true) : window.confirm(texto));
  return new Promise(function (res) {
    if (!document.getElementById('fkCaixaCss')) {
      var st = document.createElement('style'); st.id = 'fkCaixaCss';
      st.textContent = '#fkCaixa{position:fixed;inset:0;z-index:2147483100;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:1rem;font-family:var(--font-body,system-ui,sans-serif)}' +
        '#fkCaixa .fc-cx{width:min(440px,100%);background:#fff;color:#14161c;border-radius:18px;padding:1.3rem 1.3rem 1.1rem;box-shadow:0 24px 60px rgba(0,0,0,.3);animation:fcEntra .16s ease-out}' +
        '@keyframes fcEntra{from{transform:scale(.96);opacity:0}}' +
        '#fkCaixa p{margin:0 0 1.1rem;font-weight:700;line-height:1.5;white-space:pre-line}' +
        '#fkCaixa .fc-bt{display:flex;gap:.6rem;justify-content:flex-end;flex-wrap:wrap}' +
        '#fkCaixa button{border:0;border-radius:999px;font:900 .92rem var(--font-body,inherit);padding:.65rem 1.2rem;min-height:44px;cursor:pointer}' +
        '#fkCaixa .fc-sim{background:#31a889;color:#fff;box-shadow:0 4px 0 #1f7a63}' +
        '#fkCaixa .fc-nao{background:#fff;color:#334155;border:1.5px solid #cbd5e1}' +
        'body.theme-dark #fkCaixa .fc-cx{background:#161b26;color:#e4e7ec}body.theme-dark #fkCaixa .fc-nao{background:#161b26;color:#cbd5e1;border-color:#344054}' +
        '@media (prefers-reduced-motion:reduce){#fkCaixa .fc-cx{animation:none}}';
      document.head.appendChild(st);
    }
    var antes = document.activeElement, cx = document.createElement('div');
    cx.id = 'fkCaixa'; cx.setAttribute('role', o.so ? 'alertdialog' : 'dialog'); cx.setAttribute('aria-modal', 'true');
    var p = document.createElement('p'); p.textContent = String(texto == null ? '' : texto);
    var cc = document.createElement('div'); cc.className = 'fc-cx'; cc.appendChild(p);
    var bt = document.createElement('div'); bt.className = 'fc-bt';
    var nao = null;
    if (!o.so) { nao = document.createElement('button'); nao.type = 'button'; nao.className = 'fc-nao'; nao.textContent = o.nao || 'Cancelar'; bt.appendChild(nao); }
    var sim = document.createElement('button'); sim.type = 'button'; sim.className = 'fc-sim'; sim.textContent = o.sim || (o.so ? 'Entendi' : 'Sim, continuar'); bt.appendChild(sim);
    cc.appendChild(bt); cx.appendChild(cc); document.body.appendChild(cx);
    function fim(v) { document.removeEventListener('keydown', tecla, true); cx.remove(); try { if (antes && antes.focus) antes.focus(); } catch (e) {} res(v); }
    function tecla(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fim(!!o.so); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); fim(true); } }
    sim.addEventListener('click', function () { fim(true); });
    if (nao) nao.addEventListener('click', function () { fim(false); });
    cx.addEventListener('click', function (e) { if (e.target === cx) fim(!!o.so); });
    document.addEventListener('keydown', tecla, true);
    sim.focus();
  });
}

/* ═══ O HERO NOVO: O BALÃO E O ÍCONE DA FERRAMENTA (Pedro, 29/11/2026, mock-up aprovado) ═══
   O desenho mora no fisk-shared.css (html.fk-novo .hero). Aqui: o logo do topo vira o balão oficial da Fisk, e nas
   páginas que têm card na home o título ganha, ao lado, o ícone quadrado na cor daquele card (FISK_HERO_ICONES, gerado
   por scripts/hero-icones.js). Só a direção até janeiro (fiskNovidades). */
/* HERO-ICONES:INICIO */
/* gerado por scripts/hero-icones.js a partir dos cards da home; não edite à mão */
var FISK_HERO_ICONES = {"turma-de-hoje.html":{"cor":"#d4e909","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><circle cx=\"8\" cy=\"8\" r=\"3\" stroke=\"currentColor\" stroke-width=\"1.5\"/><circle cx=\"16.5\" cy=\"9.5\" r=\"2.5\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M2.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M14.5 18.5c.3-2.4 2-4 4.5-4 1.2 0 2.2.4 3 1\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M17 3.5l1 1 2-2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"},"conversacao.html":{"cor":"#16a34a","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M4 5.5h12a2 2 0 0 1 2 2V13a2 2 0 0 1-2 2H9l-4 3.5V15H4a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M20 9h.5a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-1.5 1.5H20v2.5L17 17h-4\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M7 9.5h6M7 12h4\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></svg>"},"leitura-turma.html":{"cor":"#d81f26","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M12 6.5C10.2 5.2 7.6 4.7 4 5v13c3.6-.3 6.2.2 8 1.5 1.8-1.3 4.4-1.8 8-1.5V5c-3.6-.3-6.2.2-8 1.5z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M12 6.5v13\" stroke=\"currentColor\" stroke-width=\"1.5\"/></svg>"},"wrapped.html":{"cor":"#d81f26","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><rect x=\"6\" y=\"2.5\" width=\"12\" height=\"19\" rx=\"2.5\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M8.5 5h7\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M12 9.2l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4L12 9.2z\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linejoin=\"round\"/></svg>"},"centro-de-estudos.html":{"cor":"#15803D","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M3 9.5L12 5l9 4.5-9 4.5-9-4.5z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M7 11.6v4.2c1.4 1.3 3 1.9 5 1.9s3.6-.6 5-1.9v-4.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21 9.5v5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></svg>"},"termo-atraso.html":{"cor":"#0B5394","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M6 2.5h9l4 4v14.5a1 1 0 01-1 1H6a1 1 0 01-1-1v-17.5a1 1 0 011-1z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M15 2.5v4h4\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><circle cx=\"12\" cy=\"14\" r=\"3\" stroke=\"currentColor\" stroke-width=\"1.4\"/><path d=\"M12 12.5v1.5l1 1\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"},"counseling.html":{"cor":"#9D174D","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M4 5.5a1.5 1.5 0 011.5-1.5h13A1.5 1.5 0 0120 5.5v9a1.5 1.5 0 01-1.5 1.5H9l-5 4v-14.5z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M12 12.6c-1.6-1.2-3-2.1-3-3.4a1.6 1.6 0 013-.8 1.6 1.6 0 013 .8c0 1.3-1.4 2.2-3 3.4z\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linejoin=\"round\"/></svg>"},"2nd-chance.html":{"cor":"#d81f26","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M6 2.5h9l4 4v14.5a1 1 0 01-1 1H6a1 1 0 01-1-1v-17.5a1 1 0 011-1z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M15 2.5v4h4\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M9 15a3 3 0 104.24-2.74\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\"/><polyline points=\"11.5,10.5 9.5,12.5 11.5,12.5\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"},"boletins.html":{"cor":"#B45309","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><circle cx=\"12\" cy=\"8\" r=\"6.25\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M12 3.5l1.2 2.6 2.8.35-2 2 .5 2.85L12 9.9l-2.5 1.4.5-2.85-2-2 2.8-.35L12 3.5z\" fill=\"currentColor\"/><path d=\"M8.5 13.5L7 21l5-2 5 2-1.5-7.5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/></svg>"},"imprimir.html":{"cor":"#334155","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M7 8V3.5h10V8\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><rect x=\"3.5\" y=\"8\" width=\"17\" height=\"8.5\" rx=\"2\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M7 14h10v6.5H7z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M9.5 17h5\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\"/><circle cx=\"17\" cy=\"11\" r=\".9\" fill=\"currentColor\"/></svg>"},"raf-temporario.html":{"cor":"#0F766E","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M3 7.5A1.5 1.5 0 014.5 6h15A1.5 1.5 0 0121 7.5V10a2 2 0 000 4v2.5a1.5 1.5 0 01-1.5 1.5h-15A1.5 1.5 0 013 16.5V14a2 2 0 000-4V7.5z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M15 6.5v11\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-dasharray=\"1.6 1.6\"/><circle cx=\"9\" cy=\"12\" r=\"2.2\" stroke=\"currentColor\" stroke-width=\"1.4\"/><path d=\"M9 10.9v1.1l.8.6\" stroke=\"currentColor\" stroke-width=\"1.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"},"avatar.html":{"cor":"#d81f26","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M12 2.5l8 4.4v9.2l-8 4.4-8-4.4V6.9z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M4 6.9l8 4.4 8-4.4M12 11.3v9.2\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linejoin=\"round\"/></svg>"},"noticias.html":{"cor":"#1d3685","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\" stroke=\"currentColor\" stroke-width=\"1.5\"/><circle cx=\"8.5\" cy=\"10\" r=\"1.6\" stroke=\"currentColor\" stroke-width=\"1.4\"/><path d=\"M3.5 17l5-4.5 3.5 3 3-2.5 5.5 4.5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/></svg>"},"corretor-met.html":{"cor":"#0EA5A0","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><rect x=\"4\" y=\"2.5\" width=\"16\" height=\"19\" rx=\"1.5\" stroke=\"currentColor\" stroke-width=\"1.5\"/><circle cx=\"8.5\" cy=\"7.5\" r=\"1.4\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"7.5\" r=\"1.4\" stroke=\"currentColor\" stroke-width=\"1.2\"/><circle cx=\"15.5\" cy=\"7.5\" r=\"1.4\" stroke=\"currentColor\" stroke-width=\"1.2\"/><circle cx=\"8.5\" cy=\"12\" r=\"1.4\" stroke=\"currentColor\" stroke-width=\"1.2\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\" stroke=\"currentColor\" stroke-width=\"1.2\"/><circle cx=\"15.5\" cy=\"12\" r=\"1.4\" fill=\"currentColor\"/><path d=\"M8 17.5l2 2 4-4\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"},"answer-keys.html":{"cor":"#0F766E","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><circle cx=\"8\" cy=\"16\" r=\"4.2\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M10.9 13L20.5 3.5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M15.6 8.3l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M18.1 5.8l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></svg>"},"hogwarts.html":{"cor":"#d4af37","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M4 19.5c2.2-1.1 4.4-1.6 8-1.6s5.8.5 8 1.6\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M12 18V8.4\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M12 8.4C10.4 6.6 8.7 5.6 6.6 5.2c-.5-.1-.9.3-.8.8.4 2 1.3 3.7 3 5.2\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M12 8.4c1.6-1.8 3.3-2.8 5.4-3.2.5-.1.9.3.8.8-.4 2-1.3 3.7-3 5.2\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M16.8 3.2l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5.5-1.2z\" fill=\"currentColor\"/></svg>"},"tutoria.html":{"cor":"#15803D","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M3 9.5L12 5l9 4.5-9 4.5-9-4.5z\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M7 11.6v4.2c1.4 1.3 3 1.9 5 1.9s3.6-.6 5-1.9v-4.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21 9.5v5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></svg>"},"answer-keys-livro.html":{"cor":"#0F766E","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><circle cx=\"8\" cy=\"16\" r=\"4.2\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M10.9 13L20.5 3.5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M15.6 8.3l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M18.1 5.8l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></svg>"},"answer-keys-provas.html":{"cor":"#0F766E","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><circle cx=\"8\" cy=\"16\" r=\"4.2\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M10.9 13L20.5 3.5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M15.6 8.3l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M18.1 5.8l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></svg>"},"answer-keys-review.html":{"cor":"#0F766E","svg":"<svg viewBox=\"0 0 24 24\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><circle cx=\"8\" cy=\"16\" r=\"4.2\" stroke=\"currentColor\" stroke-width=\"1.5\"/><path d=\"M10.9 13L20.5 3.5\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M15.6 8.3l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/><path d=\"M18.1 5.8l2.2 2.2\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"/></svg>"}};
/* HERO-ICONES:FIM */
(function () {
  function vai() {
    if (!fiskNovidades()) return;
    var hero = document.querySelector('header.hero, .hero'); if (!hero) return;
    var logo = hero.querySelector('.hero-logo');
    if (logo && !logo.classList.contains('fk-bal')) {
      var src = logo.getAttribute('src') || '';
      logo.setAttribute('src', src.replace(/fisk-logo[^\/]*\.png(\?.*)?$/, 'fisk-logo-balao-360.png'));
      logo.classList.add('fk-bal');
    }
    var pag = (location.pathname.split('/').pop() || 'index.html'), ic = (typeof FISK_HERO_ICONES === 'object' && FISK_HERO_ICONES[pag]) || null;
    var h1 = hero.querySelector('h1');
    if (ic && h1 && !hero.querySelector('.fk-hero-tit')) {
      var w = document.createElement('div'); w.className = 'fk-hero-tit';
      var q = document.createElement('span'); q.className = 'fk-hero-ic'; q.setAttribute('aria-hidden', 'true'); q.style.background = ic.cor; q.innerHTML = ic.svg;
      h1.parentNode.insertBefore(w, h1); w.appendChild(q); w.appendChild(h1);
    }
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vai); else vai(); } catch (e) {}
})();

/* ═══ O ALUNO EM ATENÇÃO: A REGRA ÚNICA (Pedro, 29/11/2026) ═══
   A Minha aula põe o selo vermelho no card (seloRisco) e a home conta quantos alunos da próxima aula estão assim; as duas
   usam estas funções, para nunca discordarem. `d` é o que o plannerTurma devolve para o aluno ({ situacao, planner }).
   · fiskSemAtendimento(d) → { aulas, desde } ou null: aulas dadas desde a última marca de professor ou Checking. Sem
     nenhum atendimento registrado não conta (no dia do lançamento ninguém tinha marca; auditoria de 15/09/2026).
   · fiskRiscoAluno(a, d, hojeIso) → os motivos: 2+ faltas SEGUIDAS até hoje, 4+ aulas de atraso, 3+ aulas sem
     atendimento. Vazio = em dia. */
function fiskSemAtendimento(d) {
  d = d || {}; var pl = d.planner || {}, ultimo = 0;
  Object.keys(pl.itens || {}).forEach(function (id) {
    var it = pl.itens[id] || {};
    if (it.ant === 1) return;
    [[it.pq, it.pt], [it.aq, it.at]].forEach(function (par) {
      if (par[0] && String(par[0]).trim() && String(par[0]).trim().toUpperCase() !== 'ANTES DO PLANNER') ultimo = Math.max(ultimo, Number(par[1]) || 0);
    });
  });
  Object.keys(pl.checking || {}).forEach(function (k) { ultimo = Math.max(ultimo, Number((pl.checking[k] || {}).quando) || 0); });
  var cels = ((d.situacao || {}).cels || []).filter(function (c) { return c.s === 'dada' && c.d; });
  if (!cels.length || !ultimo) return null;
  var iso = new Date(ultimo); iso = iso.getFullYear() + '-' + ('0' + (iso.getMonth() + 1)).slice(-2) + '-' + ('0' + iso.getDate()).slice(-2);
  var depois = cels.filter(function (c) { return c.d > iso; }).length;
  return depois ? { aulas: depois, desde: iso } : null;
}
function fiskRiscoAluno(a, d, hoje) {
  d = d || {}; a = a || {}; var mot = [];
  var cels = ((d.situacao || {}).cels || []).filter(function (c) { return c && c.d && c.d <= hoje && (c.s === 'dada' || c.s === 'falta'); })
    .sort(function (x, y) { return x.d < y.d ? -1 : x.d > y.d ? 1 : 0; });
  var seg = 0; for (var i = cels.length - 1; i >= 0 && cels[i].s === 'falta'; i--) seg++;
  if (seg >= 2) mot.push(seg + ' faltas seguidas');
  var atras = typeof a.aulasAtraso === 'number' ? a.aulasAtraso : (typeof (d.situacao || {}).atraso === 'number' ? d.situacao.atraso : 0);
  if (atras >= 4) mot.push(atras + ' aulas atrás');
  var sa = fiskSemAtendimento(d); if (sa && sa.aulas >= 3) mot.push('sem atendimento há ' + sa.aulas + ' aulas');
  return mot;
}

/* A TURMA NUMA JANELA NO MEIO DA TELA (Pedro, 05/12/2026: "quando o professor clicar numa aula no calendário, abrir aquela
   página com anotações e o radar da turma, igual à Minha semana"). Abre a gaveta da Minha semana (calendario.html no modo
   ?aula=1, que mostra só a turma) por cima de tudo; fecha no ×, no Esc, clicando fora ou quando a página avisa. */
function fiskAbreAulaModal(url) {
  var velho = document.getElementById('fkAulaModal'); if (velho) velho.remove();
  if (!document.getElementById('fkAulaModalCss')) {
    var st = document.createElement('style'); st.id = 'fkAulaModalCss';
    st.textContent = '#fkAulaModal{position:fixed;inset:0;z-index:99990;display:grid;place-items:center;background:rgba(12,14,20,.5);backdrop-filter:blur(1.5px);animation:fkAuIn .18s ease}' +
      '#fkAulaModal iframe{width:min(680px,94vw);height:min(860px,90vh);border:0;border-radius:18px;background:#fff;box-shadow:0 24px 64px rgba(0,0,0,.35)}' +
      '@keyframes fkAuIn{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion: reduce){#fkAulaModal{animation:none}}';
    document.head.appendChild(st);
  }
  var m = document.createElement('div'); m.id = 'fkAulaModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Turma');
  var f = document.createElement('iframe'); f.src = url; f.title = 'Turma'; m.appendChild(f);
  function fecha() { m.remove(); document.removeEventListener('keydown', esc); window.removeEventListener('message', msg); }
  function esc(e) { if (e.key === 'Escape') fecha(); }
  function msg(e) { if (e.origin === location.origin && e.source === f.contentWindow && e.data && e.data.fiskAulaFecha) fecha(); }
  m.addEventListener('click', function (e) { if (e.target === m) fecha(); });
  document.addEventListener('keydown', esc); window.addEventListener('message', msg);
  document.body.appendChild(m); setTimeout(function () { try { f.focus(); } catch (e) {} }, 50);
}
