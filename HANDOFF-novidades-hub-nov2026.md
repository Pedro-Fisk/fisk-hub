# Master handoff: as novidades do Hub, da Secretaria e do Portal (sessão de 27 a 29/11/2026)

Este documento é para abrir numa sessão NOVA e continuar as melhorias. Ele explica tudo o que a sessão de 27 a 29/11/2026 fez:
- o que já está no ar e o que ainda não está;
- as regras que valem para todas as novidades;
- o desenho que foi padronizado e onde ele mora no código;
- o que ficou pendente.

Leia antes o `CLAUDE.md` de cada repositório: `fisk-hub`, `portal-aluno-fisk` e `fisk-hub-backend`.

---

## 0. Antes de tudo: as regras do Pedro

1. **Nunca use o travessão** (o "em dash"), em texto, comentário, commit ou interface.
2. **Só publique (merge na `main`) quando o Pedro disser "pode publicar" ou "publica"**, sempre. Commitar e enviar para o ramo de trabalho pode.
3. **Todas as novidades ficam só para a direção até 18/01/2027.** O professor continua vendo o Hub como sempre foi. A trava está explicada na seção 2.
4. **Mostre antes de construir.** Quando o Pedro pede um desenho, ele quer mock-ups primeiro, quase sempre 4 opções, e escolhe ou mistura. Depois que ele escolhe, construa de verdade e mande a imagem conferida na bancada.
5. **Voz é sempre TTS neural** (`edge-tts` gerado offline, ou a Azure como reserva). Nunca a voz do navegador como o que o aluno ouve.
6. **O backend só sobe por `clasp`, numa sessão LOCAL.** O ambiente da nuvem não tem `clasp`. A nuvem escreve o código e um handoff, e o Pedro roda a implantação na sessão local (seção 8).
7. **Commits em português, sem acento no assunto**, no formato `tipo(escopo): descricao`. O corpo explica a decisão, e o rodapé leva as linhas `Co-Authored-By` e `Claude-Session`.
8. **Mexeu em `.js` ou `.css` local? Rode `node scripts/bump-version.js`** nos dois repositórios de front. O `.githooks/pre-push` roda o `conferir-publicacao.js` e recusa o push se algum `?v=` não bater.
9. **Ramo de trabalho:** `claude/handoff-jogo-clicavel-x3xura` nos três repositórios. Para publicar, abra o PR desse ramo para a `main` e faça o merge. Antes, junte a `origin/main` no ramo: o Pedro trabalha em outras sessões, e o conflito costuma ser só de carimbo `?v=`. Resolva rodando o `bump-version`.

---

## 1. O que está no ar e o que falta subir (estado em 29/11/2026, noite)

| repositório | no ar | esperando "pode publicar" |
|---|---|---|
| `fisk-hub` | tudo até o PR 68 | `499e35e`: segurança do cofre offline e do service worker. `4e0a7a0`: achados da revisão na Minha aula e a faixa azul clicável inteira. `2ab7576`: versão do conteúdo no nome da aula do celular |
| `portal-aluno-fisk` | tudo até o PR 324 | `46349679`: a validade do recado comparada pela data local. `6789d125`: o detalhe do erro sai da resposta, a voz é normalizada, o áudio do livro tem reserva, e tornar urgente na edição pede confirmação |
| `fisk-hub-backend` | os recados, o acervo e o `cmAudio` (implantados pelo Pedro numa sessão local) | `84fac50`: achados da revisão (validade, texto na planilha, sino da secretária, notas do acervo). Precisa de implantação por `clasp`: o roteiro está na seção 8 |

Os fronts **não dependem** do deploy do backend `84fac50`. Podem subir antes ou depois dele.

---

## 2. A trava "só a direção até janeiro"

- **Como funciona:**
  - a classe `fk-novo` no `<html>` é ligada por uma linha de pré-pintura logo depois do `<body>`. A condição é `fisk_prof.master || fisk_prof.viewingAs`;
  - no JS, a mesma decisão é a função `fiskNovidades()`, em `assets/fisk-shared.js`. Na Minha aula ela se chama `novidades()`;
  - todo CSS novo é prefixado com `html.fk-novo`;
  - todo elemento novo do HTML nasce escondido sem a classe, com `html:not(.fk-novo) … { display:none }` ou com o `display:none` de base e o `html.fk-novo` mostrando.
