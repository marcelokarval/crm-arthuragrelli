# Handoff documental — dados FPJS e Jornada de Aquisição

Data: 2026-10-03, America/Bahia. Preparado a pedido do proprietário; **não enviado a ninguém, sem handoff operacional, agentes ou comunicação entre sessões**.

Este documento condensa a conversa, o índice vigente e as evidências da retomada. É um snapshot para leitura, não um novo plano concorrente. O estado canônico continua em TASKS.md; ADR/SDD/contratos proprietários governam comportamento. Nenhuma autorização nova é criada por este arquivo.

## 1. Onde estamos de fato

O motor tem código e provas locais/históricas, e agora seu delta mínimo de schema/permissões está aplicado no banco local. **A experiência completa aprovada ainda não foi demonstrada na organização do proprietário.** As nove tabelas novas estavam vazias no readback de J021: falta provisionamento confiável, configuração, dados autorizados, API autenticada e reconciliação de telas. IA conversacional, persistência de conversa, visões salvas e evolução assistida têm gates próprios ainda abertos.

Não descrever tudo como inexistente: há implementações e contratos. Também não descrever tudo como entregue: mocks, fixtures, checks de componentes e PostgreSQL descartável não provam o produto disponível. M1, M2 e M3 permanecem sem fechamento operacional completo.

Workspace: `/home/usuario-local/Backup/Projetos/agrelli`. Owner desta entrega: `/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli`. Na preparação deste documento: branch main, HEAD b1de2084e21543a96a458cdefae30a4cbb7846ca, um worktree listado. Há muitas alterações locais e arquivos não rastreados de frentes compartilhadas; esse HEAD não congela nem identifica sozinho o candidato. Não atribuir todo o diff a esta retomada. Não resetar, limpar, mover, commitar ou publicar por inferência.

## 2. Pedido original e direção de produto preservada

O visitante que só chega e vai embora também importa. A primeira fonte técnica é FPJS Pro; não foi aprovada uma nova camada de coleta anterior a ele. A modelagem deve conservar fatos, contexto, qualidade e proveniência, permitindo comparar páginas, campanhas, dispositivos, localização e outras dimensões disponíveis, sem depender da existência de formulário, identidade humana ou lead.

A direção é uma visão contínua: canvas React Flow, cockpit e Investigator integrados, mais IA conversacional livre, perguntas padrão e templates autorizados. São capacidades complementares. O mesmo recorte precisa produzir os mesmos números em API/telas/IA, com testemunhas investigáveis. O canvas mostra relações calculadas; desenhar uma aresta não cria fato.

Primeiro recorte operacional: FPJS/chegadas nas páginas de entrada até chegada à página do formulário. Essa chegada não é submissão Typeform. Mais adiante: aplicações, vídeo e tempos assistidos, qualificação, temperatura e evolução comercial. DS/SQS ainda requerem definição; MQL/MQLS/SQL precisam de critérios versionados; FRIO/MORNO/QUENTE é dimensão independente. Nada disso deve ser inferido do dispositivo.

Foi aceito arcar com o gap histórico que o provedor não permite recuperar. O proprietário relatou limite de 90 dias no dashboard; esta retomada não refez pesquisa externa nem certificou prazos por plano/API. Não inventar payload original para substituir dados fake. Um lote recuperável exige delimitação própria; corpus real referenciado e exemplos sintéticos têm finalidades diferentes.

## 3. O que aconteceu e por que o processo foi corrigido

O plano anterior agrupava trabalho em T00–T13, com execução/revisão por agentes. As frentes T07 e T11 acumularam experimentos, desdobramentos e refinamento além de um aceite finito, consumindo tempo e cota sem entregar a experiência esperada. O proprietário relatou cerca de oito horas e aproximadamente 70% da cota semanal. Esses números são relato da conversa, não auditoria de billing realizada neste documento. Não afirmar que todo o período correspondeu a implementação útil ou às mesmas tarefas originais.

As ordens posteriores revogaram o paralelismo: executar uma tarefa por vez nesta sessão, sem subagentes e sem comunicação entre sessões, do fechamento mais próximo ao mais distante, respeitando dependências. Não parar após cada revisão para pedir continuação. Um defeito demonstrado pode receber correção delimitada; não abre licença para refinar indefinidamente o produto inteiro.

Foram reconciliados 30 documentos Txx e criados 47 contratos-base J001–J047. J048 foi acrescentada por um único defeito reproduzido de teste. Txx agora são pacotes/evidências históricas; Jxxx são fronteiras executáveis. Todo estado está no índice TASKS.md. A regra “1 problema, 1 solução” deve prevalecer sobre instruções históricas de dispatch/modelos.

## 4. Reconciliação da entrada e do cálculo

