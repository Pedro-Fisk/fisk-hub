#!/usr/bin/env python3
"""Junta os planos de vários .pptx (um por bloco) num semestre só, e abre livros vazios para a coordenação preencher.

    python3 scripts/plano-turma/juntar.py 2027-1 k1.js k2.js t.js --vazio "TEENS=Teens Connect 3"

O 1º semestre vem em TRÊS documentos (Kids até o 2º ano, Kids 3º e 4º ano, Teens), cada um convertido pelo
converter.py com --saida. --vazio "<palavra do título do bloco>=<livro>" põe o livro em todas as semanas do bloco, sem
atividade: é o lugar que a coordenação preenche pelo Portal da Direção (Pedro, 14/12/2026: o Teens Connect 3 entra no
lugar do Teens Elementary 1, e a Natália põe as páginas à mão).

O arquivo gerado é a SEMENTE: o plano que vale é o do servidor (rota planoTurma), que a direção edita até o semestre
começar (o campo `inicio`). Sem o servidor, a Minha aula usa este arquivo.
"""
import sys, os, json, re, subprocess, datetime as dt

ARGS = [a for i, a in enumerate(sys.argv) if i > 0 and not a.startswith('--') and sys.argv[i - 1] != '--vazio']
SEM, ARQS = ARGS[0], ARGS[1:]
VAZIOS = [sys.argv[i + 1].split('=', 1) for i, a in enumerate(sys.argv) if a == '--vazio']
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', '..', 'assets', 'plano-turma', SEM + '.js')

def ler(caminho):
    js = subprocess.run(['node', '-e', 'global.window={};require(process.argv[1]);console.log(JSON.stringify(window.PLANO_TURMA[process.argv[2]]))',
                         os.path.abspath(caminho), SEM], capture_output=True, text=True, check=True).stdout
    return json.loads(js)

partes = [ler(a) for a in ARQS]
blocos = [b for p in partes for b in p['blocos']]
for marca, livro in VAZIOS:
    for b in blocos:
        if marca.lower() not in b['titulo'].lower(): continue
        for s in b['semanas']: s['livros'].setdefault(livro, {'licao': '', 'itens': []})
        if livro not in b['livros']: b['livros'].append(livro)
        if livro.lower() not in b['titulo'].lower(): b['titulo'] += ' e ' + livro.upper()
inicio = min(s['de'] for b in blocos for s in b['semanas'])
dados = {'semestre': SEM, 'fonte': ' + '.join(p['fonte'] for p in partes), 'gerado': dt.date.today().isoformat(), 'inicio': inicio,
         'blocos': blocos, 'musicas': partes[0].get('musicas', {}), 'materiais': partes[0].get('materiais', {})}
with open(SAIDA, 'w') as f:
    f.write('/* GERADO por scripts/plano-turma/juntar.py (%s). É a SEMENTE do semestre: o plano que vale é o do servidor\n'
            '   (rota planoTurma), editado pela direção no Portal da Direção até %s. */\n' % (dados['fonte'], inicio))
    f.write('window.PLANO_TURMA = window.PLANO_TURMA || {};\nwindow.PLANO_TURMA[%s] = ' % json.dumps(SEM))
    f.write(json.dumps(dados, ensure_ascii=False, indent=1))
    f.write(';\n')
print('%s: %d blocos, %d semanas, início %s' % (SAIDA, len(blocos), sum(len(b['semanas']) for b in blocos), inicio))