- **As 15 páginas com a linha de pré-pintura:** `index`, `turma-de-hoje`, `visao-geral`, `aluno`, `corretor-met`, `imprimir`, `2nd-chance`, `termo-atraso`, `counseling`, `centro-de-estudos`, `answer-keys`, `answer-keys-livro`, `answer-keys-provas`, `answer-keys-review`, `boletins`.
  - Página nova que for vestida precisa dessa linha **e** do `<link rel="stylesheet" href="assets/fk-novo.css?v=…">`.
- **ABRE A TODOS SOZINHO EM 18/01/2027** (Pedro, 30/12/2026: "Libera todas as novidades no dia 18.01"): a data está em `FISK_NOVIDADES_ABRE` (`fisk-shared.js`), na linha de pré-pintura das 19 páginas, em `CONV_ABRE_EM` e no `mostraDe` do Fisk Talks. O informativo na TV segue a mesma chave. Mudou a data? Mude em todos e rode `node scripts/testes/novidades-18-janeiro.test.js`.
- **Travas próprias, separadas desta:**
  - `CONV_ABRE_EM` (o cartão das Conversações: abre a todos sozinho em 18/01/2027) e `INFV_SO_DIRECAO` (o informativo na TV, que abre com as novidades), no `assets/index.js`;
  - `COORD` em `conversacao.html` (as séries só para a coordenação);
  - o service worker `sw-hub.js` só é registrado com `fiskNovidades()`, e é desligado para os outros.
- **O que já vale para TODOS os professores**, decidido pelo Pedro:
  - o "✕ Fechar" e o arrastar para fechar a Central de Informes no celular;
  - os textos do card Conversation Maker ("Crie Atividades Comunicativas completas e personalizadas") e da Conversação da Semana (AC);
  - o quadro dos aniversariantes, sem o "de segunda a domingo", sem itálico e com o recuo do "Semana que vem";
  - a regra "só quem publicou edita e tira do ar" nos informes da Secretaria.

---

## 3. O desenho padronizado (o "sistema" visual das novidades)

### Cores e peças

| peça | como é | onde |
|---|---|---|
| **Card vermelho da Fisk** (filtros, "Conectar ao card") | degradê `#b3151c → #d81f26 → #ef3b42`, animado devagar (`fkDegrade`), confete de bolinhas (radial-gradient branco e `#fde047`) com opacidade de 0,28 a 0,3, canto 18 px, sombra `rgba(216,31,38,.3)` | `assets/fk-novo.css` (`.fk-filtro`, `.fk-filtro-faixa`); Minha aula em `turma-de-hoje.css` (`.aula-filtro`) |
| **Balão da Fisk** | `assets/fisk-logo-balao-360.png`, girado -7°, com sombra, na 1ª coluna do card vermelho | `.fk-filtro.fk-balao` usa grade de 2 colunas e o balão é um `::after`, sem mexer no HTML; o que é lista leva `.fk-largo` e ocupa a largura toda; no celular (<640 px) o balão sai |
| **Pílula amarela** (o rótulo do card) | fundo `#fde047`, texto `#7c2d12`, 900, maiúsculas, `letter-spacing .06em`, raio 999 px, sombra embaixo | o `h2` do `.fk-filtro` vira a pílula; nos cards, `.cc-rot`, `.pl-tit`, `.ce-pill` e `.af-rot` |
| **Campos em pílula** | fundo branco, sem borda, raio 999 px, altura de 46 px, texto 900, sombra `0 4px 0 rgba(0,0,0,.15)`; rótulo em cima branco, maiúsculo e pequeno | `.fk-filtro select/input`; nas páginas de documento, `.fk-doc` (com `!important`, porque essas páginas têm estilo inline) |
| **Botão verde** (a ação principal da página) | `#31a889`, texto branco 900, sombra `0 4px 0 #1f7a63`, raio 999 px | `.btn-main`, `.verde`, `.cc-abre`, `.prio-grande`, `.af-ir`, `.af-trazer` |
| **Botão de vidro** (secundário em fundo colorido) | `rgba(255,255,255,.16)`, borda `1.5px rgba(255,255,255,.55)`, texto branco | `.btn-ghost` em `.fk-doc`, `.vidro`, "⋯ Mais" |
| **Cabeçalho de prateleira / seção** | emoji + título, `font-heading` 800, 1,15 rem, cor `#223e5a`, linha embaixo `2px #a8bfd2`; no escuro, `#e4e7ec` e `#344054` | home: `.prat-t`; Minha aula: `.th-prat`; Answer Keys: `.ak-secao h2` |
| **Card quadrado de ferramenta** | `aspect-ratio:1/1`, `overflow:hidden`, ícone de 46 a 50 px na cor `--accent` do card, subtítulo cortado em 3 a 4 linhas | home: `html.fk-novo .prat-grid .card`; Answer Keys e Boletins: `html.fk-novo main.boletins-grid .card`. Sem `--accent`, uma cor por posição (`--fk-c`) |
| **Faixa azul-marinho** (a cor da Minha aula) | degradê `#1e2f86 → #1d3685 → #2a4fbf` | o card Minha aula da home e a faixa da aula (`.th-faixa`) |
| **Amarelo das anotações** | degradê `#fde68a → #fcd34d → #fbbf24`, borda `#f59e0b`, pontinhos brancos e laranja | `.tn-box` na Minha aula |
| **Quadro "Da escola"** (os recados) | cartão branco com borda esquerda vermelha `#d81f26`, título vermelho maiúsculo | `.tn-rec` |
| **Verde do Centro de Estudos** | faixa `#047857 → #10b981 → #34d399`; cards grandes verde, azul (`#1d4ed8 → #3b82f6`) e roxo (`#7c3aed → #a855f7`) | `.ce-*` em `fk-novo.css` |
| **Cores por nível** (Conversações) | Kids rosa, Teens amarelo, Basic azul, Intermediate marrom, Advanced turquesa, Espanhol laranja, Espanhol avançado laranja mais escuro | `conversacao.html` (`n-*`, `n-es`, `n-es-adv`) |
| **Jovens e Adultos** | bolinha azul para Jovens, azul-escuro para Adultos | `.pf-Jovens`, `.pf-Adultos` em `conversacao.html` |

