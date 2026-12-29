#!/usr/bin/env bash
# Prova do `hostgator-setup-kit/update.sh` num repositório git descartável, com
# `docker` e `crontab` substituídos por dublês — nada aqui toca a máquina de
# quem roda (nenhum container sobe, nenhum crontab real é escrito).
#
#   bash tests/shell/update-guard.test.sh
#
# O que está sob prova (defeitos reais achados na revisão final da branch):
#   1. Alvo ANTERIOR ao que está instalado é recusado ANTES do backup — numa
#      instalação que segue a `main`, `git describe --exact-match` é vazio e a
#      comparação de tags passa batido: sem a guarda de ancestralidade, o
#      script rebobinava a instalação para a última tag publicada.
#   2. `--force` continua sendo a saída explícita de quem quer mesmo voltar.
#   3. A imagem escolhida é GRAVADA no .env (não só exportada), sem duplicar a
#      chave a cada execução — senão o próximo `docker compose up -d` do dono
#      volta pro ":latest" e desfaz a atualização.
#   4. A linha de cron do agente entra na pasta do projeto (o agent.sh resolve
#      o projeto pelo diretório corrente, e no cron o CWD é o home).
#   5. Mesmo quando o update é recusado, o agente da tela fica instalado — é o
#      que faz o bootstrap pelo terminal ter fim.
#   6. `compare_failed` no heartbeat tem DUAS linhas independentes em
#      agent.sh que podem acendê-lo (CONTIDA=2 vindo do `is_already_in_head`,
#      e o fallback de "nenhuma tag conhecida + fetch falhou") — casos 8 e 9
#      isolam cada uma, provado por sabotagem cirúrgica de cada linha.
set -uo pipefail

# O namespace das imagens publicadas, lido da FONTE (hostgator-setup-kit/_common.sh)
# em vez de repetido aqui. Este arquivo tinha o literal em 29 lugares — fixtures e
# asserções —, o que amarrava a suíte a UM publicador: um fork que publica as
# próprias imagens fica vermelho sem ter quebrado nada. O que estes casos provam é
# que as três imagens andam na MESMA versão, e isso independe de quem publica.
#
# O CUSTO DE DERIVAR, e onde ele é pago. Enquanto o literal estava aqui, este
# arquivo era a única canária do repo contra um IMG_NS errado: um valor trocado
# reprovava 4 casos (medido). Derivando, ele deixa de reprovar — os testes
# passam a concordar entre si sobre o valor errado, que é a família do teste que
# mede a si mesmo. A proteção não sumiu: mudou de lugar, para
# `tests/unit/namespace-das-imagens.test.ts`, que assere o literal UMA vez e
# confere que o compose, o `.env` de exemplo e o workflow de publicação dizem o
# mesmo. Se você veio parar aqui procurando a guarda do namespace, é lá.
NS="$(sed -n 's/^IMG_NS="\(.*\)"$/\1/p' "$(cd "$(dirname "${BASH_SOURCE[0]}")/../../hostgator-setup-kit" && pwd)/_common.sh" | head -1)"
[ -n "$NS" ] || { echo "não consegui ler IMG_NS de _common.sh"; exit 1; }
# Exportado porque o dublê de `docker` (escrito mais abaixo num heredoc quoted)
# resolve $NS em tempo de execução, já dentro de outro processo.
export NS


# Capturado ANTES de qualquer `cd`: o script muda de diretório várias vezes, e
# `${BASH_SOURCE[0]}` é relativo ao cwd de quem invocou. Resolvê-lo lá embaixo
# devolvia string vazia, e o `.` virava `/_common.sh`.
KIT_DIR_TESTE="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../hostgator-setup-kit" && pwd)"

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

# git de verdade, resolvido ANTES de $WORK/bin entrar no PATH (senão o shim
# abaixo se acharia a si mesmo e recursaria pra sempre).
REAL_GIT="$(command -v git)"

FAILS=0
check() {  # check <descrição> <comando de verificação...>
  if "${@:2}"; then printf '  ✓ %s\n' "$1"; else printf '  ✗ %s\n' "$1"; FAILS=$((FAILS + 1)); fi
}

# ── Dublês de `docker` e `crontab` ───────────────────────────────────────────
mkdir -p "$WORK/bin"
cat > "$WORK/bin/docker" <<'STUB'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "$DOCKER_LOG"
case " $* " in
  *' config --services '*)
    printf '%s\n' redis srh app worker scheduler caddy
    if [[ ${WAHA_TESTE:-} == sim ]]; then echo waha; fi
    if [[ ${VOZ_TESTE:-} == sim ]]; then echo wacalls; fi ;;
  *' config --format yaml '*)
    app="$NS/karval-crm@$APP_DIGEST"; worker="$NS/karval-worker@$WORKER_DIGEST"
    if [[ ${INVERTER_IMAGENS:-} == sim ]]; then tmp=$app; app=$worker; worker=$tmp; fi
    printf 'services:\n  app:\n    image: %s\n  worker:\n    image: %s\n  scheduler:\n    image: %s\n' "$app" "$worker" "$NS/karval-scheduler@$SCHEDULER_DIGEST"
    exit "${CONFIG_RC:-0}" ;;
  *' ps -aq waha '*) echo waha-id ;;
  *' inspect '*waha-id*) echo volume-sessoes ;;
  *' tar czf '*)
    # Simula inclusive um tar interrompido depois da primeira escrita.
    destino="$*"; destino=${destino##*tar czf }; destino=${destino%% *}
    if [[ $destino == - ]]; then printf '%s' "$CONTEUDO_DUMP"
    else printf '%s' "$CONTEUDO_DUMP" > "$BACKUP_DIR/${destino##*/}"; fi
    exit "${TAR_RC:-0}" ;;
  *' inspect '*container-app*'image.version'*|*' inspect '*'image.version'*container-app*)
    sha=$(git rev-parse HEAD)
    versao=$(git describe --tags --exact-match HEAD 2>/dev/null || echo "$sha")
    echo "${APP_RODANDO:-true ${versao#v} $sha}" ;;
  *' inspect '*'Config.Image'*) if [[ ${COM_LABEL:-} == sim ]]; then echo worker; fi ;;
  *' image inspect '*'image.revision'*)
    if [[ ${!#} == */karval-scheduler@sha256:* && ( ${SEM_DIGEST_LOCAL:-} == sim || -e $DOCKER_LOG.sem-cache ) ]]; then exit 1; fi
    versao=${APP_IMAGE##*:}
    sha=$(git rev-parse "refs/tags/v$versao^{commit}") || exit 1
    if [[ ${!#} == */karval-worker@sha256:* && $versao == 1.1.0 && ${OUTRA_REVISAO:-} == sim ]]; then sha=$(git rev-parse v0.9.0); fi
    echo "sha256:esperada $versao $sha" ;;
  *' image inspect '*'image.version'*) echo 0.9.0 ;;
  *" pg_dump "*) printf '%s\n' "$CONTEUDO_DUMP" ;;
  *" psql "*" -c create extension "*)
    echo 'psql: error: connection to server at DADO_PRIVADO failed' >&2
    exit "${EXT_RC:-0}" ;;
  *" psql "*" -f /b.sql "*)
    echo 'psql:/b.sql:10: NOTICE:  00000: DADO_PRIVADO' >&2
    echo 'psql:/b.sql:123: ERROR:  42501: DADO_PRIVADO' >&2
    echo 'DETAIL: DADO_PRIVADO' >&2
    exit "${SQL_RC:-0}" ;;
  *" buildx imagetools inspect "*)
    if [[ $4 == *:trio-* && ${SEM_CONFIRMACAO:-} == sim ]]; then exit 1; fi
    if [[ ${ALVO_INDISPONIVEL:-} == sim && $4 == */karval-worker:1.1.0 ]]; then exit 1; fi
    printf 'sha256:%064d\n' 1
    exit "${MANIFEST_RC:-0}" ;;
  *" compose "*" pull --policy always "*)
    if [[ ${ALTERAR_ENV:-} == sim ]]; then echo 'SUPABASE_DB_ADMIN_URL=postgresql://outro/banco' >> .env; fi
    for arg in "$@"; do
      if [[ $arg == */docker-compose.prod.yml ]]; then grep 'image: redis:' "$arg" >> "$DOCKER_LOG"; fi
    done
    echo "trio=$APP_IMAGE $WORKER_IMAGE $SCHEDULER_IMAGE" >> "$DOCKER_LOG"
    echo "digests=$APP_DIGEST $WORKER_DIGEST $SCHEDULER_DIGEST" >> "$DOCKER_LOG"
    exit "${PULL_RC:-0}" ;;
  *" ps -q "*) echo "container-${!#}" ;;
  *" compose "*" up -d ") exit "${CADDY_RC:-${UP_RC:-0}}" ;;
  *' up -d redis srh app worker scheduler '*) exit "${UP_RC:-0}" ;;
  *' up -d --force-recreate --no-deps caddy '*) exit "${CADDY_RC:-0}" ;;
  *' exec -T caddy pgrep -x caddy '*)
    if [[ ${CADDY_TARDIO:-} == 1 ]] && awk '/force-recreate --no-deps caddy/{recriado=1} recriado && /exec container-scheduler pgrep crond/{pronto=1} END{exit !pronto}' "$DOCKER_LOG"; then exit 1; fi
    exit "${CADDY_PROCESS_RC:-0}" ;;
  *" image inspect "*)
    if [[ ${!#} == */karval-scheduler@sha256:* && ( ${SEM_DIGEST_LOCAL:-} == sim || -e $DOCKER_LOG.sem-cache ) ]]; then exit 1; fi
    echo "sha256:esperada" ;;
  *" inspect "*container-worker*) echo "${WORKER_STATE:-true sha256:esperada}" ;;
  *" inspect "*container-scheduler*) echo "${SCHEDULER_STATE:-true sha256:esperada}" ;;
  *" inspect "*container-*) echo "true sha256:esperada" ;;
  *' exec container-worker node '*'/healthz'*)
    if [[ ${FALHA_APOS_SUBIR:-} == worker ]] && grep -q ' up -d' "$DOCKER_LOG"; then exit 1; fi
    exit 0 ;;
  *' exec container-scheduler pgrep crond '*)
    if [[ ${FALHA_APOS_SUBIR:-} == scheduler ]] && grep -q ' up -d' "$DOCKER_LOG"; then exit 1; fi
    exit 0 ;;
  # Healthcheck do update.sh: "docker compose ... exec -T app node -e ...".
  # O dublê responde o que o app RESPONDE DE VERDADE — capturado da instalação
  # em produção. Antes aqui vinha {"status":"ok"}, um formato que /api/v1/health
  # nunca emitiu: `ok` é o vocabulário dos CHECKS individuais, e o status geral
  # usa healthy|degraded|unhealthy. Um dublê que fala um dialeto inventado
  # aprova código que o app real reprovaria — foi exatamente por casar
  # '"status":"ok"' no JSON cru que o kit dava por saudável um app com o BANCO
  # FORA, desde que qualquer outro check estivesse de pé.
  # São duas linhas porque o probe imprime o status geral e depois o corpo.
  *" exec "*)   printf 'healthy\n{"data":{"status":"healthy","version":"0.1.0","checks":{"supabase":{"status":"ok","latency_ms":268},"redis":{"status":"ok","latency_ms":4},"waha":{"status":"ok","latency_ms":6}}}}\n' ;;