- Corpus de referência: quatro fontes/hashes documentados, 11 representações v3 e duas v4 correspondendo a 11 eventos. Na retomada, os corpos protegidos não foram reabertos ou copiados.
- Matriz: 226 caminhos conhecidos reconciliados entre catálogo/extrator/SQL, com transformação, destino, restrição e versionamento. Isso não prova extração universal de versões futuras nem que todos sejam filtros do funil.
- Estados distintos: absent, null, false, zero, invalid, provider_error e unknown. Ausência não vira falso/zero. Caminho desconhecido fica lacuna/preservação, não filtro anunciado.
- Captura ocorre antes de parse; replay reutiliza artefato, mantém recibos e não fabrica chegadas. Há teste existente de evento sem chegada e duas chegadas vinculadas ao mesmo evento.
- Separações semânticas: evento FP do provedor; chegada em página com evidência; episódio derivado sob política versionada; identidade técnica escopada. Episódio não é nova coleta anterior ao FPJS nem pessoa/sessão por suposição.
- Páginas CP verificadas: /aplicacao-vsl-v2 → /aplicacao-form-v2 e /aplicacao-vsl-v3 → /aplicacao-form-v3. V3 mantém flow_version v2 no código: não renomear essa claim para fazê-la concordar com a rota. Form-v3 falta na allowlist curta de pagePath, mas existe canal pageSource; perda de dados não foi demonstrada por isso.
- Página precisa de site, binding/conexão, versão, intervalo e corte de conhecimento; path sozinho não resolve ownership nem relógio. Âncora, reentrada, prazo e alcance possuem provas históricas cujos hashes foram reconciliados.
- Sem ledger operacional de cobertura, “sem alvo observado” pode ser indeterminado. Não anunciar abandono nem ausência real de navegação. Exemplo sintético do motor: 1.000 episódios, 160 alcances e 840 indeterminados; a imagem tem pressupostos ilustrativos de maturação/cobertura que não substituem essa regra.
- O funil atual admite apenas cinco campos: device.device; signal.bot; signal.vpn; identity.confidence.score; campaign.reference. Operadores são tipados e os escopos são entry, target e episode_any, com correlação same_arrival_snapshot. O Explorer FP360 mais amplo não concede automaticamente essas dimensões ao funil/IA.
- SQL/Postgres calcula relações e agregados; serviço tipado valida/autoriza e mantém reprodução/run; UI/IA consomem resultados. O desenho não escolhe “tudo trigger” nem “tudo no frontend”. MVs exigem recorte/custo/frescor medidos, sem materializar o produto cartesiano dos filtros. MVs diárias FP360 não representam por si só conversão de coorte.

## 5. O que foi executado nesta retomada

Reconciliação documental/static e reaproveitamento de prova correspondente para J004–J016; avaliação documental encerrada em J046, sem benchmark novo. D9/C2 permaneceram não adotados e a escala de 250 mil não foi demonstrada. D9 reprovou os limites registrados de criação/cursor/fatos; não abrir D10/C3 por impulso.

Rodada focal isolada: run-store, cursor-store e transaction produziram 16 passes e uma falha. Os seis testes do run store e dez do helper transacional passaram. J048 corrigiu somente o mock de cursor-store.test.ts para responder ao gate final, verificou sua posição antes de commit e acrescentou negativas create/read com gate falso. Só esse arquivo foi repetido: 3/3 passes, ESLint e whitespace aprovados. Nenhuma mudança no store ou SQL foi necessária.

J039 teve 4/4 testes do wrapper humano de visões salvas aprovados. Não são prova de create/read da definição persistida nem de visões no banco ativo: J039 continua parcial.

As consultas autorizadas com SUPABASE_DB_URL comprovaram o banco configurado e login, não o pool residente do Next. A variável não constava do ambiente inicial do processo consultado, o que não prova ausência no ambiente carregado pela aplicação. J026/J027 ainda precisam do percurso autenticado efetivo.

### 5.1 J021: schema e permissões aplicados

Destino aprovado: 127.0.0.1:54322/postgres, servidor PG15.8, login postgres. Método: /usr/bin/psql 16.15, -X, ON_ERROR_STOP=1, transação única, credencial somente em memória/ambiente do filho, hashes congelados. Não incluir URL/senha em comandos registrados ou documentação.

Aplicados, nesta ordem:

- [20261002200000_0246_agrelli_journey_source_facts.sql](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/supabase/migrations/20261002200000_0246_agrelli_journey_source_facts.sql)
- [20261002210000_0247_agrelli_journey_retained_runs.sql](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/supabase/migrations/20261002210000_0247_agrelli_journey_retained_runs.sql)
- [20261002220000_0248_agrelli_journey_configuration_catalog.sql](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/supabase/migrations/20261002220000_0248_agrelli_journey_configuration_catalog.sql)
- [20261003010000_0251_agrelli_journey_capture_observations.sql](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql)
- [20261003020000_0252_agrelli_journey_validation_gates.sql](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/supabase/migrations/20261003020000_0252_agrelli_journey_validation_gates.sql)

Hashes individuais estão no packet J020 e foram conferidos no apply. Resultado final exit 0; 10 relações, 18 funções e nove tabelas com RLS habilitada/forçada. ACL privada e ownership declarado foram verificados antes do commit. Readback independente confirmou SET LOCAL ROLE agrelli_worker.