### Regras de desenho que o Pedro firmou

- **O botão principal de cada card fica no canto inferior DIREITO.** Na Minha aula, o "Ir para Conversações" e o "⚡ Ordenar por prioridade" ficam no mesmo lugar. O texto fica em cima, na mesma altura nos dois cards, e os botões numa faixa escura no pé (`.c-barra`, com `.c-esq` e `.c-dir`).
- **Botões secundários de ícone viram bolinhas**, como ↻ Recarregar e ? Ajuda.
- **Campos irmãos têm o mesmo tamanho.** Escola e Professor são iguais; Turma é mais largo.
- **Nada de `alert`/`confirm` novos na Secretaria.** Use os helpers do `CLAUDE.md` do portal.
- **`hidden` tem de vencer.** Toda vez que uma classe nova dá `display:flex` ou `display:grid`, confira se o `[hidden]` ainda esconde. Esse descuido já deu defeito três vezes: na Secretaria, no card da conversação e no Corretor MET.
- **Movimento:** as animações respeitam `prefers-reduced-motion`. O recolher e mostrar da Minha aula usa Web Animations, com 320 ms.

---

## 4. Página por página: o que foi feito

### 4.1 Home do Hub (`index.html`, `assets/index.js`, `assets/index.css`)
- **Disposição B fixa**: o "agora" fica em cima.
  - A próxima aula e o informativo ficam lado a lado, e a pesquisa interna e o informativo têm a mesma altura (132 px).
  - Os cards são todos quadrados e do mesmo tamanho, e os Links Úteis ficam alinhados com as ferramentas (`max-width:1240px`).
  - A classe é `body.hub-novo.lay-b`.
- **Central de Informes**: virou o sino 🔔 flutuante, que abre um painel por cima da página em qualquer largura.
  - Ela não pisca mais na coluna da direita.
  - O "_" fecha de volta no sino.
  - No celular há o "✕ Fechar" e o arrastar para a direita.
- **Buddy**: saiu da bolinha da home e virou o card **Buddy Helper**, na prateleira "Outras ferramentas", que abre `buddy.html` em outra aba.
  - Nas outras páginas a bolinha do Buddy continua.
