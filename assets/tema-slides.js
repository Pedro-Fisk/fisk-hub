/* O DESENHISTA DE SLIDES DO CONVERSATION MAKER (Pedro, 27/11/2026: "a parte mais importante é o visual criado por
 * atividade"). Transforma o conteúdo de uma aula (o mesmo `lesson` do Conversation Maker) e a RECEITA DO VISUAL que a
 * IA devolve junto (`design`) em slides 1920×1080 com os cliques da sala: a tradução do vocabulário aparece num clique
 * separado, as perguntas entram uma a uma, o jogo é clicável (o professor toca na opção e a tela diz se acertou).
 * Serve à prévia do Conversation Maker e à conversação do Hub. Sem dependências; ícones Fluent Emoji (Microsoft, MIT)
 * guardados no próprio Hub (assets/icones/fluent/<nome>.svg), para não depender de serviço de fora.
 *
 *   var deck = FiskTema.montar(lesson, design, { base: 'https://pedro-fisk.github.io/fisk-hub/' })
 *   deck.slides  → [{ tipo, etapas, el, jogo? }]   (jogo = { pergunta, opcoes, certa } no slide de Language Game; nos tipos
 *                  novos também jogo.tipo = 'ordem' | 'pares' | 'digitar' e, nos pares, jogo.direita)   (el = <div class="ft-s"> de 1920×1080; etapas = quantos cliques ele tem)
 *   FiskTema.mostrar(deck, i, etapa)          → aplica a etapa no slide i (o que tem data-e <= etapa aparece)
 *   FiskTema.encaixar(el, caixa)              → escala o slide para caber na caixa
 *
 * design (a receita; tudo opcional, com reserva):
 *   { modelo: 'tema'|'classico', escuro, paleta:{fundo,fundo2,prim,sec,dest,txt}, fontes:{titulo,corpo},
 *     fundo: 'bolhas'|'pontos'|'faixas'|'gradiente'|'estrelas', heroi: '<ícone>', icones: ['<ícone>', ... 6 a 10],
 *     moldura?: 'madeira', selo?: '<imagem>' }
 * OPCIONAIS DA DIREÇÃO (Pedro, 05/12/2026, o Camping do NR): design.moldura = 'madeira' põe cada slide numa placa de
 * madeira de escoteiro, pendurada por cordas, com cipós nos cantos, sobre o verde da floresta; design.selo (ou L.selo) =
 * um logo (data:image, https, "#id" de L.imagens ou assets/...) no canto inferior direito de TODOS os slides; no jogo,
 * item.imagem (nome de ícone Fluent, "#id" ou data:image) mostra a figura grande ao lado da pergunta ("veja e diga o
 * nome"). Sem esses campos, nada muda. Na madeira, a introdução, os objetivos, os passos da dinâmica e a avaliação vão
 * num cartão de pergaminho (texto corrido direto no veio era difícil de ler).
 * O CHAVEAMENTO (Pedro, 05/12/2026, a Páscoa de 2027): L.chaveamento = { titulo?, pergunta?, parte?, itens: [{ nome,
 * img?, icone? }] (8 ou 4) } vira um slide 'chave' com o torneio inteiro; o professor toca no vencedor de cada duelo.
 * deck.slides[i].chave = { aplica(), vazia() }: o placar mora fora do deck (o mesmo para a TV e para a foto do celular)
 * e o PDF sai com a chave vazia. Ver fazChave, dentro de montar.
 * O MODELO CLÁSSICO (o template do Canva de hoje) continua sendo o .pptx do Conversation Maker; aqui ele é só a paleta
 * vermelha da FISK, até ganhar desenho próprio.
 */
(function (raiz) {
  var FONTES_OK = ['Fredoka', 'Poppins', 'Montserrat', 'Nunito', 'Rubik', 'Barlow Condensed', 'Barlow', 'Playfair Display', 'Lato',
    'Exo 2', 'Baloo 2', 'Quicksand', 'Raleway', 'Oswald', 'Merriweather', 'Source Sans 3', 'Work Sans', 'Josefin Sans', 'Lora', 'Comfortaa'];
  var CLASSICO = { escuro: false, paleta: { fundo: '#ffffff', fundo2: '#fde2e2', prim: '#c8102e', sec: '#111827', dest: '#c8102e', txt: '#111827' },
    fontes: { titulo: 'Poppins', corpo: 'Nunito' }, fundo: 'pontos', heroi: 'megaphone', icones: ['speech-balloon', 'megaphone', 'light-bulb', 'star', 'thought-balloon', 'speaking-head'] };

  /* embaralha sempre igual para a mesma semente, e nunca devolve a ordem certa (senão o jogo de ordenar estaria pronto) */
  function embaralha(arr, semente) {
    var h = 2166136261; for (var i = 0; i < semente.length; i++) { h ^= semente.charCodeAt(i); h = Math.imul(h, 16777619); }
    var rnd = function () { h += 0x6D2B79F5; var t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    var a = arr.slice();
    for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)), x = a[k]; a[k] = a[j]; a[j] = x; }
    if (a.length > 1 && a.every(function (x, i) { return x === arr[i]; })) a.push(a.shift());
    return a;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hexRgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return isNaN(n) ? [255, 255, 255] : [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(h) { return hexRgb(h).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [.2126, .7152, .0722][i]; }, 0); }
  function contraste(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  /* a regra de legibilidade: texto contra o fundo com contraste de pelo menos 4,5 (o da TV de 55" pede folga) */
  function legivel(cor, fundo, reserva) { return contraste(cor, fundo) >= 4.5 ? cor : (reserva || (lum(fundo) > .4 ? '#111827' : '#ffffff')); }

  function receita(d) {
    d = d || {};
    var vis = visualDe(d);
    if (vis) { var VV = visualCom(vis, d.cores); return { escuro: !!VV.escuro, paleta: Object.assign({}, VV.p), fontes: { titulo: VV.t, corpo: VV.b }, fundo: 'bolhas', heroi: d.heroi || 'speech-balloon', icones: CLASSICO.icones.slice(), moldura: '', visual: vis }; }
    if (d.modelo === 'classico') return JSON.parse(JSON.stringify(CLASSICO));
    var p = Object.assign({}, CLASSICO.paleta, d.paleta || {});
    var f = d.fontes || {};
    var r = { escuro: !!d.escuro, paleta: p,
      fontes: { titulo: FONTES_OK.indexOf(f.titulo) > -1 ? f.titulo : 'Poppins', corpo: FONTES_OK.indexOf(f.corpo) > -1 ? f.corpo : 'Nunito' },
      fundo: ['bolhas', 'pontos', 'faixas', 'gradiente', 'estrelas'].indexOf(d.fundo) > -1 ? d.fundo : 'bolhas',
      heroi: d.heroi || 'speech-balloon', icones: (d.icones && d.icones.length ? d.icones : CLASSICO.icones).slice(0, 10),
      moldura: d.moldura === 'madeira' ? 'madeira' : '' };
    p.txt = legivel(p.txt, p.fundo);
    p.prim = legivel(p.prim, p.fundo, p.txt);
    return r;
  }
  function alfa(hex, a) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return hex; var n = parseInt(m[1], 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function fundoCss(r) {
    var p = r.paleta;
    if (r.fundo === 'gradiente' || r.escuro) return 'background:linear-gradient(160deg,' + p.fundo + ' 0%,' + p.fundo2 + ' 75%);';
    if (r.fundo === 'estrelas') return 'background-color:' + p.fundo + ';background-image:radial-gradient(2px 2px at 20% 30%,#fff 50%,transparent 51%),radial-gradient(2px 2px at 70% 60%,#fff 50%,transparent 51%),radial-gradient(3px 3px at 40% 80%,#c7d2fe 50%,transparent 51%),radial-gradient(2px 2px at 85% 15%,#fff 50%,transparent 51%),linear-gradient(160deg,' + p.fundo + ',' + p.fundo2 + ');';
    if (r.fundo === 'pontos') return 'background-color:' + p.fundo + ';background-image:radial-gradient(' + p.fundo2 + ' 3px,transparent 3.5px);background-size:46px 46px;';
    /* faixas finas e claras (Pedro 27/11/2026: as listras largas atrapalhavam a leitura das perguntas) */
    if (r.fundo === 'faixas') return 'background-color:' + p.fundo + ';background-image:repeating-linear-gradient(135deg,' + alfa(p.fundo2, 0.45) + ' 0 10px,transparent 10px 120px);';
    return 'background-color:' + p.fundo + ';background-image:radial-gradient(circle at 92% 12%,' + p.fundo2 + ' 0 230px,transparent 231px),radial-gradient(circle at 6% 92%,' + p.fundo2 + ' 0 260px,transparent 261px);';
  }

  /* ══ A PLACA DE MADEIRA (design.moldura = 'madeira'; Pedro, 05/12/2026: "estética de escoteiro... como se os slides
     estivessem em placas de madeira, de escoteiro ou de mundo antigo, com cipós") ══════════════════════════════════
     Tudo em CSS e SVG embutido (nada de arquivo de fora): o PDF de backup e a foto dos celulares saem iguais. As tábuas
     são horizontais, com veios (ruído do SVG) e frestas finas; a moldura é mais escura, com pregos nos cantos; duas
     cordas penduram a placa; os cipós ficam nos cantos de cima e descem pelas laterais, fora da área do conteúdo
     (250 a 1670 px). O fundo é o verde-escuro da floresta. */
  var VEIO = 'url(&quot;data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="300"><filter id="v"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.11" numOctaves="3" seed="7" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.25  0 0 0 0 0.12  0 0 0 0 0.03  0 0 0 -1.6 1.15"/></filter><rect width="1800" height="300" filter="url(#v)"/></svg>') + '&quot;)';   /* &quot;: o VEIO vai dentro de um style="..." */
  function madeiraFundo() {
    return 'background-color:#163a1e;background-image:radial-gradient(ellipse 70% 60% at 50% 45%,#2f6436 0%,rgba(23,58,30,0) 70%),' +
      'radial-gradient(circle at 12% 88%,#1f4d27 0 160px,transparent 161px),radial-gradient(circle at 90% 92%,#1f4d27 0 200px,transparent 201px),linear-gradient(180deg,#1d4a26,#0f2a15);';
  }
  function cipo(pts, cores) {
    var d = 'M' + pts[0].join(' '), folhas = '', k = 0;
    for (var i = 1; i + 2 < pts.length; i += 3) {
      var a = pts[i - 1], b = pts[i], c = pts[i + 1], e = pts[i + 2];
      d += ' C' + b.join(' ') + ' ' + c.join(' ') + ' ' + e.join(' ');
      for (var t = 0.06; t < 1; t += 0.1) {
        var mt = 1 - t, q = function (j) { return mt * mt * mt * a[j] + 3 * mt * mt * t * b[j] + 3 * mt * t * t * c[j] + t * t * t * e[j]; },
          dq = function (j) { return 3 * mt * mt * (b[j] - a[j]) + 6 * mt * t * (c[j] - b[j]) + 3 * t * t * (e[j] - c[j]); };
        var ang = Math.atan2(dq(1), dq(0)) * 180 / Math.PI + (k % 2 ? 58 : -58), sc = (0.85 + (k * 37 % 10) / 22).toFixed(2), cor = cores[k % cores.length];
        folhas += '<g transform="translate(' + q(0).toFixed(1) + ' ' + q(1).toFixed(1) + ') rotate(' + ang.toFixed(0) + ') scale(' + sc + ')"><path d="M0 0C12-15 36-16 52 0C36 16 12 15 0 0Z" fill="' + cor + '" stroke="#12371a" stroke-width="1.6"/><path d="M4 0L46 0" stroke="#12371a" stroke-width="1.4" opacity=".55"/></g>';
        k++;
      }
    }
    return '<path d="' + d + '" fill="none" stroke="#4b3a17" stroke-width="10" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#6b7d2a" stroke-width="5" stroke-linecap="round"/>' + folhas;
  }
  var CIPO = null;
  function cipos() {
    if (CIPO) return CIPO;
    var cores = ['#2f7d32', '#43a047', '#1f6024', '#5aa84a'];
    var um = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="820" viewBox="0 0 300 820" style="position:absolute;top:0;pointer-events:none;overflow:visible;filter:drop-shadow(0 8px 10px rgba(0,0,0,.35))">' +
      cipo([[-20, 26], [80, 6], [170, 86], [232, 44], [190, 190], [40, 250], [70, 410], [100, 560], [26, 640], [52, 780]], cores) +
      cipo([[-10, 120], [60, 140], [120, 200], [96, 300], [70, 380], [140, 430], [120, 520]], ['#3b8f3a', '#2a6e2c']) + '</svg>';
    CIPO = um.replace('position:absolute;top:0', 'position:absolute;top:0;left:0') + um.replace('position:absolute;top:0', 'position:absolute;top:0;right:0;transform:scaleX(-1)');
    return CIPO;
  }
  function madeiraPlaca() {
    var prego = function (x, y) { return '<div style="position:absolute;' + x + ';' + y + ';width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#e5e1d8 0,#9a958a 35%,#4a463f 75%);box-shadow:0 3px 4px rgba(0,0,0,.5)"></div>'; };
    var corda = function (lado) { return '<div style="position:absolute;' + lado + ';top:0;width:18px;height:86px;border-radius:9px;background:repeating-linear-gradient(40deg,#d9b77a 0 7px,#8f6a35 7px 12px);box-shadow:0 4px 6px rgba(0,0,0,.4)"></div>'; };
    return corda('left:420px') + corda('right:420px') +
      '<div class="ft-placa" style="position:absolute;left:60px;right:60px;top:62px;bottom:48px;border-radius:30px;' +
      'background-color:#c9975e;background-image:radial-gradient(ellipse 75% 70% at 50% 50%,rgba(255,236,200,.28),rgba(255,236,200,0) 70%),' +
      'repeating-linear-gradient(180deg,rgba(0,0,0,0) 0 188px,rgba(70,36,10,.55) 188px 192px,rgba(255,232,190,.25) 192px 194px,rgba(0,0,0,0) 194px 242px),' + VEIO + ',linear-gradient(180deg,#cf9f66,#b7834c);' +
      'background-size:auto,auto,1800px 300px,auto;' +
      'box-shadow:inset 0 0 0 12px #6e4520,inset 0 0 0 16px #4b2c12,inset 0 0 0 20px rgba(255,220,170,.25),inset 0 0 60px rgba(60,28,6,.55),0 26px 50px rgba(0,0,0,.55)"></div>' +
      prego('left:92px', 'top:94px') + prego('right:92px', 'top:94px') + prego('left:92px', 'bottom:80px') + prego('right:92px', 'bottom:80px') + cipos();
  }
  /* O SELO (design.selo ou L.selo): o logo do evento no canto inferior direito de todos os slides */
  function seloDe(L, design, base) {
    var u = (L && L.selo) || (design && design.selo) || '';
    if (typeof u === 'string' && u.charAt(0) === '#' && L && L.imagens) u = L.imagens[u.slice(1)];
    if (typeof u !== 'string') return '';
    if (/^(data:image\/|https:\/\/)/.test(u)) return u;
    return /^assets\/[\w\/.-]+\.(png|jpe?g|svg|webp)$/i.test(u) ? (base || '') + u : '';
  }
  /* desde que o logo da FISK vai em todo slide (abaixo), o selo do evento fica ao lado dele, à esquerda */
  function poeSelo(slides, url, vis) {
    if (!url) return;
    slides.forEach(function (s) {
      var im = document.createElement('img'); im.className = 'ft-selo'; im.alt = ''; im.src = url;
      im.style.cssText = 'position:absolute;right:' + (vis ? 256 : 222) + 'px;bottom:22px;height:110px;max-width:260px;object-fit:contain;z-index:6;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))';
      s.el.appendChild(im);
    });
  }
  /* O LOGO OFICIAL EM TODO SLIDE (Pedro, 05/12/2026): o balão da FISK (assets/fisk-logo-balao-360.png) no canto inferior
     direito de todos os slides de todas as atividades, as antigas também (o deck é montado na hora de abrir). Nos seis
     visuais, 200 px a 36/28 da borda, com o canto reservado; no modelo tema e nas peles, 180 px a 24/18, e o conteúdo
     que chegava ao canto (os 4 cartões da conversa, o vídeo, o chaveamento, os enfeites) foi recuado. s.logo troca a
     posição de um slide (as peles com o urso ou a foto no canto). */
  var LOGO_VIS = 'right:36px;bottom:28px;width:200px', LOGO_TEMA = 'right:24px;bottom:18px;width:180px';
  function poeLogo(slides, base, padrao) {
    slides.forEach(function (s) {
      if (s.semLogo || s.el.querySelector('.ft-logo')) return;
      var im = document.createElement('img'); im.className = 'ft-logo'; im.alt = 'FISK'; im.src = base + 'assets/fisk-logo-balao-360.png';
      var pos = s.logo || padrao;
      if (s.tipo === 'capa') pos = pos.replace(/width:(\d+)px/, function (m, w) { return 'width:' + (2 * w) + 'px'; });   /* na capa, o balão em dobro (Pedro, 05/12/2026) */
      im.style.cssText = 'position:absolute;' + pos + ';height:auto;z-index:8;pointer-events:none;filter:drop-shadow(0 4px 8px rgba(0,0,0,.28))';
      s.el.appendChild(im);
    });
  }

  var css = null;
  function injetaCss(r, base) {
    var id = 'ft-css-' + (r.visual ? 'vis-' + r.visual : (r.fontes.titulo + r.fontes.corpo).replace(/\W/g, ''));
    if (document.getElementById(id)) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.id = id; l.crossOrigin = 'anonymous';   /* o PDF de backup precisa ler as regras da fonte para embuti-la */
    /* nos visuais, os pesos e itálicos que cada família tem de verdade (a Lato não tem 500/600/800: pedir assim derruba o link) */
    if (r.visual) l.href = 'https://fonts.googleapis.com/css2?family=' + VISUAIS[r.visual].gf.map(function (x) { return x.replace(/ /g, '+'); }).join('&family=') + '&display=swap';
    else l.href = 'https://fonts.googleapis.com/css2?family=' + [r.fontes.titulo, r.fontes.corpo].filter(function (x, i, a) { return a.indexOf(x) === i; }).map(function (f) { return f.replace(/ /g, '+') + ':wght@500;600;700;800;900'; }).join('&family=') + '&display=swap';
    document.head.appendChild(l);
    if (css) return;
    css = document.createElement('style');
    css.textContent = '.ft-s{width:1920px;height:1080px;position:relative;overflow:hidden;box-sizing:border-box;transform-origin:0 0}' +
      '.ft-s *{box-sizing:border-box}.ft-s [data-e]{transition:opacity .22s cubic-bezier(.23,1,.32,1),transform .22s cubic-bezier(.23,1,.32,1)}.ft-s [data-e].ft-off{opacity:0;transform:translateY(10px)}' +
      '.ft-s .ft-palavras{position:absolute;right:26px;top:150px;width:356px;z-index:9;border:5px solid;border-radius:30px;padding:22px 18px 18px;box-shadow:0 14px 34px rgba(0,0,0,.2);transition:transform .25s cubic-bezier(.23,1,.32,1)}.ft-s .ft-pal-fechado{transform:translateX(383px)}.ft-s .ft-pal-seta{position:absolute;left:-56px;top:50%;margin-top:-92px;width:54px;height:184px;border:0;border-radius:22px 0 0 22px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0}.ft-s .ft-pal-seta span{writing-mode:vertical-rl;font:800 28px/1 inherit;font-size:28px;font-weight:800}.ft-s .ft-pal-fechado .ft-pal-seta svg{transform:rotate(180deg)}.ft-s .ft-pal-tit{font-size:36px;font-weight:800;line-height:1.1;margin:0 8px 12px}.ft-s .ft-pal-slide{margin:10px -8px 0;padding:10px 8px 6px;border-radius:18px}.ft-s .ft-pal-sub{font-size:26px;font-weight:800;margin:0 8px 4px;opacity:.75}.ft-s .ft-pal-w{display:block;width:100%;text-align:left;background:transparent;border:0;border-top:2px solid rgba(127,127,127,.22);padding:12px 8px;font-weight:700;line-height:1.15;cursor:pointer}.ft-s .ft-pal-fechado>:not(.ft-pal-seta){visibility:hidden}' +
      '.ft-s .ft-trad.ft-off{opacity:0;transform:none}.ft-s .ft-ico{position:absolute;filter:drop-shadow(0 10px 16px rgba(0,0,0,.18));pointer-events:none}' +
      '.ft-s .ft-op{cursor:pointer;transition:transform .15s,background .25s,border-color .25s}.ft-s .ft-op:hover{transform:translateY(-4px)}' +
      '.ft-s .ft-op.ft-certa{background:#31A889 !important;color:#fff !important;border-color:#31A889 !important;box-shadow:0 0 0 12px rgba(49,168,137,.25)}' +
      '.ft-s .ft-op.ft-errada{background:#fde8e8 !important;color:#b91c1c !important;border-color:#ef4444 !important;animation:ftTreme .4s}' +
      '@keyframes ftTreme{0%,100%{transform:translateX(0)}25%{transform:translateX(-12px)}75%{transform:translateX(12px)}}' +
      '.ft-s .ft-msg{opacity:0;transition:opacity .3s}.ft-s .ft-msg.on{opacity:1}' +
      '.ft-vis .ft-op.ft-certa span,.ft-vis .ft-op.ft-errada span{color:inherit !important}' +
      '.ft-mad h2{text-shadow:0 2px 0 rgba(255,236,200,.55)}.ft-mad .ft-msg{text-shadow:0 0 6px #fbf1dc,0 0 14px #fbf1dc,0 0 22px #fbf1dc}' +
      /* o vídeo em tela cheia (Pedro, 05/12/2026): o player cobre a tela; o ✕ devolve ao slide sem sair da apresentação */
      '.ft-video:fullscreen{border-radius:0 !important;background:#000 !important}.ft-video .ft-vsai{display:none}.ft-video:fullscreen .ft-vsai{display:flex}' +
      '.ft-vsai{position:absolute;left:24px;top:24px;z-index:3;align-items:center;gap:10px;border:0;border-radius:999px;padding:12px 22px;background:rgba(0,0,0,.65);color:#fff;font:700 20px system-ui;cursor:pointer}' +
      /* o botão com e sem legenda: grande dentro do slide (que é encolhido), menor na tela cheia */
      '.ft-leg{position:absolute;right:30px;top:30px;z-index:4;display:flex;gap:6px;padding:8px;border-radius:999px;background:rgba(0,0,0,.72);cursor:default}' +
      '.ft-leg button{border:0;border-radius:999px;padding:14px 30px;background:transparent;color:#fff;font:700 32px/1.1 system-ui;cursor:pointer;white-space:nowrap}' +
      '.ft-leg button[aria-pressed="true"]{background:#fff;color:#111}.ft-leg button:focus-visible{outline:4px solid #ffd43b;outline-offset:2px}' +
      '.ft-video:fullscreen .ft-leg{right:24px;top:24px;padding:5px;gap:4px}.ft-video:fullscreen .ft-leg button{padding:10px 20px;font-size:20px}';
    document.head.appendChild(css);
  }

  /* os ícones de enfeite: poucos e grandes, só nas bordas, nunca sobre título ou conteúdo (zona livre: 250 a 1670 px) */
  var POS_CAPA = [[40, 40, 170, -12], [1480, 50, 170, 10], [1710, 330, 190, -8], [1700, 800, 220, 12], [720, 860, 180, -10]];
  var POS = [[30, 30, 190, -10], [1700, 40, 200, 10], [1720, 470, 180, -8], [1700, 830, 210, 12], [30, 840, 200, 8]];
  /* O DIÁLOGO NO JOGO (Pedro, 15/12/2026: "a frase da pessoa A numa linha e a da pessoa B em outra linha separada. Isso
     vale para todas"): pergunta que começa por "A:" ganha uma linha por fala, e o comentário do fim ("Is B's answer
     correct?") vai para a linha dele. Vale ao desenhar, então serve também às atividades já salvas. */
  function partesFala(t) {
    t = String(t == null ? '' : t).trim();
    if (!/^["“]?A:\s/.test(t) || !/\sB:\s/.test(t)) return null;
    return t.replace(/\s+([A-D]:\s)/g, '\n$1').replace(/\s+((?:Is )?B['’]s answer)/g, '\n$1').split(/\s*\n\s*/).filter(Boolean);
  }
  function falas(t) {
    var ps = partesFala(t); if (!ps) return esc(t);
    return ps.map(function (x, i) { return '<span class="ft-fala" style="display:block' + (i ? ';margin-top:.14em' : '') + '">' + esc(x) + '</span>'; }).join('');
  }
  /* a letra do diálogo: a maior, até `max`, com que todas as falas cabem na altura dada (sem diálogo, fica o `max`) */
  function tamFala(t, max, larg, alt) {
    var ps = partesFala(t); if (!ps) return max;
    for (var f = max; f > 44; f -= 2) if (ps.reduce(function (a, x) { return a + Math.ceil(x.length * f * .54 / larg) * f * 1.2 + f * .14; }, 0) <= alt) break;
    return f;
  }
  function ico(base, n) { return base + 'assets/icones/fluent/' + encodeURIComponent(n) + '.svg'; }
  function enfeites(r, base, pos, desl, semCanto) {
    return pos.map(function (q, i) { if (semCanto && q[0] > 1600 && q[1] > 700) return ''; var n = r.icones[(i + desl) % r.icones.length]; return '<img class="ft-ico" alt="" src="' + ico(base, n) + '" onerror="this.remove()" style="left:' + q[0] + 'px;top:' + q[1] + 'px;width:' + q[2] + 'px;transform:rotate(' + q[3] + 'deg)">'; }).join('');
  }

  /* ══ OS SEIS VISUAIS (Pedro, 05/12/2026: "sem tantos emojis, com outra fonte, outra disposição dos itens e, quando tiver
     imagens e ícones, outra estética"; os seis aprovados no mesmo dia, para rodar entre as atividades NOVAS).
     design.visual = 'revista' | 'suico' | 'pop' | 'cinema' | 'caderno' | 'suave' (e os três TED, mais abaixo: 'ted-palco' | 'ted-faixa' | 'ted-citacao'; e, de 15/12/2026, 'tube' (YouTubers) e 'galaxia' (Star Wars); de 16/12/2026, 'magia' (animação, noite encantada) e 'bistro' (comida, cardápio e toalha xadrez) e 'doce' (confeitaria pastel, Buddy Talks)) troca a cara do deck inteiro: paleta e
     fontes do visual (as da receita ficam de lado), ícones de traço fino em SVG embutido (nada de emoji colorido nem de
     Fluent de enfeite), as fotos no tratamento do visual e o logo oficial da FISK (o balão) no canto inferior direito de
     TODO slide, com o canto reservado: o conteúdo para antes de y 930 (ou de x 1640). As fotos saem de L.posteres (o
     pôster do tipo do slide) ou, sem pôster, das imagens da própria aula (L.imagens), na ordem. Sem design.visual (ou
     com design.pele), nada muda. Os mockups aprovados: conversacao-direcao/_visuais/ (gerar.py, folha-geral.jpg).
     Quem monta é montaV, dentro de montar; aqui moram só as peças de cada visual. ══════════════════════════════════ */
  var ICV = {   /* ícones de traço (24×24, a cor vem do stroke) */
    fala: '<path d="M4 5h16v10H9l-5 4z"/>',
    livro: '<path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z"/>',
    estrela: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    coracao: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    xicara: '<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/><path d="M8 3v3M12 3v3"/>',
    som: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z"/>',
    lapis: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    lampada: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.8 10.6c.6.6.8 1.4.8 2.4h6c0-1 .2-1.8.8-2.4A6 6 0 0 0 12 3z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    trofeu: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5v4h-5z"/>',
    coroa: '<path d="M4 18h16M4.5 18L3 8l5 4 4-7 4 7 5-4-1.5 10"/>',
    fone: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    alvo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    grupo: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>'
  };
  function svgI(n, tam, cor, esp) {
    return '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 24 24" fill="none" stroke="' + (cor || 'currentColor') + '" stroke-width="' + (esp || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" style="display:block;flex:none">' + (ICV[n] || '') + '</svg>';
  }
  function imV(u, css) { return '<img alt="" src="' + esc(u) + '" style="position:absolute;display:block;object-fit:cover;' + css + '">'; }
  function caixaV(x, y, w, h) { return 'position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;'; }
  /* o tamanho de um título: a palavra mais comprida cabe na largura (k = largura média da letra, em em) */
  function tamT(t, max, larg, k) {
    t = String(t || '');
    var w = Math.max.apply(null, t.split(/\s+/).map(function (x) { return x.length; }).concat([1])), s = Math.min(max, Math.floor(larg / (k * w)));
    var linhas = function (s0) { return Math.ceil(t.length * 1.1 * k * s0 / larg); };
    while (s > 40 && linhas(s) > 3) s -= 4;
    return s;
  }
  /* o maior tamanho (de max a min) em que o texto corrido cabe na caixa W × H */
  function caber(txt, W, H, max, min, k, lh) {
    var par = String(txt || '').split(/\n+/);
    for (var s = max; s > min; s -= 2) {
      var l = par.reduce(function (a, x) { return a + Math.max(1, Math.ceil(x.length * 1.08 * k * s / W)); }, 0);
      if (l * s * lh + (par.length - 1) * s * .6 <= H) return s;
    }
    return min;
  }
  var VISUAIS = {}, FAB = {};   /* FAB: a fábrica de cada visual; FAB.x(design.cores) refaz o visual com as cores da atividade */
  /* 1. REVISTA: editorial; papel creme, Playfair Display + Lato, filetes finos, foto sangrando na lateral, números grandes */
  FAB.revista = function (cs) {
    var P = '#F5EFE6', K = '#1F1B17', A = (cs && cs.c1) || '#B9472A', M = '#6B5F53', S = "'Playfair Display'", L0 = 'Lato';
    var V = { t: 'Playfair Display', b: 'Lato', kt: .56, kb: .5, qPeso: 700, rPeso: 'italic 400', rPre: '',
      gf: ['Playfair Display:ital,wght@0,600;0,700;0,800;1,600', 'Lato:ital,wght@0,400;0,700;0,900;1,400'],
      fotoIntro: [0, 0, 760, 1080],
      p: { fundo: P, fundo2: '#FFFDF8', prim: K, sec: K, dest: A, txt: K }, c: { txt: K, acc: A, accT: A, mut: M, card: '#FFFDF8' },
      fundo: function () { return { css: 'background:' + P + ';', html: '' }; },
      kick: function (t) { return '<div style="font:700 28px/1.25 ' + L0 + ';letter-spacing:.3em;text-transform:uppercase;color:' + A + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:800 ' + s + 'px/1.04 ' + S + ';color:' + K + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { return imV(u, caixaV(x, y, w, h)) + '<div style="' + caixaV(x <= 0 ? x + w : x - 14, y, 14, h) + 'background:' + A + '"></div>'; },
      num: function (n, i, s) { return '<span style="flex:none;width:' + Math.round(s * 1.35) + 'px;font:800 ' + s + 'px/1 ' + S + ';color:' + A + '">' + (n < 10 ? '0' : '') + n + '</span>'; },
      cel: function () { return { css: 'border-top:3px solid ' + K + ';padding:16px 4px 10px;', cor: K, tc: M, ti: 'italic ' }; }, gap: '14px 48px',
      op: function () { return 'background:#FFFDF8;border:2px solid ' + K + ';border-radius:4px;'; },
      quadro: 'background:#FFFDF8;border:2px solid ' + K + ';',
      modo: 'col', qPad: 40, qW: 150, qGap: 0,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:34px;padding:18px 0 20px;border-top:2px solid ' + K + '">' + V.num(n, j, 70) + '<div style="min-width:0">' + txt + '</div></div>'; },
      qFim: '<div style="border-top:2px solid ' + K + '"></div>',
      capa: function (o) {
        var larg = o.foto ? 880 : 1180;
        return '<div style="position:absolute;left:120px;top:0;bottom:0;width:' + larg + 'px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="height:3px;width:120px;background:' + K + ';margin:40px 0 36px"></div>' + V.tit(o.tit, tamT(o.tit, 150, larg, .56)) +
          (o.sub ? '<div style="font:italic 400 44px/1.35 ' + L0 + ';color:' + M + ';margin-top:36px">' + esc(o.sub) + '</div>' : '') + '</div>' +
          (o.foto ? V.foto(o.foto, 1160, 0, 760, 1080) : '<div style="' + caixaV(1380, 0, 540, 1080) + 'background:#EADFCF"></div><div style="position:absolute;left:1420px;top:110px;font:800 520px/1 ' + S + ';color:' + A + '">&ldquo;</div>');
      },
      divisor: function (o) {
        if (o.foto) return V.foto(o.foto, 0, 0, 820, 1080) + '<div style="position:absolute;left:920px;right:120px;top:0;bottom:120px;display:flex;flex-direction:column;justify-content:center">' +
          V.kick(o.kick) + '<div style="height:3px;width:120px;background:' + K + ';margin:34px 0"></div>' + V.tit(o.tit, tamT(o.tit, 124, 880, .56)) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:0;bottom:80px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="height:3px;width:120px;background:' + K + ';margin:34px 0"></div>' + V.tit(o.tit, tamT(o.tit, 150, 1500, .56)) + '</div>';
      }
    };
    return V;
  };
  VISUAIS.revista = FAB.revista();
  /* 2. SUÍÇO: minimalista; branco, preto e um amarelo, Montserrat + Work Sans, grade com linhas, fotos em preto e branco */
  FAB.suico = function (cs) {
    var K = '#111111', A = (cs && cs.c1) || '#FFD23F', M = '#4A4A4A', MO = 'Montserrat', WS = "'Work Sans'";
    var V = { t: 'Montserrat', b: 'Work Sans', kt: .66, kb: .53, qPeso: 600, rPeso: 400, rPre: '',
      gf: ['Montserrat:wght@500;700;800;900', 'Work Sans:wght@400;500;600;700'],
      fotoIntro: [110, 120, 700, 800],
      p: { fundo: '#ffffff', fundo2: '#ffffff', prim: K, sec: K, dest: A, txt: K }, c: { txt: K, acc: A, accT: K, mut: M, card: '#ffffff' },
      fundo: function () { return { css: 'background:#ffffff;', html: '<div style="' + caixaV(0, 0, 1920, 16) + 'background:' + K + '"></div>' }; },
      kick: function (t) { return '<div style="font:600 30px/1.2 ' + WS + ';color:' + K + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:900 ' + s + 'px/.98 ' + MO + ';letter-spacing:-.02em;color:' + K + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { return '<div style="' + caixaV(x + 40, y + 40, w - 40, h - 40) + 'background:' + A + '"></div>' + imV(u, caixaV(x, y, w - 40, h - 40) + 'filter:grayscale(1) contrast(1.1)'); },
      num: function (n, i, s) { return '<span style="flex:none;width:' + Math.round(s * 1.05) + 'px;font:900 ' + s + 'px/1 ' + MO + ';color:' + K + '">' + n + '</span>'; },
      cel: function (i) { return { css: 'border:2px solid ' + K + ';margin:-1px 0 0 -1px;padding:22px 26px;' + (i === 0 ? 'background:' + A + ';' : 'background:#fff;'), cor: K, tc: M, ti: '' }; }, gap: '0',
      op: function () { return 'background:#fff;border:3px solid ' + K + ';border-radius:0;'; },
      quadro: 'background:#fff;border:3px solid ' + K + ';',
      modo: 'grade', qPad: 70, qW: 100, qGap: 0, qTop: 100,
      qItem: function (n, j, txt, grade) {
        if (grade) return '<div style="height:100%;border:2px solid ' + K + ';margin:-1px 0 0 -1px;padding:30px 40px">' + '<div style="font:900 86px/.85 ' + MO + ';color:' + K + '">' + n + '</div><div style="margin-top:22px">' + txt + '</div></div>';
        return '<div style="display:flex;gap:30px;border:2px solid ' + K + ';margin-top:-2px;padding:22px 34px">' + V.num(n, j, 70) + '<div style="min-width:0">' + txt + '</div></div>';
      },
      resp: function (t, s) { return '<div style="font:400 ' + s + 'px/1.3 ' + WS + ';color:' + M + ';margin-top:10px;padding-left:20px;border-left:8px solid ' + A + '">' + esc(t) + '</div>'; },
      capa: function (o) {
        return '<div style="position:absolute;left:110px;top:150px;width:940px">' + V.kick(o.conv) + '<div style="margin-top:40px">' + V.tit(o.tit + (/[.!?]$/.test(o.tit) ? '' : '.'), tamT(o.tit + '.', 160, 940, .66)) + '</div>' +
          (o.sub ? '<div style="font:500 40px/1.3 ' + WS + ';color:' + M + ';margin-top:40px">' + esc(o.sub) + '</div>' : '') + '</div>' +
          '<div style="position:absolute;left:110px;bottom:110px;font:500 34px ' + WS + '">' + esc(o.nivelPerfil) + '</div>' +
          (o.foto ? V.foto(o.foto, 1110, 130, 690, 790) : '<div style="' + caixaV(1150, 170, 650, 750) + 'background:' + A + ';display:flex;align-items:center;justify-content:center">' + svgI('fala', 320, K, 1.2) + '</div>');
      },
      divisor: function (o) {
        var larg = o.foto ? 920 : 1500;
        return '<div style="position:absolute;left:110px;top:0;bottom:100px;width:' + larg + 'px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="width:100px;height:14px;background:' + A + ';margin:34px 0 40px"></div>' + V.tit(o.tit, tamT(o.tit, 140, larg, .66)) + '</div>' +
          (o.foto ? V.foto(o.foto, 1110, 130, 690, 790) : '');
      }
    };
    return V;
  };
  VISUAIS.suico = FAB.suico();
  /* 3. POP: blocos de cor chapada; Oswald + Poppins, fotos recortadas em círculo com sombra colorida, formas geométricas */
  FAB.pop = function (cs) {
    var C1 = (cs && cs.c1) || '#E8553A', C2 = (cs && cs.c2) || '#1A8C8C', C3 = (cs && cs.c3) || '#FFC145', BG = (cs && cs.fundo) || '#FFF4E6', K = (cs && cs.c4) || '#1D2B4C', M = '#56607A', OS = 'Oswald', PO = 'Poppins';
    var CORES = [C1, C2, C3, K], sobre = function (c) { return lum(c) > .45 ? (lum(K) < .3 ? K : '#1D2B4C') : '#ffffff'; };
    var V = { t: 'Oswald', b: 'Poppins', kt: .5, kb: .55, maiusc: true, qPeso: 600, rPeso: 400, rPre: '',
      gf: ['Oswald:wght@500;600;700', 'Poppins:wght@400;500;600;700'],
      fotoIntro: [100, 180, 680, 680],
      p: { fundo: BG, fundo2: '#ffffff', prim: K, sec: K, dest: C1, txt: K }, c: { txt: K, acc: C1, accT: cs && cs.c1 ? legivel(C1, '#ffffff', K) : '#C73E22', mut: M, card: '#ffffff' },
      fundo: function () { return { css: 'background:' + BG + ';', html: '' }; },
      kick: function (t) { return '<div><span style="display:inline-block;background:' + C1 + ';color:#fff;padding:8px 24px;font:600 30px/1.2 ' + PO + '">' + esc(t) + '</span></div>'; },
      tit: function (t, s, cor) { return '<div style="font:700 ' + s + 'px/1 ' + OS + ';text-transform:uppercase;color:' + (cor || K) + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h, k) {
        var d = Math.min(w, h) - 30, cx = x + (w - 30 - d) / 2, cy = y + (h - 30 - d) / 2;
        return '<div style="' + caixaV(cx + 28, cy + 28, d, d) + 'border-radius:50%;background:' + [C1, C3, C2][(k || 0) % 3] + '"></div>' + imV(u, caixaV(cx, cy, d, d) + 'border-radius:50%;border:10px solid ' + BG);
      },
      num: function (n, i, s) { var c = CORES[i % 4]; return '<span style="flex:none;width:' + Math.round(s * 1.5) + 'px;height:' + Math.round(s * 1.5) + 'px;background:' + c + ';color:' + sobre(c) + ';font:700 ' + s + 'px/1 ' + OS + ';display:flex;align-items:center;justify-content:center">' + n + '</span>'; },
      cel: function (i) { var c = CORES[i % 4]; return { css: 'background:' + c + ';padding:22px 26px;', cor: sobre(c), tc: sobre(c), ti: '', op: .88 }; }, gap: '22px',
      op: function (i) { return 'background:#fff;border:0;border-left:18px solid ' + CORES[i % 4] + ';border-radius:0;box-shadow:0 6px 0 rgba(29,43,76,.12);'; },
      quadro: 'background:#fff;border-radius:50%;box-shadow:24px 24px 0 ' + C3 + ';',
      modo: 'col', qPad: 44, qW: 210, qGap: 22,
      qItem: function (n, j, txt) { var c = CORES[j % 4]; return '<div style="display:flex;align-items:stretch"><div style="flex:none;width:130px;background:' + c + ';color:' + sobre(c) + ';font:700 66px ' + OS + ';display:flex;align-items:center;justify-content:center">' + n + '</div>' +
        '<div style="flex:1;min-width:0;background:#fff;padding:20px 36px">' + txt + '</div></div>'; },
      capa: function (o) {
        return '<div style="' + caixaV(0, 0, 1040, 1080) + 'background:' + C2 + '"></div><div style="' + caixaV(-160, 820, 420, 420) + 'border-radius:50%;background:' + C3 + '"></div>' +
          '<div style="position:absolute;left:110px;top:0;bottom:120px;width:860px;display:flex;flex-direction:column;justify-content:center;color:#fff">' + V.kick(o.nivelPerfil) +
          '<div style="margin-top:36px">' + V.tit(o.tit, tamT(o.tit, 170, 860, .5), '#ffffff') + '</div>' +
          (o.sub ? '<div style="font:400 40px/1.35 ' + PO + ';margin-top:28px">' + esc(o.sub) + '</div>' : '') + '</div>' +
          (o.foto ? V.foto(o.foto, 1140, 140, 680, 680, 0) : '<div style="' + caixaV(1180, 170, 560, 560) + 'border-radius:50%;background:' + C1 + ';display:flex;align-items:center;justify-content:center">' + svgI('fala', 260, '#ffffff', 1.4) + '</div><div style="' + caixaV(1600, 620, 200, 200) + 'border-radius:50%;background:' + C3 + '"></div>');
      },
      divisor: function (o) {
        var c = [C2, C1, K][(o.k || 0) % 3];
        return '<div style="' + caixaV(0, 0, 1040, 1080) + 'background:' + c + '"></div><div style="' + caixaV(830, -120, 340, 340) + 'border-radius:50%;background:' + C3 + '"></div>' +
          '<div style="position:absolute;left:110px;top:0;bottom:80px;width:860px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="margin-top:34px">' + V.tit(o.tit, tamT(o.tit, 150, 860, .5), '#ffffff') + '</div></div>' +
          (o.foto ? V.foto(o.foto, 1160, 200, 620, 620, o.k) : '<div style="' + caixaV(1220, 240, 480, 480) + 'border-radius:50%;border:40px solid ' + C1 + '"></div>');
      }
    };
    return V;
  };
  VISUAIS.pop = FAB.pop();
  /* 4. CINEMA: escuro; Barlow Condensed + Barlow, um dourado, fotos que se apagam no escuro, cartões só de contorno */
  FAB.cinema = function (cs) {
    var BG = '#111114', A = (cs && cs.c1) || '#F2B53A', K = '#F4F1EA', M = '#ABA597', LN = '#2C2C33', BC = "'Barlow Condensed'", BA = 'Barlow';
    var V = { t: 'Barlow Condensed', b: 'Barlow', kt: .46, kb: .5, maiusc: true, escuro: true, qPeso: 600, rPeso: 400, rPre: '› ',
      gf: ['Barlow Condensed:wght@500;600;700', 'Barlow:wght@400;500;600;700'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: '#1B1B21', prim: K, sec: A, dest: A, txt: K }, c: { txt: K, acc: A, accT: A, mut: M, card: '#1B1B21' },
      fundo: function () { return { css: 'background:' + BG + ';', html: '' }; },
      kick: function (t) { return '<div style="font:500 32px/1.2 ' + BC + ';letter-spacing:.42em;text-transform:uppercase;color:' + A + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:700 ' + s + 'px/.94 ' + BC + ';text-transform:uppercase;color:' + K + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) {
        var lado = x <= 0 ? 'right' : 'left';
        return imV(u, caixaV(x, y, w, h)) + '<div style="' + caixaV(x, y, w, h) + 'background:linear-gradient(to ' + lado + ',rgba(17,17,20,0) 0%,rgba(17,17,20,.15) 45%,' + BG + ' 96%)"></div>';
      },
      num: function (n, i, s) { return '<span style="flex:none;width:' + Math.round(s * 1.05) + 'px;font:700 ' + s + 'px/1 ' + BC + ';color:' + A + '">' + n + '</span>'; },
      cel: function () { return { css: 'background:#1B1B21;border:2px solid ' + LN + ';border-left:8px solid ' + A + ';padding:20px 24px;', cor: K, tc: M, ti: '' }; }, gap: '24px 34px',
      op: function () { return 'background:#1B1B21;border:2px solid #3A3A44;border-left:10px solid ' + A + ';border-radius:4px;'; },
      quadro: 'background:#1B1B21;border:2px solid ' + LN + ';',
      modo: 'col', qPad: 46, qW: 130, qGap: 0,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:34px;padding:20px 0 22px;border-bottom:1px solid ' + LN + '">' + V.num(n, j, 74) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        var tags = o.tags.map(function (x) { return '<span style="border:2px solid ' + A + ';color:' + A + ';padding:6px 20px;font:700 30px ' + BC + ';letter-spacing:.15em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        return (o.foto ? imV(o.foto, caixaV(0, 0, 1920, 1080) + 'opacity:.75') + '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to right,rgba(17,17,20,0) 0%,' + BG + ' 74%)"></div><div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to top,' + BG + ' 0%,rgba(17,17,20,0) 45%)"></div>'
            : '<div style="' + caixaV(70, 70, 1780, 940) + 'border:2px solid rgba(242,181,58,.35)"></div>') +
          '<div style="position:absolute;' + (o.foto ? 'right:120px;width:820px' : 'left:200px;width:1300px') + ';top:0;bottom:60px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.conv) +
          '<div style="margin-top:22px">' + V.tit(o.tit, tamT(o.tit, 176, o.foto ? 820 : 1300, .46)) + '</div>' +
          (o.sub ? '<div style="font:400 40px/1.35 ' + BA + ';color:' + M + ';margin-top:26px">' + esc(o.sub) + '</div>' : '') +
          '<div style="margin-top:44px;display:flex;gap:16px">' + tags + '</div></div>';
      },
      divisor: function (o) {
        if (o.foto) return V.foto(o.foto, 0, 0, 1100, 1080) + '<div style="position:absolute;left:900px;right:120px;top:0;bottom:100px;display:flex;flex-direction:column;justify-content:center">' +
          V.kick(o.kick) + '<div style="margin-top:24px">' + V.tit(o.tit, tamT(o.tit, 150, 900, .46)) + '</div></div>';
        return '<div style="position:absolute;left:200px;right:200px;top:0;bottom:80px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.kick(o.kick) +
          '<div style="width:140px;height:3px;background:' + A + ';margin:34px 0"></div>' + V.tit(o.tit, tamT(o.tit, 170, 1500, .46)) + '</div>';
      }
    };
    return V;
  };
  VISUAIS.cinema = FAB.cinema();
  /* 5. CADERNO: feito à mão; folha pautada, Josefin Sans + Rubik, marca-texto no título, polaroides com fita, post-its */
  FAB.caderno = function (cs) {
    var BG = '#FBF8F1', K = '#2B2A33', A = (cs && cs.c1) || '#D9481F', HL = '#FFE45C', M = '#55535E', JO = "'Josefin Sans'", RU = 'Rubik';
    var NOTAS = ['#FFF3B0', '#D7F2E3', '#FFE0E0', '#DDE9FF'], ROT = [-1.2, 1, .8, -1, 1.4, -.8, 1.1, -1.3, .9];
    var pauta = 'background:' + BG + ' repeating-linear-gradient(0deg,transparent 0 59px,#DCE6F2 59px 61px);';
    var V = { t: 'Josefin Sans', b: 'Rubik', kt: .56, kb: .53, qPeso: 500, rPeso: 400, rPre: '',
      gf: ['Josefin Sans:wght@600;700', 'Rubik:wght@400;500;600;700'],
      fotoIntro: [130, 170, 600, 660],
      p: { fundo: BG, fundo2: '#FFFDF6', prim: K, sec: K, dest: A, txt: K }, c: { txt: K, acc: A, accT: A, mut: M, card: '#FFFDF6' },
      fundo: function (tipo) { return { css: pauta, html: /^(capa|divisor|parte|fechamento)$/.test(tipo) ? '<div style="' + caixaV(0, 0, 150, 1080) + 'border-right:3px solid #F2A7A7"></div>' : '' }; },
      kick: function (t) { return '<div style="display:flex;align-items:center;gap:16px;font:500 34px/1.2 ' + RU + ';color:' + A + '">' + svgI('fala', 40, A, 2) + '<span>' + esc(t) + '</span></div>'; },
      tit: function (t, s) { return '<div style="font:700 ' + s + 'px/1.22 ' + JO + ';color:' + K + '"><span style="background:linear-gradient(transparent 55%,' + HL + ' 55% 88%,transparent 88%);padding:0 10px;-webkit-box-decoration-break:clone;box-decoration-break:clone">' + esc(t) + '</span></div>'; },
      foto: function (u, x, y, w, h, k) {
        var rot = [3, -4, 2.5, -3][(k || 0) % 4];
        return '<div style="' + caixaV(x, y, w, h) + 'transform:rotate(' + rot + 'deg);background:#fff;padding:22px 22px 80px;box-shadow:0 12px 30px rgba(0,0,0,.18)">' + imV(u, caixaV(22, 22, w - 44, h - 102)) +
          '<div style="position:absolute;left:50%;top:-24px;margin-left:-80px;width:160px;height:48px;background:rgba(255,228,92,.78);transform:rotate(' + (-rot * 1.5) + 'deg)"></div></div>';
      },
      num: function (n, i, s) { return '<span style="flex:none;width:' + Math.round(s * 1.6) + 'px;font:700 ' + s + 'px/1 ' + JO + ';color:' + A + '">#' + n + '</span>'; },
      cel: function (i) { return { css: 'background:' + NOTAS[i % 4] + ';padding:20px 24px;transform:rotate(' + ROT[i % ROT.length] + 'deg);box-shadow:0 8px 18px rgba(0,0,0,.10);', cor: K, tc: M, ti: '' }; }, gap: '34px 36px',
      op: function (i) { return 'background:' + NOTAS[i % 4] + ';border:0;border-radius:6px;box-shadow:0 8px 18px rgba(0,0,0,.12);'; },
      quadro: 'background:#fff;padding:22px;box-shadow:0 12px 30px rgba(0,0,0,.18);transform:rotate(-2deg);',
      modo: 'grade', qPad: 70, qW: 80, qGap: 46, qTop: 56,
      qItem: function (n, j, txt, grade) {
        var c = 'background:' + NOTAS[j % 4] + ';box-shadow:0 8px 18px rgba(0,0,0,.10);transform:rotate(' + ROT[j % ROT.length] + 'deg);';
        if (grade) return '<div style="height:100%;' + c + 'padding:28px 34px"><div style="font:700 44px/1 ' + JO + ';color:' + A + '">#' + n + '</div><div style="margin-top:10px">' + txt + '</div></div>';
        return '<div style="display:flex;gap:26px;' + c + 'padding:20px 32px">' + V.num(n, j, 46) + '<div style="min-width:0">' + txt + '</div></div>';
      },
      capa: function (o) {
        var f2 = o.foto2 && o.foto2 !== o.foto ? o.foto2 : '';
        return '<div style="position:absolute;left:230px;top:0;bottom:120px;width:' + (o.foto ? 820 : 1300) + 'px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="margin-top:40px">' + V.tit(o.tit, tamT(o.tit, 140, o.foto ? 820 : 1300, .56)) + '</div>' +
          (o.sub ? '<div style="font:400 42px/1.35 ' + RU + ';margin-top:36px">' + esc(o.sub) + '</div>' : '') + '</div>' +
          (o.foto ? (f2 ? V.foto(o.foto, 1180, 120, 560, 520, 0) + V.foto(f2, 1070, 560, 420, 360, 1) : V.foto(o.foto, 1150, 160, 600, 700, 0))
            : '<div style="' + caixaV(1230, 260, 460, 420) + 'background:' + NOTAS[0] + ';transform:rotate(4deg);box-shadow:0 12px 26px rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center">' + svgI('fala', 220, A, 1.4) + '</div>');
      },
      divisor: function (o) {
        var larg = o.foto ? 860 : 1400;
        return '<div style="position:absolute;left:230px;top:0;bottom:100px;width:' + larg + 'px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="margin-top:34px">' + V.tit(o.tit, tamT(o.tit, 130, larg, .56)) + '</div></div>' + (o.foto ? V.foto(o.foto, 1180, 170, 560, 640, o.k) : '');
      }
    };
    return V;
  };
  VISUAIS.caderno = FAB.caderno();
  /* 6. SUAVE: degradê pastel e vidro fosco; Raleway + Source Sans 3, fotos em arco, ícones finos em círculos brancos */
  FAB.suave = function (cs) {
    var K = '#2E2A4A', A = (cs && cs.c1) || '#6A4BEF', M = '#5F5A7C', RA = 'Raleway', SS = "'Source Sans 3'";
    var vidro = 'background:rgba(255,255,255,.66);border:2px solid rgba(255,255,255,.92);box-shadow:0 20px 50px rgba(80,60,160,.12);';
    var V = { t: 'Raleway', b: 'Source Sans 3', kt: .6, kb: .48, qPeso: 600, rPeso: 400, rPre: '',
      gf: ['Raleway:wght@600;700;800', 'Source Sans 3:wght@400;600;700'],
      fotoIntro: [140, 150, 580, 760],
      p: { fundo: '#F7F4FF', fundo2: '#ffffff', prim: K, sec: A, dest: A, txt: K }, c: { txt: K, acc: A, accT: A, mut: M, card: '#ffffff' },
      fundo: function () { return { css: 'background:radial-gradient(900px 700px at 10% 15%,#FFD9C9 0%,transparent 60%),radial-gradient(900px 800px at 90% 20%,#D8CCFF 0%,transparent 60%),radial-gradient(1000px 800px at 60% 100%,#C9F2E4 0%,transparent 60%),#F7F4FF;', html: '' }; },
      kick: function (t) { return '<div style="display:flex;gap:14px;flex-wrap:wrap">' + String(t).split(' · ').map(function (x) { return '<span style="' + vidro + 'border-radius:999px;padding:8px 26px;font:600 30px/1.2 ' + SS + ';color:' + A + '">' + esc(x) + '</span>'; }).join('') + '</div>'; },
      tit: function (t, s) { return '<div style="font:800 ' + s + 'px/1.04 ' + RA + ';color:' + K + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { return imV(u, caixaV(x, y, w, h) + 'border-radius:' + Math.round(w / 2) + 'px ' + Math.round(w / 2) + 'px 36px 36px;box-shadow:0 30px 60px rgba(80,60,160,.25)'); },
      circ: function (n, s) { return '<span style="display:inline-flex;flex:none;width:' + s * 2 + 'px;height:' + s * 2 + 'px;border-radius:50%;background:#fff;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(80,60,160,.15)">' + svgI(n, s, A, 1.6) + '</span>'; },
      num: function (n, i, s) { var d = Math.round(s * 1.7); return '<span style="flex:none;width:' + d + 'px;height:' + d + 'px;border-radius:50%;background:' + A + ';color:#fff;font:800 ' + s + 'px/1 ' + RA + ';display:flex;align-items:center;justify-content:center">' + n + '</span>'; },
      cel: function () { return { css: vidro + 'border-radius:30px;padding:22px 26px;', cor: K, tc: M, ti: '' }; }, gap: '26px',
      op: function () { return vidro + 'border-radius:40px;'; },
      quadro: vidro + 'border-radius:48px;',
      modo: 'col', qPad: 60, qW: 170, qGap: 22,
      qItem: function (n, j, txt) { return '<div style="' + vidro + 'border-radius:34px;padding:22px 40px;display:flex;gap:30px;align-items:flex-start">' + V.num(n, j, 44) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        return '<div style="position:absolute;left:130px;top:0;bottom:100px;width:' + (o.foto ? 940 : 1300) + 'px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="margin-top:44px">' + V.tit(o.tit, tamT(o.tit, 150, o.foto ? 940 : 1300, .6)) + '</div>' +
          (o.sub ? '<div style="font:400 44px/1.35 ' + SS + ';color:' + M + ';margin-top:30px">' + esc(o.sub) + '</div>' : '') + '</div>' +
          (o.foto ? V.foto(o.foto, 1180, 130, 580, 780) : '<div style="' + caixaV(1200, 220, 520, 520) + vidro + 'border-radius:50%;display:flex;align-items:center;justify-content:center">' + svgI('fala', 230, A, 1.2) + '</div>');
      },
      divisor: function (o) {
        if (o.foto) return V.foto(o.foto, 150, 140, 560, 760) + '<div style="position:absolute;left:840px;right:150px;top:0;bottom:100px;display:flex;flex-direction:column;justify-content:center">' +
          '<div style="' + vidro + 'border-radius:44px;padding:54px 60px">' + V.kick(o.kick) + '<div style="margin-top:30px">' + V.tit(o.tit, tamT(o.tit, 120, 800, .6)) + '</div></div></div>';
        return '<div style="position:absolute;left:200px;right:200px;top:0;bottom:80px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;gap:34px">' + V.circ(o.ico || 'fala', 70) +
          V.kick(o.kick) + V.tit(o.tit, tamT(o.tit, 140, 1500, .6)) + '</div>';
      }
    };
    return V;
  };
  VISUAIS.suave = FAB.suave();
  /* ══ OS TRÊS VISUAIS TED (Pedro, 05/12/2026): preto, vermelho #E62B1E e branco, aprovados A, B e C dos mockups em
     conversacao-direcao/_visuais/ (gerar-ted.py, ted-A/B/C.jpg). Nada do logo do TED (é marca registrada): só as cores,
     as fontes e a disposição. O balão da FISK fica no canto como nos outros visuais. ══════════════════════════════ */
  var TED = { BG: '#0B0B0B', R: '#E62B1E', K: '#FFFFFF', M: '#B4B4B4', C1: '#181818', LN: '#2E2E2E',
    /* toda foto (e quadro do vídeo da palestra) de canto arredondado (Pedro, 05/12/2026): 28 a 36 px, menor nas fotos pequenas */
    raio: function (w, h) { return Math.max(14, Math.min(34, Math.round(Math.min(w, h) * .05))); } };
  /* 7. TED PALCO (A): Montserrat + Work Sans; o tapete vermelho redondo do palco (o brilho embaixo), números em círculos
     vermelhos, alternativas em pílula */
  FAB['ted-palco'] = function (cs) {
    var BG = TED.BG, R = (cs && cs.c1) || TED.R, K = TED.K, M = TED.M, MO = 'Montserrat', WS = "'Work Sans'";
    var palco = function (cx, cy, w, h) { return '<div style="' + caixaV(cx - w / 2, cy - h / 2, w, h) + 'border-radius:50%;background:radial-gradient(closest-side,#E8362A 0%,#C21F14 55%,rgba(150,20,12,.55) 80%,rgba(11,11,11,0) 100%);box-shadow:0 0 140px 30px rgba(230,43,30,.30)"></div>'; };
    var V = { t: 'Montserrat', b: 'Work Sans', kt: .66, kb: .53, escuro: true, qPeso: 600, rPeso: 400, rPre: '', raio: '50%', raioVid: 34,
      gf: ['Montserrat:wght@500;700;800;900', 'Work Sans:wght@400;500;600;700'],
      fotoIntro: [130, 150, 620, 760],
      p: { fundo: BG, fundo2: TED.C1, prim: K, sec: R, dest: R, txt: K }, c: { txt: K, acc: R, accT: R, mut: M, card: TED.C1 },
      fundo: function (tipo) { return { css: 'background:' + BG + ';', html: /^(conversa|simulacao|dinamica)$/.test(tipo) ? '<div style="' + caixaV(1240, 900, 900, 360) + 'border-radius:50%;background:radial-gradient(closest-side,rgba(230,43,30,.38),rgba(11,11,11,0))"></div>' : '' }; },
      kick: function (t) { return '<div style="font:800 28px/1.2 ' + MO + ';letter-spacing:.2em;text-transform:uppercase;color:' + R + '">' + esc(t) + '</div>'; },
      etiqueta: function (t) { return '<span style="display:inline-block;background:' + R + ';color:#fff;padding:8px 22px;font:800 30px/1.2 ' + MO + ';letter-spacing:.18em;text-transform:uppercase">' + esc(t) + '</span>'; },
      tit: function (t, s) { return '<div style="font:900 ' + s + 'px/1.04 ' + MO + ';color:' + K + '">' + esc(t) + '<span style="color:' + R + '">' + (/[A-Za-zÀ-ÿ]$/.test(String(t)) ? '.' : '') + '</span></div>'; },
      foto: function (u, x, y, w, h) { return imV(u, caixaV(x, y, w, h) + 'border-radius:' + TED.raio(w, h) + 'px;box-shadow:0 0 0 3px rgba(230,43,30,.85),0 30px 90px rgba(230,43,30,.35)'); },
      num: function (n, i, s) { var d = Math.round(s * 1.5); return '<span style="flex:none;width:' + d + 'px;height:' + d + 'px;border-radius:50%;background:' + R + ';color:#fff;font:900 ' + s + 'px/1 ' + MO + ';display:flex;align-items:center;justify-content:center">' + n + '</span>'; },
      cel: function () { return { css: 'background:' + TED.C1 + ';border:2px solid ' + TED.LN + ';border-radius:26px;padding:22px 28px;', cor: K, tc: M, ti: '' }; }, gap: '26px',
      op: function () { return 'background:transparent;border:2px solid #4A4A4A;border-radius:999px;'; },
      quadro: 'background:' + TED.C1 + ';border-radius:34px;box-shadow:0 0 0 3px ' + R + ';',
      modo: 'col', qPad: 34, qW: 150, qGap: 10,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:34px;align-items:flex-start;padding:12px 0">' + V.num(n, j, 46) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        if (o.foto) return palco(560, 1000, 1000, 260) + '<div style="' + caixaV(960, 110, 820, 700) + 'border-radius:36px;box-shadow:0 0 0 4px ' + R + ',0 40px 120px rgba(230,43,30,.45)"></div>' + imV(o.foto, caixaV(960, 110, 820, 700) + 'border-radius:36px') +
          '<div style="position:absolute;left:150px;width:740px;top:0;bottom:260px;display:flex;flex-direction:column;justify-content:center">' + (o.ted ? '<img alt="TED" src="' + esc(o.ted) + '" style="display:block;width:440px;height:auto;margin-bottom:34px">' : '') + '<div>' + V.etiqueta(o.conv) + '</div>' +
          '<div style="font:900 ' + tamT(o.tit, o.ted ? 96 : 112, 740, .66) + 'px/1.04 ' + MO + ';color:' + K + ';margin-top:36px">' + esc(o.tit) + '</div>' +
          (o.sub ? '<div style="font:500 40px/1.3 ' + WS + ';color:' + M + ';margin-top:26px">' + esc(o.sub) + '</div>' : '') +
          (o.nivelPerfil ? '<div style="font:600 36px/1.3 ' + WS + ';color:' + M + ';margin-top:' + (o.sub ? 12 : 30) + 'px">' + esc(o.nivelPerfil) + '</div>' : '') + '</div>';
        var larg = 1500;
        return palco(960, 1000, 1100, 300) +
          '<div style="position:absolute;left:210px;right:210px;top:0;bottom:300px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + (o.ted ? '<img alt="TED" src="' + esc(o.ted) + '" style="display:block;width:480px;height:auto;margin-bottom:34px">' : '') + V.etiqueta(o.conv) +
          '<div style="font:900 ' + tamT(o.tit, o.ted ? 120 : 150, larg, .66) + 'px/1.04 ' + MO + ';color:' + K + ';margin-top:40px">' + esc(o.tit) + '</div>' +
          (o.sub ? '<div style="font:500 44px/1.3 ' + WS + ';color:' + M + ';margin-top:30px">' + esc(o.sub) + '</div>' : '') +
          (o.nivelPerfil ? '<div style="font:600 38px/1.3 ' + WS + ';color:' + M + ';margin-top:' + (o.sub ? 14 : 34) + 'px">' + esc(o.nivelPerfil) + '</div>' : '') + '</div>';
      },
      divisor: function (o) {
        if (o.foto) return palco(480, 1010, 900, 220) + V.foto(o.foto, 140, 130, 640, 760) + '<div style="position:absolute;left:900px;right:150px;top:0;bottom:100px;display:flex;flex-direction:column;justify-content:center">' +
          V.kick(o.kick) + '<div style="margin-top:30px">' + V.tit(o.tit, tamT(o.tit, 130, 870, .66)) + '</div></div>';
        return palco(960, 1000, 1100, 300) + '<div style="position:absolute;left:200px;right:200px;top:0;bottom:280px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.etiqueta(o.kick) +
          '<div style="margin-top:40px">' + V.tit(o.tit, tamT(o.tit, 150, 1500, .66)) + '</div></div>';
      }
    };
    return V;
  };
  VISUAIS['ted-palco'] = FAB['ted-palco']();
  /* 8. TED FAIXA (B): Oswald + Poppins; a barra vermelha na lateral de todo slide, títulos altos em maiúsculas, blocos
     vermelhos com o número sobre cartões escuros */
  FAB['ted-faixa'] = function (cs) {
    var BG = TED.BG, R = (cs && cs.c1) || TED.R, K = TED.K, M = TED.M, OS = 'Oswald', PO = 'Poppins', C1 = TED.C1;
    var V = { t: 'Oswald', b: 'Poppins', kt: .5, kb: .55, maiusc: true, escuro: true, qPeso: 600, rPeso: 400, rPre: '', raioVid: 34,
      gf: ['Oswald:wght@500;600;700', 'Poppins:wght@400;500;600;700'],
      fotoIntro: [140, 150, 640, 760],
      p: { fundo: BG, fundo2: C1, prim: K, sec: R, dest: R, txt: K }, c: { txt: K, acc: R, accT: R, mut: M, card: C1 },
      fundo: function () { return { css: 'background:' + BG + ';', html: '<div style="' + caixaV(0, 0, 40, 1080) + 'background:' + R + '"></div>' }; },
      kick: function (t) { return '<div style="font:600 30px/1.2 ' + OS + ';letter-spacing:.24em;text-transform:uppercase;color:' + R + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:700 ' + s + 'px/1.02 ' + OS + ';text-transform:uppercase;color:' + K + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var rr = TED.raio(w, h); return imV(u, caixaV(x, y, w, h) + 'border-radius:' + rr + 'px;border-top:12px solid ' + R + ';box-sizing:border-box'); },
      num: function (n, i, s) { var d = Math.round(s * 1.45); return '<span style="flex:none;width:' + d + 'px;height:' + d + 'px;background:' + R + ';color:#fff;font:700 ' + s + 'px/1 ' + OS + ';display:flex;align-items:center;justify-content:center">' + n + '</span>'; },
      cel: function () { return { css: 'background:' + C1 + ';border-left:12px solid ' + R + ';padding:22px 26px;', cor: K, tc: M, ti: '' }; }, gap: '24px',
      op: function () { return 'background:' + C1 + ';border:0;border-left:14px solid ' + R + ';border-radius:0;'; },
      quadro: 'background:' + C1 + ';border-top:12px solid ' + R + ';border-radius:34px;',
      modo: 'col', qPad: 40, qW: 160, qGap: 16,
      qItem: function (n, j, txt) { return '<div style="display:flex;align-items:stretch;background:' + C1 + '"><div style="flex:none;width:110px;background:' + R + ';color:#fff;font:700 64px ' + OS + ';display:flex;align-items:center;justify-content:center">' + n + '</div>' +
        '<div style="flex:1;min-width:0;padding:18px 32px">' + txt + '</div></div>'; },
      capa: function (o) {
        var larg = o.foto ? 980 : 1400;
        var tags = o.tags.map(function (x) { return '<span style="background:#fff;color:' + BG + ';padding:6px 18px;font:600 32px/1.2 ' + OS + ';text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        return '<div style="position:absolute;left:150px;top:0;bottom:120px;width:' + larg + 'px;display:flex;flex-direction:column;justify-content:center">' + (o.ted ? '<img alt="TED" src="' + esc(o.ted) + '" style="display:block;width:440px;height:auto;margin-bottom:34px">' : '') + V.kick(o.lema) +
          '<div style="margin-top:30px">' + V.tit(o.tit, tamT(o.tit, o.ted ? 116 : 136, larg - 80, .5)) + '</div>' +
          (o.sub ? '<div style="font:400 40px/1.35 ' + PO + ';color:' + M + ';margin-top:26px">' + esc(o.sub) + '</div>' : '') +
          (tags ? '<div style="margin-top:40px;display:flex;gap:16px;flex-wrap:wrap">' + tags + '</div>' : '') + '</div>' +
          (o.foto ? V.foto(o.foto, 1200, 140, 600, 760) : '');
      },
      divisor: function (o) {
        var larg = o.foto ? 920 : 1450;
        return '<div style="position:absolute;left:150px;top:0;bottom:100px;width:' + larg + 'px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="margin-top:28px">' + V.tit(o.tit, tamT(o.tit, 136, larg - 80, .5)) + '</div><div style="width:160px;height:12px;background:' + R + ';margin-top:40px"></div></div>' +
          (o.foto ? V.foto(o.foto, 1180, 150, 600, 740) : '');
      }
    };
    return V;
  };
  VISUAIS['ted-faixa'] = FAB['ted-faixa']();
  /* 9. TED CITAÇÃO (C): Barlow Condensed + Barlow; grandes blocos vermelhos chapados, aspas gigantes, filetes vermelhos
     sobre as perguntas; no jogo, a pergunta mora numa faixa vermelha */
  FAB['ted-citacao'] = function (cs) {
    var BG = TED.BG, R = (cs && cs.c1) || TED.R, K = TED.K, M = TED.M, BC = "'Barlow Condensed'", BA = 'Barlow';
    var aspas = function (x, y, s, cor) { return '<div style="position:absolute;left:' + x + 'px;top:' + y + 'px;font:800 ' + s + 'px/1 ' + BC + ';color:' + cor + ';font-style:italic">&ldquo;</div>'; };
    var V = { t: 'Barlow Condensed', b: 'Barlow', kt: .46, kb: .5, maiusc: true, escuro: true, qPeso: 600, rPeso: 400, rPre: '', faixaJogo: R, raioVid: 34,
      gf: ['Barlow Condensed:wght@500;600;700;800', 'Barlow:wght@400;500;600;700'],
      fotoIntro: [0, 0, 760, 1080],
      p: { fundo: BG, fundo2: TED.C1, prim: K, sec: R, dest: R, txt: K }, c: { txt: K, acc: R, accT: R, mut: M, card: TED.C1 },
      fundo: function () { return { css: 'background:' + BG + ';', html: '' }; },
      kick: function (t, cor) { return '<div style="font:700 30px/1.2 ' + BC + ';letter-spacing:.38em;text-transform:uppercase;color:' + (cor || R) + '">' + esc(t) + '</div>'; },
      tit: function (t, s, cor) { return '<div style="font:800 ' + s + 'px/.96 ' + BC + ';text-transform:uppercase;color:' + (cor || K) + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var rr = TED.raio(w, h); return '<div style="' + caixaV(x + 36, y + 36, w - 36, h - 36) + 'background:' + R + ';border-radius:' + rr + 'px"></div>' + imV(u, caixaV(x, y, w - 36, h - 36) + 'border-radius:' + rr + 'px'); },
      num: function (n, i, s) { return '<span style="flex:none;width:' + Math.round(s * 1.3) + 'px;font:800 ' + s + 'px/1 ' + BC + ';color:' + R + '">' + (n < 10 ? '0' : '') + n + '</span>'; },
      cel: function (i) { return i === 0 ? { css: 'background:' + R + ';padding:22px 26px;', cor: '#ffffff', tc: '#ffffff', ti: '', op: .9 } : { css: 'border-top:5px solid ' + R + ';background:' + TED.C1 + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '26px 34px',
      op: function () { return 'background:transparent;border:3px solid #ffffff;border-radius:0;'; },
      quadro: 'background:' + TED.C1 + ';box-shadow:30px 30px 0 ' + R + ';border-radius:34px;',
      modo: 'grade', qPad: 70, qW: 60, qGap: 50, qTop: 40,
      qItem: function (n, j, txt, grade) {
        var num = '<div style="font:800 50px/1 ' + BC + ';color:' + R + '">' + (n < 10 ? '0' : '') + n + '</div>';
        if (grade) return '<div style="height:100%;border-top:5px solid ' + R + ';padding:26px 6px 0">' + num + '<div style="margin-top:14px">' + txt + '</div></div>';
        return '<div style="display:flex;gap:30px;border-top:5px solid ' + R + ';padding:22px 6px 18px">' + V.num(n, j, 56) + '<div style="min-width:0">' + txt + '</div></div>';
      },
      capa: function (o) {
        return '<div style="' + caixaV(0, 0, 1100, 1080) + 'background:' + R + '"></div>' + (o.ted ? '<div style="position:absolute;left:110px;top:80px;background:' + BG + ';padding:24px 32px;border-radius:20px"><img alt="TED" src="' + esc(o.ted) + '" style="display:block;width:440px;height:auto"></div>' : aspas(110, 90, 300, 'rgba(0,0,0,.28)')) +
          '<div style="position:absolute;left:120px;top:' + (o.ted ? 330 : 250) + 'px;bottom:120px;width:880px;display:flex;flex-direction:column;justify-content:center">' + V.tit(o.tit, tamT(o.tit, o.ted ? 140 : 170, 880, .46), '#ffffff') +
          (o.sub ? '<div style="font:500 42px/1.3 ' + BA + ';color:#fff;margin-top:30px">' + esc(o.sub) + '</div>' : '') + '</div>' +
          (o.foto ? V.foto(o.foto, 1170, 90, 690, 620) : '') +
          '<div style="position:absolute;left:1190px;right:130px;' + (o.foto ? 'top:720px' : 'top:0;bottom:120px;display:flex;flex-direction:column;justify-content:center') + '">' + V.kick(o.conv) +
          (o.nivelPerfil ? '<div style="font:700 40px/1.2 ' + BC + ';letter-spacing:.06em;text-transform:uppercase;color:#fff;margin-top:26px">' + esc(o.nivelPerfil) + '</div>' : '') + '</div>';
      },
      divisor: function (o) {
        if (o.foto) return '<div style="' + caixaV(0, 0, 1040, 1080) + 'background:' + R + '"></div>' + aspas(110, 80, 260, 'rgba(0,0,0,.28)') +
          '<div style="position:absolute;left:120px;top:250px;bottom:120px;width:820px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick, '#ffffff') +
          '<div style="margin-top:26px">' + V.tit(o.tit, tamT(o.tit, 150, 820, .46), '#ffffff') + '</div></div>' + V.foto(o.foto, 1140, 150, 640, 720);
        return aspas(150, 40, 420, R) + '<div style="position:absolute;left:200px;right:200px;top:0;bottom:80px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="width:140px;height:6px;background:' + R + ';margin:30px 0"></div>' + V.tit(o.tit, tamT(o.tit, 170, 1500, .46)) + '</div>';
      }
    };
    return V;
  };
  VISUAIS['ted-citacao'] = FAB['ted-citacao']();
  /* ══ TUBE (Pedro, 15/12/2026: a série YouTubers refeita do zero, "preserve o skeuomorfismo de parecer que é uma tela
     do YouTube, mas pode criar do seu próprio jeito"). O site de vídeo no modo escuro: a barra de cima com o logo da
     série, a busca e o sino; embaixo, a barra do player, que anda com a aula (o vermelho avança pelo tipo do slide); a
     capa é a página do vídeo (o player, o canal com o Subscribe e a coluna "Up next" com as partes da aula); as perguntas
     viram comentários, com avatar, @ e os botões de curtir, e as respostas-modelo, respostas ao comentário; as colunas
     de foto viram um Short em pé. design.cores = { c1?: o vermelho, busca?: o texto da busca, canal?: o nome do canal }.
     Nada da marca do YouTube: o logo é o nome da série ("YouTubers") ao lado de um botão de play genérico. ══════════ */
  ICV.joinha = '<path d="M7 10v10H4V10z"/><path d="M7 10l4-7c1.2 0 2 .9 2 2v4h5.2a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 16.9 20H7"/>';
  ICV.busca = '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>';
  ICV.sino = '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>';
  ICV.menu = '<path d="M4 7h16M4 12h16M4 17h16"/>';
  ICV.mic = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>';
  ICV.prox = '<path d="M6 6v12l8.5-6z"/><path d="M18 6v12"/>';
  ICV.tela = '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>';
  ICV.engrenagem = '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>';
  ICV.compartilhar = '<path d="M14 5l6 6-6 6"/><path d="M20 11H11a7 7 0 0 0-7 7"/>';
  FAB.tube = function (cs) {
    cs = cs || {};
    var BG = '#0F0F0F', K = '#F1F1F1', M = '#AAAAAA', CD = '#272727', LN = '#3F3F3F', A = cs.c1 || '#FF0033', AZ = '#3EA6FF', R0 = 'Roboto';
    var busca = String(cs.busca || 'english conversation practice'), canal = String(cs.canal || 'Fisk Conversation');
    var PROG = { capa: .02, objetivos: .07, divisor: .12, vocabulario: .18, introducao: .25, personagens: .3, video: .34, parte: .4, conversa: .52, enquete: .6, simulacao: .62, dinamica: .66, chave: .68, audio: .7, jogo: .78, revisao: .88, avaliacao: .94, fechamento: 1 };
    var COR_AV = ['#E8663D', '#1E9E8F', '#7E57C2', '#2F80ED', '#D6457A', '#7CB342', '#E0A400', '#8D6E63'];
    var NOMES = ['alex.talks', 'bia_learns', 'caio.speaks', 'duda.daily', 'enzo_english', 'fefe.fluent', 'gabi.chats', 'heitor.en', 'isa_studies', 'joao.vlogs', 'kaka.reads', 'lia.loves.english'];
    var playF = function (s, cor) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" style="display:block;flex:none"><path d="M8 5.5v13l10.5-6.5z" fill="' + (cor || '#fff') + '"/></svg>'; };
    function marca(s) {
      return '<div style="display:flex;align-items:center;gap:' + Math.round(s * .3) + 'px"><div style="width:' + Math.round(s * 1.42) + 'px;height:' + s + 'px;border-radius:' + Math.round(s * .3) + 'px;background:' + A + ';display:flex;align-items:center;justify-content:center">' + playF(Math.round(s * .7)) + '</div>' +
        '<span style="font:700 ' + Math.round(s * .95) + 'px/1 ' + R0 + ';letter-spacing:-.045em;color:#fff">YouTubers</span></div>';
    }
    function tempo(f) { var t = Math.round(f * 20 * 60); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
    function barra(f, y, comControles) {   /* a barra do player: o vermelho até f, a bolinha, e (nos slides grandes) os botões */
      return '<div style="' + caixaV(0, y, 1920, 8) + 'background:rgba(255,255,255,.22)"></div><div style="' + caixaV(0, y, Math.round(1920 * f), 8) + 'background:' + A + '"></div>' +
        '<div style="' + caixaV(Math.round(1920 * f) - 11, y - 7, 22, 22) + 'border-radius:50%;background:' + A + '"></div>' +
        (comControles ? '<div style="position:absolute;left:40px;top:' + (y + 18) + 'px;display:flex;align-items:center;gap:34px;color:#fff;font:500 30px/1 ' + R0 + '">' + playF(40) + svgI('prox', 36, '#fff', 2) + svgI('som', 38, '#fff', 2) +
          '<span>' + tempo(f) + ' / 20:00</span></div>' : '');
    }
    var V = { t: 'Roboto', b: 'Roboto', kt: .56, kb: .5, escuro: true, qPeso: 500, rPeso: 400, rPre: '', raioVid: 24, raio: '18px',
      gf: ['Roboto:ital,wght@0,400;0,500;0,700;0,900;1,400'],
      fotoIntro: [150, 140, 560, 780],
      p: { fundo: BG, fundo2: CD, prim: K, sec: A, dest: A, txt: K }, c: { txt: K, acc: A, accT: '#FF5470', mut: M, card: CD },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        var topo = '<div style="' + caixaV(0, 0, 1920, 56) + 'background:' + BG + ';border-bottom:1px solid #222"></div>' +
          '<div style="position:absolute;left:30px;top:14px">' + svgI('menu', 28, '#fff', 2) + '</div><div style="position:absolute;left:86px;top:13px">' + marca(30) + '</div>' +
          '<div style="' + caixaV(640, 8, 560, 40) + 'border:1px solid #303030;border-radius:20px 0 0 20px;background:#121212;display:flex;align-items:center;padding:0 22px;font:400 22px/1 ' + R0 + ';color:#9A9A9A;white-space:nowrap;overflow:hidden">' + esc(busca) + '</div>' +
          '<div style="' + caixaV(1200, 8, 76, 40) + 'border:1px solid #303030;border-left:0;border-radius:0 20px 20px 0;background:#222;display:flex;align-items:center;justify-content:center">' + svgI('busca', 24, '#fff', 2) + '</div>' +
          '<div style="' + caixaV(1292, 8, 40, 40) + 'border-radius:50%;background:#222;display:flex;align-items:center;justify-content:center">' + svgI('mic', 22, '#fff', 2) + '</div>' +
          '<div style="position:absolute;left:1790px;top:13px">' + svgI('sino', 30, '#fff', 2) + '</div><div style="' + caixaV(1846, 10, 36, 36) + 'border-radius:50%;background:#C2185B;color:#fff;font:500 20px/36px ' + R0 + ';text-align:center">F</div>';
        return { css: 'background:' + BG + ';', html: topo + (tipo === 'capa' ? '' : grande && tipo !== 'fechamento' ? barra(PROG[tipo] || .5, 1000, true) : barra(PROG[tipo] || .5, 1072, false)) };
      },
      kick: function (t, cor) { return '<div style="display:flex;align-items:center;gap:14px;font:500 28px/1.2 ' + R0 + ';color:' + (cor || M) + '"><span style="flex:none;width:14px;height:14px;border-radius:50%;background:' + A + '"></span><span>' + esc(t) + '</span></div>'; },
      tit: function (t, s) { return '<div style="font:700 ' + s + 'px/1.12 ' + R0 + ';letter-spacing:-.01em;color:' + K + '">' + esc(t) + '</div>'; },
      /* a foto vira um Short: em pé, de canto redondo, com os botões de curtir e compartilhar do lado */
      foto: function (u, x, y, w, h) {
        var mx = Math.max(24, Math.round(w * .06)), x1 = x + mx, y1 = Math.max(y, 0) + 80, w1 = w - 2 * mx, h1 = Math.min(h, 1080 - Math.max(y, 0)) - 150, bt = function (ic, n) {
          return '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;color:#fff;font:500 22px/1 ' + R0 + '"><div style="width:62px;height:62px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center">' + ic + '</div>' + n + '</div>'; };
        return '<div style="' + caixaV(x1, y1, w1, h1) + 'border-radius:26px;overflow:hidden;background:#000;box-shadow:0 18px 50px rgba(0,0,0,.6)">' + imV(u, 'inset:0;width:100%;height:100%') +
          '<div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.7) 0%,rgba(0,0,0,0) 32%)"></div>' +
          '<div style="position:absolute;right:16px;bottom:30px;display:flex;flex-direction:column;gap:18px">' + bt(svgI('joinha', 32, '#fff', 2), '12K') + bt(svgI('fala', 32, '#fff', 2), '348') + bt(svgI('compartilhar', 32, '#fff', 2), 'Share') + '</div>' +
          '<div style="position:absolute;left:22px;bottom:30px;display:flex;align-items:center;gap:12px;font:500 24px/1 ' + R0 + ';color:#fff"><span style="width:40px;height:40px;border-radius:50%;background:' + A + ';display:flex;align-items:center;justify-content:center">' + playF(22) + '</span>@' + esc(canal.replace(/\s+/g, '').toLowerCase()) + '</div></div>';
      },
      num: function (n, i, s) { return '<span style="flex:none;min-width:' + Math.round(s * 2.4) + 'px;font:500 ' + s + 'px/1 ' + R0 + ';color:' + AZ + '">' + tempo(Math.min(.98, n * .06)) + '</span>'; },
      cel: function () { return { css: 'background:' + CD + ';border-radius:18px;padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '24px 28px',
      op: function () { return 'background:' + CD + ';border:2px solid ' + LN + ';border-radius:999px;'; },
      quadro: 'background:' + CD + ';border-radius:24px;',
      modo: 'col', qPad: 104, qW: 122, qGap: 14,
      resp: function (r0, s) { return '<div style="display:flex;gap:14px;align-items:baseline;margin-top:10px;font:400 ' + s + 'px/1.3 ' + R0 + ';color:#CFCFCF"><span style="flex:none;color:' + AZ + ';font-weight:500">↳</span><span>' + esc(r0) + '</span></div>'; },
      qItem: function (n, j, txt) {
        var nome = NOMES[(n - 1) % NOMES.length], cor = COR_AV[(n - 1) % COR_AV.length], gostei = [214, 87, 1200, 56, 342, 19, 98, 640][(n - 1) % 8];
        return '<div style="display:flex;gap:28px;padding:6px 0">' +
          '<div style="flex:none;width:94px;height:94px;border-radius:50%;background:' + cor + ';color:#fff;font:500 46px/94px ' + R0 + ';text-align:center">' + nome.charAt(0).toUpperCase() + '</div>' +
          '<div style="min-width:0;flex:1"><div style="font:500 28px/1.2 ' + R0 + ';color:' + M + ';margin-bottom:8px"><span style="color:' + K + '">@' + nome + '</span>&nbsp; ' + ((n * 3) % 11 + 1) + ' days ago</div>' + txt +
          '<div style="display:flex;align-items:center;gap:30px;margin-top:12px;font:500 26px/1 ' + R0 + ';color:' + M + '">' + svgI('joinha', 30, M, 1.8) + '<span style="margin-left:-18px">' + (gostei >= 1000 ? (gostei / 1000).toFixed(1) + 'K' : gostei) + '</span>' +
          '<span style="display:block;transform:rotate(180deg)">' + svgI('joinha', 30, M, 1.8) + '</span><span style="color:' + K + '">Reply</span></div></div></div>';
      },
      capa: function (o) {
        var cartao = function (t, sub, u, y, k) {
          return '<div style="position:absolute;left:1300px;top:' + y + 'px;width:560px;display:flex;gap:18px">' +
            '<div style="position:relative;flex:none;width:250px;height:141px;border-radius:12px;overflow:hidden;background:' + CD + '">' + (u ? imV(u, 'inset:0;width:100%;height:100%') : '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">' + svgI(k, 64, M, 1.6) + '</div>') +
            '<span style="position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.8);color:#fff;font:500 20px/1 ' + R0 + ';padding:4px 7px;border-radius:5px">' + ['3:20', '6:45', '4:10', '2:30'][y % 4] + '</span></div>' +
            '<div style="min-width:0"><div style="font:500 28px/1.25 ' + R0 + ';color:' + K + '">' + esc(t) + '</div><div style="font:400 22px/1.3 ' + R0 + ';color:' + M + ';margin-top:8px">' + esc(canal) + '<br>' + esc(sub) + '</div></div></div>';
        };
        var tags = [o.conv].concat(o.tags || []).filter(Boolean).map(function (t) { return '#' + String(t).replace(/[^\wÀ-ÿ+]/g, ''); }).join(' ');
        return '<div style="' + caixaV(60, 96, 1200, 675) + 'border-radius:24px;overflow:hidden;background:#000">' + (o.foto ? imV(o.foto, 'inset:0;width:100%;height:100%') : '') +
          '<div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.75) 0%,rgba(0,0,0,0) 30%)"></div>' +
          '<div style="position:absolute;left:50%;top:50%;margin:-62px 0 0 -88px;width:176px;height:124px;border-radius:34px;background:' + A + ';display:flex;align-items:center;justify-content:center;box-shadow:0 10px 30px rgba(0,0,0,.5)">' + playF(82) + '</div>' +
          '<div style="' + caixaV(0, 627, 1200, 6) + 'background:rgba(255,255,255,.25)"></div><div style="' + caixaV(0, 627, 40, 6) + 'background:' + A + '"></div>' +
          '<div style="position:absolute;left:28px;top:644px;display:flex;align-items:center;gap:30px;color:#fff;font:500 24px/1 ' + R0 + '">' + playF(30) + svgI('prox', 28, '#fff', 2) + svgI('som', 28, '#fff', 2) + '<span>0:00 / 20:00</span></div>' +
          '<div style="position:absolute;right:28px;top:642px;display:flex;align-items:center;gap:28px">' + '<span style="border:2px solid #fff;border-radius:4px;color:#fff;font:700 16px/1 ' + R0 + ';padding:3px 5px">CC</span>' + svgI('engrenagem', 30, '#fff', 1.8) + svgI('tela', 30, '#fff', 2) + '</div></div>' +
          '<div style="position:absolute;left:66px;top:792px;width:1190px;font:500 26px/1.2 ' + R0 + ';color:' + AZ + '">' + esc(tags) + '</div>' +
          '<div style="position:absolute;left:62px;top:828px;width:1200px;font:700 ' + Math.min(58, tamT(o.tit, 58, 1200, .5)) + 'px/1.15 ' + R0 + ';color:' + K + ';max-height:136px;overflow:hidden">' + esc(o.tit) + '</div>' +
          '<div style="position:absolute;left:62px;top:972px;display:flex;align-items:center;gap:20px">' +
          '<span style="width:64px;height:64px;border-radius:50%;background:' + A + ';display:flex;align-items:center;justify-content:center">' + playF(34) + '</span>' +
          '<div><div style="font:500 30px/1.2 ' + R0 + ';color:' + K + '">' + esc(canal) + ' <span style="color:' + M + '">✓</span></div><div style="font:400 22px/1.2 ' + R0 + ';color:' + M + '">' + esc(cs.sub || 'English teacher on YouTube') + '</div></div>' +
          '<span style="margin-left:22px;background:#fff;color:#0F0F0F;font:500 28px/1 ' + R0 + ';padding:16px 30px;border-radius:999px">Subscribe</span>' +
          '<span style="margin-left:14px;background:' + CD + ';color:#fff;font:500 26px/1 ' + R0 + ';padding:14px 26px;border-radius:999px;display:flex;align-items:center;gap:12px">' + svgI('joinha', 30, '#fff', 1.8) + '24K</span></div>' +
          '<div style="position:absolute;left:1300px;top:96px;display:flex;gap:12px">' + ['All', 'English', 'Pronunciation'].map(function (c, i) { return '<span style="font:500 24px/1 ' + R0 + ';padding:12px 20px;border-radius:12px;background:' + (i ? CD : '#fff') + ';color:' + (i ? '#fff' : '#0F0F0F') + '">' + c + '</span>'; }).join('') + '</div>' +
          cartao('Important words you need', 'Up next · 4.1K views', o.foto2, 180, 'livro') + cartao('Pair work: talk about it!', '12K views · 1 day ago', '', 350, 'fala') +
          cartao('Language Game: can you get 100%?', '8.7K views · 3 days ago', '', 520, 'trofeu') + cartao('How did the class go?', '2K views · 1 week ago', '', 690, 'estrela');
      },
      divisor: function (o) {
        if (o.ico === 'coracao') return '<div style="position:absolute;left:0;right:0;top:56px;bottom:90px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">' +
          '<div style="font:500 30px/1.2 ' + R0 + ';color:' + M + '">' + esc(o.kick) + '</div>' + '<div style="margin-top:26px">' + V.tit(o.tit, tamT(o.tit, 120, 1500, .56)) + '</div>' +
          '<div style="display:flex;gap:26px;margin-top:56px;align-items:center"><span style="background:#fff;color:#0F0F0F;font:500 44px/1 ' + R0 + ';padding:24px 52px;border-radius:999px;display:flex;align-items:center;gap:18px">' + svgI('sino', 44, '#0F0F0F', 2) + 'Subscribe</span>' +
          '<span style="background:' + CD + ';color:#fff;font:500 40px/1 ' + R0 + ';padding:22px 44px;border-radius:999px;display:flex;align-items:center;gap:18px">' + svgI('joinha', 46, '#fff', 1.8) + 'Like</span></div></div>';
        /* capítulo: miniatura desenhada com um ícone, nunca a foto (Pedro, 15/12/2026: "não precisa ter a cara dela o tempo todo") */
        var GR = [['#3EA6FF', '#1E3A8A'], ['#FF4D6D', '#7A0019'], ['#22C55E', '#14532D'], ['#A855F7', '#3B0764'], ['#FF8A3D', '#7C2D12']][GX.t++ % 5];   /* cor nova a cada capítulo */
        GR[2] = /pair|part|parte|conversa/i.test(o.kick || '') ? 'fala' : ['livro', 'estrela', 'trofeu', 'fala'][(o.k || 0) % 4];
        if (o.k !== undefined) return '<div style="' + caixaV(140, 200, 960, 540) + 'border-radius:24px;overflow:hidden;background:linear-gradient(135deg,' + GR[0] + ',' + GR[1] + ')">' +
          '<div style="position:absolute;right:-90px;top:-90px;width:420px;height:420px;border-radius:50%;background:rgba(255,255,255,.08)"></div><div style="position:absolute;left:-60px;bottom:-120px;width:360px;height:360px;border-radius:50%;background:rgba(0,0,0,.14)"></div>' +
          '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">' + (o.k === 4 ? playF(200) : svgI(GR[2], 230, '#fff', 1.4)) + '</div>' +
          '<span style="position:absolute;right:16px;bottom:16px;background:rgba(0,0,0,.8);color:#fff;font:500 26px/1 ' + R0 + ';padding:6px 10px;border-radius:6px">' + tempo(PROG.parte) + '</span></div>' +
          '<div style="position:absolute;left:1170px;right:110px;top:56px;bottom:120px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) + '<div style="margin-top:26px">' + V.tit(o.tit, tamT(o.tit, 112, 640, .56)) + '</div>' +
          '<div style="margin-top:30px;font:400 28px/1.3 ' + R0 + ';color:' + M + '">' + esc(canal) + ' · Chapter ' + ((o.k || 0) + 1) + '</div></div>';
        return '<div style="position:absolute;left:200px;right:200px;top:56px;bottom:120px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' +
          '<div style="width:196px;height:138px;border-radius:38px;background:' + A + ';display:flex;align-items:center;justify-content:center;margin-bottom:44px">' + playF(90) + '</div>' + V.kick(o.kick) +
          '<div style="margin-top:24px">' + V.tit(o.tit, tamT(o.tit, 140, 1500, .56)) + '</div></div>';
      }
    };
    return V;
  };
  VISUAIS.tube = FAB.tube();
  /* ══ GALÁXIA (Pedro, 15/12/2026, o trailer de Star Wars: Starfighter: "estética muito bonita, com muitos pôsteres...
     imagens do universo, estrelas... nada infantilizado, chique"). O céu fundo de estrelas (fixas: a mesma semente dá
     o mesmo céu em todo slide) com duas nebulosas apagadas, Jost em caixa alta e bem espaçada (a letra dos cartazes),
     um dourado pálido em filetes finos, cantoneiras nos slides grandes e pôsteres com moldura fina e brilho. Sem logo
     de filme: as imagens são as da atividade. design.cores = { c1?: o dourado }. ══════════════════════════════════ */
  var GX = { base: '', n: 0, m: 0, t: 0 };   /* o visual galaxia lê daqui a base do Hub (montar) e a roda das nebulosas */
  FAB.galaxia = function (cs) {
    cs = cs || {};
    var BG = '#04060C', K = '#F3EEE2', M = '#A8A396', A = cs.c1 || '#E3C16F', LN = 'rgba(227,193,111,.30)', JO = 'Jost';
    /* as nebulosas são fotos do Webb e do Hubble (NASA, domínio público) servidas pelo Hub: cada slide grande pega a
       próxima da roda, e os de conteúdo levam uma bem apagada num canto (Pedro, 15/12/2026: "mais cósmico, imagens
       do universo preenchendo o espaço") */
    var NEB = ['carina', 'orion', 'andromeda', 'helix'], neb = function (n) { return GX.base + 'assets/visuais/galaxia/' + n + '.jpg'; };
    var ceu = (function () {   /* 300 estrelas fixas, em quatro tamanhos e três brilhos */
      var h = 7, rnd = function () { h = (h * 16807) % 2147483647; return h / 2147483647; }, g = [];
      for (var i = 0; i < 300; i++) {
        var x = (rnd() * 100).toFixed(2), y = (rnd() * 100).toFixed(2), r = rnd(), s = r > .97 ? 3.4 : r > .88 ? 2.4 : r > .6 ? 1.6 : 1.1, c = ['255,255,255', '205,220,255', '255,236,200'][Math.floor(rnd() * 3)], a = (.3 + rnd() * .7).toFixed(2);
        g.push('radial-gradient(' + s + 'px ' + s + 'px at ' + x + '% ' + y + '%,rgba(' + c + ',' + a + ') 50%,transparent 100%)');
      }
      return g.concat(['radial-gradient(ellipse 900px 520px at 84% 16%,rgba(70,120,230,.34),transparent 70%)', 'radial-gradient(ellipse 800px 500px at 8% 96%,rgba(210,140,70,.16),transparent 70%)', 'radial-gradient(ellipse 1100px 700px at 40% 60%,rgba(40,80,190,.22),transparent 70%)']).join(',');
    })();
    /* estrelas grandes com halo e raios, poucas, só nos slides grandes */
    var brilho = function (x, y, s) { return '<div style="position:absolute;left:' + (x - s * 2) + 'px;top:' + (y - s * 2) + 'px;width:' + s * 4 + 'px;height:' + s * 4 + 'px;background:radial-gradient(circle,rgba(255,255,255,.95) 0,rgba(200,220,255,.5) ' + Math.round(s * .35) + 'px,transparent ' + s * 2 + 'px)"></div>' +
      '<div style="position:absolute;left:' + (x - s * 3) + 'px;top:' + (y - .5) + 'px;width:' + s * 6 + 'px;height:1px;background:linear-gradient(to right,transparent,rgba(255,255,255,.8),transparent)"></div>' +
      '<div style="position:absolute;left:' + (x - .5) + 'px;top:' + (y - s * 3) + 'px;width:1px;height:' + s * 6 + 'px;background:linear-gradient(transparent,rgba(255,255,255,.8),transparent)"></div>'; };
    var canto = function (x, y, rx, ry) { return '<div style="' + caixaV(x, y, 46, 46) + 'border-' + (ry ? 'bottom' : 'top') + ':1.5px solid ' + A + ';border-' + (rx ? 'right' : 'left') + ':1.5px solid ' + A + ';opacity:.8"></div>'; };
    var estrela4 = function (s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" style="display:block;flex:none"><path d="M12 1.5l1.6 8.9 8.9 1.6-8.9 1.6L12 22.5l-1.6-8.9L1.5 12l8.9-1.6z" fill="' + A + '"/></svg>'; };
    var orbita = function (x, y, w, h, rot) { return '<div style="' + caixaV(x, y, w, h) + 'border:1px solid rgba(227,193,111,.22);border-radius:50%;transform:rotate(' + rot + 'deg)"></div>'; };
    /* o sabre de luz: cabo de metal e lâmina de núcleo branco com halo colorido (azul, ou vermelho de vez em quando) */
    var NE = '#4FB3FF', VM = '#FF3B3B';
    var sabre = function (w, cor, alto) { alto = alto || 12;
      return '<div style="display:flex;align-items:center;flex:none"><div style="width:' + Math.round(alto * 9) + 'px;height:' + Math.round(alto * 1.9) + 'px;border-radius:3px;background:linear-gradient(#E9EDF2,#8A929C 45%,#4A5058 55%,#B9C0C8);box-shadow:inset ' + Math.round(alto * 2) + 'px 0 0 -' + Math.round(alto * 1.4) + 'px #222"></div>' +
        '<div style="width:' + w + 'px;height:' + alto + 'px;border-radius:0 ' + alto + 'px ' + alto + 'px 0;background:#fff;box-shadow:0 0 ' + Math.round(alto * .8) + 'px #fff,0 0 ' + Math.round(alto * 2.2) + 'px ' + cor + ',0 0 ' + Math.round(alto * 5) + 'px ' + cor + ',0 0 ' + Math.round(alto * 11) + 'px ' + cor + '"></div></div>'; };
    var linha = function (larg, cor) { return '<div style="margin:40px 0 38px">' + sabre(larg + 380, cor || NE) + '</div>'; };
    /* o salto para o hiperespaço: raios azuis saindo do centro, apagados no meio */
    var hiper = function (op) { var m = 'radial-gradient(circle at 50% 50%,transparent 0,transparent 140px,#000 520px)';
      return '<div style="position:absolute;inset:0;opacity:' + (op || .8) + ';background:repeating-conic-gradient(from 0deg at 50% 50%,rgba(150,200,255,0) 0deg,rgba(150,200,255,.55) .35deg,rgba(60,120,255,.18) .7deg,rgba(150,200,255,0) 1.3deg,rgba(150,200,255,0) 2.1deg);-webkit-mask-image:' + m + ';mask-image:' + m + '"></div>' +
        '<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 50%,rgba(170,215,255,.35) 0,rgba(40,90,200,.18) 30%,transparent 65%)"></div>'; };
    var V = { t: 'Jost', b: 'Jost', kt: .74, kb: .5, maiusc: true, escuro: true, qPeso: 500, rPeso: 400, rPre: '', raioVid: 2,
      gf: ['Jost:ital,wght@0,300;0,400;0,500;0,600;1,400'],
      fotoIntro: [0, 0, 780, 1080],
      p: { fundo: BG, fundo2: '#0D111C', prim: K, sec: A, dest: A, txt: K }, c: { txt: K, acc: A, accT: A, mut: M, card: '#0D111C' },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo), html = '';
        if (grande) html = canto(40, 40, 0, 0) + canto(1834, 40, 1, 0) + canto(40, 994, 0, 1) + brilho(1480, 150, 9) + brilho(330, 880, 6) + brilho(1700, 760, 5);
        else {   /* conteúdo: uma nebulosa apagada que se dissolve no céu, alternando o canto */
          var n = GX.m++, dir = n % 2;
          html = '<img alt="" src="' + neb(NEB[n % NEB.length]) + '" style="position:absolute;' + (dir ? 'left:-180px' : 'right:-180px') + ';top:-140px;width:1240px;height:820px;object-fit:cover;opacity:.62;' +
            '-webkit-mask-image:radial-gradient(ellipse 55% 55% at ' + (dir ? '35%' : '65%') + ' 40%,#000 0%,rgba(0,0,0,.45) 45%,transparent 80%);mask-image:radial-gradient(ellipse 55% 55% at ' + (dir ? '35%' : '65%') + ' 40%,#000 0%,rgba(0,0,0,.45) 45%,transparent 80%)">' +
            '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to bottom,rgba(4,6,12,.05),rgba(4,6,12,.4))"></div>';
        }
        return { css: 'background-color:' + BG + ';background-image:' + ceu + ';', html: html };
      },
      kick: function (t, cor) { return '<div style="font:500 26px/1.3 ' + JO + ';letter-spacing:.5em;text-transform:uppercase;color:' + (cor || A) + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:500 ' + s + 'px/1.06 ' + JO + ';letter-spacing:.1em;text-transform:uppercase;color:' + K + ';text-shadow:0 0 18px rgba(120,190,255,.55),0 0 46px rgba(60,140,255,.35),0 2px 30px rgba(0,0,0,.6)">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) {
        var lado = x <= 0 ? 'right' : 'left', borda = x <= 0 ? x + w - 1 : x;
        return imV(u, caixaV(x, y, w, h)) + '<div style="' + caixaV(x, y, w, h) + 'background:linear-gradient(to ' + lado + ',rgba(4,6,12,0) 0%,rgba(4,6,12,.04) 70%,rgba(4,6,12,.92) 100%)"></div>' +
          '<div style="' + caixaV(borda, y + 60, 1.5, h - 120) + 'background:linear-gradient(transparent,' + A + ',transparent)"></div>';
      },
      num: function (n, i, s) { return '<span style="flex:none;width:' + Math.round(s * 1.5) + 'px;font:300 ' + s + 'px/1 ' + JO + ';letter-spacing:.04em;color:' + A + '">' + (n < 10 ? '0' : '') + n + '</span>'; },
      cel: function () { return { css: 'background:rgba(10,18,40,.62);border:1.5px solid rgba(110,190,255,.7);box-shadow:0 0 16px rgba(70,160,255,.45),inset 0 0 22px rgba(70,160,255,.12);border-radius:6px;padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '24px 30px',
      op: function () { return 'background:rgba(10,18,40,.7);border:1.5px solid rgba(110,190,255,.75);box-shadow:0 0 16px rgba(70,160,255,.45);border-radius:6px;'; },
      quadro: 'background:rgba(10,18,40,.6);border:1.5px solid rgba(110,190,255,.6);box-shadow:0 0 18px rgba(70,160,255,.35);border-radius:6px;',
      modo: 'col', qPad: 46, qW: 130, qGap: 0,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:34px;padding:20px 0 22px;border-bottom:1px solid rgba(110,190,255,.35);box-shadow:0 10px 12px -12px rgba(80,170,255,.8)">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        GX.n = 0;
        var tags = (o.tags || []).map(function (x) { return '<span style="border:1px solid ' + LN + ';background:rgba(4,6,12,.5);color:' + K + ';padding:10px 22px;font:500 24px/1 ' + JO + ';letter-spacing:.3em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + linha(160) + V.tit(o.tit, tamT(o.tit, 118, larg, .74)) + (o.sub ? '<div style="font:400 38px/1.4 ' + JO + ';color:' + M + ';margin-top:30px">' + esc(o.sub) + '</div>' : '') +
          '<div style="margin-top:46px;display:flex;gap:16px">' + tags + '</div>'; };
        var fundoNeb = imV(neb('carina'), caixaV(0, 0, 1920, 1080) + 'opacity:.75') + '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to right,rgba(4,6,12,.94) 0%,rgba(4,6,12,.7) 45%,rgba(4,6,12,.25) 100%)"></div>' +
          '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to bottom,rgba(4,6,12,.6) 0%,rgba(4,6,12,0) 30%,rgba(4,6,12,0) 70%,rgba(4,6,12,.8) 100%)"></div>' + orbita(-300, 520, 1600, 700, -8);
        if (o.foto) return fundoNeb + '<div style="' + caixaV(1150, 80, 620, 920) + 'box-shadow:0 0 60px rgba(80,170,255,.45),0 0 160px rgba(60,140,255,.3),0 40px 90px rgba(0,0,0,.7)"></div>' + imV(o.foto, caixaV(1150, 80, 620, 920)) +
          '<div style="' + caixaV(1130, 60, 660, 960) + 'border:1px solid ' + LN + '"></div>' + brilho(1130, 60, 7) +
          '<div style="position:absolute;left:150px;width:900px;top:0;bottom:40px;display:flex;flex-direction:column;justify-content:center">' + texto(900) + '</div>';
        return fundoNeb + '<div style="position:absolute;left:200px;right:200px;top:0;bottom:40px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = GX.n++, nb = neb(NEB[(n + 1) % NEB.length]);
        /* fechamento: a curva da Terra vista da Estação Espacial, com o título no céu */
        if (o.ico === 'coracao') return imV(neb('aurora'), caixaV(0, 300, 1920, 1080) + 'object-position:center 40%') + '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to bottom,' + BG + ' 0%,rgba(4,6,12,.7) 30%,rgba(4,6,12,0) 60%)"></div>' +
          '<div style="position:absolute;left:200px;right:200px;top:150px;display:flex;flex-direction:column;align-items:center;text-align:center">' + V.kick(o.kick) +
          '<div style="display:flex;align-items:center;gap:20px;margin:34px 0"><div style="height:1px;width:120px;background:linear-gradient(to left,' + A + ',transparent)"></div>' + estrela4(26) + '<div style="height:1px;width:120px;background:linear-gradient(to right,' + A + ',transparent)"></div></div>' +
          V.tit(o.tit, tamT(o.tit, 130, 1500, .74)) + '</div>';
        var neb0 = imV(nb, caixaV(0, 0, 1920, 1080) + 'opacity:.8'), titulo = function (x, w, s) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:0;bottom:80px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) + linha(110, n % 4 === 3 ? VM : NE) + V.tit(o.tit, tamT(o.tit, s, w, .74)) + '</div>'; };
        if (!o.foto) return hiper(.9) + '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:radial-gradient(ellipse 45% 40% at 50% 50%,rgba(4,6,12,.55),rgba(4,6,12,0))"></div>' +
          '<div style="position:absolute;left:200px;right:200px;top:0;bottom:60px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.kick(o.kick) +
          '<div style="display:flex;align-items:center;gap:20px;margin:34px 0"><div style="height:1px;width:120px;background:linear-gradient(to left,' + A + ',transparent)"></div>' + estrela4(26) + '<div style="height:1px;width:120px;background:linear-gradient(to right,' + A + ',transparent)"></div></div>' + V.tit(o.tit, tamT(o.tit, 140, 1500, .74)) + '</div>';
        var escuro = '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to right,rgba(4,6,12,.92) 0%,rgba(4,6,12,.55) 45%,rgba(4,6,12,.15) 100%)"></div>';
        switch (n % 3) {
          case 0:   /* a cena numa escotilha redonda, com anel dourado e órbita, sobre a nebulosa */
            return neb0 + escuro + orbita(1000, 120, 860, 860, 0) + orbita(880, 300, 1120, 480, -14) +
              '<div style="' + caixaV(1080, 200, 700, 700) + 'border-radius:50%;overflow:hidden;box-shadow:0 0 0 3px #CFE9FF,0 0 14px 4px ' + NE + ',0 0 50px 10px rgba(79,179,255,.6),0 0 160px rgba(60,140,255,.4)">' + imV(o.foto, 'inset:0;width:100%;height:100%') + '</div>' +
              brilho(1100, 260, 8) + titulo(150, 840, 120);
          case 1:   /* a cena em painel alto, emoldurado, à esquerda; o título à direita */
            return neb0 + '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:linear-gradient(to left,rgba(4,6,12,.92) 0%,rgba(4,6,12,.55) 45%,rgba(4,6,12,.2) 100%)"></div>' +
              '<div style="' + caixaV(150, 110, 640, 860) + 'box-shadow:0 0 0 2px #FFD9D9,0 0 16px 4px ' + VM + ',0 0 60px 8px rgba(255,59,59,.45),0 40px 90px rgba(0,0,0,.7)"></div>' + imV(o.foto, caixaV(150, 110, 640, 860)) +
              '<div style="' + caixaV(130, 90, 680, 900) + 'border:1px solid ' + LN + '"></div>' + brilho(810, 990, 6) + titulo(930, 850, 116);
          default:  /* a cena larga, em faixa de cinema, com a nebulosa em cima e embaixo */
            return neb0 + '<div style="' + caixaV(0, 0, 1920, 1080) + 'background:rgba(4,6,12,.35)"></div>' +
              '<div style="' + caixaV(0, 470, 1920, 470) + 'box-shadow:0 0 80px rgba(0,0,0,.8)"></div>' + imV(o.foto, caixaV(0, 470, 1920, 470) + 'object-position:center 30%') +
              '<div style="' + caixaV(0, 466, 1920, 5) + 'background:#fff;box-shadow:0 0 6px #fff,0 0 18px ' + NE + ',0 0 44px ' + NE + '"></div><div style="' + caixaV(0, 938, 1920, 5) + 'background:#fff;box-shadow:0 0 6px #fff,0 0 18px ' + VM + ',0 0 44px ' + VM + '"></div>' +
              '<div style="position:absolute;left:150px;right:150px;top:110px;height:330px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) + linha(90) + V.tit(o.tit, tamT(o.tit, 112, 1600, .74)) + '</div>';
        }
      }
    };
    return V;
  };
  VISUAIS.galaxia = FAB.galaxia();
  /* ══ MAGIA (Pedro, 16/12/2026, Movies & Series de animação: "queria mais bonitos, cara de Disney"). Noite de cinema
     encantada, sem marca nem letra de estúdio: céu em degradê do anil ao violeta com brilho quente no horizonte,
     estrelas fixas, poeira dourada em arco nos slides grandes, colinas em silhueta, cartões de vidro com filete dourado,
     Fraunces (serifa macia de livro de histórias) nos títulos e Quicksand no texto. As fotos entram em janela de arco
     ou em bolha com brilho. design.cores = { c1?: o dourado, c2?: o meio do céu, c3?: o brilho do horizonte }. ══════════ */
  var MG = { n: 0 };
  FAB.magia = function (cs) {
    cs = cs || {};
    var A = cs.c1 || '#FFD27A', S2 = cs.c2 || '#2B3A9C', S3 = cs.c3 || '#FF9EC7', TOP = '#0B1036', BG = '#141B4D', K = '#FFFBF2', M = '#C9CCEB';
    var FR = "'Fraunces'", QS = "'Quicksand'";
    var ceu = (function () {
      var h = 11, rnd = function () { h = (h * 16807) % 2147483647; return h / 2147483647; }, g = [];
      for (var i = 0; i < 190; i++) {
        var x = (rnd() * 100).toFixed(2), y = (rnd() * 72).toFixed(2), r = rnd(), s = r > .96 ? 3.6 : r > .85 ? 2.5 : r > .55 ? 1.7 : 1.2, a = (.35 + rnd() * .65).toFixed(2);
        g.push('radial-gradient(' + s + 'px ' + s + 'px at ' + x + '% ' + y + '%,rgba(255,250,230,' + a + ') 50%,transparent 100%)');
      }
      return g.concat(['radial-gradient(ellipse 1300px 520px at 50% 112%,' + alfa(S3, .55) + ',transparent 70%)', 'radial-gradient(ellipse 900px 600px at 85% 10%,' + alfa(S2, .55) + ',transparent 70%)',
        'linear-gradient(180deg,' + TOP + ' 0%,' + BG + ' 38%,' + S2 + ' 78%,' + alfa(S3, .9) + ' 118%)']).join(',');
    })();
    var brilho = function (x, y, s, cor) { cor = cor || A;
      return '<svg width="' + s * 4 + '" height="' + s * 4 + '" viewBox="0 0 40 40" style="position:absolute;left:' + (x - s * 2) + 'px;top:' + (y - s * 2) + 'px;filter:drop-shadow(0 0 ' + Math.round(s * .8) + 'px ' + cor + ')"><path d="M20 2 Q22 18 38 20 Q22 22 20 38 Q18 22 2 20 Q18 18 20 2Z" fill="' + cor + '"/><circle cx="20" cy="20" r="3.2" fill="#fff"/></svg>'; };
    var estrela = function (s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 40 40" style="display:block;flex:none;filter:drop-shadow(0 0 6px ' + A + ')"><path d="M20 2 Q22 18 38 20 Q22 22 20 38 Q18 22 2 20 Q18 18 20 2Z" fill="' + A + '"/></svg>'; };
    /* o arco de poeira dourada: pontinhos que crescem ao longo da curva, terminando num brilho */
    var arco = function (x0, y0, x1, y1, alto) {
      var cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - alto, pts = '';
      for (var i = 0; i <= 46; i++) { var t = i / 46, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
        pts += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (1 + t * 3.4).toFixed(1) + '" fill="' + (i % 3 ? A : '#fff') + '" opacity="' + (.25 + t * .75).toFixed(2) + '"/>'; }
      return '<svg width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;left:0;top:0;filter:drop-shadow(0 0 8px ' + alfa(A, .8) + ')">' +
        '<path d="M' + x0 + ' ' + y0 + ' Q' + cx + ' ' + cy + ' ' + x1 + ' ' + y1 + '" stroke="' + alfa(A, .35) + '" stroke-width="3" fill="none"/>' + pts + '</svg>' + brilho(x1, y1, 14);
    };
    var colinas = function (op) { return '<svg width="1920" height="300" viewBox="0 0 1920 300" preserveAspectRatio="none" style="position:absolute;left:0;bottom:0;opacity:' + (op || 1) + '">' +
      '<path d="M0 150 Q260 40 560 140 T1180 120 T1920 90 V300 H0Z" fill="' + alfa('#2A1F6B', .85) + '"/><path d="M0 230 Q380 120 800 210 T1920 180 V300 H0Z" fill="#120E3A"/></svg>'; };
    var vidro = 'background:linear-gradient(160deg,rgba(255,255,255,.16),rgba(255,255,255,.06));border:2px solid ' + alfa(A, .55) + ';box-shadow:0 0 22px ' + alfa(A, .25) + ',inset 0 0 30px rgba(255,255,255,.05);border-radius:26px;';
    var janela = function (u, x, y, w, h) {   /* a foto numa janela em arco, com moldura dourada e brilho */
      var forma = 'border-radius:' + Math.round(w / 2) + 'px ' + Math.round(w / 2) + 'px 28px 28px;';
      return '<div style="' + caixaV(x - 14, y - 14, w + 28, h + 28) + forma.replace(/(\d+)px/g, function (m, n) { return (+n + 14) + 'px'; }) + 'border:3px solid ' + A + ';box-shadow:0 0 30px ' + alfa(A, .6) + ',0 0 120px ' + alfa(S3, .45) + '"></div>' +
        '<div style="' + caixaV(x, y, w, h) + forma + 'overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.5)">' + imV(u, 'inset:0;width:100%;height:100%') + '</div>' + brilho(x + w - 10, y + 40, 12) + brilho(x + 20, y + h - 30, 8, '#fff');
    };
    var bolha = function (u, x, y, d) { return '<div style="' + caixaV(x, y, d, d) + 'border-radius:50%;overflow:hidden;box-shadow:0 0 0 4px ' + A + ',0 0 40px 8px ' + alfa(A, .55) + ',0 0 160px ' + alfa(S3, .5) + '">' + imV(u, 'inset:0;width:100%;height:100%') + '</div>' + brilho(x + d * .86, y + d * .12, 13) + brilho(x + d * .1, y + d * .8, 9, '#fff'); };
    var V = { t: 'Fraunces', b: 'Quicksand', kt: .56, kb: .52, maiusc: false, escuro: true, qPeso: 700, rPeso: 600, rPre: '✦ ', raio: '26px', raioVid: 28,
      gf: ['Fraunces:wght@600;700;800', 'Quicksand:wght@500;600;700'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: '#1C2560', prim: K, sec: A, dest: A, txt: K }, c: { txt: K, acc: A, accT: A, mut: M, card: '#1C2560' },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        return { css: 'background-color:' + BG + ';background-image:' + ceu + ';', html: grande ? colinas() : colinas(.55) + brilho(1800, 70, 7) + brilho(90, 110, 5, '#fff') };
      },
      kick: function (t, cor) { return '<div style="font:700 30px/1.3 ' + QS + ';letter-spacing:.32em;text-transform:uppercase;color:' + (cor || A) + ';text-shadow:0 0 14px ' + alfa(A, .5) + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:800 ' + s + 'px/1.02 ' + FR + ';color:' + K + ';text-shadow:0 0 24px ' + alfa(A, .45) + ',0 0 60px ' + alfa(S3, .35) + ',0 4px 24px rgba(0,0,0,.45)">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { return janela(u, x + 90, y + 120, Math.min(w - 180, 620), h - 240); },
      num: function (n, i, s) { return '<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:' + Math.round(s * 1.25) + 'px;height:' + Math.round(s * 1.25) + 'px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FFF3D1,' + A + ' 60%,' + alfa(A, .8) + ');color:#1B1450;font:800 ' + Math.round(s * .72) + 'px/1 ' + FR + ';box-shadow:0 0 18px ' + alfa(A, .6) + '">' + n + '</span>'; },
      cel: function (i) { var cc = [A, S3, '#8FD3FF', '#9BE7B0'][(i || 0) % 4]; return { css: vidro + 'border-color:' + cc + ';box-shadow:0 0 26px ' + alfa(cc, .35) + ',inset 0 0 40px ' + alfa(cc, .12) + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '24px 30px',
      op: function () { return vidro; },
      quadro: vidro,
      modo: 'col', qPad: 50, qW: 130, qGap: 18,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + vidro + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        MG.n = 0;
        var tags = (o.tags || []).map(function (x) { return '<span style="background:' + alfa(A, .16) + ';border:2px solid ' + A + ';color:' + A + ';padding:10px 26px;border-radius:999px;font:700 28px/1 ' + QS + ';letter-spacing:.12em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + '<div style="display:flex;align-items:center;gap:16px;margin:26px 0 22px">' + estrela(30) + '<div style="height:2px;width:200px;background:linear-gradient(to right,' + A + ',transparent)"></div></div>' +
          V.tit(o.tit, tamT(o.tit, 150, larg, .56)) + (o.sub ? '<div style="font:600 40px/1.35 ' + QS + ';color:' + M + ';margin-top:26px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:44px;display:flex;gap:16px">' + tags + '</div>'; };
        if (o.foto) return arco(120, 980, 1640, 150, 380) + janela(o.foto, 1180, 90, 560, 780) + '<div style="position:absolute;left:150px;width:920px;top:0;bottom:120px;display:flex;flex-direction:column;justify-content:center">' + texto(920) + '</div>';
        return arco(160, 900, 1760, 200, 360) + '<div style="position:absolute;left:200px;right:200px;top:0;bottom:120px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = MG.n++;
        var orn = '<div style="display:flex;align-items:center;gap:18px;margin:30px 0"><div style="height:2px;width:130px;background:linear-gradient(to left,' + A + ',transparent)"></div>' + estrela(30) + '<div style="height:2px;width:130px;background:linear-gradient(to right,' + A + ',transparent)"></div></div>';
        if (!o.foto || o.ico === 'coracao') return arco(200, 860, 1720, 230, 300) + '<div style="position:absolute;left:200px;right:200px;top:0;bottom:140px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.kick(o.kick) + orn + V.tit(o.tit, tamT(o.tit, 150, 1500, .56)) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:0;bottom:140px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="display:flex;align-items:center;gap:16px;margin:26px 0">' + estrela(28) + '<div style="height:2px;width:180px;background:linear-gradient(to right,' + A + ',transparent)"></div></div>' + V.tit(o.tit, tamT(o.tit, 130, w, .56)) + '</div>'; };
        if (n % 2 === 0) return arco(140, 900, 1500, 160, 260) + bolha(o.foto, 1120, 170, 640) + titulo(150, 880);
        return arco(1780, 900, 420, 160, 260) + janela(o.foto, 170, 130, 560, 800) + titulo(880, 900);
      }
    };
    return V;
  };
  VISUAIS.magia = FAB.magia();
  /* ══ BISTRÔ (Pedro, 16/12/2026, Everyday Life "Eating Out or Eating In?", com a regra "sempre deixe os slides muito
     bonitos"). Papel creme de cardápio, faixa de toalha xadrez nos slides grandes, ramos de oliva, cartões brancos com
     filete duplo de menu, Playfair Display nos títulos e Work Sans no texto; as fotos entram em moldura branca levemente
     inclinada, como foto presa no cardápio. design.cores = { c1?: o vermelho-tomate, c2?: o verde-oliva, c3?: o mostarda }. ══ */
  var BS = { n: 0 };
  FAB.bistro = function (cs) {
    cs = cs || {};
    var A = cs.c1 || '#C8402A', O = cs.c2 || '#4F7A3A', MU = cs.c3 || '#E3A52B', BG = '#FBF3E4', K = '#2B1A14', T = '#7A1F12', M = '#6B5A50';
    var PF = "'Playfair Display'", WS = "'Work Sans'";
    var papel = 'radial-gradient(ellipse 900px 600px at 80% 10%,rgba(255,255,255,.65),transparent 70%),radial-gradient(ellipse 800px 600px at 10% 95%,' + alfa(MU, .14) + ',transparent 70%),repeating-linear-gradient(0deg,rgba(120,80,40,.025) 0 2px,transparent 2px 5px)';
    var xadrez = function (y, h, op) { return '<div style="' + caixaV(0, y, 1920, h) + 'opacity:' + (op || 1) + ';background:linear-gradient(90deg,' + alfa(A, .55) + ' 50%,transparent 50%),linear-gradient(' + alfa(A, .55) + ' 50%,transparent 50%),#FFF8EE;background-size:64px 64px;box-shadow:0 -6px 18px rgba(80,40,20,.12)"></div>'; };
    var ramo = function (x, y, s, rot, flip) {   /* um ramo de oliva: haste curva e folhas */
      var f = '';
      for (var i = 0; i < 6; i++) { var t = i / 5, px = 20 + t * 150, py = 90 - Math.sin(t * 2.6) * 50;
        f += '<ellipse cx="' + (px + (i % 2 ? 10 : -10)).toFixed(0) + '" cy="' + (py + (i % 2 ? 18 : -18)).toFixed(0) + '" rx="22" ry="9" fill="' + O + '" opacity="' + (.75 + (i % 3) * .08) + '" transform="rotate(' + (i % 2 ? 35 : -35) + ' ' + (px + (i % 2 ? 10 : -10)).toFixed(0) + ' ' + (py + (i % 2 ? 18 : -18)).toFixed(0) + ')"/>'; }
      return '<svg width="' + 200 * s + '" height="' + 130 * s + '" viewBox="0 0 200 130" style="position:absolute;left:' + x + 'px;top:' + y + 'px;transform:rotate(' + (rot || 0) + 'deg)' + (flip ? ' scaleX(-1)' : '') + '"><path d="M20 90 Q100 10 185 50" stroke="' + O + '" stroke-width="4" fill="none" stroke-linecap="round"/>' + f + '<circle cx="120" cy="70" r="9" fill="#2F3B22"/><circle cx="150" cy="40" r="8" fill="#2F3B22"/></svg>'; };
    var talheres = function (s, cor) { cor = cor || A; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 48 48" style="display:block;flex:none"><g fill="none" stroke="' + cor + '" stroke-width="3.2" stroke-linecap="round"><path d="M14 6v12a4 4 0 0 0 8 0V6M18 6v36"/><path d="M34 42V6c-5 4-6 12-6 18h6"/></g></svg>'; };
    var orn = function (larg) { return '<div style="display:flex;align-items:center;gap:18px;margin:26px 0"><div style="height:2px;width:' + larg + 'px;background:linear-gradient(to left,' + A + ',transparent)"></div>' + talheres(40) + '<div style="height:2px;width:' + larg + 'px;background:linear-gradient(to right,' + A + ',transparent)"></div></div>'; };
    var cartao = 'background:#FFFDF8;border:2px solid ' + alfa(A, .55) + ';box-shadow:inset 0 0 0 7px #FFFDF8,inset 0 0 0 9px ' + alfa(A, .22) + ',0 10px 26px rgba(90,50,20,.10);border-radius:18px;';
    var moldura = function (u, x, y, w, h, rot) {
      return '<div style="' + caixaV(x, y, w, h) + 'transform:rotate(' + (rot || 0) + 'deg);background:#fff;padding:18px 18px 18px;border-radius:14px;box-sizing:border-box;box-shadow:0 26px 60px rgba(80,40,20,.28),0 2px 0 rgba(0,0,0,.05)">' +
        '<div style="position:relative;width:100%;height:100%;border-radius:8px;overflow:hidden">' + imV(u, 'inset:0;width:100%;height:100%') + '</div></div>' +
        '<div style="' + caixaV(x + w / 2 - 70, y - 22, 140, 44) + 'transform:rotate(' + ((rot || 0) - 4) + 'deg);background:' + alfa(MU, .75) + ';border-radius:4px"></div>';
    };
    var V = { t: 'Playfair Display', b: 'Work Sans', kt: .56, kb: .52, maiusc: false, escuro: false, qPeso: 600, rPeso: 500, rPre: '› ', raio: '18px', raioVid: 20,
      gf: ['Playfair Display:ital,wght@0,700;0,800;1,700', 'Work Sans:wght@400;500;600;700'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: '#FFFFFF', prim: T, sec: A, dest: O, txt: K }, c: { txt: K, acc: A, accT: '#A3301C', mut: M, card: '#FFFDF8' },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        return { css: 'background-color:' + BG + ';background-image:' + papel + ';', html: grande ? xadrez(960, 120) + ramo(1650, 40, 1.2, 10) + ramo(40, 820, 1, -12, true) : xadrez(0, 22, .9) };
      },
      kick: function (t, cor) { return '<div style="font:700 28px/1.3 ' + WS + ';letter-spacing:.3em;text-transform:uppercase;color:' + (cor || O) + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:800 ' + s + 'px/1.04 ' + PF + ';color:' + T + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { return moldura(u, x + 110, y + 130, Math.min(w - 200, 600), h - 300, -2); },
      num: function (n, i, s) { return '<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:' + Math.round(s * 1.2) + 'px;height:' + Math.round(s * 1.2) + 'px;border-radius:50%;background:' + A + ';color:#fff;font:800 ' + Math.round(s * .66) + 'px/1 ' + PF + ';box-shadow:0 0 0 4px #FFFDF8,0 0 0 6px ' + alfa(A, .35) + '">' + n + '</span>'; },
      cel: function (i) { var cc = [A, O, MU, '#5A6FB0'][(i || 0) % 4]; return { css: cartao + 'border-color:' + alfa(cc, .7) + ';box-shadow:inset 0 0 0 7px #FFFDF8,inset 0 0 0 9px ' + alfa(cc, .3) + ',0 10px 26px rgba(90,50,20,.10);padding:20px 26px;', cor: i == null ? K : cc === MU ? '#8A5A10' : cc, tc: M, ti: '' }; }, gap: '24px 30px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 130, qGap: 18,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        BS.n = 0;
        var tags = (o.tags || []).map(function (x, i) { return '<span style="background:' + (i ? alfa(O, .14) : alfa(MU, .28)) + ';color:' + (i ? O : '#7A4A08') + ';padding:12px 28px;border-radius:999px;font:700 28px/1 ' + WS + ';letter-spacing:.12em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + orn(140) + V.tit(o.tit, tamT(o.tit, 150, larg, .56)) +
          (o.sub ? '<div style="font:italic 700 42px/1.35 ' + PF + ';color:' + M + ';margin-top:24px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:44px;display:flex;gap:16px">' + tags + '</div>'; };
        if (o.foto) return moldura(o.foto, 1170, 70, 580, 790, 3) + '<div style="position:absolute;left:150px;width:930px;top:0;bottom:160px;display:flex;flex-direction:column;justify-content:center">' + texto(930) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:0;bottom:160px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = BS.n++;
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:0;bottom:160px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.kick(o.kick) + orn(150) + V.tit(o.tit, tamT(o.tit, 150, 1500, .56)) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:0;bottom:160px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) +
          '<div style="display:flex;align-items:center;gap:16px;margin:24px 0">' + talheres(38) + '<div style="height:2px;width:200px;background:linear-gradient(to right,' + A + ',transparent)"></div></div>' + V.tit(o.tit, tamT(o.tit, 130, w, .56)) + '</div>'; };
        if (n % 2 === 0) return moldura(o.foto, 1180, 80, 560, 760, 3) + titulo(150, 920);
        return moldura(o.foto, 170, 80, 560, 760, -3) + titulo(880, 900);
      }
    };
    return V;
  };
  VISUAIS.bistro = FAB.bistro();
  /* ══ DOCE (Pedro, 16/12/2026, Buddy Talks "Cat or Cake?", com a regra "sempre deixe os slides muito bonitos").
     Confeitaria em tons pastel: creme com granulado colorido, cobertura rosa escorrendo no alto dos slides grandes,
     cartões brancos bem redondos, fotos em moldura arredondada com borda branca grossa, Comfortaa nos títulos e Rubik
     no texto. design.cores = { c1?: o azul-piscina, c2?: o rosa, c3?: o amarelo }. ══ */
  var DC = { n: 0 };
  FAB.doce = function (cs) {
    cs = cs || {};
    var AQ = cs.c1 || '#18B5B0', RS = cs.c2 || '#FF6FA5', AM = cs.c3 || '#FFC94A', LI = '#9B7BFF', BG = '#FFF7F2', K = '#3B2A5C', M = '#7A6A8F';
    var CF = "'Comfortaa'", RB = "'Rubik'";
    var GR = (function () { var s = ''; for (var i = 0; i < 70; i++) { var x = (i * 271 + 37) % 1920, y = (i * 163 + 91) % 1080, g = (i * 53) % 180, cor = [AQ, RS, AM, LI][i % 4];
      s += '<rect x="' + x + '" y="' + y + '" width="30" height="10" rx="5" fill="' + cor + '" opacity=".38" transform="rotate(' + g + ' ' + (x + 15) + ' ' + (y + 5) + ')"/>'; } return s; })();
    var granulado = '<svg width="1920" height="1080" style="position:absolute;inset:0" viewBox="0 0 1920 1080">' + GR + '</svg>';
    var cobertura = function (alto) {   /* cobertura de bolo escorrendo no topo */
      var d = 'M0 0 H1920 V' + alto, x = 1920;
      var gotas = [[1800, 40], [1660, 80], [1520, 34], [1380, 96], [1240, 46], [1100, 70], [960, 28], [820, 90], [680, 40], [540, 64], [400, 34], [260, 84], [120, 46], [0, 28]];
      gotas.forEach(function (g) { var w = (x - g[0]); d += ' C' + (x - w * .15) + ' ' + alto + ' ' + (x - w * .3) + ' ' + (alto + g[1]) + ' ' + (x - w * .5) + ' ' + (alto + g[1]) + ' S' + (g[0] + w * .1) + ' ' + alto + ' ' + g[0] + ' ' + alto; x = g[0]; });
      return '<svg width="1920" height="' + (alto + 170) + '" style="position:absolute;left:0;top:0" viewBox="0 0 1920 ' + (alto + 170) + '"><path d="' + d + ' Z" fill="' + RS + '" opacity=".9"/><path d="' + d + ' Z" fill="none" stroke="#fff" stroke-width="5" opacity=".5" transform="translate(0 -10)"/></svg>';
    };
    var faixa = '<div style="' + caixaV(0, 0, 1920, 16) + 'background:repeating-linear-gradient(90deg,' + AQ + ' 0 80px,' + RS + ' 80px 160px,' + AM + ' 160px 240px)"></div>';
    var cartao = 'background:#fff;border:3px solid ' + alfa(AQ, .35) + ';border-radius:30px;box-shadow:0 12px 30px ' + alfa(K, .08) + ';';
    var moldura = function (u, x, y, w, h, rot) {
      return '<div style="' + caixaV(x, y, w, h) + 'transform:rotate(' + (rot || 0) + 'deg);background:#fff;padding:22px;border-radius:56px;box-sizing:border-box;box-shadow:0 26px 60px ' + alfa(RS, .28) + ',0 0 0 8px ' + alfa(AM, .55) + '">' +
        '<div style="position:relative;width:100%;height:100%;border-radius:38px;overflow:hidden">' + imV(u, 'inset:0;width:100%;height:100%') + '</div></div>';
    };
    var pontinhos = '<div style="display:flex;gap:14px;margin:26px 0">' + [AQ, RS, AM, LI].map(function (c) { return '<span style="width:22px;height:22px;border-radius:50%;background:' + c + '"></span>'; }).join('') + '</div>';
    var V = { t: 'Comfortaa', b: 'Rubik', kt: .6, kb: .52, maiusc: false, escuro: false, qPeso: 500, rPeso: 400, rPre: '• ', raio: '30px', raioVid: 30,
      gf: ['Comfortaa:wght@500;700', 'Rubik:wght@400;500;600;700'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: '#FFFFFF', prim: K, sec: RS, dest: AQ, txt: K }, c: { txt: K, acc: RS, accT: '#D9447F', mut: M, card: '#FFFFFF' },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        return { css: 'background-color:' + BG + ';background-image:radial-gradient(ellipse 900px 700px at 85% 90%,' + alfa(AQ, .12) + ',transparent 70%),radial-gradient(ellipse 800px 600px at 5% 10%,' + alfa(RS, .10) + ',transparent 70%);',
          html: granulado + (grande ? cobertura(44) : faixa) };
      },
      kick: function (t, cor) { return '<div style="font:700 28px/1.3 ' + RB + ';letter-spacing:.28em;text-transform:uppercase;color:' + (cor || AQ) + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:700 ' + s + 'px/1.12 ' + CF + ';color:' + K + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { return moldura(u, x + 120, y + 140, Math.min(w - 220, 580), h - 320, 2); },
      num: function (n, i, s) { var c = [AQ, RS, AM, LI][(i || 0) % 4]; return '<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:' + Math.round(s * 1.2) + 'px;height:' + Math.round(s * 1.2) + 'px;border-radius:50%;background:' + c + ';color:#fff;font:700 ' + Math.round(s * .62) + 'px/1 ' + CF + ';box-shadow:0 0 0 5px #fff,0 6px 14px ' + alfa(c, .4) + '">' + n + '</span>'; },
      cel: function (i) { var cc = [AQ, RS, AM, LI][(i || 0) % 4]; return { css: cartao + 'border-color:' + alfa(cc, .55) + ';padding:20px 26px;', cor: i == null ? K : (cc === AM ? '#B07A00' : cc), tc: M, ti: '' }; }, gap: '24px 30px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 130, qGap: 18,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        DC.n = 0;
        var tags = (o.tags || []).map(function (x, i) { return '<span style="background:' + (i ? alfa(AQ, .16) : alfa(RS, .18)) + ';color:' + (i ? '#0E8A86' : '#D9447F') + ';padding:12px 28px;border-radius:999px;font:700 28px/1 ' + RB + ';letter-spacing:.12em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + pontinhos + V.tit(o.tit, tamT(o.tit, 140, larg, .6)) +
          (o.sub ? '<div style="font:500 40px/1.35 ' + RB + ';color:' + M + ';margin-top:24px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:44px;display:flex;gap:16px">' + tags + '</div>'; };
        if (o.foto) return moldura(o.foto, 1180, 150, 560, 760, 3) + '<div style="position:absolute;left:150px;width:930px;top:150px;bottom:110px;display:flex;flex-direction:column;justify-content:center">' + texto(930) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:150px;bottom:110px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = DC.n++;
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:150px;bottom:110px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.kick(o.kick) + pontinhos + V.tit(o.tit, tamT(o.tit, 140, 1500, .6)) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:150px;bottom:110px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) + pontinhos + V.tit(o.tit, tamT(o.tit, 120, w, .6)) + '</div>'; };
        if (n % 2 === 0) return moldura(o.foto, 1180, 160, 560, 760, 3) + titulo(150, 920);
        return moldura(o.foto, 170, 160, 560, 760, -3) + titulo(880, 900);
      }
    };
    return V;
  };
  VISUAIS.doce = FAB.doce();
  /* ══ VINIL (Pedro, 16/12/2026, as Canciones Pop de espanhol, com a regra "sempre deixe os slides muito bonitos").
     Palco à noite: fundo ameixa escuro com dois holofotes, um disco de vinil girado no canto, ondas de equalizador no pé
     dos slides grandes, a foto como capa de disco com o vinil saindo de trás, DM Serif Display nos títulos e Outfit no
     texto. design.cores = { c1?: a cor do holofote e dos números, c2?: a segunda cor, c3?: o dourado }. ══ */
  var VN = { n: 0 };
  FAB.vinil = function (cs) {
    cs = cs || {};
    var A = cs.c1 || '#FF5E7E', B2 = cs.c2 || '#31C7C1', OU = cs.c3 || '#FFC857', BG = '#1A1024', BG2 = '#2A1838', K = '#FFF6EC', M = '#CBB9D9', CARD = '#2B1B3A';
    var DS = "'DM Serif Display'", OT = "'Outfit'";
    var disco = function (x, y, d, rot, cor) {   /* disco de vinil com sulcos e selo colorido */
      var s = '<circle cx="50" cy="50" r="49" fill="#0D0A12"/>';
      for (var r = 46; r > 20; r -= 2.6) s += '<circle cx="50" cy="50" r="' + r + '" fill="none" stroke="#2C2433" stroke-width=".7"/>';
      s += '<path d="M50 6 A44 44 0 0 1 90 34" stroke="rgba(255,255,255,.22)" stroke-width="3" fill="none"/>' +
        '<circle cx="50" cy="50" r="17" fill="' + (cor || A) + '"/><circle cx="50" cy="50" r="12" fill="none" stroke="rgba(255,255,255,.4)" stroke-width=".8"/><circle cx="50" cy="50" r="2.4" fill="' + BG + '"/>';
      return '<svg width="' + d + '" height="' + d + '" viewBox="0 0 100 100" style="position:absolute;left:' + x + 'px;top:' + y + 'px;transform:rotate(' + (rot || 0) + 'deg);filter:drop-shadow(0 20px 40px rgba(0,0,0,.55))">' + s + '</svg>';
    };
    var eq = function (alto, op) {   /* barras de equalizador no pé do slide */
      var s = '', n = 64, w = 1920 / n;
      for (var i = 0; i < n; i++) { var h = Math.round(alto * (.25 + .75 * Math.abs(Math.sin(i * .55) * Math.cos(i * .17)))), c = [A, B2, OU][i % 3];
        s += '<rect x="' + (i * w + 5).toFixed(1) + '" y="' + (alto - h) + '" width="' + (w - 10).toFixed(1) + '" height="' + h + '" rx="6" fill="' + c + '" opacity="' + (op || .55) + '"/>'; }
      return '<svg width="1920" height="' + alto + '" viewBox="0 0 1920 ' + alto + '" style="position:absolute;left:0;bottom:0">' + s + '</svg>';
    };
    var notas = '<svg width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;inset:0">' +
      [[1700, 150, 1.4, A], [120, 860, 1.1, B2], [1560, 820, .9, OU], [260, 140, .8, OU]].map(function (n) {
        return '<g transform="translate(' + n[0] + ' ' + n[1] + ') scale(' + n[2] + ')" opacity=".28"><path d="M0 40 V0 L30 -8 V32" stroke="' + n[3] + '" stroke-width="5" fill="none"/><ellipse cx="-7" cy="40" rx="9" ry="7" fill="' + n[3] + '"/><ellipse cx="23" cy="32" rx="9" ry="7" fill="' + n[3] + '"/></g>'; }).join('') + '</svg>';
    var luz = 'radial-gradient(ellipse 520px 1100px at 18% -10%,' + alfa(A, .30) + ',transparent 70%),radial-gradient(ellipse 520px 1100px at 82% -10%,' + alfa(B2, .26) + ',transparent 70%),radial-gradient(ellipse 1400px 500px at 50% 115%,' + alfa(OU, .16) + ',transparent 70%),linear-gradient(180deg,' + BG + ',' + BG2 + ')';
    var cartao = 'background:linear-gradient(160deg,' + alfa('#FFFFFF', .10) + ',' + alfa('#FFFFFF', .04) + ');border:2px solid ' + alfa(OU, .45) + ';border-radius:24px;box-shadow:0 14px 34px rgba(0,0,0,.35);';
    var capaDisco = function (u, x, y, w, rot) {   /* a foto como capa de disco, com o vinil saindo pela direita */
      return disco(x + w * .42, y + w * .04, w * .92, 20, A) +
        '<div style="' + caixaV(x, y, w, w) + 'transform:rotate(' + (rot || 0) + 'deg);border-radius:14px;overflow:hidden;box-shadow:0 30px 70px rgba(0,0,0,.6),0 0 0 6px ' + alfa(K, .9) + '">' + imV(u, 'inset:0;width:100%;height:100%') + '</div>';
    };
    var tracos = '<div style="display:flex;gap:10px;align-items:flex-end;height:40px;margin:26px 0">' + [18, 34, 24, 40, 14, 28].map(function (h, i) { return '<span style="width:10px;height:' + h + 'px;border-radius:5px;background:' + [A, B2, OU][i % 3] + '"></span>'; }).join('') + '</div>';
    var V = { t: 'DM Serif Display', b: 'Outfit', kt: .52, kb: .52, maiusc: false, escuro: true, qPeso: 600, rPeso: 400, rPre: '♪ ', raio: '24px', raioVid: 24,
      gf: ['DM+Serif+Display', 'Outfit:wght@400;500;600;700'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: CARD, prim: K, sec: A, dest: OU, txt: K }, c: { txt: K, acc: OU, accT: OU, mut: M, card: CARD },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        return { css: 'background-color:' + BG + ';background-image:' + luz + ';', html: notas + (grande ? eq(150, .6) + disco(-170, -170, 420, 15, B2) : eq(34, .45)) };
      },
      kick: function (t, cor) { return '<div style="font:600 28px/1.3 ' + OT + ';letter-spacing:.3em;text-transform:uppercase;color:' + (cor || OU) + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:400 ' + s + 'px/1.05 ' + DS + ';color:' + K + ';text-shadow:0 0 40px ' + alfa(A, .45) + ',0 4px 20px rgba(0,0,0,.5)">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var l = Math.min(w - 260, h - 300, 560); return capaDisco(u, x + 90, y + (h - l) / 2 - 20, l, -2); },
      num: function (n, i, s) { var c = [A, B2, OU][(i || 0) % 3]; return '<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:' + Math.round(s * 1.2) + 'px;height:' + Math.round(s * 1.2) + 'px;border-radius:50%;background:radial-gradient(circle,' + c + ' 0 34%,#0D0A12 36% 100%);color:#fff;font:700 ' + Math.round(s * .5) + 'px/1 ' + OT + ';box-shadow:0 0 0 3px ' + alfa(c, .7) + ',0 8px 18px rgba(0,0,0,.45)">' + n + '</span>'; },
      cel: function (i) { var cc = [A, B2, OU][(i || 0) % 3]; return { css: cartao + 'border-color:' + alfa(cc, .7) + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '24px 30px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 130, qGap: 18,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        VN.n = 0;
        var tags = (o.tags || []).map(function (x, i) { var c = i ? B2 : A; return '<span style="background:' + alfa(c, .18) + ';border:2px solid ' + c + ';color:' + K + ';padding:12px 28px;border-radius:999px;font:600 28px/1 ' + OT + ';letter-spacing:.12em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + tracos + V.tit(o.tit, tamT(o.tit, 150, larg, .5)) +
          (o.sub ? '<div style="font:500 40px/1.35 ' + OT + ';color:' + M + ';margin-top:24px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:44px;display:flex;gap:16px">' + tags + '</div>'; };
        if (o.foto) return capaDisco(o.foto, 1010, 210, 560, -3) + '<div style="position:absolute;left:150px;width:820px;top:120px;bottom:170px;display:flex;flex-direction:column;justify-content:center">' + texto(820) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:120px;bottom:170px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = VN.n++;
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:120px;bottom:170px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.kick(o.kick) + tracos + V.tit(o.tit, tamT(o.tit, 140, 1500, .5)) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:120px;bottom:170px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) + tracos + V.tit(o.tit, tamT(o.tit, 130, w, .5)) + '</div>'; };
        if (n % 2 === 0) return capaDisco(o.foto, 1010, 200, 540, 3) + titulo(150, 820);
        return capaDisco(o.foto, 170, 200, 540, -3) + titulo(1100, 680);
      }
    };
    return V;
  };
  VISUAIS.vinil = FAB.vinil();
  FAB.arcade = function (cs) {
    cs = cs || {};
    var A = cs.c1 || '#FF3EA5', B2 = cs.c2 || '#22D3EE', OU = cs.c3 || '#FACC15', VD = '#4ADE80', BG = '#0B0D2B', BG2 = '#1A1145', K = '#F5F7FF', M = '#B9C2F0', CARD = '#161A45';
    var BU = "'Bungee'", PX = "'Silkscreen'", RB = "'Rubik'";
    var pix = function (mapa, cor, px) {   /* desenho de pixel: '#' pinta, '.' vazio */
      var s = ''; mapa.forEach(function (l, y) { for (var x = 0; x < l.length; x++) if (l[x] === '#') s += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02" fill="' + cor + '"/>'; });
      return '<svg width="' + mapa[0].length * px + '" height="' + mapa.length * px + '" viewBox="0 0 ' + mapa[0].length + ' ' + mapa.length + '" shape-rendering="crispEdges" style="display:inline-block;vertical-align:middle">' + s + '</svg>';
    };
    var CORA = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
    var MOEDA = ['..###..', '.#####.', '##.####', '##.####', '##.####', '.#####.', '..###..'];
    var ESTR = ['..#..', '..#..', '#####', '..#..', '..#..'];
    var vidas = '<div style="position:absolute;left:56px;top:40px;display:flex;gap:10px;align-items:center;opacity:.9">' +
      '<span style="font:700 26px/1 ' + PX + ';color:' + B2 + ';margin-right:10px">1UP</span>' + pix(CORA, A, 5) + pix(CORA, A, 5) + pix(CORA, A, 5) + '</div>';
    var placar = '<div style="position:absolute;right:240px;top:40px;display:flex;gap:14px;align-items:center;font:700 26px/1 ' + PX + ';color:' + OU + ';opacity:.9">' + pix(MOEDA, OU, 5) + '× 07&nbsp;&nbsp;&nbsp;SCORE 004250</div>';
    var estrelas = '<svg width="1920" height="1080" viewBox="0 0 1920 1080" style="position:absolute;inset:0" shape-rendering="crispEdges">' +
      [[140, 210, 6, K], [520, 120, 4, B2], [900, 260, 5, K], [1260, 150, 4, OU], [1650, 260, 6, A], [1780, 520, 4, K], [330, 470, 4, A], [1480, 420, 5, B2], [760, 520, 3, K], [80, 640, 4, OU]].map(function (e) {
        return '<g transform="translate(' + e[0] + ' ' + e[1] + ') scale(' + e[2] + ')" opacity=".55">' + ESTR.map(function (l, y) { var s = ''; for (var x = 0; x < 5; x++) if (l[x] === '#') s += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + e[3] + '"/>'; return s; }).join('') + '</g>'; }).join('') + '</svg>';
    var piso = function (alto, op) {   /* piso de grade em perspectiva, estilo fliperama dos anos 80 */
      var s = '', cx = 960, h = alto;
      for (var i = -14; i <= 14; i++) s += '<line x1="' + (cx + i * 30) + '" y1="0" x2="' + (cx + i * 260) + '" y2="' + h + '" stroke="' + A + '" stroke-width="2.5"/>';
      for (var j = 1; j <= 7; j++) { var y = h * Math.pow(j / 7, 1.9); s += '<line x1="0" y1="' + y.toFixed(1) + '" x2="1920" y2="' + y.toFixed(1) + '" stroke="' + A + '" stroke-width="2.5"/>'; }
      return '<svg width="1920" height="' + h + '" viewBox="0 0 1920 ' + h + '" style="position:absolute;left:0;bottom:0;opacity:' + op + ';-webkit-mask-image:linear-gradient(180deg,transparent,#000 55%);mask-image:linear-gradient(180deg,transparent,#000 55%)">' +
        '<rect width="1920" height="' + h + '" fill="' + alfa(A, .08) + '"/>' + s + '</svg>';
    };
    var sol = '<div style="position:absolute;left:50%;bottom:150px;width:560px;height:280px;margin-left:-280px;border-radius:280px 280px 0 0;background:linear-gradient(180deg,' + OU + ',' + A + ');opacity:.22;-webkit-mask-image:repeating-linear-gradient(180deg,#000 0 26px,transparent 26px 36px);mask-image:repeating-linear-gradient(180deg,#000 0 26px,transparent 26px 36px)"></div>';
    var crt = '<div style="position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(180deg,rgba(255,255,255,.035) 0 2px,transparent 2px 5px)"></div>';
    var luz = 'radial-gradient(ellipse 900px 600px at 10% 0%,' + alfa(B2, .20) + ',transparent 70%),radial-gradient(ellipse 900px 600px at 90% 0%,' + alfa(A, .22) + ',transparent 70%),linear-gradient(180deg,' + BG + ' 0%,' + BG2 + ' 100%)';
    var cartao = 'background:' + alfa(CARD, .88) + ';border:3px solid ' + alfa(B2, .75) + ';border-radius:10px;box-shadow:0 0 0 3px ' + alfa(BG, .9) + ',0 0 24px ' + alfa(B2, .35) + ',inset 0 0 30px ' + alfa(B2, .08) + ';';
    var tela = function (u, x, y, w, h, rot) {   /* a foto dentro de uma tela de fliperama: moldura, CRT e brilho néon */
      return '<div style="' + caixaV(x - 26, y - 26, w + 52, h + 92) + 'transform:rotate(' + (rot || 0) + 'deg);border-radius:26px;background:linear-gradient(160deg,#2A2F6B,#12153A);box-shadow:0 0 0 4px ' + A + ',0 0 50px ' + alfa(A, .55) + ',0 30px 70px rgba(0,0,0,.6)">' +
        '<div style="position:absolute;left:26px;top:26px;width:' + w + 'px;height:' + h + 'px;border-radius:18px;overflow:hidden;box-shadow:inset 0 0 0 3px #05061A">' + imV(u, 'inset:0;width:100%;height:100%') +
        '<div style="position:absolute;inset:0;background:repeating-linear-gradient(180deg,rgba(0,0,0,.16) 0 2px,transparent 2px 5px),radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.18),transparent 55%)"></div></div>' +
        '<div style="position:absolute;left:0;right:0;bottom:16px;display:flex;justify-content:center;gap:22px">' + [A, B2, OU, VD].map(function (c) { return '<span style="width:26px;height:26px;border-radius:50%;background:' + c + ';box-shadow:0 0 12px ' + c + '"></span>'; }).join('') + '</div></div>';
    };
    var start = '<div style="font:700 30px/1 ' + PX + ';color:' + OU + ';letter-spacing:.2em;margin:24px 0 30px;display:flex;gap:16px;align-items:center">' + pix(['#...', '##..', '###.', '####', '###.', '##..', '#...'], OU, 5) + 'PRESS START</div>';
    var V = { t: 'Exo 2', b: 'Rubik', kt: .56, kb: .52, maiusc: false, escuro: true, qPeso: 600, rPeso: 400, rPre: '▸ ', raio: '10px', raioVid: 14,
      gf: ['Bungee', 'Exo+2:wght@600;700;800', 'Silkscreen:wght@400;700', 'Rubik:wght@400;500;600;700'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: CARD, prim: K, sec: B2, dest: OU, txt: K }, c: { txt: K, acc: OU, accT: OU, mut: M, card: CARD },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        return { css: 'background-color:' + BG + ';background-image:' + luz + ';', html: estrelas + (grande ? sol + piso(330, .75) + vidas + placar : piso(120, .45)) + crt };
      },
      kick: function (t, cor) { return '<div style="font:700 30px/1.3 ' + PX + ';letter-spacing:.14em;text-transform:uppercase;color:' + (cor || B2) + '">' + esc(t) + '</div>'; },
      tit: function (t, s) { return '<div style="font:400 ' + s + 'px/1.08 ' + BU + ';color:' + K + ';text-shadow:4px 4px 0 ' + A + ',0 0 34px ' + alfa(B2, .5) + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var l = Math.min(w - 200, 640), a = Math.round(l * .72); return tela(u, x + (w - l) / 2, y + (h - a) / 2 - 30, l, a, -1.5); },
      num: function (n, i, s) { var c = [A, B2, OU, VD][(i || 0) % 4]; return '<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:' + Math.round(s * 1.15) + 'px;height:' + Math.round(s * 1.15) + 'px;border-radius:50%;background:radial-gradient(circle at 35% 30%,' + alfa('#FFFFFF', .55) + ',' + c + ' 45%);color:#0B0D2B;font:400 ' + Math.round(s * .5) + 'px/1 ' + BU + ';box-shadow:0 6px 0 ' + alfa('#000000', .45) + ',0 0 18px ' + alfa(c, .6) + '">' + n + '</span>'; },
      cel: function (i) { var cc = [A, B2, OU, VD][(i || 0) % 4]; return { css: cartao + 'border-color:' + alfa(cc, .8) + ';box-shadow:0 0 22px ' + alfa(cc, .3) + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '24px 30px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 130, qGap: 18,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        VN.n = 0;
        var tags = (o.tags || []).map(function (x, i) { var c = i ? B2 : A; return '<span style="background:' + alfa(c, .16) + ';border:3px solid ' + c + ';color:' + K + ';padding:12px 26px;border-radius:8px;font:700 26px/1 ' + PX + ';letter-spacing:.1em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + start + V.tit(o.tit, tamT(o.tit, 130, larg, .76)) +
          (o.sub ? '<div style="font:500 40px/1.35 ' + RB + ';color:' + M + ';margin-top:26px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:40px;display:flex;gap:16px">' + tags + '</div>'; };
        if (o.foto) return tela(o.foto, 1080, 250, 600, 430, 2) + '<div style="position:absolute;left:140px;width:860px;top:110px;bottom:190px;display:flex;flex-direction:column;justify-content:center">' + texto(860) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:110px;bottom:190px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = VN.n++;
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:110px;bottom:190px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + V.kick(o.kick) + start + V.tit(o.tit, tamT(o.tit, 120, 1500, .76)) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:110px;bottom:190px;display:flex;flex-direction:column;justify-content:center">' + V.kick(o.kick) + start + V.tit(o.tit, tamT(o.tit, 110, w, .76)) + '</div>'; };
        if (n % 2 === 0) return tela(o.foto, 1090, 260, 580, 410, 2) + titulo(140, 860);
        return tela(o.foto, 220, 260, 580, 410, -2) + titulo(1060, 720);
      }
    };
    return V;
  };
  VISUAIS.arcade = FAB.arcade();
  var PN = { n: 0 };
  FAB.pantano = function (cs) {
    cs = cs || {};
    var SL = cs.c1 || '#A6F01C', SL2 = '#6CC417', ESC = '#3F8F00', AM = cs.c3 || '#FFD23F', RS = cs.c2 || '#FF6FB5', RX = '#9B5DE5', BR = '#7A4E24',
      DK = '#1E2D0B', BG = '#E4FAB4', BG2 = '#C4F065', K = '#1E2D0B', M = '#4E5F2C', CR = '#FFFDF0';
    var LG = "'Luckiest Guy'", BA = "'Baloo 2'";
    var anim = '<style>@keyframes pnSobe{0%{transform:translateY(0) scale(1);opacity:0}12%{opacity:.85}100%{transform:translateY(-520px) scale(1.15);opacity:0}}' +
      '@keyframes pnBalanca{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}@keyframes pnPinga{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.12)}}</style>';
    var bolhas = function (op) {   /* bolhas de lodo subindo devagar */
      var s = '';
      [[110, 980, 46, 0], [300, 1010, 26, 3], [520, 990, 36, 6], [760, 1020, 22, 1.5], [1010, 1000, 40, 4.5], [1260, 1015, 28, 2], [1480, 985, 44, 7], [1700, 1010, 30, 5], [1850, 990, 24, 2.8]].forEach(function (b) {
        s += '<span style="position:absolute;left:' + b[0] + 'px;top:' + b[1] + 'px;width:' + b[2] + 'px;height:' + b[2] + 'px;border-radius:50%;background:radial-gradient(circle at 32% 30%,rgba(255,255,255,.95) 0 14%,' + alfa(SL, .55) + ' 15%,' + alfa(SL2, .45) + ' 100%);border:3px solid ' + alfa(DK, .25) + ';opacity:0;animation:pnSobe 9s linear ' + b[3] + 's infinite"></span>';
      });
      return '<div style="position:absolute;inset:0;overflow:hidden;opacity:' + op + '">' + s + '</div>';
    };
    var pingos = function (alto, k) {   /* lodo verde escorrendo do topo */
      var d = 'M0 0 H1920 V' + alto, x = 1920;
      [[1820, 70], [1700, 130], [1590, 40], [1450, 150], [1330, 60], [1190, 110], [1060, 36], [930, 140], [800, 56], [660, 120], [530, 40], [390, 150], [250, 66], [120, 118], [0, 40]].forEach(function (g) {
        var w = x - g[0], gy = g[1] * (k || 1); d += ' C' + (x - w * .2) + ' ' + alto + ' ' + (x - w * .28) + ' ' + (alto + gy) + ' ' + (x - w * .5) + ' ' + (alto + gy) + ' S' + (g[0] + w * .2) + ' ' + alto + ' ' + g[0] + ' ' + alto; x = g[0]; });
      return '<svg width="1920" height="' + (alto + 190) + '" viewBox="0 0 1920 ' + (alto + 190) + '" style="position:absolute;left:0;top:0;transform-origin:top;animation:pnPinga 5s ease-in-out infinite">' +
        '<path d="' + d + ' Z" fill="' + SL + '" stroke="' + DK + '" stroke-width="5"/>' +
        '<path d="M60 ' + (alto * .45) + ' H700" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".55"/><path d="M760 ' + (alto * .45) + ' H820" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".55"/></svg>';
    };
    var brejo = function () {   /* lama, taboas e vitórias-régias embaixo dos slides grandes */
      var s = '<path d="M0 90 C 200 40, 380 120, 600 80 S 1000 30, 1250 85 S 1700 120, 1920 60 V220 H0 Z" fill="' + BR + '" stroke="' + DK + '" stroke-width="5"/>' +
        '<path d="M0 140 C 300 110, 520 170, 820 140 S 1400 110, 1920 150 V220 H0 Z" fill="#5C3A18" opacity=".8"/>';
      [[70, 0], [140, 18], [1790, 10], [1850, -6], [1720, 24]].forEach(function (t) {
        s += '<path d="M' + t[0] + ' 120 Q ' + (t[0] + 8) + ' ' + (10 + t[1]) + ' ' + (t[0] + 4) + ' ' + (-60 + t[1]) + '" stroke="' + ESC + '" stroke-width="7" fill="none" stroke-linecap="round"/>' +
          '<rect x="' + (t[0] - 9) + '" y="' + (-50 + t[1]) + '" width="22" height="64" rx="11" fill="' + BR + '" stroke="' + DK + '" stroke-width="4"/>'; });
      [[420, 70, 70], [1180, 62, 56], [1500, 88, 64]].forEach(function (v) {
        s += '<ellipse cx="' + v[0] + '" cy="' + v[1] + '" rx="' + v[2] + '" ry="' + (v[2] * .34) + '" fill="' + SL2 + '" stroke="' + DK + '" stroke-width="4"/>' +
          '<path d="M' + v[0] + ' ' + v[1] + ' L' + (v[0] + v[2]) + ' ' + (v[1] - 6) + '" stroke="' + DK + '" stroke-width="4"/>'; });
      s += '<circle cx="436" cy="52" r="10" fill="' + RS + '" stroke="' + DK + '" stroke-width="3"/>';
      return '<svg width="1920" height="300" viewBox="0 -80 1920 300" style="position:absolute;left:0;bottom:0">' + s + '</svg>';
    };
    var respingo = '<div style="display:flex;gap:16px;margin:22px 0 26px;align-items:center">' + [SL, AM, RS].map(function (c, i) {
      return '<svg width="54" height="46" viewBox="0 0 54 46" style="animation:pnBalanca ' + (2.4 + i * .5) + 's ease-in-out infinite"><path d="M27 4 C38 4 40 12 46 14 C54 17 52 28 46 31 C42 34 44 42 34 42 C28 42 27 37 21 40 C12 44 6 38 8 31 C2 28 0 19 8 15 C14 12 16 4 27 4 Z" fill="' + c + '" stroke="' + DK + '" stroke-width="4"/><circle cx="20" cy="17" r="4" fill="#fff" opacity=".7"/></svg>'; }).join('') + '</div>';
    var cartao = 'background:' + CR + ';border:5px solid ' + DK + ';border-radius:26px;box-shadow:9px 9px 0 ' + DK + ';';
    var moldura = function (u, x, y, w, h, rot) {   /* foto numa moldura de lodo, com contorno de desenho animado */
      return '<div style="' + caixaV(x, y, w, h) + 'transform:rotate(' + (rot || 0) + 'deg);background:' + SL + ';padding:20px;border:6px solid ' + DK + ';border-radius:44px;box-sizing:border-box;box-shadow:14px 14px 0 ' + DK + '">' +
        '<div style="position:relative;width:100%;height:100%;border-radius:26px;overflow:hidden;border:5px solid ' + DK + ';box-sizing:border-box">' + imV(u, 'inset:0;width:100%;height:100%') + '</div>' +
        '<svg width="' + w + '" height="70" viewBox="0 0 ' + w + ' 70" style="position:absolute;left:-6px;top:-6px;overflow:visible"><path d="M30 6 H' + (w - 30) + ' V22 C' + (w - 60) + ' 22 ' + (w - 70) + ' 62 ' + (w - 92) + ' 62 S' + (w - 120) + ' 22 ' + (w - 150) + ' 22 H' + (w * .45) + ' C' + (w * .42) + ' 22 ' + (w * .41) + ' 48 ' + (w * .38) + ' 48 S' + (w * .34) + ' 22 ' + (w * .31) + ' 22 H120 C100 22 96 56 76 56 S54 22 30 22 Z" fill="' + SL + '" stroke="' + DK + '" stroke-width="5" stroke-linejoin="round"/></svg></div>';
    };
    var V = { t: 'Baloo 2', b: 'Baloo 2', kVao: 30, kt: .56, kb: .5, maiusc: false, escuro: false, qPeso: 700, rPeso: 500, rPre: '• ', raio: '26px', raioVid: 26,
      gf: ['Luckiest+Guy', 'Baloo+2:wght@500;600;700;800'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: CR, prim: K, sec: ESC, dest: ESC, txt: K }, c: { txt: K, acc: ESC, accT: ESC, mut: M, card: CR },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        return { css: 'background-color:' + BG + ';background-image:radial-gradient(ellipse 900px 640px at 88% 92%,' + alfa(SL, .55) + ',transparent 70%),radial-gradient(ellipse 760px 560px at 6% 30%,' + alfa('#FFFFFF', .55) + ',transparent 70%),linear-gradient(180deg,' + BG + ' 0%,' + BG2 + ' 100%);',
          html: anim + bolhas(grande ? 1 : .6) + (grande ? pingos(70) + brejo() : pingos(10, .22)) };
      },
      kick: function (t, cor) { return '<div><span style="display:inline-block;transform:rotate(-2deg);background:' + BR + ';color:#FFF3D6;border:4px solid ' + DK + ';box-shadow:5px 5px 0 ' + DK + ';border-radius:12px;padding:8px 22px;font:800 28px/1.25 ' + BA + ';letter-spacing:.14em;text-transform:uppercase">' + esc(t) + '</span></div>'; },
      tit: function (t, s) { var e = Math.max(4, Math.round(s / 22)); return '<div style="font:400 ' + s + 'px/1.05 ' + LG + ';color:' + SL + ';-webkit-text-stroke:' + (e * 2) + 'px ' + DK + ';paint-order:stroke fill;text-shadow:' + e + 'px ' + (e + 2) + 'px 0 ' + DK + ';letter-spacing:.02em">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var l = Math.min(w - 160, 680), a = Math.round(l / 1.4); return moldura(u, x + (w - l) / 2, y + (h - a) / 2 - 20, l, a, -2); },
      num: function (n, i, s) { var c = [SL, AM, RS, RX][(i || 0) % 4], z = Math.round(s * 1.18);
        return '<span style="flex:none;position:relative;display:inline-flex;align-items:center;justify-content:center;width:' + z + 'px;height:' + z + 'px;border-radius:50% 50% 46% 54% / 54% 50% 50% 46%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.7) 0 12%,' + c + ' 13%);border:4px solid ' + DK + ';box-shadow:4px 5px 0 ' + DK + ';color:' + (c === RX ? '#fff' : DK) + ';font:400 ' + Math.round(s * .56) + 'px/1 ' + LG + ';padding-top:' + Math.round(s * .08) + 'px;box-sizing:border-box">' + n + '</span>'; },
      cel: function (i) { var cc = [SL2, AM, RS, RX][(i || 0) % 4]; return { css: cartao + 'border-color:' + DK + ';box-shadow:8px 8px 0 ' + cc + ',8px 8px 0 4px ' + DK + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '28px 34px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 130, qGap: 20,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        PN.n = 0;
        var tags = (o.tags || []).map(function (x, i) { var c = i ? AM : SL; return '<span style="background:' + c + ';color:' + DK + ';border:4px solid ' + DK + ';box-shadow:4px 4px 0 ' + DK + ';padding:10px 26px;border-radius:999px;font:800 28px/1 ' + BA + ';letter-spacing:.1em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + respingo + '<div style="transform:rotate(-2deg);transform-origin:left">' + V.tit(o.tit, tamT(o.tit, 150, larg, .62)) + '</div>' +
          (o.sub ? '<div style="font:600 40px/1.3 ' + BA + ';color:' + M + ';margin-top:24px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:36px;display:flex;gap:18px">' + tags + '</div>'; };
        if (o.foto) return moldura(o.foto, 1040, 250, 760, 543, 3) + '<div style="position:absolute;left:130px;width:860px;top:130px;bottom:220px;display:flex;flex-direction:column;justify-content:center">' + texto(860) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:130px;bottom:220px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = PN.n++;
        var bloco = function (w) { return V.kick(o.kick) + respingo + V.tit(o.tit, tamT(o.tit, 130, w, .62)); };
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:130px;bottom:220px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + bloco(1500) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:130px;bottom:220px;display:flex;flex-direction:column;justify-content:center">' + bloco(w) + '</div>'; };
        if (n % 2 === 0) return moldura(o.foto, 1080, 270, 700, 500, 3) + titulo(140, 880);
        return moldura(o.foto, 140, 270, 700, 500, -3) + titulo(940, 840);
      }
    };
    return V;
  };
  var AR = { n: 0 };
  FAB.arraial = function (cs) {
    cs = cs || {};
    var VM = cs.c1 || '#E8402C', AZ = cs.c2 || '#1F6FD1', AM = cs.c3 || '#FFC12E', VD = '#2FA84F', LR = '#FF8A1F', RS = '#F2559A',
      DK = '#3A1E0E', BG = '#FFF4DE', BG2 = '#FFE3B0', K = '#3A1E0E', M = '#7A4A2A', CR = '#FFFDF6', PA = '#E9C46A';
    var LO = "'Lilita One'", BA = "'Baloo 2'";
    var CORES = [VM, AM, AZ, VD, LR, RS];
    var anim = '<style>@keyframes arBalanca{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}' +
      '@keyframes arPisca{0%,100%{opacity:1}50%{opacity:.35}}@keyframes arChama{0%,100%{transform:scale(1,1)}50%{transform:scale(1.08,1.16)}}' +
      '@keyframes arFagulha{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-260px);opacity:0}}</style>';
    var xadrez = function (c, t) { return 'background-color:#fff;background-image:linear-gradient(90deg,' + alfa(c, .55) + ' 50%,transparent 50%),linear-gradient(' + alfa(c, .55) + ' 50%,transparent 50%);background-size:' + t + 'px ' + t + 'px;'; };
    /* varal de bandeirinhas: uma corda em curva e as bandeirinhas penduradas, balançando */
    var varal = function (y0, flecha, tam, luz) {
      var n = Math.round(1920 / (tam * 1.25)), s = '', passo = 1920 / n;
      var cy = function (x) { var t = x / 1920; return y0 + 4 * flecha * t * (1 - t); };
      s += '<path d="M-20 ' + y0 + ' Q960 ' + (y0 + flecha * 2) + ' 1940 ' + y0 + '" stroke="' + DK + '" stroke-width="4" fill="none"/>';
      for (var i = 0; i < n; i++) {
        var x = passo * (i + .5), y = cy(x), c = CORES[i % CORES.length], w = tam, h = tam * 1.15;
        s += '<g style="transform-origin:' + x + 'px ' + y + 'px;animation:arBalanca ' + (2.6 + (i % 4) * .4) + 's ease-in-out ' + (i % 5) * .3 + 's infinite">' +
          '<path d="M' + (x - w / 2) + ' ' + y + ' H' + (x + w / 2) + ' V' + (y + h) + ' L' + x + ' ' + (y + h * .72) + ' L' + (x - w / 2) + ' ' + (y + h) + ' Z" fill="' + c + '" stroke="' + DK + '" stroke-width="3" stroke-linejoin="round"/>' +
          '<path d="M' + (x - w / 2 + 6) + ' ' + (y + 6) + ' V' + (y + h * .62) + '" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/></g>';
        if (luz && i % 2) s += '<circle cx="' + (x + passo / 2) + '" cy="' + (cy(x + passo / 2) + 8) + '" r="9" fill="#FFE9A8" stroke="' + DK + '" stroke-width="2.5" style="filter:drop-shadow(0 0 8px #FFD36B);animation:arPisca ' + (1.6 + (i % 3) * .5) + 's ease-in-out infinite"/>';
      }
      return '<svg width="1920" height="' + (y0 + flecha * 2 + tam * 1.4 + 20) + '" style="position:absolute;left:0;top:0;overflow:visible">' + s + '</svg>';
    };
    /* fogueira com chamas e fagulhas, no canto de baixo à esquerda */
    var fogueira = function () {
      var s = '<svg width="260" height="300" viewBox="0 0 260 300" style="position:absolute;left:46px;bottom:40px;overflow:visible">' +
        '<g style="transform-origin:130px 250px;animation:arChama 1.4s ease-in-out infinite"><path d="M130 40 C170 100 210 130 200 190 C194 236 160 258 130 258 C100 258 66 236 60 190 C52 140 96 120 104 80 C118 110 122 120 130 40 Z" fill="' + LR + '" stroke="' + DK + '" stroke-width="5"/>' +
        '<path d="M130 120 C150 150 170 170 164 206 C160 232 146 244 130 244 C114 244 98 232 96 206 C94 178 116 166 130 120 Z" fill="' + AM + '"/></g>' +
        '<rect x="34" y="232" width="192" height="34" rx="17" fill="#8B5A2B" stroke="' + DK + '" stroke-width="5" transform="rotate(12 130 249)"/>' +
        '<rect x="34" y="232" width="192" height="34" rx="17" fill="#A86A32" stroke="' + DK + '" stroke-width="5" transform="rotate(-12 130 249)"/>';
      [[90, 0], [150, 1.2], [120, 2.1], [175, .6]].forEach(function (f) { s += '<circle cx="' + f[0] + '" cy="60" r="6" fill="' + AM + '" style="animation:arFagulha 2.6s ease-out ' + f[1] + 's infinite"/>'; });
      return s + '</svg>';
    };
    var faixa = '<div style="position:absolute;left:0;right:0;bottom:0;height:34px;border-top:5px solid ' + DK + ';' + xadrez(VM, 34) + '"></div>';
    var bandinhas = '<div style="display:flex;gap:14px;margin:18px 0 24px;align-items:flex-start;height:62px">' + [VM, AM, AZ, VD].map(function (c, i) {
      return '<svg width="44" height="56" viewBox="0 0 44 56" style="transform-origin:22px 0;animation:arBalanca ' + (2.2 + i * .4) + 's ease-in-out infinite"><path d="M3 3 H41 V53 L22 40 L3 53 Z" fill="' + c + '" stroke="' + DK + '" stroke-width="4" stroke-linejoin="round"/></svg>'; }).join('') + '</div>';
    var cartao = 'background:' + CR + ';border:5px solid ' + DK + ';border-radius:24px;box-shadow:9px 9px 0 ' + DK + ';';
    var moldura = function (u, x, y, w, h, rot) {   /* foto com moldura de xadrez e um varalzinho em cima */
      var m = '';
      for (var i = 0; i < 7; i++) { var fx = 40 + i * (w - 80) / 6; m += '<path d="M' + (fx - 20) + ' 12 H' + (fx + 20) + ' V58 L' + fx + ' 46 L' + (fx - 20) + ' 58 Z" fill="' + CORES[i % CORES.length] + '" stroke="' + DK + '" stroke-width="3.5" stroke-linejoin="round"/>'; }
      return '<div style="' + caixaV(x, y, w, h) + 'transform:rotate(' + (rot || 0) + 'deg);padding:22px;border:6px solid ' + DK + ';border-radius:30px;box-sizing:border-box;box-shadow:14px 14px 0 ' + DK + ';' + xadrez(VM, 30) + '">' +
        '<div style="position:relative;width:100%;height:100%;border-radius:16px;overflow:hidden;border:5px solid ' + DK + ';box-sizing:border-box">' + imV(u, 'inset:0;width:100%;height:100%') + '</div>' +
        '<svg width="' + w + '" height="70" viewBox="0 0 ' + w + ' 70" style="position:absolute;left:-6px;top:-30px;overflow:visible"><path d="M10 14 Q' + (w / 2) + ' 30 ' + (w - 10) + ' 14" stroke="' + DK + '" stroke-width="4" fill="none"/>' + m + '</svg></div>';
    };
    var V = { t: 'Baloo 2', b: 'Baloo 2', kt: .56, kb: .5, maiusc: false, escuro: false, qPeso: 700, rPeso: 500, rPre: '• ', raio: '24px', raioVid: 24,
      gf: ['Lilita+One', 'Baloo+2:wght@500;600;700;800'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: CR, prim: K, sec: VM, dest: VM, txt: K }, c: { txt: K, acc: VM, accT: VM, mut: M, card: CR },
      fundo: function (tipo) {
        var grande = /^(capa|divisor|parte|fechamento)$/.test(tipo);
        return { css: 'background-color:' + BG + ';background-image:radial-gradient(ellipse 900px 600px at 90% 95%,' + alfa(AM, .35) + ',transparent 70%),radial-gradient(ellipse 760px 560px at 8% 28%,' + alfa('#FFFFFF', .7) + ',transparent 70%),linear-gradient(180deg,' + BG + ' 0%,' + BG2 + ' 100%);',
          html: anim + (grande ? varal(-10, 40, 58, true) + varal(-30, 110, 40, false) + fogueira() + faixa : varal(-6, 6, 22, false)) };
      },
      kick: function (t) { return '<div><span style="display:inline-block;transform:rotate(-2deg);background:' + AM + ';color:' + DK + ';border:4px solid ' + DK + ';box-shadow:5px 5px 0 ' + DK + ';border-radius:12px;padding:8px 22px;font:800 28px/1.25 ' + BA + ';letter-spacing:.14em;text-transform:uppercase">' + esc(t) + '</span></div>'; },
      tit: function (t, s) { var e = Math.max(4, Math.round(s / 24)); return '<div style="font:400 ' + s + 'px/1.05 ' + LO + ';color:' + VM + ';-webkit-text-stroke:' + (e * 2) + 'px ' + DK + ';paint-order:stroke fill;text-shadow:' + e + 'px ' + (e + 2) + 'px 0 ' + AM + ',' + (e + 3) + 'px ' + (e + 5) + 'px 0 ' + DK + ';letter-spacing:.01em">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var l = Math.min(w - 160, 680), a = Math.round(l / 1.4); return moldura(u, x + (w - l) / 2, y + (h - a) / 2 - 10, l, a, -2); },
      num: function (n, i, s) { var c = [VM, AM, AZ, VD][(i || 0) % 4], z = Math.round(s * 1.12);
        return '<span style="flex:none;position:relative;display:inline-flex;align-items:flex-start;justify-content:center;width:' + z + 'px;height:' + Math.round(z * 1.2) + 'px;background:' + c + ';clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%);color:' + (c === AM ? DK : '#fff') + ';font:400 ' + Math.round(s * .58) + 'px/1 ' + LO + ';padding-top:' + Math.round(s * .16) + 'px;box-sizing:border-box;filter:drop-shadow(3px 0 0 ' + DK + ') drop-shadow(-3px 0 0 ' + DK + ') drop-shadow(0 3px 0 ' + DK + ') drop-shadow(0 -3px 0 ' + DK + ')">' + n + '</span>'; },
      cel: function (i) { var cc = [VM, AM, AZ, VD][(i || 0) % 4]; return { css: cartao + 'box-shadow:8px 8px 0 ' + cc + ',8px 8px 0 4px ' + DK + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '28px 34px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 130, qGap: 20,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        AR.n = 0;
        var tags = (o.tags || []).map(function (x, i) { var c = i ? AZ : VD; return '<span style="background:' + c + ';color:#fff;border:4px solid ' + DK + ';box-shadow:4px 4px 0 ' + DK + ';padding:10px 26px;border-radius:999px;font:800 28px/1 ' + BA + ';letter-spacing:.1em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv) + bandinhas + '<div style="transform:rotate(-2deg);transform-origin:left">' + V.tit(o.tit, tamT(o.tit, 150, larg, .6)) + '</div>' +
          (o.sub ? '<div style="font:600 40px/1.3 ' + BA + ';color:' + M + ';margin-top:24px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:36px;display:flex;gap:18px">' + tags + '</div>'; };
        if (o.foto) return moldura(o.foto, 1040, 270, 760, 543, 3) + '<div style="position:absolute;left:330px;width:680px;top:170px;bottom:200px;display:flex;flex-direction:column;justify-content:center">' + texto(680) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:170px;bottom:220px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = AR.n++;
        var bloco = function (w) { return V.kick(o.kick) + bandinhas + V.tit(o.tit, tamT(o.tit, 130, w, .6)); };
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:170px;bottom:220px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + bloco(1500) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:170px;bottom:220px;display:flex;flex-direction:column;justify-content:center">' + bloco(w) + '</div>'; };
        if (n % 2 === 0) return moldura(o.foto, 1080, 290, 700, 500, 3) + titulo(330, 700);
        return moldura(o.foto, 150, 240, 672, 480, -3) + titulo(940, 840);
      }
    };
    return V;
  };
  var J4 = { n: 0 };
  FAB.july4 = function (cs) {
    cs = cs || {};
    var VM = cs.c1 || '#D62839', AZ = cs.c2 || '#1D3E8A', AM = cs.c3 || '#FFC93C', NV = '#0F1B3D', NV2 = '#1B2C5E', BR = '#FFFFFF',
      BG = '#F6F8FF', BG2 = '#E6ECFB', K = '#14213D', M = '#4A5578', CR = '#FFFFFF';
    var TI = "'Alfa Slab One'", BA = "'Barlow'";
    var anim = '<style>@keyframes j4Fogo{0%{transform:scale(.1);opacity:0}12%{opacity:1}70%{opacity:.9}100%{transform:scale(1);opacity:0}}' +
      '@keyframes j4Brilha{0%,100%{opacity:.25}50%{opacity:1}}@keyframes j4Sobe{0%{transform:translateY(0);opacity:0}10%{opacity:1}100%{transform:translateY(-320px);opacity:0}}' +
      '@keyframes j4Balanca{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}</style>';
    /* fogo de artifício: raios saindo do centro, crescendo e sumindo, com um rastro subindo antes */
    var fogo = function (x, y, r, cor, atraso, dur) {
      dur = dur || 3.2; var s = '', n = 14;
      for (var i = 0; i < n; i++) { var a = i * 2 * Math.PI / n, x1 = Math.cos(a) * r * .25, y1 = Math.sin(a) * r * .25, x2 = Math.cos(a) * r, y2 = Math.sin(a) * r;
        s += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + cor + '" stroke-width="' + Math.max(4, r / 16) + '" stroke-linecap="round"/>' +
          '<circle cx="' + (x2 * 1.12).toFixed(1) + '" cy="' + (y2 * 1.12).toFixed(1) + '" r="' + Math.max(3, r / 26) + '" fill="' + BR + '"/>'; }
      return '<g transform="translate(' + x + ' ' + y + ')"><g style="transform-origin:0 0;animation:j4Fogo ' + dur + 's ease-out ' + atraso + 's infinite;opacity:0">' + s + '</g></g>';
    };
    var estrelas = function (n, w, h, cor) { var s = ''; for (var i = 0; i < n; i++) { var x = (i * 389 + 71) % w, y = (i * 157 + 43) % h, r = 2 + i % 3;
      s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + cor + '" style="animation:j4Brilha ' + (2 + i % 4 * .6) + 's ease-in-out ' + (i % 7) * .3 + 's infinite"/>'; } return s; };
    /* bandeirola em leque (a decoração das varandas americanas) */
    var leque = function (x, y, R) { var cores = [VM, BR, AZ, BR, VM], s = '';
      for (var i = 0; i <= 4; i++) { var r = R * (1 - i * .19); s += '<path d="M' + (x - r) + ' ' + y + ' A' + r + ' ' + r + ' 0 0 0 ' + (x + r) + ' ' + y + ' Z" fill="' + cores[i] + '" stroke="' + K + '" stroke-width="3"/>'; }
      s += '<rect x="' + (x - R - 8) + '" y="' + (y - 10) + '" width="' + (2 * R + 16) + '" height="20" rx="8" fill="' + AZ + '" stroke="' + K + '" stroke-width="3"/>';
      for (var j = 0; j < 5; j++) s += '<path d="M' + (x - R * .8 + j * R * .4) + ' ' + (y - 6) + ' l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1 Z" fill="' + BR + '"/>';
      return '<g style="transform-origin:' + x + 'px ' + y + 'px;animation:j4Balanca 4s ease-in-out infinite">' + s + '</g>'; };
    var listras = function (h) { return '<div style="position:absolute;left:0;right:0;bottom:0;height:' + h + 'px;border-top:5px solid ' + K + ';background:repeating-linear-gradient(90deg,' + VM + ' 0 60px,' + BR + ' 60px 120px)"></div>'; };
    var ceu = function () {
      return '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">' + estrelas(46, 1920, 760, '#FFF6D6') +
        fogo(1650, 260, 170, AM, 0) + fogo(1420, 150, 110, VM, 1.1) + fogo(300, 210, 130, '#8EC5FF', .6) + fogo(1760, 560, 120, BR, 2.0) + fogo(140, 520, 100, AM, 1.6) +
        leque(560, 0, 120) + leque(960, 0, 150) + leque(1360, 0, 120) + '</svg>';
    };
    var claro = function (grande) {
      return '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">' + estrelas(18, 1920, 1080, alfa(AZ, .35)) +
        (grande ? fogo(1700, 230, 150, VM, 0) + fogo(220, 240, 120, AZ, 1.2) + fogo(1500, 120, 90, AM, 2.1) + leque(960, 0, 140) + leque(480, 0, 100) + leque(1440, 0, 100)
          : fogo(1840, 70, 60, VM, 0, 3.6) + fogo(1760, 40, 40, AZ, 1.6, 3.6)) + '</svg>';
    };
    var faixaFina = '<div style="position:absolute;left:0;right:0;top:0;height:14px;background:repeating-linear-gradient(90deg,' + VM + ' 0 40px,' + BR + ' 40px 80px,' + AZ + ' 80px 120px)"></div>';
    var cartao = 'background:' + CR + ';border:5px solid ' + K + ';border-radius:22px;box-shadow:9px 9px 0 ' + VM + ',9px 9px 0 5px ' + K + ';';
    var estrela = function (c, z, borda) { return '<svg width="' + z + '" height="' + z + '" viewBox="0 0 100 100"><path d="M50 4 L62 38 L98 38 L69 60 L80 95 L50 74 L20 95 L31 60 L2 38 L38 38 Z" fill="' + c + '" stroke="' + (borda || K) + '" stroke-width="' + (borda ? 9 : 6) + '" stroke-linejoin="round" style="overflow:visible"/></svg>'; };
    var estrelinhas = function (escuro) { return '<div style="display:flex;gap:12px;margin:16px 0 22px;height:54px;align-items:center">' + [VM, BR, AZ].map(function (c, i) {
      return '<span style="display:inline-block;animation:j4Brilha ' + (1.8 + i * .5) + 's ease-in-out infinite">' + estrela(c, 50, escuro ? '#FFFFFF' : '') + '</span>'; }).join('') + '</div>'; };
    var moldura = function (u, x, y, w, h, rot) {   /* foto em moldura branca, com estrela de selo no canto */
      return '<div style="' + caixaV(x, y, w, h) + 'transform:rotate(' + (rot || 0) + 'deg);padding:20px 20px 20px;background:' + BR + ';border:6px solid ' + K + ';border-radius:22px;box-sizing:border-box;box-shadow:14px 14px 0 ' + VM + ',14px 14px 0 6px ' + K + '">' +
        '<div style="position:relative;width:100%;height:100%;border-radius:12px;overflow:hidden;border:4px solid ' + K + ';box-sizing:border-box">' + imV(u, 'inset:0;width:100%;height:100%') + '</div>' +
        '<div style="position:absolute;right:-44px;top:-44px">' + estrela(AM, 110) + '</div></div>';
    };
    var V = { t: 'Barlow', b: 'Barlow', kt: .56, kb: .5, maiusc: false, escuro: false, qPeso: 700, rPeso: 500, rPre: '• ', raio: '22px', raioVid: 22,
      gf: ['Alfa+Slab+One', 'Barlow:wght@500;600;700;800'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: CR, prim: K, sec: VM, dest: VM, txt: K }, c: { txt: K, acc: VM, accT: VM, mut: M, card: CR },
      fundo: function (tipo) {
        if (/^(capa|divisor|parte)$/.test(tipo)) return { css: 'background:radial-gradient(ellipse 1100px 700px at 50% 110%,' + NV2 + ',transparent 70%),linear-gradient(180deg,#081230 0%,' + NV + ' 60%,' + NV2 + ' 100%);', html: anim + ceu() + listras(40) };
        var grande = tipo === 'fechamento';
        return { css: 'background-color:' + BG + ';background-image:radial-gradient(ellipse 900px 600px at 92% 96%,' + alfa(VM, .10) + ',transparent 70%),radial-gradient(ellipse 800px 560px at 6% 30%,' + alfa(AZ, .10) + ',transparent 70%),linear-gradient(180deg,' + BG + ' 0%,' + BG2 + ' 100%);',
          html: anim + claro(grande) + (grande ? listras(34) : faixaFina) };
      },
      kick: function (t, escuro) { return '<div><span style="display:inline-block;transform:rotate(-2deg);background:' + VM + ';color:#fff;border:4px solid ' + (escuro ? BR : K) + ';box-shadow:5px 5px 0 ' + (escuro ? AZ : K) + ';border-radius:10px;padding:8px 22px;font:800 28px/1.25 ' + BA + ';letter-spacing:.16em;text-transform:uppercase">' + esc(t) + '</span></div>'; },
      tit: function (t, s, escuro) { var e = Math.max(3, Math.round(s / 26));
        if (!escuro) return '<div style="font:400 ' + s + 'px/1.08 ' + TI + ';color:' + AZ + ';text-shadow:' + Math.max(2, Math.round(s / 34)) + 'px ' + Math.max(2, Math.round(s / 34)) + 'px 0 ' + alfa(VM, .85) + ';letter-spacing:.01em">' + esc(t) + '</div>';
        return '<div style="font:400 ' + s + 'px/1.08 ' + TI + ';color:' + BR + ';-webkit-text-stroke:' + (e * 2) + 'px ' + K + ';paint-order:stroke fill;text-shadow:' + e + 'px ' + (e + 2) + 'px 0 ' + VM + ',' + (e + 3) + 'px ' + (e + 5) + 'px 0 ' + K + ';letter-spacing:.01em">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var l = Math.min(w - 160, 680), a = Math.round(l / 1.4); return moldura(u, x + (w - l) / 2, y + (h - a) / 2 - 10, l, a, -2); },
      num: function (n, i, s) { var c = [VM, AZ][(i || 0) % 2], z = Math.round(s * 1.25);
        return '<span style="flex:none;position:relative;display:inline-flex;align-items:center;justify-content:center;width:' + z + 'px;height:' + z + 'px">' +
          '<span style="position:absolute;inset:0">' + estrela(c, z) + '</span><span style="position:relative;color:#fff;font:400 ' + Math.round(s * .5) + 'px/1 ' + TI + ';padding-top:' + Math.round(s * .1) + 'px">' + n + '</span></span>'; },
      cel: function (i) { var cc = [VM, AZ][(i || 0) % 2]; return { css: cartao + 'box-shadow:8px 8px 0 ' + cc + ',8px 8px 0 4px ' + K + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '28px 34px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 130, qGap: 20,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:30px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 64) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        J4.n = 0;
        var tags = (o.tags || []).map(function (x, i) { var c = i ? VM : AZ; return '<span style="background:' + c + ';color:#fff;border:4px solid ' + BR + ';box-shadow:4px 4px 0 ' + K + ';padding:10px 26px;border-radius:999px;font:800 28px/1 ' + BA + ';letter-spacing:.1em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv, true) + estrelinhas(true) + '<div style="transform:rotate(-2deg);transform-origin:left">' + V.tit(o.tit, tamT(o.tit, 140, larg, .62), true) + '</div>' +
          (o.sub ? '<div style="font:600 40px/1.3 ' + BA + ';color:#DCE4FF;margin-top:24px">' + esc(o.sub) + '</div>' : '') + '<div style="margin-top:36px;display:flex;gap:18px">' + tags + '</div>'; };
        if (o.foto) return moldura(o.foto, 1060, 280, 740, 528, 3) + '<div style="position:absolute;left:150px;width:840px;top:190px;bottom:200px;display:flex;flex-direction:column;justify-content:center">' + texto(840) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:190px;bottom:220px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + texto(1500) + '</div>';
      },
      divisor: function (o) {
        var n = J4.n++;
        var esc2 = o.ico !== 'coracao';   /* o fechamento (coracao) mora no fundo claro */
        var bloco = function (w) { return V.kick(o.kick, esc2) + estrelinhas(esc2) + V.tit(o.tit, tamT(o.tit, 124, w, .62), esc2); };
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:190px;bottom:220px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + bloco(1500) + '</div>';
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:190px;bottom:220px;display:flex;flex-direction:column;justify-content:center">' + bloco(w) + '</div>'; };
        if (n % 2 === 0) return moldura(o.foto, 1080, 300, 700, 500, 3) + titulo(150, 860);
        return moldura(o.foto, 140, 300, 700, 500, -3) + titulo(940, 840);
      }
    };
    return V;
  };
  var LC = { n: 0 };
  FAB.levelcheck = function (cs) {
    cs = cs || {};
    var CI = cs.c1 || '#22D3EE', LI = cs.c2 || '#A3E635', RS = cs.c3 || '#F472B6', NV = '#0B1026', NV2 = '#151C3F', BR = '#FFFFFF',
      BG = '#F3F7FF', BG2 = '#E4ECFF', K = '#0B1026', M = '#4B5577', CR = '#FFFFFF';
    var TI = "'Barlow Condensed'", BA = "'Work Sans'";
    var anim = '<style>@keyframes lcEq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}@keyframes lcPisca{0%,100%{opacity:.35}50%{opacity:1}}@keyframes lcOnda{0%{transform:translateX(0)}100%{transform:translateX(-240px)}}</style>';
    /* equalizador: barras subindo e descendo, em degradê ciano → lima */
    var eq = function (x, by, n, w, h, op) { var s = '';
      for (var i = 0; i < n; i++) { var hh = h * (.45 + ((i * 37) % 11) / 20), d = (.7 + (i % 5) * .17).toFixed(2), at = ((i * 0.13) % 1).toFixed(2);
        s += '<rect x="' + (x + i * (w + 8)) + '" y="' + (by - hh) + '" width="' + w + '" height="' + hh + '" rx="' + (w / 2) + '" fill="url(#lcG)" style="transform-box:fill-box;transform-origin:50% 100%;animation:lcEq ' + d + 's ease-in-out ' + at + 's infinite"/>'; }
      return '<g opacity="' + (op || 1) + '">' + s + '</g>'; };
    var grad = '<defs><linearGradient id="lcG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + CI + '"/><stop offset="1" stop-color="' + LI + '"/></linearGradient></defs>';
    var onda = function (y, cor, op) { var d = 'M0 ' + y; for (var i = 0; i <= 26; i++) d += ' Q' + (i * 120 + 30) + ' ' + (y - 40) + ' ' + (i * 120 + 60) + ' ' + y + ' T' + (i * 120 + 120) + ' ' + y;
      return '<path d="' + d + '" fill="none" stroke="' + cor + '" stroke-width="4" opacity="' + op + '" style="animation:lcOnda 6s linear infinite"/>'; };
    var medidor = function (x, y) {   /* o medidor de nível A1 → C1 */
      var nv = ['A1', 'A2', 'B1', 'B2', 'C1'], s = '';
      nv.forEach(function (t, i) { var c = [CI, '#38BDF8', LI, '#FACC15', RS][i];
        s += '<rect x="' + (x + i * 92) + '" y="' + (y - 30 - i * 22) + '" width="78" height="' + (30 + i * 22) + '" rx="10" fill="' + c + '" style="animation:lcPisca 2.4s ease-in-out ' + (i * .3) + 's infinite"/>' +
          '<text x="' + (x + i * 92 + 39) + '" y="' + (y + 34) + '" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="30" fill="#fff">' + t + '</text>'; });
      return s; };
    var palco = function () {
      return '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">' + grad + onda(300, CI, .18) + onda(360, RS, .12) +
        eq(60, 1080, 44, 26, 240, .55) + medidor(1420, 170) + '</svg>';
    };
    var claro = function (grande) {
      return '<svg width="1920" height="1080" style="position:absolute;left:0;top:0;overflow:visible">' + grad +
        (grande ? onda(160, CI, .25) + eq(60, 1080, 44, 26, 200, .35) : eq(1700, 70, 6, 12, 46, .8)) + '</svg>';
    };
    var faixaFina = '<div style="position:absolute;left:0;right:0;top:0;height:12px;background:linear-gradient(90deg,' + CI + ',' + LI + ',' + RS + ')"></div>';
    var cartao = 'background:' + CR + ';border:4px solid ' + K + ';border-radius:20px;box-shadow:8px 8px 0 ' + CI + ',8px 8px 0 4px ' + K + ';';
    var fone = function (z, c) { return '<svg width="' + z + '" height="' + z + '" viewBox="0 0 100 100"><path d="M14 60 V50 a36 36 0 0 1 72 0 V60" fill="none" stroke="' + c + '" stroke-width="9" stroke-linecap="round"/><rect x="8" y="56" width="20" height="32" rx="8" fill="' + c + '"/><rect x="72" y="56" width="20" height="32" rx="8" fill="' + c + '"/></svg>'; };
    var barrinhas = '<div style="display:flex;gap:8px;margin:16px 0 22px;height:50px;align-items:flex-end">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) {
      return '<span style="display:inline-block;width:12px;height:50px;border-radius:6px;background:linear-gradient(0deg,' + CI + ',' + LI + ');transform-origin:50% 100%;animation:lcEq ' + (.6 + i % 3 * .2) + 's ease-in-out ' + (i * .11) + 's infinite"></span>'; }).join('') + '</div>';
    var moldura = function (u, x, y, w, h, rot) {
      return '<div style="' + caixaV(x, y, w, h) + 'transform:rotate(' + (rot || 0) + 'deg);padding:16px;background:' + NV2 + ';border:5px solid ' + CI + ';border-radius:26px;box-sizing:border-box;box-shadow:0 0 0 6px ' + alfa(CI, .18) + ',0 24px 60px rgba(0,0,0,.45)">' +
        '<div style="position:relative;width:100%;height:100%;border-radius:14px;overflow:hidden">' + imV(u, 'inset:0;width:100%;height:100%') + '</div>' +
        '<div style="position:absolute;right:-40px;top:-46px;width:110px;height:110px;border-radius:50%;background:' + LI + ';border:5px solid ' + K + ';display:flex;align-items:center;justify-content:center">' + fone(70, K) + '</div></div>';
    };
    var bola = function (lv, x, y, z, semNome) {   /* a bolinha da capa do livro, com anel de neon e o nome embaixo */
      return '<div style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + z + 'px;height:' + z + 'px;border-radius:50%;padding:14px;box-sizing:border-box;background:conic-gradient(' + CI + ',' + LI + ',' + RS + ',' + CI + ');box-shadow:0 0 60px ' + alfa(CI, .45) + '">' +
        '<div style="width:100%;height:100%;border-radius:50%;overflow:hidden;background:#fff">' + '<img alt="" src="' + esc(lv.logo) + '" style="width:100%;height:100%;object-fit:cover;display:block">' + '</div></div>' +
        (semNome || !lv.nome ? '' : '<div style="position:absolute;left:' + x + 'px;width:' + z + 'px;top:' + (y + z + 26) + 'px;text-align:center"><span style="display:inline-block;background:' + LI + ';color:' + K + ';border:3px solid ' + K + ';border-radius:999px;padding:10px 30px;font:800 40px/1 ' + TI + ';text-transform:uppercase;letter-spacing:.04em">' + esc(lv.nome) + '</span></div>');
    };
    var V = { t: 'Work Sans', b: 'Work Sans', kt: .5, kb: .52, maiusc: false, escuro: false, qPeso: 600, rPeso: 500, rPre: '• ', raio: '20px', raioVid: 20,
      gf: ['Barlow+Condensed:wght@700;800', 'Work+Sans:wght@500;600;700'],
      fotoIntro: [0, 0, 820, 1080],
      p: { fundo: BG, fundo2: CR, prim: K, sec: '#0891B2', dest: '#0891B2', txt: K }, c: { txt: K, acc: '#0891B2', accT: '#0E7490', mut: M, card: CR },
      fundo: function (tipo) {
        if (/^(capa|divisor|parte)$/.test(tipo)) return { css: 'background:radial-gradient(ellipse 900px 600px at 80% 20%,' + alfa(CI, .16) + ',transparent 70%),radial-gradient(ellipse 900px 600px at 10% 90%,' + alfa(RS, .14) + ',transparent 70%),linear-gradient(160deg,' + NV + ' 0%,' + NV2 + ' 100%);', html: anim + palco() };
        var grande = tipo === 'fechamento';
        return { css: 'background-color:' + BG + ';background-image:radial-gradient(ellipse 900px 600px at 95% 100%,' + alfa(CI, .12) + ',transparent 70%),linear-gradient(180deg,' + BG + ' 0%,' + BG2 + ' 100%);', html: anim + claro(grande) + faixaFina };
      },
      kick: function (t, escuro) { return '<div><span style="display:inline-block;background:' + (escuro ? alfa(CI, .16) : K) + ';color:' + (escuro ? CI : LI) + ';border:3px solid ' + (escuro ? CI : K) + ';border-radius:999px;padding:8px 24px;font:700 26px/1.25 ' + BA + ';letter-spacing:.16em;text-transform:uppercase">' + esc(t) + '</span></div>'; },
      tit: function (t, s, escuro) {
        if (!escuro) return '<div style="font:800 ' + s + 'px/1.02 ' + TI + ';color:' + K + ';letter-spacing:.01em;text-transform:uppercase">' + esc(t) + '</div>';
        return '<div style="font:800 ' + s + 'px/1.0 ' + TI + ';color:' + BR + ';text-transform:uppercase;letter-spacing:.01em;text-shadow:0 0 28px ' + alfa(CI, .55) + '">' + esc(t) + '</div>'; },
      foto: function (u, x, y, w, h) { var l = Math.min(w - 160, 680), a = Math.round(l / 1.4); return moldura(u, x + (w - l) / 2, y + (h - a) / 2 - 10, l, a, 0); },
      num: function (n, i, s) { var c = [CI, LI, RS][(i || 0) % 3], z = Math.round(s * 1.1);
        return '<span style="flex:none;display:inline-flex;align-items:center;justify-content:center;width:' + z + 'px;height:' + z + 'px;border-radius:14px;background:' + c + ';border:3px solid ' + K + ';color:' + K + ';font:800 ' + Math.round(s * .55) + 'px/1 ' + TI + '">' + n + '</span>'; },
      cel: function (i) { var cc = [CI, LI, RS][(i || 0) % 3]; return { css: cartao + 'box-shadow:8px 8px 0 ' + cc + ',8px 8px 0 4px ' + K + ';padding:20px 26px;', cor: K, tc: M, ti: '' }; }, gap: '28px 34px',
      op: function () { return cartao; },
      quadro: cartao,
      modo: 'col', qPad: 50, qW: 120, qGap: 20,
      qItem: function (n, j, txt) { return '<div style="display:flex;gap:28px;align-items:flex-start;padding:22px 30px;' + cartao + '">' + V.num(n, j, 60) + '<div style="min-width:0">' + txt + '</div></div>'; },
      capa: function (o) {
        LC.n = 0; LC.livro = o.livro && o.livro.logo ? o.livro : null;
        var tags = (o.tags || []).map(function (x, i) { var c = [CI, LI][i % 2]; return '<span style="background:' + c + ';color:' + K + ';border:3px solid ' + K + ';padding:10px 26px;border-radius:999px;font:700 28px/1 ' + BA + ';letter-spacing:.1em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('');
        var texto = function (larg) { return V.kick(o.conv, true) + barrinhas + V.tit(o.tit, tamT(o.tit, 150, larg, .5), true) +
          (o.sub ? '<div style="font:500 40px/1.3 ' + BA + ';color:#C7D2FE;margin-top:22px">' + esc(o.sub) + '</div>' : '') + (LC.livro ? '' : '<div style="margin-top:34px;display:flex;gap:18px">' + tags + '</div>'); };
        if (LC.livro) return bola(LC.livro, 1090, 240, 500) + '<div style="position:absolute;left:150px;width:960px;top:190px;bottom:200px;display:flex;flex-direction:column;justify-content:center">' + texto(960) + '</div>';
        if (o.foto) return moldura(o.foto, 1080, 300, 720, 500, 2) + '<div style="position:absolute;left:150px;width:860px;top:190px;bottom:200px;display:flex;flex-direction:column;justify-content:center">' + texto(860) + '</div>';
        return '<div style="position:absolute;left:200px;right:200px;top:190px;bottom:220px;display:flex;flex-direction:column;justify-content:center">' + texto(1400) + '</div>';
      },
      divisor: function (o) {
        var n = LC.n++, esc2 = o.ico !== 'coracao';
        var bloco = function (w) { return V.kick(o.kick, esc2) + barrinhas + V.tit(o.tit, tamT(o.tit, 136, w, .5), esc2); };
        var titulo = function (x, w) { return '<div style="position:absolute;left:' + x + 'px;width:' + w + 'px;top:190px;bottom:220px;display:flex;flex-direction:column;justify-content:center">' + bloco(w) + '</div>'; };
        if (LC.livro && o.ico !== 'coracao') return bola(LC.livro, n % 2 ? 180 : 1260, 290, 440, true) + titulo(n % 2 ? 760 : 160, 1000);
        if (!o.foto || o.ico === 'coracao') return '<div style="position:absolute;left:200px;right:200px;top:190px;bottom:220px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' + bloco(1500) + '</div>';
        if (n % 2 === 0) return moldura(o.foto, 1100, 300, 680, 480, 2) + titulo(150, 880);
        return moldura(o.foto, 140, 300, 680, 480, -2) + titulo(960, 820);
      }
    };
    return V;
  };
  VISUAIS.pantano = FAB.pantano();
  VISUAIS.arraial = FAB.arraial();
  VISUAIS.july4 = FAB.july4();
  VISUAIS.levelcheck = FAB.levelcheck();

  function visualCom(vis, cores) { return cores && typeof cores === 'object' && !Array.isArray(cores) ? FAB[vis](cores) : VISUAIS[vis]; }
  function visualDe(d) { return d && !d.pele && typeof d.visual === 'string' && VISUAIS.hasOwnProperty(d.visual) ? d.visual : ''; }

  function montar(lesson, design, opts) {
    var d = montar0(lesson, design, opts);
    try { poeAmbiente(d, lesson || {}, design || {}, opts || {}); } catch (e) {}
    return d;
  }
  function montar0(lesson, design, opts) {
    opts = opts || {};
    GX.base = opts.base || ''; GX.n = 0; GX.m = 0; GX.t = 0;
    var base = opts.base || '', L = lesson || {}, r = receita(design), p = r.paleta, T = r.fontes.titulo, B = r.fontes.corpo;
    injetaCss(r, base);
    var MAD = r.moldura === 'madeira' && !(design && design.pele), SELO = seloDe(L, design, base), V = r.visual ? visualCom(r.visual, design && design.cores) : null;
    var cartao = V ? V.p.fundo2 : MAD ? '#fbf1dc' : r.escuro ? 'rgba(255,255,255,.08)' : '#ffffff', sobreDest = legivel('#ffffff', p.dest, '#111827'), sobrePrim = legivel('#ffffff', p.prim, '#111827');
    /* O PERGAMINHO (Pedro, 05/12/2026, as folhas do Camping): na placa de madeira, texto corrido direto no veio fica difícil
       de ler; a introdução, os objetivos, os passos da dinâmica e a avaliação vão num cartão claro, como as perguntas. */
    var PAP = MAD ? 'background:rgba(251,241,220,.96);border:4px solid ' + p.sec + ';border-radius:26px;box-shadow:0 8px 22px rgba(0,0,0,.22);' : '';
    var es = L.language === 'spanish';
    var rot = es ? { iw: 'Palabras Importantes', intro: 'Introducción', pw: 'Conversación en Parejas', jogo: 'Juego de Lengua', rev: '¿Te acuerdas?', av: 'Evaluación', fim: '¡Hasta la próxima clase!', mat: 'Material', obj: 'Objetivos', clique: 'clic para la traducción' }
      : { iw: 'Important Words', intro: 'Introduction', pw: 'Pair Work', jogo: 'Language Game', rev: 'Do You Remember?', av: 'Activity Evaluation', fim: 'See you next class!', mat: 'Material Needed', obj: 'Objectives', clique: 'clique para a tradução' };
    var slides = [], desl = 0;
    if (design && design.pele === 'youtuber') {   /* a série YouTubers tem montador próprio (montaYt, abaixo) */
      var sy = montaYt(L, design, base, T, B);
      sy.forEach(function (s0) { s0.es = false; ligar(s0); });
      poeSelo(sy, SELO);
      poeLogo(sy, base, LOGO_TEMA);
      return { slides: sy, receita: r };
    }
    /* A PELE DAS BUDDY TALKS (Pedro, 28/11/2026: "mais parecido com a arte original, com a imagem original do urso"):
       fundo preto nos slides grandes e vinho nos de conteúdo, a faixa listrada vermelha e branca, o Buddy de busto nos
       slides grandes e a cabeça dele no canto dos de conteúdo (para não cobrir o texto), a introdução em balões de fala.
       As imagens são as do PowerPoint original, em buddy-talks/img/. design.pele = 'buddy' liga; o resto não muda. */
    var pele = design && design.pele === 'buddy' ? { img: base + (design.imgs || 'buddy-talks/img/') } : null;
    /* A PELE DO EVERYDAY LIFE (Pedro, 28/11/2026: refazer a série sem descaracterizar a arte): slides pretos com as faixas
       da série no topo e no rodapé (azul-marinho e amarelo no Basic, verde-água no Advanced), a foto do tema no painel
       da direita e os títulos em imagem do PowerPoint (logo, IMPORTANT WORDS, Conversation), em everyday-life/img/. */
    var vida = design && design.pele === 'everyday' ? { img: base + (design.imgs || 'everyday-life/img/'), c1: design.faixa1 || '#002060', c2: design.faixa2 || '#FFC000', dest: design.destaque || '#FFC000', f: L.fotosSerie || {} } : null;
    function vUrl(n) { return /^https?:|^\//.test(String(n)) ? String(n) : vida.img + n; }
    function vFoto(k) { var f = vida.f[k] || vida.f.conv || vida.f.iw || vida.f.capa; return f ? vUrl(f) : ''; }
    function vFaixas() { return '<div style="position:absolute;left:0;right:0;top:0;height:30px;background:' + vida.c1 + '"></div><div style="position:absolute;left:0;right:0;top:30px;height:8px;background:' + vida.c2 + '"></div>' +
      '<div style="position:absolute;left:0;right:0;bottom:30px;height:8px;background:' + vida.c2 + '"></div><div style="position:absolute;left:0;right:0;bottom:0;height:30px;background:' + vida.c1 + '"></div>'; }
    function vPainel(foto) { return foto ? '<div style="position:absolute;right:0;top:0;bottom:0;width:640px;background:#222 url(&quot;' + esc(foto) + '&quot;) center/cover no-repeat"></div>' : ''; }
    /* A PELE DE COUNTRIES (Pedro, 28/11/2026: as atividades de países do Drive Master): como o PowerPoint original,
       fotos do país em tela cheia e painéis brancos com o título azul-marinho; nos slides de conteúdo, a foto escurecida
       por trás. design.pele = 'countries'; as fotos vêm de L.fotos e de L.pais (countries/img/, ao lado da página). */
    var cp = design && design.pele === 'countries' ? { img: base + (design.imgs || 'countries/img/'), cor: (L.pais && L.pais.cor) || '#c8102e' } : null;
    var CP_AZUL = '#16365c', cpFotos = cp ? (L.fotos || []).filter(function (f) { return f.img; }) : [];
    function cpUrl(n) { return /^https?:|^\//.test(String(n)) ? String(n) : cp.img + n; }
    function cpFotoDe(i) { return cpFotos.length ? cpFotos[i % cpFotos.length] : (L.pais && L.pais.capa ? { img: L.pais.capa, local: L.pais.capaLocal || '' } : null); }
    function cpPino(t) { return t ? '<div style="position:absolute;right:46px;bottom:130px;background:#fff;color:' + CP_AZUL + ';border-radius:16px;padding:12px 26px;font:800 38px \'' + B + '\';box-shadow:0 8px 24px rgba(0,0,0,.3)">📍 ' + esc(t) + '</div>' : ''; }
    function cpPainel(html, larg, extra) { return '<div style="position:absolute;left:0;top:0;bottom:0;width:' + (larg || 860) + 'px;background:rgba(255,255,255,.96);color:' + CP_AZUL + ';display:flex;flex-direction:column;justify-content:center;padding:0 80px;' + (extra || '') + '">' + html + '</div>'; }
    function buddyFundo(tipo, capa) {
      /* fiel ao PowerPoint (Pedro, 28/11/2026: "não queria a estética descaracterizada"): os slides grandes são pretos com
         a faixa e o Buddy; os de conteúdo, vinho e limpos (sem a cabeça no canto); o de áudio tem o Buddy à esquerda */
      var grande = capa || /^(introducao|fechamento|objetivos|avaliacao|material)$/.test(tipo);
      var faixa = function (larg) { return '<div style="position:absolute;right:0;top:0;bottom:0;width:' + larg + 'px;background:#c1121f"><div style="position:absolute;left:' + Math.round(larg * .28) + 'px;top:0;bottom:0;width:' + Math.round(larg * .1) + 'px;background:#f3f4f6"></div><div style="position:absolute;left:' + Math.round(larg * .46) + 'px;top:0;bottom:0;width:' + Math.round(larg * .05) + 'px;background:#f3f4f6"></div></div>'; };
      if (tipo === 'audio') return { css: 'background:#0b0b0b;', html: faixa(150) };
      return { css: 'background:' + (grande ? '#0b0b0b' : 'linear-gradient(160deg,#5b1616 0%,#3a0d0d 100%)') + ';',
        html: grande ? faixa(capa ? 760 : 470) + (capa ? '' : '<img alt="" src="' + pele.img + 'urso.png" style="position:absolute;right:10px;bottom:0;height:640px;pointer-events:none">')
          : faixa(46) };
    }
    /* OS PÔSTERES (Pedro, 05/12/2026: as atividades de trailer da direção, como no PowerPoint): L.posteres = { capa,
       objetivos, introducao, video, avaliacao, fechamento, jogo } com a imagem (data:image/jpeg;base64 do arquivo, para o PDF
       e a foto dos celulares não dependerem de link de fora). O pôster ocupa uma coluna em pé à direita, de cima a baixo,
       e o conteúdo do slide vive nos 1280 px da esquerda; no Language Game ele fica pequeno no canto. Só no modelo tema
       (sem pele); atividade sem pôster sai exatamente como antes. L.creditos: a fonte das imagens, no último slide. */
    var PO = (!pele && !vida && !cp && L.posteres && typeof L.posteres === 'object') ? L.posteres : {};
    function imgDe(u0) {
      if (typeof u0 === 'string' && u0.charAt(0) === '#' && L.imagens) u0 = L.imagens[u0.slice(1)];   /* a mesma imagem em vários slides vai uma vez só */
      return typeof u0 === 'string' && /^(data:image\/|https:\/\/)/.test(u0) ? u0 : '';
    }
    function posterDe(tipo) { return imgDe(PO[tipo]); }
    function novo(tipo, corpo, capa, foto) {
      if (V) return novoV(tipo, corpo);   /* nos visuais, o fundo e o logo são do visual (aqui só chega o chaveamento) */
      var el = document.createElement('div'); el.className = 'ft-s';
      if (vida) {
        el.style.cssText = 'background:' + (tipo === 'capa' || tipo === 'fechamento' ? '#ffffff;color:#002060' : '#000000;color:#ffffff') + ';font-family:"' + B + '",sans-serif';
        el.innerHTML = (tipo === 'capa' || tipo === 'fechamento' ? '' : vFaixas()) + corpo;
        var et2 = 0; [].forEach.call(el.querySelectorAll('[data-e]'), function (x) { et2 = Math.max(et2, +x.getAttribute('data-e')); });
        slides.push({ tipo: tipo, etapas: et2, el: el });
        return el;
      }
      if (cp) {
        var fd = foto ? cpUrl(foto) : (cpFotoDe(slides.length) ? cpUrl(cpFotoDe(slides.length).img) : '');
        /* os de conteúdo são brancos com o texto azul-marinho e uma faixa da foto à direita, como o Pair Work do original */
        el.style.cssText = (foto ? 'background:#0b1a2e url("' + fd + '") center/cover no-repeat;color:#ffffff;' : 'background:#ffffff;color:' + CP_AZUL + ';') + 'font-family:"' + B + '",sans-serif';
        el.innerHTML = (foto ? '' : '<div style="position:absolute;left:0;top:0;right:0;height:18px;background:' + cp.cor + '"></div>' +
          (fd ? '<div style="position:absolute;right:0;top:18px;bottom:0;width:200px;background:url(&quot;' + esc(fd) + '&quot;) center/cover no-repeat"></div>' : '')) + corpo;
        var et1 = 0; [].forEach.call(el.querySelectorAll('[data-e]'), function (x) { et1 = Math.max(et1, +x.getAttribute('data-e')); });
        slides.push({ tipo: tipo, etapas: et1, el: el });
        return el;
      }
      if (pele) {
        var bf = buddyFundo(tipo, capa && tipo === 'capa');
        el.style.cssText = bf.css + 'font-family:"' + B + '",sans-serif;color:#ffffff';
        el.innerHTML = bf.html + corpo;
        var et0 = 0; [].forEach.call(el.querySelectorAll('[data-e]'), function (x) { et0 = Math.max(et0, +x.getAttribute('data-e')); });
        slides.push({ tipo: tipo, etapas: et0, el: el, fundoN: tipo === 'capa' ? contaFundo(bf.html) : 0 });
        return el;
      }
      el.style.cssText = (MAD ? madeiraFundo() : fundoCss(r)) + 'font-family:"' + B + '",sans-serif;color:' + p.txt;
      if (MAD) el.className += ' ft-mad';
      var po = foto === false ? '' : (foto ? imgDe(foto) : posterDe(tipo));   /* foto: o pôster deste slide (vários slides de introdução, cada um com o seu); false = sem pôster */
      if (po && tipo === 'jogo') corpo += '<div style="position:absolute;right:34px;top:44px;width:200px;height:300px;border-radius:14px;background:#000 url(&quot;' + esc(po) + '&quot;) center/cover no-repeat;box-shadow:0 12px 30px rgba(0,0,0,.3)"></div>';
      else if (po && tipo !== 'video') corpo = '<div style="position:absolute;left:0;top:0;bottom:0;width:1280px">' + corpo.replace(/left:250px;right:250px/g, 'left:110px;right:60px').replace(/left:250px;/g, 'left:110px;') + '</div>' +
        '<div style="position:absolute;right:0;top:0;bottom:0;width:640px;background:#000 url(&quot;' + esc(po) + '&quot;) center/cover no-repeat;box-shadow:-14px 0 40px rgba(0,0,0,.25)"></div>';
      var fundo = (MAD ? madeiraPlaca() : '') + (tipo === 'chave' || (po && tipo !== 'jogo' && tipo !== 'video') ? '' : enfeites(r, base, capa ? POS_CAPA : POS, desl, true)) +
        (MAD ? '' : '<div style="position:absolute;left:0;top:0;right:0;height:24px;background:linear-gradient(90deg,' + p.prim + ',' + p.sec + ',' + p.dest + ')"></div>');
      el.innerHTML = fundo + corpo;
      desl++;
      var etapas = 0; [].forEach.call(el.querySelectorAll('[data-e]'), function (x) { etapas = Math.max(etapas, +x.getAttribute('data-e')); });
      slides.push({ tipo: tipo, etapas: etapas, el: el, fundoN: tipo === 'capa' ? contaFundo(fundo) : 0 });
      return el;
    }
    var h2 = function (t) { return '<h2 style="position:absolute;left:' + (pele ? 120 : 250) + 'px;top:60px;margin:0;font:800 ' + (pele ? '86px' : '100px') + '/1.1 \'' + T + '\';color:' + p.prim + (pele ? ';text-transform:uppercase' : '') + '">' + esc(t) + '</h2>'; };
    var balao = '<div style="position:absolute;left:70px;bottom:60px;background:#fff;border:6px solid #111;border-radius:40px;padding:26px 40px;transform:rotate(-4deg);box-shadow:8px 8px 0 rgba(0,0,0,.15)"><img alt="FISK" src="' + base + 'assets/fisk-marca.png" style="height:110px;display:block"></div>';
    var chip = function (t, bg, cor) { return '<span style="display:inline-block;font-weight:800;font-size:34px;padding:10px 26px;border-radius:99px;letter-spacing:.06em;background:' + bg + ';color:' + cor + ';margin-right:12px">' + esc(t) + '</span>'; };
    /* A SIMULAÇÃO (role-play; Pedro, 05/12/2026, a trilha Work Talks dos adultos): conversaPartes[i].simulacao = { titulo,
       minutos?, cartoes: [{ rotulo: 'A', papel, objetivo, frases: [4 a 6] }, { rotulo: 'B', ... }] }. Um slide com os dois
       cartões lado a lado (quem você é, o objetivo e as frases úteis), depois das perguntas e da enquete da parte e antes
       da dinâmica. Sai no modelo tema de sempre e nos seis visuais. */
    function fazSimulacao(SM) {
      var cs = (SM && SM.cartoes || []).filter(function (c) { return c && (c.papel || c.objetivo || (c.frases || []).length); }).slice(0, 2);
      if (!cs.length) return;
      var tit = SM.titulo || (es ? 'Juego de roles' : 'Role-play'), lb = es ? { obj: 'Tu objetivo', fr: 'Frases útiles' } : { obj: 'Your goal', fr: 'Useful phrases' };
      var W = cs.length > 1 ? 730 : 1400, kb = V ? V.kb : .52, TOP = 240, ALT = 930 - TOP - 44;
      var lin = function (t, s, w) { return Math.max(1, Math.ceil(String(t).length * .95 * kb * s / w)); };
      /* a letra mínima para a TV de 55" (05/12/2026): papel 40, objetivo 38, frases 34. Não coube: as frases em duas
         colunas dentro do cartão; nem assim: menos frases no slide */
      var DG = [[50, 44, 44], [48, 42, 42], [46, 40, 40], [44, 40, 38], [42, 38, 36], [40, 38, 34]], d = null, duas = false, nF = 6;
      var altC = function (c, g, col, n) {
        var wf = col ? (W - 30) / 2 - 40 : W - 40, fr = (c.frases || []).slice(0, n), alt = 0;
        if (col) { for (var q = 0; q < fr.length; q += 2) alt += Math.max(lin(fr[q], g[2], wf), fr[q + 1] ? lin(fr[q + 1], g[2], wf) : 0) * g[2] * 1.28 + 8; }
        else alt = fr.reduce(function (a, f) { return a + lin(f, g[2], wf) * g[2] * 1.28 + 8; }, 0);
        return Math.max(100, lin(c.papel || '', g[0], W - 126) * g[0] * 1.2) + 26 + 34 + lin(c.objetivo || '', g[1], W) * g[1] * 1.25 + 30 + 34 + alt;
      };
      var tenta = function (col, n) { for (var k = 0; k < DG.length; k++) if (cs.every(function (c) { return altC(c, DG[k], col, n) <= ALT; })) return DG[k]; return null; };
      d = tenta(false, 6);
      if (!d) { d = tenta(true, 6); duas = !!d; }
      for (var n2 = 5; !d && n2 >= 3; n2--) { d = tenta(true, n2); if (d) { duas = true; nF = n2; } }
      if (!d) { d = DG[DG.length - 1]; duas = true; nF = 3; }
      var corT = V ? V.c.txt : p.txt, corM = V ? V.c.mut : p.txt, corA = V ? V.c.accT : p.dest, corF = V ? V.c.acc : p.dest, fT = V ? TTv : "'" + T + "'", fB = V ? BBv : "'" + B + "'";
      var rotulo = function (t, cor) { return '<div style="font:700 26px/1.2 ' + fB + ';letter-spacing:.14em;text-transform:uppercase;color:' + cor + ';margin:26px 0 8px">' + esc(t) + '</div>'; };
      var cartoes = cs.map(function (c, i) {
        var cl = V ? V.cel(i) : null, cor = cl ? cl.cor : corT, sub = cl ? (cl.tc || corM) : corM;
        var badgeBg = cl && cl.cor !== corT ? 'rgba(255,255,255,.22)' : corF, badgeCor = cl && cl.cor !== corT ? cl.cor : legivel('#ffffff', corF, '#111111');
        var raio = V ? (V.raio || (r.visual === 'suave' ? '50%' : r.visual === 'caderno' ? '10px' : '0')) : '26px';
        var caixa = V ? cl.css + 'margin:0;transform:none;padding:30px 34px;' : 'background:' + cartao + ';border:5px solid ' + p.sec + ';border-radius:32px;padding:30px 34px;box-shadow:0 10px 30px rgba(0,0,0,.10);';
        return '<div style="flex:1;min-width:0;' + caixa + 'color:' + cor + '">' +
          '<div style="display:flex;gap:26px;align-items:center"><span style="flex:none;width:100px;height:100px;border-radius:' + raio + ';background:' + badgeBg + ';color:' + badgeCor + ';font:800 64px/1 ' + fT + ';display:flex;align-items:center;justify-content:center">' + esc(c.rotulo || 'AB'.charAt(i)) + '</span>' +
          '<div style="font:800 ' + d[0] + 'px/1.2 ' + fB + '">' + esc(c.papel || '') + '</div></div>' +
          (c.objetivo ? rotulo(lb.obj, cl && cl.cor !== corT ? cor : corA) + '<div style="font:600 ' + d[1] + 'px/1.25 ' + fB + '">' + esc(c.objetivo) + '</div>' : '') +
          ((c.frases || []).length ? rotulo(lb.fr, cl && cl.cor !== corT ? cor : corA) + '<ul style="list-style:none;margin:0;padding:0' + (duas ? ';display:grid;grid-template-columns:1fr 1fr;column-gap:30px' : '') + '">' + c.frases.slice(0, nF).map(function (f) {
            return '<li style="display:flex;gap:14px;margin-top:8px;font:500 ' + d[2] + 'px/1.28 ' + fB + '"><span style="flex:none;color:' + (cl && cl.cor !== corT ? cor : corA) + '">›</span><span style="color:' + sub + '">' + esc(f) + '</span></li>'; }).join('') + '</ul>' : '') + '</div>';
      }).join('');
      var mins = SM.minutos ? (es ? SM.minutos + ' min' : SM.minutos + ' min') : '';
      var topo = V ? '<div style="position:absolute;left:140px;right:140px;top:' + (mins ? 56 : 70) + 'px">' + (mins ? V.kick(es ? mins + ' de práctica' : mins + ' to practice') + '<div style="height:' + (V.kVao || 12) + 'px"></div>' : '') + V.tit(tit, tamT(tit, 84, 1400, V.kt)) + '</div>'
        : h2(tit) + (mins ? '<div style="position:absolute;right:120px;top:70px">' + chip('⏱ ' + mins, p.dest, sobreDest) + '</div>' : '');
      (V ? novoV : novo)('simulacao', topo + '<div style="position:absolute;left:' + (V ? 140 : 200) + 'px;right:' + (V ? 140 : 200) + 'px;top:' + TOP + 'px;bottom:' + (1080 - 930) + 'px;display:flex;gap:40px;align-items:stretch">' + cartoes + '</div>', false, false);
    }
    /* ══ O DECK NUM DOS SEIS VISUAIS (design.visual; as peças moram em VISUAIS, lá em cima) ══════════════════════════ */
    /* CENAS DO FILME (Pedro, 29/12/2026, Harry Potter: "mais imagens do filme", "um fundo completamente preto ou uma imagem do
       filme escurecida", "o Language Game de outra cor"). L.cenas, opcional, só nos visuais escuros:
         { capa, fechamento, avaliacao: "#img", divisores: ["#img" ou "preto", ...] na ordem dos títulos, introducao: ["#img", ...] um por slide,
           tons: { <tipo do slide>: "preto" | "vinho" | "verde" } }
       A imagem é 16:9, com o assunto à direita (à esquerda na introdução), e escurece do lado do texto. Sem L.cenas nada muda. */
    var CENAS = V && V.escuro && L.cenas && typeof L.cenas === 'object' ? L.cenas : null, nDivC = 0;
    var TONS_C = { preto: ['#050506', 'radial-gradient(ellipse 1500px 700px at 78% 40%,#1d1a16 0%,transparent 70%)'],
      vinho: ['#1c0509', 'radial-gradient(ellipse 1500px 560px at 50% 112%,rgba(226,140,60,.5),transparent 70%),linear-gradient(180deg,#1c0509 0%,#4a0d18 55%,#7a1a24 110%)'],
      verde: ['#03130f', 'radial-gradient(ellipse 1500px 560px at 50% 112%,rgba(120,200,130,.35),transparent 70%),linear-gradient(180deg,#03130f 0%,#08332a 55%,#12594a 110%)'] };
    function fundoCena(u, esq) {   /* a cena no slide inteiro, com a sombra do lado do texto; esq = o assunto está à esquerda */
      var lado = esq ? 'left' : 'right';
      return { css: 'background:#060609;', html: imV(u, 'left:0;top:0;width:1920px;height:1080px') +
        '<div style="position:absolute;inset:0;background:linear-gradient(to ' + lado + ',rgba(5,5,8,.94) 0%,rgba(5,5,8,.86) 34%,rgba(5,5,8,.38) 58%,rgba(5,5,8,.12) 78%,rgba(5,5,8,.2) 100%),linear-gradient(to top,rgba(5,5,8,.7) 0%,transparent 30%)"></div>' };
    }
    function fundoTom(t) { var c = TONS_C[t]; return c ? { css: 'background-color:' + c[0] + ';background-image:' + c[1] + ';', html: '' } : null; }
    /* o título grande por cima da cena, no lugar da moldura do visual */
    function tituloCena(kick, tit, max) { return '<div style="position:absolute;left:140px;width:900px;top:0;bottom:110px;display:flex;flex-direction:column;justify-content:center">' + V.kick(kick) +
      '<div style="height:5px;width:150px;border-radius:3px;background:' + V.c.acc + ';margin:30px 0 34px"></div>' + V.tit(tit, tamT(tit, max || 150, 900, V.kt)) + '</div>'; }
    function novoV(tipo, corpo, fx) {
      var el = document.createElement('div'); el.className = 'ft-s ft-vis';
      var f = fx || (CENAS && CENAS.tons && fundoTom(CENAS.tons[tipo])) || V.fundo(tipo);
      el.style.cssText = f.css + 'font-family:' + BBv + ',sans-serif;color:' + V.c.txt;
      el.innerHTML = f.html + corpo;
      var et = 0; [].forEach.call(el.querySelectorAll('[data-e]'), function (x) { et = Math.max(et, +x.getAttribute('data-e')); });
      slides.push({ tipo: tipo, etapas: et, el: el, vis: true, fundoN: tipo === 'capa' ? contaFundo(f.html) : 0 });
      return el;
    }
    var TTv = "'" + T + "'", BBv = "'" + B + "'";
    /* "That said,..." vira "That said, ..." (a vírgula colada nas reticências parece erro na TV) */
    function fraseLimpa(f) { return String(f).trim().replace(/\s*,\s*(\.\.\.|\u2026)$/, ', ...').replace(/\u2026$/, '...'); }
    /* REPORT BACK E FOLLOW-UP (Pedro, 06/12/2026), só no Intermediate e no Advanced (inglês e espanhol):
       - a etiqueta "Ask a follow-up!" em perguntas sorteadas do Pair Work (uma em cada 4, pela pergunta; q.followUp
         true/false força);
       - o slide de Report back depois do Pair Work em 1 de cada 3 atividades (pelo título; L.reportBack true/false força). */
    var NIVEL_IA = L.levelKey ? /intermediate|advanced/i.test(String(L.levelKey)) : /intermediate|advanced|intermedi|avanzad/i.test(String(L.coverLevel || ''));
    function hashS(t) { var h = 2166136261; t = String(t || '').trim().toLowerCase(); for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    /* uma etiqueta a cada bloco de 4 perguntas (em cada parte), na pergunta que o sorteio pela letra escolher */
    var COM_FOLLOW = {};
    if (NIVEL_IA) (Array.isArray(L.conversaPartes) && L.conversaPartes.length ? L.conversaPartes.map(function (x) { return (x && x.perguntas) || []; }) : [L.conversation || []]).forEach(function (qs) {
      for (var k = 0; k < qs.length; k += 4) {
        var bl = qs.slice(k, k + 4).filter(function (q) { return q && q.question; }); if (bl.length < 2) continue;
        var m = bl.reduce(function (a, q) { return hashS(q.question) < hashS(a.question) ? q : a; });
        COM_FOLLOW[String(m.question).trim()] = 1;
      }
    });
    function temFollow(q) { return NIVEL_IA && (q.followUp === true || (q.followUp !== false && !!COM_FOLLOW[String(q.question || '').trim()])); }
    var FOLLOW = es ? '¡Haz una pregunta más!' : 'Ask a follow-up!';
    var REPORT = NIVEL_IA && (L.reportBack === true || (L.reportBack !== false && hashS(L.coverTitle || L.topic) % 3 === 0));
    var REPORT_F = es ? ['Mi compañero/a piensa que ...', 'Los dos estamos de acuerdo en que ...', 'No estamos de acuerdo sobre ...', 'Lo más sorprendente fue ...']
      : ['My partner thinks that ...', 'We both agree that ...', 'We disagree about ...', 'The most surprising thing was ...'];
    var REPORT_T = es ? 'Cuéntale a la clase' : 'Report back', REPORT_K = es ? 'Cuenta lo que tu pareja dijo' : 'Tell the class what your partner said';
    /* o apoio ao aluno (L.apoio; a explicação está junto do vocabulário, mais abaixo): vale no desenho por tema, nos visuais e na pele
       das Buddy Talks; aqui em cima porque o montaV() roda antes */
    var AP = L.apoio && !cp && !vida ? L.apoio : null;
    function montaV() {
      var C = V.c, X0 = 140, X1 = 1780, Y1 = 930;   /* a área do conteúdo; abaixo de 930 (à direita de 1640) é do logo */
      if (L.jogoTitulo) rot = Object.assign({}, rot, { jogo: String(L.jogoTitulo) });   /* o nome do jogo da aula (ex.: Comprehension Check), como no deck sem visual */
      var pool = [], visto = {};
      Object.keys(L.imagens || {}).forEach(function (k) { var u = imgDe('#' + k); if (u && !visto[u] && !(/^data:/.test(u) && u.length < 40000)) { visto[u] = 1; pool.push(u); } });
      var nF = 0, fotoAula = function () { return pool.length ? pool[nF++ % pool.length] : ''; };
      var maiusc = function (t) { return V.maiusc ? String(t).toUpperCase() : String(t); };
      var nomeAula = String(L.coverTitle || L.topic || '');
      var nivelPerfil = [L.coverLevel, L.perfil].filter(Boolean).join(' · ');
      var conv = L.teste && L.teste.titulo ? String(L.teste.titulo) : (es ? 'Conversación' : 'Conversation');
      /* (o pool acima pula os rostos redondos, que são de 260 px e ficariam borrados num slide inteiro) */
      /* o logo do TED nos três visuais TED (Pedro, 05/12/2026, ciente da política de marca do TED): grande na capa, pequeno
         no canto de cima à direita dos outros slides (nunca no canto do balão da FISK) */
      var tedLogo = /^ted-/.test(r.visual) ? base + 'assets/marcas/ted-logo.svg' : '';
      /* o cabeçalho dos slides de conteúdo (o h2 dos visuais): o rótulo pequeno em cima e o título */
      function cab(t, kick) { return '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (kick ? 56 : 70) + 'px">' + (kick ? V.kick(kick) + '<div style="height:' + (V.kVao || 12) + 'px"></div>' : '') + V.tit(t, tamT(t, 84, 1400, V.kt)) + '</div>'; }
      var TOPO = 250;   /* onde o conteúdo começa, abaixo do cabeçalho */
      function divisorV(t, kick, foto, k, ico0) {
        var cn = CENAS && (CENAS.divisores || [])[nDivC++];
        if (imgDe(cn)) return novoV('divisor', tituloCena(kick, t), fundoCena(imgDe(cn)));
        if (cn === 'preto') return novoV('divisor', V.divisor({ tit: t, kick: kick, foto: foto, k: k, ico: ico0 }), fundoTom('preto'));
        return novoV('divisor', V.divisor({ tit: t, kick: kick, foto: foto, k: k, ico: ico0 })); }
      function botaoOuvir(w, cor) { return '<button type="button" class="ft-ouvir" data-ouvir="' + esc(w) + '" title="Ouvir" style="position:absolute;right:12px;top:12px;width:60px;height:60px;border-radius:50%;border:2px solid ' + cor + ';background:transparent;color:' + cor + ';cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0">' + svgI('som', 32, cor, 1.8) + '</button>'; }
      function lista(itens, tam, comCard) {   /* objetivos, avaliação, passos da dinâmica: número do visual + texto, um por clique */
        return itens.map(function (t, i) {
          var cl = comCard ? V.cel(i) : null;
          return '<div data-e="' + (i + 1) + '" class="ft-off" style="display:flex;gap:30px;align-items:center;margin-bottom:' + (comCard ? 26 : 34) + 'px;' + (cl ? cl.css + 'color:' + cl.cor + ';' : '') + '">' + V.num(i + 1, i, Math.round(tam * .9)) +
            '<span style="font:' + (V.qPeso || 600) + ' ' + tam + 'px/1.22 ' + BBv + '">' + esc(t) + '</span></div>'; }).join('');
      }
      function tamLista(itens, larg, alt, max) {
        for (var s = max; s > 36; s -= 2) { var h = itens.reduce(function (a, t) { return a + Math.max(1, Math.ceil(String(t).length * 1.08 * V.kb * s / larg)) * s * 1.22 + 40; }, 0); if (h <= alt) return s; }
        return 36;
      }

      /* 1. capa */
      var fCapa = posterDe('capa') || fotoAula();
      if (CENAS && imgDe(CENAS.capa)) novoV('capa', tituloCena(conv, nomeAula, 180) + '<div style="position:absolute;left:140px;right:900px;bottom:120px">' + (L.coverTitle && L.topic && L.topic !== L.coverTitle ? '<div style="font:600 42px/1.3 ' + BBv + '">' + esc(L.topic) + '</div>' : '') +
        '<div style="display:flex;gap:16px;margin-top:26px">' + [L.coverLevel, L.perfil].filter(Boolean).map(function (x) { return '<span style="border:2px solid ' + C.acc + ';color:' + C.acc + ';padding:10px 26px;border-radius:999px;font:700 28px/1 ' + BBv + ';letter-spacing:.12em;text-transform:uppercase">' + esc(x) + '</span>'; }).join('') + '</div></div>', fundoCena(imgDe(CENAS.capa)));
      else novoV('capa', V.capa({ livro: L.teste && L.teste.livro, tit: nomeAula, sub: L.coverTitle && L.topic && L.topic !== L.coverTitle && String(L.topic).length < 70 ? L.topic : '', conv: conv, nivelPerfil: nivelPerfil, ted: tedLogo,
        kick: [es ? 'Conversación' : 'Conversation'].concat(nivelPerfil ? [nivelPerfil] : []).join(' · '), tags: [L.coverLevel, L.perfil].filter(Boolean), lema: es ? 'Ideas que dan que hablar' : 'Ideas worth talking about', foto: fCapa, foto2: pool.length > 1 ? pool[1 % pool.length] : '' }));
      /* 2. objetivos */
      if ((L.objectives || []).length) {
        var poO = posterDe('objetivos'), lgO = poO ? 1000 : 1500, tO = tamLista(L.objectives, lgO - 140, Y1 - TOPO - 20, 60);
        novoV('objetivos', cab(rot.obj) + (poO ? V.foto(poO, 1240, 0, 680, 1080, 1) : '') + '<div style="position:absolute;left:' + X0 + 'px;width:' + lgO + 'px;top:' + TOPO + 'px">' + lista(L.objectives, tO) + '</div>');
      }
      /* 3. vocabulário: o quadrado de 9 (a tradução num clique, carta por carta) */
      var voc = L.vocabulary || [];
      if (voc.length) {
        divisorV(rot.iw, nomeAula, fotoAula(), 0, 'livro');
        var porV = 9; porV = Math.ceil(voc.length / Math.ceil(voc.length / porV));
        if (AP && voc.some(function (v) { return imgDe(v.imagem); })) for (var vf = 0; vf < voc.length; vf += 4) novoV('vocabulario', cab(rot.iw) + vocabAP(voc.slice(vf, vf + 4), 260));
        else for (var vb = 0; vb < voc.length; vb += porV) (function (lote) {
          var cols = lote.length <= 4 ? 2 : 3, fil = Math.ceil(lote.length / cols), larg = (X1 - X0 - 40 * (cols - 1)) / cols - 120, alt = Math.floor((Y1 - TOPO - (fil - 1) * 30) / fil);
          novoV('vocabulario', cab(rot.iw) + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + TOPO + 'px;display:grid;grid-template-columns:repeat(' + cols + ',minmax(0,1fr));grid-auto-rows:' + alt + 'px;gap:' + V.gap + '">' + lote.map(function (v, i) {
            var cl = V.cel(i), maior = Math.max.apply(null, String(v.word).split(/\s+/).map(function (x) { return x.length; }));
            var kV = V.kt * (V.maiusc ? 1.22 : 1), w0 = String(v.word), um = Math.floor((larg + 20) / (kV * w0.length));   /* cabe numa linha? senão, duas linhas pela palavra maior */
            var fs = um >= 44 ? Math.min(64, um) : Math.min(50, Math.floor((larg + 20) / (kV * maior)));   /* a palavra maior nunca quebra no meio (AYUNTAMIENTO, 05/12/2026) */
            return '<div data-carta="' + (i + 1) + '" style="position:relative;cursor:pointer;' + cl.css + 'color:' + cl.cor + '">' + botaoOuvir(v.word, cl.cor) +
              '<div style="padding-right:70px;overflow-wrap:anywhere;font:' + (V.t === 'Playfair Display' ? 800 : 700) + ' ' + fs + 'px/1.08 ' + TTv + ';' + (V.maiusc ? 'text-transform:uppercase;' : '') + '">' + esc(v.word) + '</div>' +
              (String(v.translation || '').trim() ? '<div data-e="' + (i + 1) + '" class="ft-trad ft-off" style="font:' + cl.ti + '500 40px/1.2 ' + BBv + ';margin-top:12px;color:' + cl.tc + (cl.op ? ';opacity:' + cl.op : '') + '">' + esc(v.translation) + '</div>' : '') + '</div>'; }).join('') + '</div>');
        })(voc.slice(vb, vb + porV));
        slides[slides.length - 1].vocab = voc.map(function (v) { return String(v.word || '').trim(); }).filter(Boolean);
      }
      /* 3b. REALIDADE AUMENTADA nos visuais (Pedro, 20/12/2026): o mesmo slide do deck sem visual (L.ar), com a cara do
         visual: o QR num cartão branco, os passos com o número do visual e a tela do celular à direita */
      if (L.ar && imgDe(L.ar.qr)) (function (AR) {
        var passos = (AR.passos || []).slice(0, 4), cel = imgDe(AR.celular), q = cel ? 500 : 580;
        novoV('ar', cab(AR.titulo || (es ? 'En 3D' : 'In 3D')) +
          '<div style="position:absolute;left:' + X0 + 'px;top:' + (TOPO + 20) + 'px;width:' + q + 'px;height:' + q + 'px;box-sizing:border-box;background:#ffffff;border-radius:36px;padding:30px;border:8px solid ' + C.acc + ';box-shadow:0 16px 38px rgba(0,0,0,.16)">' +
            '<img alt="QR" src="' + imgDe(AR.qr) + '" style="display:block;width:100%;height:100%;image-rendering:pixelated"></div>' +
          '<div style="position:absolute;left:' + (X0 + q + 70) + 'px;right:' + (cel ? 560 : X0) + 'px;top:' + (TOPO + 30) + 'px;color:' + C.txt + '">' +
            (AR.texto ? '<div style="font:700 ' + (cel ? 50 : 56) + 'px/1.2 ' + TTv + ';color:' + C.accT + ';margin-bottom:36px">' + esc(AR.texto) + '</div>' : '') +
            passos.map(function (ps, i) { return '<div style="display:flex;align-items:center;gap:24px;margin-bottom:28px">' + V.num(i + 1, i, 46) +
              '<span style="font:600 ' + (cel ? 40 : 44) + 'px/1.25 ' + BBv + '">' + esc(ps) + '</span></div>'; }).join('') +
            (AR.url ? '<div style="margin-top:22px;font:600 30px ' + BBv + ';color:' + C.mut + '">' + esc(String(AR.url).replace(/^https?:\/\//, '')) + '</div>' : '') +
          '</div>' +
          (cel ? '<div style="position:absolute;right:200px;top:170px;width:320px;height:680px;box-sizing:border-box;background:#111827;border-radius:52px;padding:15px;box-shadow:0 22px 50px rgba(0,0,0,.28);transform:rotate(4deg)">' +
            '<div style="width:100%;height:100%;border-radius:39px;overflow:hidden;background:#1b2b4a"><img alt="" src="' + cel + '" style="display:block;width:100%;height:100%;object-fit:cover;object-position:top"></div></div>' : ''));
      })(L.ar);
      function maiuscTam(s) { return V.maiusc ? Math.round(s * 1.04) : s; }
      /* 4. introdução (um slide, ou vários com L.introSlides): a foto no tratamento do visual e o texto ao lado */
      var IS = Array.isArray(L.introSlides) && L.introSlides.length ? L.introSlides.map(function (x) { return typeof x === 'string' ? { texto: x } : (x || {}); }).filter(function (x) { return x.texto; })
        : (L.introText ? [{ texto: L.introText }] : []);
      if (IS.length) {
        divisorV(rot.intro, nomeAula, posterDe('introducao') || '', 1, 'estrela');
        IS.forEach(function (x, xi) {
          var fo = (x.poster && imgDe(x.poster)) || posterDe('introducao') || fotoAula(), t = rot.intro + (IS.length > 1 ? ' · ' + (xi + 1) + '/' + IS.length : '');
          var txt = String(x.texto), W = fo ? 900 : 1500, H = Y1 - 250, fs = caber(txt, W, H, 58, 34, V.kb * .94, 1.42);
          var corpo = '<div style="font:500 ' + fs + 'px/1.42 ' + BBv + ';text-align:left">' + esc(txt).replace(/\n\n/g, '<br><br>') + '</div>';
          var cnI = CENAS && imgDe((CENAS.introducao || [])[xi]);
          if (cnI) novoV('introducao', '<div style="position:absolute;left:940px;right:110px;top:70px">' + V.kick(t) + '</div><div style="position:absolute;left:940px;right:110px;top:150px;bottom:170px;display:flex;align-items:center">' +
            '<div style="font:500 ' + caber(txt, 870, 760, 56, 34, V.kb * .94, 1.42) + 'px/1.42 ' + BBv + ';text-shadow:0 2px 12px rgba(0,0,0,.8)">' + esc(txt).replace(/\n\n/g, '<br><br>') + '</div></div>', fundoCena(cnI, true));
          else if (fo) novoV('introducao', V.foto(fo, V.fotoIntro[0], V.fotoIntro[1], V.fotoIntro[2], V.fotoIntro[3], 2) +
            '<div style="position:absolute;left:860px;right:120px;top:70px">' + V.kick(t) + '</div><div style="position:absolute;left:860px;right:' + (1920 - 860 - W) + 'px;top:170px;bottom:' + (1080 - Y1) + 'px;display:flex;align-items:center">' + corpo + '</div>');
          else novoV('introducao', cab(t) + '<div style="position:absolute;left:' + (X0 + 70) + 'px;width:' + W + 'px;top:' + TOPO + 'px;bottom:' + (1080 - Y1) + 'px;display:flex;align-items:center">' + corpo + '</div>');
        });
      }
      /* 5. personagens: os rostos em círculo, no visual */
      if (Array.isArray(L.personagens)) L.personagens.forEach(function (gr) {
        var lst = (gr && gr.lista || []).filter(function (c) { return c && c.nome; });
        for (var g0 = 0; g0 < lst.length; g0 += 12) (function (lote, pag, pags) {
          var cols = lote.length <= 4 ? lote.length : lote.length <= 8 ? 4 : 6, d = lote.length <= 2 ? 400 : cols <= 4 ? 250 : 210;
          novoV('personagens', cab((gr.titulo || 'Characters') + (pags > 1 ? ' · ' + pag + '/' + pags : '')) + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (lote.length > cols ? 220 : 300) + 'px;display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:24px 20px">' +
            lote.map(function (c) { var u1 = imgDe(c.img);
              return '<div style="text-align:center"><div style="position:relative;width:' + d + 'px;height:' + d + 'px;margin:0 auto;border-radius:50%;overflow:hidden;border:6px solid ' + C.acc + ';background:' + C.card + '">' + (u1 ? imV(u1, 'inset:0;width:100%;height:100%;object-position:center 18%') : '') + '</div>' +
                '<div style="font:700 ' + (d > 230 ? 42 : 36) + 'px/1.1 ' + TTv + ';margin-top:12px;' + (V.maiusc ? 'text-transform:uppercase;' : '') + '">' + esc(c.nome) + '</div>' +
                (c.ator ? '<div style="font:400 26px/1.2 ' + BBv + ';margin-top:4px;color:' + C.mut + '">' + esc(c.ator) + '</div>' : '') + '</div>'; }).join('') + '</div>');
        })(lst.slice(g0, g0 + 12), g0 / 12 + 1, Math.ceil(lst.length / 12));
      });
      /* 6. vídeos (a capa do player com o pôster; o ▶ em traço) */
      var VSv = (Array.isArray(L.videos) && L.videos.length ? L.videos : (L.video ? [L.video] : [])).filter(function (v) { return v && (v.drive || v.youtube); });
      var parteV = function (VT) { return (+VT.parte > 0 && Array.isArray(L.conversaPartes) && L.conversaPartes.length >= +VT.parte) ? +VT.parte : 0; };
      function videoV(VT, comDivisor) {
        if (comDivisor) divisorV(VT.titulo || (es ? 'Mira el tráiler' : 'Watch the trailer'), nomeAula, '', 4, 'play');
        var pv = posterDe('video') || posterDe('capa');
        novoV('video', '<div style="position:absolute;left:' + X0 + 'px;top:60px">' + V.kick(VT.titulo || (es ? 'Vídeo' : 'Video')) + '</div>' +
          '<div class="ft-video" data-drive="' + esc(VT.drive || '') + '" data-youtube="' + esc(VT.youtube || '') + '" style="position:absolute;left:220px;top:140px;width:1480px;height:780px;overflow:hidden;background:#000;cursor:pointer;border-radius:' + (V.raioVid || (r.visual === 'suave' ? 40 : r.visual === 'caderno' ? 8 : 0)) + 'px;box-shadow:0 20px 50px rgba(0,0,0,.35)">' +
          (pv ? imV(pv, 'inset:0;width:100%;height:100%') : '') +
          '<div class="ft-video-capa" style="position:absolute;inset:0;background:rgba(0,0,0,.42);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;color:#fff">' +
          '<div style="width:210px;height:210px;border-radius:50%;border:4px solid #fff;display:flex;align-items:center;justify-content:center;padding-left:14px">' + svgI('play', 110, '#ffffff', 1.4) + '</div>' +
          '<div style="font:700 60px ' + TTv + ';text-align:center;padding:0 60px;' + (V.maiusc ? 'text-transform:uppercase;' : '') + '">' + esc(VT.nome || L.coverTitle || 'Watch the trailer') + '</div></div></div>');
        slides[slides.length - 1].video = { drive: String(VT.drive || ''), youtube: String(VT.youtube || ''), legendado: String(VT.legendado || ''), offline: !!VT.offline };
      }
      VSv.forEach(function (VT) { if (!parteV(VT)) videoV(VT, true); });
      /* 6b. o áudio do livro (raro fora das Buddy Talks): o ▶ grande e a referência */
      (L.audios || []).forEach(function (a, ai) {
        novoV('audio', cab((es ? '¡A practicar!' : "Let's practice!") + (L.audios.length > 1 ? ' (' + (ai + 1) + ')' : '')) +
          '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:300px;display:flex;align-items:center;gap:60px">' +
          '<button type="button" class="ft-audio" data-audio="' + ai + '" style="flex:none;width:260px;height:260px;border-radius:50%;border:0;cursor:pointer;background:' + C.acc + ';display:flex;align-items:center;justify-content:center;padding-left:16px">' + svgI('play', 130, legivel('#ffffff', C.acc, '#111111'), 1.6) + '</button>' +
          '<div><div style="font:700 80px/1.1 ' + TTv + '">' + esc(a.nome || '') + '</div>' + (a.ref ? '<div style="margin-top:24px;font:600 46px ' + BBv + ';color:' + C.mut + '">' + esc(a.ref) + '</div>' : '') +
          '<div class="ft-leia-audio" style="margin-top:24px;font:600 40px/1.25 ' + BBv + ';color:' + C.accT + '"></div></div></div>');
        slides[slides.length - 1].audio = { i: ai, nome: String(a.nome || ''), ref: String(a.ref || ''), id: String(a.id || '') };
      });
      /* 7. a conversa: 4 por slide quando cabe (3 quando não), no desenho de lista do visual; a letra vem da conta da carga */
      var DEGRAUS = [[60, 46], [56, 42], [52, 40], [48, 37], [44, 34], [40, 32]];
      function linhasDe(t, s, W) { return Math.max(1, Math.ceil(String(t).length * 1.08 * V.kb * s / W)); }
      /* AS FRASES PARA OPINAR (Pedro, 06/12/2026: "frases de início de frase, tipo 'in my opinion', ajudando intermediate e
         advanced em algumas questões"): q.starters = 2 ou 3 começos de frase, em etiquetas embaixo da pergunta */
      function frasesV(q, s) {
        var fs = (q.starters || []).filter(Boolean).slice(0, 3), fu = temFollow(q); if (!fs.length && !fu) return '';
        var t = Math.round(s * 0.8), sobreAcc = legivel('#ffffff', C.acc, '#111111');
        return '<div style="display:flex;flex-wrap:wrap;gap:10px 14px;margin-top:14px">' + fs.map(function (f) {
          return '<span style="font:600 ' + t + 'px/1.2 ' + BBv + ';padding:6px 20px;border-radius:999px;border:2px solid ' + C.acc + ';color:' + C.accT + ';white-space:nowrap">' + esc(fraseLimpa(f)) + '</span>'; }).join('') +
          (fu ? '<span class="ft-follow" style="font:700 ' + t + 'px/1.2 ' + BBv + ';padding:8px 22px;border-radius:999px;background:' + C.acc + ';color:' + sobreAcc + ';white-space:nowrap">💬 ' + esc(FOLLOW) + '</span>' : '') + '</div>';
      }
      function altFrases(q, s, W) {
        var fs = (q.starters || []).filter(Boolean).slice(0, 3); if (temFollow(q)) fs = fs.concat(['💬 ' + FOLLOW]); if (!fs.length) return 0;
        var t = s * 0.8, larg = fs.reduce(function (a, f) { return a + String(f).length * 0.55 * t + 58; }, 0);
        return Math.ceil(larg / W) * (t * 1.2 + 22) + 14;
      }
      function altQ(q, d, W) { return linhasDe(q.question, d[0], W) * d[0] * 1.2 + (q.modelAnswers || []).reduce(function (a, r0) { return a + linhasDe(V.rPre + r0, d[1], W - (V.resp ? 30 : 0)) * d[1] * 1.3 + 8; }, 0) + altFrases(q, d[1], W) + V.qPad; }
      function grade(g) { return V.modo === 'grade' && g.length === 4; }
      var CX1 = 1640, CH = 1000;   /* a conversa usa a altura toda e para em x 1640 (o logo fica embaixo, à direita dela) */
      function cabe(g, d) {
        var H = CH;
        if (grade(g)) { var Wg = (CX1 - X0 - V.qGap) / 2 - V.qW; return Math.max(altQ(g[0], d, Wg), altQ(g[1], d, Wg)) + Math.max(altQ(g[2], d, Wg), altQ(g[3], d, Wg)) + 2 * (V.qTop || 0) + V.qGap <= H; }
        var W = CX1 - X0 - V.qW; return g.reduce(function (a, q) { return a + altQ(q, d, W); }, 0) + (g.length - 1) * V.qGap <= H;
      }
      function degrau(g) { for (var k = g.length > 3 ? 1 : 0; k < DEGRAUS.length; k++) if (cabe(g, DEGRAUS[k])) return k; return DEGRAUS.length - 1; }
      function cortar(conv0, tam) { var c = [], nS = Math.ceil(conv0.length / tam), k0 = 0; for (var t = 0; t < nS; t++) { var tm = Math.floor(conv0.length / nS) + (t < conv0.length % nS ? 1 : 0); c.push(conv0.slice(k0, k0 + tm)); k0 += tm; } return c; }
      function conversaV(conv0, n0) {
        if (!conv0.length) return n0;
        var cortes = cortar(conv0, 4), de3 = cortar(conv0, 3);
        if (cortes.some(function (g) { return g.length > 3 && degrau(g) > 3; }) && !de3.some(function (g) { return g.length < 3; })) cortes = de3;
        if (AP) cortes = cortar(conv0, 4);
        cortes.forEach(function (g) {
          if (AP) {
            novoV('conversa', conversaAP(g, n0, r.escuro ? alfa(p.fundo, 0.92) : 'rgba(255,255,255,.96)', frasesV));
            slides[slides.length - 1].ajuda = [].concat.apply([], g.map(function (q) { return q.ajuda || []; }));
            n0 += g.length; return;
          }
          var d = DEGRAUS[degrau(g)], gr = grade(g);
          var itens = g.map(function (q, j) {
            var txt = '<div style="font:' + V.qPeso + ' ' + d[0] + 'px/1.2 ' + BBv + '">' + esc(q.question) + '</div>' + (q.modelAnswers || []).map(function (r0) {
              return V.resp ? V.resp(r0, d[1]) : '<div style="font:' + V.rPeso + ' ' + d[1] + 'px/1.3 ' + BBv + ';color:' + C.mut + ';margin-top:8px">' + esc(V.rPre + r0) + '</div>'; }).join('') + frasesV(q, d[1]);
            return '<div data-e="' + (j + 1) + '" class="ft-off" style="min-width:0' + (gr ? '' : ';margin-bottom:' + V.qGap + 'px') + '">' + V.qItem(n0 + j + 1, j, txt, gr) + '</div>';
          }).join('');
          novoV('conversa', gr ? '<div style="position:absolute;left:' + X0 + 'px;right:' + (1920 - CX1) + 'px;top:40px;bottom:40px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:' + V.qGap + 'px">' + itens + '</div>'
            : '<div style="position:absolute;left:' + X0 + 'px;right:' + (1920 - CX1) + 'px;top:40px;bottom:40px;display:flex;flex-direction:column;justify-content:safe center">' + itens + (V.qFim || '') + '</div>');
          n0 += g.length;
        });
        return n0;
      }
      function enqueteV(EQ) {
        var ops = EQ.opcoes.slice(0, 4), larg = AP ? (ops.length === 4 ? 324 : 400) : ops.length === 4 ? 340 : 420;
        novoV('enquete', cab(es ? '¡Vota!' : 'Class vote!') + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (TOPO - 20) + 'px;font:' + V.qPeso + ' 52px/1.2 ' + BBv + '">' + esc(EQ.pergunta || '') + '</div>' +
          '<div style="position:absolute;left:' + (AP ? 56 : X0) + 'px;right:' + (AP ? 452 : X0) + 'px;top:370px;bottom:' + (1080 - Y1) + 'px;display:flex;gap:' + (AP ? 28 : 34) + 'px;justify-content:center;align-items:stretch">' +
          ops.map(function (o, i) { var u2 = o.img ? imgDe(o.img) : '', cl = V.cel(i);
            return '<button type="button" class="ft-op ft-voto" data-n="0" style="width:' + larg + 'px;border:0;background:transparent;border-radius:0;' + cl.css + 'margin:0;color:' + cl.cor + ';display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:12px;font-family:inherit;cursor:pointer">' +
              (u2 ? '<div style="position:relative;width:260px;height:260px;border-radius:50%;overflow:hidden;flex:none;box-shadow:0 0 0 3px ' + (cl.cor === C.txt ? C.acc : cl.cor) + '">' + imV(u2, 'inset:0;width:100%;height:100%') + '</div>' : '<div style="font:700 130px/1 ' + TTv + ';color:' + cl.cor + ';opacity:.85">' + 'ABCD'.charAt(i) + '</div>') +
              '<div style="font:600 42px/1.15 ' + BBv + ';text-align:center">' + esc(o.texto || '') + '</div>' +
              '<div style="width:100%;height:18px;background:rgba(127,127,127,.22);overflow:hidden;border-radius:9px"><div class="ft-voto-barra" style="height:100%;width:0;background:' + (cl.cor === C.txt ? C.acc : cl.cor) + ';transition:width .3s"></div></div>' +
              '<div class="ft-voto-n" style="font:700 64px/1 ' + TTv + '">0</div></button>'; }).join('') + '</div>');
        slides[slides.length - 1].ajuda = EQ.ajuda;
        slides[slides.length - 1].enquete = { pergunta: EQ.pergunta || '', opcoes: ops.map(function (o) { return o.texto || ''; }) };
      }
      function dinamicaV(DN) {
        var tD = tamLista(DN.passos, (AP ? 1310 : 1500) - 140, Y1 - TOPO - 20, 56);
        novoV('dinamica', cab(DN.titulo || (es ? 'Dinámica' : 'Group challenge'), DN.minutos ? DN.minutos + (es ? ' min para prepararse' : ' min to prepare') : '') +
          '<div style="position:absolute;left:' + X0 + 'px;right:' + (AP ? 470 : X0) + 'px;top:' + TOPO + 'px">' + lista(DN.passos, tD) + '</div>');
        slides[slides.length - 1].ajuda = DN.ajuda;
      }
      var CHVv = (L.chaveamento && (L.chaveamento.itens || []).length >= 4) ? L.chaveamento : null, chvF = false;
      var PTv = Array.isArray(L.conversaPartes) ? L.conversaPartes.filter(function (x) { return x && ((x.perguntas || []).length || x.enquete || x.dinamica || x.simulacao); }) : [];
      var depoisDoTeste = !!(L.teste && Array.isArray(L.teste.partes) && L.teste.partes.length);   /* no Level Check a conversa vem depois do placar */
      function partesV() {
      if (PTv.length) {
        var nC = 0;
        PTv.forEach(function (pt, pi) {
          divisorV(pt.titulo || '', (es ? 'Conversación en parejas · Parte ' : 'Pair work · Part ') + (pi + 1), fotoAula(), pi, 'fala');
          slides[slides.length - 1].tipo = 'parte';
          VSv.forEach(function (VT) { if (parteV(VT) === pi + 1) videoV(VT, false); });
          nC = conversaV(pt.perguntas || [], nC);
          if (pt.enquete && (pt.enquete.opcoes || []).length >= 2) enqueteV(pt.enquete);
          if (pt.simulacao) fazSimulacao(pt.simulacao);
          if (pt.dinamica && (pt.dinamica.passos || []).length) dinamicaV(pt.dinamica);
          if (CHVv && +CHVv.parte === pi + 1) { fazChave(CHVv); chvF = true; }
        });
      } else if ((L.conversation || []).length) { divisorV(rot.pw, nomeAula, fotoAula(), 0, 'fala'); conversaV(L.conversation, 0); }
      if (CHVv && !chvF) fazChave(CHVv);
      }
      /* 7b. o Report back: cada um conta à turma o que o par disse (os começos aparecem um por clique) */
      function reportV() {
      if (REPORT && (PTv.length || (L.conversation || []).length)) {
        var tR = tamLista(REPORT_F, 1500 - 140, Y1 - TOPO - 20, 64);
        novoV('dinamica', cab(REPORT_T, REPORT_K) + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + TOPO + 'px">' + lista(REPORT_F, tR) + '</div>');
        slides[slides.length - 1].report = true;
      }
      }
      if (!depoisDoTeste) { partesV(); reportV(); }
      /* 8. o Language Game: os mesmos tipos e os mesmos dados do jogo (o celular dos alunos não muda), na roupa do visual */
      var jogo = L.languageGame || [];
      if (jogo.length) {
        /* Level Check (Pedro 18/12/2026): o jogo vira um mini-teste em partes (Listening, Reading, Grammar), cada uma com o seu
           divisor e, se tiver, o texto de leitura; a numeração corre no teste inteiro e o último slide traz as faixas de pontos */
        var TST = L.teste && Array.isArray(L.teste.partes) && L.teste.partes.length ? L.teste : null, tituloJ = rot.jogo;
        var rotJ = function (gi) { return tituloJ + ' · ' + (gi + 1) + '/' + jogo.length; };
        if (!TST) divisorV(rot.jogo, nomeAula, posterDe('jogo') || '', 2, 'estrela');
        var verde = 'background:#2E9C7F;color:#fff;box-shadow:0 0 0 10px rgba(46,156,127,.2)';
        var fonte = function (g) { return g.source ? '<div style="position:absolute;left:' + X0 + 'px;bottom:40px;font:600 24px ' + BBv + ';color:' + C.mut + '">' + esc(g.source) + '</div>' : ''; };
        var explica = function (g, esq) { return g.explanation ? '<div data-e="1" class="ft-off" style="position:absolute;left:' + (esq || X0) + 'px;right:300px;bottom:44px;display:flex;align-items:center;gap:14px;font:600 36px/1.25 ' + BBv + '">' + svgI('lampada', 44, C.accT, 1.8) + '<span>' + esc(g.explanation) + '</span></div>' : ''; };
        var opBtn = function (o, i, fs, extra) { return '<button type="button" class="ft-op" data-op="' + i + '" style="' + V.op(i) + 'color:' + C.txt + ';font:600 ' + fs + 'px/1.15 ' + BBv + ';padding:28px 26px;cursor:pointer;' + (extra || '') + '"><span style="font-family:' + TTv + ';font-weight:700;color:' + C.accT + ';margin-right:14px">' + 'abcdef'[i] + ')</span>' + esc(o) + '</button>'; };
        var figura = function (g) { var u = figJogo(g); return '<div style="position:absolute;left:190px;top:' + TOPO + 'px;width:640px;height:640px;' + V.quadro + 'display:flex;align-items:center;justify-content:center;overflow:hidden">' +
          (/\/icones\/fluent\//.test(u) ? '<img alt="" src="' + esc(u) + '" style="width:480px;height:480px;object-fit:contain">' : imV(u, 'inset:0;width:100%;height:100%')) + '</div>'; };
        var umItem = function (g, gi) {
          var titJ = cab(rotJ(gi)), q = String(g.question || ''), ops = (g.options || []).map(function (x) { return String(x == null ? '' : x).trim(); });
          var perg = function (esq, dir, top, max) { return '<div style="position:absolute;left:' + esq + 'px;right:' + dir + 'px;top:' + top + 'px;font:700 ' + Math.min(max, q.length > 70 ? 58 : q.length > 40 ? 66 : 76) + 'px/1.2 ' + TTv + '">' + falas(q) + '</div>'; };
          if (g.type === 'order') {
            var emb = embaralha(ops.map(function (x, i) { return i; }), q + '|' + ops.join(' ')), tam = ops.join('').length + ops.length * 3, fsO = tam > 60 ? 44 : tam > 44 ? 50 : tam > 32 ? 56 : 62;
            novoV('jogo', titJ + perg(X0, X0, TOPO, 76) + '<div data-jogo2 style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:440px;display:flex;flex-direction:column;gap:34px;align-items:center">' +
              '<div style="display:flex;flex-wrap:wrap;gap:20px;justify-content:center">' + emb.map(function (i, k) { return '<span style="' + V.op(k) + 'color:' + C.txt + ';font:600 ' + fsO + 'px ' + BBv + ';padding:' + Math.round(fsO * .3) + 'px ' + Math.round(fsO * .5) + 'px">' + esc(ops[i]) + '</span>'; }).join('') + '</div>' +
              '<div data-e="1" class="ft-off" style="align-self:stretch;text-align:center;font:700 ' + Math.min(66, fsO + 4) + 'px/1.2 ' + TTv + ';padding:20px 40px;' + verde + '">' + esc(ops.join(' ')) + '</div></div>' + fonte(g));
            slides[slides.length - 1].jogo = { tipo: 'ordem', pergunta: q, opcoes: emb.map(function (i) { return ops[i]; }), certa: ops.slice() };
            return;
          }
          if (g.type === 'match') {
            var pares = ops.map(function (x) { var k = x.indexOf('='); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : null; }).filter(function (x) { return x && x[0] && x[1]; }).slice(0, 6);
            var ord = embaralha(pares.map(function (x, i) { return i; }), q + '|' + ops.join('|')), certa = pares.map(function (x, i) { return ord.indexOf(i); }), alt = pares.length > 4 ? 92 : 110, fs = pares.length > 4 ? 46 : 54;
            var linha = function (txt, extra, k) { return '<div style="' + V.op(k) + 'color:' + C.txt + ';height:' + (alt - 16) + 'px;display:flex;align-items:center;gap:20px;padding:0 26px;font:600 ' + fs + 'px ' + BBv + '">' + extra + '<span style="flex:1">' + esc(txt) + '</span></div>'; };
            var tag = function (t) { return '<b style="flex:none;font:700 ' + (fs + 4) + 'px ' + TTv + ';color:' + C.accT + ';min-width:44px">' + t + '</b>'; };
            novoV('jogo', titJ + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (TOPO - 30) + 'px;font:700 56px/1.2 ' + TTv + '">' + falas(q) + '</div>' +
              '<div data-jogo2 style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:330px;display:grid;grid-template-columns:1fr 1fr;column-gap:80px;row-gap:16px">' +
              pares.map(function (pr, i) { return linha(pr[0], tag(i + 1) + '<span data-e="1" class="ft-off" style="order:3;flex:none;' + verde + ';border-radius:14px;padding:4px 16px;font-size:' + (fs - 8) + 'px">→ ' + 'ABCDEF'.charAt(certa[i]) + '</span>', i) + linha(pares[ord[i]][1], tag('ABCDEF'.charAt(i)), i + 1); }).join('') + '</div>' + fonte(g));
            slides[slides.length - 1].jogo = { tipo: 'pares', pergunta: q, opcoes: pares.map(function (x) { return x[0]; }), direita: ord.map(function (i) { return pares[i][1]; }), certa: certa };
            return;
          }
          if (g.type === 'type_in') {
            var resp = ops.filter(Boolean), fig = figJogo(g);
            var esq = fig ? 930 : 420, dir = fig ? 200 : 420, top = fig ? 600 : 560;
            novoV('jogo', titJ + (fig ? figura(g) + perg(930, 200, TOPO + 20, 70) : perg(X0, X0, TOPO, 76)) +
              '<div data-jogo2 style="position:absolute;left:' + esq + 'px;right:' + dir + 'px;top:' + top + 'px;height:160px;' + V.op(0) + 'border-style:dashed;display:flex;align-items:center;justify-content:center">' + svgI('lapis', 70, C.mut, 1.6) + '</div>' +
              '<div data-e="1" class="ft-off" style="position:absolute;left:' + esq + 'px;right:' + dir + 'px;top:' + top + 'px;height:160px;display:flex;align-items:center;justify-content:center;text-align:center;font:700 ' + (String(resp[0] || '').length > 16 ? 56 : 70) + 'px/1.1 ' + TTv + ';' + verde + '">' + esc(resp[0] || '') + '</div>' + fonte(g));
            slides[slides.length - 1].jogo = { tipo: 'digitar', pergunta: q, opcoes: [], certa: resp.slice(0, 6) };
            return;
          }
          var maior = Math.max.apply(null, ops.map(function (x) { return x.length; }).concat([1]));
          if (figJogo(g) && g.type !== 'listen') {
            var fsF = maior > 24 ? 44 : maior > 16 ? 50 : 58;
            novoV('jogo', titJ + figura(g) + '<div style="position:absolute;left:930px;right:200px;top:' + TOPO + 'px;display:flex;flex-direction:column;gap:26px">' +
              '<div style="font:700 ' + (q.length > 60 ? 52 : q.length > 26 ? 60 : 72) + 'px/1.15 ' + TTv + '">' + falas(q) + '</div>' +
              '<div data-jogo="' + (+g.correctIndex || 0) + '" style="display:flex;flex-direction:column;gap:20px">' + ops.map(function (o, i) { return opBtn(o, i, fsF, 'text-align:left;padding:22px 30px'); }).join('') + '</div></div>' +
              '<div class="ft-msg" style="position:absolute;left:930px;right:300px;top:' + (ops.length > 3 ? 870 : 850) + 'px;text-align:center;font:700 52px ' + TTv + '"></div>' +
              '<span data-e="1" class="ft-off ft-revela" hidden></span>' + explica(g, 930));
            slides[slides.length - 1].jogo = { pergunta: q, opcoes: ops, certa: +g.correctIndex };
            return;
          }
          var ouve = g.type === 'listen' && g.audio, quatro = ops.length > 3, fsOp = maior > 22 ? 44 : maior > 14 ? 52 : 60;
          var faixa = V.faixaJogo && !ouve ? '<div style="position:absolute;left:0;right:0;top:0;height:' + (quatro ? 450 : 520) + 'px;background:' + V.faixaJogo + ';display:flex;flex-direction:column;justify-content:flex-end;padding:0 ' + X0 + 'px 44px;box-sizing:border-box;color:#fff">' +
            V.kick(rotJ(gi), '#ffffff') + '<div style="margin-top:18px;font:700 ' + (q.length > 90 ? 56 : q.length > 50 ? 64 : 76) + 'px/1.16 ' + BBv + '">' + falas(q) + '</div></div>' : '';
          novoV('jogo', faixa ? faixa + '<div data-jogo="' + (+g.correctIndex || 0) + '" style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (quatro ? 520 : 600) + 'px;' + (quatro ? 'display:grid;grid-template-columns:1fr 1fr' : 'display:flex') + ';gap:' + (quatro ? 26 : 36) + 'px">' +
            ops.map(function (o, i) { return opBtn(o, i, fsOp, 'flex:1;margin:0'); }).join('') + '</div>' +
            '<div class="ft-msg" style="position:absolute;left:' + X0 + 'px;right:300px;top:' + (quatro ? 870 : 820) + 'px;text-align:center;font:700 52px ' + TTv + '"></div>' +
            '<span data-e="1" class="ft-off ft-revela" hidden></span>' + explica(g) + (g.explanation ? '' : fonte(g)) :
            titJ + (ouve ? '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + TOPO + 'px;display:flex;align-items:center;gap:44px">' +
              '<button type="button" class="ft-ouvir" data-ouvir="' + esc(g.audio) + '" style="flex:none;width:180px;height:180px;border-radius:50%;border:3px solid ' + C.accT + ';background:transparent;cursor:pointer;display:flex;align-items:center;justify-content:center">' + svgI('som', 96, C.accT, 1.6) + '</button>' +
              '<div style="font:700 ' + (q.length > 50 ? 60 : 72) + 'px/1.2 ' + TTv + '">' + falas(q) + '</div></div>' +
              '<div data-e="1" class="ft-off" style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:450px;font:italic 500 46px/1.25 ' + BBv + ';color:' + C.mut + '">“' + esc(g.audio) + '”</div>'
            : perg(X0, X0, TOPO, 80)) +
            '<div data-jogo="' + (+g.correctIndex || 0) + '" style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (quatro ? 500 : 580) + 'px;' + (quatro ? 'display:grid;grid-template-columns:1fr 1fr' : 'display:flex') + ';gap:' + (quatro ? 26 : 36) + 'px">' +
            ops.map(function (o, i) { return opBtn(o, i, fsOp, 'flex:1;margin:0'); }).join('') + '</div>' +
            '<div class="ft-msg" style="position:absolute;left:' + X0 + 'px;right:300px;top:' + (quatro ? 860 : 820) + 'px;text-align:center;font:700 52px ' + TTv + '"></div>' +
            '<span data-e="1" class="ft-off ft-revela" hidden></span>' + explica(g) + (g.explanation ? '' : fonte(g)));
          slides[slides.length - 1].jogo = { pergunta: q, opcoes: ops, certa: +g.correctIndex };
          if (ouve) slides[slides.length - 1].jogo.ouvir = String(g.audio);
        };
        /* O LEVEL CHECK NO CELULAR (Pedro, 18/12/2026): no teste a resposta NÃO aparece a cada questão (a turma veria a
           certa antes de responder a próxima). A questão fica sem o clique de revelar, as opções da TV não respondem ao
           toque, e o jogo leva lc = { p: a parte, pt: o nome dela } (o Hub calcula o clique de revelar: o do gabarito).
           A revelação é o slide de gabarito, uma parte por clique, antes das faixas de pontuação. */
        var itemDoTeste = function (pi, nome, gi) {
          var sl = slides[slides.length - 1]; if (!sl || !sl.jogo) return;
          [].forEach.call(sl.el.querySelectorAll('[data-e]'), function (x) { x.remove(); });
          sl.etapas = 0;
          var ops = sl.el.querySelector('[data-jogo]'); if (ops) ops.style.pointerEvents = 'none';
          sl.jogo.lc = { p: pi, pt: nome };
          if (gi === 0) { sl.jogo.lc.f = (TST.faixas || []).filter(function (f) { return f && f.nivel; }); if (TST.livro && TST.livro.nome) sl.jogo.lc.ti = String(TST.livro.nome); }
        };
        if (!TST) jogo.forEach(umItem);
        else {
          var gi0 = 0;
          if (TST.comoFunciona && TST.comoFunciona.length) {
            var tC = tamLista(TST.comoFunciona, 1500 - 140, Y1 - TOPO - 20, 60);
            novoV('dinamica', cab(TST.titulo || 'Level Check', TST.kick || '') + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + TOPO + 'px">' + lista(TST.comoFunciona, tC) + '</div>');
          }
          TST.partes.forEach(function (pt, pi) {
            var n = Math.max(0, +pt.n || 0), itens = jogo.slice(gi0, gi0 + n);
            divisorV(pt.titulo || '', (TST.titulo || 'Level Check') + ' · Part ' + (pi + 1) + (n ? ' · ' + n + (n > 1 ? ' questions' : ' question') : ''), posterDe('jogo') || fotoAula(), pi, 'estrela');
            if (pt.instrucao) { var tI = tamLista([pt.instrucao], 1500 - 140, Y1 - TOPO - 20, 64); novoV('dinamica', cab(pt.titulo || '') + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + TOPO + 'px">' + lista([pt.instrucao], tI) + '</div>'); }
            (pt.textos || (pt.texto ? [pt.texto] : [])).forEach(function (tx) {
              var t0 = typeof tx === 'string' ? { corpo: tx } : tx, c0 = String(t0.corpo || ''), fsT = c0.length > 620 ? 38 : c0.length > 460 ? 42 : c0.length > 320 ? 48 : 54;
              novoV('leitura', cab(t0.titulo || pt.titulo || 'Reading', t0.kick || '') + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + TOPO + 'px;bottom:' + (1080 - Y1) + 'px;' + V.quadro + 'padding:44px 56px;box-sizing:border-box;overflow:hidden;color:' + C.txt + ';font:500 ' + fsT + 'px/1.45 ' + BBv + '">' +
                esc(c0).replace(/\n/g, '<br>') + '</div>');
            });
            tituloJ = pt.titulo || rot.jogo;
            itens.forEach(function (g, k) { umItem(g, gi0 + k); itemDoTeste(pi, pt.titulo || '', gi0 + k); });
            gi0 += n;
          });
          jogo.slice(gi0).forEach(function (g, k) { umItem(g, gi0 + k); itemDoTeste(TST.partes.length - 1, TST.partes[TST.partes.length - 1].titulo || '', gi0 + k); });
          /* o GABARITO: uma coluna por parte, que aparece no clique dela (e revela as questões daquela parte nos celulares) */
          var gi1 = 0, colG = TST.partes.map(function (pt) { var n = Math.max(0, +pt.n || 0), l = jogo.slice(gi1, gi1 + n).map(function (g, k) { return { i: gi1 + k + 1, g: g }; }); gi1 += n; return { pt: pt, l: l }; });
          var maxL = Math.max.apply(null, colG.map(function (c) { return c.l.length; }).concat([1])), altL = Math.min(100, Math.floor((Y1 - TOPO - 90) / maxL));
          novoV('gabarito', cab(TST.gabTitulo || 'Answers', (TST.titulo || 'Level Check') + ' · ' + 'Check your score') + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (TOPO - 10) + 'px;display:grid;grid-template-columns:repeat(' + colG.length + ',minmax(0,1fr));gap:34px">' +
            colG.map(function (c, ci) { var cl = V.cel(ci);
              return '<div style="' + cl.css + 'color:' + cl.cor + ';padding:20px 24px;display:flex;flex-direction:column">' +
                '<div style="font:800 46px/1 ' + TTv + ';margin-bottom:14px">' + esc(c.pt.titulo || '') + '</div>' +
                '<div data-e="' + (ci + 1) + '" class="ft-off">' + c.l.map(function (x) {
                  var k = +x.g.correctIndex || 0, txt = String((x.g.options || [])[k] == null ? '' : x.g.options[k]);
                  return '<div style="display:flex;align-items:center;gap:16px;height:' + altL + 'px;font:600 ' + Math.min(42, altL - 28) + 'px/1.1 ' + BBv + ';white-space:nowrap;overflow:hidden">' +
                    '<b style="flex:none;width:52px;font:800 ' + Math.min(46, altL - 24) + 'px ' + TTv + ';color:' + C.accT + '">' + x.i + '</b>' +
                    '<span style="flex:none;font-weight:800">' + 'abcdef'.charAt(k) + ')</span><span style="overflow:hidden;text-overflow:ellipsis;color:' + cl.tc + '">' + esc(txt) + '</span></div>'; }).join('') + '</div></div>'; }).join('') + '</div>');
          slides[slides.length - 1].gabarito = colG.length;
          var FX = (TST.faixas || []).filter(function (f) { return f && f.nivel; });
          if (FX.length) {
            divisorV(TST.fimTitulo || "What's your level?", TST.titulo || 'Level Check', posterDe('fechamento') || fotoAula(), 1, 'estrela');
            novoV('faixas', cab(TST.fimTitulo || "What's your level?", 'Score: ___ / ' + jogo.length) + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + (TOPO + 10) + 'px;display:flex;flex-direction:column;gap:22px">' +
              FX.map(function (f, i) { var cl = V.cel(i);
                return '<div data-e="' + (i + 1) + '" class="ft-off" style="' + cl.css + 'color:' + cl.cor + ';display:flex;align-items:center;gap:36px;padding:20px 34px">' +
                  '<div style="flex:none;width:210px;font:800 52px/1 ' + TTv + ';color:' + C.accT + '">' + esc(f.pontos || '') + '</div>' +
                  '<div style="flex:none;width:300px;font:800 50px/1.05 ' + TTv + '">' + esc(f.nivel) + '</div>' +
                  '<div style="flex:1;font:500 36px/1.25 ' + BBv + ';color:' + cl.tc + '">' + esc(f.texto || '') + '</div></div>'; }).join('') + '</div>');
          }
        }
      }
      if (depoisDoTeste) { partesV(); reportV(); }
      /* 9. revisão: o português primeiro, o inglês no clique */
      if (voc.length && !L.semRevisao) {
        var longaR = voc.some(function (v) { return String(v.word).length > 14 || String(v.translation).length > 16; }), colsR = longaR || voc.length <= 6 ? 3 : 4;
        var filR = Math.ceil(voc.length / colsR), altR = Math.min(190, Math.floor((Y1 - TOPO - (filR - 1) * 28) / filR)), largR = (X1 - X0) / colsR - 70;
        var tR = function (t, max) { var m = Math.max.apply(null, String(t).split(/\s+/).map(function (x) { return x.length; })); return Math.max(28, Math.min(max, Math.floor(largR / (.62 * m)))); };
        novoV('revisao', cab(rot.rev) + '<div style="position:absolute;left:' + X0 + 'px;right:' + X0 + 'px;top:' + TOPO + 'px;display:grid;grid-template-columns:repeat(' + colsR + ',minmax(0,1fr));grid-auto-rows:' + altR + 'px;gap:' + V.gap + '">' + voc.map(function (v, i) {
          var cl = V.cel(i);
          return '<div data-carta="' + (i + 1) + '" style="cursor:pointer;' + cl.css + 'color:' + cl.cor + '"><div style="font:' + cl.ti + '500 ' + tR(v.translation, 40) + 'px/1.15 ' + BBv + ';color:' + cl.tc + (cl.op ? ';opacity:' + cl.op : '') + '">' + esc(v.translation) + '</div>' +
            '<div data-e="' + (i + 1) + '" class="ft-trad ft-off" style="font:700 ' + tR(v.word, CENAS && String(v.word).length > 15 ? 40 : 52) + 'px/1.1 ' + TTv + ';margin-top:8px;' + (V.maiusc ? 'text-transform:uppercase;' : '') + '">' + esc(v.word) + '</div></div>'; }).join('') + '</div>');
      }
      /* 10. avaliação e fechamento */
      if ((L.evaluation || []).length) {
        var qs = L.evaluation.map(function (q) { return String(q.question || ''); }), cnA = CENAS && imgDe(CENAS.avaliacao), lgA = cnA ? 900 : 1500, tA = tamLista(qs, lgA - 140, Y1 - TOPO - 20, 60);
        novoV('avaliacao', cab(rot.av) + '<div style="position:absolute;left:' + X0 + 'px;' + (cnA ? 'width:' + lgA : 'right:' + X0) + 'px;top:' + TOPO + 'px">' + lista(qs, tA) + '</div>', cnA ? fundoCena(cnA) : null);
        slides[slides.length - 1].aval = qs;
      }
      var fFim = posterDe('fechamento') || (pool.length ? pool[(pool.length > 2 ? 2 : 0)] : '');
      var cnF = CENAS && imgDe(CENAS.fechamento);
      novoV('fechamento', (cnF ? tituloCena(nomeAula, rot.fim) : V.divisor({ tit: rot.fim, kick: nomeAula, foto: fFim, k: 3, ico: 'coracao' })) +
        (L.creditos ? '<div style="position:absolute;left:' + X0 + 'px;right:300px;bottom:30px;font:400 20px/1.35 ' + BBv + ';color:' + C.mut + '"><span style="background:' + V.p.fundo + ';padding:4px 10px;opacity:.92">' + (es ? 'Imágenes: ' : 'Images: ') + esc(String(L.creditos).slice(0, 400)) + '</span></div>' : ''), cnF ? fundoCena(cnF) : null);
      poePalavras();
      slides.forEach(function (s) { s.es = es; ligar(s); });
      poeSelo(slides, SELO, true);
      poeLogo(slides, base, LOGO_VIS);
      if (tedLogo) slides.forEach(function (s0) {
        if (s0.tipo === 'capa') return;
        var t0 = document.createElement('div'); t0.className = 'ft-ted';
        t0.style.cssText = 'position:absolute;right:34px;top:30px;z-index:8;pointer-events:none;background:#0B0B0B;padding:8px 12px;border-radius:10px';
        t0.innerHTML = '<img alt="TED" src="' + esc(tedLogo) + '" style="display:block;width:110px;height:auto">';
        s0.el.appendChild(t0);
      });
      return { slides: slides, receita: r };
    }
    if (V) return montaV();


    /* 1. capa */
    var PA = L.pais || {};
    var vCapa = function () {
      var ic = vida.f.icone ? '<img alt="" src="' + vUrl(vida.f.icone) + '" style="position:absolute;left:1160px;top:250px;width:560px">' : '';
      return '<img alt="EVERYDAY LIFE" src="' + vida.img + 'logo.png" style="position:absolute;left:90px;top:60px;width:560px">' +
        '<img alt="" src="' + vida.img + 'selo.jpg" style="position:absolute;left:140px;top:560px;width:330px;height:330px;border-radius:50%;border:22px solid #e11d2a;box-sizing:content-box">' +
        '<div style="position:absolute;left:560px;top:640px;width:560px;color:#002060;text-align:center"><div style="font:800 64px/1.15 \'' + B + '\'">' + esc(L.coverTitle || '') + '</div>' +
        '<div style="font:800 56px/1.2 \'' + B + '\';margin-top:14px">' + esc(String(L.coverLevel || '').toUpperCase()) + '</div></div>' +
        (ic || (vida.f.capa ? '<div style="position:absolute;right:0;top:0;bottom:0;width:780px;background:url(&quot;' + esc(vUrl(vida.f.capa)) + '&quot;) center/cover no-repeat"></div>' : '')) +
        '<div style="position:absolute;left:0;right:0;bottom:0;height:40px;background:' + vida.c1 + '"></div>';
    };
    if (vida) novo('capa', vCapa(), true);
    else if (cp) novo('capa', cpPainel((PA.bandeira ? '<img alt="" src="' + cpUrl(PA.bandeira) + '" style="width:210px;border-radius:12px;box-shadow:0 8px 22px rgba(0,0,0,.25);margin-bottom:46px;align-self:flex-start">' : '') +
      '<div style="font:800 40px/1 \'' + B + '\';letter-spacing:.14em;color:' + cp.cor + '">COUNTRIES' + (PA.num ? ' #' + String(PA.num).padStart(2, '0') : '') + '</div>' +
      '<div style="font:900 ' + (String(PA.nome || '').length > 11 ? 112 : 150) + 'px/1 \'' + T + '\';margin:20px 0 40px">' + esc(PA.nome || L.coverTitle || '') + '</div>' +
      '<div>' + (L.coverLevel ? chip(String(L.coverLevel).toUpperCase(), cp.cor, '#ffffff') : '') + '</div>' +
      '<img alt="FISK" src="' + base + 'assets/fisk-marca.png" style="position:absolute;left:80px;bottom:60px;height:84px">') + cpPino(PA.capaLocal), true, PA.capa);
    else if (pele) novo('capa', '<img alt="BUDDY TALKS" src="' + pele.img + 'logo.png" style="position:absolute;left:150px;top:110px;width:620px">' +
      '<div style="position:absolute;left:150px;top:470px;width:900px">' +
      (L.topic ? '<div style="font:800 64px/1.1 \'' + T + '\';color:#38bdf8">' + esc(L.topic) + '</div>' : '') +
      '<div style="font:800 104px/1.05 \'' + T + '\';margin:22px 0 30px;color:#fff">' + esc(String(L.coverTitle || '').replace(/^Buddy Talks\s*·\s*/i, '')) + '</div>' +
      (L.coverLevel ? chip(String(L.coverLevel).toUpperCase(), '#38bdf8', '#0b0b0b') : '') + '</div>' +
      '<img alt="" src="' + pele.img + 'urso.png" style="position:absolute;right:20px;bottom:0;height:900px">', true);   /* a marca branca do canto saiu (05/12/2026): o balão da FISK entra em cima, à direita */
    else novo('capa', '<div style="position:absolute;left:200px;top:220px;width:900px">' + chip(es ? 'CONVERSACIÓN' : 'CONVERSATION', p.dest, sobreDest) +
      '<div style="font:800 132px/1.04 \'' + T + '\';margin:36px 0 34px;color:' + p.prim + '">' + esc(L.coverTitle || L.topic || '') + '</div>' +
      (L.coverLevel ? chip(String(L.coverLevel).toUpperCase(), p.prim, sobrePrim) : '') + (L.perfil ? chip(L.perfil, p.sec, legivel('#111827', p.sec, '#ffffff')) : '') + '</div>' +
      (posterDe('capa') ? '' : '<img alt="" src="' + ico(base, r.heroi) + '" onerror="this.remove()" style="position:absolute;right:170px;top:290px;width:480px;filter:drop-shadow(0 30px 40px rgba(0,0,0,.28))">'), true);   /* o balão da FISK que ficava embaixo à esquerda saiu: o logo oficial agora está no canto de todo slide */
    /* 2. objetivos, um por clique (na pele das Buddy Talks, antes deles o Material Needed, como no PowerPoint) */
    if (vida) {
      novo('material', '<div style="position:absolute;left:0;top:120px;width:1280px;height:130px;background:' + vida.c1 + ';display:flex;align-items:center;justify-content:center;font:800 76px \'' + B + '\'">MATERIAL NEEDED</div>' +
        '<div style="position:absolute;left:90px;top:330px;width:1100px;font:600 54px/1.4 \'' + B + '\'">' + (L.material || ['PowerPoint activity']).map(function (m, i) { return '<div>' + (i + 1) + '. ' + esc(m) + '</div>'; }).join('') +
        '<div style="margin-top:50px;font-size:64px;font-weight:800"><span style="color:#f97316">LENGTH</span> : ' + esc(String(L.duracao || '20 minutes').toUpperCase()) + '</div></div>' + vPainel(vFoto('material')));
      if ((L.objectives || []).length) novo('objetivos', '<div style="position:absolute;left:90px;top:110px;font:900 96px \'' + B + '\'">OBJECTIVES</div><div style="position:absolute;left:90px;top:290px;width:1120px">' + L.objectives.map(function (o, i) {
        return '<div data-e="' + (i + 1) + '" class="ft-off" style="font:600 62px/1.3 \'' + B + '\';margin-bottom:30px">' + (i + 1) + '. ' + esc(o) + '</div>'; }).join('') + '</div>' + vPainel(vFoto('objetivos')));
    } else if (pele) {
      if ((L.material || []).length) novo('material', h2('Material needed') + '<div style="position:absolute;left:120px;right:820px;top:250px;color:#fff;font:600 60px/1.35 \'' + B + '\'">' +
        L.material.map(function (m, i) { return '<div style="margin-bottom:18px">' + (i + 1) + '. ' + esc(m) + '</div>'; }).join('') +
        (L.duracao ? '<div style="margin-top:60px;color:#38bdf8;font-weight:800">LENGTH: <span style="color:#fff">' + esc(L.duracao) + '</span></div>' : '') + '</div>');
      if ((L.objectives || []).length) novo('objetivos', h2('Objective of the activity') + '<div style="position:absolute;left:120px;right:820px;top:270px">' + L.objectives.map(function (o, i) {
        return '<div data-e="' + (i + 1) + '" class="ft-off" style="font:600 68px/1.25 \'' + B + '\';color:#fff;margin-bottom:34px">' + (i + 1) + '. ' + esc(o) + '</div>'; }).join('') + '</div>');
    } else if ((L.objectives || []).length) novo('objetivos', h2(rot.obj) + '<div style="position:absolute;left:250px;right:250px;top:270px">' + L.objectives.map(function (o, i) {
      return '<div data-e="' + (i + 1) + '" class="ft-off" style="display:flex;gap:28px;align-items:center;margin-bottom:' + (MAD ? '30px;padding:14px 24px;' + PAP : '46px') + '"><span style="flex:none;width:90px;height:90px;border-radius:28px;background:' + p.dest + ';color:' + sobreDest + ';font:800 54px \'' + T + '\';display:flex;align-items:center;justify-content:center">' + (i + 1) + '</span><span style="font-size:64px;font-weight:800;line-height:1.2">' + esc(o) + '</span></div>'; }).join('') + '</div>');
    /* 3. abertura do capítulo e vocabulário (a tradução num clique separado, palavra por palavra) */
    var divisor = function (t, n, sub) {
      if (pele) return null;   /* o PowerPoint das Buddy Talks não tem slide de abertura de seção */
      if (vida) {
        var tImg = t === rot.iw ? 'iw.png' : t === rot.pw ? 'conv.png' : '', chave = t === rot.iw ? 'iw' : t === rot.pw ? 'conv' : 'jogo';
        return novo('divisor', '<div style="position:absolute;left:0;top:38px;bottom:38px;width:1280px;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
          (tImg ? '<img alt="' + esc(t) + '" src="' + vida.img + tImg + '" style="width:' + (tImg === 'conv.png' ? 1000 : 720) + 'px">'
            : '<div style="font:500 110px/1 \'' + B + '\';color:#1d6fd1">LANGUAGE</div><div style="font:500 230px/1 \'' + B + '\';color:#1d6fd1">GAME</div>' +
              '<div style="font:600 52px/1.3 \'' + B + '\';margin-top:26px;text-align:center">' + esc(sub || 'Choose the correct alternative.') + '</div>') + '</div>' + vPainel(vFoto(chave)));
      }
      if (cp) { var fdv = cpFotoDe(n + 1);
        return novo('divisor', cpPainel('<div style="font:900 ' + Math.min(116, Math.floor(640 / (0.78 * Math.max.apply(null, String(t).split(/\s+/).map(function (w) { return w.length; }))))) + 'px/1.05 \'' + T + '\';text-align:center;text-transform:uppercase">' + esc(t) + '</div>' +
          (sub ? '<div style="font:800 40px/1.3 \'' + B + '\';margin-top:30px;text-align:center;color:' + cp.cor + '">' + esc(sub) + '</div>' : ''), 820, 'align-items:center') + cpPino(fdv && fdv.local), false, fdv && fdv.img); }
      return novo('divisor', '<div style="position:absolute;inset:0;' + (pele ? 'right:760px;left:80px;' : '') + 'display:flex;align-items:center;justify-content:center;flex-direction:column;gap:30px">' + (pele ? '' : '<img alt="" src="' + ico(base, r.icones[n % r.icones.length]) + '" onerror="this.remove()" style="width:260px">') + '<div style="font:800 ' + (pele ? 124 : 150) + 'px/1.05 \'' + T + '\';color:' + p.prim + ';text-align:center">' + esc(t) + '</div></div>'); };
    /* COUNTRIES: a introdução, o aquecimento, o quadro do país e as fotos vêm ANTES das palavras, como no original */
    if (cp) {
      divisor(rot.intro, 0, L.introSub || '');
      if (L.introText) novo('introducao', cpPainel('<div style="font:700 ' + (String(L.introText).length > 260 ? 52 : 62) + 'px/1.4 \'' + B + '\';text-align:center">' + esc(L.introText).replace(/\n\n/g, '<br><br>') + '</div>', 1000) + cpPino(cpFotoDe(1) && cpFotoDe(1).local), false, cpFotoDe(1) && cpFotoDe(1).img);
      fazConversa(L.warmup || [], null);
      if (PA.fatos && PA.fatos.length) novo('fatos', cpPainel('<div style="font:700 ' + (String(PA.texto || '').length > 230 ? 46 : 54) + 'px/1.4 \'' + B + '\'">' + esc(PA.texto || '').replace(/\n/g, '<br><br>') + '</div>', 1000) +
        '<div style="position:absolute;right:90px;top:0;bottom:0;margin:auto 0;height:fit-content;width:640px;background:#fff;color:' + CP_AZUL + ';border-radius:28px;padding:40px 46px;border:6px solid ' + cp.cor + ';box-shadow:0 14px 40px rgba(0,0,0,.35)">' +
        (PA.mapa ? '<img alt="" src="' + cpUrl(PA.mapa) + '" style="display:block;max-width:100%;max-height:300px;margin:0 auto 26px;border-radius:12px">' : '') +
        '<div style="font:900 40px/1.2 \'' + T + '\';margin-bottom:18px;color:' + cp.cor + '">' + esc(PA.oficial || PA.nome || '') + '</div>' +
        PA.fatos.map(function (f) { return '<div style="font:700 36px/1.35 \'' + B + '\';margin-top:8px"><b style="font-weight:900">' + esc(f[0]) + ':</b> ' + esc(f[1]) + '</div>'; }).join('') + '</div>', false, cpFotoDe(0) && cpFotoDe(0).img);
      (L.fotos || []).forEach(function (f, fi) {
        if (!f.img || f.fundo) return;   /* fundo: a foto só veste os outros slides */
        novo('foto', (f.texto ? cpPainel('<div style="font:700 ' + (String(f.texto).length > 200 ? 46 : 56) + 'px/1.4 \'' + B + '\';text-align:center">' + esc(f.texto).replace(/\n/g, '<br><br>') + '</div>', 820) : '') +
          (f.titulo ? '<div style="position:absolute;left:' + (f.texto ? 880 : 60) + 'px;top:50px;background:' + cp.cor + ';color:#fff;border-radius:18px;padding:14px 34px;font:900 56px \'' + T + '\';text-transform:uppercase;box-shadow:0 8px 24px rgba(0,0,0,.3)">' + esc(f.titulo) + '</div>' : '') + cpPino(f.local), false, f.img);
      });
    }
    var voc = L.vocabulary || [];
    /* O APOIO AO ALUNO (Pedro, 15/12/2026, depois da consultoria: "eu preciso que o aluno fale, com o apoio na tela"). Só liga
       com L.apoio = { palavras: 'aberto' | 'fechado' | false, som: true }, atividade por atividade:
       - o CARTÃO DE PALAVRAS flutua à direita no Pair Work (sem tradução; o toque na palavra toca o som; a setinha recolhe);
       - o 🔊 em cada pergunta toca só a pergunta, nunca os modelos de resposta;
       - question.imagem ("#id", data:image ou https; lista de 2 quando a pergunta compara) mostra a foto da pergunta;
       - vocabulary[].imagem: 4 palavras por slide, com a foto ao lado (a tradução continua num clique separado). */
    function somP(txt, tam, estilo) {
      return '<button type="button" class="ft-ouvir" data-ouvir="' + esc(txt) + '" title="' + (es ? 'Escuchar' : 'Listen') + '" style="flex:none;width:' + tam + 'px;height:' + tam + 'px;border-radius:50%;border:0;cursor:pointer;background:' + p.prim + ';color:' + sobrePrim + ';display:flex;align-items:center;justify-content:center;padding:0;' + (estilo || '') + '">' +
        '<svg viewBox="0 0 24 24" width="' + Math.round(tam * .56) + '" height="' + Math.round(tam * .56) + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="pointer-events:none"><path d="M11 5 6 9H2v6h4l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg></button>';
    }
    /* as perguntas com o apoio, nos três desenhos (tema, visuais e Buddy Talks); frases = quem desenha os começos de frase */
    function conversaAP(grupo, n0, fundoCard, frases) {
      var altC = Math.floor((996 - 14 * (grupo.length - 1)) / grupo.length), temCartao = AP.palavras !== false;
      var util = function (q) { var nf = fotosQ(q).length; return (temCartao ? 1412 : 1644) - 180 - (nf ? (nf > 1 ? 404 : 300) : 0); };
      var conta = function (q, tq, tr) { return Math.ceil(String(q.question).length * tq * .49 / util(q)) * tq * 1.15 + (q.modelAnswers || []).reduce(function (a, x) { return a + Math.ceil(String(x).length * tr * .49 / (util(q) - 30)) * tr * 1.2 + 4; }, 0) + 40; };
      /* a letra desce só se a pergunta com os modelos não couber na altura do cartão */
      var tams = grupo.map(function (q) { var t = [50, 38]; while (conta(q, t[0], t[1]) > altC && t[0] > 44) { t[0] -= 2; t[1] -= 1; } return t; });
      /* os começos de frase em etiquetas também ocupam linhas: se o grupo todo passar da altura do slide, todas descem juntas */
      var etiq = function (q, tr) { var fs = (q.starters || []).filter(Boolean).slice(0, 3), x = 0, l = 1; if (temFollow(q)) fs = fs.concat(['💬 ' + FOLLOW]); if (!fs.length) return 0;
        fs.forEach(function (f) { var w = String(f).length * tr * .42 + 60; if (x && x + w > util(q)) { l++; x = 0; } x += w; }); return l * (tr * .96 + 28) + 8; };
      var temEt = grupo.some(function (q) { return etiq(q, 38) > 0; });
      var soma = function () { return grupo.reduce(function (a, q, j) { return a + Math.max(Math.min(altC, 200), conta(q, tams[j][0], tams[j][1]) + etiq(q, tams[j][1])); }, 14 * (grupo.length - 1)); };
      while (temEt && soma() > 996 && tams.some(function (t) { return t[0] > 36; })) { var mx = Math.max.apply(null, tams.map(function (t) { return t[0]; })); tams.forEach(function (t) { if (t[0] === mx) { t[0] -= 1; t[1] = Math.max(28, t[1] - 1); } }); }
      return '<div style="position:absolute;left:56px;right:' + (temCartao ? 452 : 220) + 'px;top:48px;bottom:36px;display:flex;flex-direction:column;justify-content:center;gap:14px">' + grupo.map(function (q, j) {
            var fs = fotosQ(q), ms = (q.modelAnswers || []), tq = tams[j][0], tr = tams[j][1];
            return '<div data-e="' + (j + 1) + '" class="ft-off" style="display:flex;gap:22px;align-items:stretch;min-height:' + Math.min(altC, 200) + 'px;background:' + fundoCard + ';border-radius:28px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.10)' + (r.escuro ? ';border:2px solid rgba(255,255,255,.10)' : '') + '">' +
              '<div style="flex:none;width:84px;margin:16px 0 14px 20px;display:flex;flex-direction:column;align-items:center;gap:12px"><span style="width:76px;height:76px;border-radius:24px;background:' + p.dest + ';color:' + sobreDest + ';font:800 46px \'' + T + '\';display:flex;align-items:center;justify-content:center">' + (n0 + j + 1) + '</span>' + (AP.som === false ? '' : somP(q.question, 64)) + '</div>' +
              '<div style="flex:1;min-width:0;padding:14px 18px 14px 0;align-self:center"><div style="font-size:' + tq + 'px;font-weight:800;line-height:1.15">' + esc(q.question) + '</div>' +
              (ms.length ? '<ul style="list-style:none;margin:8px 0 0;padding:0;font-size:' + tr + 'px;font-weight:600;line-height:1.2">' + ms.map(function (x) { return '<li style="display:flex;gap:14px;margin-top:4px"><span style="color:' + p.dest + ';flex:none">•</span><span style="opacity:.85">' + esc(x) + '</span></li>'; }).join('') + '</ul>' : '') + frases(q, tr, p.dest) + '</div>' +
              (fs.length ? '<div style="flex:none;width:' + (fs.length > 1 ? 404 : 300) + 'px;display:flex;gap:4px">' + fs.map(function (u, k) { return '<div style="flex:1;background:url(&quot;' + esc(u) + '&quot;) ' + (q.fundo ? 'bottom/100% auto no-repeat,linear-gradient(90deg,' + (function (c) { return esc(c[0]) + ' 50%,' + esc(c[1] || c[0]) + ' 50%)'; })(String([].concat(q.fundo)[k] || '#fff').split('|')) : esc([].concat(q.foco || 'center')[k] || 'center') + '/cover no-repeat') + '"></div>'; }).join('') + '</div>' : '') + '</div>'; }).join('') + '</div>';
    }
    function vocabAP(lote, dir) {
      /* as 9 palavras das Buddy Talks, num slide só, em três fileiras de três (o quadrado de 9), com a cena menor */
      if (lote.length === 9) return '<div style="position:absolute;left:130px;right:' + dir + 'px;top:215px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px">' + lote.map(function (v, i) {
          var u = imgDe(v.imagem), maior = Math.max.apply(null, String(v.word).split(/\s+/).map(function (x) { return x.length; }));
          return '<div data-carta="' + (i + 1) + '" style="position:relative;display:flex;height:250px;background:' + cartao + ';border-radius:26px;border:4px solid ' + p.sec + ';overflow:hidden;cursor:pointer">' +
            (u ? '<div style="flex:none;width:228px;background:url(&quot;' + esc(u) + '&quot;) ' + esc(v.foco || 'center') + '/cover no-repeat"></div>' : '') +
            '<div style="flex:1;min-width:0;padding:44px 10px 0 18px;display:flex;align-items:center"><div style="font:800 ' + Math.max(32, Math.min(54, Math.floor(236 / (.66 * maior)))) + 'px/1.1 \'' + T + '\';color:' + p.prim + '">' + esc(v.word) + '</div></div>' +
            somP(v.word, 60, 'position:absolute;right:12px;top:12px;') + '</div>'; }).join('') + '</div>';
      return '<div style="position:absolute;left:130px;right:' + dir + 'px;top:215px;display:grid;grid-template-columns:1fr 1fr;gap:28px">' + lote.map(function (v, i) {
          var u = imgDe(v.imagem), maior = Math.max.apply(null, String(v.word).split(/\s+/).map(function (x) { return x.length; }));
          return '<div data-carta="' + (i + 1) + '" style="position:relative;display:flex;height:378px;background:' + cartao + ';border-radius:30px;border:4px solid ' + p.sec + ';overflow:hidden;cursor:pointer">' +
            (u ? '<div style="flex:none;width:370px;background:url(&quot;' + esc(u) + '&quot;) ' + esc(v.foco || 'center') + '/cover no-repeat"></div>' : '') +
            '<div style="flex:1;min-width:0;padding:30px 26px;display:flex;flex-direction:column;justify-content:center"><div style="font:800 ' + Math.max(38, Math.min(String(v.word).length > 12 ? 56 : 66, Math.floor(320 / (.68 * maior)))) + 'px/1.1 \'' + T + '\';color:' + p.prim + '">' + esc(v.word) + '</div>' +
            (String(v.translation || '').trim() ? '<div data-e="' + (i + 1) + '" class="ft-trad ft-off" style="font-size:40px;font-weight:700;line-height:1.15;margin-top:16px;color:' + p.txt + '">' + esc(v.translation) + '</div>' : '') +
            '</div>' + somP(v.word, 68, 'position:absolute;right:16px;top:16px;') + '</div>'; }).join('') + '</div>';
    }
    function fotosQ(q) { return (AP ? [].concat(q.imagem || []) : []).map(imgDe).filter(Boolean).slice(0, 2); }
    function poePalavras() {
      var ws = (L.vocabulary || []).map(function (v) { return String(v.word || '').trim(); }).filter(Boolean).slice(0, 9);
      if (!AP || AP.palavras === false || !ws.length) return;
      var aberto = AP.palavras !== 'fechado', todos = [];
      function aplica() { todos.forEach(function (c) { c.classList.toggle('ft-pal-fechado', !aberto); c.querySelector('.ft-pal-seta').setAttribute('aria-expanded', String(aberto)); }); }
      slides.forEach(function (s0) {
        if (!/^(conversa|enquete|dinamica|simulacao)$/.test(s0.tipo)) return;
        /* as palavras DESTE slide (Pedro, 15/12/2026): 4 ou 5 que ajudam a responder; moram em cada pergunta (question.ajuda), na enquete ou na dinâmica */
        var doSlide = (s0.ajuda || []).map(function (w) { return String(w || '').trim(); }).filter(function (w, i, a) { return w && a.indexOf(w) === i && ws.indexOf(w) < 0; }).slice(0, 6), cheio = ws.length + doSlide.length > 9;
        var c = document.createElement('div'); c.className = 'ft-palavras';
        c.style.cssText = (V && /^ted-/.test(r.visual) ? 'top:124px;' : doSlide.length ? 'top:84px;' : '') + 'background:' + (V && CENAS && CENAS.tons && TONS_C[CENAS.tons[s0.tipo]] ? TONS_C[CENAS.tons[s0.tipo]][0] : r.escuro ? p.fundo2 || p.fundo : '#ffffff') + ';border-color:' + p.prim;
        c.innerHTML = '<button type="button" class="ft-pal-seta" title="' + (es ? 'Mostrar u ocultar las palabras' : 'Show or hide the words') + '" style="background:' + p.prim + ';color:' + sobrePrim + '"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg><span>' + (es ? 'Palabras' : 'Words') + '</span></button>' +
          '<div class="ft-pal-tit" style="color:' + p.prim + ';font-family:\'' + T + '\'">' + (es ? 'Palabras útiles' : 'Helpful Words') + '</div>' +
          ws.map(botao).join('') +
          (doSlide.length ? '<div class="ft-pal-slide" style="background:' + alfa(p.sec, 0.22) + '"><div class="ft-pal-sub" style="color:' + p.txt + '">' + (es ? 'Para esta diapositiva' : 'For this slide') + '</div>' + doSlide.map(botao).join('') + '</div>' : '');
        function botao(w) { return '<button type="button" class="ft-pal-w" data-ouvir="' + esc(w) + '" style="font-family:\'' + B + '\';color:' + p.txt + ';font-size:' + Math.min(cheio ? 31 : 36, w.length > 17 ? 29 : 36) + 'px' + (cheio ? ';padding:6px 8px' : '') + '">' + esc(w) + '</button>'; }
        c.addEventListener('click', function (ev) { ev.stopPropagation(); });
        c.querySelector('.ft-pal-seta').addEventListener('click', function () { aberto = !aberto; aplica(); });
        s0.el.appendChild(c); todos.push(c);
        /* os enfeites dos cantos ficariam espremidos atrás dos cartões: aqui sobra só o de cima, à esquerda, quando há título */
        [].forEach.call(s0.el.querySelectorAll('.ft-ico'), function (ic) { if (s0.tipo === 'conversa' || parseFloat(ic.style.left) > 1400 || parseFloat(ic.style.top) > 600) ic.style.display = 'none'; });
      });
      aplica();
    }
    function fazVocab() {
    if (voc.length && vida) {
      divisor(rot.iw, 0);
      for (var vi = 0; vi < voc.length; vi += 3) novo('vocabulario', '<div style="position:absolute;left:120px;right:120px;top:80px;bottom:80px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' +
        voc.slice(vi, vi + 3).map(function (v) {
          return '<div style="margin:22px 0"><div style="display:flex;align-items:center;justify-content:center;gap:24px"><span style="font:italic 600 78px/1.15 \'' + B + '\';color:' + vida.dest + '">' + esc(v.word) + '</span>' +
            '<button type="button" class="ft-ouvir" data-ouvir="' + esc(v.word) + '" title="Ouvir" style="flex:none;width:64px;height:64px;border-radius:50%;border:0;cursor:pointer;background:' + vida.c1 + ';color:#fff;font-size:30px;line-height:1">🔊</button></div>' +
            (v.translation ? '<div style="font:italic 500 66px/1.2 \'' + B + '\'">= ' + esc(v.translation) + '</div>' : '') + '</div>'; }).join('') + '</div>');
      slides[slides.length - 1].vocab = voc.map(function (v) { return String(v.word || '').trim(); }).filter(Boolean);
      (L.notas || []).forEach(function (nt) {
        novo('nota', '<div style="position:absolute;left:140px;right:140px;top:80px;bottom:80px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">' +
          '<div style="font:800 96px/1.1 \'' + B + '\';color:' + vida.dest + '">' + esc(nt.titulo || '') + '</div>' +
          '<div style="font:600 58px/1.4 \'' + B + '\';margin-top:40px">' + esc(nt.texto || '').replace(/ · /g, '<br>') + '</div></div>');
      });
    } else if (voc.length && pele && !AP) {
      /* a lista do PowerPoint: duas colunas, a palavra em branco e o som em azul; o 🔊 toca a palavra */
      var metade = Math.ceil(voc.length / 2), colV = function (lst) { return '<div>' + lst.map(function (v) {
        return '<div style="display:flex;align-items:center;gap:22px;margin-bottom:' + (voc.length > 10 ? 18 : 30) + 'px">' + (L.semVoz ? '' : '<button type="button" class="ft-ouvir" data-ouvir="' + esc(v.word) + '" title="Ouvir" style="flex:none;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;background:#c1121f;color:#fff;font-size:28px;line-height:1">🔊</button>') +
          '<span style="font:700 ' + (voc.length > 10 ? 54 : 64) + 'px/1.1 \'' + B + '\';color:#fff">' + esc(v.word) + '</span>' + (v.translation ? '<span style="font:700 ' + (voc.length > 10 ? 50 : 58) + 'px \'' + B + '\';color:#38bdf8">' + esc(v.translation) + '</span>' : '') + '</div>'; }).join('') + '</div>'; };
      novo('vocabulario', '<div style="position:absolute;left:120px;right:200px;top:90px;bottom:60px;display:grid;grid-template-columns:1fr 1fr;gap:60px;align-content:center">' + colV(voc.slice(0, metade)) + colV(voc.slice(metade)) + '</div>');
      /* L.semVoz (build-buddy-talks.js, SEM_VOZ): sem 🔊 e sem a lista para o celular tocar */
      if (!L.semVoz) slides[slides.length - 1].vocab = voc.map(function (v) { return String(v.word || '').trim(); }).filter(Boolean);
    } else if (voc.length) {
      divisor(cp ? (L.vocabTitulo || rot.iw) : rot.iw, cp ? 2 : 0, cp ? (L.vocabSub || '') : '');
      var longa = voc.some(function (v) { return String(v.word).length > 14 || Math.max.apply(null, String(v.word).split(/\s+/).map(function (x) { return x.length; })) > 8; }), cols = 3;
      /* UM SLIDE SÓ, QUADRADO DE 9 (Pedro, 05/12/2026: "dois slides com quatro blocos não; cabe tudo num slide, um quadrado
         dividido em nove"): 3 colunas x 3 fileiras. Passou de 9 palavras, divide por igual (12 viram 6 + 6). */
      var comFoto = AP && voc.some(function (v) { return imgDe(v.imagem); });
      var porF = voc.length === 9 && !voc.some(function (v) { return String(v.translation || '').trim(); }) ? 9 : 4;
      if (comFoto) for (var vf = 0; vf < voc.length; vf += porF) (function (lote) {
        novo('vocabulario', h2(rot.iw) + vocabAP(lote, 230));
      })(voc.slice(vf, vf + porF));
      var porV = 9; porV = Math.ceil(voc.length / Math.ceil(voc.length / porV));
      if (!comFoto) for (var vb = 0; vb < voc.length; vb += porV) (function (lote) {
      /* três fileiras com palavras de duas ou três linhas passavam do pé do slide (Gatto, Español Avanzado): só nesse caso tudo encolhe junto */
      var cabeV = function (k) { var h = 0, lin = function (t, f, larg) { var x = 0, n = 1; String(t).split(/\s+/).forEach(function (w) { var lw = w.length * f; if (x && x + lw > larg) { n++; x = 0; } x += lw + f * .5; }); return n; };
        for (var f = 0; f < lote.length; f += cols) h += Math.max((porV > 6 ? 200 : 230) * k, Math.max.apply(null, lote.slice(f, f + cols).map(function (v) {
          var mw = Math.max.apply(null, String(v.word).split(/\s+/).map(function (x) { return x.length; })), tw = Math.max(30, Math.min(58, Math.floor(335 / (0.72 * mw)))) * k, tt = 42 * k;
          return 56 + lin(v.word, tw * .66, 327) * tw * 1.1 + (String(v.translation || '').trim() ? 10 + lin(v.translation, tt * .52, 393) * tt * 1.36 : 0); }))) + 24;
        return h - 24 <= 860; };
      var kV = 1; while (kV > .65 && !cabeV(kV)) kV -= .05;
      novo('vocabulario', h2(rot.iw) + '<div style="position:absolute;left:250px;right:250px;top:240px;display:grid;grid-template-columns:repeat(' + cols + ',minmax(0,1fr));gap:24px">' + lote.map(function (v, i) {
        var maior = Math.max.apply(null, String(v.word).split(/\s+/).map(function (x) { return x.length; }));
        /* PRONÚNCIA (27/11/2026): o 🔊 do canto toca a palavra em voz neural (FiskTema.aoOuvir, como no ouça e escolha) */
        return '<div data-carta="' + (i + 1) + '" style="position:relative;background:' + cartao + ';border-radius:26px;padding:24px 28px;border:4px solid ' + p.sec + ';cursor:pointer;min-height:' + Math.round((porV > 6 ? 200 : 230) * kV) + 'px">' +
          '<button type="button" class="ft-ouvir" data-ouvir="' + esc(v.word) + '" title="Ouvir" style="position:absolute;right:14px;top:14px;width:62px;height:62px;border-radius:50%;border:0;cursor:pointer;background:' + p.dest + ';color:' + sobreDest + ';font-size:30px;line-height:1">🔊</button>' +
          /* a largura útil do cartão (coluna menos o respiro e o 🔊) sobre a largura média da letra grossa (0,72 em): com 0,6 e
             270 px a Montserrat real passava da borda (o PDF de 28/11/2026 mostrou) */
          '<div style="padding-right:66px;overflow-wrap:anywhere;font:800 ' + Math.round(Math.max(30, Math.min(58, Math.floor(335 / (0.72 * maior)))) * kV) + 'px/1.1 \'' + T + '\';color:' + p.prim + '">' + esc(v.word) + '</div>' +   /* 66 px: o 🔊 do canto não cobre a palavra */
          /* sem tradução (as listas de pronúncia das Buddy Talks), sem o clique de revelar: seria um clique para nada */
          (String(v.translation || '').trim() ? '<div data-e="' + (i + 1) + '" class="ft-trad ft-off" style="font-size:' + Math.round(42 * kV) + 'px;font-weight:700;margin-top:10px;color:' + legivel(p.dest, r.escuro ? p.fundo : '#ffffff') + '">' + esc(v.translation) + '</div>' : '') + '</div>'; }).join('') + '</div>');
      })(voc.slice(vb, vb + porV));
      slides[slides.length - 1].vocab = voc.map(function (v) { return String(v.word || '').trim(); }).filter(Boolean);
    }
    }
    if (!pele) fazVocab();   /* (no Everyday Life também é aqui: logo depois dos objetivos) */
    /* REALIDADE AUMENTADA (Pedro, 20/12/2026): L.ar = { qr, url, titulo, texto, passos[] }. Um slide logo depois das
       palavras, com o QR grande para os celulares (que abrem os objetos em 3D e os põem na carteira pela câmera). O QR
       vem pronto no arquivo, como imagem (data:image/png ou #chave de L.imagens), para a TV e o PDF não dependerem de
       biblioteca nem de rede. Atividade sem L.ar sai exatamente como antes. */
    if (L.ar && imgDe(L.ar.qr)) (function (AR) {
      /* AR.celular (opcional): a foto da tela que o aluno vai ver, dentro de um celular à direita */
      var passos = (AR.passos || []).slice(0, 4), cel = imgDe(AR.celular), q = cel ? 520 : 600, dir = cel ? 640 : 230;
      novo('ar', h2(AR.titulo || (es ? 'En 3D' : 'In 3D')) +
        '<div style="position:absolute;left:250px;top:' + (cel ? 270 : 240) + 'px;width:' + q + 'px;height:' + q + 'px;box-sizing:border-box;background:#ffffff;border-radius:40px;padding:' + (cel ? 30 : 34) + 'px;border:8px solid ' + p.sec + ';box-shadow:0 16px 38px rgba(0,0,0,.16)">' +
          '<img alt="QR" src="' + imgDe(AR.qr) + '" style="display:block;width:100%;height:100%;image-rendering:pixelated"></div>' +
        '<div style="position:absolute;left:' + (250 + q + 70) + 'px;right:' + dir + 'px;top:' + (cel ? 280 : 250) + 'px">' +
          (AR.texto ? '<div style="font:800 ' + (cel ? 52 : 58) + 'px/1.2 \'' + T + '\';color:' + p.prim + ';margin-bottom:40px">' + esc(AR.texto) + '</div>' : '') +
          passos.map(function (ps, i) {
            return '<div style="display:flex;align-items:center;gap:24px;margin-bottom:30px"><span style="flex:none;width:68px;height:68px;border-radius:50%;background:' + p.dest + ';color:' + sobreDest + ';display:flex;align-items:center;justify-content:center;font:800 38px \'' + T + '\'">' + (i + 1) + '</span>' +
              '<span style="font:600 ' + (cel ? 42 : 46) + 'px/1.25 \'' + B + '\'">' + esc(ps) + '</span></div>';
          }).join('') +
          (AR.url ? '<div style="margin-top:26px;font:600 30px \'' + B + '\';opacity:.65">' + esc(String(AR.url).replace(/^https?:\/\//, '')) + '</div>' : '') +
        '</div>' +
        (cel ? '<div style="position:absolute;right:250px;top:190px;width:340px;height:720px;box-sizing:border-box;background:#111827;border-radius:56px;padding:16px;box-shadow:0 22px 50px rgba(0,0,0,.28);transform:rotate(4deg)">' +
          '<div style="width:100%;height:100%;border-radius:42px;overflow:hidden;background:#1b2b4a"><img alt="" src="' + cel + '" style="display:block;width:100%;height:100%;object-fit:cover;object-position:top"></div></div>' : ''));
    })(L.ar);

    /* 4. introdução (na pele das Buddy Talks: cada fala do Buddy num balão, como no PowerPoint original) */
    if (pele && (L.buddyBaloes || []).length) {
      L.buddyBaloes.forEach(function (fala) {
        var tam = String(fala).length > 150 ? 54 : String(fala).length > 90 ? 62 : 72;
        novo('introducao', '<img alt="" src="' + pele.img + 'balao.png" style="position:absolute;left:110px;top:120px;width:1200px;height:763px;transform:scaleX(-1)">' +
          '<div style="position:absolute;left:210px;top:190px;width:1000px;height:470px;display:flex;align-items:center;justify-content:center;text-align:center;color:#12306b;font:700 ' + tam + 'px/1.35 \'' + B + '\'">' + esc(fala).replace(/\n/g, '<br>') + '</div>');
      });
    } else if (L.introText && !cp && !(Array.isArray(L.introSlides) && L.introSlides.length)) { divisor(rot.intro, 1); novo('introducao', h2(rot.intro) + '<div style="position:absolute;' + (MAD && !posterDe('introducao') ? 'left:200px;right:200px;top:225px;padding:28px 46px;' + PAP : 'left:250px;right:250px;top:250px;') + 'font-size:' + (posterDe('introducao') ? Math.max(34, Math.min(58, Math.floor(Math.sqrt(740 * 1110 / (String(L.introText).length * 0.7))))) : Math.max(40, Math.min(62, Math.floor(Math.sqrt((MAD ? 680 : 740) * 1420 / (String(L.introText).length * 0.7)))))) + 'px;font-weight:700;line-height:1.35;text-align:justify">' + esc(L.introText).replace(/\n\n/g, '<br><br>') + '</div>'); }
    /* O TRAILER (Pedro, 05/12/2026): L.video = { drive, youtube, titulo, nome } no modelo tema, depois da introdução, como
       nas atividades de trailer do PowerPoint. A cópia do Drive (sem anúncio) vem antes do YouTube; o pôster é o fundo. */
    /* INTRODUÇÃO EM VÁRIOS SLIDES (Pedro, 05/12/2026: filme que continua uma saga precisa de contexto): L.introSlides =
       [{ texto, poster? }] (ou só textos). Cada um vira um slide "Introduction · 1/3", com o pôster próprio ou o da introdução. */
    var IS = (!pele && !vida && !cp && Array.isArray(L.introSlides)) ? L.introSlides.map(function (x) { return typeof x === 'string' ? { texto: x } : (x || {}); }).filter(function (x) { return x.texto; }) : [];
    if (IS.length) {
      divisor(rot.intro, 1);
      IS.forEach(function (x, xi) {
        var temPo = x.poster ? imgDe(x.poster) : posterDe('introducao'), len = String(x.texto).length;
        /* letra maior e texto justificado (Pedro, 05/12/2026) */
        var fs = temPo ? Math.max(34, Math.min(60, Math.floor(Math.sqrt(740 * 1110 / (len * 0.7))))) : Math.max(40, Math.min(66, Math.floor(Math.sqrt((MAD ? 680 : 740) * 1420 / (len * 0.7)))));
        novo('introducao', h2(rot.intro + (IS.length > 1 ? ' · ' + (xi + 1) + '/' + IS.length : '')) + '<div style="position:absolute;' + (MAD && !temPo ? 'left:200px;right:200px;top:225px;padding:28px 46px;' + PAP : 'left:250px;right:250px;top:250px;') + 'font-size:' + fs + 'px;font-weight:700;line-height:1.35;text-align:justify">' + esc(x.texto).replace(/\n\n/g, '<br><br>') + '</div>', false, x.poster || null);
      });
    }
    /* OS PERSONAGENS (Pedro, 05/12/2026: "a carinha deles, redonda"): L.personagens = [{ titulo, cor?, lista: [{ nome, ator?,
       img }] }]. Até 12 rostos por slide (6 por linha), cada um num círculo com o nome embaixo; grupo maior vira dois slides. */
    if (!pele && !vida && !cp && Array.isArray(L.personagens)) L.personagens.forEach(function (gr) {
      var lista = (gr && gr.lista || []).filter(function (c) { return c && c.nome; });
      for (var gi0 = 0; gi0 < lista.length; gi0 += 12) (function (lote, pag, pags) {
        var cols = lote.length <= 4 ? lote.length : lote.length <= 8 ? 4 : 6, d = lote.length <= 2 ? 440 : cols <= 4 ? 260 : 220, cor = gr.cor || p.dest;
        novo('personagens', h2((gr.titulo || 'Characters') + (pags > 1 ? ' · ' + pag + '/' + pags : '')) + '<div style="position:absolute;left:120px;right:120px;top:' + (lote.length > cols ? 210 : 300) + 'px;bottom:40px;display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:26px 20px;align-content:start">' +
          lote.map(function (c) { var u1 = imgDe(c.img);
            return '<div style="text-align:center"><div style="width:' + d + 'px;height:' + d + 'px;margin:0 auto;border-radius:50%;border:9px solid ' + cor + ';background:' + p.fundo2 + (u1 ? ' url(&quot;' + esc(u1) + '&quot;) center 18%/cover no-repeat' : '') + ';box-shadow:0 12px 28px rgba(0,0,0,.25)"></div>' +
              '<div style="font:800 ' + (d > 230 ? 44 : 38) + 'px/1.1 \'' + T + '\';margin-top:14px;color:' + p.prim + '">' + esc(c.nome) + '</div>' +
              (c.ator ? '<div style="font:600 26px/1.2 \'' + B + '\';margin-top:4px;opacity:.8">' + esc(c.ator) + '</div>' : '') + '</div>'; }).join('') + '</div>', false, false);
      })(lista.slice(gi0, gi0 + 12), gi0 / 12 + 1, Math.ceil(lista.length / 12));
    });
    /* DOIS VÍDEOS (Pedro, 05/12/2026: "Sim, dois vídeos", Super Bowl): L.videos = [{ drive, youtube, titulo, nome, parte }]
       ganha de L.video; cada vídeo tem o próprio slide, na própria parte (ou depois da introdução, sem parte), e dois
       podem cair na mesma parte, um depois do outro. L.video sozinho continua saindo igualzinho. */
    var VS = (Array.isArray(L.videos) && L.videos.length ? L.videos : (L.video ? [L.video] : [])).filter(function (v) { return v && (v.drive || v.youtube); });
    /* O VÍDEO DENTRO DE UMA PARTE DA CONVERSA (Pedro, 05/12/2026: a música opcional do Valentine's ia logo depois da
       introdução, antes da dinâmica): L.video.parte = N (1, 2...) põe o vídeo logo depois do título da parte N de
       L.conversaPartes, sem o divisor "Watch the trailer" (o título da parte já anuncia). Sem "parte", fica onde sempre esteve. */
    function parteDe(VT) { return (+VT.parte > 0 && Array.isArray(L.conversaPartes) && L.conversaPartes.length >= +VT.parte) ? +VT.parte : 0; }
    function fazVideoTema(VT, comDivisor) {
      if (comDivisor) divisor(VT.titulo || (es ? 'Mira el tráiler' : 'Watch the trailer'), 4);
      var pv = posterDe('video') || posterDe('capa');
      novo('video', '<div class="ft-video" data-drive="' + esc(VT.drive || '') + '" data-youtube="' + esc(VT.youtube || '') + '" style="position:absolute;left:180px;top:90px;width:1560px;height:870px;border-radius:26px;overflow:hidden;background:#000' + (pv ? ' url(&quot;' + esc(pv) + '&quot;) center/cover' : '') + ';box-shadow:0 20px 50px rgba(0,0,0,.45);cursor:pointer">' +
        '<div class="ft-video-capa" style="position:absolute;inset:0;background:rgba(0,0,0,.4);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;color:#fff">' +
        '<div style="width:230px;height:230px;border-radius:50%;background:' + p.dest + ';color:' + sobreDest + ';font-size:120px;display:flex;align-items:center;justify-content:center;padding-left:18px;box-shadow:0 16px 40px rgba(0,0,0,.4)">▶</div>' +
        '<div style="font:900 64px \'' + T + '\';text-shadow:0 4px 14px rgba(0,0,0,.6);text-align:center;padding:0 60px">' + esc(VT.nome || L.coverTitle || 'Watch the trailer') + '</div></div></div>');
      slides[slides.length - 1].video = { drive: String(VT.drive || ''), youtube: String(VT.youtube || ''), legendado: String(VT.legendado || ''), offline: !!VT.offline };
    }
    if (!pele && !vida && !cp) VS.forEach(function (VT) { if (!parteDe(VT)) fazVideoTema(VT, true); });
    /* 4b. O ÁUDIO DO LIVRO (Buddy Talks, 28/11/2026): um slide por faixa, "🎧 Let's practice!", com o botão grande e de
       onde vem a faixa. Quem toca é a conversacao.html (FiskTema.aoAudio): o áudio fica no Drive, nunca neste código. */
    (L.audios || []).forEach(function (a, ai) {
      /* na pele das Buddy Talks, o slide do PowerPoint: o Buddy à esquerda com o balão "LET'S PRACTICE! (1)", à direita
         "LISTEN TO THE AUDIO FILE", a página do livro e o "(2x) Listen and repeat." em vermelho; o ▶ toca a faixa */
      if (pele) novo('audio', '<img alt="" src="' + pele.img + 'urso.png" style="position:absolute;left:-30px;bottom:0;height:700px;transform:scaleX(-1)">' +
        '<img alt="" src="' + pele.img + 'balao.png" style="position:absolute;left:330px;top:30px;width:820px;height:522px">' +
        '<div style="position:absolute;left:400px;top:90px;width:690px;height:300px;display:flex;align-items:center;justify-content:center;text-align:center;font:800 96px/1.15 \'' + B + '\';color:#12306b">LET’S PRACTICE!' + (L.audios.length > 1 ? ' (' + (ai + 1) + ')' : '') + '</div>' +
        '<div style="position:absolute;right:200px;top:560px;width:900px;text-align:right;color:#fff">' +
        '<div style="font:700 56px \'' + B + '\';border-bottom:3px solid #fff;padding-bottom:16px">LISTEN TO THE AUDIO FILE</div>' +
        (a.ref ? '<div style="font:italic 600 44px \'' + B + '\';margin-top:18px">' + esc(a.ref) + (a.nome ? ' · ' + esc(a.nome) : '') + '</div>' : '') +
        '<div style="display:inline-block;margin-top:26px;background:#c1121f;font:700 50px \'' + B + '\';padding:8px 22px">(2x) Listen and repeat.</div>' +
        '<div class="ft-leia-audio" style="margin-top:20px;font-size:38px;font-weight:700;line-height:1.25;color:#fca5a5"></div></div>' +
        '<button type="button" class="ft-audio" data-audio="' + ai + '" style="position:absolute;right:230px;top:150px;width:230px;height:230px;border-radius:50%;border:0;cursor:pointer;background:#c1121f;color:#fff;font-size:110px;box-shadow:0 16px 40px rgba(0,0,0,.35)">▶</button>');
      else novo('audio', h2((es ? '🎧 ¡A practicar!' : "🎧 Let's practice!") + ((L.audios.length > 1) ? ' (' + (ai + 1) + ')' : '')) +
        '<div style="position:absolute;left:250px;right:250px;top:300px;display:flex;align-items:center;gap:60px">' +
        '<button type="button" class="ft-audio" data-audio="' + ai + '" style="flex:none;width:280px;height:280px;border-radius:50%;border:0;cursor:pointer;background:' + p.dest + ';color:' + sobreDest + ';font-size:130px;box-shadow:0 16px 40px rgba(0,0,0,.2)">▶</button>' +
        '<div style="max-width:' + (pele ? 760 : 1000) + 'px"><div style="font:800 84px/1.1 \'' + T + '\';color:' + p.prim + '">' + esc(a.nome || '') + '</div>' +
        (a.ref ? '<div style="margin-top:24px;font-size:48px;font-weight:700;opacity:.75">📖 ' + esc(a.ref) + '</div>' : '') +
        '<div class="ft-leia-audio" style="margin-top:24px;font-size:40px;font-weight:700;line-height:1.25;color:' + (pele || r.escuro ? '#fca5a5' : '#b91c1c') + '"></div></div></div>');
      slides[slides.length - 1].audio = { i: ai, nome: String(a.nome || ''), ref: String(a.ref || ''), id: String(a.id || '') };
      if (pele && ai === 0) fazVocab();   /* no PowerPoint, a lista vem entre a faixa A e a B */
    });
    if (pele && !(L.audios || []).length) fazVocab();
    /* COUNTRIES: a leitura (o roteiro do vídeo, um parágrafo por slide), o vídeo, a compreensão e o pair work */
    if (cp) {
      var LE = L.leitura;
      if (LE && (LE.paragrafos || []).length) {
        divisor(LE.titulo || 'Reading', 3, LE.instrucao || '');
        LE.paragrafos.forEach(function (par, pi) {
          novo('leitura', h2((LE.titulo || 'Reading') + ' · ' + (pi + 1) + '/' + LE.paragrafos.length) + '<div style="position:absolute;left:200px;right:200px;top:220px;bottom:70px;background:#fff;color:' + CP_AZUL + ';border:4px solid ' + cp.cor + ';border-radius:30px;padding:50px 60px;font:600 ' + (String(par).length > 640 ? 40 : 46) + 'px/1.5 \'' + B + '\';overflow:hidden">' + esc(par) + '</div>');
        });
      }
      var VD = L.video;
      if (VD && (VD.drive || VD.youtube)) {
        divisor(VD.titulo || 'Watch the video', 4, VD.instrucao || '');
        var fv = cpFotoDe(5);
        novo('video', '<div class="ft-video" data-drive="' + esc(VD.drive || '') + '" data-youtube="' + esc(VD.youtube || '') + '" style="position:absolute;left:180px;top:90px;width:1560px;height:878px;border-radius:26px;overflow:hidden;background:#000 ' + (fv ? 'url(&quot;' + esc(cpUrl(fv.img)) + '&quot;) center/cover' : '') + ';box-shadow:0 20px 50px rgba(0,0,0,.5);cursor:pointer">' +
          '<div class="ft-video-capa" style="position:absolute;inset:0;background:rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px">' +
          '<div style="width:230px;height:230px;border-radius:50%;background:' + cp.cor + ';color:#fff;font-size:120px;display:flex;align-items:center;justify-content:center;padding-left:18px;box-shadow:0 16px 40px rgba(0,0,0,.4)">▶</div>' +
          '<div style="font:900 64px \'' + T + '\';text-shadow:0 4px 14px rgba(0,0,0,.6)">' + esc(VD.nome || 'Watch the video') + '</div></div></div>');
        slides[slides.length - 1].video = { drive: String(VD.drive || ''), youtube: String(VD.youtube || ''), legendado: String(VD.legendado || ''), offline: !!VD.offline };
      }
      fazJogo(L.languageGame || [], L.jogoTitulo || rot.jogo);
      fazConversa(L.conversation || [], rot.pw);
    }
    /* 5. pair work: 3 perguntas por slide, uma por clique; o começo de resposta aparece com a pergunta.
       Sem o título "Pair Work" em cada slide (Pedro 27/11/2026): um divisor anuncia uma vez, e as perguntas ganham a tela, centradas */
    function fazConversa(conv, titDiv, ini) {
    if (conv.length) {
      var n0 = ini || 0;
      if (titDiv) divisor(titDiv, 3);
      /* respostas-modelo uma por linha, com marcador (Pedro 27/11/2026), maiores que antes (40px); a carga do slide
         (linhas de pergunta + linhas de resposta) decide se cabe no tamanho cheio ou um degrau abaixo */
      function cargaDe(grupo) { var c = 0; grupo.forEach(function (q) { c += Math.ceil(String(q.question).length / 42) * 76 + (q.modelAnswers || []).reduce(function (s, r) { return s + Math.ceil(String(r).length / 58) * 60 + 6; }, 0) + ((q.starters || []).length || temFollow(q) ? 66 : 0) + 44; }); return c; }
      /* as frases para opinar (06/12/2026), como no desenho por atividade: etiquetas embaixo da pergunta */
      function frasesT(q, tam, cor) {
        var fs = (q.starters || []).filter(Boolean).slice(0, 3), fu = temFollow(q); if (!fs.length && !fu) return '';
        return '<div style="display:flex;flex-wrap:wrap;gap:10px 14px;margin-top:12px">' + fs.map(function (f) {
          return '<span style="font:600 ' + Math.round(tam * 0.8) + 'px/1.2 \'' + B + '\';padding:6px 20px;border-radius:999px;border:2px solid ' + cor + ';color:' + cor + ';white-space:nowrap">' + esc(fraseLimpa(f)) + '</span>'; }).join('') +
          (fu ? '<span class="ft-follow" style="font:700 ' + Math.round(tam * 0.8) + 'px/1.2 \'' + B + '\';padding:8px 22px;border-radius:999px;background:' + p.dest + ';color:' + sobreDest + ';white-space:nowrap">💬 ' + esc(FOLLOW) + '</span>' : '') + '</div>';
      }
      /* QUANTAS POR SLIDE (Pedro 05/12/2026: "duas é muito pouco; mínimo de três por slide e, quando couber, quatro",
         sem a letra ficar pequena): tenta 4; se algum slide de 4 passar do que cabe no degrau "cheio", volta para 3.
         Os slides saem equilibrados (8 = 4 + 4, 6 = 3 + 3, 7 = 4 + 3), e só sobra slide de 2 se a parte tiver 2 ou 5 perguntas. */
      function cortar(tam) {
        var c = [], nS = Math.ceil(conv.length / tam), k0 = 0;
        for (var t = 0; t < nS; t++) { var tm = Math.floor(conv.length / nS) + (t < conv.length % nS ? 1 : 0); c.push(conv.slice(k0, k0 + tm)); k0 += tm; }
        return c;
      }
      var cortes = cortar(4), de3 = cortar(3);
      /* volta para 3 só se o corte de 3 não deixar slide de 2 (uma parte de 4 pesada nunca vira 2 + 2: fica 4 um degrau menor) */
      if (cortes.some(function (g) { return g.length > 3 && cargaDe(g) > 1060; }) && !de3.some(function (g) { return g.length < 3; })) cortes = de3;
      cortes.forEach(function (grupo) {
        var carga = cargaDe(grupo), quatro = grupo.length > 3, aperto = quatro && carga > 1000;   /* 1000 (era 1060): desde 05/12/2026 os 4 cartões param antes do logo do canto, 60 px mais estreitos */
        var cheio = quatro || carga > 840, tamQ = aperto ? 50 : cheio ? 56 : 64, tamR = aperto ? 38 : cheio ? 42 : 48;
        /* cada pergunta num card que aparece com ela (Pedro 27/11/2026: mesmo clareando, o fundo atrapalhava a leitura) */
        var fundoCard = MAD ? 'rgba(251,241,220,.97)' : r.escuro ? alfa(p.fundo, 0.92) : 'rgba(255,255,255,.96)';
        if (vida) {   /* o Everyday Life: numeradas, a pergunta em branco e as respostas-modelo em amarelo */
          novo('conversa', '<div style="position:absolute;left:110px;right:240px;top:60px;bottom:60px;display:flex;flex-direction:column;justify-content:center">' + grupo.map(function (q, j) {
            return '<div data-e="' + (j + 1) + '" class="ft-off" style="margin-bottom:' + (cheio ? 34 : 48) + 'px;display:flex;gap:26px"><span style="flex:none;font:600 ' + (tamQ + 2) + 'px/1.2 \'' + B + '\'">' + (n0 + j + 1) + '.</span><div><div style="font:600 ' + (tamQ + 2) + 'px/1.2 \'' + B + '\'">' + esc(q.question) + '</div>' +
              (q.modelAnswers || []).map(function (r) { return '<div style="font:500 ' + tamR + 'px/1.3 \'' + B + '\';margin-top:8px;color:' + vida.dest + '">' + esc(r) + '</div>'; }).join('') + frasesT(q, tamR, vida.dest) + '</div></div>'; }).join('') + '</div>');
          n0 += grupo.length; return;
        }
        if (pele && !AP) {   /* as Buddy Talks: a pergunta em branco e a resposta embaixo, sem cartão nem número, como no PowerPoint */
          novo('conversa', '<div style="position:absolute;left:120px;right:260px;top:70px;bottom:60px;display:flex;flex-direction:column;justify-content:center">' + grupo.map(function (q, j) {
            return '<div data-e="' + (j + 1) + '" class="ft-off" style="margin-bottom:' + (cheio ? 40 : 56) + 'px;color:#fff"><div style="font:600 ' + (tamQ + 4) + 'px/1.2 \'' + B + '\'">' + esc(q.question) + '</div>' +
              (q.modelAnswers || []).map(function (r) { return '<div style="font:500 ' + tamR + 'px/1.3 \'' + B + '\';margin-top:10px;opacity:.9">' + esc(r) + '</div>'; }).join('') + frasesT(q, tamR, '#fff') + '</div>'; }).join('') + '</div>');
          n0 += grupo.length; return;
        }
        if (AP) {   /* com o apoio: o cartão de palavras mora à direita (1480 em diante), o 🔊 e a foto dentro de cada pergunta */
          novo('conversa', conversaAP(grupo, n0, fundoCard, frasesT));
          slides[slides.length - 1].ajuda = [].concat.apply([], grupo.map(function (q) { return q.ajuda || []; }));
          n0 += grupo.length; return;
        }
        /* com 4 o cartão fica mais largo (quebra menos linha) e o slide usa mais da altura; a letra continua a do degrau "cheio" */
        novo('conversa', '<div style="position:absolute;left:' + (quatro ? 150 : 220) + 'px;right:' + (quatro ? 210 : 220) + 'px;top:' + (quatro ? 40 : 60) + 'px;bottom:' + (quatro ? 34 : 50) + 'px;display:flex;flex-direction:column;justify-content:center">' + grupo.map(function (q, j) {
          var num = n0 + j + 1;
          return '<div data-e="' + (j + 1) + '" class="ft-off" style="display:flex;gap:28px;align-items:flex-start;margin-bottom:' + (aperto ? 12 : quatro ? 16 : cheio ? 20 : 30) + 'px;background:' + fundoCard + ';border-radius:32px;padding:' + (aperto ? 12 : quatro ? 16 : cheio ? 20 : 28) + 'px 36px;box-shadow:0 10px 30px rgba(0,0,0,.10)' + (r.escuro ? ';border:2px solid rgba(255,255,255,.10)' : '') + '"><span style="flex:none;width:96px;height:96px;border-radius:30px;background:' + p.dest + ';color:' + sobreDest + ';font:800 56px \'' + T + '\';display:flex;align-items:center;justify-content:center">' + num + '</span><div><div style="font-size:' + tamQ + 'px;font-weight:800;line-height:1.18">' + esc(q.question) + '</div>' +
            ((q.modelAnswers || []).length ? '<ul style="list-style:none;margin:10px 0 0;padding:0;font-size:' + tamR + 'px;font-weight:600;line-height:1.25">' + q.modelAnswers.map(function (r) { return '<li style="display:flex;gap:16px;margin-top:6px"><span style="color:' + p.dest + ';flex:none">•</span><span style="opacity:.85">' + esc(r) + '</span></li>'; }).join('') + '</ul>' : '') + frasesT(q, tamR, p.dest) + '</div></div>'; }).join('') + '</div>');
        n0 += grupo.length;
      });
    }
    }
    /* O CHAVEAMENTO (Pedro, 05/12/2026, a Páscoa de 2027: um torneio, doce contra doce, até sobrar um campeão).
       L.chaveamento = { titulo?, pergunta?, itens: [{ nome, img? (#id, data:image, https), icone? (Fluent) }] (8 ou 4),
       parte?: N }. Um slide com a chave inteira (quartas, semifinais, final): a turma discute, o professor toca no
       vencedor de cada duelo e ele avança; tocar de novo no vencedor desfaz (e o que dependia dele volta a ficar vazio).
       O campeão abre a tela de campeão (um toque fecha). O placar vive fora do slide (CHAVES, pelo nome dos itens): fica
       ao ir e voltar nos slides, ao montar o deck de novo, e chega à foto do celular; o PDF sai com a chave vazia.
       parte = o slide entra depois da parte N da conversa; sem ela, entra antes do jogo. */
    function fazChave(CH) {
      var it = (CH.itens || []).filter(function (x) { return x && x.nome; });
      var n = it.length >= 8 ? 8 : it.length >= 4 ? 4 : 0; if (!n) return;
      it = it.slice(0, n);
      var R = n === 8 ? 3 : 2, W = 220, H = 170, cols = n === 8 ? [190, 450, 710] : [450, 710], cy = [[]], r, j, k;
      W = 200; if (n === 8) cols = [250, 480, 710];   /* a carta de baixo à direita não encosta no logo do canto */
      for (j = 0; j < n / 2; j++) cy[0].push(n === 8 ? 295 + 200 * j : 395 + 400 * j);
      for (r = 1; r < R; r++) { cy[r] = []; for (j = 0; j < cy[r - 1].length / 2; j++) cy[r].push((cy[r - 1][2 * j] + cy[r - 1][2 * j + 1]) / 2); }
      var id = 'ch:' + it.map(function (x) { return x.nome; }).join('|');
      function vazio() { var w = []; for (var r0 = 0; r0 < R; r0++) { w.push([]); for (var k0 = 0; k0 < n >> (r0 + 1); k0++) w[r0].push(-1); } return w; }
      function estado() { return CHAVES[id] || (CHAVES[id] = vazio()); }
      function vagas(w) { var s = [it.map(function (x, i) { return i; })]; for (var r0 = 1; r0 < R; r0++) s.push(w[r0 - 1].slice()); return s; }
      function cascata(w) {
        for (var r0 = 1; r0 < R; r0++) { var s = w[r0 - 1]; for (var k0 = 0; k0 < w[r0].length; k0++) if (w[r0][k0] >= 0 && w[r0][k0] !== s[2 * k0] && w[r0][k0] !== s[2 * k0 + 1]) w[r0][k0] = -1; }
      }
      function pos(r0, j0) {
        var s = n >> r0, metade = s / 2, esq = j0 < metade, jj = j0 % metade;
        return { x: esq ? cols[r0] : 1920 - cols[r0] - W, y: cy[r0][jj] - H / 2, esq: esq };
      }
      function figura(x, alt) {
        var u = imgDe(x.img);
        if (u) return '<div style="width:100%;height:' + alt + 'px;border-radius:14px;background:#fff url(&quot;' + esc(u) + '&quot;) center/cover no-repeat;flex:none"></div>';
        return '<img alt="" src="' + ico(base, x.icone || 'shortcake') + '" onerror="this.remove()" style="height:' + alt + 'px;flex:none">';
      }
      function nomeFs(t, max) { var l = String(t).length; return l > 18 ? max - 6 : l > 12 ? max - 4 : max; }
      function dois(t) { return String(t).length > 13; }   /* nome em duas linhas: a figura encolhe para o nome caber na carta */
      /* as linhas da chave (um SVG por baixo das cartas) */
      var lin = '', cor = p.sec;
      for (r = 0; r < R - 1; r++) for (k = 0; k < (n >> r) / 2; k++) {
        var a = pos(r, 2 * k), b = pos(r, 2 * k + 1), c = pos(r + 1, k);
        var x1 = a.esq ? a.x + W : a.x, x2 = c.esq ? c.x : c.x + W, xm = (x1 + x2) / 2;
        lin += '<path d="M' + x1 + ' ' + (a.y + H / 2) + 'H' + xm + 'V' + (b.y + H / 2) + 'H' + x1 + 'M' + xm + ' ' + (c.y + H / 2) + 'H' + x2 + '"/>';
      }
      var fe = pos(R - 1, 0), fd = pos(R - 1, 1);
      lin += '<path d="M' + (fe.x + W) + ' ' + (fe.y + H / 2) + 'H' + fd.x + 'M960 ' + (fe.y + H / 2 - 40) + 'V430"/>';
      var svg = '<svg width="1920" height="1080" style="position:absolute;inset:0;pointer-events:none" fill="none" stroke="' + cor + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">' + lin + '</svg>';
      var topo = '<div style="position:absolute;left:300px;right:300px;top:66px;text-align:center;font:800 ' + (String(CH.titulo || '').length > 28 ? 60 : 72) + 'px/1.05 \'' + T + '\';color:' + p.prim + '">' + esc(CH.titulo || (es ? 'El torneo' : 'The tournament')) + '</div>' +
        (CH.pergunta ? '<div style="position:absolute;left:300px;right:300px;top:150px;text-align:center;font:700 34px/1.15 \'' + B + '\';opacity:.85">' + esc(CH.pergunta) + '</div>' : '');
      var el = novo('chave', topo + svg + '<div class="ft-chave"></div>', false, false);
      var aberto = false;
      function desenha(wFixo) {
        var w = wFixo || estado(), vs = vagas(w), h = '', algum = false;
        for (var r0 = 0; r0 < R; r0++) for (var j0 = 0; j0 < vs[r0].length; j0++) {
          var q = pos(r0, j0), e = vs[r0][j0], v = w[r0][j0 >> 1], caixa = 'position:absolute;left:' + q.x + 'px;top:' + q.y + 'px;width:' + W + 'px;height:' + H + 'px;border-radius:22px;';
          if (v >= 0) algum = true;
          if (e < 0) { h += '<div style="' + caixa + 'border:4px dashed ' + alfa(p.sec, .55) + ';background:' + alfa('#ffffff', .25) + ';display:flex;align-items:center;justify-content:center;font:800 70px \'' + T + '\';color:' + alfa(p.sec, .6) + '">?</div>'; continue; }
          var ganhou = v === e, perdeu = v >= 0 && !ganhou;
          h += '<button type="button" class="ft-chave-c" data-r="' + r0 + '" data-j="' + j0 + '" style="' + caixa + 'border:5px solid ' + (ganhou ? p.dest : p.sec) + ';background:' + cartao + ';color:' + p.txt + ';padding:8px 8px 6px;display:flex;flex-direction:column;align-items:center;gap:4px;font-family:inherit;cursor:pointer;transition:opacity .25s,filter .25s,box-shadow .25s,transform .15s;' +
            (ganhou ? 'box-shadow:0 0 0 9px ' + alfa(p.dest, .32) + ';transform:scale(1.05);z-index:2;' : '') + (perdeu ? 'opacity:.35;filter:grayscale(.85);' : '') + '">' +
            figura(it[e], dois(it[e].nome) ? 80 : 108) + '<div style="flex:1;display:flex;align-items:center;font:800 ' + nomeFs(it[e].nome, 30) + 'px/1.02 \'' + B + '\';text-align:center">' + esc(it[e].nome) + '</div></button>';
        }
        /* o meio: o troféu vazio, ou o campeão */
        var ch = w[R - 1][0];
        h += '<div style="position:absolute;left:850px;top:230px;width:220px;height:200px;border-radius:26px;' + (ch >= 0 ? 'background:' + cartao + ';border:6px solid ' + p.dest + ';box-shadow:0 0 0 10px ' + alfa(p.dest, .3) + ';' : 'border:4px dashed ' + alfa(p.sec, .55) + ';') + 'display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px;gap:4px">' +
          (ch >= 0 ? figura(it[ch], dois(it[ch].nome) ? 86 : 112) + '<div style="font:800 ' + nomeFs(it[ch].nome, 30) + 'px/1.05 \'' + B + '\';text-align:center">' + esc(it[ch].nome) + '</div>'
            : V ? '<div style="opacity:.5">' + svgI('trofeu', 140, p.sec, 1.4) + '</div>' : '<img alt="" src="' + ico(base, 'trophy') + '" onerror="this.remove()" style="height:150px;opacity:.45">') + '</div>' +
          '<div style="position:absolute;left:920px;top:' + (fe.y + H / 2 - 40) + 'px;width:80px;height:80px;border-radius:50%;background:' + p.dest + ';color:' + sobreDest + ';display:flex;align-items:center;justify-content:center;font:900 34px \'' + T + '\'">VS</div>';
        if (algum && !wFixo) h += '<button type="button" class="ft-chave-zera" style="position:absolute;left:96px;bottom:46px;border:0;border-radius:999px;padding:10px 22px;background:' + alfa(p.sec, .85) + ';color:#fff;font:700 24px \'' + B + '\';cursor:pointer">↺ ' + (es ? 'Reiniciar' : 'Restart') + '</button>';
        if (ch >= 0 && aberto && !wFixo) h += '<div class="ft-chave-tela" style="position:absolute;inset:0;z-index:15;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;cursor:pointer">' +
          '<div style="width:880px;padding:44px 50px;border-radius:44px;background:' + cartao + ';color:' + p.txt + ';border:10px solid ' + p.dest + ';display:flex;flex-direction:column;align-items:center;gap:22px;box-shadow:0 30px 80px rgba(0,0,0,.45)">' +
          '<div style="display:flex;align-items:center;gap:20px">' + (V ? svgI('coroa', 90, p.dest, 1.6) : '<img alt="" src="' + ico(base, 'crown') + '" onerror="this.remove()" style="height:90px">') + '<span style="font:900 88px/1 \'' + T + '\';color:' + (V ? legivel(p.dest, cartao, p.txt) : p.dest) + '">' + (es ? '¡CAMPEÓN!' : 'CHAMPION!') + '</span>' + (V ? svgI('coroa', 90, p.dest, 1.6) : '<img alt="" src="' + ico(base, 'crown') + '" onerror="this.remove()" style="height:90px">') + '</div>' +
          '<div style="width:560px">' + figura(it[ch], 380) + '</div>' +
          '<div style="font:800 ' + (String(it[ch].nome).length > 18 ? 70 : 90) + 'px/1.05 \'' + T + '\';color:' + p.prim + ';text-align:center">' + esc(it[ch].nome) + '</div></div></div>';
        el.querySelector('.ft-chave').innerHTML = h;
      }
      el.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.ft-chave-c,.ft-chave-tela,.ft-chave-zera') : null;
        if (!b) return;
        ev.stopPropagation();
        if (b.classList.contains('ft-chave-tela')) { aberto = false; desenha(); return; }
        if (b.classList.contains('ft-chave-zera')) { CHAVES[id] = vazio(); aberto = false; desenha(); return; }
        var r0 = +b.getAttribute('data-r'), j0 = +b.getAttribute('data-j'), w = estado(), e = vagas(w)[r0][j0], k0 = j0 >> 1;
        if (!(e >= 0)) return;
        w[r0][k0] = w[r0][k0] === e ? -1 : e;
        cascata(w);
        var campeao = r0 === R - 1 && w[R - 1][0] >= 0;
        aberto = campeao; desenha();
        if (campeao) festa(el);
      });
      slides[slides.length - 1].chave = { aplica: function () { desenha(); }, vazia: function () { desenha(vazio()); } };
      desenha();
    }
    var CHV = (!cp && !vida && L.chaveamento && (L.chaveamento.itens || []).length >= 4) ? L.chaveamento : null, chvFeito = false;
    /* A CONVERSA EM PARTES (Pedro, 05/12/2026): L.conversaPartes = [{ titulo, perguntas: [{ question, modelAnswers }],
       enquete?, dinamica? }]. Cada parte abre com o seu título; a numeração das perguntas continua de uma parte para a outra.
       ENQUETE: { pergunta, opcoes: [{ texto, icone? (Fluent), img? }] }, a turma vota levantando a mão e o professor clica
       no cartão para somar (shift ou botão direito tira um): pesquisa de opinião, sem certo nem errado.
       DINÂMICA: { titulo, passos: [...], minutos? }, os passos aparecem um por clique; o tempo vai no ⏱ Cronômetro do Hub. */
    var PT = (!pele && !cp && !vida && Array.isArray(L.conversaPartes)) ? L.conversaPartes.filter(function (x) { return x && ((x.perguntas || []).length || x.enquete || x.dinamica || x.simulacao); }) : [];
    if (PT.length) {
      var nConv = 0;
      PT.forEach(function (pt, pi) {
        novo('parte', '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;padding:0 220px;text-align:center">' +
          chip((es ? 'CONVERSACIÓN EN PAREJAS · PARTE ' : 'PAIR WORK · PART ') + (pi + 1), p.dest, sobreDest) +
          '<div style="font:800 ' + (String(pt.titulo || '').length > 34 ? 104 : 128) + 'px/1.08 \'' + T + '\';color:' + p.prim + '">' + esc(pt.titulo || '') + '</div></div>', false, false);
        VS.forEach(function (VT) { if (parteDe(VT) === pi + 1) fazVideoTema(VT, false); });
        if ((pt.perguntas || []).length) { fazConversa(pt.perguntas, null, nConv); nConv += pt.perguntas.length; }
        var EQ = pt.enquete;
        if (EQ && (EQ.opcoes || []).length >= 2) {
          var ops = EQ.opcoes.slice(0, 4), larg = AP ? (ops.length === 4 ? 324 : 400) : ops.length === 4 ? 340 : 420;
          novo('enquete', h2(es ? '¡Vota!' : 'Class vote!') + '<div style="position:absolute;left:250px;right:250px;top:200px;font:800 56px/1.2 \'' + T + '\'">' + esc(EQ.pergunta || '') + '</div>' +
            '<div style="position:absolute;' + (AP ? 'left:56px;right:452px' : 'left:120px;right:120px') + ';top:380px;bottom:70px;display:flex;gap:' + (AP ? 28 : 34) + 'px;justify-content:center;align-items:stretch">' +
            ops.map(function (o) { var u2 = o.img ? imgDe(o.img) : '';
              return '<button type="button" class="ft-op ft-voto" data-n="0" style="width:' + larg + 'px;border:5px solid ' + p.sec + ';border-radius:36px;background:' + cartao + ';color:' + p.txt + ';display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:30px 20px 26px;font-family:inherit">' +
                (u2 ? '<div style="width:220px;height:220px;border-radius:50%;background:url(&quot;' + esc(u2) + '&quot;) center/cover"></div>' : '<img alt="" src="' + ico(base, o.icone || 'sparkles') + '" onerror="this.remove()" style="width:210px;height:210px">') +
                '<div style="font:800 46px/1.15 \'' + B + '\';text-align:center">' + esc(o.texto || '') + '</div>' +
                '<div style="width:100%;height:22px;border-radius:11px;background:rgba(127,127,127,.2);overflow:hidden"><div class="ft-voto-barra" style="height:100%;width:0;background:' + p.dest + ';transition:width .3s"></div></div>' +
                '<div class="ft-voto-n" style="font:900 70px/1 \'' + T + '\';color:' + p.dest + '">0</div></button>'; }).join('') + '</div>', false, false);
          /* os dados da enquete, para o voto pelo celular (o Hub manda ao portal da aula ao vivo) */
          slides[slides.length - 1].ajuda = EQ.ajuda;
          slides[slides.length - 1].enquete = { pergunta: EQ.pergunta || '', opcoes: ops.map(function (o) { return o.texto || ''; }) };
        }
        if (pt.simulacao) fazSimulacao(pt.simulacao);
        var DN = pt.dinamica;
        if (DN && (DN.passos || []).length) {
          /* com o cartão de palavras a lista fica mais estreita: a letra desce só se os passos não couberem */
          var kD = 1; if (AP && !MAD) while (kD > .7 && DN.passos.reduce(function (a, ps) { var t = (String(ps).length > 90 ? 50 : 58) * kD; return a + Math.max(86, Math.ceil(String(ps).length * t * .53 / 1230) * t * 1.2) + 36; }, 0) > 830) kD -= .04;
          novo('dinamica', h2(DN.titulo || (es ? 'Dinámica' : 'Group challenge')) +
            (DN.minutos ? '<div style="position:absolute;right:120px;top:70px">' + chip('⏱ ' + DN.minutos + (es ? ' min para prepararse' : ' min to prepare'), p.dest, sobreDest) + '</div>' : '') +
            '<div style="position:absolute;' + (MAD ? 'left:200px;right:200px;top:225px' : AP ? 'left:110px;right:470px;top:230px' : 'left:250px;right:250px;top:250px') + '">' + DN.passos.map(function (ps, k) {
              var tq = MAD ? 72 : 86;   /* no pergaminho cada passo ganha borda e respiro: letra um pouco menor para os 5 passos caberem */
              return '<div data-e="' + (k + 1) + '" class="ft-off" style="display:flex;gap:24px;align-items:center;margin-bottom:' + (MAD ? '16px;padding:10px 22px;' + PAP : '36px') + '"><span style="flex:none;width:' + tq + 'px;height:' + tq + 'px;border-radius:24px;background:' + p.dest + ';color:' + sobreDest + ';font:800 ' + (MAD ? 42 : 50) + 'px \'' + T + '\';display:flex;align-items:center;justify-content:center">' + (k + 1) + '</span><span style="font-size:' + (MAD ? (String(ps).length > 90 ? 44 : 50) : Math.round((String(ps).length > 90 ? 50 : 58) * kD)) + 'px;font-weight:800;line-height:1.2">' + esc(ps) + '</span></div>'; }).join('') + '</div>', false, false);
          slides[slides.length - 1].ajuda = DN.ajuda;
        }
        if (CHV && +CHV.parte === pi + 1) { fazChave(CHV); chvFeito = true; }
      });
    } else if (!cp && !vida) fazConversa(L.conversation || [], rot.pw);
    /* o Report back (06/12/2026), como no desenho por atividade: os começos de frase um por clique */
    if (REPORT && !cp && !vida && !pele && (PT.length || (L.conversation || []).length)) {
      novo('dinamica', h2(REPORT_T) + '<div style="position:absolute;right:120px;top:70px">' + chip(REPORT_K, p.dest, sobreDest) + '</div>' +
        '<div style="position:absolute;' + (MAD ? 'left:200px;right:200px;top:240px' : 'left:250px;right:250px;top:270px') + '">' + REPORT_F.map(function (ps, k) {
          return '<div data-e="' + (k + 1) + '" class="ft-off" style="display:flex;gap:24px;align-items:center;margin-bottom:' + (MAD ? '18px;padding:12px 22px;' + PAP : '40px') + '"><span style="flex:none;width:86px;height:86px;border-radius:24px;background:' + p.dest + ';color:' + sobreDest + ';font:800 50px \'' + T + '\';display:flex;align-items:center;justify-content:center">' + (k + 1) + '</span><span style="font-size:64px;font-weight:800;line-height:1.2">' + esc(ps) + '</span></div>'; }).join('') + '</div>', false, false);
      slides[slides.length - 1].report = true;
    }
    /* 6. o jogo: um item por slide, opções clicáveis (o professor toca e a tela diz); o clique seguinte revela a certa */
    function fazJogo(jogo, titJogo) {
    if (jogo.length) {
      divisor(titJogo, 2);
      jogo.forEach(function (g, gi) {
        var titJ = vida ? '' : h2(titJogo + ' · ' + (gi + 1) + '/' + jogo.length);
        if (g.type === 'order' || g.type === 'match' || g.type === 'type_in') { jogoNovo(g, titJ); return; }
        if (figJogo(g) && g.type !== 'listen') { jogoFigura(g, titJ); return; }
        /* OUÇA E ESCOLHA (item 6, 27/11/2026): a pergunta é um áudio (voz neural, api/voz.js do portal, tocada pela
           conversacao.html por FiskTema.aoOuvir); o 🔊 toca de novo, e a revelação mostra o que foi dito */
        var ouve = g.type === 'listen' && g.audio;
        novo('jogo', titJ +
          (ouve ? '<div style="position:absolute;left:250px;right:250px;top:250px;display:flex;align-items:center;gap:44px">' +
              '<button type="button" class="ft-ouvir" data-ouvir="' + esc(g.audio) + '" style="flex:none;width:200px;height:200px;border-radius:50%;border:0;cursor:pointer;background:' + p.dest + ';color:' + sobreDest + ';font-size:96px;box-shadow:0 12px 30px rgba(0,0,0,.18)">🔊</button>' +
              '<div style="font:800 ' + (String(g.question).length > 50 ? 62 : 76) + 'px/1.2 \'' + T + '\'">' + falas(g.question) + '</div></div>' +
              /* ⚠️ nada de opacity no style deste elemento: a opacidade escrita no elemento vence o .ft-off e a frase (que
                 em "o que você ouviu?" É a resposta) aparecia na foto da pergunta dos celulares (bancada, 27/11/2026) */
              '<div data-e="1" class="ft-off" style="position:absolute;left:250px;right:250px;top:475px;font:700 50px/1.25 \'' + B + '\';font-style:italic"><span style="color:' + p.txt + ';filter:opacity(.85)">“' + esc(g.audio) + '”</span></div>'
            : '<div style="position:absolute;left:250px;right:250px;top:270px;font:800 ' + tamFala(g.question, String(g.question).length > 70 && !partesFala(g.question) ? 74 : 90, 1420, (g.options || []).length > 3 ? 205 : 300) + 'px/1.2 \'' + T + '\'">' + falas(g.question) + '</div>') +
          '<div data-jogo="' + (+g.correctIndex || 0) + '" style="position:absolute;left:250px;right:250px;top:' + ((g.options || []).length > 3 ? 500 : 600) + 'px;' + ((g.options || []).length > 3 ? 'display:grid;grid-template-columns:1fr 1fr' : 'display:flex') + ';gap:' + ((g.options || []).length > 3 ? 28 : 40) + 'px">' + (g.options || []).map(function (o, i) {
            /* a letra encolhe com a alternativa mais longa: duas linhas de 64 px empurravam o "Correct!" para cima dos botões */
            var maior = Math.max.apply(null, (g.options || []).map(function (x) { return String(x).length; }).concat([1])), fsOp = maior > 22 ? 46 : maior > 14 ? 54 : 64;
            return '<button type="button" class="ft-op" data-op="' + i + '" style="flex:1;font:800 ' + fsOp + 'px \'' + B + '\';border-radius:30px;padding:34px 20px;background:' + cartao + ';color:' + p.txt + ';border:5px solid ' + p.sec + '">' + 'abcdef'[i] + ') ' + esc(o) + '</button>'; }).join('') + '</div>' +
          '<div class="ft-msg" style="position:absolute;left:250px;right:250px;top:' + ((g.options || []).length > 3 ? 905 : (g.options || []).some(function (x) { return String(x).length > 22; }) ? 880 : 830) + 'px;text-align:center;font-size:56px;font-weight:900"></div>' +
          '<span data-e="1" class="ft-off ft-revela" hidden></span>' +
          /* a explicação da resposta (o "False – the harp is" do Countries) aparece com a revelação */
          (g.explanation ? '<div data-e="1" class="ft-off" style="position:absolute;left:250px;right:250px;bottom:40px;text-align:center;font:800 46px/1.25 \'' + B + '\'"><span style="background:#fff;color:#16365c;border:3px solid #16365c;border-radius:18px;padding:12px 28px;display:inline-block">💡 ' + esc(g.explanation) + '</span></div>' : '') +
          (g.source ? '<div style="position:absolute;left:250px;bottom:40px;font-size:26px;font-weight:700;opacity:.55">' + esc(g.source) + '</div>' : ''));
        /* o item cru, para o jogo clicável no celular dos alunos (conversacao.html → portal api/aula.js) */
        slides[slides.length - 1].jogo = { pergunta: String(g.question || ''), opcoes: (g.options || []).map(String), certa: +g.correctIndex };
        if (ouve) slides[slides.length - 1].jogo.ouvir = String(g.audio);
      });
    }
    }
    if (CHV && !chvFeito) fazChave(CHV);
    if (!cp && !vida) fazJogo(L.languageGame || [], rot.jogo);
    /* o Everyday Life: o jogo vem antes da conversa, como no PowerPoint */
    if (vida) { fazJogo(L.languageGame || [], rot.jogo); fazConversa(L.conversation || [], rot.pw); }
    /* VEJA E DIGA O NOME (Pedro, 05/12/2026, o Camping do NR: "o jogo é ver a IMAGEM e dizer qual é a palavra"):
       item.imagem = um ícone Fluent do Hub (só o nome), "#id" de L.imagens ou data:image. A figura ocupa o quadro da
       esquerda; à direita, a pergunta e as opções em coluna (múltipla escolha) ou a resposta revelada no clique (type_in). */
    function figJogo(g) {
      var u = g && g.imagem; if (!u || typeof u !== 'string') return '';
      if (u.charAt(0) === '#' || /^(data:image\/|https:\/\/)/.test(u)) return imgDe(u);
      return /^[a-z0-9-]{2,60}$/.test(u) ? ico(base, u) : '';
    }
    function quadroFig(g) {
      return '<div style="position:absolute;left:190px;top:230px;width:660px;height:660px;border-radius:40px;background:' + cartao + ';border:8px solid ' + p.sec + ';box-shadow:0 18px 40px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center">' +
        '<img alt="" src="' + esc(figJogo(g)) + '" style="width:500px;height:500px;object-fit:contain;filter:drop-shadow(0 18px 22px rgba(0,0,0,.25))"></div>';
    }
    function jogoFigura(g, titJ) {
      var ops = g.options || [], maior = Math.max.apply(null, ops.map(function (x) { return String(x).length; }).concat([1])), fsOp = maior > 24 ? 46 : maior > 16 ? 54 : 62;
      var q = String(g.question || '');
      novo('jogo', titJ + quadroFig(g) +
        /* a pergunta e as opções numa coluna só: pergunta de duas linhas empurra as opções, nunca fica por baixo delas */
        '<div style="position:absolute;left:930px;right:200px;top:230px;display:flex;flex-direction:column;gap:30px">' +
        '<div style="font:800 ' + (q.length > 60 ? 54 : q.length > 26 ? 62 : 76) + 'px/1.15 \'' + T + '\'">' + falas(q) + '</div>' +
        '<div data-jogo="' + (+g.correctIndex || 0) + '" style="display:flex;flex-direction:column;gap:22px">' + ops.map(function (o, i) {
          return '<button type="button" class="ft-op" data-op="' + i + '" style="text-align:left;font:800 ' + fsOp + 'px \'' + B + '\';border-radius:30px;padding:24px 34px;background:' + cartao + ';color:' + p.txt + ';border:5px solid ' + p.sec + '">' + 'abcdef'[i] + ') ' + esc(o) + '</button>'; }).join('') + '</div></div>' +
        '<div class="ft-msg" style="position:absolute;left:930px;right:200px;top:' + (ops.length > 3 ? 935 : 900) + 'px;text-align:center;font-size:56px;font-weight:900"></div>' +
        '<span data-e="1" class="ft-off ft-revela" hidden></span>' +
        (g.explanation ? '<div data-e="1" class="ft-off" style="position:absolute;left:930px;right:200px;bottom:30px;text-align:center;font:800 40px/1.25 \'' + B + '\'">💡 ' + esc(g.explanation) + '</div>' : ''));
      slides[slides.length - 1].jogo = { pergunta: q, opcoes: ops.map(String), certa: +g.correctIndex };
    }
    /* OS TIPOS NOVOS DO JOGO (item 7, Pedro 27/11/2026). No dado da aula, todos usam "options" (o editor do Conversation
       Maker só sabe editar lista): order = as palavras NA ORDEM CERTA; match = "palavra = par"; type_in = as respostas
       aceitas, a primeira é a que aparece. Na TV ninguém clica: o clique seguinte revela, como na múltipla escolha. O
       embaralhamento é DETERMINÍSTICO (pela pergunta e pelas palavras), porque a TV e a foto dos celulares saem de dois
       decks montados à parte e precisam mostrar a mesma ordem. */
    function jogoNovo(g, titJ) {
      var ops = (g.options || []).map(function (x) { return String(x == null ? '' : x).trim(); }).filter(Boolean), q = String(g.question || '');
      var caixa = 'background:' + cartao + ';border:5px solid ' + p.sec + ';border-radius:26px;color:' + p.txt;
      var verde = 'background:#31A889;color:#fff;border-radius:26px;box-shadow:0 0 0 12px rgba(49,168,137,.22)';
      var perg = '<div style="position:absolute;left:250px;right:250px;top:250px;font:800 ' + (q.length > 70 ? 64 : 78) + 'px/1.2 \'' + T + '\'">' + falas(q) + '</div>';
      var fonte = g.source ? '<div style="position:absolute;left:250px;bottom:40px;font-size:26px;font-weight:700;opacity:.55">' + esc(g.source) + '</div>' : '';
      var revela = '<span data-e="1" class="ft-off ft-revela" hidden></span>';
      if (g.type === 'order') {
        var emb = embaralha(ops.map(function (x, i) { return i; }), q + '|' + ops.join(' '));
        /* a letra encolhe com a frase, para as palavras caberem numa linha (duas, no máximo); a resposta e o gráfico
           ficam sempre EMBAIXO delas (mesma coluna), nunca por cima (achado na bancada com 6 palavras, 27/11/2026) */
        var tam = ops.join('').length + ops.length * 3, fsO = tam > 60 ? 44 : tam > 44 ? 50 : tam > 32 ? 56 : 64;
        novo('jogo', titJ + perg + '<div data-jogo2 style="position:absolute;left:250px;right:250px;top:420px;display:flex;flex-direction:column;gap:34px;align-items:center">' +
          '<div style="display:flex;flex-wrap:wrap;gap:20px;justify-content:center">' +
          emb.map(function (i) { return '<span style="' + caixa + ';font:800 ' + fsO + 'px \'' + B + '\';padding:' + Math.round(fsO * 0.3) + 'px ' + Math.round(fsO * 0.5) + 'px">' + esc(ops[i]) + '</span>'; }).join('') + '</div>' +
          '<div data-e="1" class="ft-off" style="align-self:stretch;text-align:center;font:800 ' + Math.min(70, fsO + 6) + 'px/1.2 \'' + T + '\';padding:22px 40px;' + verde + '">✔ ' + esc(ops.join(' ')) + '</div></div>' + fonte);
        slides[slides.length - 1].jogo = { tipo: 'ordem', pergunta: q, opcoes: emb.map(function (i) { return ops[i]; }), certa: ops.slice() };
        return;
      }
      if (g.type === 'match') {
        var pares = ops.map(function (x) { var k = x.indexOf('='); return k > 0 ? [x.slice(0, k).trim(), x.slice(k + 1).trim()] : null; }).filter(function (x) { return x && x[0] && x[1]; }).slice(0, 6);
        var ord = embaralha(pares.map(function (x, i) { return i; }), q + '|' + ops.join('|'));
        var certa = pares.map(function (x, i) { return ord.indexOf(i); }), alt = pares.length > 4 ? 96 : 116, fs = pares.length > 4 ? 50 : 58;
        var linha = function (txt, extra) { return '<div style="' + caixa + ';height:' + (alt - 18) + 'px;display:flex;align-items:center;gap:20px;padding:0 30px;font:800 ' + fs + 'px \'' + B + '\'">' + extra + '<span style="flex:1">' + esc(txt) + '</span></div>'; };
        var tag = function (t, cor) { return '<b style="flex:none;width:64px;height:64px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:38px;background:' + cor + ';color:#fff">' + t + '</b>'; };
        novo('jogo', titJ + '<div style="position:absolute;left:250px;right:250px;top:200px;font:800 60px/1.2 \'' + T + '\'">' + falas(q) + '</div>' +
          '<div data-jogo2 style="position:absolute;left:250px;right:250px;top:310px;display:grid;grid-template-columns:1fr 1fr;column-gap:80px;row-gap:18px">' +
          pares.map(function (pr, i) {
            return linha(pr[0], tag(i + 1, p.dest) + '<span data-e="1" class="ft-off" style="order:3;flex:none;' + verde + ';border-radius:18px;padding:6px 18px;font-size:' + (fs - 8) + 'px">→ ' + 'ABCDEF'.charAt(certa[i]) + '</span>') +
              linha(pares[ord[i]][1], tag('ABCDEF'.charAt(i), p.prim));
          }).join('') + '</div>' + fonte);
        slides[slides.length - 1].jogo = { tipo: 'pares', pergunta: q, opcoes: pares.map(function (x) { return x[0]; }), direita: ord.map(function (i) { return pares[i][1]; }), certa: certa };
        return;
      }
      /* type_in (com figura: a figura à esquerda, a resposta escondida à direita, revelada no clique) */
      if (figJogo(g)) {
        novo('jogo', titJ + quadroFig(g) + '<div style="position:absolute;left:930px;right:200px;top:260px;font:800 ' + (q.length > 40 ? 62 : 76) + 'px/1.15 \'' + T + '\'">' + falas(q) + '</div>' +
          '<div data-jogo2 style="position:absolute;left:930px;right:200px;top:560px;height:170px;' + caixa + ';border-style:dashed;display:flex;align-items:center;justify-content:center;font:800 66px \'' + B + '\'"><span style="opacity:.35">✍️ ?</span></div>' +
          '<div data-e="1" class="ft-off" style="position:absolute;left:930px;right:200px;top:560px;height:170px;display:flex;align-items:center;justify-content:center;text-align:center;font:800 ' + (String(ops[0] || '').length > 16 ? 58 : 76) + 'px/1.1 \'' + T + '\';' + verde + '">' + esc(ops[0] || '') + '</div>' + fonte);
        slides[slides.length - 1].jogo = { tipo: 'digitar', pergunta: q, opcoes: [], certa: ops.slice(0, 6) };
        return;
      }
      novo('jogo', titJ + perg + '<div data-jogo2 style="position:absolute;left:420px;right:420px;top:560px;height:150px;' + caixa + ';border-style:dashed;display:flex;align-items:center;justify-content:center;font:800 66px \'' + B + '\'">' +
        '<span style="opacity:.35">✍️</span></div>' +
        '<div data-e="1" class="ft-off" style="position:absolute;left:420px;right:420px;top:560px;height:150px;display:flex;align-items:center;justify-content:center;font:800 72px \'' + T + '\';' + verde + '">' + esc(ops[0] || '') + '</div>' + fonte);
      slides[slides.length - 1].jogo = { tipo: 'digitar', pergunta: q, opcoes: [], certa: ops.slice(0, 6) };
    }
    /* 7. revisão: o português primeiro, o inglês no clique (fora quando a lista não é de tradução: as Buddy Talks
       treinam pronúncia, e "/t/ → walked" não é revisão) */
    if (voc.length && !L.semRevisao) {
      var longaR = voc.some(function (v) { return String(v.word).length > 14 || String(v.translation).length > 16; }), colsR = longaR ? 3 : 4;
      var tam = function (t, larg, max) { var m = Math.max.apply(null, String(t).split(/\s+/).map(function (x) { return x.length; })); return Math.max(26, Math.min(max, Math.floor(larg / (0.72 * m)))); };
      novo('revisao', h2(rot.rev) + '<div style="position:absolute;left:250px;right:250px;top:240px;display:grid;grid-template-columns:repeat(' + colsR + ',minmax(0,1fr));gap:24px">' + voc.map(function (v, i) {
        var larg = longaR ? 400 : 280;
        return '<div data-carta="' + (i + 1) + '" style="background:' + cartao + ';border-radius:26px;padding:24px 28px;border:4px solid ' + p.sec + ';cursor:pointer;min-height:170px"><div style="font-size:' + tam(v.translation, larg, 44) + 'px;font-weight:700;color:' + legivel(p.dest, r.escuro ? p.fundo : '#ffffff') + '">' + esc(v.translation) + '</div><div data-e="' + (i + 1) + '" class="ft-trad ft-off" style="font:800 ' + tam(v.word, larg, 54) + 'px/1.1 \'' + T + '\';color:' + p.prim + ';margin-top:10px">' + esc(v.word) + '</div></div>'; }).join('') + '</div>');
    }
    /* 8. avaliação e fechamento (com o balão da FISK) */
    if ((L.evaluation || []).length) novo('avaliacao', h2(rot.av) + '<div style="position:absolute;left:' + (pele ? 120 : 250) + 'px;right:' + (pele ? 820 : 250) + 'px;top:260px">' + L.evaluation.map(function (q, j) {
      return '<div data-e="' + (j + 1) + '" class="ft-off" style="font-size:64px;font-weight:800;line-height:1.2;margin-bottom:' + (MAD ? '34px;padding:16px 30px;' + PAP : '50px') + '">' + esc(q.question) + '</div>'; }).join('') + '</div>');
    /* a avaliação no celular dos alunos (27/11/2026): as perguntas cruas, a nota e o comentário saem de lá */
    if ((L.evaluation || []).length) slides[slides.length - 1].aval = L.evaluation.map(function (q) { return String(q.question || ''); });
    if (vida) novo('fechamento', vCapa(), true);
    else if (cp) novo('fechamento', cpPainel('<div style="font:900 120px/1.05 \'' + T + '\';text-align:center">' + esc(rot.fim) + '</div>' +
      '<img alt="FISK" src="' + base + 'assets/fisk-marca.png" style="height:96px;margin-top:60px;align-self:center">', 860, 'align-items:center') + cpPino(PA.capaLocal), true, PA.capa);
    else if (pele && false) novo('fechamento', '<div style="position:absolute;left:100px;top:0;bottom:0;width:1100px;display:flex;align-items:center;justify-content:center"><div style="font:800 130px/1.05 \'' + T + '\';color:#38bdf8;text-align:center">' + esc(rot.fim) + '</div></div>' +
      '<div style="position:absolute;left:70px;bottom:60px;background:#fff;border-radius:18px;padding:14px 22px"><img alt="FISK" src="' + base + 'assets/fisk-marca.png" style="height:90px;display:block"></div>');
    else if (!pele) novo('fechamento', '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><div style="font:800 ' + (posterDe('fechamento') ? 112 : 150) + 'px/1.05 \'' + T + '\';color:' + p.prim + ';text-align:center;max-width:1300px">' + esc(rot.fim) + '</div></div>' +
      (L.creditos ? '<div style="position:absolute;right:' + (SELO ? 500 : 240) + 'px;bottom:36px;max-width:1100px;text-align:right;font:600 22px/1.35 \'' + B + '\';opacity:.75">' + (es ? 'Imágenes: ' : 'Images: ') + esc(String(L.creditos).slice(0, 400)) + '</div>' : ''), true);

    poePalavras();
    slides.forEach(function (s) { s.es = es; ligar(s); });   /* es: o "Correct!" do jogo sai na língua da aula */
    poeSelo(slides, SELO);
    /* nas Buddy Talks, o urso mora no canto de baixo à direita dos slides grandes: lá o balão sobe para o canto de cima */
    if (pele) slides.forEach(function (s0) { if (/^(capa|introducao|fechamento|objetivos|avaliacao|material)$/.test(s0.tipo)) s0.logo = 'right:30px;top:24px;width:180px'; });
    poeLogo(slides, base, LOGO_TEMA);
    return { slides: slides, receita: r };
  }

  /* ══ A SÉRIE "YOUTUBERS" (Pedro, 28/11/2026: refazer sem descaracterizar a arte) ═══════════════════════════════════
     Montador próprio, porque a série tem blocos que as outras não têm (Group Discussion, Pronunciation Practice com o
     "REPEAT THESE WORDS!", diálogos para completar, frases para desembaralhar, cartões de vocabulário português →
     inglês). A cara é a do PowerPoint: fundos vermelho YouTube, cinza-escuro, preto e vinho; a faixa do cabeçalho do
     YouTube no topo, o logo FISK no canto e a barra vermelha embaixo; títulos de seção em branco, caixa alta. As imagens
     da série ficam em youtubers/img/. design.pele = 'youtuber'. */
  function montaYt(L, design, base, T, B) {
    var Y = L.yt || {}, img = base + (design.imgs || 'youtubers/img/'), F = Y.fotos || {}, slides = [];
    var COR = { vermelho: '#DC0505', cinza: '#404040', preto: '#0D0D0D', vinho: '#580000' }, AMAR = '#FFC000', AZUL = '#00B0F0';
    var u = function (n) { return /^https?:|^\//.test(String(n)) ? String(n) : img + n; };
    function novoY(tipo, cor, corpo) {
      var el = document.createElement('div'); el.className = 'ft-s';
      el.style.cssText = 'background:' + (COR[cor] || cor) + ';color:#ffffff;font-family:"' + B + '",sans-serif';
      el.innerHTML = '<div style="position:absolute;left:0;right:0;top:0;height:52px;background:#fff url(&quot;' + img + 'topo.jpg&quot;) left center/auto 100% no-repeat"></div>' +
        '<img alt="FISK" src="' + img + 'fisk.jpg" style="position:absolute;right:18px;top:6px;height:40px">' +
        '<div style="position:absolute;left:0;right:0;bottom:0;height:26px;background:#C00000"></div>' + corpo;
      var et = 0; [].forEach.call(el.querySelectorAll('[data-e]'), function (x) { et = Math.max(et, +x.getAttribute('data-e')); });
      slides.push({ tipo: tipo, etapas: et, el: el });
      return slides[slides.length - 1];
    }
    var tit = function (t, sub, tam) { return '<div style="position:absolute;left:80px;right:80px;top:52px;bottom:26px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">' +
      '<div style="font:900 ' + (tam || 150) + 'px/1.08 \'' + T + '\';text-transform:uppercase">' + esc(t) + '</div>' + (sub ? '<div style="font:500 52px/1.3 \'' + B + '\';margin-top:30px">' + esc(sub) + '</div>' : '') + '</div>'; };
    var ouvir = function (w, cor) { return '<button type="button" class="ft-ouvir" data-ouvir="' + esc(w) + '" title="Ouvir" style="flex:none;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;background:' + (cor || '#C00000') + ';color:#fff;font-size:28px;line-height:1;vertical-align:middle">🔊</button>'; };
    /* perguntas numeradas, uma por clique, com as respostas-modelo embaixo (em amarelo no vinho, como no original) */
    function perguntas(tipo, cor, lista, corResp, porSlide) {
      for (var k = 0; k < lista.length; k += porSlide) (function (grupo, n0) {
        novoY(tipo, cor, '<div style="position:absolute;left:90px;right:90px;top:90px;bottom:60px;display:flex;flex-direction:column;justify-content:center">' + grupo.map(function (q, j) {
          return '<div data-e="' + (j + 1) + '" class="ft-off" style="display:flex;gap:22px;margin-bottom:34px"><span style="flex:none;font:600 60px/1.2 \'' + B + '\'">' + (n0 + j + 1) + '.</span><div><div style="font:600 60px/1.2 \'' + B + '\'">' + esc(q[0]) + '</div>' +
            q.slice(1).map(function (r) { return '<div style="font:italic 500 50px/1.3 \'' + B + '\';color:' + corResp + ';margin-top:6px">' + esc(r) + '</div>'; }).join('') + '</div></div>'; }).join('') + '</div>');
      })(lista.slice(k, k + porSlide), k);
    }

    /* 1. capa: a tela do vídeo, com o painel preto do logo "YouTuber" e o título */
    var capa = '<div style="position:absolute;inset:0;background:#fff url(&quot;' + esc(u(F.capa || F.video || 'topo.jpg')) + '&quot;) center/cover no-repeat"></div>' +
      '<div style="position:absolute;left:0;top:0;width:1080px;height:760px;background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
      '<img alt="YouTuber" src="' + img + 'logo.png" style="width:820px">' +
      '<div style="font:600 70px/1.15 \'' + B + '\';margin-top:30px;text-align:center;padding:0 40px">' + esc(Y.capaTitulo || L.coverTitle || '') + '</div></div>';
    novoY('capa', '#ffffff', capa);
    /* 2. material, objetivos e introdução */
    novoY('material', 'vermelho', '<div style="position:absolute;left:90px;right:90px;top:100px;text-align:center"><div style="font:500 110px/1.1 \'' + B + '\'">MATERIAL NEEDED</div>' +
      '<div style="text-align:left;display:inline-block;margin-top:50px;font:500 60px/1.5 \'' + B + '\'">' + (Y.material || ['PowerPoint activity']).map(function (m, i) { return (i + 1) + '. ' + esc(m); }).join('<br>') + '</div>' +
      '<div style="margin-top:70px;font:500 60px \'' + B + '\'">LENGTH: ' + esc(String(Y.duracao || '20 minutes').toUpperCase()) + '</div></div>');
    if ((Y.objetivos || []).length) novoY('objetivos', 'cinza', '<div style="position:absolute;left:90px;right:90px;top:100px;text-align:center"><div style="font:500 110px/1.1 \'' + B + '\'">AIMS OF THE <span style="color:#ff2a2a">ACTIVITY</span></div>' +
      '<div style="text-align:left;display:inline-block;margin-top:60px">' + Y.objetivos.map(function (o, i) { return '<div data-e="' + (i + 1) + '" class="ft-off" style="font:500 70px/1.4 \'' + B + '\'">• ' + esc(o) + '</div>'; }).join('') + '</div></div>');
    if (Y.intro) {
      novoY('divisor', 'vermelho', tit('Introduction', '', 190));
      var fotosIntro = [F.intro].concat((F.outras || []).filter(function (x) { return !/capa|topo/.test(x); }).slice(0, 2)).filter(Boolean);
      novoY('introducao', 'vermelho', '<div style="position:absolute;left:80px;right:80px;top:80px;height:420px;display:flex;gap:40px;align-items:center;justify-content:center">' +
        fotosIntro.map(function (f) { return '<img alt="" src="' + esc(u(f)) + '" style="max-height:400px;max-width:620px;border:6px solid #fff;border-radius:8px">'; }).join('') + '</div>' +
        '<div style="position:absolute;left:100px;right:100px;top:530px;bottom:50px;display:flex;align-items:center;justify-content:center;text-align:center;font:500 ' + (String(Y.intro).length > 300 ? 50 : 58) + 'px/1.35 \'' + B + '\'">' + esc(Y.intro) + '</div>');
    }
    /* 3. o vídeo (o player do Drive nasce no toque do professor, como no Countries) */
    var VD = Y.video || {};
    if (VD.drive || VD.youtube) {
      var sv = novoY('video', 'preto', '<div style="position:absolute;left:70px;top:90px;width:560px;bottom:60px;display:flex;flex-direction:column;justify-content:center;text-align:center"><div style="font:900 96px/1.05 \'' + T + '\'">WATCH THE VIDEO</div>' +
        (VD.instrucao ? '<div style="font:500 44px/1.35 \'' + B + '\';margin-top:30px">' + esc(VD.instrucao) + '</div>' : '') + '</div>' +
        '<div class="ft-video" data-drive="' + esc(VD.drive || '') + '" data-youtube="' + esc(VD.youtube || '') + '" style="position:absolute;left:680px;top:110px;width:1180px;height:664px;border-radius:12px;overflow:hidden;background:#000 url(&quot;' + esc(u(F.video || F.capa || 'topo.jpg')) + '&quot;) center/cover;cursor:pointer">' +
        '<div class="ft-video-capa" style="position:absolute;inset:0;background:rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px">' +
        '<div style="width:210px;height:150px;border-radius:40px;background:#FF0000;color:#fff;font-size:96px;display:flex;align-items:center;justify-content:center;padding-left:12px">▶</div>' +
        '<div style="font:800 54px \'' + B + '\';text-shadow:0 4px 14px rgba(0,0,0,.7);padding:0 30px;text-align:center">' + esc(VD.nome || '') + '</div></div></div>' +
        (VD.inicio ? '<div style="position:absolute;left:680px;top:800px;font:600 40px \'' + B + '\'">⏱ ' + esc(VD.inicio) + '</div>' : ''));
      sv.video = { drive: String(VD.drive || ''), youtube: String(VD.youtube || ''), legendado: String(VD.legendado || ''), offline: !!VD.offline };
    }
    /* 4. depois do vídeo: Group Discussion */
    if ((Y.discussao || []).length) { novoY('divisor', 'cinza', tit('Group Discussion', '', 170)); perguntas('conversa', 'vermelho', Y.discussao, '#ffffff', 2); }

    var feitoJogo = false, feitoVocab = false;
    function blocoJogo() {
      if (feitoJogo || !(Y.jogo || []).length) return; feitoJogo = true;
      novoY('divisor', 'cinza', tit('Language Practice', 'Choose the best alternative.', 140));
      Y.jogo.forEach(function (g) {
        var linhas = String(g.q).split(/\s*\|\s*/);
        var s = novoY('jogo', 'preto', '<div style="position:absolute;left:90px;right:90px;top:100px;font:500 66px/1.4 \'' + B + '\'">' + linhas.map(esc).join('<br>') + '</div>' +
          '<div style="position:absolute;left:90px;right:90px;top:' + (linhas.length > 1 ? 330 : 260) + 'px;border-top:3px solid #fff"></div>' +
          '<div data-jogo="' + (+g.correct || 0) + '" style="position:absolute;left:90px;top:' + (linhas.length > 1 ? 370 : 300) + 'px;width:1000px;display:flex;flex-direction:column;gap:18px">' + (g.options || []).map(function (o, i) {
            return '<button type="button" class="ft-op" data-op="' + i + '" style="text-align:left;font:500 62px \'' + B + '\';border-radius:60px;padding:12px 34px;background:transparent;color:#fff;border:4px solid rgba(255,255,255,.35)">' + (i + 1) + '. ' + esc(o) + '</button>'; }).join('') + '</div>' +
          '<div class="ft-msg" style="position:absolute;left:90px;top:900px;font-size:54px;font-weight:900"></div>' +
          '<span data-e="1" class="ft-off ft-revela" hidden></span>' +
          (g.dica ? '<div data-e="1" class="ft-off" style="position:absolute;right:120px;top:560px;background:#009A00;color:#fff;border-radius:90px;padding:26px 60px;font:500 50px/1.2 \'' + B + '\';transform:rotate(-8deg);max-width:620px;text-align:center">' + esc(g.dica) + '</div>' : ''));
        s.jogo = { pergunta: linhas.join(' '), opcoes: (g.options || []).map(String), certa: +g.correct };
      });
    }
    function blocoVocab() {
      if (feitoVocab || !(Y.vocab || []).length) return; feitoVocab = true;
      novoY('divisor', 'preto', tit('Vocabulary Practice', 'Guess the word in English and repeat.', 140));
      Y.vocab.forEach(function (v, i) {
        var s = novoY('vocabulario', 'vinho', '<div style="position:absolute;left:80px;right:80px;top:110px;text-align:center;font:500 110px/1.1 \'' + B + '\'">' + esc(v[1] || '') + '</div>' +
          '<div data-e="1" class="ft-off" style="position:absolute;left:80px;right:80px;top:620px;display:flex;gap:30px;align-items:center;justify-content:center"><span style="font:500 120px/1.1 \'' + B + '\';color:' + AMAR + '">' + esc(v[0]) + '</span>' + ouvir(v[0]) + '</div>');
        if (i === Y.vocab.length - 1) s.vocab = Y.vocab.map(function (x) { return String(x[0]); });
      });
    }
    function repetir(p, pares) {
      novoY('divisor', 'preto', tit(p.titulo || 'Pronunciation Practice', p.instrucao || 'Repeat the words after the teacher', 130));
      var itens = p.itens || [];
      for (var k = 0; k < itens.length; k += 6) novoY('pratica', 'preto', '<div style="position:absolute;left:80px;width:1100px;top:90px;bottom:60px;display:flex;flex-direction:column;justify-content:center;gap:26px">' +
        itens.slice(k, k + 6).map(function (it) { var w = pares ? it[0] : it, n = pares ? it[1] : '';
          return '<div style="display:flex;align-items:center;gap:24px">' + ouvir(w) + '<div><div style="font:500 64px/1.1 \'' + B + '\'">' + esc(w) + '</div>' + (n ? '<div style="font:italic 500 40px/1.25 \'' + B + '\';color:' + AZUL + '">' + esc(n) + '</div>' : '') + '</div></div>'; }).join('') + '</div>' +
        '<div style="position:absolute;right:90px;top:200px;width:560px;height:640px;background:#C00000;display:flex;align-items:center;justify-content:center;text-align:center;font:500 96px/1.25 \'' + B + '\'">REPEAT<br>THESE<br>WORDS!</div>');
    }
    function bloco(p) {
      var t = p.tipo;
      if (t === 'repetir') return repetir(p, false);
      if (t === 'pronuncia' || t === 'expressoes') return repetir(p, true);
      if (t === 'nota') {
        if (/jogo/.test(p.instrucao || '')) return blocoJogo();
        if (/vocab/.test(p.instrucao || '')) return blocoVocab();
        return novoY('nota', 'cinza', tit(p.titulo || '', p.instrucao || '', 110));
      }
      if (t === 'revisao') {
        novoY('divisor', 'preto', tit(p.titulo || 'Do you remember?', p.instrucao || '', 140));
        return (p.itens || []).forEach(function (it) { novoY('revisao', 'vinho', '<div style="position:absolute;left:80px;right:80px;top:110px;text-align:center;font:500 96px/1.15 \'' + B + '\'">' + esc(it[0]) + '</div>' +
          '<div data-e="1" class="ft-off" style="position:absolute;left:80px;right:80px;top:620px;display:flex;gap:30px;align-items:center;justify-content:center"><span style="font:500 110px/1.1 \'' + B + '\';color:' + AMAR + '">' + esc(it[1]) + '</span>' + ouvir(it[1]) + '</div>'); });
      }
      novoY('divisor', 'cinza', tit(p.titulo || 'Language Practice', p.instrucao || '', 130));
      var itens = p.itens || [];
      if (t === 'dialogos') for (var k = 0; k < itens.length; k += 2) novoY('pratica', 'preto', '<div style="position:absolute;left:100px;right:100px;top:90px;bottom:60px;display:flex;flex-direction:column;justify-content:center">' +
        itens.slice(k, k + 2).map(function (d, j) { return '<div data-e="' + (j + 1) + '" class="ft-off" style="margin-bottom:70px;font:500 64px/1.45 \'' + B + '\'">' + d.map(esc).join('<br>') + '</div>'; }).join('') + '</div>');
      else if (t === 'desembaralhar') itens.forEach(function (d) { novoY('pratica', 'preto', '<div style="position:absolute;left:100px;right:100px;top:200px;text-align:center;font:500 80px/1.3 \'' + B + '\'">' + esc(d[0]) + '</div>' +
        '<div data-e="1" class="ft-off" style="position:absolute;left:100px;right:100px;top:560px;text-align:center;font:italic 600 80px/1.3 \'' + B + '\';color:' + AMAR + '">' + esc(d[1]) + '</div>'); });
      else if (t === 'completar') for (var c = 0; c < itens.length; c += 2) novoY('pratica', 'vinho', '<div style="position:absolute;left:100px;right:100px;top:90px;bottom:60px;display:flex;flex-direction:column;justify-content:center;gap:90px">' +
        itens.slice(c, c + 2).map(function (f, j) { return '<div data-e="' + (j + 1) + '" class="ft-off" style="font:500 78px/1.3 \'' + B + '\'">' + esc(f) + '</div>'; }).join('') + '</div>');
      else if (t === 'figuras') for (var g2 = 0; g2 < itens.length; g2 += 4) novoY('pratica', 'preto', '<div style="position:absolute;left:80px;right:80px;top:90px;bottom:60px;display:grid;grid-template-columns:repeat(4,1fr);gap:30px;align-items:center">' +
        itens.slice(g2, g2 + 4).map(function (f, j) { return '<div style="text-align:center"><img alt="" src="' + esc(u(f[1])) + '" style="width:100%;height:440px;object-fit:contain;background:#fff;border-radius:12px">' +
          '<div data-e="' + (j + 1) + '" class="ft-off" style="margin-top:24px;font:600 52px \'' + B + '\';color:' + AMAR + '">' + esc(f[0]) + '</div></div>'; }).join('') + '</div>');
    }
    var prat = Y.pratica || [], pron = prat.filter(function (p) { return /^(repetir|pronuncia|expressoes)$/.test(p.tipo); }), resto = prat.filter(function (p) { return pron.indexOf(p) < 0; });
    pron.forEach(bloco);
    /* 5. Pair Conversation (no vinho, respostas em amarelo) */
    if ((Y.conversa || []).length) { novoY('divisor', 'preto', tit('Pair', '', 220).replace('</div></div>', '</div><div style="font:500 80px \'' + B + '\'">CONVERSATION</div></div>')); perguntas('conversa', 'vinho', Y.conversa, AMAR, 2); }
    (Y.warmup || []).length && perguntas('conversa', 'vinho', Y.warmup, AMAR, 2);
    resto.forEach(bloco);
    blocoJogo(); blocoVocab();
    /* 6. Activity Evaluation (no celular também, com nota e comentário) */
    if ((Y.avaliacao || []).length) {
      novoY('divisor', 'preto', tit('Activity Evaluation', '', 150));
      perguntas('avaliacao', 'vermelho', Y.avaliacao, '#ffffff', 2);
      slides[slides.length - 1].aval = Y.avaliacao.map(function (q) { return String(q[0]); });
    }
    return slides;
  }

  /* O VÍDEO COM E SEM LEGENDA (Pedro, 22/12/2026: "legenda burnada dentro do vídeo, e daí com botão de with e without
     subtitles... deve abrir sem legenda e o professor liga se precisar"): L.video.legendado = id do Drive da cópia com a
     legenda gravada na imagem; L.video.drive é a cópia limpa. O Hub entrega a cópia guardada no computador por
     FiskTema.aoVideo(id) → Promise de url ('' se não tem): aí toca no <video>, sem internet, e trocar de cópia continua do
     mesmo segundo. Sem ela, entra o player do Drive (o Google não deixa outra página tocar o arquivo direto), e trocar de
     cópia recomeça o vídeo. */
  function videoLegenda(v, s) {
    var com = false, vd = null, url = {}, vez = 0, rot = s.es ? ['Sin subtítulos', 'Con subtítulos'] : ['Without subtitles', 'With subtitles'];
    function id() { return com ? s.video.legendado : s.video.drive; }
    var cx = document.createElement('div'); cx.className = 'ft-leg';
    rot.forEach(function (t, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = t;
      b.addEventListener('click', function (ev) { ev.stopPropagation(); b.blur(); if (com === !!i) return; com = !!i; pinta(); troca(); });
      cx.appendChild(b);
    });
    cx.addEventListener('click', function (ev) { ev.stopPropagation(); });
    function pinta() { [].forEach.call(cx.children, function (b, i) { b.setAttribute('aria-pressed', String(com === !!i)); }); }
    if (!s.video.legendado) cx.style.display = 'none';   /* música: uma versão só (L.video.offline), sem o botão */
    pinta(); v.appendChild(cx);
    function endereco(d) {
      if (!url[d]) url[d] = Promise.resolve(raiz.FiskTema && raiz.FiskTema.aoVideo ? raiz.FiskTema.aoVideo(d) : '').catch(function () { return ''; }).then(function (u) { if (!u) delete url[d]; return u || ''; });
      return url[d];
    }
    function reserva() {   /* o player do Drive: sem o mesmo segundo, mas o botão continua valendo */
      if (vd) { vd.remove(); vd = null; }
      var f = v.querySelector('iframe') || document.createElement('iframe');
      f.src = 'https://drive.google.com/file/d/' + encodeURIComponent(id()) + '/preview'; f.allow = 'autoplay; fullscreen; encrypted-media'; f.setAttribute('allowfullscreen', '');
      f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000'; if (!f.parentNode) v.insertBefore(f, cx);
    }
    function troca() {
      if (v.querySelector('iframe')) { reserva(); return; }
      if (!vd) return;
      var t = vd.currentTime || 0, parado = vd.paused && t > 0, minha = ++vez;
      endereco(id()).then(function (u) {
        if (minha !== vez || !vd) return;
        if (!u) { reserva(); return; }
        vd.onloadedmetadata = function () { if (minha !== vez) return; if (t) vd.currentTime = Math.min(t, vd.duration || t); if (!parado) { var p = vd.play(); if (p && p.catch) p.catch(function () {}); } };
        vd.onerror = function () { if (minha === vez) reserva(); };
        vd.src = u;
      });
    }
    v.addEventListener('keydown', function (ev) { if (ev.key !== 'Escape') ev.stopPropagation(); });   /* espaço e setas no player não passam o slide */
    v.addEventListener('click', function (ev) {
      ev.stopPropagation(); if (vd || v.querySelector('iframe')) return;
      vd = document.createElement('video'); vd.controls = true; vd.playsInline = true; vd.setAttribute('controlslist', 'nodownload nofullscreen'); vd.disablePictureInPicture = true;
      vd.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;background:#000';
      v.insertBefore(vd, cx); var c = v.querySelector('.ft-video-capa'); if (c) c.remove(); v.classList.add('ft-tocando');
      var sai = document.createElement('button'); sai.type = 'button'; sai.className = 'ft-vsai'; sai.textContent = s.es ? '✕ Volver a la diapositiva' : '✕ Voltar ao slide';
      sai.addEventListener('click', function (e2) { e2.stopPropagation(); if (document.fullscreenElement === v) document.exitFullscreen().catch(function () {}); });
      v.appendChild(sai); troca();
      if (v.requestFullscreen) v.requestFullscreen().catch(function () {});
    });
  }

  /* o que é clicável dentro do slide: as cartas do vocabulário e as opções do jogo */
  function ligar(s) {
    var el = s.el;
    /* a enquete: cada clique soma um voto (shift-clique ou botão direito tira um); as barras mostram a proporção.
       Na aula ao vivo, os votos dos CELULARES chegam em data-cel (o Hub escreve e avisa com o evento ft-votos) e somam
       com os da mão do professor */
    var votos = el.querySelectorAll('.ft-voto');
    function vale(b) { return (+b.getAttribute('data-n') || 0) + (+b.getAttribute('data-cel') || 0); }
    function contaVotos() {
      var tot = 0; [].forEach.call(votos, function (b) { tot += vale(b); });
      [].forEach.call(votos, function (b) { var n = vale(b); b.querySelector('.ft-voto-n').textContent = n; b.querySelector('.ft-voto-barra').style.width = (tot ? Math.round(100 * n / tot) : 0) + '%'; });
    }
    if (votos.length) el.addEventListener('ft-votos', contaVotos);
    [].forEach.call(votos, function (b) {
      function muda(d, ev) { ev.preventDefault(); ev.stopPropagation(); b.setAttribute('data-n', Math.max(0, +b.getAttribute('data-n') + d)); contaVotos(); }
      b.addEventListener('click', function (ev) { muda(ev.shiftKey ? -1 : 1, ev); });
      b.addEventListener('contextmenu', function (ev) { muda(-1, ev); });
    });
    [].forEach.call(el.querySelectorAll('[data-carta]'), function (c) {
      c.addEventListener('click', function (ev) { ev.stopPropagation(); var t = c.querySelector('.ft-trad'); if (t) t.classList.remove('ft-off'); });
    });
    [].forEach.call(el.querySelectorAll('.ft-audio'), function (b) {
      b.addEventListener('click', function (ev) { ev.stopPropagation(); if (raiz.FiskTema && raiz.FiskTema.aoAudio) raiz.FiskTema.aoAudio(+b.getAttribute('data-audio'), b, el); });
    });
    [].forEach.call(el.querySelectorAll('.ft-ouvir,.ft-pal-w'), function (b) {   /* .ft-pal-w: as palavras do cartão; classe própria porque o PDF esconde os .ft-ouvir */
      b.addEventListener('click', function (ev) { ev.stopPropagation(); if (raiz.FiskTema && raiz.FiskTema.aoOuvir) raiz.FiskTema.aoOuvir(b.getAttribute('data-ouvir'), b); });
    });
    /* O VÍDEO (Countries): o player só nasce no toque do professor, para a foto dos celulares e o deck guardado não
       abrirem o vídeo do Drive à toa. A cópia do Drive (da escola, sem anúncio) vem antes do YouTube. */
    [].forEach.call(el.querySelectorAll('.ft-video'), function (v) {
      if (s.video && s.video.drive && (s.video.legendado || s.video.offline)) { videoLegenda(v, s); return; }
      v.addEventListener('click', function (ev) {
        ev.stopPropagation(); if (v.querySelector('iframe')) return;
        var d = v.getAttribute('data-drive'), y = v.getAttribute('data-youtube'), f = document.createElement('iframe');
        f.src = d ? 'https://drive.google.com/file/d/' + encodeURIComponent(d) + '/preview' : 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(y) + '?autoplay=1&rel=0';
        f.allow = 'autoplay; fullscreen; encrypted-media'; f.setAttribute('allowfullscreen', ''); f.referrerPolicy = 'strict-origin-when-cross-origin';   /* o YouTube recusa (erro 153) player sem origem */
        f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000';
        v.appendChild(f); var c = v.querySelector('.ft-video-capa'); if (c) c.remove();
        /* TELA CHEIA (Pedro, 05/12/2026: "o vídeo não consegue ficar em tela cheia dentro do slide"): o toque no ▶ já abre o
           player na tela toda; o ✕ volta ao slide (exitFullscreen sai só deste nível: a apresentação continua em tela cheia) */
        var sai = document.createElement('button'); sai.type = 'button'; sai.className = 'ft-vsai'; sai.textContent = s.es ? '✕ Volver a la diapositiva' : '✕ Voltar ao slide';
        sai.addEventListener('click', function (e2) { e2.stopPropagation(); if (document.fullscreenElement === v) document.exitFullscreen().catch(function () {}); });
        v.appendChild(sai);
        if (v.requestFullscreen) v.requestFullscreen().catch(function () {});
      });
    });
    var j = el.querySelector('[data-jogo]');
    if (j) {
      var certa = +j.getAttribute('data-jogo'), msg = el.querySelector('.ft-msg');
      [].forEach.call(j.querySelectorAll('.ft-op'), function (b) {
        b.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var i = +b.getAttribute('data-op');
          if (i === certa) { var nova = !b.classList.contains('ft-certa'); b.classList.add('ft-certa'); msg.textContent = (s.vis ? '' : '🎉 ') + (s.es ? '¡Correcto!' : 'Correct!'); msg.style.color = '#31A889'; if (nova && !ev.ftRevela) festa(el); }
          else { b.classList.remove('ft-errada'); void b.offsetWidth; b.classList.add('ft-errada'); msg.textContent = (s.vis ? '' : '✗ ') + (s.es ? '¡Inténtalo de nuevo!' : 'Try again!'); msg.style.color = '#dc2626'; }
          msg.classList.add('on');
        });
      });
    }
  }
  /* O ACERTO COMEMORA (Pedro, 27/11/2026: "tocar um sino de conquista e estourar confetes"): um sino curto feito na hora
     pelo próprio navegador (sem arquivo de som) e confete por cima do slide. FiskTema.som = false desliga o sino
     (testes, reunião); quem prefere menos movimento no sistema não recebe o confete. */
  var CHAVES = {};   /* o placar de cada chaveamento (fazChave), fora do deck: a TV e a foto do celular leem o mesmo */
  var ctxSom = null;
  function sino() {
    if (raiz.FiskTema && raiz.FiskTema.som === false) return;
    try {
      ctxSom = ctxSom || new (window.AudioContext || window.webkitAudioContext)();
      var t = ctxSom.currentTime;
      [[880, 0], [1318.5, .12], [1760, .24]].forEach(function (n) {
        var o = ctxSom.createOscillator(), g = ctxSom.createGain();
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0, t + n[1]); g.gain.linearRampToValueAtTime(.22, t + n[1] + .02); g.gain.exponentialRampToValueAtTime(.001, t + n[1] + .9);
        o.connect(g); g.connect(ctxSom.destination); o.start(t + n[1]); o.stop(t + n[1] + 1);
      });
    } catch (e) {}
  }
  function confete(el) {
    try { if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
    var c = document.createElement('canvas'); c.width = 1920; c.height = 1080;
    c.style.cssText = 'position:absolute;inset:0;width:1920px;height:1080px;pointer-events:none;z-index:20';
    el.appendChild(c);
    var g = c.getContext('2d'), cores = ['#31A889', '#facc15', '#ec4899', '#3b82f6', '#f97316', '#a855f7'], ps = [];
    for (var k = 0; k < 180; k++) ps.push({ x: 960 + (Math.random() - .5) * 400, y: 640, vx: (Math.random() - .5) * 34, vy: -Math.random() * 34 - 12, r: Math.random() * 6.3, vr: (Math.random() - .5) * .4, w: 14 + Math.random() * 14, h: 8 + Math.random() * 10, cor: cores[k % cores.length] });
    var t0 = performance.now();
    (function passo(t) {
      g.clearRect(0, 0, 1920, 1080);
      ps.forEach(function (q) { q.vy += .9; q.vx *= .99; q.x += q.vx; q.y += q.vy; q.r += q.vr; g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.fillStyle = q.cor; g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); g.restore(); });
      if (t - t0 < 2600) requestAnimationFrame(passo); else c.remove();
    })(t0);
  }
  function festa(el) { sino(); confete(el); }
  /* aplica a etapa: tudo com data-e <= etapa aparece; no jogo, a etapa 1 revela a opção certa (sem festa: quem
     comemora é o acerto clicado, não a resposta revelada) */
  function mostrar(deck, i, etapa) {
    var s = deck.slides[i]; if (!s) return;
    if (s.chave) s.chave.aplica();
    [].forEach.call(s.el.querySelectorAll('[data-e]'), function (x) { x.classList.toggle('ft-off', +x.getAttribute('data-e') > etapa); });
    var j = s.el.querySelector('[data-jogo]');
    if (j && etapa >= 1) { var b = j.querySelector('[data-op="' + j.getAttribute('data-jogo') + '"]'); if (b) b.dispatchEvent(Object.assign(new MouseEvent('click', { bubbles: true }), { ftRevela: true })); }
  }
  function encaixar(el, caixa) {
    var w = caixa.clientWidth, h = caixa.clientHeight, k = Math.min(w / 1920, h / 1080);
    el.style.transform = 'scale(' + k + ')'; el.style.position = 'absolute'; el.style.left = ((w - 1920 * k) / 2) + 'px'; el.style.top = ((h - 1080 * k) / 2) + 'px';
  }
  /* O PDF DE BACKUP (Pedro, 27/11/2026: "para mostrar futuramente no computador de novo"; o jogo "em dois slides
     separados, um só com a pergunta e o outro mostrando a resposta"). Cada slide entra com tudo revelado; cada item do
     jogo entra duas vezes. Desenha no próprio navegador (html-to-image + pdf-lib, pelo jsDelivr) e devolve os bytes. */
  function paginas(deck) {
    var out = [];
    deck.slides.forEach(function (s, i) {
      if (s.tipo === 'jogo') { out.push({ i: i, etapa: 0 }); out.push({ i: i, etapa: 1 }); }
      else out.push({ i: i, etapa: s.etapas });
    });
    return out;
  }
  function carregaScript(src, global) {
    return new Promise(function (ok, erro) {
      if (window[global]) return ok();
      var e = document.createElement('script'); e.src = src; e.onload = function () { ok(); }; e.onerror = function () { erro(new Error('não carregou ' + src)); }; document.head.appendChild(e);
    });
  }
  function gerarPdf(deck, aoAndar) {
    return carregaScript('https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js', 'htmlToImage')
      .then(function () { return carregaScript('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', 'PDFLib'); })
      .then(function () { return document.fonts && document.fonts.ready; })
      .then(function () {
        var pags = paginas(deck), palco = document.createElement('div');
        palco.style.cssText = 'position:fixed;left:-30000px;top:0;width:1920px;height:1080px;overflow:hidden';
        document.body.appendChild(palco);
        var imgs = [], cadeia = Promise.resolve();
        pags.forEach(function (pg, k) {
          cadeia = cadeia.then(function () {
            var s = deck.slides[pg.i], el = s.el, antes = el.style.cssText;
            palco.innerHTML = ''; palco.appendChild(el);
            el.style.transform = 'none'; el.style.left = '0px'; el.style.top = '0px';
            [].forEach.call(el.querySelectorAll('.ft-op'), function (b) { b.classList.remove('ft-certa', 'ft-errada'); });
            var msg = el.querySelector('.ft-msg'); if (msg) msg.classList.remove('on');
            [].forEach.call(el.querySelectorAll('canvas'), function (c) { c.remove(); });   /* confete ainda caindo não vai para o PDF */
            el.querySelectorAll('[data-e]').forEach(function (x) { x.style.transition = 'none'; });
            mostrar(deck, pg.i, pg.etapa);
            if (s.chave) s.chave.vazia();   /* o PDF leva a chave vazia, para a turma preencher de novo */
            return new Promise(function (r) { setTimeout(r, 80); })
              .then(function () { return window.htmlToImage.toJpeg(el, { width: 1920, height: 1080, pixelRatio: 1, quality: 0.85, cacheBust: false }); })
              .then(function (url) { imgs.push(url); if (s.chave) s.chave.aplica(); el.style.cssText = antes; el.querySelectorAll('[data-e]').forEach(function (x) { x.style.transition = ''; }); if (aoAndar) aoAndar(k + 1, pags.length); });
          });
        });
        return cadeia.then(function () {
          palco.remove();
          return window.PDFLib.PDFDocument.create().then(function (pdf) {
            var c2 = Promise.resolve();
            imgs.forEach(function (url) {
              c2 = c2.then(function () { return pdf.embedJpg(url); }).then(function (img) { var page = pdf.addPage([960, 540]); page.drawImage(img, { x: 0, y: 0, width: 960, height: 540 }); });
            });
            return c2.then(function () { return pdf.save(); });
          });
        });
      });
  }
  /* A FOTO DE UM CLIQUE para o celular dos alunos (27/11/2026): o slide i na etapa dada, como JPEG de "largura" px.
     Use um deck SÓ para fotos (outro montar), porque o slide sai da tela por um instante: o da TV não pode piscar. */
  var fotoFila = Promise.resolve();
  function foto(deck, i, etapa, largura) {
    var r = fotoFila.then(function () {
      return carregaScript('https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js', 'htmlToImage');
    }).then(function () { return document.fonts && document.fonts.ready; }).then(function () {
      var s = deck.slides[i]; if (!s) throw new Error('sem o slide ' + (i + 1));
      var palco = document.createElement('div'), el = s.el;
      palco.style.cssText = 'position:fixed;left:-30000px;top:0;width:1920px;height:1080px;overflow:hidden';
      document.body.appendChild(palco); palco.appendChild(el);
      el.style.transform = 'none'; el.style.position = 'absolute'; el.style.left = '0px'; el.style.top = '0px';
      el.querySelectorAll('[data-e]').forEach(function (x) { x.style.transition = 'none'; });
      [].forEach.call(el.querySelectorAll('.ft-op'), function (b) { b.classList.remove('ft-certa', 'ft-errada'); });
      var msg = el.querySelector('.ft-msg'); if (msg) msg.classList.remove('on');
      [].forEach.call(el.querySelectorAll('canvas'), function (c) { c.remove(); });
      var som = raiz.FiskTema.som; raiz.FiskTema.som = false; mostrar(deck, i, etapa); raiz.FiskTema.som = som;
      return new Promise(function (ok) { setTimeout(ok, 60); })
        .then(function () {
          /* onde cada opção do jogo está desenhada (frações do slide): o celular põe a área de toque em cima dela */
          /* a enquete também: o aluno toca na opção em cima da foto do slide */
          if (s.enquete) { var e0 = el.getBoundingClientRect(); s.enquete.areas = [].map.call(el.querySelectorAll('.ft-voto'), function (b) {
            var r = b.getBoundingClientRect(), f = function (v, t) { return Math.round(v / t * 10000) / 10000; };
            return [f(r.left - e0.left, 1920), f(r.top - e0.top, 1080), f(r.width, 1920), f(r.height, 1080)]; }); }
          if (s.jogo) { var b0 = el.getBoundingClientRect(); s.jogo.areas = [].map.call(el.querySelectorAll('.ft-op'), function (b) {
            var r = b.getBoundingClientRect(), f = function (v, t) { return Math.round(v / t * 10000) / 10000; };
            return [f(r.left - b0.left, 1920), f(r.top - b0.top, 1080), f(r.width, 1920), f(r.height, 1080)]; }); } var k = (largura || 1280) / 1920; return window.htmlToImage.toJpeg(el, { width: 1920, height: 1080, pixelRatio: k, quality: 0.75, cacheBust: false }); })
        .then(function (url) { palco.remove(); return url; }, function (e) { palco.remove(); throw e; });
    });
    fotoFila = r.catch(function () {});
    return r;
  }
  /* ═══ O AMBIENTE (Pedro, 20/12/2026: "efeito uau... uma experiência estética para os alunos diferente, sensorial"):
     a CAPA ganha uma camada animada do clima do tema (neve, confete, estrelas, mar, fogueira, folhas, vapor ou brilho).
     (O som ambiente sintetizado foi testado e recusado pelo Pedro no mesmo dia: se voltar, será com MP3 dele.)
     O clima vem de design.clima ('nenhum' desliga) ou das palavras do título e do tema. Quem pede movimento reduzido não vê
     a animação; o PDF e as fotos dos alunos saem sem ela. ═══ */
  var CLIMAS = [
    ['neve', /winter|snow|cold|ice age|frozen|christmas|natal|inverno|invierno|nieve|fr[ií]o|navidad/i],
    ['confete', /birthday|party|carniv|carnaval|celebrat|cumplea|fiesta|festa|new year|a[ñn]o nuevo|halloween|family day|wedding/i],
    ['estrelas', /space|planet|galax|star|moon|astronaut|universe|espacio|planeta|estrella|luna|galaxia/i],
    ['mar', /vacation|beach|summer|ocean|\bsea\b|travel|trip|vacaciones|viaje|playa|verano|island|surf/i],
    ['fogo', /camping|campfire|acampa|fogueira|fogata|bonfire|festa junina|s[aã]o jo[aã]o/i],
    ['folhas', /earth|nature|forest|garden|autumn|\bfall\b|tree|plant|animal|dog|cat\b|pet|naturaleza|tierra|perro|bosque/i],
    ['vapor', /breakfast|coffee|food|eating|cook|kitchen|restaurant|bistro|comida|desayuno|caf[eé]|tea\b|bakery/i]
  ];
  function climaDe(L, d) {
    if (d && d.clima) return d.clima === 'nenhum' ? '' : d.clima;
    var t = [L.coverTitle, L.topic, L.titulo, d && d.heroi].join(' ');
    for (var i = 0; i < CLIMAS.length; i++) if (CLIMAS[i][1].test(t)) return CLIMAS[i][0];
    return 'brilho';
  }
  function ambCss() {
    if (typeof document === 'undefined' || document.getElementById('ft-amb-css')) return;
    var st = document.createElement('style'); st.id = 'ft-amb-css';
    st.textContent = '.ft-amb{position:absolute;inset:0;overflow:hidden;pointer-events:none}' +
      '.ft-amb i{position:absolute;display:block;will-change:transform,opacity}' +
      '@keyframes ftCai{0%{transform:translate3d(0,-60px,0) rotate(0)}50%{transform:translate3d(var(--dx),540px,0) rotate(calc(var(--r) / 2))}100%{transform:translate3d(0,1160px,0) rotate(var(--r))}}' +
      '@keyframes ftConf{0%{transform:translate3d(0,-60px,0) rotateX(0) rotateZ(0)}100%{transform:translate3d(var(--dx),1160px,0) rotateX(var(--r)) rotateZ(var(--r))}}' +
      '@keyframes ftSobe{0%{transform:translate3d(0,0,0) scale(.6);opacity:0}15%{opacity:var(--o)}100%{transform:translate3d(var(--dx),-760px,0) scale(1.3);opacity:0}}' +
      '@keyframes ftPisca{0%,100%{opacity:.15;transform:scale(.6)}50%{opacity:1;transform:scale(1)}}' +
      '@keyframes ftCometa{0%{transform:translate3d(0,0,0) rotate(-24deg);opacity:0}4%{opacity:1}14%{transform:translate3d(-900px,400px,0) rotate(-24deg);opacity:0}100%{opacity:0;transform:translate3d(-900px,400px,0) rotate(-24deg)}}' +
      '@keyframes ftOnda{0%{transform:translate3d(0,0,0)}100%{transform:translate3d(-960px,0,0)}}' +
      '@keyframes ftBrilho{0%,100%{opacity:0;transform:scale(.3) rotate(0)}50%{opacity:1;transform:scale(1) rotate(90deg)}}' +
      '@media (prefers-reduced-motion: reduce){.ft-amb{display:none}}';
    document.head.appendChild(st);
  }
  function ambCamada(clima, p, base) {
    var sem = 7, rnd = function () { sem = (sem * 9301 + 49297) % 233280; return sem / 233280; }, h = '';
    var ani = function (nome, dur, atraso) { return 'animation:' + nome + ' ' + dur.toFixed(1) + 's linear ' + (-atraso).toFixed(1) + 's infinite;'; };
    var i, x, t, d;
    if (clima === 'neve') for (i = 0; i < 70; i++) { t = 6 + rnd() * 12; d = 9 + rnd() * 9;
      h += '<i style="left:' + (rnd() * 1920).toFixed(0) + 'px;top:0;width:' + (i % 5 ? t : t * 2.6).toFixed(1) + 'px;height:' + (i % 5 ? t : t * 2.6).toFixed(1) + 'px;' + (i % 5 ? 'border-radius:50%;background:radial-gradient(circle,#fff 35%,#BFDBFE);box-shadow:0 0 4px rgba(96,165,250,.55);' : 'background:url(&quot;' + ico(base, 'snowflake') + '&quot;) center/contain no-repeat;') + 'opacity:' + (.7 + rnd() * .3).toFixed(2) + ';--dx:' + (rnd() * 120 - 60).toFixed(0) + 'px;--r:' + (i % 5 ? 0 : 240) + 'deg;' + ani('ftCai', d, rnd() * d) + '"></i>'; }
    else if (clima === 'confete') { var cs = [p.prim, p.sec, p.dest, '#22C55E', '#38BDF8', '#F97316', '#EC4899'];
      for (i = 0; i < 80; i++) { d = 6 + rnd() * 7;
        h += '<i style="left:' + (rnd() * 1920).toFixed(0) + 'px;top:0;width:' + (14 + rnd() * 14).toFixed(0) + 'px;height:' + (8 + rnd() * 12).toFixed(0) + 'px;border-radius:' + (rnd() < .3 ? '50%' : '3px') + ';background:' + cs[i % cs.length] + ';--dx:' + (rnd() * 240 - 120).toFixed(0) + 'px;--r:' + (360 + rnd() * 720).toFixed(0) + 'deg;' + ani('ftConf', d, rnd() * d) + '"></i>'; } }
    else if (clima === 'estrelas') { for (i = 0; i < 90; i++) { t = 2 + rnd() * 4; d = 2 + rnd() * 4;
        h += '<i style="left:' + (rnd() * 1920).toFixed(0) + 'px;top:' + (rnd() * 1080).toFixed(0) + 'px;width:' + t.toFixed(1) + 'px;height:' + t.toFixed(1) + 'px;border-radius:50%;background:#FFF7D6;box-shadow:0 0 ' + (t * 2).toFixed(0) + 'px #FFF3B0;' + ani('ftPisca', d, rnd() * d) + '"></i>'; }
      for (i = 0; i < 2; i++) h += '<i style="left:' + (1300 + i * 420) + 'px;top:' + (60 + i * 140) + 'px;width:220px;height:3px;border-radius:3px;background:linear-gradient(90deg,#fff,rgba(255,255,255,0));' + ani('ftCometa', 9 + i * 4, i * 5) + '"></i>'; }
    else if (clima === 'mar') { var onda = function (cor, alt, y, dur, op) {
        return '<i style="left:0;bottom:' + y + 'px;width:3840px;height:' + alt + 'px;opacity:' + op + ';' + ani('ftOnda', dur, 0) + 'background:url(&quot;data:image/svg+xml,' +
          encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="960" height="' + alt + '" viewBox="0 0 960 ' + alt + '"><path d="M0 ' + alt * .35 + ' Q240 0 480 ' + alt * .35 + ' T960 ' + alt * .35 + ' V' + alt + ' H0Z" fill="' + cor + '"/></svg>') + '&quot;) repeat-x"></i>'; };
      h += onda('#7DD3FC', 90, 0, 14, .55) + onda('#38BDF8', 70, 0, 9, .5);
      for (i = 0; i < 26; i++) { t = 8 + rnd() * 18; d = 7 + rnd() * 8;
        h += '<i style="left:' + (rnd() * 1920).toFixed(0) + 'px;bottom:40px;width:' + t.toFixed(0) + 'px;height:' + t.toFixed(0) + 'px;border-radius:50%;border:2px solid rgba(255,255,255,.85);background:rgba(186,230,253,.25);--o:.9;--dx:' + (rnd() * 80 - 40).toFixed(0) + 'px;' + ani('ftSobe', d, rnd() * d) + '"></i>'; } }
    else if (clima === 'fogo') for (i = 0; i < 60; i++) { t = 6 + rnd() * 9; d = 4 + rnd() * 5;
      h += '<i style="left:' + (rnd() * 1920).toFixed(0) + 'px;bottom:-10px;width:' + t.toFixed(1) + 'px;height:' + t.toFixed(1) + 'px;border-radius:50%;background:' + (rnd() < .5 ? '#FDBA74' : '#FB923C') + ';box-shadow:0 0 14px 3px #F97316;--o:1;--dx:' + (rnd() * 160 - 80).toFixed(0) + 'px;' + ani('ftSobe', d, rnd() * d) + '"></i>'; }
    else if (clima === 'folhas') { var fs = ['leaf-fluttering-in-wind', 'maple-leaf', 'fallen-leaf'];
      for (i = 0; i < 18; i++) { t = 34 + rnd() * 30; d = 11 + rnd() * 8;
        h += '<i style="left:' + (rnd() * 1920).toFixed(0) + 'px;top:0;width:' + t.toFixed(0) + 'px;height:' + t.toFixed(0) + 'px;background:url(&quot;' + ico(base, fs[i % 3]) + '&quot;) center/contain no-repeat;opacity:.9;--dx:' + (rnd() * 300 - 150).toFixed(0) + 'px;--r:' + (180 + rnd() * 360).toFixed(0) + 'deg;' + ani('ftCai', d, rnd() * d) + '"></i>'; } }
    else if (clima === 'vapor') for (i = 0; i < 16; i++) { t = 90 + rnd() * 120; d = 8 + rnd() * 6;
      h += '<i style="left:' + (rnd() * 1920).toFixed(0) + 'px;bottom:-' + (t / 2).toFixed(0) + 'px;width:' + t.toFixed(0) + 'px;height:' + t.toFixed(0) + 'px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.9),rgba(253,224,160,.4) 45%,rgba(253,224,160,0) 70%);filter:blur(4px);--o:.7;--dx:' + (rnd() * 120 - 60).toFixed(0) + 'px;' + ani('ftSobe', d, rnd() * d) + '"></i>'; }
    else { var bs = [p.dest, p.prim, p.sec, '#ffffff'];
      for (i = 0; i < 34; i++) { t = 18 + rnd() * 26; d = 3 + rnd() * 4;
        h += '<i style="left:' + (rnd() * 1880).toFixed(0) + 'px;top:' + (rnd() * 1040).toFixed(0) + 'px;width:' + t.toFixed(0) + 'px;height:' + t.toFixed(0) + 'px;background:' + bs[i % bs.length] + ';clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%);' + ani('ftBrilho', d, rnd() * d) + '"></i>'; } }
    return h;
  }
  /* quantos elementos o fundo do slide tem (o texto vem depois deles) */
  function contaFundo(html) { if (!html) return 0; var x = document.createElement('div'); x.innerHTML = html; return x.children.length; }
  function poeAmbiente(d, L, design, opts) {
    if (!d || !d.slides || typeof document === 'undefined') return;
    var clima = climaDe(L, design); d.clima = clima; if (!clima) return;
    var capa = d.slides.filter(function (s) { return s.tipo === 'capa'; })[0]; if (!capa || !capa.el) return;
    ambCss();
    var p = (d.receita && d.receita.paleta) || { prim: '#c8102e', sec: '#111827', dest: '#FACC15' };
    var c = document.createElement('div'); c.className = 'ft-amb ft-amb-' + clima; c.setAttribute('aria-hidden', 'true');
    c.innerHTML = ambCamada(clima, p, opts.base || '');
    /* POR TRÁS DO TEXTO (22/12/2026): a camada entra logo depois do fundo do slide. Foto que cobre o slide inteiro conta
       como fundo, senão ela esconderia a animação. */
    var fs = capa.el.children, n = capa.fundoN || 0;
    while (fs[n] && !fs[n].textContent.trim() && /inset:\s*0|width:\s*(1920px|100%)/.test(fs[n].getAttribute('style') || '')) n++;
    capa.el.insertBefore(c, fs[n] || null);
  }
  raiz.FiskTema = { montar: montar, mostrar: mostrar, encaixar: encaixar, receita: receita, contraste: contraste, paginas: paginas, gerarPdf: gerarPdf, foto: foto, clima: climaDe, FONTES_OK: FONTES_OK };
})(typeof window !== 'undefined' ? window : this);
