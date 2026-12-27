# Referência normativa do CRM — database-migrations

Parte de [AGENTS.md](../../AGENTS.md); ler antes de atuar no escopo indicado na raiz. Não concede novas permissões. Paths em crases e comandos continuam relativos à raiz do repositório. Remissões herdadas a outras seções de AGENTS seguem sua tabela de leitura obrigatória.

**Contexto de leitura:** esta seção descreve a trilha Supabase da origem. A referência do destino é [adaptação de schema em PGlite](../agrelli/plataforma/MIGRACAO.md#dev-nativo--schema-e-substituição-por-consumidor), com a distinção entre os dois caminhos já registrada no [DoD do CRM](../../AGENTS.md#critério-de-conclusão--definition-of-done).

## Migrations & Banco

1. Toda alteração de schema exige migration nova `<timestamp>_<NNNN>_<slug>.sql`. Calcular o próximo NNNN pelo maior número sequencial, não pelo último timestamp da listagem. Nunca editar migration aplicada.
2. Preferir operações idempotentes e portáveis em psql. Seguir o runner existente: não adicionar BEGIN/COMMIT nem temp table ON COMMIT DROP fora de transação apropriada.
3. Data migration deve servir a qualquer tenant: sem IDs hardcoded; conferir FKs no catálogo, preservar histórico e corrigir/deduplicar dados antes de adicionar constraint.
4. Atualizar `supabase/migrations/MANIFEST.md` e acrescentar bloco idempotente no fim de `supabase/baseline.sql`. O kit aplica o baseline em install e update; migration sem baseline não chega a essa instalação.
5. Provar install fresh e reaplicação/update em Postgres descartável no piso suportado pelo projeto. Conferir antes/depois e invariantes; regenerar `lib/database.types.ts` quando mudar contrato. Não aplicar migration/baseline em ambiente ativo sem autorização específica.
6. Função em `public`: revogar EXECUTE de `PUBLIC` e `anon` separadamente, concedendo apenas a quem precisa. Grants diretos e default privileges são fontes distintas; revogar só uma não fecha a RPC. Conferir também os demais papéis e `security definer`; gate em `tests/invariants/hardening-definer-varredura.test.ts`.