- **Prateleiras**, mudadas por JS com `poeNa`, só para a direção:
  - "Enviar evidências" foi para "Em aula", logo depois do Centro de Estudos, com o ícone azul-escuro;
  - o "RAF temporário" foi para "Outras ferramentas";
  - saíram da prateleira o "Informativo do mês na TV" (o topo já tem a linha do informativo) e o "O que passou na TV". Esse registro deve ir para o Painel da Direção, o que ainda é pendente;
  - os quadros "Quem veio ao Centro de Estudos" e "Aniversariantes" começam numa linha própria.
- **Card Minha aula**:
  - arte azul com confete animado, bolinhas menores e mais transparentes;
  - a pílula amarela "Planners";
  - o brilho azul.
- **Informativo**: com o bloco recolhido, uma miniatura passa os slides (`#infvMini`, um iframe de `informativo-tv.html?embed=1&mini=1`).
- **Subtítulos das ferramentas**: voltaram; o da conversação ficou mais curto.

### 4.2 Minha aula (`turma-de-hoje.html`, `assets/turma-de-hoje.js`, `assets/turma-de-hoje.css`)

A estrutura, de cima para baixo, só para a direção:
1. **Faixa da aula** (`#thFaixa`, só com turma carregada).
   - Mostra só nível, dia e horário (`faixaTitulo`, que tira o professor e a sala).
   - Recolhe e mostra o topo inteiro, com animação suave. **A faixa toda é clicável.**
   - A escolha fica no aparelho, em `th:recolhido`.
   - Sem turma carregada, a faixa some e o topo volta.
2. **🔎 Filtro de turma**: o card vermelho com o balão.
   - Tem Escola, Professor(a), Turma e o botão **"Carregar ▶"**. Escolher a turma na lista não carrega; carregada, fica só um ✓ cinza redondo.
   - A busca "Outro aluno" fica com o "+ Trazer".
   - Os três botões que moravam aqui saíram (veja o item 5).
3. **Bloco do topo** (`#thTopo`), em duas colunas:
   - à esquerda, **💬 Atividade Comunicativa** (`#conv-card`), com a miniatura à direita e o botão no pé direito, e **📋 Ordem de atendimento** (`#fila`, card do Planejador), com a data, o "Salvar ordem" (texto branco) e o "⋯ Mais" à esquerda, e o ↻, o ? e o "⚡ Ordenar por prioridade" à direita. O "📥 Deixar esta aula offline" fica no título;
   - à direita, **📝 Anotações da turma** (`#thNota`), no amarelo, com salvamento automático. É o mesmo campo das turmas de Kids (`planoTurmaLe` e `planoTurmaMarca` com `nota`, por escola e turma, e vale a última).
     - Embaixo vem o quadro **📣 Da escola**, com os recados (seção 5).
     - No pé, **🙈 Esconder as anotações**, na largura do bloco. Ele esconde também as anotações da turma e os recados (`body.sem-obs`).
4. **Espaço maior** e **🗂️ Planners**: no título ficam o resumo (capa do livro · alunos · com Checking) e o **? Legenda**.
   - O nome do aluno ficou maior.
5. **Os três botões** saíram do filtro por JS, só para a direção.
   - Sem o bloco das Anotações, o Esconder vai para o título dos Planners (`obsLugar`). É o caso do Centro de Estudos, da turma do plano semanal e de quando nada foi carregado.
- **Aula offline**: o professor da direção deixa a aula guardada no computador, trancada com a senha, por 7 dias.
  - Os cliques sem internet entram na fila `th:fila:v1`: falta, presença, checking, anotação, nota, nota no card, ordem e as bolinhas.
  - A fila sobe sozinha quando a rede volta (`filaDrena`).
- **Regras da fila**, da revisão de 29/11:
  - o clique feito de novo com internet tira da fila o guardado do mesmo assunto (`filaTiraIgual`);
  - o contexto do clique (ontem, dia do plano, plantão) vai junto e não é recalculado (`postContexto`, `_fila`);
  - a aula guardada destrava quando a atualização falha.
- **Anotação da turma que não sobe**: fica em `tn:pend:<escola>|<turma>` e sobe na próxima vez. Só a leitura mais nova escreve no campo (`notaSeq`).
- **O professor comum** continua com o Planejador e o filtro antigos. O ramo `if (!novidades())` do `pintaFila` guarda o desenho de antes, inclusive o "?".