esac
exit 0
STUB
cat > "$WORK/bin/crontab" <<'STUB'
#!/usr/bin/env bash
[ "${1:-}" = "-l" ] && { [ -f "$FAKE_CRONTAB" ] && cat "$FAKE_CRONTAB"; exit 0; }
if [[ ${1:-} == - ]]; then
  cat > "$FAKE_CRONTAB.tmp"
  if [[ ${DRAIN_RC:-0} != 0 ]] && tail -1 "$FAKE_CRONTAB.tmp" | grep -q 'event-log-drain'; then exit "$DRAIN_RC"; fi
  mv "$FAKE_CRONTAB.tmp" "$FAKE_CRONTAB"
fi
exit 0
STUB
# Na VPS Linux exercitamos a mesma exclusão mútua do cron e do terminal.
if command -v flock >/dev/null; then
  FLOCK_REAL=1
else
  FLOCK_REAL=0
  printf '#!/usr/bin/env bash\nexit 0\n' > "$WORK/bin/flock"
  chmod +x "$WORK/bin/flock"
fi
# O "app": responde ao heartbeat que ALGUÉM PEDIU uma atualização (é o que faz
# o agente sair do heartbeat e ir executar) e guarda cada corpo enviado, que é
# como a prova lê o desfecho reportado.
cat > "$WORK/bin/curl" <<'STUB'
#!/usr/bin/env bash
payload=""
while [ $# -gt 0 ]; do
  if [[ $1 == https://*/api/v1/system/agent ]]; then echo "$1" >> "$CURL_LOG.url"; fi
  [ "$1" = "-d" ] && { shift; payload="$1"; }
  shift
done
printf '%s\n' "$payload" >> "$CURL_LOG"
case "$payload" in
  *heartbeat*) printf '{"data":{"update_requested":%s,"run_id":"11111111-1111-4111-8111-111111111111","to_version":"%s"}}\n200' "${PEDIDO:-true}" "${DESTINO-v1.1.0}" ;;
  *)           printf '{"data":{}}\n200' ;;
esac
STUB
# `git` de verdade para tudo, EXCETO `fetch --unshallow` quando
# FORCE_UNSHALLOW_FAIL=1 estiver no ambiente — é o que isola o caso 8 (a
# comparação genuinamente NÃO SABE porque o unshallow falhou) de um fetch
# --tags comum, que continua funcionando contra a origin de verdade. Fora
# desse gate (a maioria das chamadas do arquivo inteiro, casos 1-7 incluídos)
# o dublê é 100% transparente.
cat > "$WORK/bin/git" <<STUB
#!/usr/bin/env bash
if [ "\${FORCE_UNSHALLOW_FAIL:-0}" = "1" ]; then
  for a in "\$@"; do
    if [ "\$a" = "--unshallow" ]; then
      echo "fatal: simulated unshallow failure" >&2
      exit 1
    fi
  done
fi
exec "$REAL_GIT" "\$@"
STUB
chmod +x "$WORK/bin/docker" "$WORK/bin/crontab" "$WORK/bin/curl" "$WORK/bin/git"
export DOCKER_LOG="$WORK/docker.log" CURL_LOG="$WORK/curl.log"
export FAKE_CRONTAB="$WORK/crontab.txt"
export PATH="$WORK/bin:$PATH"

# ── Instalação de mentira: repo git + kit + .env ─────────────────────────────
PROJ="$WORK/karval-crm"
mkdir -p "$PROJ/hostgator-setup-kit" "$PROJ/supabase"
cp "$REPO_ROOT/hostgator-setup-kit/_common.sh" "$REPO_ROOT/hostgator-setup-kit/update.sh" \
   "$REPO_ROOT/hostgator-setup-kit/agent.sh" "$PROJ/hostgator-setup-kit/"
# backup.sh de mentira: deixa um rastro. É o marco "o script já começou a
# mexer" — a guarda de retrocesso só vale se abortar ANTES dele.
BACKUP_MARK="$WORK/backup-rodou"
cat > "$PROJ/hostgator-setup-kit/backup.sh" <<STUB
#!/usr/bin/env bash
touch "$BACKUP_MARK"
exit "\${BACKUP_RC:-0}"
STUB
# shellcheck disable=SC2016  # o ${APP_IMAGE} é literal DENTRO do compose
printf 'services:\n  app:\n    image: \${APP_IMAGE:-x}\n' > "$PROJ/docker-compose.prod.yml"
printf 'select 1;\n' > "$PROJ/supabase/baseline.sql"
cat > "$PROJ/.env" <<ENV
APP_IMAGE=${NS}/karval-crm:latest
APP_PULL_POLICY=always
SUPABASE_DB_URL=postgresql://x/y
NEXT_PUBLIC_APP_URL=https://crm.exemplo.com.br
INTERNAL_SECRET=segredo
NUVEMSHOP_OAUTH_ENCRYPTION_KEY=chave
ENV
chmod 600 "$PROJ/.env"

cd "$PROJ" || exit 1
git init --quiet
git config user.email t@t.t; git config user.name t
# Igual ao clone de produção: mudar de tag não pode trocar a conexão local.
printf '.env\n' > .gitignore
git add -A
git commit --quiet -m "v0.9.0"
git tag v0.9.0
# Instalação que SEGUE A MAIN: HEAD à frente da última tag publicada.
echo topo > topo.txt; git add -A; git commit --quiet -m "topo da main"

OUTFILE="$WORK/saida.txt"
run_update() {  # run_update <args...> → saída em $OUTFILE, status em $RC
  rm -f "$BACKUP_MARK"
  RC=0
  bash hostgator-setup-kit/update.sh "$@" > "$OUTFILE" 2>&1 || RC=$?
}

# A primeira troca de registro seleciona o kit da release ANTES de executar
# update.sh. A instalação continua com o .env antigo até o novo kit gravar os pins.
migrar_registro() (
  local kit=hostgator-setup-kit/_common.sh antigo=ghcr.io/marcelokarval
  export DOCKER_LOG="$WORK/migracao.log" FAKE_CRONTAB="$WORK/migracao.cron"
  git clone -q --no-local "$PROJ" "$WORK/migracao" || return 1
  cd "$WORK/migracao" || return 1
  git config user.email t@t.t
  git config user.name t
  cp "$PROJ/.env" .env || return 1
  sed -i "s|^IMG_NS=.*|IMG_NS=\"$antigo\"|" "$kit" || return 1
  sed -i "s|^APP_IMAGE=.*|APP_IMAGE=$antigo/karval-crm:1.0.0|" .env
  printf 'WORKER_IMAGE=%s/karval-worker:1.0.0\nSCHEDULER_IMAGE=%s/karval-scheduler:1.0.0\n' "$antigo" "$antigo" >> .env
  git commit -qam 'kit protegido com registro anterior' || return 1
  git tag v1.0.0 || return 1
  cp "$REPO_ROOT/$kit" "$kit" || return 1
  git commit -qam 'novo registro' || return 1
  git tag v2.0.0 || return 1
  git checkout -q --detach v1.0.0 || return 1
  MANIFEST_RC=1 run_update --to v2.0.0
  [[ $RC == 3 && ! -f $BACKUP_MARK ]] || return 1
  grep -Fq "imagetools inspect $antigo/karval-crm:2.0.0 " "$DOCKER_LOG" || return 1
  : > "$DOCKER_LOG"
  git checkout -q --detach --no-overwrite-ignore v2.0.0 || return 1
  run_update --to v2.0.0
  [[ $RC == 0 && -f $BACKUP_MARK ]] || return 1
  if grep -Fq "$antigo" "$DOCKER_LOG"; then return 1; fi
  grep -Fxq "trio=$NS/karval-crm:2.0.0 $NS/karval-worker:2.0.0 $NS/karval-scheduler:2.0.0" "$DOCKER_LOG" || return 1
  grep -Fxq "APP_IMAGE=$NS/karval-crm:2.0.0" .env &&
    grep -Fxq "WORKER_IMAGE=$NS/karval-worker:2.0.0" .env &&
    grep -Fxq "SCHEDULER_IMAGE=$NS/karval-scheduler:2.0.0" .env
)
check 'kit protegido no GHCR migra os três pins pelo kit da tag aprovada' migrar_registro

echo "── 1. Alvo anterior ao instalado é recusado antes do backup"
run_update --to v0.9.0
check "aborta com status != 0" test "$RC" -ne 0
check "explica em português que é retrocesso" grep -q "ANTERIOR à que já está instalada" "$OUTFILE"
check "não chegou a rodar o backup" test ! -f "$BACKUP_MARK"

echo "── 2. Sem --to, a última tag publicada também é recusada se já está no HEAD"
# É o caso do defeito: o dono copia da tela o comando sem argumento nenhum.
run_update
check "aborta com status != 0" test "$RC" -ne 0
check "não chegou a rodar o backup" test ! -f "$BACKUP_MARK"
check "mesmo recusando, deixou o agente da tela instalado (com cd no diretório do projeto)" \
  grep -q "cd ${PROJ} && bash hostgator-setup-kit/agent.sh" "$FAKE_CRONTAB"

echo "── 3. --force é a saída explícita de quem quer mesmo voltar"
run_update --to v0.9.0 --force
check "passou da guarda e rodou o backup" test -f "$BACKUP_MARK"

echo "── 4. Atualização de verdade grava a imagem no .env, sem duplicar a chave"
# Estado de quem sofreu um rollback antes: o agente deixou a imagem apontando
# para um ID local e a política em "missing" (ID não se puxa do registro).
set_env_missing() { grep -v '^APP_PULL_POLICY=' .env > .env.t; echo 'APP_PULL_POLICY=missing' >> .env.t; mv .env.t .env; }
set_env_missing
git checkout --quiet main 2>/dev/null || git checkout --quiet master
printf '  redis:\n    image: redis:7-alpine\n' >> docker-compose.prod.yml
# A tag de destino não leva arquivos operacionais criados no ensaio anterior,
# como .update.lock, que impediria o checkout na instalação de origem.
echo nova > nova.txt
git add -u
git add nova.txt
git commit --quiet -m "v1.1.0"
git tag v1.1.0
git checkout --quiet v0.9.0
cp .env "$WORK/pins-antes"
: > "$DOCKER_LOG"
MANIFEST_RC=1 run_update --to v1.1.0
check "tag sem trio é recusa anterior a qualquer rollback" test "$RC" -eq 3
SEM_CONFIRMACAO=sim run_update --to v1.1.0
check "três imagens sem confirmação são recusadas" test "$RC" -eq 3
check "não baixa nem faz backup sem confirmação" test -z "$(grep ' pull ' "$DOCKER_LOG")$(test ! -f "$BACKUP_MARK" || echo backup)"
PULL_RC=1 run_update --to v1.1.0
check "leu as dependências do Compose da tag futura" grep -q 'image: redis:7-alpine' "$DOCKER_LOG"
check "pull recebe os três pins de destino" grep -Fxq "trio=$NS/karval-crm:1.1.0 $NS/karval-worker:1.1.0 $NS/karval-scheduler:1.1.0" "$DOCKER_LOG"
check "pull parcial interrompe antes do checkout" test "$RC" -eq 3
digest=$(printf 'sha256:%064d' 1)
check 'pull por digest do trio confirmado' grep -Fxq "digests=$digest $digest $digest" "$DOCKER_LOG"
SEM_DIGEST_LOCAL=sim run_update --to v1.1.0
check 'sem o digest local não troca checkout nem aplica SQL' test "$RC" -eq 3
check 'sem o digest local não inicia o backup' test ! -e "$BACKUP_MARK"
OUTRA_REVISAO=sim run_update --to v1.1.0
check 'worker de outro commit recusa antes do backup e do SQL' test "$RC" -eq 3
check 'commit divergente preserva checkout' test "$(git rev-parse HEAD)" = "$(git rev-parse v0.9.0)"
check 'commit divergente não roda backup' test ! -e "$BACKUP_MARK"
BACKUP_RC=1 run_update --to v1.1.0
check "backup incompleto recusa antes de tocar no banco" test "$RC" -eq 3
check "tentou salvar o backup" test -f "$BACKUP_MARK"
check "código permanece na versão anterior" test "$(git describe --tags --exact-match)" = v0.9.0
check "preserva todos os pins" cmp -s .env "$WORK/pins-antes"
check "sem schema ou reinício" test -z "$(grep -E 'psql| up -d' "$DOCKER_LOG")"
: > "$CURL_LOG"
MANIFEST_RC=1 bash hostgator-setup-kit/agent.sh > "$WORK/pendente.out" 2>&1
check "não oferece versão incompleta" grep -Fq '"latest_version":"","compare_failed":true' "$CURL_LOG"
: > "$CURL_LOG"
SEM_CONFIRMACAO=sim bash hostgator-setup-kit/agent.sh > "$WORK/sem-confirmacao.out" 2>&1
check "não oferece trio sem confirmação" grep -Fq '"latest_version":"","compare_failed":true' "$CURL_LOG"
check "sem falso rollback" test -z "$(grep 'failed_rolled_back' "$CURL_LOG")"
run_update --to v1.1.0
check "a atualização termina com sucesso" test "$RC" -eq 0
check ".env aponta para a imagem da versão instalada" grep -q "^APP_IMAGE=${NS}/karval-crm:1.1.0$" .env
check "a chave APP_IMAGE não duplicou" test "$(grep -c '^APP_IMAGE=' .env)" -eq 1
for chave in APP_DIGEST WORKER_DIGEST SCHEDULER_DIGEST; do
  check "$chave gravado uma vez" test "$(grep -Fxc "$chave=$digest" .env)" -eq 1
done
WORKER_STATE='true sha256:anterior' run_update --to v1.1.0
check "worker antigo em execução impede sucesso mesmo com cache atualizado" test "$RC" -ne 0
check "tenta convergir o worker antigo" test -e "$BACKUP_MARK"
check 'divergência depois do SQL preserva a guarda até a reconciliação' rmdir .karval-schema-pendente
# A troca do checkout e do app pode ter concluído sem o worker. O próximo
# processo do cron precisa detectar a divergência mesmo sem uma tag mais nova.
git remote add origin "$PROJ" # fetch bem-sucedido, sem mascarar a prova com erro de rede
: > "$CURL_LOG"
PEDIDO=false WORKER_STATE='true sha256:anterior' bash hostgator-setup-kit/agent.sh
check 'não declara em dia o app novo com worker antigo' grep -Fq '"latest_version":"","compare_failed":true' "$CURL_LOG"
: > "$CURL_LOG"
: > "$DOCKER_LOG"
PEDIDO=true SCHEDULER_STATE='false sha256:esperada' bash hostgator-setup-kit/agent.sh
check 'recusa pedido pendente com scheduler parado' grep -Fq '"status":"failed"' "$CURL_LOG"
check 'recusa antes de baixar, aplicar SQL ou reiniciar' test -z "$(grep -E ' pull | psql | up -d' "$DOCKER_LOG")"
: > "$CURL_LOG"
PEDIDO=false bash hostgator-setup-kit/agent.sh
check 'trio reconciliado volta a confirmar a versão' grep -Fq '"compare_failed":false' "$CURL_LOG"
git remote remove origin
run_update --to v1.1.0
check "trio instalado permite repetição sem backup" test ! -e "$BACKUP_MARK"
check "repetição confirma a versão" grep -q 'Nada a atualizar' "$OUTFILE"
echo '── Retomada do cron após subida saudável'
rm -f "$FAKE_CRONTAB"
: > "$DOCKER_LOG"
DRAIN_RC=1 run_update --to v1.1.0 --force
check 'cron falhou depois da subida' grep -q ' up -d' "$DOCKER_LOG"
check 'falha de gravação do cron retorna erro' test "$RC" -ne 0
check 'nenhuma conclusão antes do cron' test -z "$(grep 'Atualização concluída' "$OUTFILE")"
check 'cron pendente sem bloquear o banco reconciliado' test ! -e .karval-schema-pendente
: > "$DOCKER_LOG"
DRAIN_RC=1 run_update --to v1.1.0
check 'mesma versão não oculta falha persistente no cron' test "$RC" -ne 0
check 'sem falso sucesso na repetição' test -z "$(grep 'Nada a atualizar' "$OUTFILE")"
run_update --to v1.1.0
check 'recupera o cron com a mesma versão' test "$RC" -eq 0
check 'drain realmente gravado' test "$(grep -c 'event-log-drain' "$FAKE_CRONTAB")" -eq 1
check 'preserva o cron do agente' test "$(grep -c 'agent.sh' "$FAKE_CRONTAB")" -eq 1
check 'retomada do cron não executa baseline, pull, backup ou reinício' test -z "$(grep -E ' -f /b.sql| pull | up -d' "$DOCKER_LOG")$(test ! -e "$BACKUP_MARK" || echo backup)"
SQL_RC=3 run_update --to v1.1.0 --force
check 'falha de reaplicação com trio e pins atuais' test "$RC" -eq 4
: > "$DOCKER_LOG"
run_update --to v1.1.0 --force
check 'a força não dispensa revisão do banco' test "$RC" -eq 4
check 'reconciliação simulada com a mesma versão em execução' rmdir .karval-schema-pendente
run_update --to v1.1.0
check 'mesma versão pode retornar zero sem reaplicar' test "$RC" -eq 0
check 'o atalho não prova a recuperação do banco' grep -q 'Nada a atualizar' "$OUTFILE"
check 'sem execução de SQL até autorizar a reaplicação' test -z "$(grep ' psql ' "$DOCKER_LOG")"
run_update --to v1.1.0 --force
check 'retomada explícita na mesma tag termina com sucesso' test "$RC" -eq 0
check 'retomada faz novo backup' test -f "$BACKUP_MARK"
check 'retomada executa o baseline uma vez' test "$(grep -c ' -f /b.sql' "$DOCKER_LOG")" -eq 1
check 'operador vê a confirmação do banco' grep -q 'banco atualizado' "$OUTFILE"
check 'reaplicação bem-sucedida libera a guarda' test ! -e .karval-schema-pendente
check "segunda execução também não duplica" test "$(grep -c '^APP_IMAGE=' .env)" -eq 1
check "as outras chaves do .env sobreviveram" grep -q '^INTERNAL_SECRET=segredo$' .env
check "a política de pull vira 'missing' — a tag é imutável, e 'always' derrubaria o CRM se o registro privado caísse" \
  grep -q '^APP_PULL_POLICY=missing$' .env
check "e sem duplicar a chave" test "$(grep -c '^APP_PULL_POLICY=' .env)" -eq 1
check ".env continua 600 (só o dono lê)" test -n "$(find .env -perm 600)"

# Esta prova exigia 'always' até 2026-08-13, e o motivo escrito era real: um
# rollback deixava 'missing' no .env com um ID de imagem LOCAL, e ninguém
# desfazia — o `up -d` manual do dono parava de puxar imagem para sempre.
#
# O que mudou não foi a preocupação, foi a régua. Medido: com 'always' e o
# registro sem responder para aquela referência, o `up -d` FALHA e o contêiner
# NÃO SOBE, mesmo com a imagem já no disco. Como a instalação agora nasce e
# permanece pinada numa tag imutável, 'always' deixou de proteger de qualquer
# coisa e passou a amarrar a subida do CRM de um cliente pago à disponibilidade
# do registro privado. O medo original continua coberto por outro caminho: o update.sh faz
# `dc pull` EXPLÍCITO, que independe do pull_policy, e regrava a tag por cima do
# ID local do rollback — que é o que a prova logo acima verifica.
# Ver docs/doctrine/packaging.md, invariante 5.

echo "── 4b. As três imagens sobem juntas, na mesma versão"
# O worker e o scheduler eram `build:`-only no compose: `dc pull` os pulava e o
# `up -d` sem --build recriava o contêiner sobre a imagem velha. O worker — o
# runtime do agente de IA — ficava congelado no código do dia da instalação.
# Se estas três linhas voltarem a divergir, o defeito voltou.
check "o worker é pinado na MESMA versão do app" \
  grep -q "^WORKER_IMAGE=${NS}/karval-worker:1.1.0$" .env
check "o scheduler é pinado na MESMA versão do app" \
  grep -q "^SCHEDULER_IMAGE=${NS}/karval-scheduler:1.1.0$" .env
check "o worker herda a política da tag imutável" \
  grep -q '^WORKER_PULL_POLICY=missing$' .env
check "o scheduler herda a política da tag imutável" \
  grep -q '^SCHEDULER_PULL_POLICY=missing$' .env
check "nenhuma das chaves novas duplicou" \
  test "$(grep -cE '^(WORKER|SCHEDULER)_(IMAGE|PULL_POLICY)=' .env)" -eq 4

echo '── Reversão pelo conjunto de digests anterior'
git -c user.name=t -c user.email=t@t.t commit --allow-empty -qm 'próxima versão'
git tag v1.2.0
git checkout -q v1.1.0
cp hostgator-setup-kit/update.sh "$WORK/atualizador"
cp .env "$WORK/antes-rollback"
cat > hostgator-setup-kit/update.sh <<'FALHA'
git checkout -q --detach "$2" || exit 1
mkdir .karval-schema-pendente || exit 1
printf 'troca\n' >&8
sed -i 's/:1\.1\.0$/:1.2.0/;s/0001$/0002/' .env
if [[ ${PERDER_CACHE:-} == sim ]]; then touch "$DOCKER_LOG.sem-cache"; fi
exit 1
FALHA
: > "$CURL_LOG"
PEDIDO=true DESTINO=v1.2.0 bash hostgator-setup-kit/agent.sh
check 'reversão restaura a versão e os três digests' cmp -s .env "$WORK/antes-rollback"
check 'reversão confirmada pelo agente' grep -Fq '"status":"failed_rolled_back"' "$CURL_LOG"
check 'reversão verificada libera a guarda' test ! -e .karval-schema-pendente
rmdir .karval-schema-pendente 2>/dev/null || true
git checkout -q v1.1.0 || exit 1
: > "$CURL_LOG"
: > "$DOCKER_LOG"
PEDIDO=true DESTINO=v1.2.0 PERDER_CACHE=sim bash hostgator-setup-kit/agent.sh
check 'digest sumiu durante a atualização' test -e "$DOCKER_LOG.sem-cache"
rm -f "$DOCKER_LOG.sem-cache"
check 'não reverte um trio anterior incompleto' test -z "$(grep ' up -d' "$DOCKER_LOG")"
check 'não alega reversão sem os digests' grep -Fq '"status":"failed"' "$CURL_LOG"
check 'reversão incompleta deixa a guarda' rmdir .karval-schema-pendente
cp "$WORK/atualizador" hostgator-setup-kit/update.sh
cp "$WORK/antes-rollback" .env

# ── Clone RASO: a topologia que o install.sh realmente entrega ───────────────
# `install.sh` instala com `git clone --depth 1`. Num repositório raso o
# `merge-base --is-ancestor` responde "não é ancestral" para QUALQUER coisa
# fora do único commit baixado — inclusive para uma tag velha. Era o furo que
# mantinha o retrocesso vivo mesmo com a guarda: o fixture acima (git init
# completo) não tinha como pegar.
SRC="$WORK/src"
mkdir -p "$SRC"
cp -R "$PROJ/hostgator-setup-kit" "$SRC/"
mkdir -p "$SRC/supabase"; printf 'select 1;\n' > "$SRC/supabase/baseline.sql"
# shellcheck disable=SC2016  # o ${APP_IMAGE} é literal DENTRO do compose
printf 'services:\n  app:\n    image: \${APP_IMAGE:-x}\n' > "$SRC/docker-compose.prod.yml"
printf '.env\n' > "$SRC/.gitignore"
cd "$SRC" || exit 1
git init --quiet; git config user.email t@t.t; git config user.name t
git add -A; git commit --quiet -m "release antiga"; git tag v0.9.0
echo topo > topo.txt; git add -A; git commit --quiet -m "main, depois da release"

clona_raso() {  # clona_raso <destino> — igual ao install.sh: --depth 1
  git clone --depth 1 --quiet "file://$SRC" "$1"
  cat > "$1/.env" <<ENV
APP_IMAGE=${NS}/karval-crm:latest
APP_PULL_POLICY=always
SUPABASE_DB_URL=postgresql://x/y
NEXT_PUBLIC_APP_URL=https://crm.exemplo.com.br
INTERNAL_SECRET=segredo
NUVEMSHOP_OAUTH_ENCRYPTION_KEY=chave
ENV
  chmod 600 "$1/.env"
}

# Instalação já migrada. Omitir os metadados dos auxiliares não remove os
# digests de execução exigidos pelo Compose, inclusive nos testes de schema.
fixar_trio() {
  sed -i "s/:latest$/:$1/;s/APP_PULL_POLICY=always/APP_PULL_POLICY=missing/" .env
  printf 'APP_DIGEST=%s\nWORKER_DIGEST=%s\nSCHEDULER_DIGEST=%s\n' "$digest" "$digest" "$digest" >> .env
}

echo "── 5. Clone raso (o do install.sh): a tag velha continua sendo recusada"
RASO="$WORK/raso"
clona_raso "$RASO"
cd "$RASO" || exit 1
check "o fixture é mesmo um clone raso (senão esta prova não vale nada)" \
  test "$(git rev-parse --is-shallow-repository)" = "true"
HEAD_ANTES="$(git rev-parse HEAD)"
run_update
check "aborta com o código de recusa (3), não com falha genérica" test "$RC" -eq 3
check "explica em português que é retrocesso" grep -q "ANTERIOR à que já está instalada" "$OUTFILE"
check "não chegou a rodar o backup" test ! -f "$BACKUP_MARK"
check "NÃO rebobinou: o HEAD é o mesmo de antes" test "$(git rev-parse HEAD)" = "$HEAD_ANTES"
check "a imagem do .env continua intacta" grep -q "^APP_IMAGE=${NS}/karval-crm:latest$" .env
check "completou a história para poder decidir (deixou de ser raso)" \
  test "$(git rev-parse --is-shallow-repository)" = "false"

echo "── 6. Clone raso que NÃO consegue completar a história: recusa em vez de chutar"
CEGO="$WORK/cego"
clona_raso "$CEGO"
cd "$CEGO" || exit 1
git fetch --tags --quiet origin            # conhece a tag…
git remote set-url origin "$WORK/nao-existe"  # …mas perdeu o caminho de volta
HEAD_ANTES="$(git rev-parse HEAD)"
run_update
check "aborta com o código de recusa (3)" test "$RC" -eq 3
check "diz que não teve CERTEZA, em vez de agir" grep -q "consegui ter CERTEZA" "$OUTFILE"
check "não chegou a rodar o backup" test ! -f "$BACKUP_MARK"
check "NÃO rebobinou: o HEAD é o mesmo de antes" test "$(git rev-parse HEAD)" = "$HEAD_ANTES"

echo "── 7. Recusa não é falha no meio: o agente não desfaz o que nunca foi feito"
# O update.sh recusa (RC=3) e o agent.sh, antes, tratava qualquer RC!=0 como
# "quebrou": reiniciava o container, reescrevia o .env e reportava
# "failed_rolled_back" — estrago inventado, para um run que não tocou em nada.
AGENTE="$WORK/agente"
clona_raso "$AGENTE"
cd "$AGENTE" || exit 1
# A tag local tem número menor, mas contém a v0.9.0 na história.
git tag v0.8.0
fixar_trio 0.8.0
: > "$DOCKER_LOG"; : > "$CURL_LOG"; rm -f "$BACKUP_MARK"
bash hostgator-setup-kit/agent.sh > "$WORK/agente.out" 2>&1
check "o agente respondeu ao pedido sem oferta válida" \
  grep -q '"kind":"run_progress"\|"kind":"run_result"' "$CURL_LOG"
check "NÃO reiniciou o container" test -z "$(grep -F 'up -d app' "$DOCKER_LOG" || true)"
check "NÃO reescreveu a imagem do .env" grep -q "^APP_IMAGE=${NS}/karval-crm:0.8.0$" .env
check "reportou 'failed', não 'failed_rolled_back'" \
  test -n "$(grep -F '"status":"failed"' "$CURL_LOG" || true)"
check "não reportou rollback nenhum" test -z "$(grep -F 'failed_rolled_back' "$CURL_LOG" || true)"
check "o motivo em português chegou no log que a tela mostra" \
  grep -qi 'versão' "$CURL_LOG"

echo "── 8. CONTIDA=2 (unshallow falhou) SOZINHO já acende compare_failed, mesmo com fetch --tags OK"
# Isola a linha `[ "$CONTIDA" = 2 ] && COMPARE_FAILED=true`. O modo de falha
# mais provável numa VPS fraca é exatamente este: um `fetch --tags` é barato e
# passa (FETCH_OK=1), mas o `--unshallow` (que baixa a história inteira) é caro
# e falha — origin continua alcançável o tempo todo, ao contrário do caso 9.
echo mid > "$SRC/mid.txt"; git -C "$SRC" add -A; git -C "$SRC" commit --quiet -m "depois da 0.9.0"
echo nova > "$SRC/nova.txt"; git -C "$SRC" add -A; git -C "$SRC" commit --quiet -m "release nova"
git -C "$SRC" tag v1.1.0
CONTIDA2="$WORK/contida2"
git -c advice.detachedHead=false clone --depth 1 --branch v0.9.0 --quiet "file://$SRC" "$CONTIDA2"
cp "$RASO/.env" "$CONTIDA2/.env"; chmod 600 "$CONTIDA2/.env"
cd "$CONTIDA2" || exit 1
fixar_trio 0.9.0
check "fixture: ainda é raso, e a origin CONTINUA alcançável (nada quebrado)" \
  test "$(git rev-parse --is-shallow-repository)" = "true"
: > "$CURL_LOG"
FORCE_UNSHALLOW_FAIL=1 bash hostgator-setup-kit/agent.sh > "$WORK/agente-contida2.out" 2>&1
check "o heartbeat diz explicitamente que não conseguiu comparar (CONTIDA=2 isolado)" \
  grep -q '"compare_failed":true' "$CURL_LOG"
check "e não anuncia a tag que não conseguiu confirmar" \
  grep -q '"latest_version":""' "$CURL_LOG"
: > "$CURL_LOG"
PEDIDO=false WORKER_STATE='true sha256:anterior' bash hostgator-setup-kit/agent.sh
check 'trio divergente oculta a versão nova' grep -Fq '"latest_version":"","compare_failed":true' "$CURL_LOG"
: > "$CURL_LOG"
PEDIDO=false bash hostgator-setup-kit/agent.sh
check 'trio reconciliado anuncia a versão confirmada' grep -Fq '"latest_version":"v1.1.0","compare_failed":false' "$CURL_LOG"
: > "$CURL_LOG"
PEDIDO=false ALVO_INDISPONIVEL=sim bash hostgator-setup-kit/agent.sh
check 'trio atual íntegro não valida o alvo incompleto' grep -Fq '"latest_version":"","compare_failed":true' "$CURL_LOG"
: > "$CURL_LOG"
cat > hostgator-setup-kit/update.sh <<'FALHA'
echo "$*" >> "$DOCKER_LOG.filho"
git checkout -q --detach "$2" || exit 1
mkdir .karval-schema-pendente || exit 1
printf 'troca\n' >&8
exit 1
FALHA
for destino in v1.0.0 '' v1.1.0; do
  : > "$CURL_LOG"
  indisponivel=nao
  [[ $destino == v1.1.0 ]] && indisponivel=sim
  DESTINO="$destino" ALVO_INDISPONIVEL="$indisponivel" bash hostgator-setup-kit/agent.sh
  check "pedido sem oferta correspondente ($destino) falha" grep -Fq '"status":"failed"' "$CURL_LOG"
  check 'não chama o filho com outra tag ou sem alvo' test ! -e "$DOCKER_LOG.filho"
  rm -f "$DOCKER_LOG.filho"
done
: > "$CURL_LOG"
PEDIDO=true bash hostgator-setup-kit/agent.sh
check 'passa a versão pedida ao atualizador' grep -Fxq -- '--to v1.1.0' "$DOCKER_LOG.filho"
check 'conferir a próxima versão preserva a anterior para reversão' grep -Fxq "APP_IMAGE=$NS/karval-crm:0.9.0" .env
check 'reversão entre versões confirmada' grep -Fq '"status":"failed_rolled_back"' "$CURL_LOG"

echo "── 9. Sem tag conhecida e sem acesso à origem, o SHA não comprova publicação"
SEM_TAG="$WORK/sem-tag"
git clone --depth 1 --no-tags --quiet "file://$SRC" "$SEM_TAG"
cp "$RASO/.env" "$SEM_TAG/.env"; chmod 600 "$SEM_TAG/.env"
cd "$SEM_TAG" || exit 1
check "fixture: nenhuma tag v* conhecida localmente" test -z "$(git tag -l 'v*')"
git remote set-url origin "$WORK/nao-existe"   # fetch --tags vai falhar (FETCH_OK=0)
: > "$CURL_LOG"
bash hostgator-setup-kit/agent.sh > "$WORK/agente-sem-tag.out" 2>&1
check "sem tag nenhuma conhecida e sem conseguir buscar, o heartbeat diz que não sabe" \
  grep -q '"compare_failed":true' "$CURL_LOG"
check "e não anuncia versão nenhuma" \
  grep -q '"latest_version":""' "$CURL_LOG"

echo

echo "── 10. Pin pela metade: o estado que a 1ª atualização deixa, e ninguém via"
# Medido em ensaio e depois na produção: quem executa a primeira atualização de
# uma instalação legada é o `update.sh` que já estava no disco — o antigo —, e
# ele só grava APP_IMAGE. O worker cai no default do compose (`:stable`, canal
# MÓVEL) e o script termina com "Atualização concluída — app no ar e saudável".
# Nada na tela dizia que o worker ficou solto; na release seguinte o canal se
# move e um `up -d` levaria o worker sozinho, com o app na versão antiga.
# A função vive no _common.sh do kit e precisa ser carregada AQUI. Sem isto os
# casos cujo esperado é vazio passavam por VACUIDADE — "comando não encontrado"
# devolve string vazia, que casa com o esperado. Três de cinco verdes eram
# falsos até esta linha existir.
# shellcheck source=/dev/null
. "$KIT_DIR_TESTE/_common.sh"
command -v pin_incompleto >/dev/null || { echo "  ✗ pin_incompleto não carregou — teste inconclusivo"; FAILS=$((FAILS+1)); }

pin_caso() {  # pin_caso <descrição> <conteúdo do .env> <esperado>
  local d="$1" env="$2" esperado="$3" r
  printf '%s\n' "$env" > "$PROJ/.env.pin"
  r="$(cd "$PROJ" && pin_incompleto .env.pin || true)"
  check "$d" test "$r" = "$esperado"
}
pin_caso "app pinado + worker/scheduler AUSENTES → acusa os dois" \
  "APP_IMAGE=${NS}/karval-crm:1.3.0" "worker scheduler"
pin_caso "app pinado + worker em canal móvel → acusa" \
  "APP_IMAGE=${NS}/karval-crm:1.3.0
WORKER_IMAGE=${NS}/karval-worker:stable
SCHEDULER_IMAGE=${NS}/karval-scheduler:1.3.0" "worker"
pin_caso "as três na mesma versão → silêncio" \
  "APP_IMAGE=${NS}/karval-crm:1.3.0
WORKER_IMAGE=${NS}/karval-worker:1.3.0
SCHEDULER_IMAGE=${NS}/karval-scheduler:1.3.0" ""
pin_caso "app num canal deliberado (:latest) → não é 'metade', silêncio" \
  "APP_IMAGE=${NS}/karval-crm:latest" ""
# As aspas SIMPLES são o objeto deste caso — o `install.sh` grava assim. Elas
# ficam literais porque estão DENTRO da string de aspas duplas; trocá-las por
# duplas FECHA a string, e o conteúdo sai sem aspa nenhuma. Medido: nessa forma
# o caso vira byte-a-byte igual ao "as três na mesma versão" logo acima, e o
# rótulo passa a mentir sobre o que está sendo exercitado.
pin_caso "valores entre aspas, como o install grava → silêncio" \
  "APP_IMAGE='${NS}/karval-crm:1.3.0'
WORKER_IMAGE='${NS}/karval-worker:1.3.0'
SCHEDULER_IMAGE='${NS}/karval-scheduler:1.3.0'" ""
rm -f "$PROJ/.env.pin"



echo "── 11. Autocorreção do pin: preenche lacuna, nunca sobrescreve decisão"
# O `agent.sh` (cron de 5 min) completa o pin AUSENTE com a versão que a imagem
# em execução declara. A regra que torna isso seguro: chave ausente é omissão do
# `update.sh` antigo; chave presente é decisão de quem opera — inclusive a de
# seguir um canal móvel. Um cron que corrigisse escolha alheia seria pior que o
# defeito que ele conserta.
#
# Aqui o docker é dublado: o que se testa é a REGRA, não o daemon. O caminho com
# imagem real foi exercitado na VPS, com cron de verdade.
PIN_DIR="$WORK/autopin"; mkdir -p "$PIN_DIR/bin"
cat > "$PIN_DIR/bin/docker" <<'STUBDOCKER'
#!/usr/bin/env bash
# inspect de contêiner → devolve o nome da imagem; de imagem → devolve a versão
case "$*" in
  # O heredoc é quoted ('STUBDOCKER') para proteger $* e $DUBLE_VERSION, então
  # $NS NÃO é expandido na escrita: ele chega literal aqui e é resolvido quando o
  # dublê RODA, lendo do ambiente (por isso o `export NS` lá em cima). Sem essa
  # resolução o dublê devolvia a string `${NS}/karval-worker:stable` — uma
  # fixture que não representa instalação nenhuma. O `:?` faz o dublê morrer alto
  # se a variável não vier, em vez de devolver um nome começando em "/".
  *"Config.Image"*)  printf '%s/karval-worker:stable\n' "${NS:?dublê de docker sem NS no ambiente}" ;;
  *"image.version"*) printf '%s
