# SDD — Central de Integrações TypeScript

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

## Regra de implementação

Um cliente por API e versão pertinente cuida de transporte e erros; o schema valida a resposta; o mapper preserva o significado; o adapter expõe capacidades; o serviço de domínio decide; o executor guarda a prova. Nenhuma regra de classificação em um SDK. O registry pode referenciar módulos já existentes. Uma pasta nova sem consumidor não é migração. Reaproveitar `lib/channels/`, `lib/agenda/google/`, `lib/plataformas-de-anuncio/meta/` e `lib/agrelli/fingerprint/360/` quando o contrato passar. Não registrar fallback para WAHA, WaCalls ou outra conta.

## Interfaces propostas

| Operação | Entrada mínima | Resultado e limite |
|---|---|---|
| `describe` | versão do provedor, conta vinculada | Capacidades por recurso, canal e direção. Sem segredo. |
| `probe` | conexão, capacidade e modo autorizado | Configuração, autenticação, última leitura e efeito validado com instantes próprios. Não testa escrita implicitamente. |
| `verifyInbound` | bytes originais, cabeçalhos e rota vinculada | Prova de origem ou rejeição. Se origem não for verificável, reler pela API autenticada; sem prova não autorizar ação. |
| `readPage` | recurso, filtro permitido, cursor opaco | Itens validados, posição seguinte, completude e limites. Não avançar sobre lacunas. |
| `normalize` | DTO de origem, vínculo confiável e versões do DTO e da tradução | Fato tipado ou quarentena sanitizada. Validar e projetar antes do mapper; não eleva autoridade. |
| `prepare` | intenção, destino vinculado, revisão e audiência | Descritor sem publicação, digest estável do conteúdo aprovado. |
| `execute` | descritor, concessão atual, chave e reserva | Recibo de aceite, recusa definida ou incerteza. Não reescrever canal pelo payload. |
| `reconcile` | intenção e identificadores conhecidos | Confirmado, não realizado com prova, ou inconclusivo com próximo passo. |

### Interfaces universais — F0.06

A [porta interna TypeScript](../../../lib/integrations/core/contracts.ts) implementa `readPage`, `prepare`, `execute` e `reconcile` como declarações independentes. Cada chamada exige uma única declaração da operação para a organização, conexão, provedor e versão da API, conta, recurso, canal, direção e versão da capacidade exatos. Ausência ou duplicidade devolve `capability_unavailable` sem invocar outro handler. O serviço compõe o vínculo a partir do contexto confiável e mantém a responsabilidade por autorização, saúde e concessão vigentes.

Preparação produz a prévia e o digest pelo handler, com descritor vinculado à intenção, revisão, audiência, alvo e versão da preparação, sem publicação. Execução só chama seu próprio handler e recusa descritor de outro alvo. Recebe referências à concessão, chave de idempotência e reserva para a revalidação no executor; o descritor não concede direitos. Reconciliação consulta a tentativa original pelo handler declarado e preserva o resultado, inclusive inconclusivo. A porta não repete a escrita nem aciona execução como consequência de uma reconciliação. `status: "ok"` indica que o resultado da operação foi retornado; aceite, recusa, incerteza e confirmação estão no resultado da capacidade.