Permissões temporárias retiradas antes do commit: memberships fingerprint_owner e journey_owner para postgres e CREATE no schema journey para fingerprint_owner. Persistiu somente a membership worker aprovada. Nove tabelas novas com zero linhas. Não se criaram organizações, contas, catálogo, configuração, fixtures ou lote histórico. Não houve restart, provider, mensagem ou deploy.

O registro supabase_migrations.schema_migrations foi preservado. Já havia discrepância entre histórico CLI e schema físico, inclusive 0244/0245. Aplicação manual não reconciliou esse histórico; futuro db push não deve ser cego. Deltas 0249, 0250, 0253 e 0254 não foram incluídos.

Problemas encontrados: primeira tentativa 42501 por autoridade insuficiente no schema; rollback. O packet ignorou que agrelli_journey pertence a journey_owner, enquanto os novos objetos pertencem a fingerprint_owner. Após autorização adicional, houve 55000 causado pelo verificador desta sessão: variável PL/pgSQL p conflitava com alias SQL p. Dois probes parciais e um probe completo, todos com rollback obrigatório, passaram. O verificador foi corrigido e o apply final passou. Não responsabilizar upstream por esses dois erros de preparação/verificação.

“Full access” remove restrições de acesso do processo Codex à máquina; não promove o login PG a SUPERUSER nem modifica ownership. A separação de roles/schema veio de migrations Agrelli 0241/0245. Pedidos de autorização vêm das instruções AGENTS para banco ativo, não de rejeição automática da ferramenta. O README upstream usa baseline e o harness usa conexão administrativa em banco de testes; não se comprovou qual conta cada desenvolvedor original usou.

### 5.2 Trabalhos adjacentes anteriores — não reabrir nesta trilha

Infraestrutura develop e boot têm documentos próprios: SRH faz a ponte HTTP esperada pelo cliente Upstash ao Redis já existente; não é outro motor Redis nem SQLite. A configuração relatada usou DB14, porta8079 e stack local própria. Esse estado não foi revalidado ao escrever este handoff. DataCrazy é atual, Chatwoot é destino; WAHA/WaCalls devem permanecer desativados. Worker/scheduler são serviços separados, não licença para criar novos serviços sem contrato.

Boot recebeu correções delimitadas de Sentry/import/DSN desligada e origem HMR local. Avisos de IA/credenciais/impersonation não demonstram sozinhos falha global. Consultar diagnóstico e runbook antes de alterar. A discussão de cores/CSS foi separada para a frente visual, que não deve receber novas mensagens nesta execução.

A composição 01 (canvas + cockpit + investigação) foi aprovada como base evolutiva. IA livre/perguntas/templates continuam complementares. A logo AGRELLI gerada era incorreta para a marca vigente: usar DESIGN.md e assets oficiais AGX Media 03A. Aprovação de composição não aprova logo antiga. Inventários visuais têm proveniência e locais de acervo; referências antigas e diretório generated_images não substituem o destino proprietário regido pelo workflow visual. Não mover assets nem redesenhar layout nesta retomada de dados.

## 6. Estado de cada task no snapshot

A tabela abaixo deriva do índice vigente; não é outro tracker. Ler o contrato absoluto indicado e a evidência citada antes de executar. J001 é preflight, não prova do pool residente; J002/J003 são diagnósticos anteriores ao apply, não retrato das permissões após J021.

