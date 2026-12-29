#!/usr/bin/env bash
# Restaura o banco a partir de um dump gerado pelo backup.sh.
# Use um banco vazio e isolado com os papéis e extensões necessários.
#
#   bash hostgator-setup-kit/restore.sh backups/db-20260702-030000.sql.gz
source "$(dirname "$0")/_common.sh"
enter_project

DUMP="${1:-}"
[ -n "$DUMP" ] && [ -f "$DUMP" ] || die "Uso: restore.sh <arquivo-db-*.sql.gz>"

c_ylw '⚠ Confira a conexão de schema: o destino deve ser um banco vazio e isolado.'
read -r -p "Digite 'RESTAURAR' para confirmar: " a
[ "$a" = "RESTAURAR" ] || die "Cancelado."

step "Conferindo $DUMP"
# O psql pode receber EOF e confirmar uma transação antes de o gzip informar
# erro de integridade. Termine a descompressão em arquivo privado antes do SQL.
umask 077
sql=$(mktemp)
trap 'rm -f "$sql"' EXIT
# pg_dump 17 emite este SET mesmo ao exportar PG15. Ajuste só o preâmbulo;
# linhas idênticas dentro de COPY ou de funções precisam permanecer intactas.
gzip -dc -- "$DUMP" | LC_ALL=C sed "1,20 {
  /^SET transaction_timeout = 0;$/c\\
SELECT pg_catalog.set_config('transaction_timeout', '0', false) WHERE pg_catalog.current_setting('transaction_timeout', true) IS NOT NULL;
}" > "$sql" \
  || die 'Falha ao descompactar o backup.'
head -n 5 "$sql" | grep -Fxq -- '-- PostgreSQL database dump' &&
  tail -n 10 "$sql" | grep -Fxq -- '-- PostgreSQL database dump complete' \
  || die 'Dump SQL do kit ausente ou incompleto.'

step "Restaurando $DUMP"
psql_run -X --single-transaction -f - < "$sql" \
  || die 'Falha na restauração — verifique o destino antes de prosseguir.'
c_grn '✓ banco restaurado'

c_ylw 'Confira dados, permissões e compatibilidade antes de trocar a conexão do app.'
