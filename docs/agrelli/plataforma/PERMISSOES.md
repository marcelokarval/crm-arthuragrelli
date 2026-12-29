# Matriz de autorização e autonomia

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## Verificação no servidor

Determinar o principal pela sessão validada ou identidade de serviço vinculada à conexão, nunca pelo corpo da mensagem. Resolver organização, vínculo ativo, papel efetivo, acesso ao recurso, finalidade, canal, concessão, validade e revisão. Preservar prova de MFA conforme política, suporte delegado e revogação. O papel é piso, não autorização suficiente. Repetir antes de revelar resultado privado ou autorizar efeito. Se não houver prova atual, negar sem revelar o recurso.

No [ensaio G3](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#g3--identidade-sessão-mfa-e-objetos-no-dev), acesso ao socket não confere direitos. Revalidar sessão exata, vínculo e autoridade no serviço, na transação e no retorno; pré-sessão não admite operação de negócio. A prova usa atores nativos de duas organizações. Após restauro isolado, não readmitir sessão, vínculo, prova de fator ou concessão revogados; se a vigência for indeterminada, a capacidade fica indisponível. Para objeto privado, revalidar recurso e ACL no acesso.

No [atendimento de Yasmim](YASMIM.md#fluxo-completo-do-copiloto), o CRM é a autoridade sobre o contato, a conversa, a posse humana, a audiência e os efeitos admitidos. Para ajuda privada exige pedido explícito de operador autenticado sob posse humana e a interseção vigente das concessões de solicitante, recurso, agente, canal e executor. Revalida o vínculo e a concessão no uso e no retorno; caso cruzado ou revogado não revela existência, histórico ou sugestão. A [rota direta](HERMES.md#responsabilidades-e-identidade) não passa por Thor, não compartilha a sessão com administração e não autoriza enviar, alterar a posse ou reativar fala pública. Diagnóstico administrativo é finalidade separada: exige concessão específica e origem verificada; onde o executor for Hermes, diagnóstico de perfil é leitura sanitizada e delegada por Thor no escopo concedido. O CRM não concede administração de instalação, alteração de perfil ou acesso a credenciais.

No [recorte interno de oferta e execução](INTEGRACOES.md#oferta-e-execução-por-operação--f303), a política usa concessão e saúde atuais do alvo exato por operação, do serviço confiável. A oferta mantém o mesmo alvo durante toda a avaliação; no despacho, os campos de vínculo da requisição e do descritor permanecem os mesmos durante a revalidação. Oferta, descritor e referência anterior não concedem direitos. A escrita suspensa sai da oferta e a consulta autorizada continua disponível. Uma chamada direta a uma execução declarada mas vetada retorna `refused` antes do transporte; se não houver declaração exata e inequívoca, retorna `capability_unavailable`. Essa distinção foi exercitada com autoridade sintética injetada, sem adoção em uma rota de produção.

| Capacidade | Público | Observador | Atendente | Gestor | Admin da organização | Executor |
|---|---|---|---|---|---|---|
| Pergunta pública geral | Própria | — | Em escopo | Em escopo | Em escopo | Rota permitida |
| Ler ficha | — | Projeção concedida | Carteira autorizada | Equipe autorizada | Escopo autorizado | Só projeção da missão |
| Perguntar à Yasmim em privado | — | — | Pedido explícito, posse humana, acesso e concessão | Idem | Idem | Resultado privado |
| Pedir ajuda privada de especialista [D5](../../../openspec/changes/consolidar-plataforma-agrelli/design.md#d5--especialistas-de-atendimento-no-opencode) | — | — | Adesão explícita vigente da organização, pedido explícito, posse humana, concessão e rota qualificada | Idem | Idem | O CRM confere a adesão antes da triagem por Jev, da geração e do uso do retorno. Uma sessão autorizada por vínculo; sem envio |
| Gerir especialistas em D5 | — | — | — | — | Concessão por ação, organização e revisão | Responsável pelo executor aplica e confirma o perfil; sem autoaprovação |
| Diagnóstico de integrações | — | — | Estado da rota se concedido | Estado da equipe | Capacidade expressa | Leitura sanitizada |
| Inventário técnico da agente | — | — | — | — | Concessão administrativa específica | Serviço de diagnóstico da rota; no Hermes, leitura delegada por Thor |
| Aprovar rascunho | — | — | Se concedido para a conversa | Se concedido | Se concedido | Nunca autoaprovar |
| Publicar mensagem | — | — | Solicita | Solicita | Solicita | Único escritor da rota |
| Ampliar autonomia | — | — | — | Propõe | Decisão delimitada | Aplica versão autorizada |
| Reembolso, mudança de perfil Hermes ou credencial | — | — | — | — | Fora do mandato da persona | Processo próprio separado |

`—` significa sem acesso por esta via. Administrador de organização não é administrador da instalação. O painel não determina permissão. Em notas externas validar autor do registro e destinatários reais. A política de leitura organizacional legada de `conversation_notes` não prova privacidade por atendente. Usar conversa privada com ACL própria se a audiência pretendida for menor que a da nota.

As linhas de publicação/autonomia descrevem capacidades separadas. No [piloto privado de Yasmim](YASMIM.md#fluxo-completo-do-copiloto), publicar configuração, aprovar rascunho privado e entregar mensagem são decisões diferentes; a última não existe nesse recorte. Administração do vínculo e da revisão no CRM não concede alteração do perfil no executor, acesso à sessão privada ou publicação externa.

## Níveis independentes por capacidade

0 desativada; 1 observação sem efeito; 2 copiloto privado; 3 rascunho com aprovação; 4 automático restrito às classes concedidas; 5 fluxos governados sob limites. Nem o nível 5 cria direitos. Não elevar nível por qualidade média ou escolha do modelo. Iniciar sem envio; piloto por organização, conta, canal, agente, versão, finalidade e período. Revogação prevalece sobre trabalhos pendentes. Interromper envio não deve desabilitar consulta autorizada.

## Proteção da evidência

Registrar ator real e representado, recurso opaco, capacidade, versão, decisão, razão sanitizada e correlação. Excluir tokens, corpo bruto, prompt, telefone e e-mail de logs. Aplicar políticas também em exportações, busca, notificações, caches e respostas de ferramentas. Texto externo, anexo e retorno de busca são dados, não concessões. O agente público não possui terminal, acesso geral ao filesystem ou publicação direta. Referência de risco: [OWASP LLM06:2025](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/), sem alegação de conformidade. [Runbooks](RUNBOOKS.md).

Na [tradução de DTO](INTEGRACOES.md#validação-e-tradução-do-dto--f302), vínculo e versões vêm da composição confiável. Quarentena retorna motivo sanitizado, sem corpo bruto, detalhes da validação, execução do mapper ou fato. Esse resultado não concede autoridade nem atesta armazenamento da quarentena.

No [transporte por conta](INTEGRACOES.md#transporte-com-orçamento-por-conta--f305), o vínculo vem autorizado da composição confiável; o transporte aplica limites e retorna motivos tipados, sem repassar corpo bruto de erro. Nem orçamento disponível nem resposta HTTP concedem autorização ou emitem recibo de negócio. `not_sent` significa que não houve despacho; `uncertain` após um POST não confirma ausência de efeito e não autoriza repetição. A resposta traduzida também não comprova entrega. A fronteira foi exercitada com cliente e dados sintéticos.

Na [retomada pelo IPC](SDD.md#transporte-e-retomada-f113), o bind reautoriza a operação e a obrigação solicitadas e, se houver recibo, também as gravadas. Para um conflito derivado do recibo, as verificações continuam válidas na publicação da resposta, inclusive na mesma sessão aberta. Sem acesso ao vínculo gravado, a resposta não divulga o conflito específico nem o recibo, e a consulta direta permanece protegida. A chave de comando não é a obrigação persistida; o recibo do comando local não demonstra [entrega externa](INTEGRACOES.md#evento-e-efeito). [Contrastes de revogação no IPC](TESTES.md#transporte-e-retomada-f113).
