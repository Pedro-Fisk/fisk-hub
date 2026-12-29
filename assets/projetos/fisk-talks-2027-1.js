/* O FISK TALKS, 1º semestre de 2027: as etapas do checklist da Minha aula (assets/projeto-turma.js desenha e grava).

   A LISTA É A MESMA DO INFORME DOS PROFESSORES. Mudou uma etapa, uma semana ou um item: mexa só aqui e rode
   node scripts/bump-version.js. O nome e a data podem mudar à vontade; o `id` da etapa e o `k` do item NÃO mudam depois de
   publicados, porque é por eles que a marca de cada turma fica gravada.

   O INFORME: `drive` é o id do PDF no Google Drive (aberto para leitura por link, como os anexos da Central de Informes).
   Saiu versão nova? No Drive, "Gerenciar versões" no MESMO arquivo: o id não muda e aqui não se mexe em nada. Com `drive`
   vazio, a tela diz que o informe está em preparação.

   `es` é o nome da etapa nas turmas de espanhol. */
window.FISK_PROJETOS = (window.FISK_PROJETOS || []).concat([{
  id: 'fisk-talks-2027-1',
  nome: 'Fisk Talks',
  mostraDe: '2027-01-30', mostraAte: '2027-07-10',   /* fora desta janela só a direção vê */
  informe: { drive: '', versao: '' },
  etapas: [
    { id: 'abertura', nome: 'Abertura', es: 'Apertura', de: '2027-02-22', ate: '2027-02-27', aula: 'Aula 1', itens: [
      { k: 'aula', t: 'Dei a atividade de abertura' },
      { k: 'ficha1', t: 'Todos têm trilha, tema e pergunta central' },
      { k: 'recolhi', t: 'Recolhi as fichas' }] },
    { id: 'openings', nome: 'Great openings', es: 'Grandes inicios', de: '2027-03-15', ate: '2027-03-20', aula: 'Aula 2', itens: [
      { k: 'aula', t: 'Dei a atividade' },
      { k: 'frase', t: 'Cada aluno testou a primeira frase em voz alta' }] },
    { id: 'workshop1', nome: 'Workshop 1', es: 'Taller 1', de: '2027-04-05', ate: '2027-04-10', aula: 'Aula 2', itens: [
      { k: 'ficha23', t: 'Fichas com as partes 2 e 3 começadas' },
      { k: 'slides3', t: 'Slides 1 a 3 criados no Slide Studio' }] },
    { id: 'ideas', nome: 'Strong ideas', es: 'Ideas fuertes', de: '2027-04-26', ate: '2027-04-30', aula: 'Aula 1', itens: [
      { k: 'aula', t: 'Dei a atividade' },
      { k: 'conect', t: 'Cada aluno escolheu os seus conectivos' }] },
    { id: 'workshop2', nome: 'Workshop 2', es: 'Taller 2', de: '2027-05-03', ate: '2027-05-08', aula: 'Aula 1', itens: [
      { k: 'ficha3', t: 'Parte 3 da ficha completa' },
      { k: 'slides5', t: 'Slides até o 5, com anotações' }] },
    { id: 'endings', nome: 'Great endings', es: 'Grandes cierres', de: '2027-05-17', ate: '2027-05-22', aula: 'Aula 2', itens: [
      { k: 'aula', t: 'Dei a atividade' },
      { k: 'ficha4', t: 'Parte 4 da ficha completa' }] },
    { id: 'workshop3', nome: 'Workshop 3', es: 'Taller 3', de: '2027-05-24', ate: '2027-05-29', aula: 'Aula 1', itens: [
      { k: 'slides', t: 'Slides enviados para aprovação' },
      { k: 'ensaio', t: 'Ensaio feito e ordem definida' }] },
    { id: 'revisao', nome: 'Revisão dos slides', de: '2027-05-31', ate: '2027-06-19', aula: 'sem aula de projeto', itens: [
      { k: 'slides', t: 'Li, comentei e aprovei os slides de todos' }] },
    { id: 'apres', nome: 'Apresentações', es: 'Presentaciones', de: '2027-06-21', ate: '2027-06-26', aula: 'Aulas 1 e 2', itens: [
      { k: 'metade', t: 'Primeira metade apresentou' },
      { k: 'retorno', t: 'Fichas com retorno escrito' }] },
    { id: 'fim', nome: 'Encerramento', es: 'Cierre', de: '2027-06-28', ate: '2027-07-03', aula: 'Aulas 1 e 2', itens: [
      { k: 'todos', t: 'Todos apresentaram' },
      { k: 'conversa', t: 'Conversa final feita' },
      { k: 'devolvi', t: 'Fichas devolvidas' }] }
  ]
}]);