| ID / contrato | Origem | Entrega | Dependências | Estado do snapshot |
| --- | --- | --- | --- | --- |
| [J001](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J001.md) | T00 | Confirmar o banco efetivo do Next | nenhuma | Preflight confirmado: configuração127.0.0.1:54322/postgres e conexão PG15.8; pool residente do Next não invocado, prova autenticada permanece J026/J027 |
| [J002](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J002.md) | T13 | Inventariar o delta físico do schema | J001 | Concluído: [inventário físico](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/DELTA-SCHEMA-LOCAL.md); objetos nominais0246–0254 ausentes no destino configurado |
| [J003](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J003.md) | T06 | Conferir o papel efetivo da conexão | J001 | Concluído com resultado negativo: postgres não membro de worker; SET LOCAL ROLE retornou42501; nenhum grant aplicado |
| [J004](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J004.md) | T01 | Identificar o corpus FPJS de referência | nenhuma | Concluído como manifesto de referência: 4 fontes/hashes documentados, 11 v3 + 2 v4, 11 eventos; corpos não reabertos |
| [J005](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J005.md) | T01/T02 | Mapear cada caminho FPJS para seu destino | J004 | Concluído: [matriz de 226 paths](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/MATRIZ-ENTRADA-FPJS.md); runtime catálogo × SQL 226/226; transformação e restrições explícitas; sem prova de implantação |
| [J006](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J006.md) | T01/T02 | Reconciliar estados de valor na extração | J005 | Concluído como reconciliação estática: absent/null/false/zero/invalid/provider_error e unknown identificados no extrator; sem repetir testes |
| [J007](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J007.md) | T02 | Conferir replay da entrada FPJS | J005 | Concluído como reconciliação estática: captura precede parse; replay reaproveita artefato e não sintetiza chegadas; provas existentes localizadas, sem reexecução |
| [J008](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J008.md) | T02 | Conferir a relação evento-chegada | J005 | Concluído como reconciliação estática: arrivals explícitas separadas do evento; teste existente cobre zero e duas chegadas do mesmo evento |
| [J009](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J009.md) | T02 | Delimitar o catálogo de páginas da camada 1 | J008 | Concluído como proposta de páginas: CP possui pares v2 e v3; site/binding/clock/tenant exigem cadastro confiável posterior; sem criar catálogo |
| [J010](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J010.md) | T02 | Conferir a resolução temporal de uma página | J009 | Concluído por reconciliação de prova histórica: source.ts SHA corresponde ao aceite; resolver temporal e supersessão preservados; não prova catálogo ativo |
| [J011](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J011.md) | T03 | Conferir a âncora de episódio | J010 | Concluído por prova histórica correspondente: episodes-query.ts SHA preservado; âncora/reentrada/prazo exclusivo conferidos |
| [J012](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J012.md) | T04 | Conferir um alcance eventual | J011 | Concluído por prova histórica correspondente: outcomes-query.ts SHA preservado; alcance estrito/eventual e testemunhas conferidos |
| [J013](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J013.md) | T04 | Conferir ausência de avanço e cobertura | J012 | Concluído como disposição de cobertura: sem adapter operacional, ausência é indeterminada; não abandono ou taxa coberta por inferência |
| [J014](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J014.md) | T05 | Mapear campo e operador de filtro | J006 | Concluído: cinco campos, operadores e três escopos mapeados no contrato atual; demais dimensões não suportadas pelo funil |
| [J015](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J015.md) | T05 | Conferir correlação de filtros no contexto | J014 | Concluído por reconciliação estática e hashes históricos: filters/aggregation preservados; contraprova de snapshots separadas existente, sem nova rodada PG |
| [J016](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J016.md) | T05 | Conferir denominador e total integral | J013, J015 | Concluído por prova histórica correspondente: agregação preservada; referência sintética1000 episódios/160alcances/840indeterminados; não taxa real |
| [J017](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J017.md) | T05 | Conferir reprodução do run retido | J016 | Concluído localmente:6 testes do store passaram na rodada focal; fonte/SQL retidos possuem provas históricas; sem readback de run ativo |
| [J018](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J018.md) | T06 | Conferir vínculo do cursor de evidências | J017 | Concluído localmente após J048:hash/binding/gate antes de commit e negativas de create/read; expiração/isolamento SQL com provas históricas, sem PG ativo |
| [J019](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J019.md) | T05 | Conferir cancelamento da consulta | J017 | Concluído localmente:10 testes de timeout/cleanup/rollback/checkout/commit incerto passaram; sem alegar cancelamento PG imediato |
| [J020](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J020.md) | T13 | Preparar pacote mínimo de ativação do motor | J002, J003, J009, J019 | Concluído como preparação: [packet mínimo](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/ATIVACAO-MOTOR-LOCAL.md),0246/0247/0248/0251/0252 e memberships delimitadas; sem apply |
| [J021](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J021.md) | T13 | Aplicar somente o delta autorizado | J020 | Concluído em 2026-10-03: cinco migrations aplicadas; 10 relações/18 funções/9 tabelas RLS verificadas; owners temporários e CREATE retirados, worker efetivo; catálogos vazios |
| [J022](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J022.md) | T13 | Preparar a configuração da organização alvo | J009, J020 | A reconciliar; sem execução nova |
| [J023](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J023.md) | T13 | Cadastrar a configuração autorizada | J021, J022 | A reconciliar; sem execução nova |
| [J024](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J024.md) | T13 | Preparar a entrada limitada de dados | J005, J023 | A reconciliar; sem execução nova |
| [J025](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J025.md) | T13 | Inserir o lote autorizado pelo ingresso | J024 | A reconciliar; sem execução nova |
| [J026](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J026.md) | T06 | Comprovar catálogo na sessão alvo | J023 | A reconciliar; sem execução nova |
| [J027](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J027.md) | T06 | Comprovar uma execução pela API | J025, J026 | A reconciliar; sem execução nova |
| [J028](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J028.md) | T06 | Comprovar uma página de evidências pela API | J027, J018 | A reconciliar; sem execução nova |
| [J029](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J029.md) | T08 | Reconciliar cockpit com o run | J027 | A reconciliar; sem execução nova |
| [J030](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J030.md) | T08 | Reconciliar uma aresta do canvas | J029 | A reconciliar; sem execução nova |
| [J031](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J031.md) | T08 | Comprovar investigação de um episódio | J028, J030 | A reconciliar; sem execução nova |
| [J032](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J032.md) | T08 | Conferir limpeza e resposta atrasada | J031 | A reconciliar; sem execução nova |
| [J033](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J033.md) | T08 | Reconciliar as traduções da superfície atual | J032 | A reconciliar; sem execução nova |
| [J034](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J034.md) | T09 | Preparar uma chamada de IA autorizada | J027 | A reconciliar; sem execução nova |
| [J035](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J035.md) | T09 | Comprovar uma pergunta livre de leitura | J034, J031 | A reconciliar; sem execução nova |
| [J036](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J036.md) | T09 | Comprovar recuperação de um turno | J035 | A reconciliar; sem execução nova |
| [J037](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J037.md) | T10 | Comprovar preview de pages_to_form | J029 | A reconciliar; sem execução nova |
| [J038](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J038.md) | T10 | Dispor o gate de promoção determinística | J037, J046 | A reconciliar; sem execução nova |
| [J039](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J039.md) | T11 | Conferir persistência humana de uma visão | J017 | Parcial:4/4 testes do wrapper humano passaram; não cobrem create/read de definição no banco ativo; SQL0250 ausente, capacidade não encerrada |
| [J040](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J040.md) | T11 | Comprovar readback HTTP de uma visão | J039, J021 | A reconciliar; sem execução nova |
| [J041](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J041.md) | T11 | Comprovar abertura da visão no workspace | J040, J032 | A reconciliar; sem execução nova |
| [J042](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J042.md) | T11 | Reconciliar o wiring M3 atual | J036, J041 | A reconciliar; sem execução nova |
| [J043](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J043.md) | T11 | Delimitar a fonte do manifesto canônico | J042 | A reconciliar; sem execução nova |
| [J044](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J044.md) | T11 | Comprovar uma alteração M3 autorizada | J043 | A reconciliar; sem execução nova |
| [J045](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J045.md) | T11 | Comprovar apresentação de um artefato M3 | J044 | A reconciliar; sem execução nova |
| [J046](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J046.md) | T07 | Encerrar avaliação da escala existente | nenhuma | Concluído: avaliação documental; hashes D9/C2 conferidos; latência reprovada, 250 mil não demonstrado; nenhum benchmark novo |
| [J047](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J047.md) | T12 | Reconciliar a entrega com o que o usuário vê | J031, J033, J036, J038, J041, J045 | A reconciliar; sem execução nova |
| [J048](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/tasks/TASK-J048.md) | T06 | Corrigir mock do gate final do cursor | J017; antes de J018 | Concluído: 3/3 focais, ESLint; sem alteração de produção |

