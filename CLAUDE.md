# fisk-hub

Ferramentas do professor da Fisk (Caçapava e Taubaté), servidas pelo GitHub Pages
em `pedro-fisk.github.io/fisk-hub`. **HTML estático puro, sem build, sem
dependências instaladas.** Cada ferramenta é uma página que fala com um backend
Google Apps Script.

## Como está organizado

| | |
|---|---|
| `index.html` | home do Hub: login do professor, cards das ferramentas. **Desde 31/10/2026 o CSS e o JS moram em `assets/index.css` e `assets/index.js`** (o HTML caiu de 240 KB para 42 KB e o navegador guarda os dois em cache pelo `?v=`); no HTML ficam só os dois scripts de pré-pintura (tema e porteira) |
| `turma-de-hoje.html` | a Minha aula. **Idem: `assets/turma-de-hoje.css` e `assets/turma-de-hoje.js`** (273 KB → 7 KB de HTML). Os blocos `<script>` de antes viraram seções "═══ bloco N" no `.js`, na mesma ordem; as declarações de topo continuam globais |
| `assets/projeto-turma.js` + `assets/projetos/<projeto>.js` | o checklist do projeto do semestre na Minha aula, por turma: uma lista simples, sem etapas, recolhível e sempre recolhida ao abrir a turma (29/12/2026). A lista e o id do informe no Drive moram no arquivo do projeto; o tique grava pela `planoTurmaMarca`, com livro `#projeto`. O `k` não muda depois de publicado. A atividade dada na `conversacao.html` marca o item sozinha (`assets/projeto-registro.js`, pelo nome do arquivo). Teste: `node scripts/testes/projeto-turma.test.js` |
| `planejador.html` | **aposentado em 26/10/2026**: só encaminha para a `turma-de-hoje.html` levando o `#t=escola\|prof\|linha` (o link da célula e a barra lateral do card apontam para ele). Código antigo no git, commit `90da348` |
| `2nd-chance.html`, `termo-atraso.html` | documentos em PDF do aluno, com "Salvar na pasta do aluno" |
| `boletins.html` | atalho para ferramentas que vivem em **outros repositórios** |
| `met.html`, `siele.html`, `quick-practice.html` | atalhos aos simuladores em modo professor; **sem card na home desde 16/09/2026** (decisão do Pedro: o professor chega pelo Portal na visão do professor). Ficam no ar para quem tem o endereço |
| `answer-keys*.html`, `treinamentos.html`, `visao-geral.html` | consulta e material do professor |
| `acessos.html` | **aposentada em 26/10/2026**: encaminha para o `aluno.html` (Radar do Aluno, "Minhas turmas") |
| `assets/fisk-shared.js` / `.css` | helpers compartilhados (tema, menu de usuário, idioma, Drive, pulso de uso) |
| `apps-script/` | só um README: o backend **não mora aqui**, mora em `fisk-hub-backend` |
| `conversation_maker/` | protótipo Python de geração de conteúdo (único código com dependências) |

Documentos de contexto que valem mais que o código para entender o sistema:
`handoff-portal-secretaria-davi.md` (**comece por ele** — o que foi conferido
contra o sistema no ar está marcado como tal), `re-fresh-fisk-hub.md` (Drive e
casamento turma→pasta), `padronizacao-dos-cards.md` (por que as duas escolas
montam o card diferente), `onboarding-davi.md` (acessos que a plataforma exige),
`re-fresh-portal-secretaria.md`.

> ⚠️ **Os handoffs antigos contêm instruções erradas, confirmadas em
> 04/08/2026.** `onboarding-davi.md` e `re-fresh-portal-secretaria.md` mandam
> cadastrar o diretor como `'DAVI (DIREÇÃO)'` — não funciona, porque
> `ehDiretor_` compara por igualdade e o nome na `_profs` é `Davi`. E
> `re-fresh-portal-secretaria.md` descreve um bug do livro dos alunos que **não
> existe** (os 758 alunos têm estágio); seguir aquilo levaria a mexer no
> `CARD_ABAS_IGNORAR` e **sumir com aluno da lista**, tirando o acesso dele ao
> Portal do Aluno. A seção 8 do handoff do Davi detalha as duas.

## Onde o sistema realmente roda

Quatro lugares, e o código sozinho não roda em nenhum: **GitHub** (este repo),
**Apps Script** (o backend `fisk-hub-backend`, dono da planilha `Fisk Hub — Dados`),
**Google Drive** (pastas `Planners <Escola>`) e **Vercel** (só o portal do aluno,
outro repo). Ver `onboarding-davi.md` para IDs e permissões.

Duas URLs de Apps Script, de propósito diferentes:

- `API_URL` — leitura do card, via ponte `action=card` do backend.
- `FISK_SAVE_URL` / `FISK_HUB_EP` (`assets/fisk-shared.js`) — gravação no Drive e
  registro de uso. **Nunca usar uma no lugar da outra.**

## Regras que não se negociam

- **Nenhuma chave no front-end.** As páginas se autenticam por token de sessão.
  Até 31/07/2026 a chave do card viajava em texto num domínio público; foi
  corrigido e não volta.
- **Apps Script: sempre "editar a implantação existente → Nova versão".** Criar
  implantação nova troca a URL do Web App e derruba Hub, Portal e Painel de uma vez.
  **Quem publica sou eu, não o Pedro** (instrução dele, 10/08/2026): reautorizo o
  `clasp` pelo Chrome dele quando a credencial expira e rodo push, versão e
  deploy daqui. O procedimento inteiro, com o ID da implantação de produção e a
  conferência pós-deploy, está em `fisk-hub-backend/CLAUDE.md`.
- **O backend tem UMA fonte: `Pedro-Fisk/fisk-hub-backend/Code.js`**, publicado
  por `clasp push`. Não existe mais cópia do backend neste repositório, e
  **nunca** volte a colar bloco à mão no editor do Apps Script: eram duas fontes
  para um arquivo que não tem merge, e quem salvava por último apagava o
  trabalho do outro sem aviso. Consolidado em 04/08/2026.
- **Antes de um `clasp push`, veja se alguém criou arquivo direto no editor.**
  O push sincroniza o projeto inteiro e apaga o que só existe lá. Confira com um
  `clasp pull` para pasta temporária e `diff -rq`, comparando também a *lista*
  de arquivos, não só o conteúdo.
- **Não editar o `CardTools.gs`** do card — endpoints novos vão no
  `fisk-hub-backend`. Um projeto Apps Script só pode ter **um** `doPost`.
- **Não transferir os repositórios para uma organização** antes de resolver os
  links: o endereço `pedro-fisk.github.io/…` está escrito na mão em
  `assets/fisk-shared.js`, `met.html`, `siele.html`, `quick-practice.html`,
  `boletins.html` e `index.html`. O `aluno.html` também busca
  `portalfisk.com.br/listening/data/habilidades.json`, pelo mesmo motivo.
- **Dado que já existe noutro repositório se LÊ, não se copia.** O dossiê lê o
  catálogo das habilidades de escuta direto do portal, e o módulo de
  diagnóstico direto do `fisk-simulador`. Cópia local vira duas verdades, e um
  dia aluno e professor discordam sobre o mesmo aluno. Quando a leitura de fora
  for indispensável para a tela funcionar, embuta uma **reserva mínima** no
  próprio arquivo (o `HAB_RESERVA` do `aluno.html` é o exemplo: oito nomes, para
  o portal fora do ar virar nome desatualizado e não tela quebrada).

## Convenções de código

- JS no estilo `var`/ES5 do repo, inline no `.html` (exceto a home e a Minha aula, que têm o JS em `assets/`); sem framework, sem bundler.
- **Todo `?v=` de asset local é o md5 do arquivo** (10 caracteres), gravado por `node scripts/bump-version.js`. Não suba carimbo à mão.
- PDFs sempre via **pdf-lib** pelo CDN.
- `assets/fisk-shared.js` é carregado localmente aqui, mas outros repos o
  consomem pelo jsDelivr numa **tag fixa** — mudar a assinatura de um helper
  não chega neles sozinho.
- Commits, comentários, nomes e interface em **português**.

## Antes de commitar

```bash
# sintaxe de bloco <script> inline alterado
node -e "new Function(require('fs').readFileSync('/dev/stdin','utf8'))" < bloco.js
# sintaxe dos assets (index.js, turma-de-hoje.js, fisk-shared.js...)
node --check assets/index.js

# mexeu em QUALQUER .js/.css local? recalcula o ?v= de todas as páginas pelo md5 do arquivo
node scripts/bump-version.js
# e antes do push (desde 28/11/2026 o .githooks/pre-push roda sozinho e RECUSA o push; emergência: --no-verify;
# cópia nova do repositório: git config core.hooksPath .githooks): acusa se algum ?v= não bate com o arquivo em disco,
# ou se uma atividade das séries mudou depois das vozes (<pasta>/voz/fonte.json) ou falta mp3 do índice
node scripts/conferir-publicacao.js
# mudou o ícone ou a cor (--accent) de um card da home? o topo da página daquela ferramenta usa os mesmos (o hero novo, 29/11/2026):
# o gerador reescreve a tabela FISK_HERO_ICONES dentro do assets/fisk-shared.js (pode rodar quantas vezes quiser)
node scripts/hero-icones.js && node scripts/bump-version.js
# rodou um build-buddy-talks/countries/everyday/youtubers.js? gere as vozes (edge-tts + playwright, no computador)
python3 scripts/series-vozes.py && python3 scripts/series-vozes.py --listar   # o --listar sai com 1 se faltar mp3

# leitura do card nas duas escolas (roda em Node, não toca em nada remoto)
# mora no outro repositório, junto do código que ele testa
node ../fisk-hub-backend/scripts/testes/secretaria/painel-secretaria.test.js
```

