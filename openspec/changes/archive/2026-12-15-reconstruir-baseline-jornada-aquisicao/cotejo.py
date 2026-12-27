"""Cotejo documental da Jornada. Lê Markdown, código e recibos como texto/dados."""
import argparse
from collections import Counter
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import re


J = 'docs/agrelli/jornada-aquisicao/'
UI = 'app/app/journey/_components/analytics/'
DB = 'tests/invariants/agrelli-journey-'
SRC = {
    'ingest': 'lib/agrelli/fingerprint/360/ingest.test.ts',
    'filters': DB + 'filters.test.ts', 'episodes': DB + 'episodes.test.ts',
    'facts': DB + 'source-facts.test.ts', 'outcomes': DB + 'outcomes.test.ts',
    'storage': DB + 'storage.test.ts', 'evidence': DB + 'evidence.test.ts',
    'sql-out': 'lib/agrelli/journey/analytics/outcomes-query.ts',
    'sql-agg': 'lib/agrelli/journey/analytics/aggregation-query.ts',
    'typed': 'lib/agrelli/journey/analytics/contract.ts',
    'registry': 'lib/agrelli/journey/saved-views/registry.ts',
    'sql-m3': 'supabase/migrations/20261003040000_0254_agrelli_saved_view_changes.sql',
    'contract': J + 'CONTRATO-ANALITICO.md', 'ledger': J + 'TASKS.md',
    'tx': 'lib/agrelli/journey/analytics/transaction.test.ts',
    'cursor': 'lib/agrelli/journey/analytics/cursor-store.test.ts',
    'conversation-db': 'tests/invariants/agrelli-analytics-conversation-store.test.ts',
    'qa': 'docs/testing/user-journey-map.md', 'visual-tasks': 'docs/agrelli/identidade-analitica/TASKS.md',
    'ui': UI + 'JourneyAnalytics.test.tsx', 'workspace': UI + 'AnalyticsWorkspace.test.tsx',
    'cockpit': UI + 'AnalyticsCockpit.test.tsx', 'canvas': UI + 'AnalyticsCanvas.tsx',
    'i18n': 'lib/i18n/dicionario.ts',
    'j53': J + 'tasks/TASK-J053.md', 'j54': J + 'tasks/TASK-J054.md', 'j55': J + 'tasks/TASK-J055.md',
    'turn': 'lib/agent-engine/agent/analytics-turn.test.ts',
    'turn-runtime': 'lib/agent-engine/agent/analytics-turn.ts',
    'questions': 'lib/agrelli/journey/analytics/standard-questions.test.ts',
    'm3': 'lib/agent-engine/agent/analytics-m3-runtime.test.ts',
    'm3store': 'lib/agrelli/journey/saved-views/m3-store.test.ts',
}


def require(predicate, label):
    if not predicate:
        raise ValueError(label)


def rejected(run, reason):
    try:
        run()
    except ValueError as error:
        require(str(error) == reason, f'Falha em condição diferente: {error} / {reason}')
    else:
        raise ValueError(f'Contraste aceito: {reason}')


def altered(text, before, after):
    require(before in text and before != after, f'contraste inválido: {before}')
    return text.replace(before, after, 1)


def records(md):
    out = {}
    for chunk in md.split('```text\n', 1)[1].split('\n```', 1)[0].split('\n\n'):
        ac, *rows = chunk.splitlines()
        require(ac not in out, f'AC repetido: {ac}')
        out[ac] = (dict(row.split(' ¦ ', 1) for row in rows if row.startswith(('WHEN ¦ ', 'THEN ¦ '))),
                   [row.split(' ¦ ', 1)[1] for row in rows if row.startswith('Limite ¦ ')],
                   [tuple(row.split(' ¦ ', 3)[1:]) for row in rows if row.startswith('Fonte ¦ ')])
    return out


def scenario(text, ac):
    match = re.search(rf'^Scenario ID: {ac}\n([\s\S]*?)(?=^#|\Z)', text, re.M)
    require(bool(match), f'{ac}: bloco ausente')
    return match[1].strip()