## 7. Próxima sequência recomendada, sem paralelismo

Não refazer J021 nem os aceites preparatórios válidos. A primeira tarefa ainda aberta é **J022**: preparar o tenant/configuração real, antes de qualquer cadastro. Ordem operacional recomendada:

```text
Fechado: J020 → J021 (schema/permissões)
Próximo: J022 → J023 → J024 → J025
                          │         │
                          └→ J026 ──┴→ J027 → J028 → J029 → J030 → J031 → J032 → J033
                                          │                        │
                                          └→ J034 ─────────────────┴→ J035 → J036
                                   J029 → J037 → J038 (J046 já avaliado; promoção pode bloquear)
                      J039 parcial → J040 → J041 (depende também de J032)
                                 J036 + J041 → J042 → J043 → J044 → J045
       J031 + J033 + J036 + J038 + J041 + J045 → J047 (ledger final)
```

O diagrama mostra dependências; **não autoriza paralelismo**. Para leitura linear: J022–J033; J034–J036; J037–J038; J039–J045; J047. J039/schema de visões e J043/emissor ainda podem exigir preparação delimitada antes de operações dependentes. Um gate reprovado encerra a avaliação correspondente, não produz promoção nem redefine DoD silenciosamente.

J022 precisa explicitar organização, conexão provider, site/binding/clock, páginas/versões e política temporal/retenção, sem publicar PII. Decidir entre demonstração sintética e configuração real; não assumir que o tenant anterior de fixture é o do proprietário. J023 cadastra apenas o packet específico aprovado, com readback. J024 prepara lote finito e contrato de chegada; J025 publica via ingresso autorizado, não INSERT improvisado para aparentar resultado. J026–J028 comprovam catálogo/run/evidências na sessão alvo. J029–J033 comprovam o que o usuário vê, sem refazer identidade visual.

J034 prepara provider/modelo/purpose, conteúdo minimizado e limite de custo. J035 prova pergunta livre fora dos botões; J036 recuperação mantém run histórico e autorização. J037 é preview; J038 decide promoção explicitamente, sem forçar escala aprovada. J039–J041 cuidam de visões humanas. J042–J045 tratam autoridade/evolução M3, sem manifesto concedido pelo próprio modelo.

Autorizações vigentes e limites: leitura exclusiva SUPABASE_DB_URL e packet J021 completo, incluindo temporários adicionais, foram explicitamente aprovados e executados. Isso não autoriza outras migrations, credenciais, dados históricos, contas, organizações, Typeform/Contacts/Applications/leads ou chamadas externas. A autorização antiga de fixtures sintéticas no local não deve ser ampliada a dados reais, tenant do proprietário ou migrações futuras. Pedir somente decisões/autorizações que faltam após preparar o packet concreto; não repetir consentimentos para o mesmo efeito já aprovado.

## 8. O que ainda precisa ser destilado nas tasks

Estas são lacunas do plano, **não novas tasks automaticamente aprovadas**. Ajustar o menor conjunto de contratos/índice antes de executar uma correção nova. Os 48 arquivos atuais contêm boa separação temática, mas vários aceites ainda omitem dependências operacionais/entradas/paths suficientes.

