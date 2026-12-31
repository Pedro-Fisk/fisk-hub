/* NA SEMANA DE PROJETO A SUGERIDA É O PROJETO (30/12/2026): toda turma menos as de Kids, em inglês e em espanhol, na
 * conversacao.html (escolheDestaque) e na Minha aula (convEscolhe). Sem navegador: as duas funções saem dos arquivos.
 *   node scripts/testes/conversa-projeto.test.js */
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '../..');
let ok = 0, falhas = 0;
const t = (n, c, x) => { if (c) ok++; else { falhas++; console.log('  ✗ ' + n + (x ? ' → ' + x : '')); } };
const corta = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('não achei ' + a); return s.slice(i, j); };
const H = fs.readFileSync(path.join(R, 'conversacao.html'), 'utf8'), A = fs.readFileSync(path.join(R, 'assets/turma-de-hoje.js'), 'utf8');
const minha = new Function(corta(A, 'function convEscolhe(', '/* o nome sem "Ac -"') + 'return convEscolhe;')();
const conv = new Function('dados', 'certa', 'nivelDe', 'perfilDe', 'function semanaCerta() { return certa; }' + corta(H, '  function ehPrincipal(it)', '\n') + corta(H, '  function ehProjeto(it)', '  var aba = ') + 'return escolheDestaque;');
const nivelDe = it => (it.niveis || []).filter(n => /Teens|Basic|Intermediate|Advanced|Todos/.test(n))[0] || '', perfilDe = it => (it.niveis || []).filter(n => /Jovens|Adultos/.test(n))[0] || '';
const it = (nome, niveis, grupo, mais) => Object.assign({ id: nome, nome, niveis, grupo, pronto: true }, mais || {});
const tema = g => [['Teens'], ['Basic', 'Jovens'], ['Basic', 'Adultos'], ['Intermediate', 'Jovens'], ['Advanced', 'Jovens']].map(n => it('Camping - ' + n.join(' - '), n, g));
const PE = 'Project 01 - Fisk Talks - Opening - ALL LEVELS', PS = 'Project 01 - Fisk Talks - Opening - ESPAÑOL';
const TURMAS = [['Teens', { nivel: 'Teens', perfil: 'Jovens', idioma: 'English', turma: 'Teens Connect 2', livro: 'Teens Connect 2' }], ['Basic +18', { nivel: 'Basic', perfil: 'Adultos', idioma: 'English', turma: 'Noite (+18)' }],
  ['Advanced', { nivel: 'Advanced', perfil: 'Jovens', idioma: 'English', turma: 'Fluency 2' }], ['mista', { nivel: 'Basic', perfil: 'Jovens', idioma: 'English', turma: 'Mista', niveis: [{ nivel: 'Basic', alunos: 3 }, { nivel: 'Advanced', alunos: 2 }] }],
  ['sem nível', { nivel: '', perfil: 'Jovens', idioma: 'English', turma: 'Turma nova' }]];
[['conversação', (tu, d, certa) => conv(d, certa !== false, nivelDe, perfilDe)(tu)], ['Minha aula', (tu, d) => minha(tu, d)]].forEach(([onde, f]) => {
  const nomes = (tu, d) => f(tu, d).map(x => x.it.nome).join(' + ');
  /* servidor novo (o resto já vem opcional) e servidor antigo ou lista guardada no aparelho (tudo solto) */
  [['Opcional', 'servidor novo'], [undefined, 'lista antiga']].forEach(([g, q]) => {
    const d = { idiomas: { English: [it(PE, ['Todos'])].concat(tema(g)), 'Español': [it(PS, []), it('Campamento', ['Basic'], g)] } };
    TURMAS.forEach(([n, tu]) => t(onde + ', ' + q + ', ' + n + ': o projeto, e só ele', nomes(tu, d) === PE, nomes(tu, d)));
    t(onde + ', ' + q + ', espanhol: o projeto em espanhol', nomes({ nivel: '', perfil: 'Jovens', idioma: 'Español', turma: 'Inmediato 1', livro: 'Inmediato 1' }, d) === PS);
    ['Magic Way 2', 'Play a Fun', 'Fun at School', 'Kids 1'].forEach(k => t(onde + ', ' + q + ', ' + k + ': Kids não recebe o projeto', nomes({ nivel: '', perfil: 'Jovens', idioma: 'English', turma: k, livro: '' }, d) === ''));
  });
  const comum = { idiomas: { English: tema() } };
  t(onde + ', semana comum: a do nível e perfil, como antes', nomes(TURMAS[1][1], comum) === 'Camping - Basic - Adultos' && nomes(TURMAS[3][1], comum) === 'Camping - Basic - Jovens + Camping - Advanced - Jovens');
  t(onde + ', semana comum, turma sem nível: nada, como antes', nomes(TURMAS[4][1], comum) === '');
  t(onde + ', projeto ainda em preparação: segue a do nível', nomes(TURMAS[1][1], { idiomas: { English: [it(PE, ['Todos'], undefined, { pronto: false })].concat(tema()) } }) === 'Camping - Basic - Adultos');
  t(onde + ', projeto na pasta Opcional: não é o sugerido', nomes(TURMAS[1][1], { idiomas: { English: [it(PE, ['Todos'], 'Opcional')].concat(tema()) } }) === 'Camping - Basic - Adultos');
});
t('conversação fora da semana certa: nada sugerido', conv({ idiomas: { English: [it(PE, ['Todos'])] } }, false, nivelDe, perfilDe)(TURMAS[1][1]).length === 0);
console.log(ok + ' ok, ' + falhas + ' falhas'); if (falhas) process.exit(1);
