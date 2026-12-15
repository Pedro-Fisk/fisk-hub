/* As perguntas do professor (assets/conversa-ajuste.js): extrair, comparar e aplicar, com uma atividade de verdade.
 *   node scripts/testes/conversa-ajuste.test.js */
'use strict';
const assert = require('assert');
const A = require('../../assets/conversa-ajuste.js');
let n = 0; const ok = (s) => { n++; console.log('  ✓ ' + s); };

const L = {
  conversaPartes: [
    { titulo: 'The trailer', perguntas: [{ question: 'Q1?', modelAnswers: ['I think...'] }, { question: 'Q2?', modelAnswers: [], followUp: true }, { question: 'Q3?', modelAnswers: [], starters: ['In my opinion...'] }], enquete: { pergunta: 'Fav?' } },
    { titulo: 'Dinosaurs', perguntas: [{ question: 'Q4?', modelAnswers: [] }] },
    { titulo: 'Vote', perguntas: [], dinamica: { x: 1 } }
  ],
  conversation: [{ question: 'Q1?', modelAnswers: ['I think...'] }, { question: 'Q2?', modelAnswers: [], followUp: true }, { question: 'Q3?' }, { question: 'Q4?' }],
  evaluation: [{ question: 'Did you like it?', modelAnswers: [] }]
};
const ex = A.extrai(L);
assert(ex.partes.length === 3 && ex.conversa === null && ex.partes[0].lista[0].m[0] === 'I think...' && ex.partes[2].so && ex.aval[0].q === 'Did you like it?'); ok('extrai as partes (com a parte só de enquete) e a avaliação');
assert.strictEqual(A.diff(L, A.extrai(L)), null); ok('sem mudança: nada para guardar');

const ed = A.extrai(L);
ed.partes[0].lista[0].q = '  What did   you think? ';
ed.partes[0].lista.splice(2, 1);
ed.aval.push({ q: 'Would you watch it again?', m: ['Yes, I would.', ' '] });
const aj = A.diff(L, ed);
assert.deepStrictEqual(aj, { partes: [[{ q: 'What did you think?', m: ['I think...'] }, { q: 'Q2?' }], null, null], aval: [{ q: 'Did you like it?' }, { q: 'Would you watch it again?', m: ['Yes, I would.'] }] }, JSON.stringify(aj)); ok('diff: só a parte mexida, com espaços e vazios limpos');

const N = A.aplica(L, aj);
assert(N !== L && L.conversaPartes[0].perguntas.length === 3 && L.evaluation.length === 1); ok('aplica sem mexer na original');
assert(N.conversaPartes[0].perguntas.length === 2 && N.conversaPartes[0].perguntas[0].question === 'What did you think?' && N.conversaPartes[0].enquete.pergunta === 'Fav?'); ok('a parte trocada mantém a enquete');
assert(N.conversaPartes[0].perguntas[1].followUp === true && !('starters' in N.conversaPartes[0].perguntas[0])); ok('a pergunta que ficou igual mantém o follow-up');
assert(N.conversaPartes[1] === L.conversaPartes[1] && N.conversaPartes[2] === L.conversaPartes[2]); ok('parte não mexida é a mesma');
assert.deepStrictEqual(N.conversation.map((q) => q.question), ['What did you think?', 'Q2?', 'Q4?']); ok('a conversa corrida acompanha as partes');
assert(N.evaluation.length === 2 && N.evaluation[1].modelAnswers[0] === 'Yes, I would.'); ok('avaliação trocada');
assert.strictEqual(A.diff(L, A.extrai(N)) && JSON.stringify(A.diff(L, A.extrai(N))), JSON.stringify(aj)); ok('editar de novo a versão ajustada dá o mesmo ajuste');
assert(A.conta(L, aj) >= 2); ok('conta as perguntas mudadas');

/* sem partes: a conversa corrida */
const S = { conversation: [{ question: 'A?' }, { question: 'B?' }], evaluation: [] };
const es = A.extrai(S); assert(es.partes === null && es.conversa.length === 2);
es.conversa.push({ q: 'C?' }); const ajS = A.diff(S, es);
assert.deepStrictEqual(ajS, { conversa: [{ q: 'A?' }, { q: 'B?' }, { q: 'C?' }] });
assert.deepStrictEqual(A.aplica(S, ajS).conversation.map((q) => q.question), ['A?', 'B?', 'C?']); ok('sem partes: edita a conversa corrida');
/* a direção mudou a atividade depois: ajuste de 5 partes numa de 3 */
const M = A.aplica(L, { partes: [null, null, null, [{ q: 'X?' }], [{ q: 'Y?' }]] });
assert(M.conversaPartes.length === 3); ok('ajuste que não casa mais aplica o que dá');
assert.strictEqual(A.aplica(L, null), L); ok('sem ajuste, a lição de sempre');
console.log(n + ' testes ok');