| Fronteira | Problema ainda amplo/implícito | Destilação necessária antes do efeito |
| --- | --- | --- |
| J001/J002/J003 e documentos de diagnóstico | Estados iniciais continuam escritos como ausências após J021 | Preservar histórico e explicitar data “antes do apply”; não repetir probes por linhas antigas nem apagar evidência. Pool residente continua lacuna própria. |
| J020/packet e README | Packet diz “não aplicado” e README tem “ativação pendente” | Acrescentar ponte ao receipt final sem reescrever história. TASKS é o estado atual; não executar packet como se ainda faltasse. |
| J022/J023 | “Preparar/cadastrar configuração” embute organização, conexão, site, binding, páginas, relógio, política e retenção | Enumerar entradas já existentes versus novas; separar resolução da organização, cadastro do catálogo e configuração versionada, cada qual com readback finito e autoridade de escrita definida. |
| J024/J025 | Lote/autorização não decide corpus real vs sintético nem como sustentar chegadas | Fixar quantidade, datas, hashes, schema/API, chaves e origem de cada chegada; distinguir artefato FP de evidência CP. Declarar replay e cleanup/retenção, sem fabricar fatos de navegação. |
| J014 e visão 360 | 226 caminhos capturados versus somente cinco campos no funil | Matriz de capacidade por campo: armazenamento → consulta FP360 → filtro funil → apresentação → ferramenta IA. Extensões por um campo/operador/escopo, com contraprova e paths proprietários; não tarefa genérica “todos os filtros”. |
| J013 e cobertura | Ausência de adapter/ledger operacional impede inferir “sem avanço” | Delimitar fonte de cobertura e significado verificável; até lá preservar indeterminate. Não criar ledger que ateste completude sem fonte. |
| J026–J033 | Aceites misturam sessão, tenant, lote, browser e pequenos comportamentos | Fixar rota, recorte/run, fixture autorizada, identidade técnica, conta e comparação esperada para cada prova. Não inventar falha de UI sem reprodução. |
| J039–J041 | Persistência depende de SQL0250 ausente; testes do wrapper não cobrem definição | Preparar delta de schema/ACL específico, autorização e prova de um create/read. J040 não deve depender apenas de J021, que excluiu0250. |
| J034–J036/J042 | Provider/modelo/binding e SQL de conversa não ativados por J021 | Identificar dependências reais de0249/0253 antes de pedir apply; separar ativação do histórico, emissão ao provider e recuperação. Limites de custo e conteúdo explícitos. |
| J043/J044 | J043 é documentação read-only, mas J044 exige emissor implementado | Falta contrato de implementação delimitado para emissor confiável e sua autoridade. Decidir schema/API/emissor, um efeito permitido e readback; J044 não autoriza implementar tudo implicitamente. |
| J045/M3 | SQL0254 não aplicado; wiring/artefato não provam efeito autorizado | Preparar pacote separado somente se dependência comprovada; distinguir candidato, validado, committed e histórico. Sem self-grant do modelo. |
| J038/J046 | Escala reprovada/não demonstrada pode impedir promoção | Fechar avaliação sem promoção ou propor investigação finita separada. Não voltar automaticamente a benchmark infinito para “ficar verde”. |
| write: [] de várias Jxxx | Contratos são verificação/preparação, não autorização de reparo arbitrário | Defeito reproduzido → solução e paths específicos → um teste final. Não reclassificar contrato inteiro como implementação nem criar microtasks sem defeito/efeito definido. |
| J047 | Pode virar revisão sem fim ou “entregue” com gates faltando | Um ledger por capacidade/tenant/prova/data, com limites explícitos. Não fechar M3 por mock nem exigir Typeform/vídeo comercial futuro para camada1. |

M1 = motor/coortes/outcomes com escala declarada; M2 = composição funcional reconciliada com M1; M3 = conversa + perguntas + evolução dentro de autoridade efetiva. Um diagnóstico encerrado não fecha a capacidade que reprovou. Propostas de ampliar o catálogo de filtros e implementar o emissor devem manter essas fronteiras, sem copiar o SDD inteiro ou abrir outro coordenador.

## 9. Leitura obrigatória em ordem

Os links abaixo são caminhos completos locais. Ler primeiro as entradas normativas; depois as evidências e contratos da tarefa concreta. Não carregar todos os testes/relatórios em massa nem indexar _backup. Ausência de algum path deve ser tratada como drift, não motivo para recriar produto.

### Entrada e autoridade

- [README.md](/home/usuario-local/Backup/Projetos/agrelli/README.md)
- [AGENTS.md](/home/usuario-local/Backup/Projetos/agrelli/AGENTS.md)
- [README.md](/home/usuario-local/Backup/Projetos/agrelli/agrelli-governance/README.md)
- [0001-deskcomm-centered-independent-projects.md](/home/usuario-local/Backup/Projetos/agrelli/agrelli-governance/architecture/decisions/0001-deskcomm-centered-independent-projects.md)
- [system-of-record.md](/home/usuario-local/Backup/Projetos/agrelli/agrelli-governance/architecture/system-of-record.md)
- [supabase-functions.md](/home/usuario-local/Backup/Projetos/agrelli/agrelli-governance/contracts/supabase-functions.md)
- [AGENTS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/AGENTS.md)
- [README.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/README.md)
- [index.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/index.md)

