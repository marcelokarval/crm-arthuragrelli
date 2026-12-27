# ADR — PostgreSQL embarcado via PGlite

[Plataforma Agrelli](README.md) · [Desenho](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · [Testes](TESTES.md)

## Decisão vigente — 2026-12-13

Marcelo definiu **PGlite como único banco do desenvolvimento atual do CRM**. PGlite é [PostgreSQL compilado para WebAssembly](https://pglite.dev/docs/about). A diferença em relação a um servidor instalado é a forma de execução. Não há uma segunda tecnologia de banco a escolher para esta etapa.

Esta decisão substitui a exigência anterior de implementar e qualificar uma segunda forma de execução agora. Não se exige servidor PostgreSQL separado, Docker, pool `pg`, segundo adaptador, laboratório de comparação ou transferência bidirecional para avançar na F1. Os testes e as integrações atuais do legado não são desativados por esta decisão.

## Caminho do produto

`CRM / workers → contrato DataPort → serviço de dados TypeScript → PGlite persistente`

- O serviço é o único proprietário do diretório. A posse é verificada, não presumida pela quantidade de processos. Se o volume estiver ausente, incorreto ou ocupado, negar a escrita. A criação explícita de uma base nova é diferente de reabrir uma já existente.
- WebSocket ou RPC interno equivalente é o transporte entre processos, não uma segunda conexão SQL obrigatória. Não colocar servidor de socket na frente do PGlite para começar. Nunca expor SQL, credenciais ou o diretório ao navegador ou ao agente.
- Manter operações tipadas, autorização por organização e ator, transações curtas, isolação do contexto, chave de idempotência e recibo. Fato e evento são atômicos. Chamadas externas ficam fora da transação. Em perda de resposta, revalidar permissão e consultar o recibo na mesma base; não reenviar por incerteza.
- Preservar SQL PostgreSQL e concentrar peculiaridades no serviço. Se no futuro for necessário apontar para um servidor instalado, mudar a infraestrutura por configuração sem reescrever regras de negócio. Essa possibilidade não cria obrigação de implementá-lo ou testá-lo agora. Alterar o endereço não move dados.

## Evidência exigida nesta etapa

Fixar a versão do pacote e testar o [diretório persistente](https://pglite.dev/docs/filesystems) em Node, não apenas memória. Abrir, criar uma marca em transação, fechar e reabrir o mesmo diretório. Qualificar DDL, funções, extensões e índices usados pela aplicação. Classificar separadamente dependências dos serviços Supabase e falhas do SQL. Preservar isolamento, restrições, cancelamento, ordenação, recuperação de reservas e restauração; medir latência, saturação e retomada no PGlite. Não simular login com um usuário fixo nem confundir conexão única com sessões concorrentes independentes. Registrar versão e consumo de recursos. Sem metas de carga e recuperação acordadas, G2 continua aberto; mudança de autoridade requer G6.

A [migração](MIGRACAO.md) continua sendo a saída do Supabase para o PGlite. Não muda CP, Chatwoot ou Hermes. Nenhuma migração real ou implantação é autorizada pelo ADR. [Contrato do serviço](SDD.md) · [Corte e reversão](TRANSICAO.md).

## Histórico — decisões substituídas, sem efeito sobre os pré-requisitos atuais

<details>
<summary>Revisão anterior: qualificação obrigatória também em servidor separado (superada)</summary>

# ADR — Persistência intercambiável: PGlite ou PostgreSQL instalado

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

**Decisão aprovada por Marcelo em 2026-12-13.** Esta revisão sucede a escolha inicial de PGlite como destino exclusivo. O CRM deve operar com **PGlite persistente** ou **PostgreSQL instalado**, em igualdade de suporte, sem mudar os consumidores. O nome `ADR-PGLITE.md` permanece para preservar os vínculos. A decisão de sair dos serviços Supabase continua válida; não implica retirar suporte a PostgreSQL. O [SDD anterior](../infraestrutura/SDD.md) registra a origem, não o estado implantado. Esta decisão não migra o CP, o Chatwoot ou as sessões Hermes. A qualificação dos dois perfis permanece pendente.

## Opções avaliadas

| Opção | Consequência | Decisão |
|---|---|---|
| Manter Supabase | Menos migração; preserva acoplamento nos clientes, permissões e distribuição | Não é o destino. |
| PostgreSQL central e PGlite local | Concorrência convencional, mas dois modelos de persistência e sincronização | Fora da direção aprovada. |
| PGlite por processo sobre o mesmo diretório | Facilita chamadas locais, não garante dono único | Rejeitada. |
| PGlite como única opção | Permite empacotamento local, mas obriga o produto a usar um único motor | Decisão inicial substituída. |
| Usar um socket PostgreSQL para ambos e presumir equivalência | Simplifica a conexão, mas não iguala sessões, concorrência e recuperação | Não aceito como garantia de portabilidade. |
| Serviço de dados com dois adaptadores selecionáveis | Mantém contrato único e infraestrutura específica por motor, ao custo de duas qualificações | **Escolhida. Uma única base autoritativa por instalação em operação normal.** |

A [documentação do socket](https://pglite.dev/docs/pglite-socket) informa que conexões simultâneas são multiplexadas sobre uma única conexão. Não tratar como pool SQL convencional. No perfil PGlite, a execução em Node utilizará [persistência de diretório](https://pglite.dev/docs/filesystems), não memória, IndexedDB do operador ou diretório efêmero. Fixar versões da biblioteca, extensões e formato de armazenamento no ensaio. A [lista de extensões](https://pglite.dev/extensions/) inclui pgcrypto, uuid-ossp, pg_trgm, unaccent e pgvector, este por pacote separado. Confirmar cada função, operador e índice exigidos pela aplicação.

## Decisão e limite da transparência

O Agrelli Data Client chama operações de negócio versionadas do Agrelli Data Service por WebSocket autenticado ou transporte interno equivalente. Não é um túnel de SQL. UI, API de negócio, workers, scheduler, integrações e agentes não escolhem o motor, não recebem credenciais e não importam seus drivers. A composição do serviço escolhe um adaptador para a instalação pelo perfil de configuração. O mesmo artefato dos consumidores funciona nos dois modos. O endpoint de negócio não muda ao trocar o banco.

| Perfil do serviço | Entrada exclusiva | Responsabilidade interna | Falha impeditiva |
|---|---|---|---|
| `pglite` | Diretório persistente identificado | Um proprietário efetivo, fila delimitada, serialização de transações, recuperação do volume | Diretório errado, ausência de posse ou geração concorrente |
| `postgres` | Referência segura da conexão PostgreSQL | Protocolo nativo por socket Unix ou TCP privado com proteção exigida; pool limitado, cliente reservado do início ao fim de cada transação | Destino divergente, TLS exigido inválido, sessão contaminada ou versão incompatível |

Configuração ausente, contraditória ou desconhecida deixa o serviço indisponível. A seleção é do operador no ciclo de inicialização, nunca do pedido. Exigir identidade esperada da base, versão e capacidades obrigatórias antes de liberar trabalho. Falha de conexão não muda o perfil nem cria base vazia. A troca só é transparente para o consumidor **depois** da [migração controlada](MIGRACAO.md); alteração de endereço não transporta fatos, não autoriza corte a quente e não dá direito de escrever nos dois lados.

## Invariantes para admissão

- No perfil PGlite, um processo efetivamente proprietário. Orquestrador com uma réplica não basta durante atualização ou partição. Exigir exclusão verificável no volume e impedimento do escritor antigo antes de assumir. Perda de exclusividade ou volume inesperado implica indisponibilidade para escrita, nunca inicialização vazia automática.
- No perfil PostgreSQL, reservar o mesmo cliente para todas as instruções da transação, inclusive ativação de escopo, commit ou rollback. Não usar `pool.query` para sequenciar transações. Descartar conexão não recuperável e não devolver estado residual ao pool. Várias conexões ao mesmo banco não significam várias autoridades. Ver [protocolo PostgreSQL](https://www.postgresql.org/docs/current/protocol.html) e [transações node-postgres](https://node-postgres.com/features/transactions).
- Autorização e contexto do ator limitados à transação. Após sucesso, cancelamento e exceção, uma consulta do próximo ator não herda identidade, papel nem organização. Provar com dois tenants na instância compartilhada e com reuso e sobreposição de conexões PostgreSQL independentes. Não oferecer SQL arbitrário ao cliente.
- Reserva de trabalho em transação curta; chamadas a serviços externos e LLM fora dela, exceto o próprio protocolo do banco. Medir bloqueio efetivo de consultas longas; se a execução em curso não puder ser interrompida, rejeitar antecipadamente consultas fora do orçamento e usar projeções incrementais. Priorização da fila não interrompe SQL já em execução.
- Não depender de réplica automática, recuperação pontual ou failover não comprovados. Restaurar com escritores suspensos em destino isolado autorizado; testar integridade lógica, corpos externos e posição dos recibos.

## Como decidir se a premissa se sustenta

Congelar a distribuição de consultas, volume, crescimento, mistura de eventos e frequência de pico a partir de evidência autorizada; gerar equivalente sintético. Comparar origem e cada alvo no mesmo orçamento de CPU, memória e disco. Medir p50/p95/p99 por classe, vazão sustentada, espera mais antiga, tempo de recuperação, perda observada, memória e espaço de compactação/restauração. Testar ingestão durante relatório e durante busca vetorial. Não concluir por média, ensaio em memória ou única execução. Registrar versão, hardware, volume e dispersão.

Aprovação exige invariantes íntegros, fila que retorna ao patamar normal, ausência de perda de commits confirmados no ensaio e limites quantitativos acordados antes da medição. Se falhar: bloquear promoção, manter autoridade anterior, publicar a divergência e submeter nova decisão ao proprietário. Nenhuma substituição silenciosa. [Procedimento de migração](MIGRACAO.md).

## Critério de portabilidade

Rodar a mesma suíte de contratos sobre os dois adaptadores reais com o mesmo cliente, dados, versão e operações. Comparar valores, ordenação, tipos observáveis, erros, privacidade, transações e efeitos, não tempos ou planos de consulta idênticos. Validar nos dois sentidos exportação lógica, restauração, reconciliação e retorno após novas escritas. A falta de um motor é prova pendente, nunca aprovação parcial da portabilidade. [Matriz de teste](TESTES.md) · [Contrato técnico](SDD.md) · [Virada](TRANSICAO.md).

## Histórico de decisão

<details>
<summary>Registro original substituído pela decisão acima — não orienta novas instalações</summary>

# ADR — PGlite como persistência central

[Plataforma Agrelli](README.md) · [Decisões e pendências](../../../openspec/changes/consolidar-plataforma-agrelli/design.md) · Contrato-alvo, não atestado de produção.

**Decisão de produto aprovada por Marcelo. Viabilidade de produção ainda não demonstrada.** Este ADR local sucede, para o destino do CRM, a dependência de PostgreSQL servidor e dos serviços Supabase descrita no [SDD anterior](../infraestrutura/SDD.md). O estado de origem e os limites de uso continuam valendo durante a transição. Não altera o banco de Chatwoot, o CP ou o SessionDB Hermes.

## Opções avaliadas

| Opção | Consequência | Decisão |
|---|---|---|
| Manter Supabase | Menos migração; preserva acoplamento nos clientes, permissões e distribuição | Não é o destino. |
| PostgreSQL central e PGlite local | Concorrência convencional, mas dois modelos de persistência e sincronização | Fora da direção aprovada. |
| PGlite por processo sobre o mesmo diretório | Facilita chamadas locais, não garante dono único | Rejeitada. |
| PGlite persistente sob serviço TypeScript | Retira dependência de servidor PostgreSQL e exige coordenação e recuperação próprias | Escolhida, condicionada à qualificação. |

A [documentação do socket](https://pglite.dev/docs/pglite-socket) informa que conexões simultâneas são multiplexadas sobre uma única conexão. Não tratar como pool SQL convencional. A execução em Node utilizará [persistência de diretório](https://pglite.dev/docs/filesystems), não memória, IndexedDB do operador ou diretório efêmero. Fixar versões da biblioteca, extensões e formato de armazenamento no ensaio. A [lista de extensões](https://pglite.dev/extensions/) inclui pgcrypto, uuid-ossp, pg_trgm, unaccent e pgvector, este por pacote separado. Confirmar cada função, operador e índice exigidos pela aplicação.

## Invariantes para admissão

- Um processo efetivamente proprietário. Orquestrador com uma réplica não basta durante atualização ou partição. Exigir exclusão verificável no volume e impedimento do escritor antigo antes de assumir. Perda de exclusividade ou volume inesperado implica indisponibilidade para escrita, nunca inicialização vazia automática.
- Autorização e contexto do ator limitados à transação. Após sucesso, cancelamento e exceção, uma consulta do próximo ator não herda identidade, papel nem organização. Provar com dois tenants e um processo compartilhado. Não oferecer SQL arbitrário ao cliente.
- Reserva de trabalho em transação curta; rede e LLM fora dela. Medir bloqueio efetivo de consultas longas; se a execução em curso não puder ser interrompida, rejeitar antecipadamente consultas fora do orçamento e usar projeções incrementais. Priorização da fila não interrompe SQL já em execução.
- Não depender de réplica automática, recuperação pontual ou failover não comprovados. Restaurar com escritores suspensos em destino isolado autorizado; testar integridade lógica, corpos externos e posição dos recibos.

## Como decidir se a premissa se sustenta

Congelar a distribuição de consultas, volume, crescimento, mistura de eventos e frequência de pico a partir de evidência autorizada; gerar equivalente sintético. Comparar origem e alvo no mesmo orçamento de CPU, memória e disco. Medir p50/p95/p99 por classe, vazão sustentada, espera mais antiga, tempo de recuperação, perda observada, memória e espaço de compactação/restauração. Testar ingestão durante relatório e durante busca vetorial. Não concluir por média, ensaio em memória ou única execução. Registrar versão, hardware, volume e dispersão.

Aprovação exige invariantes íntegros, fila que retorna ao patamar normal, ausência de perda de commits confirmados no ensaio e limites quantitativos acordados antes da medição. Se falhar: bloquear promoção, manter autoridade anterior, publicar a divergência e submeter nova decisão ao proprietário. Nenhuma substituição silenciosa. [Procedimento de migração](MIGRACAO.md).

</details>

</details>
