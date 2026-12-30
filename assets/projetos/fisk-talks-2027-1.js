/* O FISK TALKS, 1º semestre de 2027: a lista do checklist da Minha aula (assets/projeto-turma.js desenha e grava).

   UMA LISTA SÓ, CURTA (Pedro, 29/12/2026: "uma lista simples, um controle do que precisa ser feito de maneira bem resumida").
   O passo a passo de cada aula fica no informe. Texto, ordem e data mudam à vontade aqui (depois rode
   node scripts/bump-version.js); o `k` NÃO muda depois de publicado, porque é por ele que a marca da turma fica gravada.
   `atividade` = o nome da atividade na conversação, igual ao do arquivo no Drive ("Project 02 - Fisk Talks - Great openings -
   ALL LEVELS"): é por ele que o item se marca sozinho quando a turma recebe a atividade (assets/projeto-registro.js). Mudou o
   nome do arquivo? Mude aqui. Sem `atividade`, o item é só do professor.
   `ate` = o último dia da semana prevista. `es` = o texto nas turmas de espanhol, quando muda.

   O INFORME: `drive` é o id do PDF no Google Drive (aberto para leitura por link, como os anexos da Central de Informes).
   Saiu versão nova? No Drive, "Gerenciar versões" no MESMO arquivo: o id não muda e aqui não se mexe em nada. Com `drive`
   vazio, a tela diz que o informe está em preparação. */
window.FISK_PROJETOS = (window.FISK_PROJETOS || []).concat([{
  id: 'fisk-talks-2027-1',
  nome: 'Fisk Talks',
  mostraDe: '2027-01-18', mostraAte: '2027-07-10',   /* fora desta janela só a direção vê */
  informe: { drive: '1aH72i4IV7vYYQLqhDyo8g3HeWMM9EPs6' },
  itens: [
    { k: 'abertura', t: 'Dei a atividade de abertura', atividade: 'Opening', ate: '2027-02-27' },
    { k: 'tema', t: 'Alunos escolheram o tema', ate: '2027-02-27' },
    { k: 'openings', t: 'Dei a atividade Great openings', es: 'Dei a atividade Grandes inicios', atividade: 'Great openings', ate: '2027-03-20' },
    { k: 'ideas', t: 'Dei a atividade Strong ideas', es: 'Dei a atividade Ideas fuertes', atividade: 'Strong ideas', ate: '2027-04-30' },
    { k: 'endings', t: 'Dei a atividade Great endings', es: 'Dei a atividade Grandes cierres', atividade: 'Great endings', ate: '2027-05-22' },
    { k: 'ficha', t: 'Alunos terminaram a ficha de papel', ate: '2027-05-22' },
    { k: 'slides', t: 'Aprovei os slides dos alunos', ate: '2027-06-19' },
    { k: 'apresentaram', t: 'Todos apresentaram', ate: '2027-07-03' }
  ]
}]);