### Escopo, dados e modelagem

- [fase-1-escopo-recuperacao-e-sequencia.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/fase-1-escopo-recuperacao-e-sequencia.md)
- [fingerprint-context-contract.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/fingerprint-context-contract.md)
- [camadas-de-dados-e-integracoes.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/camadas-de-dados-e-integracoes.md)
- [modelagem-360-dag-2026-10-02.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/fingerprint/modelagem-360-dag-2026-10-02.md)
- [modelo-entrada-e-consumo-v1.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/fingerprint/modelo-entrada-e-consumo-v1.md)
- [entrega-360-2026-10-02.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/fingerprint/entrega-360-2026-10-02.md)
- [operacao-360.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/fingerprint/operacao-360.md)
- [MATRIZ-ENTRADA-FPJS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/MATRIZ-ENTRADA-FPJS.md)

### Produto, plano e prova

- [README.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/README.md)
- [PRD.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/PRD.md)
- [SDD.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/SDD.md)
- [MODELAGEM-ANALITICA.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/MODELAGEM-ANALITICA.md)
- [CONTRATO-ANALITICO.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/CONTRATO-ANALITICO.md)
- [TASKS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/TASKS.md)
- [RECUPERACAO-2026-10-03.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/RECUPERACAO-2026-10-03.md)
- [DELTA-SCHEMA-LOCAL.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/DELTA-SCHEMA-LOCAL.md)
- [ATIVACAO-MOTOR-LOCAL.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/ATIVACAO-MOTOR-LOCAL.md)
- [SKILL.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/.agents/skills/agrelli-jornada-aquisicao/SKILL.md)

### Visual e infraestrutura — contexto, não tarefa de redesenho

- [DESIGN.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/DESIGN.md)
- [VISUAL.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/VISUAL.md)
- [01-canvas-cockpit-investigacao.png](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/visuals/01-canvas-cockpit-investigacao.png)
- [HANDOFF-identidade-visual.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/HANDOFF-identidade-visual.md)
- [INVENTARIO-VISUAL-HANDOFF.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/INVENTARIO-VISUAL-HANDOFF.md)
- [HANDOFF-diagnostico-tokens-2026-10-03.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/identidade-analitica/HANDOFF-diagnostico-tokens-2026-10-03.md)
- [SDD.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/infraestrutura/SDD.md)
- [agrelli-develop.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/runbooks/agrelli-develop.md)
- [diagnostico-boot-2026-10-03.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/infraestrutura/diagnostico-boot-2026-10-03.md)

### Evidências detalhadas por pacote

A tabela “Análise de cada documento anterior” de TASKS.md mapeia todos os 30 documentos históricos aos contratos Jxxx. Os contratos individuais também enumeram arquivos read/write. Para encontrar o detalhe sem depender de uma conversa antiga:

- [T00-INVENTARIO.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T00-INVENTARIO.md)
- [T02-FONTES.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T02-FONTES.md)
- [T03-EPISODIOS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T03-EPISODIOS.md)
- [T04-RESULTADOS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T04-RESULTADOS.md)
- [T05-FILTROS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T05-FILTROS.md)
- [T05-LIMITES-EXECUCAO.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T05-LIMITES-EXECUCAO.md)
- [T05-PERSISTENCIA.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T05-PERSISTENCIA.md)
- [T06-API.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T06-API.md)
- [T06-CONFIGURACOES.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T06-CONFIGURACOES.md)
- [T06-EVIDENCIAS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T06-EVIDENCIAS.md)
- [T07-COMPONENTES-EXPERIMENTO.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T07-COMPONENTES-EXPERIMENTO.md)
- [T07-PERFORMANCE.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T07-PERFORMANCE.md)
- [T07-VALIDACAO-INTEGRAL-A.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T07-VALIDACAO-INTEGRAL-A.md)
- [T08-APRESENTACAO.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T08-APRESENTACAO.md)
- [T08-I18N.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T08-I18N.md)
- [T08-INTEGRACAO-CONVERSA.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T08-INTEGRACAO-CONVERSA.md)
- [T08-INTEGRACAO-PAGINA.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T08-INTEGRACAO-PAGINA.md)
- [T08-INTEGRACAO-PERGUNTAS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T08-INTEGRACAO-PERGUNTAS.md)
- [T08-INTEGRACAO.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T08-INTEGRACAO.md)
- [T09-APRESENTACAO.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T09-APRESENTACAO.md)
- [T09-CANAL.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T09-CANAL.md)
- [T09-CLIENTE.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T09-CLIENTE.md)
- [T09-IA.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T09-IA.md)
- [T09-PERSISTENCIA.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T09-PERSISTENCIA.md)
- [T10-PERGUNTAS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T10-PERGUNTAS.md)
- [T11-CLIENTE.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T11-CLIENTE.md)
- [T11-HTTP.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T11-HTTP.md)
- [T11-INTEGRACAO-UI.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T11-INTEGRACAO-UI.md)
- [T11-VISOES-SALVAS.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T11-VISOES-SALVAS.md)
- [T12-T13-PROVA.md](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/docs/agrelli/jornada-aquisicao/T12-T13-PROVA.md)

