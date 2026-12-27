## ADDED Requirements

### Requirement: Cobertura dos doze módulos

Rule: BR-MAPA
Decision: approved

A plataforma SHALL vincular cada decisão funcional a público, entrada, responsável e resultado mensurável, sem duplicar o menu.

Base: plano aceito por Marcelo, F0.01. A aprovação do contrato não concede execução externa.

#### Scenario: Um gestor abre uma demanda pelo módulo de relacionamento

Scenario ID: AC-MAPA-1

- **WHEN** um gestor abre uma demanda pelo módulo de relacionamento
- **THEN** o mesmo identificador abre o atendimento autorizado e mostra dono e próximo passo.

#### Scenario: Um observador sem escopo usa o mesmo link

Scenario ID: AC-MAPA-2

- **WHEN** um observador sem escopo usa o mesmo link
- **THEN** nenhum dado ou ação privilegiada é retornado, mesmo com a rota conhecida.

#### Scenario: O produto é aberto em janela estreita

Scenario ID: AC-MAPA-3

- **WHEN** o produto é aberto em janela estreita
- **THEN** preservar hierarquia modular e navegação por teclado sem menus principais duplicados.

#### Scenario: Operador e administrador consultam o percurso de uma capacidade disponível

Scenario ID: AC-MAPA-4

- **WHEN** se conferem os pares de operador e admin dos doze módulos e se exercita, com concessões sintéticas distintas, cada trecho reaproveitável dentro do recorte
- **THEN** cada trecho conduz pelo dashboard ao resultado autorizado que sua entrada cobre, com evidência, dono, exceção e próximo passo, sem duplicar menu ou conceder acesso adicional. Em cobertura parcial, provar somente o trecho demonstrável e conferir o restante pelo AC-MAPA-5.

###### Percursos de produto

