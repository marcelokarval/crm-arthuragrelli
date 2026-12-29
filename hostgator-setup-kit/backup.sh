#!/usr/bin/env bash
# Backup: dump do banco (Supabase) + snapshot das sessões do WhatsApp.
# Supabase free NÃO tem backup automático — rode isto num cron diário.
#
#   crontab -e →  0 3 * * *  cd /caminho/karval-crm && bash hostgator-setup-kit/backup.sh
source "$(dirname "$0")/_common.sh"
if [[ ${1:-} == --pre-update ]]; then
  # O atualizador exporta as conexões sob flock. Compare antes de abrir o dump.
  readonly destino_atualizacao="$(url_do_schema)"
fi
enter_project
if [[ ${1:-} == --pre-update ]]; then
  [[ -n $destino_atualizacao && $(url_do_schema) == "$destino_atualizacao" ]] ||
    refuse 'A conexão de schema mudou antes do backup. Confira o .env.'
fi

BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
umask 077
mkdir -p "$BACKUP_DIR"
# O cron e o pré-update podem começar no mesmo segundo. O sufixo também
# identifica o snapshot WAHA correspondente. O link nunca substitui um dump.
parcial=$(mktemp "$BACKUP_DIR/.db-$(date +%Y%m%d-%H%M%S)-XXXXXX")
trap 'rm -f -- "$parcial"' EXIT
ts="${parcial##*/.db-}"

step "Dump do banco → $BACKUP_DIR/db-$ts.sql.gz"
# Pela conexão de SCHEMA (url_do_schema), não pela do app: `pg_dump` só despeja
# o que a role enxerga, e com uma role menor — a que recomendamos no `.env` de
# quem usa Supabase próprio — o backup sai PARCIAL e sai verde. Falha silenciosa
# de backup é a pior das falhas: só aparece na hora de restaurar.
# A retenção e o operador só devem encontrar o arquivo após o sucesso das
# duas etapas. O temporário fica no mesmo volume para a troca ser atômica.
docker run --rm postgres:17-alpine pg_dump "$(url_do_schema)" --no-owner --no-privileges \
  | gzip > "$parcial"
ln -- "$parcial" "$BACKUP_DIR/db-$ts.sql.gz" || die 'Não foi possível disponibilizar o backup sem sobrescrever arquivos.'
rm -f -- "$parcial"
trap - EXIT
c_grn "✓ banco: $(du -h "$BACKUP_DIR/db-$ts.sql.gz" | awk '{print $1}')"

servicos="$(dc config --services)" || die "Não consegui verificar os serviços do Compose."
if grep -Fxq waha <<< "$servicos"; then
  step "Snapshot das sessões do WhatsApp → $BACKUP_DIR/waha-$ts.tgz"
  cid="$(dc ps -aq waha)"
  [[ -n "$cid" && "$cid" != *$'\n'* ]] || die "Contêiner WAHA ausente ou ambíguo."
  vol="$(docker inspect --format '{{range .Mounts}}{{if and (eq .Destination "/app/.sessions") (eq .Type "volume")}}{{.Name}}{{end}}{{end}}' "$cid")"
  [ -n "$vol" ] && docker volume inspect "$vol" >/dev/null || die "Volume de sessões WAHA indisponível."
  parcial=$(mktemp "$BACKUP_DIR/.waha-$ts-XXXXXX")
  trap 'rm -f -- "$parcial"' EXIT
  docker run --rm -v "$vol:/data:ro" alpine:3.20 tar czf - -C /data . > "$parcial"
  ln -- "$parcial" "$BACKUP_DIR/waha-$ts.tgz" || die 'Não consegui publicar o snapshot WAHA sem sobrescrever arquivos.'
  rm -f -- "$parcial"
  trap - EXIT
  c_grn "✓ sessões WhatsApp salvas"
fi

# Retenção: mantém os 14 mais recentes de cada tipo.
step "Limpando backups antigos (mantém 14)"
ls -1t "$BACKUP_DIR"/db-*.sql.gz 2>/dev/null | tail -n +15 | xargs -r rm -f
if compgen -G "$BACKUP_DIR/waha-*.tgz" >/dev/null; then
  ls -1t "$BACKUP_DIR"/waha-*.tgz | tail -n +15 | xargs -r rm -f
fi
c_grn "✓ backup concluído em $BACKUP_DIR"