### Contratos individuais e código

Os 48 contratos são os links J001–J048 na seção 6 deste handoff, todos em caminhos completos. Cada contrato deve ser lido junto de suas entradas read e dos limites write. Não despachar T07 ou T11 como uma tarefa ampla.

Pontos de entrada de implementação — ler usos/contratos/testes necessários, não apenas nomes:

- [lib/agrelli/fingerprint/360/ingest.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/fingerprint/360/ingest.ts)
- [lib/agrelli/fingerprint/360/extract.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/fingerprint/360/extract.ts)
- [lib/agrelli/fingerprint/360/catalog.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/fingerprint/360/catalog.ts)
- [lib/agrelli/fingerprint/360/postgres.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/fingerprint/360/postgres.ts)
- [lib/agrelli/journey/analytics/source.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/source.ts)
- [lib/agrelli/journey/analytics/configuration-contract.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/configuration-contract.ts)
- [lib/agrelli/journey/analytics/episodes-query.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/episodes-query.ts)
- [lib/agrelli/journey/analytics/outcomes-query.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/outcomes-query.ts)
- [lib/agrelli/journey/analytics/filters.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/filters.ts)
- [lib/agrelli/journey/analytics/aggregation-query.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/aggregation-query.ts)
- [lib/agrelli/journey/analytics/run-store.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/run-store.ts)
- [lib/agrelli/journey/analytics/cursor-store.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/cursor-store.ts)
- [lib/agrelli/journey/analytics/transaction-retention.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/analytics/transaction-retention.ts)
- [lib/agent-engine/db/request-pool.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agent-engine/db/request-pool.ts)
- [app/api/v1/acquisition/journey/analytics/route.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/app/api/v1/acquisition/journey/analytics/route.ts)
- [app/app/journey/page.tsx](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/app/app/journey/page.tsx)
- [app/app/journey/_components/analytics/JourneyAnalytics.tsx](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/app/app/journey/_components/analytics/JourneyAnalytics.tsx)
- [app/app/journey/_components/analytics/AnalyticsWorkspaceClient.tsx](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/app/app/journey/_components/analytics/AnalyticsWorkspaceClient.tsx)
- [lib/agent-engine/agent/analytics-channel.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agent-engine/agent/analytics-channel.ts)
- [lib/agent-engine/agent/analytics-m3-runtime.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agent-engine/agent/analytics-m3-runtime.ts)
- [lib/agrelli/journey/saved-views/authority.ts](/home/usuario-local/Backup/Projetos/agrelli/crm-arthuragrelli/lib/agrelli/journey/saved-views/authority.ts)

## 10. Regras práticas para a retomada

1. Reconfirmar checkout/status e owner; preservar alterações compartilhadas. Não iniciar servidor duplicado ou instalação paralela.
2. Ler J022, preparar os campos faltantes e confrontar as entradas com contratos/configuração atual. Este é o próximo trabalho, não novo planejamento global.
3. Antes de mutar banco, distinguir conexão de runtime e conexão de administração. Verificar schema owner, CREATE, membership, atributos, ACL, RLS e dependências reais; não descobrir esse conjunto por uma série de grants improvisados.
4. Reusar provas válidas. Para unitários sem ambiente protegido, TEST_LOAD_LOCAL_ENV=false e guard scripts/check-test-env-isolation.mjs; esse guard não é sandbox universal. Banco/E2E só no destino autorizado. Não rodar suites amplas para documentação.
5. Uma implementação/reparo tem fronteira explícita e prova focal. Defeito no instrumento de verificação deve ser identificado como tal. Se faltar autoridade, preparar a menor operação e pedir exatamente o efeito novo.
6. Não buscar novos segredos, exportar payloads/PII, produzir backups/dumps, reaplicar baseline, reparar histórico CLI, reiniciar serviços, importar Typeform ou criar contatos por conveniência.
7. Demonstrar dado → query/run → API → cockpit → aresta → investigação com a mesma referência antes de expandir IA. Resultados indisponíveis mostram motivo; exemplos sintéticos não se disfarçam de tráfego real.
8. Toda entrega registra capacidade, paths, prova e limite. Manter TASKS.md como único tracker. Este handoff não delega nem agenda trabalho.

## 11. Como este handoff foi verificado

Releitura dos índices, instruções/skill local, modelagem/SDD/visual e aceites dos 48 contratos; confronto com receipt J021 e arquivos existentes; branch/HEAD/worktree atuais. Links absolutos locais e formatação foram validados. Nesta produção documental não foram feitas consultas adicionais ao banco, leitura de env, testes de aplicação, escrita operacional, agentes ou mensagens. Provas de banco/testes acima são as da execução registrada na sessão e no índice, não uma nova rodada.