' "${DUBLE_VERSION:-1.3.0}" ;;
  *) exit 1 ;;
esac
STUBDOCKER
chmod +x "$PIN_DIR/bin/docker"

autopin() {  # autopin <conteúdo do .env> → ecoa o que a função corrigiu
  printf '%s
' "$1" > "$PIN_DIR/.env"
  ( cd "$PIN_DIR" && PATH="$PIN_DIR/bin:$PATH" bash -c \
      ". '$KIT_DIR_TESTE/_common.sh'; completar_pin_ausente .env" 2>/dev/null ) || true
}

R="$(autopin "APP_IMAGE=${NS}/karval-crm:1.3.0")"
check "chave AUSENTE → preenche os dois" test "$R" = "worker scheduler"
check "  e grava a versão da imagem em execução, não um canal" \
  grep -q "^WORKER_IMAGE=${NS}/karval-worker:1.3.0$" "$PIN_DIR/.env"
check "  com pull_policy de tag imutável" \
  grep -q "^WORKER_PULL_POLICY=missing$" "$PIN_DIR/.env"

# Rodar de novo sobre o resultado: nada a fazer, e o arquivo não muda.
ANTES_MD5="$(md5sum "$PIN_DIR/.env" | cut -d' ' -f1)"
R="$( ( cd "$PIN_DIR" && PATH="$PIN_DIR/bin:$PATH" bash -c ". '$KIT_DIR_TESTE/_common.sh'; completar_pin_ausente .env" 2>/dev/null ) || true )"
check "idempotente: 2ª passada não corrige nada" test -z "$R"
check "  e não altera um byte do .env" test "$ANTES_MD5" = "$(md5sum "$PIN_DIR/.env" | cut -d' ' -f1)"

