## Why

Um atendente precisa conseguir pedir ajuda sem falar pelo cliente. Hoje o perfil da Yasmim, os plugins de canal e o motor interno resolvem partes distintas da tarefa. A mudança reutiliza o dashboard em DEV e preserva autoria, demanda, autorização e recibos nos contratos. O CRM não teve produção e não há usuários, históricos ou dados de negócio a migrar.

## What Changes

- **Persistência (BREAKING)**: inicializar PGlite vazio na pasta do projeto, com um proprietário TypeScript, migrações versionadas de schema, reabertura e DataPort pelo socket Unix privado já decidido. Substituir dependências de Auth, Storage, Realtime e PostgREST com provas sintéticas por consumidor, sem servidor adicional.
- **Acesso e operações do dashboard (F2.01–09)**: reaproveitar as superfícies de login, organização, equipe, permissões, MFA, mídia, atualização e API; substituir as dependências de sessão, objetos, feed, PostgREST e RPC pelos contratos do CRM. Provar com contas criadas em PGlite DEV, duas organizações e resultados esperados sintéticos. [G3](design.md#g3--identidade-sessão-mfa-e-objetos-no-dev) conserva os controles, a revisão independente e a decisão de adoção por capacidade; não seleciona biblioteca ou fornecedor.
- **Integrações (BREAKING)**: de adaptadores específicos da sessão Hermes para integrações TypeScript no CRM; preservar os contratos úteis e provar a troca por conta. O destino Chatwoot não redefine qualificação, identidade ou autoridade do atendente.
- **Entrega DEV e canais externos**: qualificar o código e a distribuição sem dependência de Supabase, com paridade do dashboard. Transferências de canal são futuras, por rota comprovada e autorizada, com ensaio prévio de reversão e exclusividade. A expansão em rota transferida depende da prova posterior da mesma rota; uma rota não transferida usa sua própria qualificação. O [desenho](design.md#migration-plan) separa essas entregas.
- **Paridade progressiva (F2.10)**: conservar a composição normal do dashboard e comparar, por entrada efetiva, FP v1/360, ingresso, catálogo/run, evidências, conversa, visões e M3 com resultados sintéticos esperados. A [matriz](plan.md#matriz-de-paridade-da-jornada-para-f210) distingue contratos presentes, operações tipadas propostas e recibos por capacidade. Jornada consome o recibo pertinente para sua prova de alvo; Analítico consome a evidência da Jornada apenas no alcance comprovado. F12.16 não depende de G2/G3; F2.11 retém a prova do health distribuído.
- **Atendimento**: distinguir ajuda à equipe, administração e diálogo público. A primeira entrega ao operador será o copiloto privado sob posse humana, sem criar trabalho de entrega. O motor recebe uma tarefa delimitada; dados, permissões, entrega e auditoria continuam no domínio proprietário.
- **Gestão da Yasmim**: administrar a única persona de atendimento deste recorte. O responsável pelo executor provisiona o perfil; o CRM conserva vínculo, revisões, decisões e recibos em seu serviço de dados e verifica, por evidência suportada do executor, a configuração efetiva. O piloto integrado inclui a entrada administrativa autenticada e a Inbox sintética, com peça privada segregada da entrega. Não presumir API de edição do perfil nem usar o construtor legado como provisão alternativa.
- **Agentes especializados após o piloto**: o administrador prepara perfis OpenCode, skills, ferramentas e casos de teste no CRM. O atendente acompanha a triagem Jev, as intenções pendentes e o especialista indicado. O CRM preserva a memória permitida de cada caso e mostra por que uma versão está apta, suspensa ou indisponível. [D5](design.md#d5--especialistas-de-atendimento-no-opencode) delimita a ampliação e as provas necessárias; as rotas existentes continuam sob D4.
- **Evolução comercial**: integrar cada fonte por contrato, sem equiparar visita, inscrição, contato, intenção de compra, contrato e caixa. [Índice de produto](../../../docs/agrelli/plataforma/README.md).
- **Doze percursos de produto (F0.01)**: documentar a entrada reaproveitada do operador e do admin, o dono, o resultado, o contraste e o próximo passo por módulo no [BR-MAPA](specs/plataforma-agrelli/spec.md#percursos-de-produto). Priorizar Jornada pré-Typeform, composição Analítica e copiloto privado condicionado à prova da rota direta. [Condições de ativação](design.md#recortes-de-produto-e-condições-de-ativação) delimitam as integrações e decisões comerciais posteriores.

## Capabilities

### New Capabilities

- `plataforma-agrelli`: Visão modular, origem de fatos e limites entre projetos.
- `pglite-central`: PGlite persistente, contrato de acesso, transações, segurança e restauração.
- `servicos-independentes`: Identidade, mídia, API e tempo real sem Supabase.
- `central-integracoes`: Conexões, autorização, sincronização, recibos e diagnóstico.
- `atendimento-omnichannel`: Identidade, canais, demandas e continuidade sem misturar públicos.
- `datacrazy-typescript`: Transição do plugin para cliente e adapter próprios.
- `chatwoot-typescript`: Mensageria de destino com privacidade e mudança de responsabilidade.
- `contexto-relacionamento`: projeções por audiência, retomada de sessão por especialista e invalidação de memória quando mudam a fonte ou a autorização.
- `agentes-governados`: contrato comum, admissão durável e um executor por turno. [D4](design.md#d4--colaboração-não-é-autonomia) reserva o atendimento direto do piloto à Yasmim. [D5](design.md#d5--especialistas-de-atendimento-no-opencode) acrescenta gestão, triagem, avaliação e diagnóstico de especialistas privados em escopos novos e explícitos, sem redirecionamento das rotas nativas ou Hermes.
- `copiloto-yasmim`: Conselho privado e rascunho separado. Provar veto antes do RPC legado e de qualquer fila de entrega; aprovação para entrega pertence a outro recorte autorizado.
- `aplicacoes-typeform`: Fato verificável da submissão e da reaplicação; a avaliação versionada fica em `contexto-relacionamento`.
- `agenda-google`: Disponibilidade e reserva por calendário.
- `reunioes-meet`: Conferência vinculada a compromisso confirmado.
- `comunicacao-telnyx`: SMS, MMS, voz e eventos por perna.
- `correio-gmail`: Rascunho e continuidade de e-mail.
- `alunos-curseduca`: Matrículas, acesso e conteúdo em superfície aprovada.
- `financeiro-stripe`: Pagamentos, assinaturas e distinção entre contrato e recebimento.
- `atribuicao-meta`: Mídia, gasto, jornada e limites de conversão.
- `atribuicao-google`: Atribuição de campanha sem duplicar gasto.
- `conhecimento-curado`: Uso de conteúdo aprovado com proveniência.
- `fluxos-manychat`: Handoff de automações sem disparo concorrente.
- `nutricao-mautic`: Elegibilidade, supressão e confirmação de nutrição.
- `orquestracao-n8n`: Propriedade dos fluxos e desativação seletiva.
- `operacoes-imobiliarias`: Triagem, vínculo e encaminhamento sem contaminar o CRM comercial.
- `atendimento-publico`: Progressão por risco e canal, condicionada à prova do piloto privado e aos gates próprios de cada efeito público.
- `transicao-operacional`: Composição e handoff DEV, integridade local, recuperação e transição condicional de canais.

### Modified Capabilities

Nenhuma especificação principal registrada na inicialização. As capacidades são novas no OpenSpec, não necessariamente novas no código. A evolução dos documentos anteriores está no [mapa de fontes](../../../docs/agrelli/plataforma/FONTES.md).

## Impact

Afeta os serviços e rotas de `app/api`, inbox e hooks, `lib/agent-engine`, `lib/agrelli`, `lib/auth`, `lib/channels`, `lib/mcp`, filas, workers e a distribuição atual. CP e Hermes preservam seus bancos e regras próprias. A aprovação documental não concede ativação externa, publicação ou prova de runtime.
