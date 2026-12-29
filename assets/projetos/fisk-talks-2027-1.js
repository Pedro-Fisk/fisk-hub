/* O FISK TALKS, 1º semestre de 2027: as etapas do checklist da Minha aula (assets/projeto-turma.js desenha e grava).

   A LISTA É A MESMA DO INFORME DOS PROFESSORES. Mudou uma etapa, uma semana ou um item: mexa só aqui e rode
   node scripts/bump-version.js. O nome e a data podem mudar à vontade; o `id` da etapa e o `k` do item NÃO mudam depois de
   publicados, porque é por eles que a marca de cada turma fica gravada.

   O INFORME: `drive` é o id do PDF no Google Drive (aberto para leitura por link, como os anexos da Central de Informes).
   Saiu versão nova? No Drive, "Gerenciar versões" no MESMO arquivo: o id não muda e aqui não se mexe em nada. Com `drive`
   vazio, a tela diz que o informe está em preparação.

   `proposta: true` = etapa que ainda depende de decisão: só a direção vê, com a etiqueta "proposta". Aprovou, apague a linha. */
window.FISK_PROJETOS = (window.FISK_PROJETOS || []).concat([{
  id: 'fisk-talks-2027-1',
  nome: 'Fisk Talks',
  mostraDe: '2027-01-30', mostraAte: '2027-07-10',   /* fora desta janela só a direção vê */
  informe: { drive: '', versao: '' },
  etapas: [
    { id: 'abertura', nome: 'Abertura', de: '2027-02-22', ate: '2027-02-27', aula: 'Aula 1', itens: [
      { k: 'aula', t: 'Dei a atividade de abertura' },
      { k: 'ficha1', t: 'Todos têm trilha, tema e pergunta central (ficha, parte 1)' },
      { k: 'recolhi', t: 'Recolhi as fichas' }] },
    { id: 'tema1', nome: 'Tema 1: Great openings', de: '2027-03-15', ate: '2027-03-20', aula: 'Aula 2', itens: [
      { k: 'aula', t: 'Dei a atividade' },
      { k: 'frase', t: 'Cada aluno testou a primeira frase em voz alta' }] },
    { id: 'oficina1', nome: 'Oficina 1', de: '2027-04-05', ate: '2027-04-10', aula: 'Aula 2', itens: [
      { k: 'ficha23', t: 'Fichas com as partes 2 e 3 começadas' },
      { k: 'slides3', t: 'Slides 1 a 3 criados no Slide Studio' }] },
    { id: 'tema2', nome: 'Tema 2: Strong ideas', de: '2027-04-26', ate: '2027-04-30', aula: 'Aula 1', itens: [
      { k: 'aula', t: 'Dei a atividade' },
      { k: 'conect', t: 'Cada aluno escolheu os conectivos da sua fala' }] },
    { id: 'oficina2', nome: 'Oficina 2', de: '2027-05-03', ate: '2027-05-08', aula: 'Aula 1', itens: [
      { k: 'ficha3', t: 'Parte 3 da ficha completa' },
      { k: 'slides5', t: 'Slides até o 5 e anotações no Slide Studio' }] },
    { id: 'tema3', nome: 'Tema 3: Great endings', de: '2027-05-17', ate: '2027-05-22', aula: 'Aula 2', proposta: true, itens: [
      { k: 'aula', t: 'Dei a atividade' },
      { k: 'ficha4', t: 'Parte 4 da ficha completa' }] },
    { id: 'oficina3', nome: 'Oficina 3', de: '2027-05-24', ate: '2027-05-29', aula: 'Aula 1', itens: [
      { k: 'slides', t: 'Slides prontos e enviados para aprovação' },
      { k: 'ensaio', t: 'Ensaio feito' },
      { k: 'ordem', t: 'Ordem das apresentações definida' }] },
    { id: 'apres1', nome: 'Apresentações, semana 1', de: '2027-06-21', ate: '2027-06-26', aula: 'Aulas 1 e 2', itens: [
      { k: 'metade', t: 'Primeira metade da turma apresentou' },
      { k: 'feedback', t: 'Feedback preenchido' }] },
    { id: 'apres2', nome: 'Apresentações, semana 2 e encerramento', de: '2027-06-28', ate: '2027-07-03', aula: 'Aulas 1 e 2', itens: [
      { k: 'todos', t: 'Todos apresentaram' },
      { k: 'conversa', t: 'Conversa final feita' },
      { k: 'devolvi', t: 'Fichas devolvidas com feedback' }] }
  ]
}]);