# A REGRA QUE PROTEGE O OPERADOR. Se esta cair, o cron passa a sobrescrever
# escolha explícita — e a decisão de implementar a autocorreção deixa de valer.
R="$(autopin "APP_IMAGE=${NS}/karval-crm:1.3.0
WORKER_IMAGE=${NS}/karval-worker:stable
SCHEDULER_IMAGE=${NS}/karval-scheduler:stable")"
check "canal móvel EXPLÍCITO → não toca (é decisão de quem opera)" test -z "$R"
check "  o :stable escolhido continua lá, intacto" \
  grep -q "^WORKER_IMAGE=${NS}/karval-worker:stable$" "$PIN_DIR/.env"

R="$(autopin "APP_IMAGE=${NS}/karval-crm:1.3.0
WORKER_IMAGE=${NS}/karval-worker:1.3.0
SCHEDULER_IMAGE=${NS}/karval-scheduler:1.3.0")"
check "já pinada → silêncio" test -z "$R"

# Imagem sem o label (build local): não há versão para gravar, e inventar uma
# seria pior que não fazer nada.
R="$( printf "APP_IMAGE=${NS}/karval-crm:1.3.0\n" > "$PIN_DIR/.env"
      cd "$PIN_DIR" && PATH="$PIN_DIR/bin:$PATH" DUBLE_VERSION="<no value>" bash -c \
        ". '$KIT_DIR_TESTE/_common.sh'; completar_pin_ausente .env" 2>/dev/null || true )"
