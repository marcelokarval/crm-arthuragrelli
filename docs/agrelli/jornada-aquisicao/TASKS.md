# Plano de execução — Jornada analítica

Versão 4 · 2026-10-03 · Reestruturação documental solicitada pelo proprietário.

> **Sucessão de autoridade:** o [OpenSpec ativo `concluir-jornada-aquisicao`](../../../openspec/changes/concluir-jornada-aquisicao/tasks.md) é o índice de estado das pendências (25: J022–J045 e J047, IDs bridge `1.xx`). A reconstrução `reconstruir-baseline-jornada-aquisicao` contém o mapa em `design.md`; localizar pelo nome em mudanças ativas ou no archive após o fechamento. Os [contratos após sync](../../index.md#execução-agrelli-no-openspec), as tabelas, provas e contratos J preservam a origem. Não atualizar estado aqui. Permanecem a ordem sequencial das tarefas funcionais, as restrições de cada contrato e a autorização específica para efeitos.

## Regra de execução do quadro original

Este foi o **índice de estado original**. O [índice ativo](../../../openspec/changes/concluir-jornada-aquisicao/tasks.md) é seu sucessor; as entradas abaixo são históricas. T00–T13 são pacotes, não tarefas executáveis. Os 47 contratos-base J001–J047 delimitam problemas e entregas; J048 é uma correção unitária restrita, criada após falha reproduzida e inserida antes do fechamento J018. Nenhum contrato cria autorização nova de banco, dados reais, provedor ou produção. O objetivo e os marcos M1–M3 permanecem. A criação dos contratos foi documental; execução e provas posteriores estão registradas abaixo.

Limite preservado na retomada: uma tarefa funcional por vez na sessão responsável, sem agentes, paralelismo ou comunicação com outras sessões. Não parar após cada aceite para pedir continuação. Tratar bloqueios apenas na fronteira específica e seguir trabalho independente. Instruções antigas de dispatch/modelos/paralelismo adiante são histórico e estão revogadas pelas ordens humanas posteriores.

Cada contrato tem um problema, entrega, entradas exatas, dependências, exclusões, prova e encerramento. `write: []` significa inspeção/prova ou preparação, sem licença para refazer código; operações têm autorização própria. Uma correção só nasce após defeito reproduzido, com paths exatos e teste definido. Registrar pelo ID e contrato da mudança ativa, sem acrescentar linha neste quadro histórico ou gerar tarefas de implementação para lacunas presumidas.

**Não refazer trabalho aceito.** Reaproveitar provas ainda válidas; atualizar apenas o que divergiu. J001–J003 e J004–J006 são as primeiras fronteiras de reconciliação para runtime e modelagem. Depois, fechar fonte/consulta/API/tela antes de ampliar IA/templates. J046 fecha a avaliação já existente de T07, sem nova medição; pode ser consolidada imediatamente por evidência documental. Essa sequência é uma prioridade por dependência e proximidade da entrega visível, não uma estimativa fictícia de duração.

Uma execução tem uma prova final focal. Repetição somente após correção concreta ou falha diagnosticada, no mesmo escopo; não usar tentativas sucessivas para abrir D10/C3 ou repetir benchmark. Não iniciar ciclos de refinamento de T07/T11. Resultado negativo pode encerrar diagnóstico, mas mantém capacidade não entregue. Dependência não atendida significa bloqueado, não concluído.

## Índice dos contratos delimitados

Estado inicial uniforme **a reconciliar**, não “a reimplementar”. Conferir a evidência antes de executar; `concluído por evidência` exige vínculo ao estado atual. Registrar aqui resultado, prova e bloqueio de cada item. O snapshot RECUPERACAO-2026-10-03.md continua evidência do banco local, não comprovação do pool efetivo.

| ID | Pacote de origem | Uma entrega | Dependências | Estado / prova |
| --- | --- | --- | --- | --- |
| [J001](tasks/TASK-J001.md) | T00 | Confirmar o banco efetivo do Next | nenhuma | Preflight confirmado: configuração127.0.0.1:54322/postgres e conexão PG15.8; pool residente do Next não invocado, prova autenticada permanece J026/J027 |
| [J002](tasks/TASK-J002.md) | T13 | Inventariar o delta físico do schema | J001 | Concluído: [inventário físico](DELTA-SCHEMA-LOCAL.md); objetos nominais0246–0254 ausentes no destino configurado |
| [J003](tasks/TASK-J003.md) | T06 | Conferir o papel efetivo da conexão | J001 | Concluído com resultado negativo: postgres não membro de worker; SET LOCAL ROLE retornou42501; nenhum grant aplicado |
| [J004](tasks/TASK-J004.md) | T01 | Identificar o corpus FPJS de referência | nenhuma | Concluído como manifesto de referência: 4 fontes/hashes documentados, 11 v3 + 2 v4, 11 eventos; corpos não reabertos |
| [J005](tasks/TASK-J005.md) | T01/T02 | Mapear cada caminho FPJS para seu destino | J004 | Concluído: [matriz de 226 paths](MATRIZ-ENTRADA-FPJS.md); runtime catálogo × SQL 226/226; transformação e restrições explícitas; sem prova de implantação |
| [J006](tasks/TASK-J006.md) | T01/T02 | Reconciliar estados de valor na extração | J005 | Concluído como reconciliação estática: absent/null/false/zero/invalid/provider_error e unknown identificados no extrator; sem repetir testes |
| [J007](tasks/TASK-J007.md) | T02 | Conferir replay da entrada FPJS | J005 | Concluído como reconciliação estática: captura precede parse; replay reaproveita artefato e não sintetiza chegadas; provas existentes localizadas, sem reexecução |
| [J008](tasks/TASK-J008.md) | T02 | Conferir a relação evento-chegada | J005 | Concluído como reconciliação estática: arrivals explícitas separadas do evento; teste existente cobre zero e duas chegadas do mesmo evento |
| [J009](tasks/TASK-J009.md) | T02 | Delimitar o catálogo de páginas da camada 1 | J008 | Concluído como proposta de páginas: CP possui pares v2 e v3; site/binding/clock/tenant exigem cadastro confiável posterior; sem criar catálogo |
| [J010](tasks/TASK-J010.md) | T02 | Conferir a resolução temporal de uma página | J009 | Concluído por reconciliação de prova histórica: source.ts SHA corresponde ao aceite; resolver temporal e supersessão preservados; não prova catálogo ativo |
| [J011](tasks/TASK-J011.md) | T03 | Conferir a âncora de episódio | J010 | Concluído por prova histórica correspondente: episodes-query.ts SHA preservado; âncora/reentrada/prazo exclusivo conferidos |
| [J012](tasks/TASK-J012.md) | T04 | Conferir um alcance eventual | J011 | Concluído por prova histórica correspondente: outcomes-query.ts SHA preservado; alcance estrito/eventual e testemunhas conferidos |
| [J013](tasks/TASK-J013.md) | T04 | Conferir ausência de avanço e cobertura | J012 | Concluído como disposição de cobertura: sem adapter operacional, ausência é indeterminada; não abandono ou taxa coberta por inferência |
| [J014](tasks/TASK-J014.md) | T05 | Mapear campo e operador de filtro | J006 | Concluído: cinco campos, operadores e três escopos mapeados no contrato atual; demais dimensões não suportadas pelo funil |
| [J015](tasks/TASK-J015.md) | T05 | Conferir correlação de filtros no contexto | J014 | Concluído por reconciliação estática e hashes históricos: filters/aggregation preservados; contraprova de snapshots separadas existente, sem nova rodada PG |
| [J016](tasks/TASK-J016.md) | T05 | Conferir denominador e total integral | J013, J015 | Concluído por prova histórica correspondente: agregação preservada; referência sintética1000 episódios/160alcances/840indeterminados; não taxa real |
| [J017](tasks/TASK-J017.md) | T05 | Conferir reprodução do run retido | J016 | Concluído localmente:6 testes do store passaram na rodada focal; fonte/SQL retidos possuem provas históricas; sem readback de run ativo |
| [J018](tasks/TASK-J018.md) | T06 | Conferir vínculo do cursor de evidências | J017 | Concluído localmente após J048:hash/binding/gate antes de commit e negativas de create/read; expiração/isolamento SQL com provas históricas, sem PG ativo |
| [J019](tasks/TASK-J019.md) | T05 | Conferir cancelamento da consulta | J017 | Concluído localmente:10 testes de timeout/cleanup/rollback/checkout/commit incerto passaram; sem alegar cancelamento PG imediato |
| [J020](tasks/TASK-J020.md) | T13 | Preparar pacote mínimo de ativação do motor | J002, J003, J009, J019 | Concluído como preparação: [packet mínimo](ATIVACAO-MOTOR-LOCAL.md),0246/0247/0248/0251/0252 e memberships delimitadas; sem apply |
| [J021](tasks/TASK-J021.md) | T13 | Aplicar somente o delta autorizado | J020 | Concluído em 2026-10-03: cinco migrations aplicadas; 10 relações/18 funções/9 tabelas RLS verificadas; owners temporários e CREATE retirados, worker efetivo; catálogos vazios |
| [J022](tasks/TASK-J022.md) | T13 | Preparar a configuração da organização alvo | J009, J020 | A reconciliar; sem execução nova |
| [J023](tasks/TASK-J023.md) | T13 | Cadastrar a configuração autorizada | J021, J022 | A reconciliar; sem execução nova |
| [J024](tasks/TASK-J024.md) | T13 | Preparar a entrada limitada de dados | J005, J023 | A reconciliar; sem execução nova |
| [J025](tasks/TASK-J025.md) | T13 | Inserir o lote autorizado pelo ingresso | J024 | A reconciliar; sem execução nova |
| [J026](tasks/TASK-J026.md) | T06 | Comprovar catálogo na sessão alvo | J023 | Bloqueado por configuração ausente: leitura autenticada local retornou200/items0 em2026-11-16. Origem do develop corrigida por J049; não prova configuração cadastrada nem isolamento entre dois tenants. Sem cadastro novo. |
| [J027](tasks/TASK-J027.md) | T06 | Comprovar uma execução pela API | J025, J026 | A reconciliar; sem execução nova |
| [J028](tasks/TASK-J028.md) | T06 | Comprovar uma página de evidências pela API | J027, J018 | A reconciliar; sem execução nova |
| [J029](tasks/TASK-J029.md) | T08 | Reconciliar cockpit com o run | J027 | A reconciliar; sem execução nova |
| [J030](tasks/TASK-J030.md) | T08 | Reconciliar uma aresta do canvas | J029 | A reconciliar; sem execução nova |
| [J031](tasks/TASK-J031.md) | T08 | Comprovar investigação de um episódio | J028, J030 | A reconciliar; sem execução nova |
| [J032](tasks/TASK-J032.md) | T08 | Conferir limpeza e resposta atrasada | J031 | A reconciliar; sem execução nova |
| [J033](tasks/TASK-J033.md) | T08 | Reconciliar as traduções da superfície atual | J032 | A reconciliar; sem execução nova |
| [J034](tasks/TASK-J034.md) | T09 | Preparar uma chamada de IA autorizada | J027 | A reconciliar; sem execução nova |
| [J035](tasks/TASK-J035.md) | T09 | Comprovar uma pergunta livre de leitura | J034, J031 | A reconciliar; sem execução nova |
| [J036](tasks/TASK-J036.md) | T09 | Comprovar recuperação de um turno | J035 | A reconciliar; sem execução nova |
| [J037](tasks/TASK-J037.md) | T10 | Comprovar preview de pages_to_form | J029 | A reconciliar; sem execução nova |
| [J038](tasks/TASK-J038.md) | T10 | Dispor o gate de promoção determinística | J037, J046 | A reconciliar; sem execução nova |
| [J039](tasks/TASK-J039.md) | T11 | Conferir persistência humana de uma visão | J017 | Parcial:4/4 testes do wrapper humano passaram; não cobrem create/read de definição no banco ativo; SQL0250 ausente, capacidade não encerrada |
| [J040](tasks/TASK-J040.md) | T11 | Comprovar readback HTTP de uma visão | J039, J021 | A reconciliar; sem execução nova |
| [J041](tasks/TASK-J041.md) | T11 | Comprovar abertura da visão no workspace | J040, J032 | A reconciliar; sem execução nova |
| [J042](tasks/TASK-J042.md) | T11 | Reconciliar o wiring M3 atual | J036, J041 | A reconciliar; sem execução nova |
| [J043](tasks/TASK-J043.md) | T11 | Delimitar a fonte do manifesto canônico | J042 | A reconciliar; sem execução nova |
| [J044](tasks/TASK-J044.md) | T11 | Comprovar uma alteração M3 autorizada | J043 | A reconciliar; sem execução nova |
| [J045](tasks/TASK-J045.md) | T11 | Comprovar apresentação de um artefato M3 | J044 | A reconciliar; sem execução nova |
| [J046](tasks/TASK-J046.md) | T07 | Encerrar avaliação da escala existente | nenhuma | Concluído: avaliação documental; hashes D9/C2 conferidos; latência reprovada, 250 mil não demonstrado; nenhum benchmark novo |
| [J047](tasks/TASK-J047.md) | T12 | Reconciliar a entrega com o que o usuário vê | J031, J033, J036, J038, J041, J045 | A reconciliar; sem execução nova |
| [J049](tasks/TASK-J049.md) | T06 / develop | Corrigir divergência da origem local autorizada | nenhuma | Concluído localmente em2026-11-16: harness RED403≠200 e GREEN exit0 após alterar somente NEXT_PUBLIC_APP_URL e reiniciar o Next autorizado. Capacidades200, catálogo200/items0, seletor visível e negação ausente; captura1280×940 inspecionada. ESLint focal exit0. Outros bytes/permissões da configuração preservados; guard/banco intactos. Não fecha J023/J026 nem V09. |
| [J050](tasks/TASK-J050.md) | T08 / redesign | Composição completa antes da primeira análise | nenhuma | Implementado e verificado no recorte atual:4 regiões sem grafo fictício; catálogo real200/items0;1280 claro/escuro e704/459 estreitos sem overflow. Regressão111/111 compartilhada com J051/J053. Matriz completa e revisão final da missão pendentes, não encerra V09/J026. |
| [J051](tasks/TASK-J051.md) | T08 / regressão | Preservar investigação ao editar rascunho | nenhuma | Verificado localmente após RED: leitura do run aplicado não é abortada ao editar draft;111/111 em5 arquivos fechados, incluindo atraso/escopo/revogação. `journey-regression-current.log` na missão24fd8667. Sem mudança de autoridade ou transporte. |
| [J052](tasks/TASK-J052.md) | T08 / i18n | Completar espanhol da superfície atual | nenhuma | Verificado localmente:13 chaves existentes e novas chaves J050 traduzidas; gate AST integral aprovado no runner fechado90/90,15 arquivos. Não encerra J033 nem comprova backend/M3. |
| [J053](tasks/TASK-J053.md) | T08 / acessibilidade | Corrigir semântica e atribuição nos componentes reais | nenhuma | Verificado no recorte: RED7 botões fora de dd →111/111; atribuição12px e contraste7,41 claro/8,30 escuro; controles44px, ampliar/reduzir/ajustar funcionais em459. Axe0 violações,10 contrastes inconclusivos na geometria do grafo, não certificação integral. Ver `j053-browser-*-green.log` na missão24fd8667. |
| [J054](tasks/TASK-J054.md) | T08 / geometria | Enquadrar todos os nós ao ajustar canvas estreito | J053 | Verificado em390×852 claro/escuro após RED: todos os4 nós dentro do canvas312px; zoom pode reduzir abaixo de0,5, ampliar/reduzir/ajustar preservados. Captura de viewport inspecionada;111/5, tipos e lint exit0. `canvas-fit-390-*-green.log` na missão24fd8667. Demais larguras/zoom continuam no gate integrado. |

| [J055](tasks/TASK-J055.md) | T08 / geometria | Não cobrir nós com o minimapa após Ajustar | J054 | Verificado localmente após RED: minimapa ao lado dos controles,4 nós enquadrados e sem interseção com overlays em hosts360/768/1280 nos dois temas; painel150% confirmado pelo humano,viewport1280. Jornada111/5,composições23/8,tipos finais,lint0/360 e build exit0. `visible-continuation.md` na missão24fd8667; não prova viewport móvel nem encerra a missão. |

## Análise de cada documento anterior

Correção focal acrescentada: [J048](tasks/TASK-J048.md), somente mock do gate final em cursor-store.test.ts. Estado: **concluído**,3/3 testes focais e ESLint aprovados, após falha reproduzida na rodada inicial (16/17). Ordem: J017 → J048 → J018, sem reabrir os demais casos verdes.

Foram identificados 30 documentos Txx, com 4.359 linhas antes desta revisão, além das 795 linhas do TASKS.md. Não existiam TASK-*.md individuais neste pacote. O contrato T01 estava em CONTRATO-ANALITICO.md; sua rastreabilidade aparece em J004–J006 e nos contratos de episódios/métricas. A frente de identidade visual tem outro TASKS.md e não foi alterada.

A revisão abaixo é documental: compara fronteiras, pendências e registros posteriores; não certifica código ou provas antigas. Cabeçalhos iniciais de “candidato/pendente” em vários arquivos são históricos e não prevalecem automaticamente sobre os deltas posteriores. A evidência deve ser conferida na tarefa correspondente.

| Documento inspecionado | Problema de fronteira / disposição | Contratos |
| --- | --- | --- |
| [T00-INVENTARIO.md](T00-INVENTARIO.md) | Inventário histórico descreve consumidor anterior; não prova o runtime atual. | [J001](tasks/TASK-J001.md), [J002](tasks/TASK-J002.md), [J003](tasks/TASK-J003.md) |
| [T02-FONTES.md](T02-FONTES.md) | Mistura extração histórica, catálogo, bridge, relógios e ACL. | [J005](tasks/TASK-J005.md), [J006](tasks/TASK-J006.md), [J007](tasks/TASK-J007.md), [J008](tasks/TASK-J008.md), [J009](tasks/TASK-J009.md), [J010](tasks/TASK-J010.md) |
| [T03-EPISODIOS.md](T03-EPISODIOS.md) | Semântica e deltas de composição coexistem; conferir âncora sem abrir otimização. | [J011](tasks/TASK-J011.md) |
| [T04-RESULTADOS.md](T04-RESULTADOS.md) | Alcance, adjacência e cobertura precisam de aceites diferentes. | [J012](tasks/TASK-J012.md), [J013](tasks/TASK-J013.md) |
| [T05-FILTROS.md](T05-FILTROS.md) | Catálogo de operadores, correlação e agregação são problemas distintos. | [J014](tasks/TASK-J014.md), [J015](tasks/TASK-J015.md), [J016](tasks/TASK-J016.md) |
| [T05-LIMITES-EXECUCAO.md](T05-LIMITES-EXECUCAO.md) | Cancelamento e cleanup não devem reabrir o motor inteiro. | [J019](tasks/TASK-J019.md) |
| [T05-PERSISTENCIA.md](T05-PERSISTENCIA.md) | Retenção do run e vínculo dos cursores têm encerramentos distintos. | [J017](tasks/TASK-J017.md), [J018](tasks/TASK-J018.md) |
| [T06-API.md](T06-API.md) | Transporte, principal e integração efetiva aparecem sob um aceite amplo. | [J003](tasks/TASK-J003.md), [J026](tasks/TASK-J026.md), [J027](tasks/TASK-J027.md) |
| [T06-CONFIGURACOES.md](T06-CONFIGURACOES.md) | Descoberta não cria catálogo; provar cadastro e leitura separadamente. | [J022](tasks/TASK-J022.md), [J023](tasks/TASK-J023.md), [J026](tasks/TASK-J026.md) |
| [T06-EVIDENCIAS.md](T06-EVIDENCIAS.md) | SQL retido, cursor e transporte não são prova única. | [J018](tasks/TASK-J018.md), [J028](tasks/TASK-J028.md) |
| [T07-COMPONENTES-EXPERIMENTO.md](T07-COMPONENTES-EXPERIMENTO.md) | C1/C2 são experimentos pequenos, não adoção nem autorização para repetir. | [J046](tasks/TASK-J046.md) |
| [T07-PERFORMANCE.md](T07-PERFORMANCE.md) | D1–D9 acumulam refinamentos; encerrar avaliação existente sem novo benchmark. | [J046](tasks/TASK-J046.md) |
| [T07-VALIDACAO-INTEGRAL-A.md](T07-VALIDACAO-INTEGRAL-A.md) | Correção 0252 não comprova escala; preservar como evidência da preparação. | [J002](tasks/TASK-J002.md), [J020](tasks/TASK-J020.md), [J046](tasks/TASK-J046.md) |
| [T08-APRESENTACAO.md](T08-APRESENTACAO.md) | Copy/enums e renderização devem ser separados de funcionalidade dos dados. | [J029](tasks/TASK-J029.md), [J033](tasks/TASK-J033.md) |
| [T08-I18N.md](T08-I18N.md) | Inventário acumulado pode estar defasado dos consumidores atuais. | [J033](tasks/TASK-J033.md) |
| [T08-INTEGRACAO-CONVERSA.md](T08-INTEGRACAO-CONVERSA.md) | Conversa, recuperação e navegação a outro run não fecham no teste isolado. | [J031](tasks/TASK-J031.md), [J035](tasks/TASK-J035.md), [J036](tasks/TASK-J036.md) |
| [T08-INTEGRACAO-PAGINA.md](T08-INTEGRACAO-PAGINA.md) | Montagem da página não demonstra API/PG/tenant disponíveis. | [J026](tasks/TASK-J026.md), [J029](tasks/TASK-J029.md) |
| [T08-INTEGRACAO-PERGUNTAS.md](T08-INTEGRACAO-PERGUNTAS.md) | Preview de pergunta não equivale a promoção determinística. | [J037](tasks/TASK-J037.md), [J038](tasks/TASK-J038.md) |
| [T08-INTEGRACAO.md](T08-INTEGRACAO.md) | Configuração, execução, evidências, filtros e reset precisam de provas delimitadas. | [J026](tasks/TASK-J026.md), [J027](tasks/TASK-J027.md), [J028](tasks/TASK-J028.md), [J032](tasks/TASK-J032.md) |
| [T09-APRESENTACAO.md](T09-APRESENTACAO.md) | Presenter não comprova origem e valor da resposta live. | [J035](tasks/TASK-J035.md), [J036](tasks/TASK-J036.md) |
| [T09-CANAL.md](T09-CANAL.md) | Provider, tool bridge e metadados não devem exigir refazer todo o canal. | [J034](tasks/TASK-J034.md), [J035](tasks/TASK-J035.md), [J042](tasks/TASK-J042.md) |
| [T09-CLIENTE.md](T09-CLIENTE.md) | Adapter browser não comprova provider nem persistência do turno. | [J035](tasks/TASK-J035.md), [J036](tasks/TASK-J036.md) |
| [T09-IA.md](T09-IA.md) | Exploração livre e interpretação não são templates de escrita. | [J034](tasks/TASK-J034.md), [J035](tasks/TASK-J035.md) |
| [T09-PERSISTENCIA.md](T09-PERSISTENCIA.md) | Histórico e emissão são distintos de execução do provedor. | [J036](tasks/TASK-J036.md), [J042](tasks/TASK-J042.md) |
| [T10-PERGUNTAS.md](T10-PERGUNTAS.md) | Catálogo/preview candidato e promoção possuem gates separados. | [J037](tasks/TASK-J037.md), [J038](tasks/TASK-J038.md) |
| [T11-CLIENTE.md](T11-CLIENTE.md) | Recibo HTTP e estado persistido devem ser reconciliados antes da UI. | [J040](tasks/TASK-J040.md), [J041](tasks/TASK-J041.md) |
| [T11-HTTP.md](T11-HTTP.md) | Operação humana não concede autoridade ao modelo. | [J040](tasks/TASK-J040.md) |
| [T11-INTEGRACAO-UI.md](T11-INTEGRACAO-UI.md) | Abrir definição, conversa e artefatos M3 não são uma task só. | [J041](tasks/TASK-J041.md), [J045](tasks/TASK-J045.md) |
| [T11-VISOES-SALVAS.md](T11-VISOES-SALVAS.md) | Contrato inicial, persistência humana, 0253/0254 e wiring posterior coexistem; cabeçalhos antigos não são estado atual. | [J039](tasks/TASK-J039.md), [J040](tasks/TASK-J040.md), [J041](tasks/TASK-J041.md), [J042](tasks/TASK-J042.md), [J043](tasks/TASK-J043.md), [J044](tasks/TASK-J044.md), [J045](tasks/TASK-J045.md) |
| [T12-T13-PROVA.md](T12-T13-PROVA.md) | Packet mistura schema, tenant, fixture, grant, browser e IA; decompor efeitos e autorizações. | [J020](tasks/TASK-J020.md), [J021](tasks/TASK-J021.md), [J022](tasks/TASK-J022.md), [J023](tasks/TASK-J023.md), [J024](tasks/TASK-J024.md), [J025](tasks/TASK-J025.md), [J026](tasks/TASK-J026.md), [J027](tasks/TASK-J027.md), [J028](tasks/TASK-J028.md), [J047](tasks/TASK-J047.md) |

## Critério de fechamento do produto

Contrato fechado, implementação local, schema ativado, dado no tenant alvo, API funcional, browser autenticado e provider real são provas distintas. M1/M2/M3 só fecham com as capacidades previstas efetivamente demonstradas; não declarar “entregue” porque um arquivo ou teste existe. Provas de uma organização sintética não demonstram experiência do usuário proprietário.

### Retomada antiga 1–41

Os itens 1–30, 33 e 34 já tiveram disposições locais; não são ordens para repetir testes. 31/32 se reconciliam em J026–J033; 35 em J034–J036; 36 em J037/J038; 37 em J020–J025; 38 em J042–J044; 39 em J045; 40 em J047; 41 em J046. O registro posterior implementou wiring do item38 localmente, mas conservou o manifesto nulo e os gates operacionais; não transformar o diagnóstico anterior em tarefa de refazer esse wiring.

## Histórico preservado — versão 3 e evidências

As seções seguintes preservam o plano aprovado e a execução passada. **Não despachar por elas.** As ordens de agentes/paralelismo e tarefas amplas abaixo não estão vigentes. Sem apagar aceites, reprovações, incidentes, hashes ou limitações históricas.


Versão 3 · 2026-10-02 · Owner CRM/Jornada.
Estado: DAG v3 aprovado pelo proprietário em 2026-10-02 ("Arpovado, pode executar"); execução iniciada, capacidades ainda não declaradas concluídas. Este é o único índice de execução deste pacote e substitui a tabela resumida anterior. PRD/SDD, modelagem analítica e composição 01 já registrados são as entradas. Não criar plano concorrente nem inicializar OpenSpec por inferência.

## Objetivo e marcos

Entregar a primeira camada FPJS → página do formulário com números reconciliáveis em cockpit, canvas, Investigator e IA; manter caminho explícito para fontes posteriores.

- M1: motor analítico correto, com contrato, fontes, coortes e evidências.
- M2: experiência funcional da composição aprovada sobre esse motor.
- M3: conversa livre, perguntas padrão determinísticas e templates declarativos sob autorização.
- M4: extensão futura por contratos de Typeform, vídeo, mídia e qualificação; não incluída implicitamente na implantação da primeira camada.

A entrega FP360 anterior permanece evidência de sua própria trilha; não prova estes marcos. Propostas visuais são aprovadas como composição, não como runtime.

## Situação consolidada da execução

Reconciliação operacional em 2026-10-03: [RECUPERACAO-2026-10-03.md](RECUPERACAO-2026-10-03.md). O banco local inspecionado não contém os objetos necessários ao catálogo analítico; os dados FP360 existentes são de outro tenant sintético. Este quadro registra preparação e provas anteriores, não disponibilidade na sessão do proprietário.

Este quadro resume o estado corrente; o registro ao final preserva freezes, correções e provas históricas. “Aceito localmente” não significa aplicado ao Supabase ativo.

| Tarefa | Estado atual | Gate restante |
| --- | --- | --- |
| T00–T06 | Implementação e provas isoladas aceitas; contratos, motor, retenção, API/tools e evidências | Regressão integrada após deltas físicos e prova operacional |
| T07 | 0251 e 0252 aceitas; piloto500 passou, cadeia1000 falhou metas temporais; D6 revisado; D7 equivalente porém rejeitado pelo plano; D8 equivalente em PG24→48; chain1000 ainda falhou latência; D9 e C1 aceitos no recorte PG pequeno; performance D9 e expansão C2 em preparação | Redução do custo restante e crescimento medido; metas de latência e capacidade de 250 mil ainda não demonstradas |
| T08 | Integração aceita em testes; canvas/Investigator da vitrine funcional em localhost | Sessão autenticada sobre API/PG e fidelidade integral com frente visual |
| T09 | Core, store, canal, presenter e integração UI aceitos isoladamente | Provedor real autorizado, sessão e conversa no navegador |
| T10 | Pergunta padrão com preview candidato e UI implementados | Promoção condicionada a T07/T08; demais perguntas explicitamente indisponíveis |
| T11 | Persistência, HTTP, cliente, UI e integração humana aceitos localmente; proposta IA, contrato de tentativa durável e SQL0253 de histórico aceitos isoladamente | SQL0254 atômico aceito isoladamente; store M3 e integração da emissão durável em implementação; prova operacional pendente; salvar não concede permissão à IA |
| T12 | Harness/adapter, capacidade e alvo explícitos aceitos em testes puros e PG isolado; discovery pública parcial executada | Reconciliação final entre backend, UI, IA e visões salvas |
| T13 | Packet de operação preparado; banco ativo não recebeu0246+ nesta execução | Autorização específica do delta/fixtures após gates preparatórios; readback real |

## Premissas recomendadas para execução

1. Grão principal: episódio de entrada técnico por organização/conexão/identidade/versão de funil. Métricas de eventos e chegadas seguem separadas.
2. Primeira entrada elegível ancora episódio; reentradas dentro da janela pertencem a ele. Nova entrada depois do prazo pode abrir outro. Buscar âncora anterior ao período para evitar reiniciar episódios na borda do relatório.
3. Janela de 24 h é configuração inicial proposta para avaliação, não regra vigente de negócio. Registrar aprovação/política antes de exibi-la como padrão oficial.
4. Avanço principal: alcance eventual da página do formulário; adjacência observada é outra métrica. Sem alegação de clique.
5. Taxa principal de comparação usa coortes maturadas; janelas abertas, já avançadas e casos indeterminados aparecem separadamente.
6. Tempo = primeiro alcance válido menos âncora, sob relógios compatíveis; nunca “tempo de decisão”.
7. Contexto de segmentação padrão é o da entrada. Filtros no alvo/qualquer ponto são explícitos no contrato.
8. Sem vínculo/página/relógio suficiente: preservar fatos e qualidade; não inventar trajetória. Não somar registros excluídos a episódios como se fossem o mesmo grão.
9. Postgres calcula relações/conjuntos; serviço tipado valida semântica e autoriza; UI/IA compartilham resultados. Layout React Flow não é fonte dos fatos.
10. Sem banco de grafos, nova instalação ou geração de SQL/código arbitrário pela IA. Reutilizar stack e componentes existentes.

T01 registra essas decisões com status e versão. Lacunas materiais devem ser resolvidas antes da tarefa dependente, sem interromper trabalho independente nem repetir autorizações já concedidas.

## Escopo e autorização operacional

O pedido vigente autoriza executar o DAG aprovado. Não aplicar migrations ou seeds adicionais com base apenas na aprovação anterior das migrations0244/0245. Implementação futura preserva alterações locais compartilhadas; sem reset, clean, stash, commit/push ou worktree de instalação implícitos. Migrations aplicadas são imutáveis; alocar próximo número livre somente ao implementar.

Testes SQL/E2E usam ambiente isolado autorizado e harness oficial existente. Aplicação no Supabase ativo, histórico real, Typeform, criação/alteração de contato/Application/lead, mensagens, produção e PII seguem autorizações específicas. Não reler env por conveniência. Candidatos, schemas, documentação e fixtures sintéticas de arquivo podem ser preparados sem escrever no banco ativo.

## Mapa de código e ownership

Caminhos relativos à raiz do CRM `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli`.

| Área | Arquivos existentes / destino proposto |
| --- | --- |
| Fonte e bridge | lib/agrelli/fingerprint/360/{ingest,postgres,report,types}.ts; manter contrato360/v1 |
| Read model legado | lib/agrelli/journey/{persisted-read-model,read-model}.ts; compatibilidade explícita |
| Novo serviço analítico | lib/agrelli/journey/analytics/{contract,policy,query,result,evidence}.ts e testes ao lado, criados conforme responsabilidade real |
| Banco | novas supabase/migrations/<timestamp>_<next>_*.sql + baseline.sql + migrations/MANIFEST.md + tipos gerados pelo processo oficial |
| Invariantes | tests/invariants/agrelli-journey-analytics.test.ts; ampliar/fatiar quando necessário |
| API | app/api/v1/acquisition/journey/analytics/route.ts e route.test.ts; evidências pela mesma autorização |
| Ferramentas IA | lib/mcp/tools/acquisition-360.ts e catálogo existentes; reconciliar nomes antes de adicionar tool analítica |
| UI | app/app/journey/page.tsx e _components; manter explorer FP360 como aprofundamento; reutilizar GraphLoader/ReactFlow onde adequado |
| Artefatos IA | schema e exemplo em docs/agrelli/jornada-aquisicao; implementar validadores/runtime em lib/agrelli/journey/analytics, sem executar documentos |
| Prova UI | spec focada em tests/e2e, registrada no harness conforme AGENTS; screenshots sintéticos no destino reconciliado com identidade visual |

Sessão visual 01a0f970-29c5-75e2-b1e5-e12901b0a3b6: tokens/CSS/primitives/compounds/shell e marca AGX Media03A. Frente de dados: contratos, queries, banco e dados de apresentação. Um integrador coordena imports/interfaces e evita edições concorrentes em page.tsx, i18n e componentes compartilhados. Tokens não são corrigidos por overrides de domínio.

## Dependências — DAG proposto para aprovação

O usuário aprovou este DAG e autorizou execução. Os seis agentes da preparação concluíram revisão documental read-only; a implementação é liberada por fatia após aceite das dependências. Cada seta de dependência exige entrega revisada e aceite forense root, não apenas término do executor.

```mermaid
flowchart TD
    G["Aprovação humana do DAG"] --> T00["T00 Inventário e reconciliação"]
    T00 --> T01["T01 Contrato semântico e fixture de referência"]
    T01 --> T02["T02 Relógios e resolução de páginas"]
    T02 --> T03["T03 Coortes e episódios"]
    T03 --> T04["T04 Alcances, transições e resultados"]
    T04 --> T05["T05 Agregações e filtros"]
    T05 --> T06["T06 API, tools e evidências"]
    T06 --> T07["T07 Escala e materializações"]
    T01 --> U0["T08-P Preparação UI com contrato e fixture"]
    V["Contrato e componentes da frente visual"] --> U0
    T01 --> A0["T09-P Preparação de ferramentas e avaliações IA"]
    U0 --> T08["T08-I Integração UI"]
    T06 --> T08
    T07 --> T08
    V --> T08
    A0 --> T09["T09 IA conversacional integrada"]
    T06 --> T09
    T09 --> T10["T10 Perguntas padrão e promoção determinística"]
    T07 --> T10
    T08 --> T10
    T10 --> T11["T11 Templates e autoridade"]
    T07 --> T12["T12 Prova cruzada e revisão integrada"]
    T08 --> T12
    T11 --> T12
    T12 --> O["Autorização operacional específica, quando necessária"]
    O --> T13["T13 Ativação local e readback"]
```

T08-P/T09-P são fases das tarefas existentes, não novos planos. T09 pode integrar backend/tools enquanto T08 está em andamento; promoção T10 exige custo/frescor T07 e equivalência com UI T08; sua prova conversacional na tela exige T08 e integra o gate T12. T07 pode avançar em paralelo a T09–T11. T08 pode implementar com API T06 enquanto T07 mede; seu aceite final exige reconciliação com T07. A matriz de cenários abaixo é entrada de T01 e dos testes de cada tarefa; não exige aguardar a execução de T12. O percurso completo até T13 fecha M1–M3; fechamentos intermediários de marcos usam gates pertinentes, sem declarar o restante entregue.

## Organização dos agentes e complexidade

| Classe | Executor | Revisor independente |
| --- | --- | --- |
| Delimitada (D) | gpt-6-luna / high | gpt-6.1-sol / medium |
| Média (M) | gpt-6.1-sol / medium | gpt-6-astra / low |
| Alta (A) | gpt-6-astra / low | gpt-6-astra / medium |

Esta sessão é coordenadora, condensadora e revisora forense final. Configuração declarada no spawn não é prova adicional de identidade interna de provider. Revisor não altera a implementação que audita. Nada de recursão de agentes sem liberação root.

| Tarefa / fatia | Classe | Fronteira de escrita futura e gate |
| --- | --- | --- |
| T00 inventário mecânico | D | Evidências de paths/consumidores; reconciliação final pelo root. |
| T01 contrato semântico | A | Contrato/políticas/docs e definições da matriz; nenhuma regra comercial inferida. |
| T01 fixture após contrato | D | Arquivo sintético delimitado e teste esperado; sem inventar fórmulas ou decidir elegibilidade. |
| T02 relógios e páginas | A | Schema, bridge e compatibilidade; um único escritor de migration/baseline/MANIFEST. |
| T03 episódios | A | Formação temporal e identidade; nenhuma UI ou tokens. |
| T04 resultados | A | Relações de alcance e evidência; gate semântico antes de agregação. |
| T05 filtros/agregação | A | AST/semântica, isolamento, totais completos e consistência. |
| T06 API/tools | M | Adaptação ao contrato fechado; mudança de modelo de autoridade sobe para A antes de executar. |
| T07 escala/MVs | A | Medição e invalidação; banco serializado com qualquer mudança T02–T05. |
| T08 preparação/integração UI | M | Componentes da Jornada; não tokens/CSS/shell da sessão visual. |
| T09 IA | A | Ferramentas, histórico, isolamento e injeção; DTOs mecânicos podem virar fatia D explicitamente delimitada. |
| T10 política de promoção | A | Versões, elegibilidade, invalidação e determinismo. |
| T10 consumo de catálogo aprovado | M | Perguntas/estados/execução segundo política congelada; JSON mecânico pode virar D. |
| T11 templates | A | Grants, versões, validação, readback e concorrência. |
| T12 revisão integrada | A | Executor prepara/reconcilia prova; revisor independente verifica; root decide fechamento. |
| T13 operação local | A | Somente ambiente/efeitos autorizados; readback independente e fechamento root. |

Classes refletem risco e decisões, não tamanho de arquivo. Fatias D só são liberadas após contrato congelado; ficam com allowlist própria, sem concorrer com o autor do contrato.

### Agentes iniciados nesta rodada

Todos criados com `fork_turns=none`, sem histórico herdado, sem edições e sem acesso a ambiente/PII/banco/runtime. Cada um recebeu paths absolutos, instruções locais, skill de domínio, proibições e formato de retorno.

| Par de preparação | Executor | Revisor | Escopo atual |
| --- | --- | --- | --- |
| Delimitado | /root/jornada_delimitada_executor | /root/jornada_delimitada_revisor | T00, inventário e adequação das fatias pequenas. |
| Médio | /root/jornada_media_executor | /root/jornada_media_revisor | Interfaces API/UI/IA e dependências; escalar autoridade/semântica para A. |
| Alto | /root/jornada_alta_executor | /root/jornada_alta_revisor | Semântica, coortes, escala e templates. |

Esses pares preparam e auditam o plano; não constituem revisão de código futuro. Ao liberar uma fatia de implementação, abrir executor com pacote mínimo atualizado e revisor NOVO após congelar o candidato, nos modelos/esforços da classe. Não reutilizar sessão de executor como revisor, nem levar histórico de outras tarefas para uma revisão.

### Protocolo de entrega, revisão e retorno

1. Root libera microcontrato da fatia: objetivo, inputs/versões, paths permitidos, exclusões, critério verificável e dependências aceitas.
2. Executor entrega diff/fingerprint dos arquivos, comparação pedido versus resultado, comandos com exit code, testes e limites, self-review e defeitos conhecidos. Sem commit/backup implícito; manifest de hashes basta para fixar o candidato no checkout compartilhado.
3. Root congela os arquivos da fatia e abre revisor limpo. Primeiro pacote: contrato, baseline identificada, candidato/diff, skills e gates; sem conversa/raciocínio nem parecer autoaprovador do executor. A justificativa e evidências do executor podem ser confrontadas após análise independente.
4. Revisor verifica especificação e qualidade, busca contraprovas, reproduz checks permitidos e retorna achados por severidade/path, cobertura e limitações. Um resumo “passou” não basta.
5. Root confronta achados com fontes e contratos; aceita ou rejeita com justificativa. Correção volta ao executor, é congelada novamente e revisada. Mudança na base invalida a prova afetada.
6. Root revisa a integração, fronteiras e hipóteses omitidas pelo par. Só root libera dependentes e marca conclusão; implementação, revisão, prova local e produção são estados separados.

Skills mínimas: todos usam skill local da Jornada e instruções CRM; dados usam database-architect/postgresql; API usa api-surface-governance; UI usa frontend-boundary-governance e contrato DESIGN; IA/autoridade usa authorization-policy-patterns/untrusted-ingress-hardening; revisores usam code-audit/product-runtime-review conforme domínio. Seleção refinada no microcontrato, sem carregar catálogo inteiro.

## Tarefas executáveis

### T00 — Reconciliar estado e consumidores

Dependência: nenhuma. Owner: integrador. Estado: verificado documentalmente; executor Luna6 high, revisão independente Sol6.1 medium e conferência root concluídas.
- Ler estado Git/worktrees, instruções e alterações em curso; registrar apenas caminhos/diffs pertinentes, sem dumps ou backups automáticos.
- Confirmar consumidores das leituras legada/360 e o contrato de grafo existente; capturar seu comportamento em testes de caracterização úteis.
- Delimitar interfaces com a sessão visual; inventariar runtime/portas antes de qualquer operação.
Prova mínima de T00: branch/HEAD/status/worktrees atuais, consumidor→contrato→destino, paths alterados pertinentes, ownership e limitações; registrar no ledger desta seção antes do fechamento. Root reproduz readbacks e valida referências.
Aceite: mapa de consumidores e alterações preservadas; ownership sem conflito; nenhuma funcionalidade existente implicitamente removida.
Prova: referências de código e registro de baseline no pacote, sem alegação de runtime não verificado.

### T01 — Fechar contrato semântico e fixture de referência

Dependência: T00. Owner: modelagem. Estado: contrato/helpers e fixture de referência aceitos após revisões independentes e conferência root; T02 e preparação UI liberados. Aceite estrutural não prova motor, persistência ou runtime.
- Formalizar política de episódio, bordas temporais (inclusive igualdade no deadline), relógio, reentrada, maturação, grão, identidade, atribuição e escopo dos filtros. Maturação e alcance são eixos distintos: episódio aberto já avançado não compõe taxa maturada. Definir elegibilidade e tratamento de indeterminados de janela encerrada.
- Resolver estado de ancoragem: checkpoint/âncoras versionadas ou replay de prefixo suficiente. Lookback fixo de uma janela não é garantia. Provar equivalência entre relatório integral e recortes; definir propagação de correções até convergência.
- Fechar política de reprodução: como conhecido então versus recálculo corrigido, dados/versões preservados, retenção, expiração de run/cursor e efeito de expurgo. run_id/as_of/hash sem fatos reproduzíveis não satisfazem o contrato.
- Definir matriz papel/operação/campo e escopo confiável tenant, inclusive reautorização ao abrir run/evidência antiga após revogação. T02 preserva versões necessárias; T05/T06 só concluem com esses contratos. Não estabelecer duração de retenção ou permissões de negócio por inferência.
- Evoluir/reconciliar read-model.ts e schema analítico; contrato estrito com versões, cobertura, total/denominador e cursor.
- Criar fixture dourada dos 1000 episódios, 160 avanços, 840 sem avanço maturado, mais fatos excluídos em grão separado; incluir fixture pequena legível com resultados calculáveis manualmente.
Aceite: cada número da composição tem fórmula e chave distinta; não há mistura de coorte/resultado/paginação.
Prova: validação schema, exemplos positivos e negativos; regras recomendadas formalmente registradas como configuração ou decisão.

### T02 — Corrigir relógios e resolução de página sem perder origem

Dependência: contrato T01 aceito. Owner: banco/ingresso. Estado: aceito em testes locais isolados após correções, revisão independente Astra6 medium e conferência root; não aplicado no banco ativo.
- Separar primeira recepção de revisão/enriquecimento para métricas históricas; não mudar DTO v1 silenciosamente.
- Introduzir resolução de página por site/owner/versão com referências autorizadas; reconciliar allowlists de SQL e ingest.ts.
- Preservar chegadas sem revisão contextual na leitura de qualidade via consulta apropriada; não alterar fatos para fazê-los elegíveis.
Aceite: enriquecimento não desloca volume de primeira recepção; página desconhecida continua recuperável e explícita; path igual em sites distintos não colide.
Prova: testes SQL INSTALL/UPDATE, idempotência, concorrência, isolamento de tenant e compatibilidade360/v1; nova migration + baseline + MANIFEST consistentes.

### T03 — Formar coortes e episódios

Dependência: T02. Owner: banco/analítica. Estado: aceito no escopo T03 após revisão independente e correções de determinismo; prova isolada, sem escala ou banco ativo.
- Construir consulta de entradas com recuperação de âncora conforme decisão T01 e janela de resultados independente do período de entrada; provar recortes equivalentes ao processamento completo.
- Particionar por tenant/conexão/identidade/funil; associar retornos conforme política; reconhecer vínculos insuficientes e ambiguidades.
- Preferir relações de consulta antes de persistir toda combinação; garantir determinismo sob a mesma versão/fatos.
Aceite: cada entrada tem âncora e prazo; empates não são ordenados semanticamente por UUID; episódios não reiniciam artificialmente na borda da consulta.
Prova: matriz de cenários definida em T01 e golden fixture; comparar resultados em execução repetida.

### T04 — Derivar alcances, transições e resultados

Dependência: T03. Owner: banco/analítica. Estado: aceito após revisão independente e correção da adjacência incerta; cobertura suficiente apenas sintética, sem adapter operacional.
- Separar adjacência observada e alcance eventual; contar primeiro alvo válido e preservar repetições como evidência.
- Calcular outcomes maturados/pendentes/indeterminados e tempos p50/p90 com população explícita.
- Produzir relações de evidência para cada contagem; definir política de sobreposição de coortes.
Aceite: A=120+480, B=40+360 e total=160+840 na fixture maturada; replay não altera totais; volta A→B→A é representável sem inventar clique.
Prova: SQL parametrizado e testes de invariantes, incluindo alvo além do fim do período e dados tardios.

### T05 — Agregação e filtros consistentes

Dependência: T04. Owner: serviço semântico. Estado: T05-F/T05-S aceitos de forma integrada após revisão independente e correções; provas em PostgreSQL descartável, sem ativação no banco existente.
- Compilar AST validada com escopos entrada/alvo/episódio; limites de complexidade e tipos de campo.
- Produzir totais integrais, nós/arestas agregados, breakdowns e distribuição de qualidade; paginação só nos itens.
- Mesmo snapshot/run para componentes relacionados; preencher policy/catalog/identity versions e as_of/data_through.
Aceite: filtros não destroem denominador; campos desconhecidos rejeitados; null/ausente/false/zero/erro preservados; counts reconciliados entre views.
Prova: golden cases, filtros incompatíveis e correlação de arrays explícita; tenants isolados.

### T06 — API, ferramentas e evidências paginadas

Dependência: T05. Owner: backend. Estado: núcleo T06-Q/T06-M aceito após revisões independentes e prova integrada M/Q/S. Catálogo de configurações T06-C e ligação aos adapters também aceitos localmente; sessão REST/MCP real e ativação local pendentes.
- Publicar contrato versionado pela sessão/role autorizada e ferramenta tipada para IA.
- Implementar seleção de nó/aresta/coorte e retorno das evidências sob os mesmos filtros e autorização; não usar ID/token como bypass.
- Definir cursor e consistência durante atualização, cancelamento/refetch e erros diferenciados de vazio/sem acesso.
Aceite: browser, REST e tool recebem números equivalentes; raw/PII não aparecem por padrão; investigação mantém lineage.
Prova: testes de rota/tool/DTO, adulteração de IDs/cursor e acesso cruzado entre tenants.

### T07 — Escala e materializações justificadas

Dependência: T06. Owner: banco/performance. Estado: piloto executado com falha de latência em500 chegadas na cadeia longa; diagnóstico de variância pendente. Sem aprovação de escala/p95.
- Medir queries e planos com fixtures representativas, começando em 250 mil fatos e incluindo distribuição desigual, retornos e múltiplos snapshots; ampliar volume se necessário.
- Comparar filtros seletivos/amplos e cold/warm; registrar máquina, dataset, cardinalidade e EXPLAIN ANALYZE BUFFERS.
- Adicionar índices/MVs somente para gargalos medidos; refresh consistente, watermark e invalidação por dados tardios/correção até convergência das âncoras e dependentes, sem supor limite de uma janela.
Aceite proposto: consulta agregada comum p95 ≤2 s e expansão p95 ≤1 s no ambiente/dataset declarados; meta a verificar, não promessa já medida. Limite inicial de renderização200 nós/400arestas, expansão e indicação de agrupamento/truncamento.
Prova: medição reproduzível e concorrência; nenhum total reduzido ao tamanho do lote/UI; materialização não altera resultados exatos. Falha de meta gera correção/plano explícito, não claim de escala aprovada.

### T08 — Integrar a composição aprovada

Dependências: contrato T01 para preparação; T06/T07 e componentes visuais para conclusão. Owner: UI/integrador. Estado: preparação P/P2/P3, integração cliente API e paridade D aceitas localmente após revisão; ligação da página principal em execução; prova de navegador pendente.
- Implementar canvas agregado com agrupamentos, seleção, busca, zoom, retorno e estados; cockpit do mesmo recorte.
- Investigator integrado abre fatos da seleção, sem perder filtros/posição; explorer FP360 continua disponível para detalhes.
- Consumir componentes adequados pela frente visual; marca03A, layout base01, i18n, teclado e mobile. Nada de reconstruir tema dentro da Jornada.
Aceite: filtros/limpeza/back preservam coerência; loading/error/empty/pending/unknown visíveis; um clique relaciona número e evidências; screenshot sintético não finge dado real.
Prova: navegador autenticado com fixtures autorizadas, desktop/mobile/claro/escuro/teclado; comparação com referência e regressão de consumidores compartilhados pertinente.

### T09 — IA conversacional sobre o serviço semântico

Dependência: T06; integração UI após T08. Owner: IA/backend. Estado: núcleo T09-A aceito localmente após revisão independente; store T09-B aceito após revisão independente, canal/provider em implementação e apresentação isolada aceita. Ainda sem prova integrada de runtime.
- Integrar runtime canônico lib/agent-engine, sem novas features em lib/ai/runtime/agent.ts (deprecated); mapear ferramentas e permissões disponíveis. A entrada analítica não pode disparar conversa CRM, contato ou entrega externa implicitamente.
- Linguagem natural resolve catálogo e compõe consultas; contexto acompanha cada resposta, preservando histórico após mudança do filtro atual.
- Relatórios citam run/evidências, n, período, taxas, cobertura e limitações; falhas do provider exibidas sem inventar resposta.
Aceite: pergunta inédita funciona dentro do catálogo; prompts padrão não limitam conversa; prompt injection em dados não concede ferramentas; números iguais à API.
Prova: testes de tool + avaliação de perguntas conhecidas/inéditas/ambíguas/sem dados/não autorizadas. Prova live com provider real exige credencial e uso autorizados, com custo reportado; mocks não contam como prova live.

### T10 — Catálogo padrão e promoção determinística

Dependências: T09 para integração; T07 e T08 para promoção (custo/frescor e equivalência tela/API/IA). Preparação do catálogo após T01 não promove candidatos. Owner: semântica/IA.
- Implementar primeiras perguntas da camada1 do default-questions.json; futuras continuam indisponíveis com motivo.
- Versionar candidate→validated→deterministic; golden cases, revisão semântica e invalidação de dependentes por mudança de regra.
- Executar métricas promovidas sem LLM; narrativa opcional não altera números.
Aceite: mesma definição/fatos gera mesmo resultado; pergunta inválida não se autopromove; conversa livre preservada.
Prova: execução com LLM indisponível continua entregando métricas determinísticas; regressão por versão; sem agendamento implícito.

### T11 — Templates declarativos e evolução autorizada

Dependência: T10. Owner: runtime/IA/integrador.
- Gerar candidato de visão/relatório/filtro a partir do schema; referências só a tipos e métricas registrados.
- Prévia/diff, versionamento otimista e capacidades resolvidas pelo servidor; autenticar emissor do grant, definir ponto de linearização e testar revogação entre prévia e commit. Grant persistente pode dispensar nova confirmação dentro do escopo.
- Aplicar apenas classes autorizadas (ex.: visão pessoal salva); sem grant, manter candidato revisável. Template não contém JSX/SQL arbitrário.
Aceite: aplicação tem readback/auditoria; versão divergente ou grant revogado bloqueia operação; rollback restaura definição anterior sem modificar fatos.
Prova: casos negativos de self-grant, cross-tenant, tipo/campo inexistente, código executável, concorrência e revogação. Aprovação de schema não aprova autoridade.

### T12 — Revisão integrada e reconciliação documental

Dependências: todas as tarefas do marco a fechar. Owner: integrador + revisão independente quando delegada.
- Reconciliar fonte→coorte→métrica→UI→tool→relatório; revisar migrations, ACL, comportamento, acessibilidade e custos.
- Rodar gates do package.json conforme escopo: pnpm typecheck, lint pertinente, lint:channels, lint:role-rank, test:unit, test:db e build; E2E nos fluxos alterados. Conferir scripts/harness antes de executar.
- Atualizar SDD, catálogo, mapa de testes, skill se necessário, implementação e evidência. Não sobrescrever histórico de provas antigas.
Aceite: nenhuma divergência material sem disposição; todos os números reconstituíveis; nenhuma alegação de produção baseada em build.
Prova: comandos/exit codes, versão de código e fixtures, capturas sintéticas, limitações e revisão por domínio.

### T13 — Ativação local autorizada e fechamento do marco

Dependência: T12. Owner: integrador/operação.
- Preparar migration/fixture e efeitos exatos para a autorização pertinente antes de tocar banco ativo; sem reset.
- Após autorização, aplicar pelo método oficial, verificar readback, sessão real e jornada autenticada; preservar sistema anterior até compatibilidade comprovada.
- Remover somente resíduos gerados e comprovadamente descartáveis, sem backups/candidatos paralelos automáticos. Registrar o que fica por autorização.
Aceite: marco explicitamente local comprovado; rollback de configuração/visão e estratégia forward-fix de schema documentados. Produção continua entrega separada.
Prova: versão/URL/processo/schema efetivos, runtime e ausência de resíduos desta operação.

## Matriz mínima de cenários

| Grupo | Casos obrigatórios |
| --- | --- |
| Fatos | replay, revisão tardia, duas chegadas/um evento, evento sem chegada |
| Identidade | desconhecida, conflito, mesma referência em conexão diferente, vínculo corrigido |
| Tempo | empate, clocks incompatíveis, entrada anterior ao período, alvo posterior ao período, janela aberta |
| Navegação | repetição mesma página, retorno A→B→A, alvo antes da entrada, abas simultâneas |
| Contagem | coortes exclusivas/sobrepostas, zero denominador, paginação, truncamento, cobertura com motivos sobrepostos |
| Segurança | tenant/role, cursor adulterado, limites de query, PII, prompt injection, template self-grant |
| UI | seleção/retorno, limpar filtros, resposta atrasada após troca de recorte, histórico da IA vinculado ao run original, loading/erro/vazio, mobile/tema/teclado |
| Evolução | regra nova, late data, refresh concorrente, template stale/revogado, pergunta determinística sem LLM |

## Paralelismo e integração

Após T01, preparar UI e avaliações de IA em paralelo ao motor T02–T06. Após T06, T07 e IA T09–T11 avançam em paralelo; a integração UI pode avançar, mas seu aceite exige os resultados de T07. Nenhum agente escreve simultaneamente migration/baseline, contrato compartilhado ou a mesma região de page.tsx. Root mantém allowlists e libera recursos compartilhados por turno.

Revisão de uma fatia bloqueia seus dependentes; frentes independentes continuam. Revisores são read-only sobre o candidato congelado; testes que escrevem estado usam apenas harness/ambiente autorizado e agendamento sem conflito. A frente de identidade visual permanece dona de tokens/primitives/compounds/shell. Sem criação de worktree/runtime paralelo por conveniência. Se uma revisão revelar nova decisão de alta complexidade, reclassificar antes de atribuir correção a uma fatia delimitada.

## Evolução completa após a primeira camada

1. Typeform: contrato de recepção/autenticidade/idempotência, formulário/versão, Application imutável e reconciliação autorizada de identidade. Verificar evento real de envio, não página aberta.
2. Qualificação/temperatura: dicionário DS/SQS/MQL/MQLS/SQL, alvos, regras/versões, tempo de vigência e supersessão. Aprovar significado antes de ranking.
3. Vídeo: fonte, playback/intervalos, seek/replay, retenção e relação temporal com formulário, sem inferir tempo a partir de posição máxima.
4. Mídia: cadastro resolvido, custo no grão certo, atribuição/janelas/versionamento e qualidade dos vínculos.
5. Comercial: oportunidades, resultados e conversões confirmadas; mensagens/ações externas sob contrato próprio.

Cada extensão reutiliza o contrato analítico e as superfícies existentes, mas recebe especificação executável após inspecionar seu owner. Não detalhar migrations ou critérios comerciais inexistentes como se já estivessem decididos.

## Definição de entrega completa desta etapa

M1: eventos/chegadas → coortes/transições/outcomes com testes e escala declarada.
M2: composição aprovada funcional, filtros e Investigator reconciliados com M1.
M3: conversa livre + perguntas padrão + candidatos/templates aplicáveis dentro de autorização efetiva, sem efeitos implícitos.

Sem dados reais autorizados, a prova permanece sintética/local e isso aparece na entrega. Não significa histórico recuperado, Typeform ativo, produção ou causalidade comprovada. Um marco pode ser apresentado funcional antes dos demais, mantendo o plano aberto até os marcos acordados estarem concluídos.

## Registro histórico da revisão de prontidão do DAG — rodada 2026-10-02

Estado no momento anterior à execução (preservado abaixo; avanços atuais nos cabeçalhos e ledger): seis agentes prepararam/revisaram fontes de modo read-only; nenhum código candidato havia sido aprovado. Root conferiu as pendências no SDD (§5.2/§10), a política de episódios na modelagem (§5), DESIGN vigente e cabeçalho deprecated do runtime antigo. O inventário T00 permanece parcial, sem prova operacional. Achados documentais referenciavam v2; esta v3 incorpora as disposições abaixo.

| Achado | Disposição no plano | Estado de implementação |
| --- | --- | --- |
| Arestas ambíguas T07/T08/T09 e promoção T10 | DAG explícito, preparação versus integração, T07/T08→T10. | Planejado. |
| Falta de allowlists e evidência T00 | Microcontrato antes de cada despacho; writer único; baseline/consumidores e limitações exigidos. | Inventário parcial, não fechado. |
| Lookback e late data propagam âncoras | Decisão obrigatória T01, equivalência T03, invalidação até convergência T07. | Solução técnica pendente de T01. |
| run_id não assegura reprodução; ACL antiga pode expirar | T01 fecha retenção/versões/expiração/ACL; T02 preserva; T05/T06 revalidam geração e autorização. | Decisões pendentes; nenhuma garantia runtime. |
| Determinização não é tarefa pequena | Política T10 classe A; consumo de catálogo M; promoção após gates T07/T08/T09. | Planejado. |
| IA atual contém entrada deprecated | Usar lib/agent-engine, verificar adaptação analítica sem efeitos comerciais. | T09 ainda não implementado. |
| Revogação entre prévia e commit | T11 exige emissor autenticado e ponto de linearização. | Planejado. |
| Referência DESIGN antiga | PRD reconciliado com DESIGN2.3 vigente; composição preservada. | Correção documental. |

Contraprova a incorporar em T01/T03: janela24h, entradas nas horas0,18,36,54,72 geram âncoras0,36,72. Recorte iniciando72 com lookback24h pode ancorar54 indevidamente. Entrada tardia−12 pode mudar as âncoras para−12,18,54, propagando efeito além de24h. Trata-se de exemplo sintético calculado, não consulta em dados reais.

Fechamento por marco: M1 = T00–T07 + T12/T13 pertinentes ao motor; M2 = M1 + T08 + T12/T13 pertinentes à UI; M3 = M2 + T09–T11 + T12/T13 integrados. Nenhum marco depende de funções futuras de Typeform/vídeo/comercial; um marco parcial não fecha o plano completo.

## Ledger de execução do DAG aprovado

- 2026-10-02: aprovação humana registrada; T00 atribuído a /root/jornada_t00_executor (Luna6 high, contexto limpo), escrita exclusiva em T00-INVENTARIO.md. Demais tarefas aguardam seus predecessores. Nenhuma nova autorização para banco ativo, produção ou dados privados foi inferida.

- T00 encerrado no escopo estático: [inventário](T00-INVENTARIO.md), SHA256 c44a5c0bdd30e64285d4b511875ca1e720935eace7fee8ad4c6282b876d4ac90. Revisão /root/jornada_t00_revisor detectou omissão Explorer UI e generalização de status; executor corrigiu; revisor reaprovou. Root reproduziu status, referência página→serviço, DTO e runtime canônico. Nenhuma prova runtime alegada.
- T01 liberado a /root/jornada_t01_executor (Astra6 low, contexto limpo). Allowlist: analytics/{contract,policy}.ts, testes correspondentes e CONTRATO-ANALITICO.md; sem alterar legado, UI, SQL ou documentos de coordenação.

- T08 preparação read-only por /root/jornada_t08_executor (Sol6.1 medium): ReactFlow/loaders, primitives, explorer e fronteira visual inventariados. Escrita permanece bloqueada até contrato T01 aceito; allowlist futura _components/analytics/ e analytics/presentation.ts/test, sem page.tsx/i18n/CSS/tokens.

- T01 candidato inicial congelado: contract.ts SHA256 4f4a5b67b0102331c10388e3867da3486ee645524936e418dd14bca46a24634b; revisão independente /root/jornada_t01_revisor (Astra6 medium) reproduziu 25 testes verdes, mas encontrou seleção/evidência contraditórias. Root reproduziu quantis zero indevidos; revisor acrescentou n=1 com quantis distintos. Dois P2 aceitos pelo root; correção devolvida ao executor. Gate T01 permanece aberto, dependentes de escrita não liberados. Root rodou testes novos + read-model/mapper legados: 31/31, exit0; esse verde não supera os achados.

- T01 contrato/helpers aceitos: contract97aeee76fa8258b48948b9d6803ea3a2410a278e2a72390343ddc2764627cd96; policy54b524b7396524896fdf2c45fb48eb85b1d17af297a5192d053dd9632e15475d. Revisor confirmou correções de seleção/evidência e quantis; 26/26 +12 asserções em memória, exit0. Root releu correções e rodou 32/32 testes incluindo read-model/mapper legados. Nenhum novo achado material nessa fatia. [Contrato analítico](CONTRATO-ANALITICO.md) ainda não implica adapters ativos.
- Fatia T01-fixture atribuída a /root/jornada_t01_fixture_executor (Luna6 high), allowlist analytics/golden-fixture.ts/test e examples/analytics-golden-v1.json. Revisão limpa Sol6.1 medium após congelamento. Contrato e fixtures pequenas já aceitos permitem T02/preparação UI; fixture grande continua gate de equivalência dos consumidores.
- T02 liberado com escritor único de migration0246 (reconferir ordinal), baseline/MANIFEST, source.ts/test, invariant próprio e bridge360 somente se necessário. Harness oficial PG15 efêmero autorizado para testes sintéticos desta execução; imagem já existente, sem instalação alternativa. Supabase ativo não autorizado por inferência.
- T08-P liberado: somente _components/analytics/** e analytics/presentation.ts/test; sem página integradora, i18n global, CSS/tokens/primitives. Recebe contrato congelado, callbacks explícitos e estados; não declara runtime até T06/T07 e prova de navegador.

- T01-fixture aceita: revisão limpa Sol6.1 medium reproduziu 5/5 e conferiu JSON/4 espaços, seleções, IDs e grãos. Root leu o gerador e reproduziu 31/31 testes fixture/contract/policy. SHA256 golden-fixture.ts e10fd3b515545849f5b4075526e368c9cd4f52e18019c9c40d9dbb5f449e8836; JSON 790c2162902e6382abba233e60eca563e329c3838b51361f9c90f62a3ec98215. Evidência sintética, sem certificar formação de coortes ou runs reais.
- T02: allowlist ampliada a lib/database.types.ts para geração oficial com postgres-meta v0.99.0 já disponível contra harness descartável, sem edição manual, instalação ou banco ativo. Pacote permanece em execução até congelamento e revisão independente.

- T08-P candidato congelado (13 arquivos allowlist, manifesto SHA256 bff97367365c672b55be99a46dfb6ba1cea93748526f04d41ef1c326b4c70fe8); revisão limpa /root/jornada_t08_revisor em Astra6 low iniciada. Ainda sem integração ou prova de navegador.
- T03 e T09: executores Astra6 low em preparação somente leitura; nenhuma escrita liberada antes de dependências/release root.
- Delta T01 de precisão liberado ao executor original: preservar até microssegundos PostgreSQL nas strings UTC e comparações inteiras, corrigindo truncamento implícito de Date.parse antes de T03. Novo gate de revisão do delta; fixtures de três casas devem permanecer compatíveis.
- Forensic root T02 identificou identidade ausente/conflitante colapsadas em null. Executor corrige estado explícito e teste 0/1/2 referências, preservando ausência de dados e sem expor referências adicionais.

- T02 congelado: migration0246 SHA256 b990a17aed4573bf2bef0c7f20183ba66e07a52c41088ba7911373de28f899fe, baseline26bb13e2de7c07d863d6c0b632fbdeaa9c2febf6fa975d7e34933f75a359d8e0, typesd17228fd4c95343632407872797cd8961198b43f20f5eb924e7caa104709705a. Executor reportou 23/23 DB INSTALL/UPDATE, 18/18 puros, typecheck/lint e cleanup. Root reproduziu 18/18 puros. Revisor limpo /root/jornada_t02_revisor (Astra6 medium) verifica candidato e harness; nenhum aceite final ainda.
- Revisão T08-P encontrou perda de histórico ao trocar run e erro de refresh oculto após expiração, além de contexto lateral incompleto. Root confirmou e devolveu ao executor para corrigir/testar; candidato não aceito.

- Inventário operacional root somente leitura antes de futura integração: listener3020 PID3840143 next-server, cwd do CRM e Node24.20.0; listener54322 ativo. Nenhum processo iniciado/interrompido, banco acessado ou cache limpo. Estado não certifica jornada autenticada.

- Revisão independente T02 reproduziu 23/23 DB e 18/18 puros, mas bloqueou catálogo sem supersessão (P1); root aceitou, junto de context_digest minimizado (P2). Correção devolvida ao mesmo executor: cadeia explícita imutável, revogação e corte histórico, negativos de rollback e relógio futuro. Arquivos liberados somente ao escritor T02; legado0244/0245 preservado.
- Delta precisão T01 congelado: contract0555e77382a39ed8dca6d742a6d2ae5c040f245e120fac2a276c1a71f1c95cd8, policyfc8d1292b17ecfecb3d47f7d3c96e0bbb11eed17228274d2fbba4aa8086dbccd, time2835f06ec6963e19b7a0cfc46b3bbc64a0f04a7be010843ee036b1d24f4281d0. Revisão incremental independente iniciada. Root verificou safeParse negativo e 7.145 conversões de calendário/roundtrip contra referência independente, exit0; não substitui revisão do contrato.

- Delta T01 temporal aceito: revisor reproduziu47/47, 30.000 conversões independentes e40 casos inválidos aninhados, sem achados; root reproduziu58/58 incluindo golden/read-model/mapper legado e conferiu parser/comparações. Precisão até6casas é contrato vigente; fixtures3casas preservadas.
- T08-P correções recongeladas, manifesto1fdec631f0b90fcb6f3ad9813e8da3c62b3244280bde93f501b13544f27aac8d; revisão incremental iniciada. Callback de histórico exige reautorização pelo adaptador futuro, sem confundir store sintético com persistência entregue.

- T08-P aceita como preparação: revisor incremental confirmou2P2+P3 corrigidos, 30/30 testes; root leu controller/contexto/histórico e reproduziu30/30, exit0. Sem API, persistência, navegador real ou conexão ao motor; M2 continua aberto. Arquivos congelados até integração após T06/T07.

- T02 aceito após correções: revisor confirmou P1/P2 e reproduziu28/28 DB+18/18 puros; baseline/migration consistentes, tipos gerados, containers/volumes descartáveis removidos. Root releu cadeia e resolução, verificou DTO/source e limites. Migratione35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8; sourcebe09c17e42e03d8088abb09a1b5b5cdd320773bc192922e98d05628248e2a9c2. Não há ativação em banco ativo.
- T03 liberado para escrita: analytics/episodes.ts, episodes-query.ts, episodes.test.ts; tests/invariants/agrelli-journey-episodes.test.ts; T03-EPISODIOS.md. Writer único Astra6 low; harness oficial descartável reservado a essa fatia. Contrato/source/migrations/UI permanecem fora da allowlist. Revisão nova Astra6 medium após freeze.

- Integração ainda exigida após T08-P: editor real de recorte/filtros e configuração do funil, endpoints persistentes, recuperação de histórico autorizada, navegação do Investigator até fatos minimizados do snapshot original e prova no navegador. A preparação apenas exibe o recorte normalizado; não satisfaz esses gates. T05/T06 devem explicitar catálogo de campos efetivamente consultáveis e não anunciar todos os campos FP360 como filtráveis sem implementação.

- T03 desenho refinado dentro da allowlist: fonte privada T02 → CTEs materializadas/normalização/replay no PG na mesma instrução; não transportar histórico integral ao Node e reenviar. T04/T05 comporão relações antes de transportar agregados. Custo do JSON interno T02 fica sujeito ao benchmark T07.
- T04/T05 concluíram preparação somente leitura em Astra6 low. T04 preservará testemunhas de alcance e tratará ausência sem prova de observabilidade como indeterminada. T05 propôs configuração imutável de funil/labels/política/retenção, catálogo de capacidades e fact-set recuperável; propostas ainda sem liberação de escrita.

- T03 congelado em cinco arquivos; revisão independente Astra6 medium reproduziu16/16 invariantes e6/6 unitários, mas encontrou dois P2 de determinismo: digest sensível ao timezone da conexão para o mesmo instante e arrays de motivos dependentes do plano SQL. Contraprovas no harness isolado; containers/volumes removidos e candidato preservado. Root aceitou os achados e devolveu correção ao executor, mesma allowlist. T04/T05 continuam bloqueados para escrita.
- T06 iniciado em preparação somente leitura com executor Sol6.1 medium: mapear API/MCP, autoridade e consumidores; nenhuma implementação antes do aceite T05. Decisões novas de autoridade serão escaladas para classe A.
- T06-P concluído: adapters existentes confirmados; root definiu seam analítico que revalida autoridade do canal a cada operação (sessão requireRole atual; MCP bearer atual), sem grants novos nem permissões derivadas do modelo. In-process sem principal originador revalidável permanece indisponível. Implementação e revisão ainda pendentes de T05. T07 iniciou preparação somente leitura de metodologia/allowlist de benchmark, sem medir ou alterar banco antecipadamente.
- T03 correções recongeladas: episodes-query4037a07dae9e8815f9805408c8f92ba0d8aaa95996887c2b13157c9d56adf889, invariant32507d0e099717ad4ecf5a0843c2a5f3b9038e663e31c4364f8185373c7d9a89. Revisor independente reaberto; executor18/18 DB+6/6 puros não substitui aceite.
- Delta T01 qualidade/Investigator liberado ao escritor original: qualidade com população prefixo+sem data e corte de conhecimento explícitos (relógios futuros conservados como anomalia), referências mínimas de testemunhas, contrato separado de paginação factual e catálogo de capacidades. Ajustes mecânicos nas fixtures autorizados; totals golden preservados. APIs existentes de evidência não receberão discriminador breaking desnecessário. Cursor futuro será handle opaco com hash persistido e vínculos tenant/run/seleção/limite/expiração, nunca autorização. Gate próprio de revisão antes do uso T05/T06.

- T03 aceito após revisão incremental:19/19 DB (18 congelados+1 contraprova independente),6/6 puros, UTC/offset/null e diferenças1µs por campo preservados; cinco hashes mantidos e container/volume individualmente removidos. Root confrontou projeção temporal T02, canonicalização e ordenação. T04 liberado para outcomes.ts/outcomes-query.ts/outcomes.test.ts, invariant próprio e T04-RESULTADOS.md; sem alterações a fontes/episódios/migrations. Harness oficial descartável reservado à fatia.
- T05 refinado em duas fatias internas, sem novo DAG: T05-F compila filtros e agregações estáticas; T05-S mantém configuração, fact-set, run, cursor e é único dono de SQL final/transação/migrations. Ambos classe A, revisores futuros independentes Astra6 medium. T05-S iniciou apenas preparação. Escrita depende de T04 aceito, delta contratual e seam congelado; aceite T05 permanece integrado e único. Nenhuma segunda leitura fora do snapshot ou transporte de histórico integral ao Node é autorizado por essa separação.
- Delta mecânico T03→T05 aceito: revisor reconstituiu em memória o arquivo anterior e obteve seu hash congelado; CTES/SQL preservados byte a byte,7/7 unitários. Novos exports fixos de source/body não recebem SQL arbitrário. Arquivo query0ea854f1c3ed704143bfd6e1cf8bddd4ed7ecaf20a2bd94b61fbefa106f17533. Prova PG anterior permanece aplicável ao SQL idêntico; fonte retida futura ainda não provada.
- T04 congelado: outcomes955d6e0a37c9c51c02b5d5882165757d860f46ed2259e9403d3910ba3e3d9b2c/querycd1c79a9b63bf356e2288c684b67b829bc8f1ad54e81883bb709dbcadba63739. Executor15/15PG+5/5 unitários; root reproduziu12/12 combinando T03/T04. Revisor limpo /root/jornada_t04_revisor Astra6 medium iniciado, harness isolado reservado. Root havia exigido contraprova de relógio futuro: reproduzida e corrigida antes do freeze; revisão agora busca outras contradições.
- Delta T01 qualidade/Investigator congelado (contract5c0f41a4ab245781f8471cb739e41ebae329dc03d27be108fb6923e0d20ba184; investigator79ca99a2b9cf81243f239df6271cfc8e120ef242029638b4254e198fca76812b),86 testes alegados pelo executor. Revisão independente reproduziu núcleo, mas encontrou P2: observação podia apontar para si/para outra observação da mesma página como associação. Correção local devolvida ao writer; gate delta permanece aberto.
- Revisão independente T04 reproduziu15 invariantes e5 unitários, mas confirmou P2: identidade ambígua intermediária era omitida de memberships e uma adjacência não demonstrada era emitida. Root aceitou e devolveu correção/regressões ambiguous/missing_identity; alcance eventual válido deve permanecer. Harness de revisão removido com container/volume individualmente conferidos. T05 ainda não liberado para escrita.
- Preparação T09 explicitou conversa multirrun: run original vincula contexto/histórico, mas perguntas livres podem produzir outros runs citados, cada qual com sua query/proveniência. Proposta para integração T08/T09: separar context_run_id e cited_results, reautorizar todos os runs antes de liberar narrativa/histórico; referência expirada/negada oculta conservadoramente o turno combinado. Ainda não implementado nem contrato adicional publicado. Perguntas padrão não restringem exploração ao run original.
- T04 P2 corrigido e recongelado: query74b13c05c7b582b523d2dd566a60e9735eac8a45dd8b4ffae79fd7ac4cdddb55; invariantfedfe54f1b1f351c620b1410fd6bfdbb9c41781815c50689d6cbc89339195e27. Executor17/17PG+5/5 unitários e gates estáticos; revisão incremental iniciada. Supressão conservadora de adjacências na janela incerta não altera alcance eventual demonstrado.

- T04 aceito: revisor incremental19/19PG (17 congelados+2 probes) e5/5 unitários; fronteiras de identidade ausente/ambígua, deadline/origem e alcance preservado conferidas. Root confrontou guard SQL e resultados. Hashes finais preservados; container/volume/probes removidos. Nenhuma prova de cobertura operacional inferida. T05 aguarda apenas fechamento do delta contratual para escrita paralela F/S.

- Delta T01 qualidade/Investigator aceito após correção: revisor27/27 e contraprovas independentes; selfref/destino observation rejeitados, associação em outra página preservada. Investigator77af7e18c7495a3e0e39a8504f5772a1d76f60c9a7882c76885b6eb1bf1a983e; contract5c0f41a4ab245781f8471cb739e41ebae329dc03d27be108fb6923e0d20ba184. Root conferiu projeção restricted do extrator e exigiu disponibilidade original separada de withheld.
- T05-F/T05-S liberados para implementação paralela, allowlists disjuntas: F filtros/agregação/tests/doc; S configuração/factset/run/cursor/storage/tests/migration0247/baseline/MANIFEST/tipos gerados/doc. RR e captura/leitura retida/finalização sob S; parâmetros1–12 T04,13filtros,14factset,15digest,16finalização. Fonte/body T03 e blocos T04 fixos, nenhum SQL de cliente. Uso do harness precisa reserva root. Sem banco ativo.
- T08-P2 liberado no mesmo domínio UI para editor AST dos cinco filtros suportados, detalhe factual paginado do Investigator por callback tipado e qualidade com escopo explícito. Não inclui página integradora/API/configuração administrativa/CSS/tokens; permanece preparação com mocks até T06/T07 e navegador.
- Fronteira runtime PG reconciliada em T06-P: reutilizar getRequestPool().connect() existente (lib/agent-engine/db/request-pool.ts) e entregar PoolClient dedicado a T05, dono único de BEGIN/COMMIT/ROLLBACK; T06 adquire/libera. Sem novo pool, segredo ou RPC HTTP fingindo sessão transacional. Grant do login efetivo para SET LOCAL ROLE agrelli_worker não está provado: falta deve falhar fechado; eventual habilitação pertence à operação T13 específica, sem DSN admin por inferência.
- T05-F congelado: filters5bb450bb0c3508dac9144adf52a97ac784a77392ad5e1463dc65d7e2a2ee51a8; aggregationff8fae48a5b9a767e3b0b249c23ff471a2cf576cf9eb04a99650821780b40519. Executor9 unit/16PG+INSTALL/UPDATE, lint/TS focados; baseline0246 preservada nessa prova, containers/volumes removidos. Revisor limpo /root/jornada_t05_filters_revisor Astra6 medium começou leitura/unit; PG independente aguarda slot S.
- T05-S apendeu0247 e iniciou ciclo de validação do schema/storage; harness reservado a S. O trabalho de SQL/paths MEDIDOS é serializado; frente UI e revisões estáticas continuam. Primeira prova S ainda não encerrada.

- T05-F aceito no escopo da fatia: revisão independente reproduziu9/9 unitários, lint/TS focados e22/22PG (16 congelados+6 contraprovas), INSTALL/UPDATE0247. Hashes F preservados e baseline6f9f051683bc1235dcdded50683197a947e417ecd48a89f9fb192450937c2793 estável; container1809055/volume7113497e4580ba6b2b616de984d1947d58f02ca69e48ae57db7537cab550f387 removidos individualmente. Integração/storage/performance não cobertos por esse aceite.
- T05-S primeira bateria9/9PG passou, ainda candidato. Slot MEDIDOS liberado novamente para S: extras, alinhamento ao schema real fingerprint.extract.360.v1 e metadata api_format/coverage, geração oficial de tipos e integração F+S. Leitura privada bounded read_configuration_v1(org,funnelId) autorizada na mesma allowlist, sem provisioning/listagem global. Nenhum banco ativo.
- T08-P2 revisão independente confirmou dois P2: invalidação de loadEvidence removido/trocado e namespace org/conexão nos fatos/estado. Executor reproduziu seis falhas e recongelou correções em cinco arquivos;73/73 testes alegados. Manifesto19files3ff052c0767030de2d016bbd5075fe91f9ba5f30677df8f856cefb35cbe079c5. Recheck independente iniciado; não há evidência de vazamento real nem aceite de runtime.
- Root reproduziu36/36 testes integrados de contrato/Investigator/filtros/agregação. T08 recheck confirmou os dois P2 corrigidos, mas encontrou regressão de bloqueio: troca de callback remontava estado e reabria cockpit após forbidden/run_expired sem reautorização. Correção devolvida ao mesmo executor, sem aceite prematuro.
- T06 refinada internamente em Q (classe A, consulta factual/evidências) e adapters (classe M, REST/MCP). Preparação somente leitura pelo executor T03 e executor T06; escrita aguarda T05 aceito. S exporá helpers cursor InTransaction e metadados de projeção antes do freeze. Paginação/seleção/keyset permanecem no PG; IDs exigem equivalência com serialização canônica existente. Não há outro plano nem alteração do DAG externo.
- T08-P2 aceita como preparação após correção incremental:77/77 testes e12 contraprovas independentes, lint limpo, manifesto19files6d189158d09e10568c9338ca68d9f1af7e359c2ef48f90b8e4e9fbd46673affd preservado. Root conferiu separação do bloqueio do envelope e invalidação da capability. Editor/fatos/qualidade permanecem sem API/navegador; integrador deve fornecer envelope reautorizado, nunca reciclar resultado negado/expirado após remontagem.
- T05-S atravessou extrator/publicação/bridge reais com fixture sintética e15/15 invariantes, tipos gerados pelo postgres-meta oficial. Autorrevisão acrescentou integridade dos metadados anchor_replay/facts_expires_at e identificou corrida RR de reuso. Root decidiu UNIQUE(org,digest), falha segura/retry integral para snapshot concorrente obsoleto e nenhum TTL silenciosamente renovado; digest expirado ainda retido exige expurgo owner-only antes de recaptura. Delta/testes em andamento. Revisor limpo /root/jornada_t05_storage_revisor Astra6 medium leu apenas normativos, aguarda freeze e slot.
- T05-S congelado para revisão independente: migration0247 0ddba55958478f37f96c29ebf5e337aadc08b66b49cecc01800ca2d82d85a092, baseline0f0e5ecad500d09128d971f4a8f3ac7c5c852d3ef18ab41b8a8718607525fb9d, invariantdd3875ab08e535d1e545ea89668d08e642f6d46b4cc83f9ea6b60d2d521f9a59, types55bff253ffa5f74f1f8b1ba0c7f05df05dad383758766a2ab0869e20afeb4c61. Executor34/34PG (S18+F16),6/6 unitários e checks focados; root conferiu hashes completos. Revisor independente recebeu freeze e slot exclusivo; aceite integrado T05 ainda pendente. Cleanup documenta volumes identificados removidos e duas rodadas corroboradas por inventário temporal sem ID histórico, sem exclusão por inferência.
- Revisão independente T05-S reproduziu S18+F16,6/6 unitários e duas contraprovas, mas bloqueou com P2: mesma seleção de páginas em ordem diferente passa configuração TS e falha na comparação JSONB SQL. Harness36/37 com probe negativo, freeze14hashes preservado; container2038553 e volumeb69e9a7b4977d09c0fd483e79d116111e94a2ad69fc3570e449d7a896f8b8761 removidos individualmente. Root aceitou e liberou correção mínima ao writerS; T06 continua sem escrita até recheck.
- T05 integrado aceito: recheck independente37/37PG (S19+F16+2probes), INSTALL/UPDATE; ordem equivalente aceita, omissões/duplicatas/versões/objetos diferentes rejeitados em capture/finalize.14hashes preservados; container2106968/volume2df6fab48cce88fd37de55e5ace16c307ec32112a9cf28ffc47ea8f86ca15ddb e temporários removidos. Root releu comparação e reproduziu6/6unitS; baseline contém migration integral. Migrationfinalddc4c61a29ca08966f8693028dfdd10f87bbbfd9d3bb6cdacdd01c8388b968bb/baselineab837daf76750e75467baef0b0e4845838e05bbe7496478c1f0631a8a35a3ef8. Nenhuma ativação operacional.
- T06-Q liberado ao executor Astra6 low original T03: evidence-query.ts/test, invariant próprio e T06-EVIDENCIAS.md; slot MEDIDOS/harness reservado. T06-M liberado ao Sol6.1 medium: transport/auth-adapters/evidence-store e testes, rotas analíticas, tools/catalog e registro/seam fresh restritos, T06-API.md. Sem colisões; Q não altera motores anteriores, M não escreve SQL/baseline/invariants. Ambos exigem revisão limpa posterior e aceite integrado. Evidência valida TTL novamente no fim da mesma RR, inclusive página sem próximo cursor.
- T08-P i18n mecânica liberada em paralelo para /root/jornada_t08_i18n_executor (Luna6 high): somente acréscimos necessários em lib/i18n/dicionario.ts e packet T08-I18N.md. Locales pt-BR/es conferidos no produto; UI/contratos/CSS preservados. Revisor limpo Sol6.1 medium após freeze. Prova no idioma não padrão continua gate da integração T08/T12.
- T08-P3 apresentação de enums liberada ao executor Sol6.1 medium na allowlist UI/presentation e T08-APRESENTACAO.md, sem dicionário. Códigos do contrato passam a rótulos humanos no frontend; valores/páginas/campanhas e fórmulas preservados.
- Revisão independente i18nD confirmou dois P2: tradução de taxa de alcance como taxa de maturação e inventário incompleto (171 chaves resolvidas, nove frases PT e true/false sem cobertura, contra158/0 alegado). Correção das nove frases/semântica/packet devolvida a Luna na allowlist D; booleans/enums pertencem a P3. Nenhum aceite i18n/runtime antecipado.
- T06-Q congelado: queryfde6c9182138432178437f137931e63f2c61ee06d80dfa768be10d83cf18c836, invariant91daba4271a441c30ef0a84d043c7725ee46e444498dd81dad21e6879950f8b9. Executor6/6PG isolado; unit4/4 anterior omitiu TEST_LOAD_LOCAL_ENV=false. Setup pode carregar.env; root não aceita isolamento dessa execução, informou usuário e exigiu correção documental (doc0c4267c4fe90eaff3ce7b870223626538f58886f0f9b7d980aaef916cb09a6ed). Nenhum conteúdo de env foi inspecionado pelo root. Revisão limpa Astra6 medium iniciada com flag explícita e slotDB exclusivo.
- T06-M congelado: manifesto18paths64ef925fce7557904ef3b79058764868edd242b285c8b8883118391b2f1961be conferido pelo root; executor245/245 incluindo regressões pertinentes, checks focados. Revisor limpo Astra6 low iniciado semDB. T06 integrado permanece pendente de ambos os pareceres.
- T06-Q e T06-M receberam PASS independente: Q6/6PG + três probes corrigidos e4/4 unitários com flag explícita; M245/245 +10 testes de contraprova, lint/TS focados. Root32/32 conjuntos com carregamento local de env desativado. Falta prova curta do encadeamento real M+Q+S no harness, liberada somente no invariant/documento Q; código congelado.
- T08-P3 aceita na preparação após revisão limpa Astra6 low80/80; root conferiu mapas semânticos. Manifesto22files03a92c834d75729e2739ba4380e8751298c374aae5648bc539348d72c36ead1a. Paridade ES/runtime continuam separados. Dicionário Luna recebe delta do freeze P3, sem tocar componentes.
- Lacuna de integração identificada antes da tela: não existe descoberta de configuração analítica por /app/journey/nav, apenas lookup por ID. T06-C preparada em leitura pelo owner S para catálogo paginado limitado ao tenant, com rótulos existentes, sem UUID digitado, criação de configuração ou default inferido. Escrita aguarda slot MEDIDOS/Q.

- T06 núcleo integrado aceito localmente: revisão independente reproduziu8/8 invariantes M/Q/S reais, INSTALL/UPDATE e lint, com reautorização/cursor persistido/fatos/TTL final/rollback. Invariantd1be54c226d55d9c7919fac4daf38c69ec715cbf24cd48ab25b27fc94e0a650e; documento958e0fe4939fae084e6b1553bd43057be4e429112679f818615e2593c157b0cf. Container2405210 e volumedbe5f1a38459e514ac1a2576059570380ac56c06ceb1ad5f959775a43da1cdc0 removidos e conferidos individualmente. Autenticação de canal externo ainda simulada; sem browser/produção/escala. Root releu os testes integrados e preservou limites da prova.
- T06-C liberada para implementação pelo owner S, incluindo catálogo privado paginado por tenant, migration0248 (número a confirmar), baseline/MANIFEST/tipos oficiais e invariant. Slot MEDIDOS exclusivo S após encerramento da revisão Q; catálogo não provisiona configurações nem escolhe defaults. Integração M posterior exige revisão incremental própria.
- T07 liberada inicialmente para gerador sintético/tests puros/packet, sem escrever invariants ou executar banco enquanto S detém slot. Piloto limitado precede matriz pesada; nenhuma otimização física sem medida. T08-I liberada para client/workspace integrador separado, sem alterar página principal ou P3 congelado. T09-A liberada para núcleo canônico injetável, contrato/avaliações e packet, sem banco/provedor/UI; persistência e wiring reais serão fatias posteriores. As preparações não constituem conclusão dos respectivos marcos.

- T08-D/P3 paridade aceita: revisão independente228 chaves PT únicas, zero ES ausente/placeholders divergentes/duplicatas no dicionário inteiro; ambos P2 corrigidos. Typecheck completo com incremental desativado passou; TS1117 transitório de outra rodada não se reproduziu no freeze b93c7a8533cd59c994968a7e2a3a8a8ce0bb838b2a622036f1cf1d0018abafc1. Guard global4/5 ainda aponta cinco chaves da vitrine fora desta allowlist, a reconciliar em T12; não declarado globalmente verde. Packet0a92153e7414bcd588191f8094dd9f5d4d3e1f580aebf69ea26573b53fed5edb.
- T06-C inclui extração mecânica de contratos browser-safe: configuration-contract.ts e configuration-catalog-contract.ts, com reexports compatíveis nos módulos servidor. Motivação: frontend não pode importar schemas que transitivamente carregam node:crypto/SQL. Sem mudança semântica autorizada nessa extração; hashes/provas e revisão C cobrirão a ampliação.

- T06-C congelada em12 arquivos (manifesto [t06-c-freeze](artifacts/t06-c-freeze.json)); executor12/12unit,6/6PG INSTALL/UPDATE, tipos gerados oficialmente e cleanup individual. Root conferiu12hashes e SQL; revisão limpa Astra6 medium em curso com slotMEDIDOS exclusivo. T06-M preparou delta list_configurations de7arquivos; escrita aguarda aceiteC.
- T10 preparação de catálogo/preview implementada e congelada: pages_to_form executa candidato determinístico tecnicamente, com volume/taxa separados; outras5 perguntas indisponíveis com lacunas concretas. Nenhuma promoção declarada. Revisão limpa Astra6 medium iniciada; escopo é catálogo/preview, semUI/tool/T11.

- T06-C aceita: revisão independente12/12unit+1probe de reexports,10/10PG (6+4contraprovas) INSTALL/UPDATE, lint/TS focados e12hashes pré/pós. RR/registry/labeltamper/revogação e ACL confirmados. Container2511245/volume99736004c0fc7880cc7a0634c817040ed686c3ee91ba13b4e8fe333690fa679a/probes removidos. Root confrontou SQL/manifesto/suffix e reconstruiu em memória os dois arquivos anteriores, obtendo hashes episodes ee203dcff5d62fbe67aedaafd4d9d60c5d22887abb014330cfd44349868fb1ab e configuration8ac3496bb41bf6326217d7fcd11c3f575b74b7ddf4abdbb50f489154678f3509; nenhuma cópia histórica criada. Delta M de catálogo liberado para7arquivos; T07 recebeu slot piloto.
- T10 catálogo/preview candidato aceito apenas na preparação: revisão independente6/6+3probes (ordenação/zero/null/desempate/versões/catálogo), lint eTS focal,5hashes preservados. Root releu execução e limites. Integração real e promoção permanecem pendentes; autorizado delta de teste permanente de ordenação, sem mudar código.

- T10 delta tests-only aceito após leitura independente e execução root9/9, flagTEST_LOAD_LOCAL_ENV=false. Contraprovas de ordenação agora permanentes; código/contrato/catálogoJSON preservados. Manifesto [t10-candidate-freeze](artifacts/t10-candidate-freeze.json) registra preparação aceita, sem promoção nem consumidor real.
- Root identificou antes do freezeT09 que referências de métricas apenas em totals não suportariam comparação por página. Executor recebeu ajuste na mesma fatia: referência estrita a entry_segment por página completa e métrica fechada, extraída do DTO real; sem índice/caminho arbitrário ou valor gerado pelo modelo.

- Delta T06-M/C aceito: revisão incremental18/18+1contraprova cadeiaMCP→dispatcher→C, lint/TS focados, hashes preservados. Root releu branch e recompôs manifesto7paths7fdcc618dac403871bd54768e06047a8651ebed2017173caaf309050a122af59. UI informada do contrato disponível; não houve aplicação no banco ativo.
- Direção técnica T11 refinada em leitura: sujeito interno journey_assistant/version em registry server-owned, criado por adapter de invocação autenticada fora do JSON da IA. Grant persistente explícito por tenant/owner/executor/escopo; salvar visão manualmente não concede evolução. Piso agent para próprias visões, sem acesso transversal ou emissão por impersonação; expiração/limites obrigatórios. Readback/recibo transacional e locks de grant/objeto persistem como gates. Nenhuma implementação ou concessão efetuada; T11 aguarda liberação conforme dependências.

- T08-I primeira revisão reproduziu118/118, mas duas contraprovas confirmaram P2: seleçãoúnica sem retry após read_configuration indisponível; catálogo preso emloading ao ser abortado por executeQuery. Root aceitou findings e devolveu correção na mesmaallowlist7; semaceiteprematuroUI. Dicionário recebeu27strings da versãooriginal, deve revalidar após correção.
- T09-A congelada em5arquivos e encaminhada à revisão independenteAstra6 medium; executor83/83 eTS/lint, métricas porsegmento incluídas. Store/canal/provider reais não implementados. T09-B preparado em leitura: emissão confiável de turnId, CAS/receipt, shell semtexto atévalidadecontexto e histórico limitado aosrunsdependentes; arquitetura aceita, implementação aguardaA e slot.
- PilotoT07 rodadas01/02 falharam porfixture (constraintsetup; coorte acima366dias), corrigidas semcorealterado. Rodada03 passou100 nos3cenários e500uniform/skew, mas capture_inputs_v1 long_chain500 atingiu timeout30s; mesma operação diagnóstica posterior cerca0,65s. Crescimento parou antes1000/250k; não háp95/escalaaprovados. Root pediu diagnóstico controlado de plano/cache/estatísticas/conexão, sematribuir prematuramente a replay/O(n²) ou selecionarMV.

- T09-A aceito localmente: revisão independente83/83+10contraprovas, lint eTS completo, cincohashes conferidos novamente pelo root. Store/canal/provider ainda pendentes. T09-B liberado com slotMEDIDOS exclusivo apósD1: emissão confiável anterior ao core, readIssuedTurn antesprovider, CAS/recibo/readback, máximo50reservas pending+committed por contexto (limite técnico), retenção conservadora e purgeowner integrado em nova migration. Sem banco ativo.
- T08-I correções aceitas localmente: revisão independente123/123+3contraprovas; retry explícito e cancelamento catálogo separado, sem ressurreição após recusa. Manifesto7paths140b39a70d0f92db64ca03c2c32bb62de541414fcac39521d340c600a9bce4e5. D incremental passou AST independente251chaves TSX/mapas,253 incluindohelper, zeroausências/placeholders/duplicatas; root corrigiu somente precisão documental dessa contagem. Página/browser ainda pendentes.
- T07-D1 terminou8capturas551–751ms com rollback ecleanup; não reproduziu30s nem resolve sua causa. Documento retido4,96MB em500chegadas; nenhuma escala/p95 aceitos. Revisão limpaAstra6medium iniciada somenteleitura/unit enquanto T09-B detémMEDIDOS. T09-C liberado somentepara preparação do adapter/canal/provider canônico sem execuçãoexterna.

- T08 página principal aceita localmente: composição requireRole agent → namespace/locale serializáveis → WorkspaceClient, sem leitura legada; revisão134/134+3contraprovas e cincohashes preservados. DESIGN vigente2.4 confirmado sem editar tokens/shell. Navegador pendente.
- T10 transporte HTTP e equivalência temporal aceitos como preparação:21/21+4contraprovas independentes, normalização só dos três timestamps com diferença real1µs rejeitada; contrato browser-safe, catálogo protegido e preview no mesmo POST. UI de perguntas liberada ao ownerI com allowlist disjunta; nenhuma promoção efetuada.
- T09-C liberado para adapter/canal canônico, política textual e delta mínimo no seam de modelos: selecionar binding antes da credencial final, preservar callers existentes, abortSignal/retries opcionais e purposejourney_analytics. Histórico/emissão independem de provider. Sem execução externa, credencial inspecionada ou inferência de compatibilidade universal. Apresentação humana de blocos segue writerSol próprio em arquivos novos, sem colisão com UII.
- T12/T13 preparação de fixture injetável e packet autorizada sem apply; prova Playwright persistente aguarda descoberta interativa. Retenção de tenant/configuração/fontes sintéticas deve constar da futura autorização: imutabilidade/RESTRICT impedem prometer cleanup por exclusão genérica. Não criar runtime paralelo nem contornar triggers.

- T09 apresentação isolada aceita: revisão limpaAstra low reproduziu27/27 e lint, cincohashes preservados; referências/valor/denominador porrun conferidos pelo root. includes_undated só admite true no contrato: não alegar prova de false nessa métrica. Labels históricos e callback de evidênciaB em conversaA exigem integração explícita posterior. D recebeu37frases para paridade.
- T12/T13 helper de fixture aceito como preparação: revisão12/12+3contraprovas adicionais, lint/TS focados e hashes preservados; completed significa retorno de ação, não prova de publicação. Adapter SQL/runner injetável real liberado em arquivos próprios, sem bootstrap/env/apply/bancoativo.
- T09-B congelado8paths e revisão limpa iniciada. Primeira rodada independenteB9+S19=28/28 teve drift das dependênciasA durante delta de metadata autorizado; não foi aceita como freezeintegrado. Root serializou os4arquivosA; nova rodadaB9+contraprovas sobre dependências candidatas estáveis, sem reverter trabalho. Nenhuma alteração do candidatoB.

- T09-B aceito localmente após revisão limpa: unidade6/6, B9+4contraprovas13/13 em dependências estáveis, INSTALL/UPDATE, lint e hashes8+dependências preservados. Corridas append/purge, staleRR e guard que atravessa TTL verificadas; root conferiu migration/baseline suffix exato. Container2874273/volume69bf62a3758d79bd5f79a15565286624427434950fe656081f89e8341aa66830 e probe removidos individualmente. Pausa A liberada para C; B mantém freeze.
- T07-D2 liberado com slot exclusivo: uma reprodução até500 da sequência original, controles PID/estatísticas/esperas e statements internos somente com recurso já presente na imagem. Sem ANALYZE manual inicial, sem aumento de volume ou mudança de core; medir overhead de instrumentação separadamente. Schema0249 vazio é diferença ambiental declarada.

- T07-D2 aceito como diagnóstico restrito após revisão independente28/28hashes: timeout57014 em capture_observations,21autoanalyze durante a captura, posterior EXPLAIN587,599ms. Não prova causalidade nem escala. D3 liberado após revisãoPGT12: matriz quatro capturas auto, sessão antiga/nova e estatísticas antigas controladas/pósANALYZE; rollback, orçamento e limpeza preservados.
- T09 apresentação labelsByRun aceita por recheck independente29/29 e lint, cincohashes preservados: catálogo por execução, falta de entrada própria bloqueia turno; evidênciaB conserva referênciaB na conversaA. UI integrada ainda pendente.
- T08/T10 paridadeES aceita estaticamente:29frasesUI+8erroscompartilhados=37,27novas,zeroausências/placeholders/duplicatas. União317. T09 inventário corrigido68=37+31; semprova browserES.
- Helper transacional encontrou P2 independente: cleanup podia exceder deadline15s. Correção limita cleanup ao restante e acrescenta regressão14950→15000ms; recheck pendente. Ainda não conectado às rotas; não alegar proteção operacional.
- T09-C e deltaA congelados para revisão limpaAstra medium. Autorrevisão corrigiu incompatibilidade SDK providerExecuted undefined/false antes do envio; true/null/string recusados. Packet T09-CANAL8098a75712576b976f7515d84130390efa5e33e4ecc43b6d4bed0c96954f1d20, agregado anterior212/212 e pósdelta38/38; nenhum provider real.
- T12 adapter provado independentemente em PG15:8/8, INSTALL/UPDATE, SQLSTATE23514/23503, rollbackcatalog/config, ACL e revogação. Invariant8266025c0b26c650fedd132455b2ad7c9fdc92de0461bc4ec6118f75f7dc7eb8. Container3131012 e volume401a40c9af17cb1b5fa2917c3995031ad4c5b19650d6aa21f18a9ad6f1474bae removidos e conferidos individualmente. Auth/REST eram adapters sintéticos de teste: autenticação operacional, instância e navegador continuam pendentes; nenhuma migration aplicada ao banco ativo.

- T05 helper isolado aceito após P2 corrigido:10/10unitários, contraprova14950→15000ms e mutante confirmam limite do cleanup. Wiring T05/B/HTTP/MCP liberado ao writerS depoisD3, slotMEDIDOSexclusivo, guardfresh→gatesretençãofixos→commit; canalC permanece comseuwriter para evitar colisão. Cancelamento já em voo/commit incerto não será descrito como rollback garantido.
- T09-C revisão limpa137/137 encontrou P2 de minimizaçãoIP (prefixo/porta atravessavam regex). Auditoria adicional root/revisor confirmou deadlineHTTP incompleto: AbortSignal sozinho não encerra auth/rate-limit pendentes e callbacks tardios podiam iniciar próxima etapa. Ambos devolvidos ao writerC; integração aceita somente após recheck. Cliente de conversa Sol foi liberado isoladamente contra contratoC congelado, sem integração de UI antes dos aceites.
- T07-D3 concluiu matriz quatro capturas: estatísticas antigas controladas, sessão existente/nova, ambas57014≈30s; apósANALYZE706/655ms, rollbackfactsetszero e digest igual nos sucessos. Freezehistóricoafcd5a054218ed7d8c635f18bfe7596491f4ad59b532b5618b202bd3a0bcb6fe, revisão readonly iniciada. Esse contraste não aprova escala nem isola ANALYZE de invalidação/aquecimento. Próxima preparação experimental correlacionará metadados antes do join de observações, sem alteração de produção.


- T09-C aceito após recheck independente:89/89 testes e8 contraprovas de callbacks tardios, lint/hashes preservados; IPs decorados recusados e deadline lógico impede iniciar etapas posteriores. Não prova cancelamento físico de IO/provider/PG. Cliente de conversa aceito separadamente35/35; integração UI permanece candidata.
- T05 wiring recebeu38/38PG independentes (33 candidatos+5contraprovas),64/64unitários e hashes estáveis, mas revisão bloqueou o previewT10 por perda de AbortSignal em dois wrappers. Correção recongelada no [manifesto incremental](artifacts/t05-transaction-wiring-t10-delta.json),20/20unitários; recheck independente em andamento. Nenhum banco ativo alterado.
- T07-D3 revisado como diagnóstico restrito; D4 prepara comparação do SQL original com correlação materializada de metadados antes das observações, mesmas fixtures/estatísticas e equivalência JSONB. Nenhuma alteração SQL de produção liberada. Medição aguarda fim do typecheck UI para reduzir interferência.
- T11 recebeu executor Astra6 low apenas para preparar contrato/allowlist de implementação a partir das decisões abaixo; sem escrita, promoção, grant, migration ou novo plano. As dependências de fechamento permanecem.

### Preparação de T11 — decisões para o próximo executor

Este registro consolida a direção técnica preparada durante T07/T09. Não libera implementação antes das dependências, não concede autoridade operacional e não transforma candidatos em regras promovidas.

- O primeiro objeto é uma visão pessoal (`saved_view`). O humano cria e salva a visão; salvar não concede poder à IA. A primeira concessão limita-se a atualizar ou reverter uma visão existente, identificada explicitamente pelo proprietário.
- O executor lógico é `journey_assistant`, com versão em registro controlado pelo servidor. O contexto de invocação vincula organização, proprietário, sessão, contexto e turno fora do JSON do modelo. Um tipo TypeScript ou um hash não autentica o emissor.
- O candidato contém definição, objeto alvo, versão base e referência de prévia. Não pode definir proprietário, emissor nem concessão efetiva. Não se cria outro agente comercial, token bearer ou mecanismo de registro dinâmico.
- A definição salva persiste até exclusão explícita pelo proprietário. Versões e recibos acompanham a existência do objeto; não herdam o TTL do run. Não há coleta automática, scheduler ou tombstone eterno presumidos. IDs de objeto e operação são emitidos pelo servidor; endpoints não recriam objetos antigos a partir de IDs fornecidos.
- Validade inicial/final, operações e quantidade máxima de aplicações são campos explícitos da concessão humana. Não inferir duração ou quota de negócio. O manifesto de promoção vem do registro versionado e revisado do servidor; o candidato não pode se promover.
- Referências à prévia não impedem o expurgo analítico. Salvar uma visão não renova runs expirados: nova execução exige ação explícita e produz nova análise.
- Aplicação verifica versão base/CAS, concessão vigente, executor, escopo, compatibilidade e limite sob transação. Versão imutável, ponteiro corrente, consumo e recibo são atômicos. Retry exige mesma operação e mesmo conteúdo; rollback cria nova versão e preserva histórico.
- Revogação e aplicação disputam o mesmo lock da concessão. O ponto de linearização define operações futuras; não se promete cancelar retroativamente uma aplicação já confirmada. Ordem global: factset → run → conversa, quando necessários, → concessão → visão. Preferir salvar a definição sem prender fatos históricos desnecessariamente.
- O schema documental antigo `analysis-artifact/1.0` não é DSL executável de T01. Estruturas de reentrada comercial existentes também não substituem este contrato por semelhança de nomes.

Aceite futuro exige negativos de auto-concessão, outro tenant/proprietário, executor divergente, replay adulterado, CAS concorrente, revogação entre prévia e commit, expiração, limite esgotado e readback. A preparação não declara esses testes implementados.

- T05 wiring e deltaT10 aceitos localmente: revisor confirmouP2 resolvido,20/20unitários+12contraprovas em memória e5hashes preservados;38/38PG anteriores permanecem prova do wiringSQL. Root releu relays e verificou hashes do manifesto incremental. T09-PERSISTENCIA recebeu reconciliação da identidade lazy-bound sob deadline, sem reescrever evidência original.
- T08/T09 frontend congelado17arquivos:229/229unitários+10/10delta,lint16 eTScompleto informados pelo executor; revisão limpaAstra6medium iniciada. Root corrigiu com owner ausência de summary nos turnos recolhidos, testada antesfreeze. Dicionário recebeu21stringsUI+3registry para paridade, sem prova browser.
- T07D4 em execução exclusiva após fimTS; T11 liberou apenas contrato/validação isolados em saved-views e documento próprio como preparação. Sem store, migração, promoção ou concessão; fechamentoT11 continua condicionado às dependências.

- D4 aceito como diagnóstico restrito:41/41hashes e4/4unitários conferidos pelo revisor; antiga chain500 ainda13,8s na variante e original cancelado30s. EquivalênciaSQL provada somente nas condiçõesfresh e três casos pequenos. D5 test-only liberado para correlação LATERAL com barreira por evento, gate de plano antes da execução, igualdadefresh e metadados ausentes; sem migration/escala/p95 presumidos.
- Auditoria estática T05 identificou validações SHA-256 integrais repetidas do factset e recomposição do prefixo em cada página factual. Contagens7/9/4/6 são caminhos de chamadas estáticos, não medições de memória/buffers. Experimento futuro deve separar captura, validação, replay e paginação antes de alterar representação ou promover performance.
- Revisão limpa T08/T09 confirmouP2 em factsB→not_found, que mantinha evidência anterior visível. Correção foi devolvida,51/51testes pelo executor; recheck independente ativo. Não houve exposição real demonstrada nem aceite antecipado.
- ParidadeES24chaves aceita estaticamente; totaldocumental corrigido para6147=5715quoted+432identifier. Guardgeral ainda4/5 pelas5strings do consumidor JourneySpecimen; root liberou traduções dessas5 somente no dicionário, sem tocarlayout/tokens/superfícievisual.
- Root executou TEST_LOAD_LOCAL_ENV=false pnpm lint:channels e pnpm lint:role-rank, ambosexit0. Não equivalem ao lintglobal/unitáriosglobais/build/navegador.

- T08/T09 integração aceita localmente após recheck: 52/52 testes (51 existentes + contraprova independente), lint e 17 hashes preservados. `facts B → not_found` fecha o contexto uma única vez; recuperação de A requer read_run fresco e não restaura histórico antigo. Não equivale a prova de navegador.
- Paridade ES final aceita: guard geral 5/5, dicionário 6152 chaves (5720 quoted + 432 identifiers), zero duplicatas; somente cinco traduções faltantes da vitrine foram adicionadas, sem alteração de sua composição visual.
- T11 contrato isolado aceito após 10/10 testes e 21 contraprovas independentes. Authority/registry congelados e enviados ao revisor; manifesto efetivo de promoção permanece ausente, nenhum grant ou aplicação habilitados.
- T12 primeira descoberta no navegador público `/design-agrelli#jornada` encontrou HTML visível, canvas ainda em skeleton e botão de investigação sem efeito. Scripts Flight referenciam 23 chunks presentes no DOM; portal Next e readyState complete não provam hidratação React. Diagnóstico continua sem reiniciar serviço, limpar cache ou alterar configuração. Evidência: `/home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/11-fidelidade/t12-jornada-vitrine-hidratacao-pendente.jpg`. Não houve sessão autenticada, provider real nem migração no banco ativo.
- D5 rodada02 interrompeu antes da execução porque reconhecedor exigia alias sr e o plano usa sr0. Histórico preservado. Root liberou correção baseada no alias real de RelationName, com provas puras positivas/negativas antes de uma rodada mínima; critérios de correlação/tenant e equivalência permanecem obrigatórios.

- T11 authority/registry aceitos isoladamente:36/36unitários+14contraprovas independentes,lint e5hashes. Persistência humana liberada na allowlist0250/store/authority-human, sem IAapplyRPC, promoção, rota/UI ou bancoativo; configuração de capacidade explícita semdefault.
- T07 D5 revisado:61/61hashes,9/9unitários, uma captura do bloco candidato1197,445ms/4200observações; igualdadefresh e5bordas. Aceite restrito permite preparar migration futura, nãoSLA/capturacompleta/250k. T11 mantém ownershipSQL atéfreeze.
- T12 descoberta pública avançou: localhost3020 hidratou4nós, seleçãoA120, paginação2itens preservando cockpit e estadoexpirado ocultaresultado. Origem127bloqueava canaldebugNext; nenhuma configuração foi alterada. Prova e limitações da fixture documentadas em T12-T13-PROVA.md; autenticação/backendativo continuam pendentes.

- T11 persistência candidata: cinco tabelas privadas, operações server-issued recuperáveis, grants explícitos, CAS/recibos e leitura humana sem issuerT09. Unitários42/42/lint peloexecutor; PostgreSQL ainda pendente. Contrato store298ddc6221c1b6ee1ca2fdb2fa866ecd61d52d6e691129b9f65a094b3968c22e libera preparação disjuntaHTTP e componentesUI; não implica aplicação efetiva daIA.
- 0251 candidata44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9 substitui somente blocoobservações de capture_inputs_v1; rootconferiu hash e liberou apêndicebaseline/MANIFEST apósfreeze0250. Handoffsequencial mantém umwriterSQL porvez. Harness0250/typegen precedem medição0251; nenhum banco ativo.
- Helper awaitAnalyticsOperation extraído mecanicamente para operation-wait.ts, com reexport no canalT09;40/40focais peloexecutorLuna, revisão limpaSol emandamento. Motivo: CRUDhumano reutiliza espera cancelável sem importar provider/canal. Nenhum timeoutnovo nohelper.

- Extração do helper de espera aceita pelo root após revisão Sol:40/40focais,sondasindependentes/mutante e quatrohashespré/pós. Reconstrução emmemória do canalpréextração reproduziu hash62608cd88058e2e1737df2c6b8bcc29d9564c5cc5f757663a9655319970e19a2, certificando movimentação literal. ReexportpreservaAPI; cancelamentológico não é cancelamentofísico.
- HandoffSQL0251 concluído: baseline77a1d28b863cbb2cf66d00d114bef5a36175844886c04ad2ca449c2d08fbe675 e MANIFEST0267a00e2c04b68e4af81726246a2958c56cda138fe6b9ab9aa53bb8d36ed83b preservaram prefixo0250. SlotMEDIDOS concedido ao executorT11 para INSTALL/UPDATE/invariant/typegenoficial; medição0251 aguarda.

- T11 HTTP aceito após revisorAstra low:13/13unitários+15contraprovas independentes,lint e7hashespreservados. Origin canônico obrigatório emtodosPOST, body65536bytes/deadline60s/abort, freshHuman antesdaresposta e semretrydemutação. Não prova Auth real oucancelamentofísico. ClienteHTTP emfatiasolmedium separado dehook/UIAstra low.
- T11 persistência humana congelada:43unitários peloexecutor, INSTALL/UPDATE e11/11PGfinal; migration02503160bf0acf775d82f4836830ab8dbb6083507c2f6ffac309f9321ac1517df5d8. RevisorAstra mediumlimpo recebeu12hashes e slotPG apósT07; ainda nãoaceite finalSQL.
- 0251 função real passou4/4PGexecutor:oldcapturacompleta2159ms/fresh647ms, replay787ms e nextpage1207ms, documento4,956MB. Metas2s/1s ainda nãoatingidasdemaneirademonstrada; freeze3964bb629543fecef21ce096aee6eb01817c8f27e9c82f498ba3b3f4af635d58 encaminhadoàrevisão. Root solicitou desenhorestrito paraeliminarvalidaçõeshashredundantes semremovervalidade/locks/checksdefim. Semnovaotimizaçãoimplementada.
- Integração futuraUI passaráorg+actorvindosdoservidor: namespace somenteorg atual não é suficiente para preservarestado pessoal após trocadecontana mesmaorg. Backendjáautorizaator; resetdeUI édefesadeapresentação/composiçãocomplementar e terácontraprovaespecífica.

### Aceites incrementais — persistência humana e captura

A revisão independente de 0250 reproduziu INSTALL/UPDATE, 13 invariantes e uma contraprova adicional: números/booleanos não substituem strings de contrato, inclusive UUIDs numéricos. O ataque antigo não deixa pendências; a string válida `123` permite criação e readback. Store humano aceito; aplicação IA continua ausente. Container e volume próprios foram identificados antes do teardown e comprovados ausentes.

0251 teve INSTALL/UPDATE e três gates funcionais reproduzidos independentemente, com o benchmark opt-in desabilitado. [Evidência e hashes](artifacts/t07/reviewer-0251-functional-20261003T015944Z.json). Não constitui prova de p95 ou escala. O baseline mudou legitimamente pela correção 0250; o sufixo 0251 permaneceu exato.

O cliente T11 e a UI pura não estão aceitos: revisão encontrou alteração de UUIDs da query, cancelamento incompleto de stream, perda de barreira de salvamento incerto ao trocar adapter, identidade local dependente da ordem de propriedades e resposta de listagem anterior à exclusão. Correções e regressões seguem antes do wiring.

### Reconciliação TypeScript após A

O typecheck global da fatia A terminou com diagnósticos em testes fora da allowlist física: teste de visões salvas, teste Kanban e teste da captura 0251. Não foi declarado verde global. O owner UI recebeu o primeiro; Kanban permanece fora desta frente. Root capturou `first.items[0]` em variável local antes do callback assíncrono no teste da captura, preservando a checagem de presença e a mesma chamada. Novo SHA-256 desse teste: `0a87d665b081421e3550ecbb736f9197318100b51130385122b2ea11a34dc8a4`. O freeze histórico 0251 permanece como evidência anterior; esta alteração de narrowing aguarda a conferência TypeScript integrada, sem alegar novo teste PostgreSQL.

### Aceites incrementais — cliente, UI pura e proposta IA

Cliente T11: os dois P2 foram corrigidos; revisão independente reproduziu 13 testes e duas contraprovas, preservando conteúdo da query e cancelando stream inválido. UI pura: três P2 corrigidos, com 32 testes e oito contraprovas independentes, incluindo troca de adapter durante issue/commit e leituras concorrentes à exclusão. Traduções: 67 frases conferidas, 63 novas e quatro existentes, sem duplicação ou divergência de placeholders. Integração à página segue em execução e exige revisão própria.

Serviço preparatório de proposta IA aceito em revisão independente com 32 testes e dez contraprovas. Usa autoridade revalidada, preview e readback através de dependências confiáveis simuladas; não prova analytics/DB real. Retorna aplicação e promoção indisponíveis. Issuer T09, versão histórica persistida e aplicação atômica continuam pendentes.

### Aceite funcional independente de 0252

Revisão A reproduziu oito unitários e INSTALL/UPDATE com 25 invariantes PostgreSQL; 20 hashes do candidato/dependências e prefixo do baseline preservados. Gates finais retornam booleano e não fornecem fatos, reads continuam validando conteúdo integral e helper interno recusa worker. Contagens instrumentadas por paginação: primeira 3, intermediária 4, última 3, página única 2; leitura de run/contexto 1, gates 0. Não são medidas de latência. Fixture/containers próprios foram removidos com ausência individual comprovada. O próximo gate T07 é medir novamente 500 entradas antes de autorizar crescimento para 1.000.

### Reconciliação integrada — 500/1.000, UI humana e fixture

TypeScript completo passou (exit 0): `TEST_LOAD_LOCAL_ENV=false pnpm exec tsc --noEmit -p tsconfig.typecheck.json --incremental false --pretty false`. Isso também confere o narrowing incremental no teste 0251; não substitui reexecução PostgreSQL.

T11 integração humana aceita após revisão independente: 104 testes em nove suites e seis contraprovas, lint e 13 hashes preservados. Identidade inclui organização e ator, definição carregada conserva precisão e filtros, respostas atrasadas são invalidadas e incerteza de mutação sobrevive à troca de adapter. Ver T11-INTEGRACAO-UI.md. Não há prova autenticada no banco ativo.

Extensão de capacidade da fixture aceita: 21 unitários, três contraprovas independentes e INSTALL/UPDATE com dez invariantes PostgreSQL reproduzidos pelo revisor. Limites explícitos e opcionais (4 visões, 8 operações e 8 reservas pendentes) pertencem exclusivamente à fixture; não são defaults de negócio. Nenhuma ativação no banco existente. Ver T12-T13-PROVA.md.

T07: a rodada progressiva de 500 passou nos três cenários. Em 1.000, a cadeia longa preservou a semântica, mas falhou nos gates temporais: criação 3.048,60 ms, evidência 1.403,59 ms, cursor 1.780,55 ms e fatos 1.389,59 ms. Não houve aumento posterior de volume. Congelamentos: artifacts/t07/progressive-0252-500-freeze.json e artifacts/t07/progressive-0252-1000-freeze.json. Não são p95 nem prova de 250 mil eventos. D6 liberado após conclusão do TypeScript para localizar custos internos, exclusivamente na cadeia de 1.000, sem mudança de engine, TTL ou estatísticas manuais.

Contrato de aplicação IA permanece em revisão: recuperação por chamada durável e distinção fresh/replay foram fechadas como desenho. Revisor encontrou assinatura sem a sessão emissora requerida pelo recibo; correção documental foi devolvida ao executor. Store/RPC de aplicação ainda não implementados, manifesto de promoção continua ausente.

- Recheck independente fechou o P2 de sessão no desenho T11: primeira emissão persiste sessão canônica, replay conserva origem e valida sessão atual separadamente. Hash do contrato `0d3abc508dc192b78face10e2e6a3c283955e0ede6a17358900e73f48e416780`; documento `0e2dced5cb41b526c89a6f353a8f9568c2dab904ab8984fd6743b47ccd7b235e`. Aceite restrito ao desenho, sem implementação SQL/apply ou promoção.

### D6 aceito e próximos lotes delimitados

Revisor limpo Astra medium conferiu 44 hashes de arquivos e 38 fontes pré/pós, rederivou os 20 planos e aceitou D6 somente como diagnóstico. Freeze `43e365aeeb9e1904f7084bdd3238eb77363143699e5a5eabf5ddc5dd7fbc7052`. Scans repetidos estão demonstrados; tempos internos inclusivos não atribuem custo exclusivo nem provam SLA. Root conferiu estado, stop_reason, planos e recibo de limpeza. D7 foi liberado apenas para preparação test-only do sucessor de âncora, preservando demais CTEs e precisão temporal. Não há alteração de motor/representação autorizada por esse diagnóstico.

T11 lote A liberado sequencialmente após D6: emissão durável de chamada T09, recuperação e leitura de versão histórica, sem aplicação IA ou promoção. Slot SQL/PG exclusivo do executor; D7 não mede em paralelo. Lote B de aplicação atômica depende de revisão independente do lote A.

### Dependência operacional externa — incidente da frente visual

A sessão de identidade visual informou execução inadvertida de seeds durante coleta ampla de testes. Registro proprietário: /home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/13-correcao-fidelidade/INCIDENTE-VALIDACAO.md. O relato menciona efeitos em dados sintéticos e system_version/system_update_runs; destinos e alcance efetivo não foram confirmados por readback. Esta frente não consultou nem alterou o banco ativo para apurar/reverter o incidente, e não reutilizará credenciais ou fixtures daquela execução. T13 precisa reconciliar essa dependência com o responsável antes de qualquer prova operacional. Implementação e provas do harness isolado continuam; nenhuma alegação de banco ativo íntegro ou entrega operacional concluída.

- Reconciliação i18n após alterações da frente visual: root executou apenas `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/i18n-espanhol-cobre-a-tela.test.ts --reporter=dot`; cinco testes passaram (exit 0). Supera o resultado global anterior de 3/5, sem afirmar prova de idioma no navegador. Arquivo de teste inspecionado antes da execução; nenhuma coleta ampla ou seed executados por este comando.

### Fronteiras reabertas pela revisão forense

T11: emissão individual por slot não basta para impedir que um retry de turno não finalizado acrescente novos slots após uma alteração já persistida. Lote A ainda não foi executado em PG. Root determinou fechar antes o contrato de tentativa durável: pergunta protegida vinculada à primeira tentativa, continuação interna disponível uma única vez e recuperação posterior sem novas emissões. SQL/wiring/apply não recebem aceite pelo contrato anterior desta fronteira.

T13: inventário Luna e revisão independente Sol confirmaram que não existe CLI/bootstrap operacional; há bibliotecas injetáveis. A declaração `isolated:true` não distingue harness exclusivo de tenant sintético em banco local compartilhado. Preparação de contrato explícito foi liberada, sem operação: destino de harness com canais simulados versus destino compartilhado dependente de exceção humana específica. URLs locais e referência textual à aprovação não constituem autorização nem prova de isolamento. Também será corrigida a afirmação de que verifyProvisioned lê fontes FP: essa verificação antecede a ingestão; readback posterior permanece necessário.

- Tentativa posterior de retomar discovery na aba própria foi bloqueada pela política de URL do Browser Use: a aba estava em página de erro `data:text/html` com referência a localhost3020. Não houve nova prova visual nem contorno por outro mecanismo. Inspeção somente de listener mostrou serviço na porta3020 com PID154490, diferente do snapshot histórico; isso não prova saúde/autenticação. Nenhum processo foi iniciado, parado ou reiniciado por esta tentativa. Provas visuais anteriores permanecem históricas.

- Contrato de tentativa T11 aceito após correção P2: recuperação tipa ausência por contexto/turno, sem capacidade; persiste somente digest da pergunta e elimina attempts/calls na fase de expiração de conteúdo. Revisor reproduziu 74 testes e três contraprovas. Root liberou implementação do delta na migration0253 ainda não aplicada, mantendo revisão SQL/concorrência separada. Prefixo0252 foi conferido pelo root por SHA-256; presença do novo bloco não prova que o baseline parcial seja instalável.
- D7 revisão estática encontrou três P2: rescan por Materialize não detectado, late prefix ainda dentro da coorte e comparação/paginação incompletas. Executor corrigiu e congelou `artifacts/t07/d7-recheck-preparation-freeze.json` (`f2d5aa88ad268983a96120b295f2f8341800e9f855626fcd4c37d76201325024`); recheck em andamento, nenhuma prova PostgreSQL D7 executada.
- Destino explícito T13 passou inicialmente 28 unitários, mas contraprova independente revelou mutação dos parâmetros pela referência entregue ao callback. Correção adiciona cópia defensiva e snapshot antes de await; 30 testes relatados pelo executor, recheck independente pendente. Não confundir esse preparo com autorização de ambiente compartilhado ou bootstrap operacional.

- Rechecks independentes encerrados: D7 preparação apta a PG (11 unitários, lint, quatro hashes; limite de finalização idempotente explícito). T13 destino explícito aceito no recorte puro (30 unitários, seis hashes e contraprova do callback preservando janela60000). Ambos aguardam baseline0253 instalável e slot isolado; nenhum desses aceites aprova performance ou operação no Supabase compartilhado.

### Integração M3 seguinte — contexto pessoal explícito

Mapeamento de wiring confirmou que o callback atual de abertura entrega apenas definição; a conversa não conhece a identidade da visão. Próxima fatia preservará referência de objeto/revisão selecionada e exibirá esse contexto, relendo ownership no servidor. Seleção não é grant. O caminho inicial conserva abrir → executar análise explicitamente → conversar; não cria conversa sem run por inferência. Nova consulta/configuração deve abandonar o alvo de edição explicitamente; simples seleção não grava alterações.

Antes de wiring/apply, vincular pergunta e alvo duravelmente à tentativa, impedindo retry da mesma pergunta com outro objeto. Não foi incluído implicitamente no aceite do lote A. Propostas/diffs/recibos precisam de projeção browser-safe e recuperação independente do TTL conversacional, sem enviar sessão, grants internos ou manifesto ao modelo/browser. Turns v1 e números materializados permanecem compatíveis. Esses itens são contratos de integração pendentes, não funcionalidade já entregue.

### D7 encerrado como experimento rejeitado; D8 em preparação

Revisão independente recontou 240 comparações iguais, 19 hashes de arquivos e 13 fontes pré/pós estáveis. Candidato D7 reexamina successor_links com 48 linhas × 1.152 loops dentro da recursão; gate false e exit1 preservados. Freeze `fc4a02367de25a8cd09b40ad14b0bf2b08bc8ff2acbb16075bbadd0d89862bf4`. Cleanup individual está documentado. Original possui plano estimado apenas; não alegar regressão temporal pareada. D7 não entrou no motor nem foi escalado.

D8 liberado somente para preparação test-only: função PL/pgSQL de passagem única por arrays estreitos ordenados, preservando partições, cardinalidade, microssegundos, prefixo e regra de deadline. Sem nova extensão, migration ou alteração de motor. Gates devem contar visitas/chamadas/saídas e incluir custo de construir arrays, ordenar e materializar; mera troca de alias não elimina o problema. Banco continua reservado à revisão independente T11-A.

T11-A executor concluiu INSTALL/UPDATE e 16 invariantes, incluindo typegen oficial. Baseline `b0efb217210785342e7c891a8e4ea84d74790c641ca013b3e25c0726eba3c99d`, migration0253 `82016201c59a68cf0a96571db3ed2686d373e0ecec749847af492bc6dac3c9a8`. Revisão SQL independente em execução, sem aceite antecipado de runtime/apply. Container/volume da rodada efetiva foram capturados e removidos; a tentativa anterior exit127 mantém limitação documental do volume, com auditoria posterior somente de metadados por exclusão.


### Continuação — aceite SQL0253 e repetição válida da fixture

- T11 lote A: revisão independente aceitou INSTALL/UPDATE, 38 testes proprietários (duas gerações de tipos ignoradas intencionalmente) e quatro probes independentes. Primeira tentativa de probe tinha expectativa Unicode incorreta; somente o probe foi corrigido e repetido. Migration0253 `82016201c59a68cf0a96571db3ed2686d373e0ecec749847af492bc6dac3c9a8`; baseline `b0efb217210785342e7c891a8e4ea84d74790c641ca013b3e25c0726eba3c99d`. Histórico/continuação não equivalem a aplicação IA integrada; manifesto continua ausente. Paridade de trim NBSP entre SQL e Zod fica explicitamente na fronteira do adapter futuro.
- T12/T13: a primeira rodada de PG foi invalidada pelo guard de árvore, embora os dez casos tenham passado. A repetição com toda a árvore de invariantes congelada terminou exit0, INSTALL/UPDATE e 10/10, preservando baseline e seis hashes do candidato. Container `deskcomm-test-db-1218721`, porta33083 e volume `d0f2034965b2ddec558f0574a9e53a7a017c62462d80427cc544dfedf3575af9` capturados e individualmente ausentes após teardown. Prova PG/Auth stub/REST SQL, não app/Auth vivos nem autorização de banco ativo.
- T07 D8: preparação congelada em `artifacts/t07/d8-preparation-freeze.json`, SHA `440a73f2ec3b244e65d76dd73f59f962ae9009bf4714937f0640db42d0a228d1`; revisor Astra medium limpo iniciado. Nenhum PG D8 liberado até aceite preparatório.
- T11 B: direção técnica aceita para fatia de contratos puros: seleção explícita objeto/revisão vinculada à tentativa, proposta somente leitura e ferramenta de alteração explicitamente mutante na mesma chamada fresh; artefatos seguros separados de turnsV1 e histórico pessoal sob ownership atual. Nenhuma seleção concede grant. Implementação inicial limitada a contratos/testes/documento, sem SQL B, HTTP ou runtime.

- Root: `TEST_LOAD_LOCAL_ENV=false pnpm exec tsc --noEmit -p tsconfig.typecheck.json --incremental false --pretty false` terminou exit0 sem diagnósticos após SQL0253 e alvo explícito T13. Novos contratos B e correção instrumental D8 ainda posteriores a essa prova.
- Revisão D8 preparatória reproduziu 4/4 puros e lint; P2 aceito: custo de construir arrays/ordenar/materializar não estava integralmente preservado no artefato sanitizado. Executor ajusta instrumentação e readbacks ACL antes da primeira execução PG. Não contar aprovação dos quatro testes como aceite do experimento.

- D8 recheck preparatório aceito: freeze `artifacts/t07/d8-recheck-preparation-freeze.json` SHA `70c80ccffd4387a8de43bb3b72301c54f9d6585fc2ce89468c446ef10a3165df`; 4/4 puros e lint reproduzidos, seis hashes preservados. Revisor recebeu slot exclusivo para PG24→48 com toda árvore de invariantes congelada. Nenhuma promoção do motor.
- T11B: root definiu `no_change` para definição estruturalmente idêntica, sem nova revisão, quota ou recibo committed; proposta pode ter diff vazio. Contratos puros em revisão; canal futuro deve correlacionar artefatos por estado server-owned de contexto/turno/chamada/slot/owner/seleção.
- T07 C1: liberada preparação experimental restrita a helpers novos em tests/fixtures e packet proprietário `T07-COMPONENTES-EXPERIMENTO.md`. Fonte relacional equivalente, componentes/membros, hash experimental versionado e oracle EXCEPT ALL; sem migration, branch de produção ou validação parcial. Toda criação/edição de invariant aguarda devolução do slot D8. Alternativa B de materializar projeções por run ainda não liberada; não misturar fatores antes de medir.

- D8 PG independente aceito no escopo pequeno: INSTALL/UPDATE, invariant1/1, 244 pares integrais iguais; N24/48 visitas24/48, uma chamada/partição, episódios12/24, ordered loops1; 309 hashes íntegros e sem novos arquivos congelados. Relatório `artifacts/t07/d8-independent-pg-review-01.json` SHA `2dc244d43bffeac9cc92ce4b2647041d606995a5eed7a163586c8d6fc3887409`. Teardown container/volume individual comprovado. Dois scans downstream de selected continuam12×24→24×48: não chamar consulta completa de linear nem declarar SLA. Próxima medição chain1000 test-only em preparação, sem promover lib/migration.
- T11B contratos puros com no_change aceitos: revisor reproduziu31/31 +5 contraprovas e lint; probe removido. PacketSHA `65b9546c4730a73ae3f8755b61aeecb0a0bb5af437a863d66af17d1a18e272a6`; artifactSHA `800afb24c3c2b1154e51018e97134737f7e7636962fa8d804d887a05aacf8553`; testeSHA `d1541a9284a3f345aa22f67681392138cfda291927c99e85a7cd59d3a3bdef7b`. SQL B ainda em desenho; não há aplicação IA integrada.
- T13: liberada implementação preparatória de bootstrap privado e CLI dry-run, com factory admin canônica extraída sem leitura de ambiente no import. Apply depende de capability confiável do coordenador correspondente à futura aprovação humana; metadados, hashes e argumentos não concedem autoridade. Sem operação real, auto-migration ou autorização adicional. Revisor limpo será exigido.

- D8 chain1000: rodada controlada terminou exit1 por latência, com semântica (243 episódios/0 alcançados, replay/evidence/facts) e recursos aprovados. Create2386,62ms; evidence1037,54ms; cursor1071,80ms; facts1252,04ms. 310 hashes preservados, zero novos paths congelados; container/volume ausentes após teardown. Não é medição pareada de ganho causal nem p95. Preparação D9 test-only autorizada para associação temporal N+K, eliminando os dois scans selected multiplicativos; preserva D8 histórico, exige novo revisor limpo e PG pequeno antes de crescer.
- Lote T11B0254 liberado para implementação após confirmação de ordem de locks facts→runs→conversation→capacity→coordenação/grants/view/op. Identidade da transação derivada do PG, sem flag caller; gate de quota verifica consumo já incrementado e limite inclusivo. Prefixo baseline0253 deve permanecer byte a byte. Manifesto privado nasce vazio; aplicação ainda não habilitada. PG/typegen suspensos até revisão preparatória e slot.

- Relatório final D8 chain1000: `artifacts/t07/d8-performance-independent-review-01.json`, SHA `1f3531a32333aaae188d9c0ecc24e5f4817f52e0ccb64abf1015238ee1f44300`; medições `artifacts/t07/d8-performance-2026-10-03T04-00-56-674Z-1595192.json`. Captura1315,65ms/replay1141,26ms/documento9.906.285B. Guard final shell não foi alcançado devido ao exit1 de latência; conferência independente de310hashes/paths passou. Não descrever essa rodada como guard shell aprovado.
- Sessão visual `01a0f970-29c5-75e2-b1e5-e12901b0a3b6` consultada por wait_threads: permanece idle, última resposta informa auditoria do banco aguardando usuário. Nenhuma autorização operacional nova nem resolução do incidente demonstrada.


### Correção da fronteira de ambiente do harness

A revisão limpa do bootstrap identificou P1: `TEST_LOAD_LOCAL_ENV=false` desativava somente o dotenv manual do setup; Vite ainda podia carregar `.env*` automaticamente. Root confirmou o caminho no código instalado do Vite, sem abrir arquivos de ambiente. As provas funcionais anteriores permanecem registradas, mas seus comandos não comprovam ausência de leitura de ambiente. Não foi determinada leitura efetiva, exposição de valores ou efeito em dados.

A primeira rodada combinada T11B/D9/C1 foi interrompida com exit143; INSTALL/UPDATE e dez casos B haviam passado, sem aceite da suíte. Guard final não alcançado; conferência independente de1561hashes, incluindo221invariants, permaneceu estável. Container `deskcomm-test-db-1879863` e volume `324544d1e121479fcfa2cedbf4db186207cc027e9d1dd950e5ccc003edf9677d` individualmente ausentes após cleanup. Evidência: `artifacts/t11/sql-b-combined-pg-01.json`, SHA `9a985e6f9b0c09bfcdeb5bdc16d72c92756790fad6d32c69ee11fc2abeea3354`; log SHA `b5d64979e057f18637e0a3bb0da7f5d19ab9450f35b97875b17163351d6f1c8f`.

Root adicionou `envDir:false` ao config DB e ao config unitário quando a flag no-local-env está explicitamente falsa; comportamento unitário comum permanece preservado. Novo `scripts/check-test-env-isolation.mjs` intercepta os acessos usados pelo loader antes de importar Vite, testa a recusa com caminho sintético inexistente e resolve as duas configurações reais exigindo zero tentativas protegidas. Primeira execução Node e ESLint passaram; revisão independente e repetição dos testes ainda pendentes. Este probe prova a fronteira conhecida do loader, não um sandbox genérico nem ausência de segredos herdados no processo. Nenhuma investigação de ambiente ativo foi feita para esclarecer a ocorrência histórica.


- Fronteira Vite revisada e aceita: zero tentativas `.env` no probe de configuração; bootstrap81/81 e quatro contraprovas independentes passaram. Packet T12/T13 recebeu retificação explícita das claims históricas. Root TypeScript global sem emissão/incremental terminou exit0 após0254/D9/C1/bootstrap; ainda anterior ao storeM3 seguinte.
- Rodada PG combinada02 válida: INSTALL/UPDATE +62passed/2skipped(typegen), seis suites e guard final. T11B21, A15, humano13, conversa10, C1dois, D9um.1563hashes íntegros; container `deskcomm-test-db-1990492` e volume `134107542e30af8fd7d8a58bf12824a425767950c3c4f53c955daeaa1ed1a6df` ausentes após teardown. Relatório `artifacts/t11/sql-b-combined-pg-02.json` SHA `f372d1d06ff10a73d1dfca23fc4b6a5ba07d4f6cdc2a4a51fb7beb7a1c99a884`, logSHA `aed698970f8e72d1c7912c75ea695fd5bc6b2bd4515f1df324d49d1f83c467fc`. SQLB aceito neste recorte; não implica runtime/apply. D9/C1 passam à revisão dos artefatos; latência não inferida dessa rodada.
- Próxima fatia T11 liberada: storeM3 privado com handles de tentativa/chamada, consumo antes de await, recuperação lookup-only, readback atômico e fonte de manifesto canônica ainda nula. Não alterar canal/UI/SQL nessa fatia. Página de pending IA não será simulada pelo canal humano0250: ausência de RPC específica deve produzir unavailable explícito, enquanto lookupA e histórico committed permanecem disponíveis sob autoridade atual.

- Revisões dos domínios após combinado02: D9 aceito pequeno,443pares semânticos e planosN24/48; stream36/72, scansfacts/selecteduma vez e consumidoresuma vez. Ainda há scans correlacionados fora da associação com288→1152linhas; não prova linearidade global. ArtefatoSHA `d63933484a4df188272f650c816e6318d2cd7ccf71644c1f74dddfad73a2e26e`. Preparação de medição D8+D9 chain1000 liberada separadamente, sem adoção.
- C1 aceito nos dois casos PG: equivalênciaEXCEPTALL/ordinais/hash/reusoTTL e fieldcatalog/integridade/expiraçãoforçada. Ambos emRR+rollback, portanto ainda sem prova de releitura apóscommit, concorrência, economia física ou ACLworker. Expansão C2 pequena autorizada antes de medir escala; histórico C1 preservado.
- Primeira integração UI M3 liberada em seis arquivos do workspace: preservarDTO da visão aberta e seleçãoid/revision correlacionada comorg/owner/config; limpar alvo quando contexto muda; apresentar nome/revisão. Contratos HTTP/conversa/envelopes não mudam nessa fatia, e seleção continua sem concedergrant.


### Execução sequencial após autorização de 2026-10-03

Owner: root, sem subagentes e sem paralelismo. Seguir a ordem1–41 apresentada ao proprietário; não abrir novos ramos de refinamento. Fechamento abaixo é do pacote indicado, com provas anteriores preservadas, sem execução repetida de testes. Não transforma testes isolados em prova operacional nem encerra T07/T08/T09/T10/T11/T12/T13 integralmente. Revisão desta retomada é própria; nenhuma revisão independente nova será alegada.

| Ordem | Pacote | Disposição | Evidência existente |
| --- | --- | --- | --- |
| 1 | T00 | Consolidado: documental | [T00-INVENTARIO.md](T00-INVENTARIO.md) |
| 2 | T01/fixture | Consolidado: contrato local | [CONTRATO-ANALITICO.md](CONTRATO-ANALITICO.md) |
| 3 | T02 | Consolidado: implementação local | [T02-FONTES.md](T02-FONTES.md) |
| 4 | T03 | Consolidado: implementação local | [T03-EPISODIOS.md](T03-EPISODIOS.md) |
| 5 | T04 | Consolidado: implementação local | [T04-RESULTADOS.md](T04-RESULTADOS.md) |
| 6 | T05-F | Consolidado: implementação local | [T05-FILTROS.md](T05-FILTROS.md) |
| 7 | T05-S | Consolidado: implementação local | [T05-PERSISTENCIA.md](T05-PERSISTENCIA.md) |
| 8 | T05/transações/cancelamento | Consolidado: implementação local | [T05-LIMITES-EXECUCAO.md](T05-LIMITES-EXECUCAO.md) |
| 9 | T06-Q/M/C | Consolidado: implementação local | [T06-API.md](T06-API.md) |
| 10 | T07-D1 | Consolidado: diagnóstico encerrado | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 11 | T07-D2 | Consolidado: diagnóstico encerrado | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 12 | T07-D3 | Consolidado: diagnóstico encerrado | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 13 | T07-D4 | Consolidado: experimento insuficiente encerrado | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 14 | T07-D5/0251 | Consolidado: correção local | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 15 | T07-A/0252 | Consolidado: correção local | [T07-VALIDACAO-INTEGRAL-A.md](T07-VALIDACAO-INTEGRAL-A.md) |
| 16 | T07-D6 | Consolidado: diagnóstico encerrado | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 17 | T07-D7 | Consolidado: experimento rejeitado encerrado | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 18 | T07-D8 | Consolidado: experimento encerrado, sem adoção | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 19 | T07-D9 pequeno | Consolidado: experimento pequeno encerrado | [T07-PERFORMANCE.md](T07-PERFORMANCE.md) |
| 20 | T07-C1 | Consolidado: prova histórica C1 encerrada; arquivos atuais C2 pendentes | [T07-COMPONENTES-EXPERIMENTO.md](T07-COMPONENTES-EXPERIMENTO.md) |
| 21 | T11 humano | Consolidado: implementação local | [T11-INTEGRACAO-UI.md](T11-INTEGRACAO-UI.md) |
| 22 | T11 proposta/contrato tentativa | Consolidado: fatias locais | [T11-VISOES-SALVAS.md](T11-VISOES-SALVAS.md) |
| 23 | T11-A/0253 | Consolidado: SQL local | [T11-VISOES-SALVAS.md](T11-VISOES-SALVAS.md) |
| 24 | T11-B/0254 | Consolidado: SQL/contratos locais | [T11-VISOES-SALVAS.md](T11-VISOES-SALVAS.md) |
| 25 | harness/no-env | Consolidado: correção local | [T12-T13-PROVA.md](T12-T13-PROVA.md) |
| 26 | T12/T13 preparo | Consolidado: bibliotecas preparatórias locais | [T12-T13-PROVA.md](T12-T13-PROVA.md) |

Conferidos SHA-256 de0246/0251/0253/0254/baseline e tipos0253; correspondem aos freezes anteriores. Referências documentais acima existem. Alterações interrompidas M3/UI/C2 continuam pendentes e não recebem aceite por estes registros. D1–D9/C1 não geram automaticamente novos experimentos. Próximo item27: typegen0254 oficial no harness descartável; banco ativo não autorizado nesta retomada genérica.

#### Itens27–28 — fechamento local sequencial

- 27: tipos0254 gerados pelo postgres-meta:v0.99.0 em cache, `--pull=never`, banco descartável do harness. Comparação AST preservou todos os objetos anteriores; teste exato passou (1 passado,15 intencionalmente excluídos). INSTALL/UPDATE passaram; container deskcomm-test-db-2576129 ausente após teardown. Nenhuma alteração no banco ativo.
- Compilação global após typegen: falhou exclusivamente em `m3-store.ts` interrompido (item33), principalmente narrowing de estados opcionais. Não atribuir compilação verde aos tipos ou à entrega inteira.
- 28: testes iniciais36/37; corrigida dependência desnecessária da seleção em executeQuery, mantendo callbacks de investigação estáveis; resets internos usam setter de estado após invalidar explicitamente. Nova execução do arquivo alterado:15/15. Os outros22 casos passaram na execução anterior. Lint do hook corrigido passou; os outros cinco arquivos não tiveram findings. Fechamento local, sem alegar navegador autenticado ou dispatcher M3 conectado.

- 29: envelope correlacionado M3 testado:15/15 e lint verde. Cobertos contexto/turno/chamada/slots, lacunas válidas, seleção exata e nullable, recibo antes/depois, injeção de autoridade e orçamento UTF8. Parsing não autentica nem habilita aplicação; conexão ao runtime continua item38.

- 30: medição única D8+D9 chain1000 concluída, candidato rejeitado pelo gate de latência; sem adoção ou novas rodadas. Criação2164,73ms>2000; cursor1083,71ms>1000; fatos1023,55ms>1000. Primeira evidência897,81ms; replay901,08ms. Semântica do caso passou; não é equivalência ampla/p95/250k. Fontes e funções de produção inalteradas. INSTALL/UPDATE passaram; container deskcomm-test-db-2637246 removido. Artefato:[d9-performance-2026-10-03T05-37-20-117Z-2640040.json](artifacts/t07/d9-performance-2026-10-03T05-37-20-117Z-2640040.json), SHA256 f587765fb38c5d360d8da6c023f9a06d415de37799f71d5e430757ec4d46b65b. Pacote de medição encerrado; T07 de escala continua aberto.

- 31/32: pendentes de dependência operacional, sem execução autenticada nesta retomada. Schema0246+ e conta sintética do item37 requerem autorização específica; também havia erro de compilação do store33. Avaliados na ordem, não encerrados por teste de componente.
- 33: store M3 concluído como biblioteca local:30 testes focalizados passaram, lint verde,2 integrações PG passaram (21 casos antigos intencionalmente fora do filtro). Corrigido narrowing de falhas, sem mudar schema. Geração de tipos0254 compatível; typecheck global passou após corrigir tipagem dos novos mocks/handles. Handles privados, no_change sem quota, manifesto canônico indisponível, prévia real+CAS/grant/recibo comprovados somente com fonte sintética confiável no harness. Histórico continua legível após expiração/revogação; não habilita runtime de IA. Container deskcomm-test-db-2698119 removido pelo harness.

- 34: pacote C2 finito encerrado localmente,5/5 PG (C1+C2) e lint verde; fontes estáveis. Oracle298 e394 membros iguais ao V1;297 componentes compartilhados,395 linhas físicas para692 memberships, sem chamar isso de benchmark de escala. Conflito40001 e expiração natural5000ms passaram. Artefato:[c2-components-2026-10-03T05-50-54-231Z.json](artifacts/t07/c2-components-2026-10-03T05-50-54-231Z.json), SHA25695a27d8acc5b33a6b377ee54821f4a2521a701dffeb7802e5f31bd142685a5f6. Container deskcomm-test-db-2732574 removido pelo harness. Não adotado em produção.
- 35: pendente de autenticação/ativação e escopo de provedor real; nenhum provider chamado.
- 36: promoção pages_to_form bloqueada pelo gate de escala T07 e prova browser T08, não promovida apesar da prévia determinística existente.
- 37: escopo de ativação atualizado no T12-T13-PROVA.md para0246–0254 e fixture existente; bootstrap43/43. Catálogo ativo conferido somente por metadados, nenhuma função agrelli_journey instalada. Não aplicado delta nem criada conta; aguarda autorização específica.
- 38/39: integração da IA e fechamento T11 permanecem pendentes; bibliotecas33/envelope29 não provam dispatcher, canal HTTP, UI correlacionada ou conversa com provider.
- 40: reconciliação final pendente das entregas anteriores; não alegar checks globais de runtime.
- 41: escala T07 aberta; candidato D8+D9 reprovado e C2 validado apenas com24 chegadas. Nenhum ciclo de otimização ou novo experimento iniciado automaticamente.

#### Conciliação raiz dos itens38–41 (2026-10-03)

Revisão forense sequencial do root, sem delegação, paralelismo, execução de provider
ou alteração de banco. Caminhos inspecionados diretamente: `analytics-turn.ts`,
`analytics-channel.ts`, `analytics-channel-contract.ts`,
`analytics-conversation-store.ts`, `authority.ts`, `m3-store.ts`, a rota HTTP da
conversa, `analytics-conversation.ts`, `AnalyticsWorkspace.tsx` e as decisões T11
em `T11-VISOES-SALVAS.md`.

- **38 — NÃO CONCLUÍDO; integração M3 ausente no runtime.** O core e o bridge
  efetivos ainda aceitam apenas `analytics_execute`, `analytics_read_run` e
  `analytics_evidence`; a requisição `ask` não contém a seleção id/revisão que a UI
  mantém; a factory de produção não cria Authority/Store M3; e não há storage
  independente do envelope correlacionado na cadeia da conversa. A especificação
  mantém esses artefatos fora de turnsV1, então estender turnsV1 não é a solução.
  O store M3 e os contratos isolados não substituem essas ligações. Não habilitar
  `saved_view_change` por texto livre nem enviar artefato M3 sem a correlação
  server-owned especificada em T11. Exige implementação core→channel→HTTP→UI e
  recuperação/readback alinhados ao contrato externo M3; nenhuma foi reivindicada
  nesta retomada.
- **39 — NÃO CONCLUÍDO; depende do item38.** Ainda não há fluxo ponta a ponta
  autenticado que exiba propostas, alterações committed ou histórico M3 dentro
  da conversa. Componentes de visões salvas e conversa funcionam como caminhos
  separados. Sem browser autenticado autorizado, não alegar fechamento visual ou
  de interação com o modelo.
- **40 — CONCLUÍDO como reconciliação documental/forense desta retomada.** Itens
  27–34 têm os resultados locais e limites registrados acima; 35 aguarda prova
  provider/auth; 36 continua bloqueado pelo gate de escala e navegador; 37 aguarda
  a autorização operacional específica já solicitada. Nenhuma prova estática foi
  promovida a prova de runtime, browser ou produção. Este item não fecha trabalho
  de produto pendente.
- **41 — ENCERRADO como avaliação do pacote atual, com resultado ABERTO/REPROVADO
  para escala.** A única medição D8+D9 foi reprovada nos limites de latência já
  registrados; C2 é prova funcional pequena, não benchmark. Não executar outra
  rodada, otimização ou ciclo de refinamento nesta sequência. A capacidade de
  escala continua não demonstrada.

Assim, os itens desta retomada foram revisados em ordem até o41, mas T11 ponta a
ponta e escala não estão concluídos. A autorização específica registrada no packet
T12/T13 é a condição operacional para avançar31/32/37; ela não habilita provider
externo nem remove, por si só, os bloqueios de implementação38/39 ou de escala41.

Registro de execução da etapa anterior: [sequential-closure-2026-10-03T05-56-15Z.json](artifacts/sequential-closure-2026-10-03T05-56-15Z.json). O resumo de typecheck/lint e de containers refere-se àquela etapa, não à conciliação acima. Nenhum subagente/commit/push/fixture ativa/provider/instalação foi criado nesta retomada.

#### Continuação dos itens 38–41, após a conciliação forense (2026-10-03)

O diagnóstico acima era um retrato do código antes desta continuação; ele não é
mais o estado atual do item 38. A execução permaneceu sequencial, no root, sem
subagentes, instalação, importação ou alteração do banco ativo.

- **38 — implementado localmente, prova operacional pendente.** Seleção M3 via
  `ask`; autoridade T09 + visão owner-only + run; claim antes do provider; cinco
  ferramentas com slots SQL; execução de proposta/change via handles privados;
  envelope correlacionado por readback; cards de artefatos confiáveis. Replay
  M3 concluído retorna `conversation_conflict` sem inicializar M3 ou reaplicar
  mudança. Fonte de manifesto canônica
  ainda retorna `null`, então alteração efetiva não foi promovida.
- **39 — caminho local de UI/histórico implementado; não fechado em runtime.**
  Visão pessoal aberta pode solicitar a página `committed` M3 pela rota existente
  de saved views, sem carregar automaticamente ou expor pending. A conversa
  apresenta o artefato transitório do turno novo. Falta provar browser
  autenticado com 0246–0254 no Supabase local autorizado e provider real; não
  declarar conclusão ponta a ponta antes disso.
- **40 — reconciliação anterior preservada.** A lacuna de wiring 38 apontada no
  retrato forense foi corrigida no código; os gates 31/32/35/36/37/39 continuam
  explícitos, sem transformar teste sintético em prova ativa.
- **41 — escala continua aberta.** Nenhum novo ciclo D8/D9/C2 foi iniciado nesta
  continuação. A medição chain1000 reprovada e a prova C2 pequena mantêm seus
  resultados e seus limites anteriores.

Detalhes da fronteira T11 e da recuperação em [T11-VISOES-SALVAS.md](T11-VISOES-SALVAS.md).
Validação desta continuação: guard `TEST_LOAD_LOCAL_ENV=false` confirmou
`envDir:false` e zero tentativas de abrir arquivos protegidos nas duas configs;
oito suítes focadas, 134/134 testes, typecheck e ESLint focal passaram. Nenhum
provider real, banco ativo ou navegador autenticado foi exercitado.

## Evidência focal da retomada J046/J001/J004–J006 — 2026-10-03

Sem agentes, mensagens entre sessões, testes repetidos, acesso a env, payload protegido ou banco nesta rodada. J005 teve somente o escopo documental explicitamente ampliado para a matriz antes da escrita; não autorizou mudança de implementação.

- J046: artefato D9 SHA256 `f587765fb38c5d360d8da6c023f9a06d415de37799f71d5e430757ec4d46b65b`; C2 `95a27d8acc5b33a6b377ee54821f4a2521a701dffeb7802e5f31bd142685a5f6`, iguais aos registros históricos. D9 state=finished, p95_or_250k_proven=false, production_functions_unchanged=true. Criação 2164,73 ms, cursor 1083,71 ms e fatos 1023,55 ms reprovam as metas antigas; diagnóstico encerrado sem adotar candidato ou medir novamente.
- J001: ss confirmou listener3020 next-server PID2257178; readlink `/proc/2257178/cwd` confirmou o CRM. Listener54322 existe, mas isso não prova destino do pool. `getRequestPool` depende de SUPABASE_DB_URL; valor não foi lido. Necessidade: acesso pontual autorizado a essa configuração/destino e readback de conexão, sem imprimir segredo. J002/J003 conservam bloqueio dependente.
- J004: manifesto sanitizado existente contém quatro referências e hashes, 13 representações e 11 eventos; sem verificação nova dos corpos. O catálogo possui status inicial de proposta e reconciliação posterior implementada; nenhum dos dois foi tratado como prova de runtime ativo.
- J005: script Python leu somente catálogo sanitizado, TS e SQL; confrontou 226 paths por api/path com dimensão/campo/source_paths do field_catalog e verificou zero faltantes. Matriz com destino físico e transformação publicada, sem criar tabela ou importar dados.
- J006: leitura de emit/walk/absent no extrator confirma os estados distintos e pending para desconhecidos. Prova estática do tratamento, sem afirmar execução de todas as variantes.
- Lacuna concreta: explorer técnico360 e filtros do motor analítico são contratos diferentes; o motor do funil aceita cinco campos, não todas as dimensões preservadas. Falta de filtro não equivale a perda do corpo privado. J014 detalha operadores; correções futuras precisam de problema/campo/operador delimitados.

## Continuação focal J007/J008/J009/J014/J015 — 2026-10-03

- J007: `ingest.ts:166–167` captura recibo antes de derive/parse. `reprocessFingerprint360` carrega o mesmo artefato, registra outro recibo e deriva com arrivals=[]; não cria nova chegada por reprocessamento FPJS. Testes de replay/rollback/isolation existentes localizados em ingest.test.ts e no pipeline PG; não executados outra vez. Esse replay reprocessa FPJS: não comprova recuperação de contexto CP perdido fora do artefato. Hashes atuais das fontes abaixo vinculam a inspeção, não certificam resultados históricos de testes.
- J008: interface Fingerprint360Arrival exige occurrenceId, occurredAt e cp_explicit_arrival. Código defaulta arrivals para []; teste `publishes explicit occurrences while provider event alone has zero arrivals` cobre zero chegadas do evento sozinho e duas ocorrências explícitas. Não inferir visitante humano nem submissão.
- J009: allowlist atual contém /, /aplicacao-vsl-v2, /aplicacao-vsl-v3, /aplicacao-form-v2, /inscrever-wh-td-v1 e /checkout-wh. Isso é fronteira técnica do ingress, não cadastro validado do CP atual. Site, binding confiável, domínio de relógio, versões e configuração da organização alvo ainda precisam de reconciliação; não reutilizar fixture como configuração real.
- J014: limites atuais são 32 páginas, 12 grupos, 8 predicados por grupo e 100 itens por página de evidência. Escopos entry, target e episode_any; correlação same_arrival_snapshot. Operators state sobre os cinco campos; eq para device.device (iphone/ipad/android/desktop), signal.bot (vocabulário declarado), signal.vpn (boolean), identity.confidence.score (0..1) e campaign.reference (digest + key_version + provenance client_declared). gte/lte somente para confidence.score. Não há filtro de cidade, país, browser, ASN ou criativo nesse contrato.
- J015: matching_predicates mantém arrival/snapshot/context_revision; matching_groups exige todos os predicados contra essa mesma tupla. Grupos episode_any independentes podem casar chegadas distintas; isso não correlaciona os predicados de um mesmo grupo entre snapshots. Contraprova específica `same arrival with two snapshots cannot assemble one group from both` identificada no invariant existente. Sem claim de prova SQL recém-executada.
- J001: tentativa adicional finita de provar destino por sockets não encontrou conexão PG atribuída ao PID do Next. Metadados read-only de pg_stat_activity no Supabase local mostraram seus serviços internos, sem conexão identificável do Next. Não concluir destino por ausência momentânea; não buscar env/credenciais sem escopo.

### Campos realmente filtráveis no motor da Jornada

| Campo | Valor/operador | Origem | Limite |
| --- | --- | --- | --- |
| device.device | eq de enum + state | device_observations | Não é filtro de browser/OS/modelo arbitrário |
| signal.bot | eq de enum + state | signal_observations | Vocabulário do contrato; não intenção comercial |
| signal.vpn | eq boolean + state | signal_observations | false é valor, não ausência |
| identity.confidence.score | eq/gte/lte em 0..1 + state | identity_observations | Não score de lead |
| campaign.reference | eq digest/version/provenance + state | atribuição na revisão da chegada | Não nome/custo/criativo nativo FPJS |

### Fontes inspecionadas nesta continuação

| Arquivo | SHA256 atual |
| --- | --- |
| `lib/agrelli/fingerprint/360/ingest.ts` | `a6e5eacafc669df5897f3f2cb438b825d147978612b5f1a8190cd5d1da9f7cd8` |
| `lib/agrelli/fingerprint/360/ingest.test.ts` | `d8e8229f5afb9f7265fb372e6dc51413a0478823c5e0b7f87630af806e3bcb80` |
| `lib/agrelli/journey/analytics/contract.ts` | `5c0f41a4ab245781f8471cb739e41ebae329dc03d27be108fb6923e0d20ba184` |
| `lib/agrelli/journey/analytics/filters.ts` | `5bb450bb0c3508dac9144adf52a97ac784a77392ad5e1463dc65d7e2a2ee51a8` |
| `tests/invariants/agrelli-journey-filters.test.ts` | `025e38981b090ec958dfb7622433941a8d4b9e74299e7ce7a6dd107f4b3cda5b` |

## Leitura autorizada e continuação até o gate J021 — 2026-10-03

O proprietário autorizou explicitamente ler SUPABASE_DB_URL. Nenhuma outra chave foi selecionada ou divulgada. A conexão derivada da configuração confirmou127.0.0.1:54322/postgres, PG15.8, login postgres. /proc do PID Next não mostrou essa variável no ambiente inicial; isso não mede o ambiente carregado posteriormente pelo Next. A conexão direta e o código getRequestPool identificam o destino configurado; a invocação do pool residente permanece prova de runtime posterior. Não iniciar/reiniciar processo para fabricar essa prova.

J002/J003: consultas PG read-only confirmaram ausência nominal dos objetos0246–0254 e falta de membership worker/owner. SET LOCAL ROLE worker retornou42501 dentro de SAVEPOINT/ROLLBACK, sem efeito persistente. Login postgres tem CREATEROLE/CREATEDB/BYPASSRLS, sem SUPERUSER. DELTA-SCHEMA-LOCAL.md registra nomes/hashes e limites do inventário.

J009: inspeção necessária do owner CP (README e quatro pages, sem alteração) confirmou /aplicacao-vsl-v2 → /aplicacao-form-v2 e /aplicacao-vsl-v3 → /aplicacao-form-v3. V3 conserva flow_version v2 no código: não normalizar essa claim por nome de rota. Form-v3 não está na allowlist curta de pagePath, mas o canal pageSource permite rota minimizada com binding confiável; não concluir perda do dado sem rastrear a integração. Proposta: definições separadas para os quatro paths, versões e bindings configurados; site/conexão/domínio de relógio reais não podem ser escolhidos por URL. Provisionamento é J022/J023, não executado.

J010–J016: hashes atuais source.ts, episodes-query.ts, outcomes-query.ts, filters.ts e aggregation-query.ts encontrados nos aceites históricos correspondentes. Foram conferidos os cenários existentes de catálogo conhecido no corte, prazo sem renovação, alvo estrito, ausência sem coverage, filtro correlacionado e referência1000. Sem nova rodada PG ou benchmark. Ausência de coverage mantém840 indeterminados no exemplo sintético; o layout proposto não transforma isso em abandono ou taxa comercial comprovada.

J017–J019: por falta de correspondência histórica dos hashes do store/helper, rodada única focal após guard: run-store6 e transaction10 passaram; cursor-store1 falhou. Causa reproduzida: mock omitia resposta ao check_cursor_live_v1 final, não bug demonstrado do SQL/store. J048 criado com escrita exclusiva no teste; mock corrigido e duas contraprovas acrescentadas. Segunda execução somente cursor-store:3/3 passaram, ESLint e whitespace exit0. Os16 verdes não foram repetidos. Guard envDir:false e zero tentativas de abrir arquivos protegidos confirmado antes dos testes.

J020: packet mínimo exige0246/0247/0248 para fatos/configuração/catálogo e0251/0252 para captura/gates utilizados pelo código atual. Psql instalado e disciplina ON_ERROR_STOP/transação conferidos; sem chamar CLI ou instalar software. Membership owner apenas temporária transacional para DDL e retirada antes do commit; membership worker é o único grant persistente proposto ao login. Nenhum dos grants foi feito. Histórico SupabaseCLI anterior não é reparado por inferência; receipt/readback da operação manual futura terá hashes e limitações explícitos.

J021 bloqueia apply. J022/J023 ainda precisam de organização/binding/clock/política reais e autorização de cadastro; fixture não substitui esse cadastro. J024/J025 são outra operação de dados, não autorizada pelo acesso à URL. Consequentemente J026–J045/J047 não receberam prova operacional nem fechamento ponta a ponta. Não reivindicar telas/IA/templates funcionais em razão desses aceites preparatórios.

### J039 — revisão do store humano independente do gate J021

Uma rodada focal `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run lib/agrelli/journey/saved-views/store.test.ts`:4/4, exit0. Não havia correspondência do hash do store/contract nos relatórios específicos Txx consultados; por isso a prova focal foi necessária. Os testes cobrem reautorização/gate final, rollback, identidade divergente e limite de resposta; não exercitam create/read de uma definição persistida real. Portanto J039 permanece parcial, não concluída por quatro testes verdes. SQL0250 está ausente no banco configurado. Não foram criadas visões, grants de IA, fixtures ou outra estrutura de banco.

Próximo gate concreto: autorização J021 para o packet mínimo de schema e memberships. Não há autorização para aplicação nessa retomada; acesso a SUPABASE_DB_URL foi exclusivamente para preflight e consultas. Não há pedido de provider ou importação embutido no packet.


## J021 — receipt da tentativa autorizada, 2026-10-03

O usuário autorizou explicitamente os cinco arquivos do packet J020, membership temporária de agrelli_fingerprint_owner e permanente de agrelli_worker para postgres. Aplicação via /usr/bin/psql -X -v ON_ERROR_STOP=1 -q -f -, com credencial exclusivamente no ambiente do filho, BEGIN/COMMIT e timeouts locais. Os cinco SHA256 foram confrontados com o packet e estavam iguais. Preflight confirmou postgres/PG15.8 no destino configurado 127.0.0.1:54322/postgres, ausência nominal de 10 relações e 18 funções do pacote, memberships ausentes e owner/worker NOLOGIN sem SUPERUSER/BYPASSRLS.

Resultado: psql exit 3, SQLSTATE 42501; a transação não chegou ao commit. Readback em conexão independente confirmou memberships owner=false e worker=false; sites, analytics_runs e check_cursor_live_v1 continuam ausentes. Nenhum schema, grant persistente, seed, configuração ou dado foi entregue por esta tentativa. Não houve segunda tentativa ou busca de outra credencial.

Causa verificada por catálogo: agrelli_journey pertence a agrelli_journey_owner; postgres e agrelli_fingerprint_owner não têm CREATE nesse schema. Já agrelli_analytics pertence a agrelli_fingerprint_owner. A membership aprovada de fingerprint_owner, portanto, não autoriza administrar/criar objetos no schema journey. O packet J020 deixou essa autoridade fora de seu preflight: a responsabilidade é da preparação, não de dados ou do frontend.

Ajuste operacional proposto, ainda NÃO autorizado/aplicado: dentro da mesma transação, membership temporária de agrelli_journey_owner para postgres e privilégio CREATE temporário no schema agrelli_journey para agrelli_fingerprint_owner, permitindo as transferências de ownership declaradas pelos arquivos. Retirar CREATE e ambas as memberships de owner antes do commit; manter somente a membership worker originalmente aprovada. Não alterar owner do schema, atributos dos papéis, arquivos de migrations, histórico Supabase ou dados. A verificação de ownership deve seguir as declarações de cada arquivo: funções invoker auxiliares sem ALTER OWNER explícito não devem receber requisito inventado de ownership fingerprint_owner. Readback final precisa comprovar restauração dessas permissões temporárias, objetos/ACL/RLS e SET LOCAL ROLE worker. Esta ampliação exige autorização humana específica segundo AGENTS local; J021 permanece sem entrega aplicada.


### J021 — aplicação concluída após autorização adicional, 2026-10-03

O usuário autorizou explicitamente as duas permissões temporárias propostas. Aplicação final: /usr/bin/psql -X -v ON_ERROR_STOP=1 -q -f -, exit 0, transação única dos arquivos 0246/0247/0248/0251/0252 com os cinco hashes originais conferidos. Antes do commit foram verificados presença de 10 relações e 18 funções, ownership explícito dos arquivos, RLS habilitada/forçada nas 9 tabelas, ausência de acesso direto worker às relações, EXECUTE privado e gates de função. Não foram aplicados os deltas excluídos.

Readback em conexão independente: postgres sem membership journey_owner e fingerprint_owner; fingerprint_owner sem CREATE no schema journey; membership worker=true; SET LOCAL ROLE efetivo agrelli_worker. Histórico supabase_migrations.schema_migrations inalterado. Todas as nove tabelas novas possuem zero linhas. Nenhum cadastro, fixture, importação, restart ou chamada externa. Isso fecha schema/permissões J021, não UI, runtime autenticado, dados ou configuração J023.

Registro das verificações intermediárias: a primeira tentativa falhou por 42501 e fez rollback. A segunda falhou por 55000 no bloco DO de verificação escrito para esta operação: a variável PL/pgSQL p conflitava com alias SQL p antes de receber um registro. O diagnóstico preliminar por linha capturou a primeira NOTICE e não a linha de ERROR; dois probes parciais tiveram rollback e passaram. O probe final do pacote completo, com rollback obrigatório, também passou, isolando a falha no verificador. O apply final eliminou a variável ambígua e passou. Esses probes não constituem migrations persistidas ou novas permissões. A preparação e o erro no verificador são responsabilidade desta execução, não do fornecedor upstream.

Origem dos limites: Full access do Codex controla acesso do processo ao sistema, não eleva o login PostgreSQL. O login local postgres não é SUPERUSER. A migration Agrelli 0241 criou agrelli_journey_owner e colocou o schema sob esse papel; 0245 adotou fingerprint_owner em objetos sem transferir o schema journey. O pedido de aprovação vem de AGENTS.md §Migrations & Banco item 5, além da fronteira de operação da raiz, não do servidor PostgreSQL nem de rejeição automática da ferramenta. README linhas 291–304 orienta o desenvolvimento upstream via baseline; scripts/test-db.sh usa psql administrativo no PostgreSQL de testes. Esses arquivos demonstram o fluxo, mas não comprovam a identidade/privilegios usados historicamente por cada desenvolvedor primário.