O [mapa do checkout](../../../../../docs/agrelli/plataforma/VISAO.md#f001--mapa-de-cobertura-no-checkout) identifica entradas existentes e lacunas. Os percursos são contratos-alvo e fornecem casos para AC-MAPA-4/5. “Admin” significa administração com concessão vigente, e o dono é o responsável pela capacidade, não um novo papel de acesso. Reutilizar entradas, navegação e comportamentos demonstrados no dashboard. Uma lacuna de entrada não justifica criar rota, clonar menu ou atribuir dados a uma pessoa. O [desenho](../../design.md#recortes-de-produto-e-condições-de-ativação) distingue DEV, contratos posteriores e decisões pendentes.

As entradas abaixo se apoiam no [catálogo de navegação](../../../../../lib/navigation/catalogo.ts) e nas páginas indicadas. **AC4** delimita o trecho reaproveitável a provar; **AC5** identifica a lacuna e quem a resolve. Um par parcial tem as duas indicações. A existência de rota, link ou guard é evidência de fonte, não prova de runtime nem concessão no destino. Para a reconciliação futura da Visão, usar os IDs `01–12` e os dois públicos de cada linha.

###### 01. Aquisição e Marketing

- **Operador:** em Jornada ou Meta Ads, seleciona conta, coorte e período, compara origens e abre a evidência no mesmo recorte. **Admin:** inspeciona conexão, cobertura, frescor e revisão da mídia. **Dono:** CRM/Jornada e Marketing, cada qual na sua fonte.
- **Entrada → resultado:** chegadas demonstradas CP/FP360 e fatos de mídia em grãos próprios → trajetória, atribuição sustentada e gasto por conta, anúncio, data e moeda. Duas chegadas do mesmo anúncio não duplicam gasto. Sem vínculo verificável, a UTM fica não atribuída; chegar ao formulário não prova submissão nem autoriza CAPI.
- **Próxima ação e reúso:** investigar origem ou cobertura. Preservar Meta em leitura e o recorte VSL2; tráfego residual fica separado do denominador e VSL3 segue o contrato próprio. [Jornada](../../../../../docs/agrelli/jornada-aquisicao/SDD.md) · [Meta](../atribuicao-meta/spec.md) · [Google Ads](../atribuicao-google/spec.md).
- **Entrada do operador:** AC4 — [Jornada](../../../../../app/app/journey/page.tsx) (`/app/journey`) cobre o pré-formulário; [Meta Ads](../../../../../app/app/ads/meta/page.tsx) (`/app/ads/meta`) cobre leitura de mídia sob o guard existente. AC5 — conciliar atribuição e cobertura de todas as fontes; CRM/Jornada e Marketing.
- **Entrada do admin:** AC4 — [Configurações de Meta Ads](../../../../../app/app/settings/meta-ads/page.tsx) (`/app/settings/meta-ads`) cobre conexão Meta de leitura. AC5 — cobertura, frescor e revisão das demais fontes; Marketing e CRM/Jornada.

###### 02. Identidade e Inteligência

- **Operador:** investiga a seleção no Investigator e volta ao canvas da Jornada. Usa o Explorer separadamente para consultar contexto técnico. **Admin:** revê evidência e vigência do vínculo; revisão ou separação conserva o histórico. **Dono:** CRM/Jornada para identidade técnica; dono da fonte humana autorizada para o vínculo nominal.
- **Entrada → resultado:** evento do provedor mais evidência independente de chegada do CP → pseudônimo técnico; somente evidência humana elegível em fase autorizada pode sustentar vínculo nominal. Contato confirmado em canal vinculado pode compor dossiê no escopo concedido; navegador, nome ou telefone compartilhado não fundem pessoas nem liberam histórico de aplicação.
- **Próxima ação e reúso:** investigar divergência ou pedir a evidência mínima. Preservar DTO v1 e a semântica distinta do FP360; Radar de Risco de demandas não substitui o explorer técnico. [Fingerprint](../../../../../docs/agrelli/fingerprint-context-contract.md) · [Dossiê](../contexto-relacionamento/spec.md#requirement-dossiê-por-identidade-sustentada).
- **Entrada do operador:** AC4 — o [Investigator](../../../../../app/app/journey/_components/analytics/JourneyAnalytics.tsx#L452-L479) recebe a seleção do cockpit; ao [voltar](../../../../../app/app/journey/_components/analytics/JourneyAnalytics.tsx#L188-L194), limpa a seleção da investigação e devolve o foco ao canvas. O [atalho da Jornada](../../../../../app/app/journey/page.tsx#L28-L34) abre o Explorer sem carregar essa seleção; o [retorno do Explorer](../../../../../app/app/journey/fingerprint/explorer/page.tsx#L85-L87) leva ao contexto da aquisição. AC5 — preservar o mesmo recorte na ida e volta pelo Explorer ainda não foi demonstrado; CRM/Jornada. O vínculo humano segue pendente com CRM/Identidade e o dono da fonte humana.
- **Entrada do admin:** AC5 — não identificada entrada própria para revisar, separar ou aprovar vínculo humano; o Explorer permite somente a leitura técnica concedida. CRM/Identidade e dono da fonte humana, conforme a autoridade vigente.

###### 03. Aplicações e Qualificação

- **Operador SDR:** consulta submissão, reaplicações e avaliação vigente lado a lado. **Admin:** confere produto, formulário, versão e vigência da regra na fonte competente. **Dono:** Operação Comercial para a política; integração Typeform para o fato admitido. Entrada dedicada de aplicações ainda não demonstrada.
- **Entrada → resultado:** submissão autorizada e verificada → uma Application por ocorrência; avaliações separadas, com alvo, produto, versão, origem e vigência. DQ, Lead, MQL e MQLS não se confundem com temperatura nem com validação explícita de SQL. Novo token válido conserva a aplicação anterior; replay não duplica fato, lead, SMS ou etapa. O fato pode permanecer sem vínculo humano e sem acesso nominal ao histórico; MQLS sem confirmação mantém SQL pendente.
- **Próxima ação e reúso:** comparar avaliações, esclarecer o vínculo ou encaminhar ao SDR conforme regra comprovada. Preservar histórico e decisão humana; importador histórico, webhook genérico e chegada pré-formulário não são o adapter nem exigem importar dados. [Typeform](../aplicacoes-typeform/spec.md) · [Classificação](../contexto-relacionamento/spec.md#requirement-classificação-com-evidência).
- **Entrada do operador:** AC4 — [Jornada](../../../../../app/app/journey/page.tsx) (`/app/journey`) cobre somente até a página do formulário. AC5 — entrada de submissões e reaplicações e comparação de avaliações; Operação Comercial e responsável pela integração Typeform.
- **Entrada do admin:** AC5 — [Produtos](../../../../../app/app/products/page.tsx) (`/app/products`) é catálogo/preço e [Webhooks](../../../../../app/app/webhooks/page.tsx) (`/app/webhooks`) é genérico; não demonstram gestão da matriz produto–formulário–regra. Operação Comercial e responsável pela integração Typeform, sob G5.

###### 04. Relacionamento e CRM

- **Operador:** no hub CRM, contato ou Kanban, seleciona a demanda, lê dono, próxima ação, prazo quando pactuado e timeline; abre a conversa vinculada. **Admin:** revisa etapas, campos e vocabulário na configuração existente de pipelines. **Dono:** CRM e responsável pela demanda comercial ou de suporte.
- **Entrada → resultado:** vínculo confirmado, oportunidade e atividade → dossiê com obrigações separadas. A mesma pessoa pode ter negociação e suporte com donos distintos; fechar conversa não resolve a demanda. Encerrar uma demanda cancela somente sua continuação.
- **Próxima ação e reúso:** atribuir ou resolver a obrigação selecionada com desfecho registrável. Preservar P-01–P-07: pipeline imutável da oportunidade, etapa de fechamento, motivo de perda, reabertura auditada, ordenação e duplicação de estrutura sem clonar leads. P-08 não decide deduplicação de reaplicações; vínculo com o CRM não promove toda primeira conversa a lead como na origem. [Regras P/AT](../../../../../docs/business-rules/00-business-rules-catalog.md#4-pipeline--lead-p) · [Spec 04](../../../../../docs/specs/04-spec-pipeline-attendance.md) · [Contraste Spec 17](../../../../../docs/specs/17-spec-conversa-vira-lead.md) · [Demandas](../contexto-relacionamento/spec.md#requirement-demanda-e-próxima-ação).
- **Entrada do operador:** AC4 — [hub CRM](../../../../../app/app/crm/page.tsx), [Contatos](../../../../../app/app/contacts/page.tsx) e [Kanban](../../../../../app/app/kanban/page.tsx) dão acesso à ficha e ao funil. O [atalho do dossiê](../../../../../components/kanban/ConversaNoDossie.tsx#L33-L50) passa o ID da **conversa**, que o [Inbox](../../../../../app/app/inbox/page.tsx#L37-L38) usa como seleção inicial. AC5 — esse atalho não demonstra que a **demanda** selecionada é preservada quando o contato tem duas conversas; CRM. A prova do mesmo ID de demanda e a recusa por acesso direto permanecem em AC-MAPA-1/2.
- **Entrada do admin:** AC4 — [Etapas do funil](../../../../../app/app/settings/tenant/pipelines/page.tsx) (`/app/settings/tenant/pipelines`) permite administrar etapas, vocabulário e motivos sob o guard da página. AC5 — configurações de domínio além desse alcance; CRM.

###### 05. Atendimento e Comunicação

- **Operador:** no Inbox, identifica conta, canal, conversa e episódio; assume pelo fluxo do CRM e lê contexto permitido, pendências e destino do handoff. **Admin/supervisor:** inspeciona visibilidade, atribuição, rota e capacidade por conta; leitura não concede posse ou envio. **Dono:** Atendimento; o dono da conexão responde pela rota efetiva.
- **Entrada → resultado:** inbound validado e vínculo vigente → thread, demanda e histórico por audiência. Na capacidade futura autorizada, primeira pergunta geral em Direct pode ser orientada sem cadastro comercial; texto público não vira nota privada. Conta arquivada ou STOP inequívoco no escopo aplicável veta a saída, sem desvio de conta.
- **Próxima ação e reúso:** responder no escopo concedido, esclarecer ou devolver ao dono da demanda. Preservar Inbox, claim atômico, revisões, nota interna e handoff; deduplicar por conta/canal, sem supor WhatsApp para `unknown`. DataCrazy é a origem da transição seletiva e Chatwoot é o destino; WAHA/WaCalls seguem desativados. [Omnichannel](../atendimento-omnichannel/spec.md) · [Telnyx](../comunicacao-telnyx/spec.md) · [Gmail](../correio-gmail/spec.md).
- **Entrada do operador:** AC4 — [Inbox](../../../../../app/app/inbox/page.tsx) (`/app/inbox`) para a conversa autorizada. AC5 — percurso efetivo por conta, canal e provedor no destino; Atendimento.
- **Entrada do admin:** AC4 — [Distribuição de atendimento](../../../../../app/app/settings/atendimento/page.tsx) (`/app/settings/atendimento`) para distribuição e visibilidade; [Conexões](../../../../../app/app/connections/page.tsx) (`/app/connections`) para as conexões da origem sob concessão própria. AC5 — diagnóstico omnichannel efetivo por conta; Atendimento e dono da conexão.

###### 06. Inteligência Artificial

- **Operador:** pede ajuda admitida no caso, separa fatos de lacunas e, se houver, revisa o rascunho como peça própria. **Admin:** em Agentes/Execuções autorizados, inspeciona identidade, versão, finalidade, capacidade e diagnóstico sanitizado. **Dono:** Atendimento governa a única Yasmim; o dono do executor governa o perfil; curadoria responde pelas fontes.
- **Entrada → resultado:** pedido explícito e fontes permitidas → conselho privado, rascunho separado ou recusa rastreável. Fonte curada vigente entra com referência e versão; versão revogada não entra mesmo indexada; nota, score e memória privada não se propagam ao rascunho público.
- **Próxima ação e reúso:** revisar, esclarecer ou encaminhar à curadoria. Reusar versão, teste e revisão e a separação entre conversação, operação e segurança das Specs [10](../../../../../docs/specs/10-spec-ai-agents-runtime.md) e [16](../../../../../docs/specs/16-spec-tres-papeis-do-agente.md). A operação segue [D4](../../design.md#d4--colaboração-não-é-autonomia) e a [curadoria](../conhecimento-curado/spec.md); rota direta, isolamento e recuperação exigem prova própria. Piloto privado produz zero envio.
- **Entrada do operador:** AC4 — [Inbox](../../../../../app/app/inbox/page.tsx) (`/app/inbox`) para contexto do caso e [Alertas](../../../../../app/app/ai/inbox/page.tsx) (`/app/ai/inbox`) para escaladas. AC5 — pedido e retorno privados segregados da Yasmim sob D4; Atendimento.
- **Entrada do admin:** AC4 — [Agentes](../../../../../app/app/ai/agents/page.tsx) (`/app/ai/agents`) e [Execuções](../../../../../app/app/ai/runs/page.tsx) (`/app/ai/runs`) para cadastro, versões e diagnóstico legado. AC5 — configuração efetiva, admissão e recuperação pela rota direta; Atendimento e dono do executor.

###### 07. Operação Comercial

- **Operador:** SDR lê aplicação, avaliação, objeções e respostas já conhecidas; Closer recebe oportunidade, pendência e evidência da etapa. Agenda/Tarefas distingue intenção, reserva, confirmação, presença, no-show, cancelamento e remarcação. **Admin:** revisa calendários, fuso, responsáveis, rota por produto e condições autorizadas de retomada. **Dono:** Operação Comercial para o fluxo; donos de Calendar/Meet para suas confirmações.
- **Entrada → resultado:** no fluxo documentado Z10K MQL/MQLS, evidência do SMS DEF antecede a agenda; sem essa evidência não há agenda automática. Oportunidade, slot revalidado e autorização → compromisso versionado e confirmado somente por recibo; Meet aguarda o evento confirmado e pode ficar pendente. Slot ocupado volta à escolha; presença não confirmada não é no-show; remarcação não cria outra pessoa nem restaura a versão anterior.
- **Próxima ação e reúso:** conferir etapa, escolher horário ou reconciliar retorno. Reaproveitar executores Calendar/Meet qualificados, desacoplando persistência. Follow-up é obrigação com dono e retorno, mesmo sem mensagem automática. [PRD J3–J4](../../../../../docs/agrelli/plataforma/PRD.md#jornadas-de-referência) · [Agenda](../agenda-google/spec.md) · [Meet](../reunioes-meet/spec.md).
- **Entrada do operador:** AC4 — [Agenda](../../../../../app/app/agenda/page.tsx) (`/app/agenda`) e [Tarefas](../../../../../app/app/tasks/page.tsx) (`/app/tasks`) para compromissos e obrigações. AC5 — encadeamento SDR/DEF/Closer e confirmação integrada; Operação Comercial e donos de Calendar/Meet.
- **Entrada do admin:** AC4 — [Tipos de agendamento](../../../../../app/app/settings/tenant/agenda/page.tsx) (`/app/settings/tenant/agenda`) para tipos e conexões; [Equipe, aba Atendimento](../../../../../app/app/team/page.tsx) (`/app/team?aba=atendimento`) para fuso e janelas conforme concessão. AC5 — rota por produto e regras de retomada; Operação Comercial.

###### 08. Financeiro

- **Operador:** Controladoria concilia por vínculo, conta, período e moeda. **Admin:** inspeciona origem, escopo de leitura e última reconciliação. **Dono:** Financeiro/Controladoria, com o dono da conta como autoridade dos fatos financeiros.
- **Entrada → resultado:** acordo comercial e fatos financeiros verificados → contratado, recebido, reversão e status de assinatura separados, com valores exatos. Liquidação parcial duplicada em entregas conta uma vez; reversão referencia a entrada e conserva a moeda. Fatura aberta, tentativa recusada ou parcela pendente não provam caixa nem, por si, inadimplência.
- **Próxima ação e reúso:** conciliar a divergência com o dono da conta, sem alteração de cobrança. Reusar consulta e apresentação autorizadas; `/app/settings/billing` é uma página legada que anuncia plano/cobrança como etapa futura. [Stripe](../financeiro-stripe/spec.md).
- **Entrada do operador:** AC5 — não identificada entrada de conciliação de caixa no checkout; Financeiro/Controladoria.
- **Entrada do admin:** AC5 — a página de [Billing](../../../../../app/app/settings/billing/page.tsx) (`/app/settings/billing`) não demonstra conta Stripe, escopo ou última conciliação; Controladoria e dono da conta.

###### 09. Alunos e Suporte

- **Operador:** parte do caso e encaminha pedido público à entrada oficial documentada; só verifica acesso na superfície autorizada de aluno. **Admin:** Educação revisa fonte, mapeamento produto/módulo e política vigente. **Dono:** Educação e responsável humano pelo caso de suporte.
- **Entrada → resultado:** titularidade, matrícula e módulo verificados → orientação aprovada inicialmente em rascunho ou caso com pendência. Pedido em Instagram público não abre consulta nem confirma matrícula; pagamento ou semelhança de título não concede acesso a outro produto.
- **Próxima ação e reúso:** pedir apenas o indispensável na entrada autorizada ou encaminhar ao suporte humano. Reusar casos e retorno ao responsável; a área legada de casos não prova a superfície privada de aluno. [Spec 15](../../../../../docs/specs/15-spec-casos-humanos.md) · [Curseduca](../alunos-curseduca/spec.md).
- **Entrada do operador:** AC4 — [Casos](../../../../../app/app/ai/cases/page.tsx) (`/app/ai/cases`) para caso humano. AC5 — superfície privada para titularidade, matrícula e módulo; Educação e Suporte.
- **Entrada do admin:** AC5 — a fila de Casos não configura produto, módulo ou política Curseduca; não identificada entrada própria de administração educacional. Educação.

###### 10. Operações Imobiliárias

- **Operador:** parte do pedido de imóvel ou parceria e separa interessado, imóvel, documentação e motivo. **Admin:** confere fontes, registros permitidos e responsável por divergências. **Dono:** Operações Imobiliárias; entrada dedicada ainda não demonstrada.
- **Entrada → resultado:** endereço, unidade, parcela e papel do interessado → vínculo com registro inequívoco autorizado e nota interna, ou triagem isolada. Conflito de unidade/parcela ou parceria sem imóvel demonstrado não autoriza duplicar, avaliar ou iniciar marketing.
- **Próxima ação e reúso:** pedir a evidência que resolve o conflito ou encaminhar ao dono da triagem. Reusar o contrato de demanda e atividade, sem usar SDKs, dados ou concessões de outro projeto. [Dados](../../../../../docs/agrelli/plataforma/DADOS.md) · [Triagem](../operacoes-imobiliarias/spec.md).
- **Entrada do operador:** AC5 — entrada de triagem de imóvel/parceria não identificada no catálogo ou nos hubs inspecionados. O contrato de demanda é reaproveitável, não uma entrada dedicada; Operações Imobiliárias.
- **Entrada do admin:** AC5 — não identificada entrada para administrar fontes, registros permitidos ou divergências de unidade/parcela; Operações Imobiliárias.

###### 11. Automações e Integrações

- **Operador técnico:** consulta fontes e capturas em Webhooks e usa o diagnóstico legado de Conexões quando já possui a concessão administrativa exigida. No destino, acompanha intenção, reserva, aceite, entrega e incerteza. **Admin:** identifica conta, capacidade, cursor, versão, regra/janela, escritor e condição de pausa. **Dono:** responsável da integração e da regra do efeito.
- **Entrada → resultado:** regra vigente e janela elegível → obrigação durável por intenção; scheduler solicita, worker reserva/executa e destino confirma o efeito. Repetição não duplica. Cessão demonstrada no ManyChat admite uma vez, fluxo anterior ainda ativo impede segundo escritor; inscrição Mautic confirmada não é entrega de e-mail, revogação a veta; n8n concluído sem confirmação não é entrega.
- **Próxima ação e reúso:** reconciliar pela correlação original ou encaminhar ao dono, sem replay cego. Preservar atomicidade fato/evento, idempotência e recuperação da [Spec 07](../../../../../docs/specs/07-spec-events-workers.md), sem adotar crons, janelas, SLAs ou fila do legado como política. [Integrações](../../../../../docs/agrelli/plataforma/INTEGRACOES.md#evento-e-efeito) · [ManyChat](../fluxos-manychat/spec.md) · [Mautic](../nutricao-mautic/spec.md) · [n8n](../orquestracao-n8n/spec.md).
- **Entrada do operador:** AC4 — [Webhooks](../../../../../app/app/webhooks/page.tsx#L9-L13) exige organização ativa e papel `manager` ou superior para fontes e capturas. [Conexões](../../../../../app/app/connections/page.tsx#L10-L16) exige organização ativa e papel `admin` ou administrador de plataforma fora do modo suporte. Exercer cada entrada com o perfil que já satisfaz seu guard, sem elevar permissões. AC5 — trilha integrada da intenção até o recibo ainda não demonstrada; Integrações.
- **Entrada do admin:** AC4 — Webhooks e Conexões nas funções da origem; [Nuvemshop](../../../../../app/app/integrations/nuvemshop/page.tsx) (`/app/integrations/nuvemshop`) é um destino específico. AC5 — cursor, escritor, versão, pausa e conciliação por capacidade; donos da integração e do efeito.

###### 12. Administração e Governança

- **Operador:** abre o estado/veto de uma ação, identifica recurso, motivo sanitizado e dono. **Admin:** em Equipe, Auditoria e Segurança revisa concessão por recurso/finalidade e retira escrita sem impedir leitura elegível. **Dono:** Plataforma CRM, Segurança e responsável de Privacidade, conforme a decisão.
- **Entrada → resultado:** principal verificado, concessão vigente, revisão e intenção → decisão auditável. Revogar escrita veta o trabalho preparado, preservando diagnóstico autorizado. Admin do tenant não recebe acesso a instalação, segredo ou outro tenant; nota de equipe não vira pública. Retificação/anonimização autorizada alcança derivados e não pode ser desfeita por replay; respeitar finalidade e consentimento, sem inferir prazos da origem.
- **Próxima ação e reúso:** ajustar concessão pelo fluxo competente ou encaminhar sem expor o recurso. Preservar RBAC, MFA e isolamento no deep-link, API, recibo e feed; UI ou catálogo não conferem autoridade. Leitura de PDF em F2.10 usa fixture; [a produção de PDF/JSON](../../design.md#exportação-lgpd-consumo-e-produção) tem dono e prova próprios. [Permissões](../../../../../docs/agrelli/plataforma/PERMISSOES.md) · [Retenção](../../../../../docs/agrelli/plataforma/DADOS.md#exposição-e-retenção) · [Spec 01](../../../../../docs/specs/01-spec-platform-base.md).
- **Entrada do operador:** AC4 — [Segurança](../../../../../app/app/settings/security/page.tsx) (`/app/settings/security`) para MFA e sessões próprias. AC5 — localizar veto, motivo sanitizado e dono no recurso pertinente; Plataforma CRM e Segurança.
- **Entrada do admin:** AC4 — [Equipe](../../../../../app/app/team/page.tsx) (`/app/team`), [Auditoria](../../../../../app/app/audit/page.tsx) (`/app/audit`) e Segurança para os controles do tenant. AC5 — concessão e revogação por recurso e finalidade no destino; Plataforma CRM, Segurança e Privacidade. Administração do tenant não concede administração da instalação.
- **Remissão:** a leitura da Administração da Plataforma (`/admin`) tem aceite separado em [BR-MODULOS](../servicos-independentes/spec.md#requirement-paridade-progressiva-por-consumidor) e [F2.14](../../plan.md#task-214-entrada-normal-da-administração-da-plataforma). Não altera o par 12 nem os insumos de F0.01.

#### Scenario: O percurso depende de fonte, entrada ou autorização ainda pendente

Scenario ID: AC-MAPA-5

- **WHEN** um par de módulo e público tem cobertura parcial ou não tem entrada, fonte, regra, evidência ou autorização para o resultado pretendido
- **THEN** identificar o trecho ausente, a evidência da limitação e o dono que pode resolvê-la, preservando o trecho já autorizado. Sem entrada existente, registrar a lacuna no mapa; não inventar rota, simular resultado, promover identidade técnica, abrir integração ou bloquear a leitura independente pré-Typeform.

### Requirement: Mapa de dependências Supabase

Rule: BR-LEGADO
Decision: approved

A plataforma SHALL registrar chamadas de UI, API, workers, SQL, arquivos e distribuição por consumidor e substituto.

Base: plano aceito por Marcelo, F0.02. A aprovação do contrato não concede execução externa.

#### Scenario: Uma RPC serve API e worker

Scenario ID: AC-LEGADO-1

- **WHEN** uma RPC serve API e worker
- **THEN** o mapa liga a ambos e exige paridade de transação e erro.

#### Scenario: A UI migrou mas o worker ainda usa o cliente antigo

Scenario ID: AC-LEGADO-2

- **WHEN** a UI migrou mas o worker ainda usa o cliente antigo
- **THEN** a capacidade continua dependente e a retirada é recusada.

### Requirement: Inventário de integrações e reutilização

Rule: BR-INVENTARIO
Decision: approved

A plataforma SHALL classificar por capacidade o que está implementado em TypeScript, existe somente no Hermes ou é apenas citado.

Base: plano aceito por Marcelo, F0.03. A aprovação do contrato não concede execução externa.

#### Scenario: Há executor Google Calendar com teste de contrato equivalente

Scenario ID: AC-INVENTARIO-1

- **WHEN** há executor Google Calendar com teste de contrato equivalente
- **THEN** registrar reutilização com versão, caminho e prova antes de ampliar.

#### Scenario: Só há uma variável de ambiente ou texto na Jornada

Scenario ID: AC-INVENTARIO-2

- **WHEN** só há uma variável de ambiente ou texto na Jornada
- **THEN** indicar não comprovada, sem marcar integração ativa.

### Requirement: Reconciliação de automações

Rule: BR-FLUXOS
Decision: approved

A plataforma SHALL atribuir cada efeito ao fluxo real e registrar gatilho, destino, modo, posição e pausa por conta.

Base: plano aceito por Marcelo, F0.04. A aprovação do contrato não concede execução externa.

#### Scenario: Um fluxo n8n já envia o evento ao destino

Scenario ID: AC-FLUXOS-1

- **WHEN** um fluxo n8n já envia o evento ao destino
- **THEN** o adapter novo observa e compara sem publicar.

#### Scenario: O inventário mostra um fluxo de teste sem prova de ativação

Scenario ID: AC-FLUXOS-2

- **WHEN** o inventário mostra um fluxo de teste sem prova de ativação
- **THEN** não o tratar como escritor ativo nem habilitá-lo.

### Requirement: Autoridade por fato

Rule: BR-FONTES
Decision: blocked

A plataforma SHALL distinguir produtor de evidência, proprietário de decisão e consumidor, preservando a independência do CP.

Base: plano aceito por Marcelo, F0.05. Condição adicional: G1 no desenho. Não promover por inferência.

#### Scenario: O CP fornece ocorrência contratada

Scenario ID: AC-FONTES-1

- **WHEN** o CP fornece ocorrência contratada
- **THEN** o CRM registra origem e revisão via interface sem importar o código do CP.

#### Scenario: O contrato transversal não está acessível

Scenario ID: AC-FONTES-2

- **WHEN** o contrato transversal não está acessível
- **THEN** nenhuma leitura direta no banco irmão nem promoção automática é admitida.

### Requirement: Interfaces universais

Rule: BR-INTERFACES
Decision: approved

A plataforma SHALL definir leitura, preparação, execução e reconciliação como capacidades independentes e versionadas.

Base: plano aceito por Marcelo, F0.06. A aprovação do contrato não concede execução externa.

#### Scenario: A conta declara leitura e preparação

Scenario ID: AC-INTERFACES-1

- **WHEN** a conta declara leitura e preparação
- **THEN** o consumidor recebe consulta e prévia sem POST.

#### Scenario: Um novo recurso solicita execução sem declaração

Scenario ID: AC-INTERFACES-2

- **WHEN** um novo recurso solicita execução sem declaração
- **THEN** retornar capacidade indisponível sem transporte substituto.

### Requirement: Contrato comum de agente

Rule: BR-AGENCIA
Decision: approved

A plataforma SHALL distinguir pedido, admissão, resultado, aprovação e entrega por chave e geração.

Base: plano aceito por Marcelo, F0.07. A aprovação do contrato não concede execução externa.

#### Scenario: O runtime confirma somente a admissão

Scenario ID: AC-AGENCIA-1

- **WHEN** o runtime confirma somente a admissão
- **THEN** mostrar pedido aceito e manter a espera rastreável.

#### Scenario: Chega uma conclusão de outra geração

Scenario ID: AC-AGENCIA-2

- **WHEN** chega uma conclusão de outra geração
- **THEN** preservar evidência sem substituir resultado atual ou enviar.

### Requirement: Mapa de reversão por fluxo

Rule: BR-VIRADA
Decision: approved

A plataforma SHALL identificar dono anterior, sucessor, marco de retorno e reconciliação para cada transferência de rota comprovada e autorizada. O consumidor ensaia a volta antes de ativar; o mapa não substitui a prova. A composição DEV não depende da virada.

Base: plano aceito por Marcelo, F0.08. A aprovação do contrato não concede execução externa.

#### Scenario: Nenhuma escrita foi feita no novo destino

Scenario ID: AC-VIRADA-1

- **WHEN** nenhuma escrita foi feita no novo destino
- **THEN** uma reversão autorizada pode usar a posição de corte confirmada.

#### Scenario: O novo destino confirmou alterações

Scenario ID: AC-VIRADA-2

- **WHEN** o novo destino confirmou alterações
- **THEN** impedir retorno simples e exigir delta inverso verificado.

### Requirement: Concordância das referências

Rule: BR-AUTORIDADE
Decision: blocked

A plataforma SHALL tornar as decisões encontráveis pelo produtor e pelo consumidor sem apagar a instalação histórica.

Base: plano aceito por Marcelo, F0.09. Condição adicional: G1 no desenho. Não promover por inferência.

#### Scenario: Um leitor entra pela Jornada e outro pela infraestrutura

Scenario ID: AC-AUTORIDADE-1

- **WHEN** um leitor entra pela Jornada e outro pela infraestrutura
- **THEN** ambos identificam o mesmo destino e o limite de ativação.

#### Scenario: Um ADR proprietário contradiz um resumo

Scenario ID: AC-AUTORIDADE-2

- **WHEN** um ADR proprietário contradiz um resumo
- **THEN** preservar o ADR, apontar a divergência e suspender apenas a mudança conflitante.