check "imagem sem label de versão → não inventa pin" test -z "$R"

echo '── Falhas do banco preservam os pins e os serviços em execução'
SQL_PROJ="$WORK/falha-sql"
git -c advice.detachedHead=false clone -q --branch v0.9.0 --no-local "$SRC" "$SQL_PROJ" || exit 1
cd "$SQL_PROJ" || exit 1
sha_anterior=$(git rev-parse HEAD)
export APP_RODANDO="true 0.9.0 $sha_anterior"
cp "$RASO/.env" .env
fixar_trio 0.9.0
cp .env "$WORK/sem-metadados"
printf 'WORKER_IMAGE=%s/karval-worker:0.9.0\nSCHEDULER_IMAGE=%s/karval-scheduler:0.9.0\n' "$NS" "$NS" >> .env
cp .env "$WORK/pins-sql"
echo '── Backup e SQL usam a configuração confirmada dentro do lock'
cp hostgator-setup-kit/backup.sh "$WORK/backup-stub"
cp "$KIT_DIR_TESTE/backup.sh" hostgator-setup-kit/backup.sh
if [[ $FLOCK_REAL == 1 ]]; then
  export FLOCK_BIN="$(command -v flock)"
  cat > "$WORK/bin/flock" <<'FLOCK'
#!/usr/bin/env bash
# O instalador finalizou a troca enquanto este processo chegava ao lock.
if [[ -f .aguarda-env ]]; then mv .aguarda-env .env; fi
exec "$FLOCK_BIN" "$@"
FLOCK
  chmod +x "$WORK/bin/flock"
  cp .env .aguarda-env
  printf 'SUPABASE_DB_ADMIN_URL=postgresql://novo/banco\nNEXT_PUBLIC_APP_URL=https://novo.invalid\n' >> .aguarda-env
  : > "$DOCKER_LOG"
  CONTEUDO_DUMP=ok run_update --to v1.1.0
  check 'backup usa a conexão após obter o lock' grep -q 'pg_dump postgresql://novo/banco ' "$DOCKER_LOG"
  check 'migração usa a mesma conexão do backup' grep -q 'psql postgresql://novo/banco .* -f /b.sql' "$DOCKER_LOG"
  check 'nenhum SQL no banco antigo' test -z "$(grep 'psql postgresql://x/y' "$DOCKER_LOG")"
  git checkout -q v0.9.0 || exit 1
  cp "$WORK/pins-sql" .env
  cp .env .aguarda-env
  echo 'NEXT_PUBLIC_APP_URL=https://novo.invalid' >> .aguarda-env
  : > "$CURL_LOG.url"
  PEDIDO=false bash hostgator-setup-kit/agent.sh
  check 'agente lê a URL após adquirir o lock' grep -Fxq https://novo.invalid/api/v1/system/agent "$CURL_LOG.url"
  rm -f "$WORK/bin/flock"
  cp "$WORK/pins-sql" .env