### 4.3 Conversações (`conversacao.html`, `assets/tema-slides.js`)
- **O desenho da página:**
  - hero padrão, com o subtítulo "As ACs (Atividades Comunicativas) previstas para cada semana";
  - carrossel das semanas de 4 em 4, com setas e arrasto, e o mês centrado com largura fixa;
  - cores por nível e ordem da progressão: kids, teens, basic jovens, basic adultos…;
  - títulos numa linha só (`ajustaTitulos`).
- **A atividade sugerida para a turma**: destacada, com a etiqueta embaixo.
  - Na turma mista, só conta o nível com pelo menos 2 alunos (`fiskPerfilDaTurma().niveis`).
- **Prateleiras**: "⭐ Atividade principal" e "✨ Atividade opcional". A opcional vem de uma subpasta "Opcional" dentro de English ou Español.
- **As séries Buddy Talks, Countries, Everyday Life e YouTubers** são o acervo interno da coordenação (`COORD`).
  - Os geradores ficam em `scripts/build-*.js`.
  - As vozes são neurais, em `<serie>/voz/`, geradas por `scripts/series-vozes.py` na sessão local. O `--listar` sai com 1 se faltar mp3.
- **Áudio do livro das Buddy Talks**: embutido em `buddy-talks/livro/<idDrive>.mp3`. As reservas são o Drive direto e, depois, `cmAudio`.
- **Voz sintética** removida de Tag Questions, Linking Pronouns, Weak Words, Two Little Sounds e Cat or Cake Advanced (`SEM_VOZ` em `build-buddy-talks.js`).
- **Na sala:**
  - cronômetro do pair work começando desligado;
  - sorteio de aluno e de duplas;
  - jogo clicável no celular do aluno (`portal-aluno-fisk/api/aula.js` e `aula.html`), com avaliação da aula e Fisk Dólares, cujo pagamento ainda não existe (seção 7).
- **Acervo dos professores**: uma categoria com as atividades que os outros professores mostraram no portal pelo Conversation Maker, com nota de 1 a 5 (`cmAcervo`, `cmNota`).
- **Nome da aula do celular** (desde a revisão): leva a versão do conteúdo (`aulaVersao`). A atividade corrigida não mostra mais slides velhos.

### 4.4 Outras páginas do Hub, vestidas em 29/11 (`assets/fk-novo.css`)
- **2nd Chance, Termo de Atraso e E-counseling**: o "Conectar ao card" no card vermelho com o balão (`fk-filtro fk-balao fk-doc`). A lista de alunos fica num cartão branco por baixo (`fk-largo`).
- **Radar do Aluno, Radar da Turma e Corretor MET**: já estavam vermelhos e ganharam o balão. A Central de Pedidos ficou sem ele, porque ali o vermelho é só a faixa de busca.
- **Centro de Estudos** (`centro-de-estudos.html`, bloco `.ce-novo`; a grade antiga fica escondida para a direção):
  - uma faixa verde explicando o que é o Centro de Estudos;
  - o quadro **"Agora no plantão"**, lido do `plantaoList` da escola do professor: quem está agora, ou o próximo de hoje, e some sem nenhum;
  - os três cards grandes: Atender (verde), Frequência (azul) e Horários (roxo).
- **Answer Keys (as quatro páginas) e Boletins**: cards quadrados com o ícone na cor do estágio e os títulos de seção iguais aos da home.

---

## 5. Recados da escola (Portal da Secretaria + Hub + backend)

- **Uma ferramenta só** na Secretaria: **"Informes e recados aos professores"**, nas Rotinas (`#informes`, em `assets/secretaria-app.js`).
- **Formato "📌 Recado em tópico"**:
  - até 280 caracteres, com contador, sem título e sem anexo;
  - **Turmas**: Kids, Teens, Jovens, Adultos e Espanhol; nenhuma marcada vale para todas;
  - **Vale até**: opcional;
  - o público é o mesmo do informe: todos, uma escola ou pessoas escolhidas.