Os [dois consumidores sintéticos](../../../tests/unit/agrelli/interfaces.test.ts) demonstram consulta e prévia sem POST, indisponibilidade sem fallback, execução declarada e reconciliação sem reenvio. As rotas de Agenda e Campanhas permanecem consumidores do legado; o reaproveitamento em produção é posterior. [Regra e cenários](../../../openspec/changes/consolidar-plataforma-agrelli/specs/plataforma-agrelli/spec.md#requirement-interfaces-universais) · [Provas e checkpoint de F0.06](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#task-006-interfaces-universais).

### Registro versionado de fornecedores — F3.01

O [registro interno](../../../lib/integrations/core/registry.ts) recebe declarações do serviço que resolveu o vínculo confiável por organização e conexão. Só entrega à [porta F0.06](../../../lib/integrations/core/contracts.ts) operações da conta, do fornecedor e da versão da API declarados para uma conexão inequívoca. A porta ainda exige recurso, canal, direção e versão exata da capacidade. Ausência, divergência ou ambiguidade retorna `capability_unavailable` ao chamador sem tentar outro vínculo. Registro não comprova ativação, saúde ou concessão vigente.

A leitura pontual do Google Calendar (`google-calendar`, API `v3`, capacidade `1`) usa `googleTransport.get` no [transporte existente](../../../lib/agenda/google/transport.ts), com injeção explícita de `GoogleFetch`. O calendário vem do vínculo; a chave do evento é o filtro. A resposta contém apenas a referência do evento encontrado, ou uma coleção vazia se o transporte confirmar a ausência no calendário. A consulta não aceita nem produz cursor de sincronização e não registra evento, obrigação, avanço de posição ou efeito de escrita. Preparação, execução e reconciliação exigem declarações próprias, que essa ponte não fornece.

O [consumidor sintético](../../../tests/unit/agrelli/registry.test.ts) verifica o GET, sua projeção, a recusa antes do transporte mesmo com uma alternativa utilizável e a releitura da mesma chave sem efeitos. Sem decisão automatizada ou mutação de domínio neste recorte, não há atividade, tela, configuração exposta nem laço de retorno novo: o resultado ou a recusa volta ao chamador. As rotas operacionais da Agenda ainda usam o legado; adoção, auditoria de efeitos e posição durável são etapas próprias. [Regra e cenários](../../../openspec/changes/consolidar-plataforma-agrelli/specs/central-integracoes/spec.md#requirement-registro-versionado-de-fornecedores) · [Microcontrato F3.01](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#task-301-registro-versionado-de-fornecedores).

### Validação e tradução do DTO — F3.02

A consulta Calendar de F3.01 é uma leitura pontual da referência de evento. A fatia F3.02 demonstra outra composição: o binding tipado que passa por `createIntegrationRegistry` chama o [adapter de origem](../../../lib/integrations/core/adapter.ts); o schema valida e projeta os campos declarados antes de chamar o mapper. Um campo adicional não reconhecido não chega ao mapper. Se a origem obrigatória estiver ausente ou inválida, o resultado é `quarantined` com `invalid_source_dto`, sem mapper, fato, corpo bruto ou detalhes da validação. Um DTO válido produz `fact` tipado.

Em ambos os resultados, a proveniência do alvo exato — organização, conexão, provedor, conta, recurso, canal e direção — e as versões da API, capacidade, DTO e tradução vêm da composição confiável, nunca do payload. Quarentena não concede autoridade nem significa gravação de um evento. O [ensaio de BR-ADAPTER](../../../tests/unit/agrelli/adapter.test.ts) usa receptor e consumidor sintéticos, sem persistência, posição durável ou adoção de rota. [Prova e limites](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#task-302-contrato-de-sdk-e-tradução) · [Proteção da evidência](PERMISSOES.md#proteção-da-evidência).

### Oferta e execução por operação — F3.03

O [compositor de capacidades](../../../lib/integrations/core/capabilities.ts) fornece oferta e registry a partir do mesmo conjunto efetivo de conexões. Dois registros para a mesma organização e conexão tornam a conexão inteira ambígua, mesmo quando um registro não declara bindings. A mesma chave de conexão em outra organização é independente. Já dois bindings iguais para um alvo tornam indisponível apenas aquela operação; as demais ainda podem ser avaliadas pelo seu vínculo exato. Não há transporte alternativo.

Na oferta, a cópia do alvo feita antes de selecionar a conexão permanece estável durante toda a avaliação assíncrona. Na execução, o binding mantém estáveis os campos de vínculo da requisição e do descritor antes de consultar a fonte de autoridade; o executor continua responsável pela validação do conteúdo e do digest. A mesma política avalia concessão e saúde vigentes por operação e alvo, inclusive numa chamada direta ao registry. Suspender escrita retira sua oferta sem desativar uma consulta autorizada. Uma execução declarada mas vetada retorna `refused` com `capability_denied`; declaração ausente, divergente ou ambígua retorna `capability_unavailable`. Nenhuma delas chama o executor. [Verificação no servidor](PERMISSOES.md#verificação-no-servidor) · [Ensaio sintético](../../../tests/unit/agrelli/capacidades.test.ts) · [Prova e limites](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#task-303-permissão-por-operação). O ensaio não afirma ativação, fonte persistida de concessão/saúde ou adoção por rota real.

### Transporte com orçamento por conta — F3.05

O [transporte interno](../../../lib/integrations/core/transport.ts) recebe do serviço o vínculo já autorizado e reutiliza o cliente injetado. Cada tentativa é debitada antes do despacho numa janela móvel em memória, por **organização, provedor e conta**, independentemente da conexão ou versão da API daquela conta. Limitar A não retém B. Para `429` ou `503`, um `Retry-After` válido pode vir em segundos ou como data HTTP (IMF-fixdate, RFC 850 ou asctime). Datas absolutas são interpretadas em UTC e convertidas em atraso na chegada da resposta; daí em diante, janela, espera e prazo total usam tempo monotônico.

Uma leitura segura que desperta cedo com avanço monotônico aguarda o saldo, inclusive uma fração inferior a um milissegundo. Antes de tentar novamente, relê o limite vigente da conta, que pode ter sido atualizado por outra resposta, confere o prazo total e reserva orçamento. Sem avanço monotônico, encerra a espera; se o novo limite não couber no prazo, não há nova tentativa. O prazo cobre espera, resposta e coleta do corpo. A contagem de bytes reais do corpo ocorre antes do adapter; corpo excedente não chega à tradução. A paginação só retorna completa com término explícito, sem inventar completude para cursor repetido, ciclo ou interrupção. Na falha preserva apenas o prefixo válido, sem posição durável.

Um POST impedido antes de despacho retorna `not_sent`. Após o despacho, perda de resposta ou outra impossibilidade de confirmar o resultado retorna `uncertain`, sem repetição ou troca de conta. `responded` indica resposta traduzida, sem confirmar o efeito de negócio. [Autorização e saída](PERMISSOES.md#proteção-da-evidência) · [Ensaio sintético](../../../tests/unit/agrelli/http.test.ts) · [Regra e cenários](../../../openspec/changes/consolidar-plataforma-agrelli/specs/central-integracoes/spec.md#requirement-transporte-com-orçamento-por-conta) · [Prova D1](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#task-305-transporte-com-orçamento-por-conta). O ensaio demonstra transporte injetado e conversão antes da tradução, sem pooling de rede, fornecedor ativo, entrega ou persistência.

## Evento e efeito

Um evento normalizado contém versão, ID interno, organização derivada da conexão, conexão e conta externas, recurso, chave externa e revisão, tempos de origem/recepção, audiência, autor com proveniência, correlação, causalidade, qualidade, modo de importação e referência protegida ao conteúdo. A chave de entrega HTTP distingue tentativas; a chave de negócio distingue ocorrências. Dois webhooks com deliveries diferentes podem representar a mesma mensagem. A saída ecoada é confirmação, não novo pedido ao agente.

Estado de efeito: `proposto → autorizado → reservado → em_envio → aceito → entregue`, com confirmação de leitura separada quando disponível. `vetado`, `expirado`, `cancelado`, `falha_definitiva` são saídas explícitas. `incerto` paralisa novo envio até conciliação. Uma confirmação tardia não reabre uma rota encerrada, mas pode concluir o recibo original. Recusa de autenticação suspende a capacidade; limitação respeita o prazo do provedor e orçamento por conta; falha temporária de leitura admite recuo com variação e limite; escrita incerta nunca entra em repetição automática comum.

O recibo de comando local de `lease.*` não confirma entrega externa. A reapresentação só pode divulgar conflito derivado do recibo com autorização atual para a operação e a obrigação solicitadas **e** para as gravadas, também antes de publicar a resposta. Sem autoridade sobre o vínculo original, a resposta não confirma o conflito específico nem divulga o recibo ou gera outro efeito; a consulta direta do recibo continua protegida pelo vínculo gravado. [Regra de autorização](PERMISSOES.md#proteção-da-evidência) · [Fronteira IPC](SDD.md#transporte-e-retomada-f113) · [Prova de AC4](TESTES.md#transporte-e-retomada-f113).

## Painel de operação

Por conta e capacidade mostrar configurada, autenticada, leitura comprovada, simulada, escrita comprovada, degradada ou suspensa. Exibir cursor, idade da fila, último contato bem-sucedido, duração por operação, erros sanitizados e responsável. Suspender envio não impede consulta autorizada. Rotação de segredo revalida identidade e invalida permissão antiga. Na recuperação, emitir aviso apenas depois de leitura real do mesmo escopo. Versionar mapa e reconciliação antes de trocar contrato.

**Fluxos auxiliares:** n8n pode mediar eventos e continuar dono de efeitos não migrados. Registrar no inventário gatilho, filtros, transformações, credencial por referência, consumidor, destino, chave e procedimento de pausa. Não duplicar uma automação ativa ao introduzir o adapter. Tratar fluxos de teste como não ativados até confirmação. [Transição](TRANSICAO.md) · [DataCrazy](DATACRAZY.md) · [Chatwoot](CHATWOOT.md).

Fundamento de projeto: [outbox transacional](https://microservices.io/patterns/data/transactional-outbox.html) registra a obrigação junto ao fato, não garante entrega única no provedor. Para Typeform validar a [assinatura oficial](https://www.typeform.com/developers/webhooks/secure-your-webhooks/) sobre o corpo original. Toda API nova exige comparação com a versão efetiva antes do piloto.