fi
: > "$DOCKER_LOG"
ALTERAR_ENV=sim CONTEUDO_DUMP=ok run_update --to v1.1.0
check 'edição externa antes do backup interrompe a atualização' test "$RC" -ne 0
check 'sem dump ou SQL em destinos divergentes' test -z "$(grep -E ' pg_dump | psql ' "$DOCKER_LOG")"
if SUPABASE_DB_ADMIN_URL=postgresql://novo/banco bash hostgator-setup-kit/backup.sh --pre-update > "$OUTFILE" 2>&1; then
  check 'backup deve recusar conexão diferente da herdada' false
fi
check 'o próprio backup confere a conexão sem expor os destinos' grep -q 'conexão de schema mudou' "$OUTFILE"
check 'nenhum endereço impresso ou dump iniciado' test -z "$(grep -E 'postgresql://| pg_dump ' "$OUTFILE" "$DOCKER_LOG")"
cp "$WORK/backup-stub" hostgator-setup-kit/backup.sh
git checkout -q v0.9.0 || exit 1
cp "$WORK/pins-sql" .env
: > "$DOCKER_LOG"
: > "$CURL_LOG"
echo 'colisão local' > nova.txt
PEDIDO=true bash hostgator-setup-kit/agent.sh
check 'chegou ao checkout e preservou o arquivo local' grep -q 'colisão local' nova.txt
check 'checkout interrompido depois do backup' grep -Fq '"step":"backup"' "$CURL_LOG"
check 'checkout recusado reporta falha simples' grep -Fq '"status":"failed"' "$CURL_LOG"
check 'checkout recusado não reinicia nem aplica SQL' test -z "$(grep -E ' up -d| psql ' "$DOCKER_LOG")"
check 'checkout recusado preserva pins' cmp -s .env "$WORK/pins-sql"
rm -f nova.txt
for falha in troca parcial; do
  : > "$DOCKER_LOG"
  if [[ $falha == troca ]]; then INVERTER_IMAGENS=sim run_update --to v1.1.0
  else CONFIG_RC=1 run_update --to v1.1.0; fi
  check "Compose ($falha) conferido no checkout de destino" test "$(git rev-parse HEAD)" = "$(git rev-parse v1.1.0)"
  check "Compose ($falha) recusa antes do SQL" test "$RC" -eq 3
  check "Compose ($falha) não executa SQL nem reinicia" test -z "$(grep -E ' psql | up -d' "$DOCKER_LOG")"
  check "Compose ($falha) mantém os pins" cmp -s .env "$WORK/pins-sql"
  git checkout -q v0.9.0 || exit 1
  cp "$WORK/pins-sql" .env
