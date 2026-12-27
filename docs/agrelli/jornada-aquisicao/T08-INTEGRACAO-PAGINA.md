# T08 — conexão da página ao workspace analítico

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Montagem da página não demonstra API/PG/tenant disponíveis. Contratos delimitados: [J026](tasks/TASK-J026.md), [J029](tasks/TASK-J029.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: implementação e validação local de composição/contrato. Não constitui prova de navegação autenticada, execução HTTP real, banco ativo ou aceite de UX no navegador.

## Fronteiras e composição

| Concern                       | Antes                                                                               | Agora                                                                                                                 | Risco / prova                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Autorização                   | `page.tsx` usa requireAuth + org snapshot                                           | `requireRole("agent", { resource: "journey_analytics" })` canônico no servidor                                        | Negação/erro não montam workspace; auth ausente mantém redirect canônico                              |
| Organização/idioma            | server resolve user e active org separadamente                                      | Sucesso do guard fornece org + `AuthUser.idioma`; falha usa requireAuth somente para idioma/redirect                  | Props serializáveis somente organizationId + locale; nenhuma função/credencial/user completo          |
| Tradução                      | função `t` usada apenas no servidor                                                 | Página traduz seu chrome; `AnalyticsWorkspaceClient.tsx` cria t com traduzir no cliente e callback estável por locale | Teste PT/ES, troca de idioma e identidade do callback                                                 |
| Dados principais              | persisted-read-model, janela móvel sete dias e limite 500 fatos; Radar/grafo legado | `AnalyticsWorkspace` congelado com catálogo/consulta explícitos e cliente HTTP real                                   | Spy confirma nenhum readPersistedJourney chamado; testes congelados analytics permanecem verdes       |
| Estado/orquestração           | página concentra composição baseada no model legado                                 | Cliente/hook congelados continuam donos de estados, filtros, callback reads e invalidação                             | Nenhuma edição na fatia T08-I/P3; nenhuma escolha/default de política/período/config criada na página |
| Shell, marca, CSS, primitives | existentes                                                                          | preservados; importa stylesheet atual, usa Button/Card e classes existentes                                           | Não editar tokens/CSS/nav/global; T12 precisa medir composição, overflow e padding                    |
| FP360                         | links explorer/contexto                                                             | mesmos destinos preservados                                                                                           | Teste confirma hrefs; fatos retidos não recebem dados live FP360 por atalho                           |

O DESIGN vigente lido nesta fatia é 2.4, não o apontamento histórico 2.3. AGX Media 03A, sidebar e chrome continuam nos owners atuais. O título usa a chave já existente “Jornada de aquisição”; o subtítulo conserva a distinção entre navegador e pessoa. A página não serializa callbacks, componentes server de tradução, políticas, configuração padrão ou resultado sintético.

Falhas 403 mostram a chave existente “Sem acesso a esta análise.”; demais falhas do guard mostram “Não foi possível carregar a análise.”. A página não lê nem apresenta error.message/details do backend. Na falta de autenticação, requireAuth mantém o redirect existente. A API ainda revalida cada operação; montar um cliente após guard não substitui autorização no servidor.

## Arquivos da fatia

- `app/app/journey/page.tsx` e `page.test.tsx`.
- `app/app/journey/_components/analytics/AnalyticsWorkspaceClient.tsx` e `.test.tsx`.
- Este documento.

Nenhuma frase PT nova: título, subtítulo, links, atualização e estados de erro reutilizam chaves existentes no dicionário. Textos da fatia I anterior continuam listados em T08-INTEGRACAO para o owner D; este wrapper não redefine os labels dinâmicos.

## Checks e limites

Testes da página mockam exclusivamente auth/guard, leitura legada e fronteira de componente cliente; comprovam role/resource canônicos, serialização, links, idioma ES, negação 403, falha 500 e redirect. Teste do wrapper mocka workspace para comprovar tradução PT/ES sem fetch/serviço. Testes analytics anteriores cobrem o fluxo do cliente com respostas sintéticas locais. ESLint e TypeScript focado incluem estes novos consumidores. Resultados e hashes finais são entregues no freeze ao root.

Não executar build, E2E, browser, banco, serviço, instalação ou leitura de env nesta fatia. Root permanece dono da prova operacional T07/T12 e do aceite final de UX. Preservar o alerta sobre os harnesses legados documentado em T08-INTEGRACAO. IA/histórico ficam indisponíveis honestamente até o contrato/canal T09 e renderer humano autorizados. Uma composição local verde não comprova que o catálogo já exista no banco ativo.
