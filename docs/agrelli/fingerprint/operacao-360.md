# Operação local FP360

> **Escopo do guia:** o caminho `--apply` por PostgreSQL loopback abaixo e o reprocessamento associado descrevem a implementação de origem. Não são comandos do [DEV nativo em PGlite](../plataforma/README.md#dev-nativo-em-pglite). Para o destino, a [matriz F2.10](../../../openspec/changes/consolidar-plataforma-agrelli/plan.md#matriz-de-paridade-da-jornada-para-f210) exige prova própria de ingresso, publicação/replay e leitura: um evento e duas ocorrências explícitas distintas do CP produzem 1 evento / 2 chegadas; replay e evento sem evidência não acrescentam chegada. O recibo e o artefato cifrado precedem a extração, sem ampliar exposição ou inferir pessoa/submissão.

Entrada executável: `scripts/agrelli-fingerprint-360.ts`. Este comando recebe somente arquivos locais explicitamente indicados. Não consulta o provider nem descobre `.env`. A implementação não aplica schema, não cria conexão de provider e não inicia serviços.

## Pré-requisitos e dry-run

Executar dentro de `crm-arthuragrelli`, com o `pnpm` e dependências já declaradas no produto. O operador informa organização e conexão autorizadas, dois arquivos distintos com **32 bytes binários cada**, versões de chave e identificador de entrega. A chave AES e a chave HMAC devem ser diferentes. Os arquivos e seus valores nunca entram na saída.

```bash
pnpm exec tsx scripts/agrelli-fingerprint-360.ts \
  --input /caminho/explicitamente-autorizado/evento-sintetico.json \
  --organization UUID_DA_ORGANIZACAO --connection UUID_DA_CONEXAO \
  --api-format v4 --delivery-id ID_DA_ENTREGA \
  --key-file /caminho/autorizado/chave-aes.bin --key-version aes.v1 \
  --identifier-key-file /caminho/autorizado/chave-hmac.bin --identifier-key-version hmac.v1
```

Sem `--apply`, todas as mutações são simuladas em memória: `mode=dry_run`, `durable=false`. Não é recibo durável, prova de PostgreSQL nem produção. O limite do corpo é 10 MiB. Os bytes do arquivo são cifrados integralmente antes de JSON.parse, inclusive quando o JSON é inválido. A fidelidade da CLI é sempre `semantic_json`: conservar o arquivo byte a byte não comprova os bytes HTTP originais. A biblioteca admite `wire_bytes` somente para um chamador que detenha esses bytes de transporte.

## Aplicação local autorizada

Adicionar `--apply --postgres-url '<URL_POSTGRES_LOOPBACK_AUTORIZADA>'` ao comando. A URL deve conter protocolo `postgresql`/`postgres`, host literal `127.0.0.1` ou `::1`, usuário, senha e banco explícitos; parâmetros de URL e hostname `localhost` são recusados. O valor nunca é impresso. A política operacional exige pedido humano específico para aplicar dados; a disponibilidade da flag não concede essa autorização.

A conexão deve estar previamente configurada pela RPC `agrelli_provider_connection_360_v1`, com a mesma `identifier_key_version`. Trocar essa versão não une identidades automaticamente; rotação exige uma operação própria. A CLI utiliza um `pg.Client` dedicado, nunca um Pool que possa repartir as consultas de uma transação.

Cada RPC executa em uma transação com `SET LOCAL ROLE agrelli_worker`; o login PostgreSQL precisa estar autorizado a assumir esse papel. Não há INSERT/UPDATE/DELETE direto de tabelas na ponte. A RPC de captura confirma corpo cifrado e recibo **antes** de parsing/extração. A publicação usa outra transação. Falha de parsing, formato, extrator ou publicação conserva o artefato, tenta registrar falha segura e devolve `received_pending_retry`. Se o registro da falha também falhar, `failureRecorded=false` deixa esse impedimento explícito; o recibo permanece a referência de recuperação.

O refresh é a exceção que exige isolamento explícito: a ponte abre `BEGIN ISOLATION LEVEL REPEATABLE READ`. Chamadores próprios devem usar `REPEATABLE READ` ou `SERIALIZABLE`; a RPC recusa `READ COMMITTED` antes de alterar as projeções. As duas MVs e o watermark usam o mesmo snapshot. Recebimentos posteriores entram na próxima geração. O watermark continua sendo de recebimento, não certificado de que todos os recibos foram processados.

## Reprocessamento

```bash
pnpm exec tsx scripts/agrelli-fingerprint-360.ts \
  --replay-artifact UUID_DO_ARTEFATO --adapter-version 360.v2 \
  --organization UUID_DA_ORGANIZACAO --connection UUID_DA_CONEXAO \
  --key-file /caminho/autorizado/chave-aes.bin --key-version aes.v1 \
  --identifier-key-file /caminho/autorizado/chave-hmac.bin --identifier-key-version hmac.v1 \
  --apply --postgres-url '<URL_POSTGRES_LOOPBACK_AUTORIZADA>'
```

Replay recupera e autentica o artefato existente sob organização/conexão/chave; cria uma nova tentativa de recibo e extrai com a versão explicitamente indicada. Não recaptura o provider nem cria outro artefato. Não aceita arquivo de entrada nem evidências novas de chegada. Dry-run de replay exige `--artifact-file /caminho/envelope-cifrado.json` no formato `EncryptedFingerprintArtifact`; não acessa PostgreSQL e mantém `durable=false`.

Evento/request é fato do provider, nunca uma chegada por inferência. `--arrivals-file` é opcional no ingresso inicial e recebe array JSON com `occurrenceId`, `occurredAt` ISO e `evidenceKind="cp_explicit_arrival"`, quando essa evidência estiver efetivamente disponível e autorizada. Duas ocorrências distintas podem compartilhar um request. Sem esse arquivo, nenhuma chegada é fabricada. IDs são comparados por HMAC com organização, conexão, domínio e versão de chave; o corpo completo permanece cifrado e restrito.

O arquivo de chegadas pode acrescentar `pagePath` e `attribution`, como neste exemplo sintético:

```json
[
    {
        "occurrenceId": "ocorrencia-sintetica-A",
        "occurredAt": "2026-10-02T12:00:00Z",
        "evidenceKind": "cp_explicit_arrival",
        "pagePath": "/aplicacao-vsl-v2",
        "attribution": {
            "source": "meta",
            "medium": "paid_social",
            "campaignId": "campanha-sintetica"
        }
    },
    {
        "occurrenceId": "ocorrencia-sintetica-B",
        "occurredAt": "2026-10-02T13:00:00Z",
        "evidenceKind": "cp_explicit_arrival",
        "pagePath": "/checkout-wh",
        "attribution": {
            "source": "direct",
            "medium": "none"
        }
    }
]
```

Páginas aceitas: `/`, `/aplicacao-vsl-v2`, `/aplicacao-vsl-v3`, `/aplicacao-form-v2`, `/inscrever-wh-td-v1`, `/checkout-wh`. Fontes: `meta`, `facebook`, `instagram`, `google`, `youtube`, `direct`, `organic`, `referral`, `unknown`. Meios: `paid`, `paid_social`, `cpc`, `organic`, `social`, `email`, `referral`, `none`, `unknown`. Página/fonte/meio fora desses vocabulários são recusados antes de qualquer escrita. `campaignId` é convertido em HMAC por organização/conexão/versão/domínio; a publicação recebe apenas `campaign_reference`, sem texto da campanha. Esses metadados pertencem à ocorrência explícita fornecida, sem derivar uma chegada de tags FP.

## Saída, códigos e laço de retorno

Refresh operacional: `pnpm exec tsx scripts/agrelli-fingerprint-360.ts --refresh` simula a intenção. Com `--apply --postgres-url '<URL_POSTGRES_LOOPBACK_AUTORIZADA>'`, executa a RPC worker `agrelli_fingerprint_refresh_360_v1()` em transação dedicada, publicando as duas MVs juntas. Essa operação do worker abrange os agregados das organizações, sem corpo/identidade na saída; não é tarefa automática do navegador e precisa de autorização local apropriada. Não aceita argumentos de ingresso/replay e não requer keyfiles.

A saída JSON usa indentação de quatro espaços e inclui somente modo, estado, IDs internos, versões e contadores de cobertura. Não imprime corpo, erro original, URL, chave, nome de arquivo de origem nem PII. Códigos de saída: `0` processamento/simulação concluído, `2` recibo conservado com processamento pendente, `1` operação local recusada/falha antes de resultado seguro. Falha sem resultado seguro em apply retorna `durable="unconfirmed"`, sem negar uma captura eventualmente já confirmada. O próximo passo da pendência é replay do `receipt.artifactId` com a versão correta do extrator. `--help` mostra a entrada mínima.

Arestas concretas: arquivo autorizado → CLI → `ingestFingerprint360` → captura RPC → extrator → publicação RPC → leitura 360. O recibo e sua tentativa são a trilha operacional; a cobertura e os fatos publicados alimentam o explorador 360. A CLI é a porta de operação local, a leitura minimizada é a superfície de consumo; raw não é saída do explorador. O retorno de erro consiste no mesmo artefato reprocessável, com versão de extrator e tentativa novas, sem promover Contact/Application/lead e sem entregas externas. Configuração ausente falha de modo visível, sem segredo padrão.

Validação focada sem ambientes locais: `pnpm exec vitest run --config tests/unit/agrelli-import-fingerprint.vitest.config.mjs lib/agrelli/fingerprint/360/ingest.test.ts`. Invariantes PostgreSQL usam exclusivamente o harness efêmero `pnpm test:db`, com fixtures sintéticas autorizadas; não utilizar banco ativo como fixture.