done
: > "$DOCKER_LOG"
echo 'select 2;' > supabase/baseline.sql
run_update --to v1.1.0
check 'baseline local diferente do commit impede SQL' test -z "$(grep -E ' psql | up -d' "$DOCKER_LOG")"
check 'baseline divergente recusa a atualização' test "$RC" -ne 0
git checkout -q v0.9.0 -- supabase/baseline.sql
git checkout -q v0.9.0 || exit 1
cp "$WORK/pins-sql" .env
: > "$DOCKER_LOG"
: > "$CURL_LOG"
UP_RC=4 PEDIDO=true bash hostgator-setup-kit/agent.sh
check 'falha do Compose depois do SQL chega ao baseline' grep -q ' -f /b.sql' "$DOCKER_LOG"
check 'falha do Compose aciona a reversão pelo agente' grep -q ' up -d --no-deps app worker scheduler' "$DOCKER_LOG"
check 'saída 4 do Compose não é erro do schema' grep -Fq '"status":"failed_rolled_back"' "$CURL_LOG"
check 'reversão restaura o trio anterior' grep -Fxq "APP_IMAGE=$NS/karval-crm:0.9.0" .env
check 'subida anterior comprovada libera a guarda' test ! -e .karval-schema-pendente
git checkout -q v0.9.0 || exit 1
cp "$WORK/pins-sql" .env
: > "$DOCKER_LOG"
: > "$CURL_LOG"
printf '#!/usr/bin/env bash\nexit 1\n' > "$WORK/bin/rmdir"
chmod +x "$WORK/bin/rmdir"
PEDIDO=true bash hostgator-setup-kit/agent.sh
rm -f "$WORK/bin/rmdir"
check 'guarda retida após saúde confirmada exige revisão' rmdir .karval-schema-pendente
check 'falha ao liberar a guarda não reverte serviços saudáveis' test -z "$(grep ' up -d --no-deps app worker scheduler' "$DOCKER_LOG")"
check 'falha ao liberar a guarda chega à tela' grep -Fq '"status":"failed"' "$CURL_LOG"
for falha in CADDY_RC CADDY_PROCESS_RC CADDY_TARDIO; do
  git checkout -q v0.9.0 || exit 1
  cp "$WORK/pins-sql" .env
  : > "$DOCKER_LOG"
  : > "$CURL_LOG"
  env "$falha=1" WAHA_TESTE=sim VOZ_TESTE=sim PEDIDO=true bash hostgator-setup-kit/agent.sh
  check "$falha: primeira subida isola Caddy e mantém perfis ativos" grep -q ' up -d redis srh app worker scheduler waha wacalls$' "$DOCKER_LOG"
  check "$falha: nenhuma subida implícita do proxy" test -z "$(grep ' up -d$' "$DOCKER_LOG")"
  check "$falha: tentou recriar o proxy" grep -q ' up -d --force-recreate --no-deps caddy' "$DOCKER_LOG"
  check "$falha: falha do proxy chega à tela" grep -Fq '"status":"failed"' "$CURL_LOG"
  check "$falha: aponta o Caddy sem concluir a atualização" grep -q 'Caddy' .update.log
  check "$falha: sem sucesso ou reversão do trio por falha do proxy" test -z "$(grep -E 'Atualização concluída| up -d --no-deps app worker scheduler' .update.log "$DOCKER_LOG")"
  check "$falha: mantém guarda após falha do proxy" rmdir .karval-schema-pendente
done
printf '#!/usr/bin/env bash\nexit 0\n' > "$WORK/bin/sleep"
chmod +x "$WORK/bin/sleep"
for servico in worker scheduler; do
  git checkout -q v0.9.0 || exit 1
  cp "$WORK/pins-sql" .env
  : > "$DOCKER_LOG"
  : > "$CURL_LOG"
  FALHA_APOS_SUBIR=$servico PEDIDO=true bash hostgator-setup-kit/agent.sh
  check "$servico indisponível com ID correto impede sucesso" grep -Fq '"status":"failed"' "$CURL_LOG"
  check "$servico também verificado na reversão" grep -q ' up -d --no-deps app worker scheduler' "$DOCKER_LOG"
  check "$servico sem saúde mantém a guarda" rmdir .karval-schema-pendente
done
rm -f "$WORK/bin/sleep"
git checkout -q v0.9.0 || exit 1
cp "$WORK/pins-sql" .env
: > "$DOCKER_LOG"
EXT_RC=2 run_update --to v1.1.0
check 'falha nas extensões interrompe antes do baseline' test "$RC" -eq 4
check 'tentou criar extensões' grep -q 'create extension' "$DOCKER_LOG"
check 'não aplicou o baseline nem iniciou serviços' test -z "$(grep -E ' -f /b.sql| up -d' "$DOCKER_LOG")"
check 'preservou as referências após erro nas extensões' cmp -s .env "$WORK/pins-sql"
check 'identifica erro de conexão sem expor a mensagem' grep -q 'psql: conexão' "$OUTFILE"
check 'mantém o endereço fora do terminal' test -z "$(grep DADO_PRIVADO "$OUTFILE")"
check 'falha de extensão exige revisão' rmdir .karval-schema-pendente
git checkout -q v0.9.0 || exit 1
: > "$DOCKER_LOG"
: > "$CURL_LOG"
SQL_RC=3 bash hostgator-setup-kit/agent.sh > "$WORK/agente-sql.out" 2>&1
check 'psql para no primeiro erro do baseline' grep -Eq 'psql .*ON_ERROR_STOP=1 .*-f /b\.sql' "$DOCKER_LOG"
check 'agente informou falha do banco sem alegar reversão' grep -Fq '"status":"failed"' "$CURL_LOG"
check 'motivo distingue aplicação parcial' grep -qi 'parcial' "$CURL_LOG"
check 'pede o código do erro ao cliente PostgreSQL' grep -q 'VERBOSITY=verbose' "$DOCKER_LOG"
check 'informa a linha e SQLSTATE na tela' grep -q 'baseline.sql:123 SQLSTATE=42501' "$CURL_LOG"
check 'mantém detalhes privados fora dos logs' test -z "$(grep DADO_PRIVADO "$CURL_LOG" .update.log)"
check 'agente não reiniciou serviços' test -z "$(grep ' up -d' "$DOCKER_LOG")"
check 'agente preservou os pins' cmp -s .env "$WORK/pins-sql"
check 'controle: o checkout já mudou' test "$(git describe --tags --exact-match)" = v1.1.0
: > "$CURL_LOG"
PEDIDO=false bash hostgator-setup-kit/agent.sh
check 'batida após falha informa a imagem em execução' grep -Fq "\"current_version\":\"v0.9.0\",\"current_sha\":\"$sha_anterior\"" "$CURL_LOG"
check 'checkout divergente suspende o anúncio' grep -Fq '"latest_version":"","compare_failed":true' "$CURL_LOG"
: > "$CURL_LOG"
PEDIDO=false APP_RODANDO="false 1.1.0 $(git rev-parse HEAD)" bash hostgator-setup-kit/agent.sh
check 'contêiner parado não confirma a tag do checkout' grep -q '"current_version":""' "$CURL_LOG"
: > "$CURL_LOG"
PEDIDO=false APP_RODANDO='true <no value> <no value>' bash hostgator-setup-kit/agent.sh
check 'sem labels não inventa versão nem anuncia atualização' grep -q '"current_version":"","current_sha":"".*"latest_version":"","compare_failed":true' "$CURL_LOG"
check 'reconciliação manual libera a instalação de teste' rmdir .karval-schema-pendente
git checkout -q v0.9.0
cp "$WORK/sem-metadados" .env
: > "$CURL_LOG"
COM_LABEL=sim SQL_RC=3 bash hostgator-setup-kit/agent.sh
check 'com pins ausentes também chegou à falha de schema' grep -qi parcial "$CURL_LOG"
check 'erro SQL com pins ausentes não preenche o .env' cmp -s .env "$WORK/sem-metadados"
PEDIDO=false COM_LABEL=sim bash hostgator-setup-kit/agent.sh
check 'batida com checkout divergente também preserva as lacunas' cmp -s .env "$WORK/sem-metadados"
check 'reconciliação antes do próximo ensaio' rmdir .karval-schema-pendente
git checkout -q v0.9.0
: > "$CURL_LOG"
SQL_RC=3 run_update --to v0.9.0
check 'erro de schema na mesma tag' test "$RC" -eq 4
: > "$DOCKER_LOG"
PEDIDO=false COM_LABEL=sim bash hostgator-setup-kit/agent.sh
check 'não completa pins após falha na mesma tag' cmp -s .env "$WORK/sem-metadados"
check 'mesma tag: agente suspende ofertas' grep -Fq '"latest_version":"","compare_failed":true' "$CURL_LOG"
PEDIDO=true COM_LABEL=sim bash hostgator-setup-kit/agent.sh
check 'pedido pendente falha sem repetir SQL' grep -Fq '"status":"failed"' "$CURL_LOG"
run_update --to v1.1.0 --force
check 'até uma nova tentativa manual aguarda revisão' test "$RC" -eq 4
check 'sem novo SQL ou reinício' test -z "$(grep -E ' psql | up -d' "$DOCKER_LOG")"
check 'retomada explícita após conferir banco e imagens' rmdir .karval-schema-pendente
if [[ $FLOCK_REAL == 1 ]]; then
  exec 8>>.update.lock
  flock -n 8 || exit 1
  PULL_RC=1 run_update --to v1.1.0
  check 'recusa por concorrência usa o código 3' test "$RC" -eq 3
  check 'atualizador manual respeita a exclusão do agente antes do download' test -z "$(grep ' pull --policy' "$DOCKER_LOG")"
  check 'atualização concorrente identifica o impedimento' grep -qi 'em andamento' "$OUTFILE"
  exec 8>&-
