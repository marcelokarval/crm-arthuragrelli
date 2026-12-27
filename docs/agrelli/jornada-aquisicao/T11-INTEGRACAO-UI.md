# T11 — integração de visões pessoais

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Abrir definição, conversa e artefatos M3 não são uma task só. Contratos delimitados: [J041](tasks/TASK-J041.md), [J045](tasks/TASK-J045.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


## Estado e fronteiras

Candidato de UI pura com adapter injetado, baseado no contrato `journey.saved-view.v1` e no store-contract congelado SHA-256 `298ddc6221c1b6ee1ca2fdb2fa866ecd61d52d6e691129b9f65a094b3968c22e`. O contrato HTTP e seu cliente pertencem ao executor T06; este documento não os redefine.

A fase pura foi aceita após recheck independente. O apêndice de wiring abaixo registra a integração candidata posterior em AnalyticsWorkspace, página e WorkspaceClient. Não há autenticação de navegador, runtime, provider, PostgreSQL ou aplicação por IA provados. O frontend T09 aceito permaneceu intacto durante a fase pura; os deltas autorizados de wiring estão enumerados abaixo. Shell, sidebar, tokens, CSS e primitives não foram modificados. Os novos componentes usam Button/Input existentes e classes do contrato visual vigente.

## Allowlist desta fase

Em `app/app/journey/_components/analytics/`:

- `analytics-saved-views.ts` e `analytics-saved-views.test.ts`;
- `AnalyticsSavedViews.tsx` e `AnalyticsSavedViews.test.tsx`;
- `AnalyticsSavedViewPermissions.tsx` e `AnalyticsSavedViewPermissions.test.tsx`.

Documentação: este arquivo. Nenhum dicionário pertence à allowlist.

## Comportamento implementado

Salvar é uma ação humana única após preencher o nome e conferir o recorte. O hook valida a definição, emite uma reserva e confirma seu conteúdo imutável com o recibo recebido. Não há grant implícito nem segundo diálogo para salvar. Uma leitura do recibo e da visão precisa confirmar o resultado antes da mensagem de sucesso.

Listar e abrir não executam a análise. Abrir lê a visão novamente e entrega somente sua definição absoluta por callback. Datas, fuso, policy, versões, filtros e `as_of` são preservados; não há conversão da query por formulário nem renovação de TTL ou conhecimento. A futura integração deve aplicar a definição ao draft e só executar por outra ação humana. Uma execução com prévia/run expirada deve conservar o erro explícito do contrato existente, sem fabricar nova data.

Permissões têm operações, datas e quota inicialmente vazias. A revisão mostra nome, versão, operações, validade exata e limite antes de confirmar o grant. Alterar um campo ou a versão invalida a revisão. Revogação tem ação humana clara e confirmação da permissão exibida. Exclusão exige confirmar nome e versão; o sucesso exige nova leitura indicando ausência.

A listagem de grants vem do servidor. `state: active` não habilita IA. `applicationStatus` é uma entrada da integração server-owned separada da listagem; a fase pura não calcula manifesto nem oferece aplicação de atualização/reversão. Quantidades exibidas são `max_applications` e `consumed` do DTO, sem saldo calculado ou limites de negócio inventados.

Issue sem resposta confiável interrompe o fluxo e bloqueia nova emissão até recuperação humana. Commit incerto consulta a mesma operação: se committed, faz readback; se pending, aguarda retomada humana explícita. A retomada reutiliza ID e conteúdo e relê a operação antes do commit. Listar pendências não confirma automaticamente nenhuma. Descarte explícito valida o conteúdo atual e verifica ausência depois. CAS conflitante conserva a operação para inspeção e permite reabrir a visão; não substitui o conteúdo silenciosamente.

O scope local obrigatório contém organização, ator proprietário e namespace da página. Ele não autentica ninguém e nunca entra no corpo das mutações. Troca de organização, ator na mesma organização ou página cancela solicitações e descarta respostas atrasadas. Troca de adapter na mesma identidade cancela as solicitações antigas e limpa as leituras, mas preserva a barreira de recuperação e o ID/conteúdo conhecidos. Forbidden fecha os dados e ações; trocar callback ou adapter não reabre a mesma identidade. O owner do servidor continua sendo a autoridade real.

## Desenho de integração aprovado antes do wiring

O cliente HTTP deverá satisfazer SavedViewsAdapter sem importar runtime server no bundle. A página deverá fornecer actorId resolvido por `access.user.id`, além de organizationId. O namespace de Workspace precisa conter ambos antes de habilitar a integração pessoal.

Abertura de uma visão de outra configuração precisa consultar `read_configuration` já contratado, validar organização/ID e compatibilidade da query, sem executar. Não depender da página atual do catálogo para reconhecer uma configuração salva. Canvas, cockpit, investigator, conversa e perguntas padrão continuam preservados.

O fluxo de aplicação por IA, preview/runs e revisão de definição é gate posterior. Readback histórico versus revisão corrente precisa ser revisto nesse gate; CRUD humano atual não altera a definição da visão existente.

## Prova local

Dados exclusivamente sintéticos, sem env ou serviços:

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run app/app/journey/_components/analytics/analytics-saved-views.test.ts app/app/journey/_components/analytics/AnalyticsSavedViews.test.tsx app/app/journey/_components/analytics/AnalyticsSavedViewPermissions.test.tsx
```

Resultado inicial: 24/24 testes. Cobertura: single-click salvar com issue antes de commit e readback; abrir sem mutação; issue incerto sem reissue; commit incerto recuperado por leitura; pending sem retry automático; recibo/visão incompatíveis; forbidden com retorno atrasado; troca de ator mesma organização e namespace; descarte/readback; CAS; recuperação de grant com alvo fresco; parâmetros vazios; microssegundos; invalidação de confirmação; revogação; exclusão; limpeza de rascunho; bloqueio após trocar adapter/callback; retomada do mesmo ID/conteúdo.

Lint focal nos seis arquivos, sem full typecheck/build ou testes de banco. Revisão limpa independente e integração ainda são gates separados.

## Packet de strings PT para owner D

A lista abaixo é extraída das chamadas `t(...)` dos dois componentes. Inclui chaves existentes para o owner deduplicar. Os nomes de visões e datas são dados, nunca chaves de tradução. Nenhuma alteração de dicionário foi feita aqui.

- `A definição ou permissão é inválida.`
- `A operação ainda precisa de confirmação. Reveja seu estado antes de continuar.`
- `A operação mudou. Consulte seu estado novamente.`
- `A permissão expirou.`
- `A visão mudou. Abra a definição novamente.`
- `A visão não está disponível. Consulte a lista novamente.`
- `A visão ou operação não está disponível.`
- `Abrir definição`
- `Ainda não vigente`
- `Aplicação por IA indisponível. Uma permissão vigente não habilita esse recurso.`
- `Aplicações utilizadas`
- `Atualizar visão`
- `Cancelar`
- `Conceder permissão`
- `Confirmar descarte`
- `Confirmar exclusão`
- `Confirmar permissão`
- `Confirmar retomada`
- `Confirmar revogação`
- `Conhecimento até`
- `Consultar operações pendentes`
- `Consultar permissões`
- `Consultar visões`
- `Descartar operação`
- `Descarte confirmado por nova consulta.`
- `Disponibilidade da IA ainda não confirmada.`
- `Disponibilidade da IA confirmada pelo servidor.`
- `Escolha operações, validade e limite para esta visão.`
- `Excluir esta visão e suas permissões?`
- `Excluir visão`
- `Expirada`
- `Filtros`
- `Fuso horário`
- `Informe datas absolutas em UTC, incluindo os microssegundos quando necessários.`
- `Máximo de aplicações`
- `Nenhuma operação pendente encontrada.`
- `Nenhuma permissão encontrada.`
- `Nenhuma visão encontrada.`
- `Nome da visão`
- `Não foi possível confirmar a reserva. Consulte as operações pendentes antes de continuar.`
- `Não foi possível confirmar o resultado agora.`
- `Não foi possível consultar as operações pendentes.`
- `Não foi possível consultar as permissões.`
- `Não foi possível consultar as visões.`
- `O limite permitido pelo servidor foi atingido.`
- `Operação confirmada por nova consulta.`
- `Permissões da visão`
- `Período`
- `Preencha operações, validade e limite válidos.`
- `Próximas operações`
- `Próximas permissões`
- `Próximas visões`
- `Referência da operação`
- `Referência da permissão`
- `Rever operação`
- `Reverter visão`
- `Revisar permissão`
- `Revogada`
- `Revogar permissão`
- `Salvar guarda a definição da análise. Abrir uma visão não executa a análise nem renova suas datas.`
- `Salvar visão`
- `Versão`
- `Vigente`
- `Visões pessoais`
- `Você não tem acesso às visões pessoais neste contexto.`
- `Válida a partir de`
- `Válida até`

## Recheck P2 da revisão independente

Três findings corrigidos apenas nesta allowlist:

1. **Adapter e mutação incerta:** removido o remount por geração do adapter. O hook conserva `uncertain_issue`/`recoverable`; uma mutação ainda busy vira recuperação com o ID/conteúdo já conhecidos ou incerteza sem ID. Callbacks e solicitações do adapter antigo são descartados, e a recuperação usa o novo adapter. Nova emissão continua bloqueada nessa identidade.
2. **Identidade estável:** hook e key React usam a tupla explícita `[organizationId, ownerId, scopeKey]`. Reordenar as propriedades de um objeto equivalente não reinicia o estado nem reabre forbidden. Esse bloqueio local é comportamento de interface, nunca autoridade de autenticação.
3. **Leituras anteriores à mutação:** início de mutação, recuperação e descarte invalida as lanes de views/pending/detail. Listas não iniciam enquanto a mutação está ocupada. O readback mantém sua própria lane; uma lista antiga que responde depois da exclusão/descarte não restaura itens removidos.

Prova final do delta: **32/32** nas três suítes e lint focal dos seis arquivos sem warnings. Oito regressões adicionais cobrem adapter após issue incerto, adapter durante issue sem ID, adapter durante commit com ID, identidade reordenada no hook, lista atrasada após delete, pendências atrasadas após descarte, trava de Salvar na UI após adapterchange e forbidden na UI após scope reordenado. Nenhuma string foi alterada ou adicionada nesta correção. Sem full typecheck, build, banco, runtime ou browser.

## Wiring candidato após aceite da fase pura

Integração autorizada e implementada sem novos endpoints. `page.tsx` passa `actorId: access.user.id`; WorkspaceClient preserva somente props serializáveis. A key do workspace é a tupla organização/ator, desmontando analytics e conversa ao trocar conta na mesma organização. Visões pessoais usam `scopeKey: journey.analytics.saved-views`, estável através de mudanças de run, configuração e filtros.

O componente pessoal permanece montado enquanto muda o recorte. Em negação analítica a seção é oculta e o adapter muda de geração para cancelar leituras, preservando a barreira de recuperação. Forbidden proveniente de visões ou capabilities fecha também o contexto analítico, sem reabertura incidental por troca de adapter. Isso é bloqueio local; autenticação e autorização continuam exclusivamente server-owned.

`readConfigurationById` usa a mesma operação HTTP `read_configuration`, validando ID e organização do DTO, sem inventar versão de configuração nem enviar owner/ator como autoridade. Abrir definição consulta essa configuração mesmo fora da página atual do catálogo. A opção exibida nasce apenas dos labels e versão dessa leitura fresca. Compatibilidade verifica páginas, conexão e todos os campos da policy, independentemente da ordem de chaves; divergência de time_basis continua inválida.

A definição carregada é imutável e substitui os controls de data por um resumo readonly. Executar é outra ação humana e relê a configuração antes da consulta; timestamps com microssegundos, filtros e ordem, policy e as_of são preservados. `Preparar nova consulta` abandona esse modo e cria draft vazio. Um callback de abertura atrasado não substitui uma nova consulta já escolhida. Erro run_expired continua explícito e uma tentativa posterior conserva a query, sem renovar as_of.

Filtros aplicados pelo Investigator afetam o resultado atual sem modificar a definição originalmente carregada. O formulário Salvar recebe a query do resultado atual quando houver resultado, com seu resumo explícito; salvar cria outra visão e nunca altera implicitamente a visão aberta. Perguntas padrão, canvas, cockpit, investigator e conversa mantêm suas fronteiras existentes.

Capabilities são lidas no cliente aceito. Estado unavailable vem do servidor; falha não é convertida em disponibilidade e grant ativo não estabelece capacidade. Resposta atrasada de capability após troca de ator é descartada.

### Allowlist do wiring

Em `app/app/journey/_components/analytics/`:

- `AnalyticsWorkspace.tsx`, `AnalyticsWorkspace.test.tsx`;
- `AnalyticsWorkspaceClient.tsx`, `AnalyticsWorkspaceClient.test.tsx`;
- `AnalyticsWorkspace.saved-views.test.tsx` (novo teste de integração sintética);
- `analytics-workspace.ts`, `analytics-workspace.test.ts`;
- `analytics-client.ts`, `analytics-client.test.ts` (extensão de leitura de configuração existente).

Além desses: `app/app/journey/page.tsx`, `app/app/journey/page.test.tsx` e este documento. O único delta adicional autorizado na fase pura foi `analytics-saved-views.test.ts`: assertion não nula no índice de invocationCallOrder depois de provar exactlyOnce, para corrigir diagnóstico TypeScript sem retirar a verificação de ordem. Os demais arquivos puros e o cliente HTTP T11 aceito não foram alterados.

### Prova do wiring

**104/104 testes em nove suítes**, usando TEST_LOAD_LOCAL_ENV=false e shell login:false. Inclui as cinco suítes legadas workspace/client/page, três suítes puras T11 e a nova integração (dez casos). Casos novos: abertura fora do catálogo, query absoluta com microssegundos, execução humana, novo draft vazio, expiração sem renovação, troca de ator durante leitura, forbidden pessoal global, pendência incerta através de mudança de recorte, capability atrasada, policy incompatível, filtro humano sem alterar definição e abertura atrasada após nova consulta.

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run app/app/journey/_components/analytics/AnalyticsWorkspace.saved-views.test.tsx app/app/journey/_components/analytics/AnalyticsWorkspace.test.tsx app/app/journey/_components/analytics/AnalyticsWorkspaceClient.test.tsx app/app/journey/_components/analytics/analytics-workspace.test.ts app/app/journey/_components/analytics/analytics-client.test.ts app/app/journey/_components/analytics/analytics-saved-views.test.ts app/app/journey/_components/analytics/AnalyticsSavedViews.test.tsx app/app/journey/_components/analytics/AnalyticsSavedViewPermissions.test.tsx app/app/journey/page.test.tsx
```

Lint focal dos doze arquivos TS/TSX do delta passou sem warnings. TypeScript focal via Compiler API usou esses doze roots, opções lidas de tsconfig.typecheck.json, noEmit:true e incremental:false: **zero diagnósticos focais e zero nas dependências importadas**. Não foi executado full typecheck do projeto. Sem build, banco, navegador ou runtime.

### Acréscimo ao packet PT para D

- `Preparar nova consulta`
- `Definição carregada sem alterar datas ou filtros. Execute quando quiser consultar os resultados.`

As 67 chaves anteriores permaneceram inalteradas. Dicionários continuam fora da allowlist deste executor.
