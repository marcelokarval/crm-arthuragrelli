# Plataforma Agrelli — guia de leitura

**Direção aprovada, com fatias locais de composição e qualificação registradas.** Este guia conecta a documentação de produto aos deltas no OpenSpec. As provas parciais estão em [Testes](TESTES.md); decisões e provas pendentes, no [desenho](../../../openspec/changes/consolidar-plataforma-agrelli/design.md). Isso não comprova adoção pelos consumidores, migração ou implantação, nem habilita integrações reais.

## DEV nativo em PGlite

O dashboard Agrelli nunca esteve em produção. Reaproveitar sua composição, telas e comportamentos demonstráveis com **zero dados e contas a importar**. A [decisão sucessora de DEV](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#janelas-e-provas-independentes) prevê PGlite persistente na pasta do projeto, com um proprietário TypeScript e [DataPort autenticada por socket Unix privado](SDD.md#transporte-e-retomada-f113). O [ADR](ADR-PGLITE.md) preserva a decisão de banco único sem servidor SQL adicional; a DataPort é o transporte de negócio, não um servidor de protocolo PostgreSQL.

Seguir [adaptação de schema e substituição de dependências](MIGRACAO.md#dev-nativo--schema-e-substituição-por-consumidor) e [composição e provas](TESTES.md#contratos-e-recuperação-no-pglite). Instalação vazia, atualização e reabertura são distintas; preservar o que foi criado no próprio DEV. Sem corte de banco, pacote offline da origem ou fallback. O [envelope G2](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#g2-v1--proposta-de-referência-futura) é referência futura, sem dimensionar ou exigir carga no DEV. A [topologia local anterior](../../runbooks/agrelli-develop.md) é referência datada; [transição de canal](TRANSICAO.md) e autonomia têm provas próprias.

## Leitura por responsabilidade

1. [Visão de produto — do primeiro contato à resolução](VISAO.md)
2. [PRD — jornadas, resultados e critérios de produto](PRD.md)
3. [SDD — arquitetura e fronteiras de execução](SDD.md)
4. [ADR — PostgreSQL embarcado via PGlite](ADR-PGLITE.md)
5. [Modelo lógico — identidade, temporalidade e propriedade](DADOS.md)
6. [Adaptação de schema e retirada de dependências Supabase](MIGRACAO.md#dev-nativo--schema-e-substituição-por-consumidor)
7. [SDD — Central de Integrações TypeScript](INTEGRACOES.md)
8. [Contrato de transição — DataCrazy em TypeScript](DATACRAZY.md)
9. [Contrato de destino — Chatwoot em TypeScript](CHATWOOT.md)
10. [Contrato comum de agentes e seleção de rota](HERMES.md#responsabilidades-e-identidade) — o CRM governa o caso; gateway e Thor/default se aplicam às rotas Hermes.
11. [SDD — Yasmim Duarte, colaboradora e atendimento](YASMIM.md#fluxo-completo-do-copiloto) — entrada do atendente pelo piloto privado, contrato-alvo direto via OpenChamber/OpenCode, sem ponte Hermes/OpenBot ou fallback; prova nativa pendente.
12. [Matriz de autorização e autonomia](PERMISSOES.md)
13. [Estratégia de testes e decisão de promoção](TESTES.md)
14. [Preparação DEV e transição futura por rota de canal](TRANSICAO.md)
15. [Runbooks propostos — operação e incidentes](RUNBOOKS.md)
16. [Mapa de fontes — o que muda e o que permanece](FONTES.md)

## Planejamento canônico

[Discussão](../../../openspec/changes/consolidar-plataforma-agrelli/brainstorm.md) → [Proposta](../../../openspec/changes/consolidar-plataforma-agrelli/proposal.md) → [Desenho](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) → [Tarefas](../../../openspec/changes/consolidar-plataforma-agrelli/tasks.md) → [Microcontratos](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md). Os IDs `F5.06` do plano humano correspondem a `5.06` no bridge. Só `tasks.md` contém o estado das tarefas. Mudança `consolidar-plataforma-agrelli`; especificações abaixo são deltas, não a baseline implantada.

| Especificação | Objeto |
|---|---|
| [plataforma-agrelli](../../../openspec/changes/consolidar-plataforma-agrelli/specs/plataforma-agrelli/spec.md) | Visão modular, origem de fatos e limites entre projetos |
| [pglite-central](../../../openspec/changes/consolidar-plataforma-agrelli/specs/pglite-central/spec.md) | PostgreSQL embarcado, proprietário do volume, transações e recuperação |
| [servicos-independentes](../../../openspec/changes/consolidar-plataforma-agrelli/specs/servicos-independentes/spec.md) | Identidade, mídia, API e tempo real sem Supabase |
| [central-integracoes](../../../openspec/changes/consolidar-plataforma-agrelli/specs/central-integracoes/spec.md) | Conexões, autorização, sincronização, recibos e diagnóstico |
| [atendimento-omnichannel](../../../openspec/changes/consolidar-plataforma-agrelli/specs/atendimento-omnichannel/spec.md) | Identidade, canais, demandas e continuidade sem misturar públicos |
| [datacrazy-typescript](../../../openspec/changes/consolidar-plataforma-agrelli/specs/datacrazy-typescript/spec.md) | Transição do plugin para cliente e adapter próprios |
| [chatwoot-typescript](../../../openspec/changes/consolidar-plataforma-agrelli/specs/chatwoot-typescript/spec.md) | Mensageria de destino com privacidade e mudança de responsabilidade |
| [contexto-relacionamento](../../../openspec/changes/consolidar-plataforma-agrelli/specs/contexto-relacionamento/spec.md) | Projeções de contexto e memória por atendimento |
| [agentes-governados](../../../openspec/changes/consolidar-plataforma-agrelli/specs/agentes-governados/spec.md) | Um executor por turno. Piloto direto da Yasmim em D4; [especialistas privados em D5](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#d5--especialistas-de-atendimento-no-opencode), com triagem Jev e [provas próprias](TESTES.md#especialistas-privados-no-opencode) ainda pendentes. |
| [copiloto-yasmim](../../../openspec/changes/consolidar-plataforma-agrelli/specs/copiloto-yasmim/spec.md) | Colaboração privada, diagnóstico administrativo e aprovação |
| [aplicacoes-typeform](../../../openspec/changes/consolidar-plataforma-agrelli/specs/aplicacoes-typeform/spec.md) | Submissão, reaplicação, qualificação e origem |
| [agenda-google](../../../openspec/changes/consolidar-plataforma-agrelli/specs/agenda-google/spec.md) | Disponibilidade e reserva por calendário |
| [reunioes-meet](../../../openspec/changes/consolidar-plataforma-agrelli/specs/reunioes-meet/spec.md) | Conferência vinculada a compromisso confirmado |
| [comunicacao-telnyx](../../../openspec/changes/consolidar-plataforma-agrelli/specs/comunicacao-telnyx/spec.md) | SMS, MMS, voz e eventos por perna |
| [correio-gmail](../../../openspec/changes/consolidar-plataforma-agrelli/specs/correio-gmail/spec.md) | Rascunho e continuidade de e-mail |
| [alunos-curseduca](../../../openspec/changes/consolidar-plataforma-agrelli/specs/alunos-curseduca/spec.md) | Matrículas, acesso e conteúdo em superfície aprovada |
| [financeiro-stripe](../../../openspec/changes/consolidar-plataforma-agrelli/specs/financeiro-stripe/spec.md) | Pagamentos, assinaturas e distinção entre contrato e recebimento |
| [atribuicao-meta](../../../openspec/changes/consolidar-plataforma-agrelli/specs/atribuicao-meta/spec.md) | Mídia, gasto, jornada e limites de conversão |
| [atribuicao-google](../../../openspec/changes/consolidar-plataforma-agrelli/specs/atribuicao-google/spec.md) | Atribuição de campanha sem duplicar gasto |
| [conhecimento-curado](../../../openspec/changes/consolidar-plataforma-agrelli/specs/conhecimento-curado/spec.md) | Uso de conteúdo aprovado com proveniência |
| [fluxos-manychat](../../../openspec/changes/consolidar-plataforma-agrelli/specs/fluxos-manychat/spec.md) | Handoff de automações sem disparo concorrente |
| [nutricao-mautic](../../../openspec/changes/consolidar-plataforma-agrelli/specs/nutricao-mautic/spec.md) | Elegibilidade, supressão e confirmação de nutrição |
| [orquestracao-n8n](../../../openspec/changes/consolidar-plataforma-agrelli/specs/orquestracao-n8n/spec.md) | Propriedade dos fluxos e desativação seletiva |
| [operacoes-imobiliarias](../../../openspec/changes/consolidar-plataforma-agrelli/specs/operacoes-imobiliarias/spec.md) | Triagem, vínculo e encaminhamento sem contaminar o CRM comercial |
| [atendimento-publico](../../../openspec/changes/consolidar-plataforma-agrelli/specs/atendimento-publico/spec.md) | Progressão da autonomia por risco e canal |
| [transicao-operacional](../../../openspec/changes/consolidar-plataforma-agrelli/specs/transicao-operacional/spec.md) | Migração, reversão e retirada de dependências |

[Voltar ao índice do projeto](../../index.md). Ao arquivar a mudança, revisar os destinos destes links e os consumidores antes de promover a nova referência.
