# jornada-apresentacao Specification

## Purpose

Preservar a implementação comprovada dos estados, da interação e da composição da Jornada, mantendo explícita a diferença entre componente, viewport de teste e sessão alvo.

## Requirements

### Requirement: Manter a anatomia da Jornada antes da primeira análise

A superfície da Jornada SHALL manter canvas, contexto, cockpit e Investigação nos estados permitidos sem run, indicar indisponibilidade/vazio e preservar a negação de acesso sem revelar dados. A correção histórica de origem no develop não muda guard, papel, autorização ou disponibilidade de catálogo. Fonte: `DESIGN.md`, `docs/agrelli/jornada-aquisicao/VISUAL.md`, J049/J050 e mapa de testes AS.5/AS.6.

Rule: BR-J-TELA
Decision: approved

#### Scenario: Sessão autorizada sem configuração

Scenario ID: AC-J-TELA-VAZIA
- **WHEN** o catálogo autorizado responde com zero configurações ou há catálogo sem seleção aplicada
- **THEN** manter as quatro regiões, com instrução de estado e seletor quando aplicável; não fabricar grafo, fatos, resultado ou IA disponível.

#### Scenario: Negação depois de acesso anterior

Scenario ID: AC-J-TELA-NEGADA
- **WHEN** é retirado o callback de histórico de A, ou a leitura do run citado B retorna `forbidden`
- **THEN** retirar o callback de histórico oculta a narrativa anterior e apresenta conversa indisponível. `forbidden` de B bloqueia a superfície inteira: trocar capabilities em nova renderização não reabre o canvas nem oferece retorno ao run original. A origem local e o mock da vitrine não conferem autoridade.

### Requirement: Proteger a seleção aplicada e traduzir interfaces existentes

A Jornada SHALL distinguir rascunho de consulta aplicada, vincular seleção/fatos ao run e eliminar respostas atrasadas após limpeza, mudança de run, escopo ou negação. Rótulos existentes PT/ES são resolvidos pelo dicionário, sem traduzir identificadores, chaves de dados ou alterar o sentido da taxa. Fonte: controlador T08, J051/J052 e contrato analítico.

Rule: BR-J-INTERACAO
Decision: approved

#### Scenario: Rascunho editado enquanto a Investigação lê

Scenario ID: AC-J-INTERACAO-RASCUNHO
- **WHEN** se edita um recorte ainda não aplicado enquanto estão em voo evidências do run aplicado
- **THEN** não se aborta a leitura daquele run por essa edição; a pesquisa mantém período e seleção aplicados, e labels ES conhecidas não trocam taxa de alcance por maturação.

#### Scenario: Limpeza ou troca que invalida o run

Scenario ID: AC-J-INTERACAO-RECORTE
- **WHEN** ocorre limpeza efetiva, aplica-se outro recorte, muda o tenant ou perde-se autorização
- **THEN** resultados dependentes antigos não repovoam a Investigação, mesmo se a resposta antiga chegar depois.

### Requirement: Preservar semântica e controles da composição

Cockpit e canvas SHALL manter ações dentro da respectiva definição semântica, atribuição React Flow legível, controles nomeados, e fit que deixe os nós do grafo de referência visíveis sem cobertura pelo minimapa no recorte comprovado. Fonte: DESIGN 2.4, contratos J053–J055 e quadro de Identidade como evidência complementar, sem afirmar certificação integral.

Rule: BR-J-CANVAS
Decision: approved

#### Scenario: Ações e atribuição mantêm semântica

Scenario ID: AC-J-CANVAS-SEMANTICA
- **WHEN** o cockpit renderiza ações de investigação e o canvas renderiza controles e atribuição
- **THEN** as ações ficam dentro de `dd`, controles são nomeados e a atribuição preserva link e fonte legível de pelo menos 12 px. Botões irmãos de `dt`/`dd`, controles sem nome ou atribuição ilegível reprovam o recorte.

#### Scenario: Fit do grafo de referência no viewport estreito

Scenario ID: AC-J-CANVAS-FIT
- **WHEN** se usa Ajustar com os quatro nós da fixture de J054, viewport 390×852 e canvas útil de 312 px, nos dois temas
- **THEN** os quatro nós cabem; com o antigo piso de zoom 0,5, as bordas −18/330 ultrapassavam os 312 px. Ampliar, reduzir e selecionar continuam operáveis. Esse resultado verifica enquadramento, não interseção com minimapa.

#### Scenario: Minimapa não cobre nós nos recipientes medidos em desktop

Scenario ID: AC-J-CANVAS-OVERLAY
- **WHEN** se usa Ajustar com a fixture explícita de J055 nos recipientes 360/768/1280 em viewport desktop 1280×852, painel 150%, nos dois temas
- **THEN** os quatro nós já cabiam no contraste negativo, mas havia interseções de 20.550 e 15.019 px². No resultado verificado, os nós continuam enquadrados e não intersectam minimapa ou controles nos seis recortes (três recipientes × dois temas). Recipiente de 360 não comprova viewport móvel.

#### Scenario: Conteúdo sem grafo ou recorte fora da amostra

Scenario ID: AC-J-CANVAS-LIMITE
- **WHEN** a prova sucessora abre a Jornada real em viewport móvel 390×852 com catálogo vazio, sem fixture e sem run
- **THEN** comprovar a composição vazia sem grafo inventado, diálogo intrusivo ou overflow; não inferir fit ou ausência de interseção de nós. Axe sem violações na amostra ou build verde não estendem a prova a outro grafo ou recorte.