`scripts/bump-version.js` varre as páginas `.html` da raiz e, em cada `href`/`src` local (sem `http`) que já leva `?v=`, grava o md5 do arquivo; `--ver` só mostra, `--todos` carimba também os `.js`/`.css` locais ainda sem `?v=`. Referências externas (portal, CDN) não são tocadas. `scripts/conferir-publicacao.js` é o mesmo varredor sem gravar: lista os divergentes e falha, para rodar antes do push.

O `conversation_maker/` é a exceção: Python, com `requirements.txt` próprio.

## O que é fácil errar

- **Turma do card ≠ nome da pasta no Drive**, e o nível chega a se contradizer.
  O único sinal confiável é **dia da semana + horário**; empate ⇒ recusa. Nome de
  nível é ruído (em Kids/Teens o número marca o semestre, não o livro).
- **Coluna do card por posição fixa quebra em Taubaté** (`vals[r][5]` é BOOK em
  Caçapava e Observação em Taubaté). Ler sempre pelo **nome** do cabeçalho, com os
  sinônimos do `cardMapa_`, e considerando a linha de grupo (`ALUNO` × `RESPONSÁVEL`
  separam dois campos chamados `Telefone`).
- **Autorização do Drive tem duas etapas**: `setupDrive()` libera só leitura;
  a escrita exige `setupDriveEscrita()`. O sintoma é falhar ao criar o arquivo com
  a pasta já localizada.

## A casa do professor veste o Hub (campanha de 09/2026)

Quem fez a Cerimônia de Seleção (`hogwarts.html`) vê a faixa preta do topo com
as cores, o padrão e o brasão da casa dele, nas dezessete páginas.

- **`assets/casa-tema.css` é CÓPIA.** O original vive em
  `portal-aluno-fisk/assets/casa-tema.css`, e há uma terceira cópia no
  `fisk-simulador` (o Quick Practice). Mexeu numa, mexa nas outras: a casa que
  muda de cara entre o Hub e o Portal lê como erro. As imagens dos brasões vêm
  do `portalfisk.com.br` por URL absoluta, como o próprio quiz já vem.
- **Quem pinta é o bloco no fim do `assets/fisk-shared.js`**, e não cada
  página: a casa é do professor, não de uma tela. A identidade é `PROF:<nome>`
  (professor não tem RAF) e a chave do cache passa pela mesma régua do Portal e
  do backend — letra e número, maiúsculas. O cache pinta na hora; quem
  respondeu no celular descobre por uma chamada `hwGet`, que fica guardada.
  ⚠️ Sem rede a faixa fica preta, e está certo: nada aparece nem some por
  falha de rede.
- **O interruptor está no menu do professor** (`fiskInitUserMenu`), ao lado do
  idioma, e guarda a MESMA chave `hw_tema` do Portal: é preferência da pessoa,
  não da página. A barra fixa do canto não serve — ela fica escondida para
  professor comum.
- ⚠️ **Mexeu no `fisk-shared.js` (ou em qualquer asset local)? `node scripts/bump-version.js`**
  recalcula o `?v=` de todas as páginas pelo md5 do arquivo, senão o navegador
  do professor segue com a versão antiga por tempo indeterminado (até 31/10/2026
  o carimbo era de data, subido à mão nas trinta e uma páginas).

## A identidade do aluno vai no fragmento (31/10/2026)

B1 da auditoria de 30/10: `counseling.html` recebe o aluno em `#aluno=` e
`aluno.html` o RAF em `#raf=` (o resto, escola/prof/turma/embed, fica na
query). Quem lê é `fiskParamUrl('raf')` do kit, fragmento primeiro e query
depois, e ele apaga o valor da barra depois de lido. **A query continua
aceita** para links antigos (o Painel da Direção monta `aluno.html?raf=…#dirtok=`).
Produtores: `fiskLinkDossie`, `fiskCounselingAbrirDoc`, `fiskCounselingGaveta`,
`fiskAcompanhamento`, `calendario.html`, `visao-geral.html`, `aluno.html`.
⚠️ Num iframe, trocar só o fragmento NÃO recarrega a página: o `fiskGaveta_`
recarrega à mão quando só o `#` mudou.

## O tema é UMA chave: `fisk_theme` (31/10/2026)