- **A opção só aparece** quando `secInformesLista` devolve `recados:true`. Contra um servidor antigo, a tela fica a de antes.
- **Só quem publicou edita e tira do ar**; a direção mexe em todos. Isso vale também para os informes longos. No dos outros aparece "só Fulana (ou a direção) mexe".
- **No backend** (`Informes.js`): a aba `_informes` ganhou as colunas `Tipo`, `Nivel` e `Ate`, e há a rota `secInformeEditar`.
  - O recado fica fora da cobrança de leitura e não tem ciência.
- **No Hub**: o recado aparece na Central com a capa âmbar "📌 Da escola", sem "Li e estou ciente" e sem contar como não lido. Também aparece no quadro "Da escola" da Minha aula.
- **O nível é decidido pela tela** (`fiskRecadoTagsDaTurma`, `fiskRecadoTagsDoProf` e `fiskRecadoServe`, no kit).
  - Na Minha aula, pela turma aberta.
  - Na Central, pelas turmas do professor (`cal:turmas:<nome>`). Sem essa grade no aparelho, o recado aparece.
- **No Hub, os recados seguem a trava** até janeiro: só a direção vê, embora as secretárias já publiquem. É uma linha só para liberar, em `recadoServe` (index.js) e no `notaTurmaMonta` (Minha aula).

---

## 6. Onde mora cada coisa (mapa rápido)

| assunto | arquivo e função |
|---|---|
| trava das novidades | `fisk-shared.js`: `FISK_NOVIDADES_TODOS`, `fiskNovidades`; linha de pré-pintura nas 15 páginas |
| cofre offline | `fisk-shared.js`: `fiskCofreCria`, `fiskCofreEntra`, `fiskCofreGuardaAula`, `fiskCofreAulas`, `fiskCofreApagaAulas`, `fiskSessaoCai`, `fiskOfflineLiga`; `index.js`: o login offline |
| service worker | `sw-hub.js` (rede primeiro, 4 s, só cópia exata no lento) e `sw-conversa.js` (Conversações e informativo) |
| perfil e nível da turma | `fisk-shared.js`: `fiskPerfilDaTurma`, `fiskNivelDoLivro`, `fiskRecadoTags*` |
| Minha aula | `turma-de-hoje.js`: `faixaPinta`, `faixaTitulo`, `pintaIr`, `pintaConversa`, `pintaFila`, `notaTurmaMonta`, `notaTurmaSalva`, `recadosLer`, `recadosPinta`, `obsLugar`, `filaAcao`, `filaTiraIgual`, `postContexto`, `filaDrena`, `preTrava` |
| chaves no aparelho | `th:recolhido`, `th:obs`, `th:fila:v1`, `tn:pend:*`, `fkcofre:*`, `fkaula:*`, `fisk_cofre_k` (só durante a sessão), `conv:semana:*`, `tut:grade:*`, `fisk_layout_teste` (morto) |
| backend | `Informes.js` (recados), `CmPortal.js` (`cmPublicar`, `cmMinhas`, `cmLer`, `cmAcervo`, `cmNota`, `cmAudio`), `Notificacoes-sec.js`, `Conquistas.js`, `PlanoTurma.js` (anotação da turma) |
| aula no celular | `portal-aluno-fisk/api/aula.js`, `api/voz.js`, `aula.html`; teste `node scripts/aula.test.js` (94) |

---

## 7. Pendências e decisões em aberto

### Decisões do Pedro
1. **A identidade do aluno no jogo do celular** é `sha256('fisk-aula|'+RAF)` sem segredo. Qualquer aluno calcula o código de um colega, responde por ele ou abre a aula da turma dele.
   - Hoje o estrago é pequeno, porque os Fisk Dólares do jogo ainda não são pagos (a rota `aulaFdPagar` não existe).
   - **Antes de ligar o pagamento**, o servidor precisa entregar um código assinado (HMAC) por aluno, pelo portal autenticado, e o `fdLer` só pode aceitar esses códigos.
2. **As séries e os mp3 do livro são arquivos públicos** no repositório público do Hub. A trava `COORD` é só da tela. O Pedro disse que dá para tornar o repositório privado depois; falta ele confirmar.
3. **O "O que passou na TV"** saiu da home e deve ir para o Painel da Direção (`diretor.html`, no portal). A página `apresentacoes.html` e os registros continuam.