fi
# Simula a interrupção do processo filho depois de iniciar o SQL, sem código 4.
cp hostgator-setup-kit/update.sh "$WORK/update-original"
printf 'mkdir .karval-schema-pendente\nexit 143\n' > hostgator-setup-kit/update.sh
: > "$CURL_LOG"
: > "$DOCKER_LOG"
PEDIDO=true bash hostgator-setup-kit/agent.sh
cp "$WORK/update-original" hostgator-setup-kit/update.sh
check 'interrupção durante SQL também é falha sem reversão' grep -Fq '"status":"failed"' "$CURL_LOG"
check 'interrupção preserva pins e serviços' cmp -s .env "$WORK/sem-metadados"
check 'nenhum reinício durante pendência' test -z "$(grep ' up -d' "$DOCKER_LOG")"
check 'reconciliação da interrupção' rmdir .karval-schema-pendente
PEDIDO=false COM_LABEL=sim bash hostgator-setup-kit/agent.sh
check 'sem pedido e com versão confirmada ainda completa lacunas' grep -q '^WORKER_IMAGE=.*:0.9.0$' .env
cp "$WORK/pins-sql" .env
echo '── Falha de subida após uma mudança do SQL exige decisão do operador'
printf 'create table nova (id int);\n' > "$SRC/supabase/baseline.sql"
git -C "$SRC" commit -qam 'schema novo' || exit 1
git -C "$SRC" tag v1.1.1
echo '── Falha de gravação dos pins entre SQL e subida'
export MV_BIN="$(command -v mv)"
cat > "$WORK/bin/mv" <<'MV'
#!/usr/bin/env bash
[[ $* != *'.env.trio.'* ]] || exit 1
exec "$MV_BIN" "$@"
MV
chmod +x "$WORK/bin/mv"
: > "$DOCKER_LOG"
: > "$CURL_LOG"
DESTINO=v1.1.1 PEDIDO=true bash hostgator-setup-kit/agent.sh
rm -f "$WORK/bin/mv"
check 'falha de pins após o baseline' grep -q ' -f /b.sql' "$DOCKER_LOG"
check 'sem tentativa de subida ou reversão' test -z "$(grep ' up -d' "$DOCKER_LOG")"
check 'agente registra falha antes da troca' grep -Fq '"status":"failed"' "$CURL_LOG"
run_update --to v1.1.1 --force
check 'nova tentativa manual bloqueada após falha dos pins' test "$RC" -eq 4
check 'mantém a guarda entre SQL e subida' rmdir .karval-schema-pendente
git checkout -q v0.9.0 || exit 1
cp "$WORK/pins-sql" .env
: > "$DOCKER_LOG"
: > "$CURL_LOG"
DESTINO=v1.1.1 UP_RC=1 PEDIDO=true bash hostgator-setup-kit/agent.sh
check 'atualizador aplicou o novo baseline' grep -q ' -f /b.sql' "$DOCKER_LOG"
check 'somente a tentativa de subir a nova versão' test "$(grep -c ' up -d' "$DOCKER_LOG")" -eq 1
check 'preserva os pins de destino para inspeção' grep -Fxq "APP_IMAGE=$NS/karval-crm:1.1.1" .env
check 'registra falha sem afirmar reversão' grep -Fq '"status":"failed"' "$CURL_LOG"
check 'explica a incompatibilidade potencial' grep -iq 'compatibilidade' "$CURL_LOG"
check 'bloqueia novas tentativas até revisão do banco' test -d .karval-schema-pendente
: > "$DOCKER_LOG"
run_update --to v1.1.1 --force
check 'nem --force repete o SQL durante a revisão' test "$RC" -eq 4
check 'nenhum serviço reiniciado na tentativa seguinte' test -z "$(grep -E ' psql | up -d' "$DOCKER_LOG")"
rmdir .karval-schema-pendente 2>/dev/null || true
git checkout -q v0.9.0 || exit 1
cp "$WORK/pins-sql" .env
git -C "$SRC" rm -q supabase/baseline.sql
git -C "$SRC" commit -qm 'versão sem baseline'
git -C "$SRC" tag v1.2.0
: > "$DOCKER_LOG"
run_update --to v1.2.0
check 'versão sem baseline interrompe a atualização' test "$RC" -eq 4
check 'identifica arquivo ausente' grep -q 'baseline.sql' "$OUTFILE"
check 'sem baseline não executa SQL nem reinicia' test -z "$(grep -E ' psql | up -d' "$DOCKER_LOG")"
check 'sem baseline preserva os pins' cmp -s .env "$WORK/pins-sql"

echo '── Backups iniciados no mesmo segundo preservam os dois dumps'
printf '#!/usr/bin/env bash\necho 20261228-030000\n' > "$WORK/bin/date"
chmod +x "$WORK/bin/date"
export BACKUP_DIR="$WORK/backups"
export WAHA_TESTE=sim
: > "$DOCKER_LOG"
if TAR_RC=1 CONTEUDO_DUMP=parcial bash "$KIT_DIR_TESTE/backup.sh" > "$WORK/tar.log" 2>&1; then
  check 'deveria falhar quando tar falha' false
fi
check 'tentou exportar o volume ativo' grep -q 'tar czf' "$DOCKER_LOG"
check 'tar interrompido não publica snapshot' test -z "$(find "$BACKUP_DIR" -name 'waha-*.tgz')"
export BACKUP_DIR="$WORK/simultaneos"
CONTEUDO_DUMP=antes bash "$KIT_DIR_TESTE/backup.sh" > "$WORK/antes.log" 2>&1 &
primeiro=$!
CONTEUDO_DUMP=depois bash "$KIT_DIR_TESTE/backup.sh" > "$WORK/depois.log" 2>&1 &
segundo=$!
check 'primeira exportação terminou' wait "$primeiro"
check 'segunda exportação terminou' wait "$segundo"
arquivos=("$BACKUP_DIR"/db-*.sql.gz)
check 'dois arquivos publicados' test "${#arquivos[@]}" -eq 2
check 'ambos os snapshots ficaram disponíveis' test "$(gzip -dc "$BACKUP_DIR"/db-*.sql.gz | LC_ALL=C sort)" = $'antes\ndepois'
for arquivo in "${arquivos[@]}"; do
  id=${arquivo##*/db-}
  check 'snapshot do WAHA acompanha o dump correspondente' cmp -s <(gzip -dc "$arquivo" | tr -d '\n') "$BACKUP_DIR/waha-${id%.sql.gz}.tgz"
done

if [ "$FAILS" -eq 0 ]; then echo "OK — todas as provas passaram."; else echo "FALHOU — $FAILS prova(s)."; fi
exit $((FAILS > 0))