`fisk_theme` (`dark`/`light`) é a chave que o Hub, o Portal do Aluno e a
Secretaria leem, e é a única: `hw_tema` é outra coisa (as cores da casa). O
`fiskInitThemeToggle` grava e lê; toda página de cara própria carrega a linha
de pré-pintura logo depois do `<body>` (tema salvo, ou a preferência do
sistema quando nada foi salvo), senão pisca clara no modo escuro (M11 da
auditoria de 30/10). `treinamentos.html` é a exceção de desenho: escura por
padrão (FISK EXPO) e clara só com `fisk_theme = light`, pela mesma chave.
Página nova sem dark mode: variáveis próprias e um bloco `body.theme-dark`.

## Um nome por ferramenta, um id por ferramenta (31/10/2026)

Auditoria de 30/10 (M8, M9, B7): a tutoria tinha quatro nomes e o painel de uso
da direção agrupa pelo texto, então ferramenta renomeada virava duas linhas.
Regras: **Minha aula**, **Radar da Turma**, **Radar do Aluno** e **Centro de
Estudos** (= Learning Center = plantão; o glossário de três linhas é o
`fiskGlossarioCentro` do kit, uma vez por aparelho) em todo rótulo, e
`fiskRegistrarUso(nome, id)` manda o `id` fixo além do nome. A tabela vive em
`FISK_FERRAMENTAS` no `assets/fisk-shared.js`; id novo entra lá E aqui.

| id | nome |
|---|---|
| `hub-inicio` | Fisk Hub (início) |
| `busca-hub` | Busca do Hub (a janela do Ctrl+K, no `fisk-shared.js`; só a direção até janeiro) |
| `minha-aula` | Minha aula (`turma-de-hoje.html`) |
| `radar-turma` | Radar da Turma (`visao-geral.html`) |
| `radar-aluno` | Radar do Aluno (`aluno.html`, também a gaveta) |
| `leitura-turma` | Leitura da turma (`leitura-turma.html`: a leitura na Fisk Library por turma, o livro da turma e quem está sem ler; só a direção até a biblioteca abrir, e quem barra é o `BIBL_PROF_ABERTO` do backend) |
| `centro-estudos` · `centro-estudos-frequencia` · `centro-estudos-horarios` | Centro de Estudos (hub, frequência, horários) |
| `answer-keys` | Answer Keys (as quatro páginas) |
| `slide-studio` | Slide Studio (o card da home abre `portalfisk.com.br/slides/` nos trabalhos dos alunos; o aviso `slides` da Central de Informes abre a revisão de um trabalho) |
| `2nd-chance` · `termo-atraso` · `counseling` | 2nd Chance · Termo de Atraso · E-counseling |
| `buddy` · `buddy-ajustes` | Buddy auxiliar · Ajustes do Buddy |
| `calendario` | Minha semana (`calendario.html`) |
| `treinamentos` · `apps` · `noticias` · `plano-curso` · `checking-guia` | idem |
| `avatar` · `personagem` · `personagem-salvou` · `hogwarts` | My Avatar · Meu personagem · Cerimônia de Seleção |
| `raf-temporario` · `corretor-met` · `central-pedidos` · `boletins` | idem |
| `informativo-tv` | Informativo na TV (`informativo-tv.html`, o PDF do mês passando sozinho na TV da sala) |
| `quick-practice` · `treino-met` · `treino-siele` | atalhos sem card |

## O cabeçalho das páginas (09/10/2026)

- **Canto esquerdo = UM voltar, com o nome do destino** (`← Hub`, `← Answer Keys`,
  `← Buddy`). **O logo da Fisk é a home**, em toda tela: nas páginas com
  `.hero` o link nasce no `fisk-shared.js`; nas de cabeçalho próprio
  (`treinamentos`, `plano-curso`, `checking-guia`, `avatar`, `hogwarts`) ele
  está escrito no HTML.
- **No celular (até 640px) o `.hero` é uma grade**, e a regra mora no
  `assets/fisk-shared.css`: linha 1 = voltar, menu (só 👤▾) e tema; o logo
  desce. Não volte a pôr `position:absolute` ali, nem regra de cabeçalho no
  `style.css` (só nove páginas o carregam).
- **Idioma: uma chave só, `fisk_lang`**, lida e gravada por `fiskIdioma()` e
  `fiskDefinirIdioma()`. O padrão é `en`. O seletor fica no menu do professor
  em todas as páginas; só a home traduz na hora (`onIdioma`). O Portal na
  visão do professor abre na língua do CARD (`curso=`), não na do Hub.
- `avatar.html` e `hogwarts.html` ligam o próprio `#av-back`/`#hw-back` à
  home: não dependa do script do Portal para um link funcionar.
