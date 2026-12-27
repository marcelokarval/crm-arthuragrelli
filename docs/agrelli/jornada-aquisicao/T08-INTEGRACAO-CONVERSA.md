# T08/T09 — conversa persistente na Jornada

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Conversa, recuperação e navegação a outro run não fecham no teste isolado. Contratos delimitados: [J031](tasks/TASK-J031.md), [J035](tasks/TASK-J035.md), [J036](tasks/TASK-J036.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: candidato de integração frontend congelado para revisão independente. Canal C, cliente HTTP e presenter são dependências com revisão própria. Não afirma runtime autenticado, navegador, provider real, banco ativo ou produção.

## Fronteira e composição

AnalyticsWorkspace instancia o cliente conversacional aceito e fornece contexto composto pelo run autorizado e versão da configuração. O cliente HTTP analítico ganha apenas readRun, operação read_run existente; schemas de resultado permanecem browser-safe, sem importar transport/runtime de servidor. Nenhum principal, organização ou papel é enviado como autoridade.

AnalyticsContextPanel preserva investigação contextual e compõe AnalyticsConversation, que usa useAnalyticsConversation para carregar histórico, emitir a reserva antes da pergunta e consumir o recibo. O sucesso de ask é seguido por leitura autorizada do histórico. Answer.run_id e context_run_id continuam A; métricas/evidências podem referenciar B. Nunca renderiza answer.text. AnalyticsAnswerBlocks aceito apresenta blocos tipados com labelsByRun obtidos do metadata autorizado; mesmas páginas em runs diferentes mantêm nomes separados. HTML/Markdown continua texto React. Turnos anteriores ficam recolhíveis por details nativo, com o último aberto; conteúdo não é removido nem truncado.

A conversa complementa canvas, cockpit, Investigator e catálogo de perguntas padrão. Sem alterações em página, shell, navegação, CSS, tokens, primitives, marca ou presenter aceito. O limite da pergunta vem do contrato (2.000); a UI não calcula saldo de reservas a partir do número de turnos committed. Não cria template, promoção, SQL ou ação comercial.

## Emissão, recuperação e gates

- History independe da disponibilidade do modelo. Provider failure mantém histórico autorizado e oferece retry da mesma emissão/pergunta.
- Reserva conhecida permanece com ID/pergunta fixos; mudar o texto não converte retry em novo turno. Nenhum retry automático chama issue.
- Emissão interrompida/indisponível sem recibo deixa estado incerto e exige ação explícita de reabrir histórico antes de nova tentativa; alerta que a reserva pode continuar ocupando limite.
- CAS exige reabrir histórico. Reabrir é ação humana, não retry escondido. Content rejected orienta revisar a pergunta após essa recuperação explícita.
- Forbidden oculta tudo e mantém o gate mesmo se callbacks forem removidos/repostos. Expiração de dependência oculta toda narrativa/turnos/seleção. not_found também falha conservadoramente como contexto expirado.
- Para voltar a mostrar apenas A após expiração de B, “Reabrir análise original” exige read_run A fresco, compara snapshot e deixa a conversa antiga oculta. Se A também expirar, não reabre; nova consulta é necessária. Falha transitória não autoriza reutilizar envelope antigo.
- Gerações e AbortController descartam sucesso/erro/forbidden atrasados depois de troca de contexto, namespace, adaptadores ou unmount. Evidência citada não pode ser aberta enquanto existe envio ou reserva pendente.

## Evidência de outro run

AnalyticsReferencedInvestigation recebe uma referência tipada da resposta e executa read_run B fresco antes de evidências. Confere snapshot completo, incluindo tenant/conexão/query/versões, factset e digests. Comparação normaliza somente representação temporal com microssegundos, UUIDs e ordem de chaves de objetos; ordem de arrays continua significativa. Diferença real de um microssegundo, métricas, digests ou query falha fechada.

Labels B vêm do metadata B, nunca do catálogo de A por conveniência. Paginação de evidências e fatos conserva o run B e seus próprios cursores; cada paginação de evidência faz nova leitura de B. Proveniência preserva os detalhes do presenter aceito em details nativo: run, coorte, fuso, conhecimento, janela/política/base temporal, alvo, cobertura e seleção. A conversa no servidor permanece A. Retorno normal exige read_run A e history A antes de reexibir; dependência expirada ativa o gate acima. A capability de evidência removida durante essa visão não revela A silenciosamente.

## Correspondência dos testes anteriores

Os cenários existentes de JourneyAnalytics foram mantidos, incluindo canvas/Investigator, namespace de organização/conexão, atraso de evidência/fatos, limpar filtros, paginação, refresh rejeitado e gate persistente após troca/remoção de capability. Fixtures históricas de conversa foram projetadas no contrato atual por materializeAnalyticsAnswer no teste; o componente nunca recebe o formato antigo text-only. Casos anteriores A→B→A, histórico removido, histórico atrasado, resposta atrasada, novo turno persistido e troca de adapter continuam no mesmo arquivo. Agora esperam o início da chamada antes de simular uma resposta atrasada.

Novos testes do hook cobrem issue antes de ask, recibo/pergunta idênticos, reserva incerta, CAS, provider failure, forbidden/expiry e namespace. Testes de componentes cobrem React text, metadados por run, maxLength, adapter swap, B/cursor/fatos próprios e retorno. A integração JourneyAnalytics prova B→read_run A+history A, B expirado→A fresco sem histórico e forbidden global persistente. O cliente analítico testa read_run sem autoridade e correlação ID/tenant/abort. O helper testa nomes divergentes por run e equivalência .000Z/.000000Z sem perder 1µs.

## Prova e limites

Prova final: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run app/app/journey/_components/analytics app/app/journey/page.test.tsx`: 19 arquivos, 229/229 testes, exit 0. Após ajuste de summary nativo solicitado pelo root e normalização imutável de not_found, `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run app/app/journey/_components/analytics/AnalyticsConversation.test.tsx app/app/journey/_components/analytics/analytics-conversation.test.ts`: 10/10, exit 0, incluindo novo caso de turnos recolhidos. ESLint dos 16 arquivos TS/TSX tocados passou sem warnings; deltas hook/summary também foram lintados após correção. `TEST_LOAD_LOCAL_ENV=false pnpm exec tsc --noEmit -p tsconfig.typecheck.json --incremental false`: exit 0 na repetição final. Rodada intermediária encontrou dois erros de narrowing na normalização not_found por reatribuição de parâmetro; corrigidos com const imutável. Todos os comandos usaram login:false. Hashes finais acompanham o freeze ao root; nenhuma aprovação independente é presumida. Nenhum env, credencial, dado real, banco/invariant, instalação, servidor, rede/provider, Git ou browser foi utilizado. T07/T12 permanecem donos da prova operacional e de layout/locale no navegador. Dicionário é owner separado; o pacote abaixo deve ser reconciliado antes de aceite visual.

Sistema Vivo: entrada = workspace autenticado/contexto e cliente C; saída = blocos tipados e evidência/fatos B; registro = store/receipt C/B, não armazenamento local duplicado; tela/porta = Jornada existente; recuperação = retries explícitos e nova consulta quando expirada; configuração = provider panel existente via C; laço = revalidação/readback e testes/revisão, sem autoaprendizagem ou ação externa.

## Pacote PT para owner D

Chaves novas ou reutilizadas nesta fatia; dados do catálogo e IDs não são traduzidos. Runtime ES continua pendente de prova de navegador.

- "A conversa foi alterada. Reabra o histórico antes de continuar."
- "A evidência abaixo pertence à análise citada. A conversa mantém o recorte original."
- "A evidência não está mais disponível."
- "A IA está indisponível agora. O histórico autorizado permanece disponível."
- "Evidência da resposta"
- "Não foi possível carregar a evidência."
- "Não foi possível concluir a pergunta. Você pode tentar novamente com a mesma pergunta."
- "Não foi possível confirmar a reserva da pergunta. Reabra o histórico antes de iniciar outra tentativa; a reserva anterior pode continuar contando no limite."
- "Não foi possível revalidar a análise original."
- "O limite desta conversa foi atingido. Inicie uma nova análise para continuar."
- "Preparando resposta para esta pergunta."
- "Proveniência da evidência"
- "Reabrir análise original"
- "Reabrir histórico"
- "Reabrir histórico antes de outra pergunta"
- "Revalidando a análise citada."
- "Revise a pergunta para remover informações sensíveis antes de continuar."
- "Tentar carregar evidência novamente"
- "Tentar novamente a mesma pergunta"
- "Uma análise desta conversa expirou. O histórico completo foi ocultado."
- "Voltar à análise original"

## Delta após revisão independente — fatos B ausentes

Achado P2 confirmado pelo root: read_run/evidence tratavam not_found como contexto fechado, mas o callback de fatos de B deixava evidência/proveniência visíveis. Corrigido somente esse ramo em AnalyticsReferencedInvestigation: not_found aciona block(run_expired), invalida a geração e remove run/seleção/evidência. O retorno original not_found não dispara um segundo callback do componente de fatos; o teste confirma onBlocked exatamente uma vez.

Novo teste do componente comprova remoção de Investigator, detalhes dos fatos, labels e proveniência. Novo teste integrado comprova remoção de canvas/cockpit/narrativa, clique explícito em reabrir A, read_run A pendente sem reaproveitar envelope e restauração somente após resposta fresca; a conversa antiga permanece oculta, sem novo history. Nenhum DTO, cliente, hook, presenter, token ou texto traduzível foi alterado.

Prova do delta, login:false e TEST_LOAD_LOCAL_ENV=false: ESLint dos três arquivos TSX/test exit 0; `pnpm exec vitest run app/app/journey/_components/analytics/AnalyticsReferencedInvestigation.test.tsx app/app/journey/_components/analytics/JourneyAnalytics.test.tsx`: 51/51, exit 0. Os 13 arquivos restantes do freeze original preservam SHA-256. Sem full TypeScript adicional, banco, runtime ou navegador, conforme recorte autorizado. Recheck independente permanece com o root.