### Melhorias que o Pedro pediu e não foram feitas
- **A segunda leva de páginas a vestir no desenho novo**: RAF temporário, Enviar evidências, Revisão das evidências, Ajustes do Buddy, Frequência ao Centro de Estudos (`tutoria.html`) e Aplicativos (`apps.html`).
- **O Abridor de Planners** (repositório `planner-fisk`): na bancada da nuvem ele abriu sem estilo, porque o CSS vem de fora e a rede não alcança. Precisa ser olhado no navegador antes de propor o desenho.

### Pequenos defeitos conhecidos (da revisão, não corrigidos)
- **"Carregar":** fica no ✓ se a carga da turma falhar, e não reflete a aula aberta pelo cofre (`aberta`, em `pintaIr`).
- **Anotação da turma:** cada salvamento automático grava uma linha nova em `_planoTurma`, e o `planoTurmaLe` varre a aba toda.
- **`salvaNota` offline:** não limpa o `pendNotas`.
- **Legenda:** foi para a cabeceira dos Planners e aparece também nas turmas do plano, onde antes ficava escondida.
- **Miniatura do informativo:** o iframe `#infvMini` mora dentro de um `<button>`, o que é HTML inválido.
- **Trava das vozes** (`conferir-publicacao.js`): não olha o `tema-slides.js`. Uma mudança no que é falado ali passa sem acusar mp3 faltando.
- **Acervo (`cmAcervo`):** faz uma ida ao Drive por arquivo e fica lento com centenas de atividades. Dá para trocar por `Drive.Files.list`, o serviço avançado que já está ligado, ou por um cache de minutos.
- **`plannerProfAutoriza_` com `TEACHER_KEY`:** aceita o `quem` do cliente. O `cmNota` já recusa esse caminho; os outros, não.
- **Editar um informe:** não limpa as ciências, então um texto mudado não é relido.

---

## 8. Como implantar o backend (sessão LOCAL)

O roteiro completo e as travas estão no `fisk-hub-backend/CLAUDE.md`. O resumo do que falta hoje:

```bash
cd fisk-hub-backend
git fetch origin && git checkout claude/handoff-jogo-clicavel-x3xura && git pull
node scripts/testes/informes.test.js           # 39 asserções
node scripts/testes/informes-central.test.js   # 18
node scripts/testes/cm-portal.test.js          # 21
grep -c FW_ABRE_EM Worlds.js && ls Worlds-operacao.js
git diff origin/main -- appsscript.json        # tem de vir vazio: NENHUM escopo novo
scripts/conferir-editor.sh --enviar
clasp create-version "revisao 29/11: recados (validade, texto, sino da secretaria) e notas do acervo"
clasp deploy -i AKfycbw13tpIVD3Ji9XhWW1VwDSw8qAZOmtMGPV0FI1rlHpEQ7HABumVpi_aMWQXfo7dwkd1 -V <versão> -d "revisao 29/11"
```

Depois, faça o PR do ramo para a `main` do backend e junte. Para conferir: publique um recado com "Vale até" para hoje e tire do ar em seguida.

---

## 9. Como conferir na bancada (sem login de verdade)

O `curl` não serve para o portal, por causa do Security Checkpoint do Vercel. O jeito que funcionou nesta sessão foi o Playwright:

1. Sirva a pasta com `python3 -m http.server`.
2. Abra com o Chromium que já vem instalado (`require('playwright')`).
3. **Finja a sessão:**
   - antes de carregar, grave `localStorage.fisk_prof = {"name":"Pedro","token":"t","master":true}` com `addInitScript`;
   - `master:true` liga `fk-novo`; tirar o `master` mostra a visão do professor.
4. **Responda o Apps Script** com `page.route('**/*')`. Devolva JSON de mentira por `action`: `panoramaProf`, `planoTurmaLe`, `informesLer`, `plantaoList`… Aborte o resto.
5. **Tire da frente o que cobre a tela:**
   - a cortina da pesquisa interna (`#avCortina`);
   - o tour (`[class^=ftour]`);
   - o Buddy (`#fkBuddyFab`).
6. **Fotografe para o Pedro** com `deviceScaleFactor: 2`.
7. **Bancada offline:** `context.setOffline(true)`, login pelo cofre, aula guardada, clique, volta da rede e conferir que a fila esvaziou.

Os scripts de bancada desta sessão ficaram no scratchpad da nuvem e se perdem. Refaça a partir desta receita.