def excerpt_with_scope(anchor, texts):
    source, *context, extract = anchor
    file_text = texts[source]
    if not context:
        return source, file_text, extract
    match = re.search(r'^\s*it\("'+re.escape(context[0])+r'"[\s\S]*?(?=^\s*it(?:\.|\()|\Z)', file_text, re.M)
    require(match is not None, f'caso fonte ausente: {source}: {context[0]}')
    return source, match[0], extract


def check_scenario(ac, block, rubric, limits, anchors, texts):
    # Extract each actual clause independently. A valid ID cannot replace either clause.
    for edge in ('WHEN', 'THEN'):
        actual = re.findall(rf'^- \*\*{edge}\*\* (.+)$', block, re.M)
        require(actual == [rubric[edge]], f'{ac}: {edge}')
    for index, limit in enumerate(limits, 1):
        require(limit in block, f'{ac}: limite {index}')
    require(len(anchors)>=2, f'{ac}: cotejo insuficiente')
    for index, anchor in enumerate(anchors, 1):
        source, scope, extract = excerpt_with_scope(anchor,texts)
        require(extract in scope, f'{ac}: fonte {index} {source}')


def numeric_checks(blocks, sources):
    clock = 'AC-J-TEMPO-CORTE'
    occurrence = re.search(r'm\.occurred_at\s*(<=|<)\s*e\.deadline_at', sources['sql-out']).group(1)
    knowledge = re.search(r'\$3::timestamptz\s*(>=|>)\s*e\.deadline_at matured', sources['sql-out']).group(1)
    # Unidades sintéticas adjacentes: deadline 100, chegada 100, as_of 99 ou 100.
    tuples = [(cut >= 100 if knowledge == '>=' else cut > 100,
               100 < 100 if occurrence == '<' else 100 <= 100) for cut in (99, 100)]
    require(tuples==[(False,False),(True,False)] and f'occurred_at {occurrence} deadline_at' in blocks[clock] and f'as_of {knowledge} deadline_at' in blocks[clock],f'{clock}: dois relógios')
    cover = 'AC-J-METRICA-COBERTURA'
    a, b = re.search(r'matured_reached:(\d+),matured_without_observed_reach:(\d+),matured_indeterminate:0', sources['outcomes']).groups()
    d, e, n = re.search(r'matured_reached:(\d+),matured_indeterminate:(\d+),matured_without_observed_reach:(\d+)', sources['outcomes']).groups()
    require(int(e) == int(b), f'{cover}: contagem indeterminada')
    actual = [tuple(map(int, pair)) for pair in re.findall(r'`(\d+)/(\d+)`', blocks[cover])]
    require(actual == [(int(a), int(a)+int(b)), (int(d), int(d)+int(n))], f'{cover}: taxa derivada')
    scope = 'AC-J-METRICA-ESCOPO'
    elapsed = re.search(r'expect\(all.elapsed.p50_ms\).toBe\(([\d_]+)\);expect\(filtered.elapsed.p50_ms\).toBe\(([\d_]+)\)', sources['filters']).groups()
    require(tuple(int(x)//3_600_000 for x in elapsed) == (1, 2), f'{scope}: testemunha posterior')
    covered, uncovered = re.search(r"when covered and cardinality\(reasons\)=0 then '([^']+)' else '([^']+)' end reach", sources['sql-out']).groups()
    outcome = re.search(r'sem cobertura suficiente, o episódio é `([^`]+)` e sai do denominador; com cobertura suficiente e sem anomalias, é `([^`]+)` e continua avaliável', blocks[scope]).groups()
    require(outcome==(uncovered,covered) and (covered,uncovered)==('not_observed','indeterminate'), f'{scope}: disposição de cobertura')
    preview = 'AC-J-PREVIEW-CALCULO'
    a, b, c, d = map(int, re.search(r'orderingSetup\(\[(\d+), (\d+)\], \[(\d+), (\d+)\]\);', sources['questions'].split('8/100 versus 2/4',1)[1]).groups())
    pairs = {'A': (a,b), 'B': (c,d)}
    require(sorted(pairs,key=lambda x:pairs[x][0],reverse=True)==['A','B'] and sorted(pairs,key=lambda x:Fraction(*pairs[x]),reverse=True)==['B','A'], f'{preview}: ordenação')
    a, b, c, d = map(int, re.search(r'orderingSetup\(\[(\d+), (\d+)\], \[(\d+), (\d+)\]\);', sources['questions'].split('taxa nula vem depois de zero',1)[1]).groups())
    require(b==0 and d>0 and Fraction(c,d)==0 and 'taxa nula não é zero e fica depois das taxas calculadas' in blocks[preview], f'{preview}: nulo após zero')


def provenance(text, repo):
    def read(path):
        return (repo/path).read_text()
    def receipt(pattern):
        path, = (repo/J).glob('artifacts/'+pattern)
        return json.loads(path.read_text())
    rows = re.findall(r'^\| (J\d{3}) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$',text,re.M)
    require([j for j,*_ in rows]==[f'J{i:03}' for i in range(1,56)], 'J: IDs únicos')
    require(all(re.search(rf'^id: "{j}"$',read(J+f'tasks/TASK-{j}.md'),re.M) for j,*_ in rows), 'J: contrato literal')
    checklist='openspec/changes/concluir-jornada-aquisicao/tasks.md'
    active = re.findall(r'^- \[ \] (1\.\d+) (J\d{3}) (.+)$',read(checklist),re.M)
    require(len(active)==25 and [(j,'O'+i) for i,j,_ in active]==[(j,d.strip()) for j,_,_,d in rows if d.strip().startswith('O1.')], 'J: destinos operacionais')
    require(all(re.search(rf'^# {j} — {re.escape(title)}$',read(J+f'tasks/TASK-{j}.md'),re.M) for _,j,title in active), 'J: título literal no destino')
    require(Counter(re.findall(r'^\| (T\d{2}[^| ]+\.md) \|',text,re.M))==Counter(f.name for f in (repo/J).glob('T[0-9]*.md')) and '`CONTRATO-ANALITICO.md` é o T01 de fato' in text, 'J: fontes Txx/T01')
    old = text.split('### Retomada antiga 1–41')[1].split('## Risks')[0]
    require(list(map(int,re.findall(r'^\| (\d+) \|',old,re.M)))==list(range(1,42)), 'J: retomada 1–41')
    data={j:(e,d.strip()) for j,_,e,d in rows}
    require(data['J004'][1]=='FM / 1.2 / BR-J-FATO' and 'T01' in read(J+'tasks/TASK-J004.md'), 'J004: destino de fonte FP360')
    for ns, destination in (
        ([4,5,6,7,8], 'FM / 1.2 / BR-J-FATO'), ([10,11,12], 'FM / 1.2 / BR-J-TEMPO'),
        ([13,14,15,16], 'FM / 1.2 / BR-J-METRICA'), ([17,18,19,48], 'FM / 1.2 / BR-J-RUN'),
        ([49,50], 'AP / 1.3 / BR-J-TELA'), ([51,52], 'AP / 1.3 / BR-J-INTERACAO'),
        ([53,54,55], 'AP / 1.3 / BR-J-CANVAS'),
    ):
        require(all(data[f'J{n:03}'][1]==destination for n in ns), 'J: famílias de contrato recuperado')
    require(all(data[f'J{n:03}'][1].startswith('1.1 receipt') for n in (1,2,3,20,21)) and data['J009'][1].startswith('1.1 proposta histórica') and data['J046'][1]=='1.1 diagnóstico, sem benchmark', 'J: recibos, proposta e diagnóstico')
    require('dependsOn: ["J017", "J048"]' in read(J+'tasks/TASK-J018.md') and 'dependsOn: ["J017"]' in read(J+'tasks/TASK-J048.md'), 'J048: precedência')
    ledger=read(J+'TASKS.md')
    receipt21=ledger.split('### J021 — aplicação concluída',1)[1]
    j21=data['J021'][0]; applied, excluded=j21.split('excluídos')[0].rsplit(';',1)
    require(set(re.findall(r'\b02\d{2}\b',applied))==set(re.findall(r'\b02\d{2}\b',receipt21.split('Readback em conexão independente:',1)[0]))=={'0246','0247','0248','0251','0252'} and set(re.findall(r'\b02\d{2}\b',excluded))=={'0249','0250','0253','0254'}, 'J021: lote do apply')
    numbers=tuple(map(int,re.search(r'presença de (\d+) relações e (\d+) funções.*?RLS habilitada/forçada nas (\d+) tabelas',receipt21).groups()))
    found=re.search(r'(\d+) relações/(\d+) funções/(\d+) tabelas RLS vazias',j21)
    require(found is not None and tuple(map(int,found.groups()))==numbers and 'Todas as nove tabelas novas possuem zero linhas.' in receipt21 and 'sem alteração do histórico CLI' in j21 and 'Nenhum cadastro, fixture, importação' in receipt21, 'J021: contagem, RLS e limites')
    later=ledger.split('O diagnóstico acima era um retrato do código antes desta continuação',1)[1].split('**40 —',1)[0]
    require('implementado localmente, prova operacional pendente' in later and 'claim antes do provider' in later and 'ainda retorna `null`' in later and 'sem carregar automaticamente ou expor pending' in later, '38/39: fonte sucessora')
    def historical(number):
        return re.search(rf'^\| {number} \| ([^|]+) \|$',old,re.M)[1].strip()
    require(historical(38)=='Retrato “não wired” superado pela continuação: wiring M3 local, manifesto nulo, sem efeito real → J042–J044.' and historical(39)=='UI e histórico explícito `committed` locais, sem pending, sem browser autenticado com efeito → J045.', '38/39: linhas da retomada')
    require('Sucessor do item 38: seleção, claim, tools, envelope separado e readback implementados' in data['J042'][0] and 'J036/J041' in data['J042'][0] and 'Item 39 sucessor: UI e histórico explícito `committed`, pending indisponível; falta artefato do run da sessão' in data['J045'][0], '38/39: disposição sucessora')
    first=receipt('t11/sql-b-combined-pg-01.json'); second=receipt('t11/sql-b-combined-pg-02.json')
    require((first['exit_code'],first['harness_tree_guard_reached'],second['exit_code'],second['harness_tree_guard_reached'])==(143,False,0,True) and 'PG descartável' in old, 'SQL-B: histórico')
    d9=receipt('t07/d9-performance-2026*.json'); c2=receipt('t07/c2-components-2026*.json')
    j46=data['J046'][0]
    require(not d9['p95_or_250k_proven'] and d9['production_functions_unchanged'] and d9['stop_reason'].startswith('query_gate:') and c2['arrivals_per_fixture']==24 and c2['no_performance_claim'] and 'reprovou 2164,73/1083,71/1023,55 ms' in j46 and 'sem p95/250 mil' in j46 and 'sem adoção' in j46, 'J046: diagnóstico negativo')
    for path in ('docs/index.md',J+'README.md',J+'TASKS.md'):
        refs=re.findall(r'\]\(([^)]+/concluir-jornada-aquisicao/tasks\.md)\)',read(path))
        require({(repo/Path(path).parent/ref).resolve() for ref in refs}=={(repo/checklist).resolve()},'J: três pontes')


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--repo',type=Path,required=True)
    cli.add_argument('--change',type=Path,required=True)
    args=cli.parse_args(); repo=args.repo.resolve(); change=args.change.resolve()
    require(change.is_relative_to(repo/'openspec/changes'), 'localização do catálogo')
    texts={key:(repo/path).read_text() for key,path in SRC.items()}
    specs={ac:text for spec in sorted(change.glob('specs/*/spec.md')) if (text:=spec.read_text()) for ac in re.findall(r'^Scenario ID: (AC-J-[\w-]+)$',text,re.M)}
    ledger=(change/'plan.md').read_text(); rules={ac:br for br,ac in re.findall(r'^Rule scenario: (BR-[\w-]+) => (AC-[\w-]+)$',ledger,re.M)}
    rubrics=records((change/'confrontos.md').read_text()); blocks={ac:scenario(text,ac) for ac,text in specs.items()}
    require(len(blocks)==24 and set(blocks)==set(rubrics)==set(rules) and Counter(rules.values())=={
        'BR-J-FATO':2,'BR-J-TEMPO':2,'BR-J-METRICA':3,'BR-J-RUN':3,'BR-J-TELA':2,
        'BR-J-INTERACAO':2,'BR-J-CANVAS':4,'BR-J-CONVERSA':2,'BR-J-PREVIEW':2,'BR-J-VISAO':2,
    }, 'denominador AC')
    design=(change/'design.md').read_text()
    provenance(design,repo)
    for before,after,reason in (
        ('| J048 |','| X048 |','J: IDs únicos'), ('| O1.23 |','| O1.22 |','J: destinos operacionais'),
        ('| FM / 1.2 / BR-J-FATO |','| AP / 1.3 / BR-J-FATO |','J004: destino de fonte FP360'),
        ('0246/0247/0248/0251/0252, 10 relações','0246/0247/0248/0249/0250/0251/0252/0253/0254, 10 relações','J021: lote do apply'),
        ('10 relações/18 funções/9 tabelas RLS vazias','1 relação/1 função/0 tabelas RLS','J021: contagem, RLS e limites'),
        ('seleção, claim, tools, envelope separado e readback implementados','wiring ausente','38/39: disposição sucessora'),
        ('UI e histórico explícito `committed`, pending indisponível','histórico pending publicado','38/39: disposição sucessora'),
        ('wiring M3 local, manifesto nulo, sem efeito real → J042–J044','wiring ausente, manifesto ativo e efeito provado → J042–J044','38/39: linhas da retomada'),
        ('locais, sem pending, sem browser autenticado com efeito → J045','locais, com pending e efeito em browser provado → J045','38/39: linhas da retomada'),
        ('reprovou 2164,73/1083,71/1023,55 ms','aprovou 2164,73/1083,71/1023,55 ms','J046: diagnóstico negativo'),
    ):
        rejected(lambda:provenance(altered(design,before,after),repo),reason)
        print(f'1.1 recusa: {reason}')
    print('1.1 íntegro: 55 J, 30 Txx + T01, 41 históricos e 25 destinos')
    count=0
    for ac,(rubric,limits,anchors) in rubrics.items():
        block=blocks[ac]
        check_scenario(ac,block,rubric,limits,anchors,texts)
        for edge in ('WHEN','THEN'):
            before=f'- **{edge}** {rubric[edge]}'
            text=altered(specs[ac],before,f'- **{edge}** É permitido o contrário: {rubric[edge]}')
            rejected(lambda:check_scenario(ac,scenario(text,ac),rubric,limits,anchors,texts),f'{ac}: {edge}')
        for index, limit in enumerate(limits, 1):
            rejected(lambda:check_scenario(ac,altered(block,limit,'Sem a restrição indicada.'),rubric,limits,anchors,texts),f'{ac}: limite {index}')
        for index,anchor in enumerate(anchors,1):
            source,scope,extract=excerpt_with_scope(anchor,texts)
            overlay={**texts, source:altered(texts[source],scope,scope.replace(extract,'⟦asserção de contraste⟧'))}
            rejected(lambda:check_scenario(ac,block,rubric,limits,anchors,overlay),f'{ac}: fonte {index} {source}')
            count+=1
        print(f'{rules[ac]}/{ac}: íntegro; WHEN/THEN recusados; fontes {len(anchors)}/{len(anchors)} recusadas' + (f'; limites {len(limits)}/{len(limits)} recusados' if limits else ''))
    numeric_checks(blocks,texts)
    for op,other in (('occurred_at<e.deadline_at','occurred_at<=e.deadline_at'),('timestamptz>=e.deadline_at matured','timestamptz>e.deadline_at matured')):
        overlay={**texts,'sql-out':altered(texts['sql-out'],op,other)}
        rejected(lambda:numeric_checks(blocks,overlay),'AC-J-TEMPO-CORTE: dois relógios')
    print('AC-J-TEMPO-CORTE: dois relógios recusam inclusividade de alcance e exclusividade de maturação')
    ac='AC-J-METRICA-COBERTURA'; changed={**blocks,ac:altered(blocks[ac],'`160/160`','`160/1000`')}
    rejected(lambda:numeric_checks(changed,texts),f'{ac}: taxa derivada')
    for name,old,new,edge in (
        ('TEMPO-PREFIXO','permanece fora da coorte','passa a integrar a coorte','THEN'),
        ('METRICA-COBERTURA','Se `matured_evaluable` for zero, a taxa é `null`.','Se `matured_evaluable` for zero, a taxa é zero.','THEN'),
        ('CANVAS-OVERLAY','os quatro nós já cabiam no contraste negativo','os quatro nós não cabiam no contraste negativo','THEN'),
        ('CANVAS-LIMITE','sem fixture e sem run','com fixture e com run','WHEN'),
        ('CONVERSA-RECUSA','ocultar a narrativa dependente','exibir a narrativa dependente','THEN'),
        ('PREVIEW-LIMITE','permanece `candidate`','é promovido a `deterministic`','THEN'),
        ('VISAO-PROPOSTA','proposta como não aplicada','proposta como `committed`','THEN'),
        ('VISAO-RECUSA','retorna `conversation_conflict`, sem reaplicar','permite novo efeito','THEN'),
    ):
        ac='AC-J-'+name; rubric,limits,anchors=rubrics[ac]
        rejected(lambda:check_scenario(ac,scenario(altered(specs[ac],old,new),ac),rubric,limits,anchors,texts),f'{ac}: {edge}')
        print(f'{ac}: contraste específico recusado ({edge})')
    ac='AC-J-METRICA-COBERTURA'; rubric,limits,anchors=rubrics[ac]
    target='episodes_total:1000,matured_reached:160,matured_without_observed_reach:840,matured_rate:.16'
    index=anchors.index(('filters',target))+1
    changed_source={**texts,'filters':altered(texts['filters'],target,target.replace('.16','.99'))}
    rejected(lambda:check_scenario(ac,blocks[ac],rubric,limits,anchors,changed_source),f'{ac}: fonte {index} filters')
    print(f'{ac}: asserção fonte .16 → .99 recusada antes do hash')
    for name,key,original,mutation,reason in (
        ('METRICA-FILTRO','delta','são exclusivos de `identity.confidence.score`','são válidos também para VPN','limite 2'),
        ('CANVAS-OVERLAY','j55','quatro nós cabem no canvas','quatro nós ficam fora do canvas','fonte 2 j55'),
        ('VISAO-PROPOSTA','delta','A fonte canônica de manifesto continua nula.','A fonte canônica de manifesto está ativa.','limite 3'),
        ('CONVERSA-CITACAO','ui','expect(f.referenced.evidence.mock.calls[0]![1]).toEqual(f.b.run);','expect(f.referenced.evidence.mock.calls[0]![1]).toEqual(f.a.run);','fonte 4 ui'),
        ('TELA-NEGADA','delta','retirar o callback de histórico oculta a narrativa anterior','retirar o callback de histórico bloqueia toda a superfície','THEN'),
        ('VISAO-RECUSA','delta','sem avaliar grant nem consumir quota','avaliando grant e consumindo quota','THEN'),
        ('VISAO-RECUSA','delta',"zero grants elegíveis retorna `forbidden`","zero grants elegíveis retorna `unavailable`",'THEN'),
        ('VISAO-RECUSA','delta','múltiplos retornam `grant_ambiguous`','múltiplos escolhem o primeiro grant','THEN'),
    ):
        ac='AC-J-'+name; rubric,limits,anchors=rubrics[ac]
        block=altered(blocks[ac],original,mutation) if key=='delta' else blocks[ac]
        overlay=texts if key=='delta' else {**texts,key:altered(texts[key],original,mutation)}
        rejected(lambda:check_scenario(ac,block,rubric,limits,anchors,overlay),f'{ac}: {reason}')
        print(f'{ac}: contraste R2 recusado ({reason})')
    print(f'24/24 AC; 48 cláusulas; {count} excertos; taxa adulterada recusada por derivação; escopo e ordenação conferidos')
    # Frescor somente depois do cotejo: nunca fundamenta a rejeição semântica.
    manifest=json.loads((change/'candidate-manifest.json').read_text())['paths']
    paths={e['path'] for e in manifest if e['state']=='present'}
    require(set(SRC.values())<=paths,'fonte fora do manifesto')
    payload=b''.join(f'{name}\t{sha256((repo/name).read_bytes()).hexdigest()}\n'.encode() for name in sorted(paths))
    actual=sha256(payload).hexdigest()
    recorded=re.search(r'^Entradas recapturadas: `([0-9a-f]{64})`\.',(change/'prova-documental.md').read_text(),re.M)
    require(recorded is not None and actual==recorded[1],f'Entradas alteradas ou sem recibo: {actual}')
    print(f'Frescor posterior: {len(paths)} entradas {actual}')


if __name__=='__main__':
    main()
