#!/usr/bin/env bash
# Agente de atualização: roda por cron a cada 5 minutos no HOST.
#
# O app informa o pedido, seu ID e a versão escolhida. O host só executa
# a atualização se essa versão ainda for a oferta confirmada do ciclo.
source "$(dirname "$0")/_common.sh"
localizar_projeto
reservar_atualizacao || exit 0
carregar_projeto

SECRET="${INTERNAL_CRON_SECRET:-${INTERNAL_SECRET:-}}"
[ -n "$SECRET" ] || exit 0
[ -n "${NEXT_PUBLIC_APP_URL:-}" ] || exit 0

API="${NEXT_PUBLIC_APP_URL}/api/v1/system/agent"
LOG="${PROJECT_DIR}/.update.log"
# Log PERSISTENTE (append) de falha de comunicação/execução — distinto do
# .update.log acima, que é sobrescrito a cada corrida do update.sh. Um POST que
# falha em silêncio é o pior modo de falha desta feature (o sintoma vira "o
# botão não aparece" e ninguém sabe por quê); tudo que não for 2xx (ou uma
# falha de comando que a gente escolheu não deixar matar o script) cai aqui.
ERRLOG="${PROJECT_DIR}/.update-agent.log"

# _common.sh liga `set -e -o pipefail`. Com pipefail, QUALQUER substituição de
# comando/pipe cujo status não seja explicitamente neutralizado mata o script
# ali mesmo, sem imprimir nada — pior ainda depois de responder ao app que vai
# executar (run "dispatched"): o agente morre, nunca reporta, e o run fica
# travado pra sempre (o índice único da migration 0090 recusa qualquer novo
# pedido). Regra seguida abaixo: NENHUMA substituição pode derrubar o script —
# ou o comando dentro dela já tem seu próprio "|| true"/"|| echo" (git
# describe/rev-parse), ou a atribuição inteira termina em "|| true" — e valor
# vazio resultante é sempre tratado explicitamente, nunca deixado para o `-e`
# decidir por nós.
log_err() {  # log_err <mensagem> — grava com timestamp, corta pra ~200 linhas
  printf '%s [agent] %s\n' "$(date -u +%FT%TZ)" "$1" >> "$ERRLOG" || true
  { tail -n 200 "$ERRLOG" > "${ERRLOG}.tmp" && mv "${ERRLOG}.tmp" "$ERRLOG"; } 2>/dev/null || true
}

# Antes de qualquer outra coisa: esta cópia do repo manda neste projeto Docker?
#
# Cedo de propósito — antes até de ANUNCIAR a versão. Uma cópia que não é a dona
# anunciaria a versão da árvore dela, e o app ofereceria "Atualizar agora" com
# base num número que não descreve o que está no ar.
recusar_projeto_de_outra_arvore log_err || exit 0

post() {  # post <json> → corpo da resposta em 2xx; VAZIO em qualquer falha
  # (quem chama, ex. o laço de retry do run_result, usa "saiu vazio" como sinal
  # de falha — por isso o corpo só é impresso no ramo de sucesso).
  local out http_code body
  out="$(curl -sS -X POST "$API" \
    -H "Authorization: Bearer ${SECRET}" \
    -H 'Content-Type: application/json' \
    --max-time 20 -d "$1" \
    -w $'\n%{http_code}' 2>&1)" || true
  http_code="${out##*$'\n'}"
  body="${out%$'\n'*}"
  case "$http_code" in
    2[0-9][0-9])
      printf '%s' "$body"
      ;;
    *)
      log_err "POST ${API} -> ${out}"
      ;;
  esac
}

json_field() {  # json_field <corpo> <campo> — sem jq, que pode não existir no VPS
  printf '%s' "$1" | tr ',' '\n' | grep -o "\"$2\":[^,}]*" | head -1 | cut -d: -f2- | tr -d '" '
}

# Escapa texto pra caber dentro de uma string JSON, sem depender de jq:
# 1) remove controle C0 cru (0x00-0x08, 0x0B-0x0C, 0x0E-0x1F) e DEL — cobre
#    inclusive sequências ANSI (ESC=0x1B), que o PRÓPRIO update.sh emite via
#    c_grn/c_ylw/c_red e que por isso aparecem de verdade em log_tail, não só
#    em teoria; \t e \n ficam de fora do -d porque viram placeholder abaixo.
# 2) troca tab/newline reais por bytes-placeholder (0x02/0x01 — já removidos
#    do texto pelo passo 1, então não colidem com conteúdo real).
# 3) escapa barra invertida e aspas do conteúdo ORIGINAL (antes de reintroduzir
#    qualquer barra invertida nova).
# 4) troca os placeholders pelas sequências JSON de verdade (\t, \n) — via
#    tr/sed sobre o STREAM inteiro, nunca por registro (awk 'ORS=...' junta
#    quebras de linha com um separador acrescentado SEMPRE, inclusive depois
#    do último registro — isso inventava um "\n" a mais quando o texto não
#    termina em quebra de linha real, ex.: truncamento no meio de uma linha).
#
# `LC_ALL=C` em CADA estágio: sob locale UTF-8 (o padrão em Debian/Ubuntu,
# inclusive via cron), `tr`/`sed` validam a entrada como texto multibyte e
# ABORTAM com "Illegal byte sequence" ao encontrar um byte inválido — e byte
# inválido é exatamente o que sobra quando `head -c` corta no meio de um
# caractere UTF-8 (achado reproduzindo de propósito: o mesmo bug do item 1a,
# por uma porta que só aparece sob locale UTF-8 — funciona na máquina de quem
# testa em LC_ALL=C e morre na VPS do cliente, que roda UTF-8 por padrão). Com
# `LC_ALL=C`, essas ferramentas tratam a entrada como bytes crus: nunca
# validam multibyte, então nunca têm como abortar por sequência ilegal, em
# nenhum host.
esc() {
  printf '%s' "$1" \
    | LC_ALL=C tr -d '\000-\010\013\014\015\016-\037\177' \
    | LC_ALL=C tr '\t\n' '\002\001' \
    | LC_ALL=C sed 's/\\/\\\\/g; s/"/\\"/g' \
    | LC_ALL=C sed $'s/\002/\\\\t/g; s/\001/\\\\n/g'
}

# O app pode ter subido sozinho antes de uma falha. Compare os três IDs
# com os digests confirmados, sem substituir o que o operador gravou. Só os
# metadados legados ausentes dos auxiliares podem ser completados depois.
conferir_instalacao() {
  local WORKER_IMAGE="${WORKER_IMAGE-$IMG_WORKER:$TRIO_VERSAO}"
  local SCHEDULER_IMAGE="${SCHEDULER_IMAGE-$IMG_SCHEDULER:$TRIO_VERSAO}"
  conferir_trio_local rodando "$CURRENT_SHA"
}

# ── 1. Que versão está instalada e qual é a última publicada? ────────────────
FETCH_OK=1
git fetch --tags --quiet origin 2>/dev/null || FETCH_OK=0

# O checkout pode avançar antes de uma falha no banco. A versão exibida
# vem dos labels OCI do único app em execução, inclusive após um rollback.
CHECKOUT_TAG="$(git describe --tags --exact-match HEAD 2>/dev/null || true)"
CHECKOUT_SHA="$(git rev-parse HEAD 2>/dev/null || true)"
CURRENT=""; CURRENT_SHA=""; OFF_RELEASE=true; SINCRONIZADO=false
cid="$(dc ps -q app 2>/dev/null)" || cid=""
if [[ -n "$cid" && "$cid" != *$'\n'* ]]; then
  estado="$(docker inspect --format '{{.State.Running}} {{index .Config.Labels "org.opencontainers.image.version"}} {{index .Config.Labels "org.opencontainers.image.revision"}}' "$cid" 2>/dev/null)" || estado=""
  if [[ "$estado" =~ ^true[[:blank:]]([0-9]+[.][0-9]+[.][0-9]+|[0-9a-f]{40})[[:blank:]]([0-9a-f]{40})$ ]]; then
    versao="${BASH_REMATCH[1]}"; CURRENT_SHA="${BASH_REMATCH[2]}"
    if [[ "$versao" == *.* ]]; then
      CURRENT="v$versao"; OFF_RELEASE=false
    elif [[ "$versao" == "$CURRENT_SHA" ]]; then
      CURRENT="$CURRENT_SHA"
    fi
    if [[ $OFF_RELEASE == false && $CHECKOUT_SHA == "$CURRENT_SHA" && $CURRENT == "$CHECKOUT_TAG" ]] &&
       ! schema_pendente && trio_publicado "$versao" && conferir_instalacao; then
      SINCRONIZADO=true
    fi
  fi
fi
LATEST_TAG="$(git tag -l 'v*' --sort=-v:refname | awk '/^v[0-9]+\.[0-9]+\.[0-9]+$/ && !found++')" || true

# Guardado ANTES de qualquer zeragem abaixo: "vi uma tag" e "não anunciei"
# são coisas diferentes. Sem isto, um fork sem NENHUMA tag `v*` chega ao app
# com a mesma combinação de uma instalação que já contém a última publicada
# (LATEST_TAG zerado, compare_failed=false) — e a tela não tem como saber se
# está à frente de uma release real ou se nunca houve release nenhuma.
if [ -n "$LATEST_TAG" ]; then HAS_KNOWN_RELEASE=true; else HAS_KNOWN_RELEASE=false; fi

# Tag que já está CONTIDA no que roda aqui não é atualização — é retrocesso, e
# o update.sh recusa instalar (sem --force). Anunciá-la mesmo assim acenderia
# na tela um botão que o agente é obrigado a recusar depois: o mesmo teste de
# ancestralidade nas duas pontas é o que impede o app de prometer o que o host
# não vai cumprir. Sem tag anunciada, a tela diz que a instalação está à frente
# da versão publicada.
#
# Na dúvida (repositório raso que não deu pra completar), também NÃO anuncia:
# oferecer o botão seria oferecer o que o update.sh vai recusar do outro lado.
#
# Mas "não anunciei" e "não existe versão nova" são coisas DIFERENTES, e o app
# não tem como distinguir uma da outra olhando um campo vazio — ele leria o
# silêncio como boa notícia e diria "você está em dia" a uma instalação
# atrasada. Por isso o "não sei" viaja explícito no heartbeat.
COMPARE_FAILED=false
if [ -n "$LATEST_TAG" ]; then
  is_already_in_head "$LATEST_TAG" && CONTIDA=0 || CONTIDA=$?
  [ "$CONTIDA" = 2 ] && COMPARE_FAILED=true
  [ "$CONTIDA" = 1 ] || LATEST_TAG=""   # 0 = retrocesso, 2 = não sei: nos dois, não anuncia
fi
# Sem nenhuma tag conhecida E sem ter conseguido buscar: também não dá para
# afirmar que não há versão nova — nem sabemos se existe alguma publicada.
[ -z "$LATEST_TAG" ] && [ "$FETCH_OK" = 0 ] && COMPARE_FAILED=true

if schema_pendente || [ "$SINCRONIZADO" != true ]; then
  LATEST_TAG=""
  COMPARE_FAILED=true
  log_err 'Schema pendente ou versão não confirmada. Confira as imagens e o banco antes de atualizar.'
fi

# Confira o alvo em subshell para preservar os digests atuais para a reversão.
if [ -n "$LATEST_TAG" ] && ! (trio_publicado "${LATEST_TAG#v}"); then
  LATEST_TAG=""
  COMPARE_FAILED=true
fi

CHANGELOG=""
if [ -n "$LATEST_TAG" ] && [ "$LATEST_TAG" != "$CURRENT" ]; then
  # Corta em 30000 bytes CRUS, não 60000: o teto do Zod (CHANGELOG_MAX_BYTES,
  # lib/system/changelog.ts) é 64000 e vale sobre a string JÁ ESCAPADA — cada
  # aspas/barra/tab/quebra de linha dobra de tamanho no esc() acima. Cortar
  # cru em 60000 dava só 6,7% de folga: um changelog técnico (trechos de
  # código, regex) passaria de 64000 escapado sem nunca bater 60000 cru, e o
  # HEARTBEAT INTEIRO morreria com 422 — sem short-circuit, isso morre calado.
  # 30000 cru garante ≤60000 escapado mesmo no pior caso (100% do texto
  # escapando 2x), com folga sobre o teto de 64000.
  # O corte deixou de ser cego. O `awk` para de imprimir AO IMPRIMIR o cabeçalho
  # da versão instalada — e o cabeçalho entra de propósito: é ele que prova ao
  # app que a faixa está completa. Isso encolhe o payload no caso comum (uma ou
  # duas versões de salto) em vez de subir o teto, que mataria o heartbeat
  # inteiro com 422, calado. O `head -c 30000` continua depois, como teto para o
  # salto grande. `index()` e não regex: o rótulo tem `[` e `]`, e escapar isso
  # em awk é onde se erra. Instalação fora de release (CURRENT é um SHA) nunca
  # casa, cai no arquivo inteiro cortado, e o app declara que não alcançou.
  # MANTENHA numa linha física só: tests/unit/changelog-cabe-na-tela-da-vps.test.ts
  # lê o teto daqui por regex de linha única e EXPLODE se ela for quebrada.
  CHANGELOG="$(git show "${LATEST_TAG}:CHANGELOG.md" 2>/dev/null | awk -v cur="## [${CURRENT#v}]" 'index($0, cur) == 1 { print; exit } { print }' | head -c 30000 || true)"
  # `head -c` corta em byte fixo, e o CHANGELOG tem emoji/acento multi-byte
  # (UTF-8) — um corte no meio de um caractere quebraria o JSON de um jeito
  # difícil de rastrear. `iconv -c` descarta o byte incompleto do final sem
  # depender do corte cair "certo". Guardado por `command -v`: se faltar no
  # host, pulamos a limpeza (o changelog fica como está, cru) em vez de o
  # changelog inteiro sumir em silêncio por causa de uma dependência ausente.
  if command -v iconv >/dev/null 2>&1; then
    CHANGELOG="$(printf '%s' "$CHANGELOG" | iconv -f UTF-8 -t UTF-8 -c 2>/dev/null || true)"
  fi
fi

BODY="{\"kind\":\"heartbeat\",\"current_version\":\"${CURRENT}\",\"current_sha\":\"${CURRENT_SHA}\",\"off_release\":${OFF_RELEASE},\"latest_version\":\"${LATEST_TAG}\",\"compare_failed\":${COMPARE_FAILED},\"has_known_release\":${HAS_KNOWN_RELEASE},\"changelog\":\"$(esc "$CHANGELOG")\"}" || true

RESP="$(post "$BODY")"

# ── 2. Completar pins legados ou atender ao pedido da tela. ────────────────
PEDIDO_RECEBIDO="$(json_field "$RESP" update_requested)" || exit 0
if [ "$PEDIDO_RECEBIDO" = false ] && [ "$SINCRONIZADO" = true ] && [ "$OFF_RELEASE" = false ] && ! schema_pendente; then
  PIN_CORRIGIDO="$(completar_pin_ausente .env)" || PIN_CORRIGIDO=""
  [ -z "$PIN_CORRIGIDO" ] || log_err "fixei a versão de $PIN_CORRIGIDO no .env usando a imagem em execução"
  PIN_FALTANDO="$(pin_incompleto .env)" || PIN_FALTANDO=""
  [ -z "$PIN_FALTANDO" ] || log_err "confira o canal móvel de $PIN_FALTANDO antes de atualizar"
fi
[ "$PEDIDO_RECEBIDO" = true ] || exit 0
RUN_ID="$(json_field "$RESP" run_id)" || true
[ -n "$RUN_ID" ] || exit 0
if schema_pendente || [ "$SINCRONIZADO" != true ] || ! conferir_instalacao; then
  post "{\"kind\":\"run_result\",\"run_id\":\"${RUN_ID}\",\"status\":\"failed\",\"log_tail\":\"Schema pendente ou trio não confirmado. Confira checkout, registro, imagens em execução e banco antes de atualizar.\"}" >/dev/null
  exit 0
fi

DESTINO="$(json_field "$RESP" to_version)" || DESTINO=""
if [[ ! $DESTINO =~ ^v?[0-9]+\.[0-9]+\.[0-9]+$ || v${DESTINO#v} != "$LATEST_TAG" || $COMPARE_FAILED != false ]]; then
  post "{\"kind\":\"run_result\",\"run_id\":\"${RUN_ID}\",\"status\":\"failed\",\"log_tail\":\"A versão pedida não corresponde à oferta confirmada. Confira a versão disponível e faça um novo pedido.\"}" >/dev/null
  exit 0
fi

report() { post "{\"kind\":\"run_progress\",\"run_id\":\"${RUN_ID}\",\"step\":\"$1\"}" >/dev/null; }

# update.sh roda num processo bash SEPARADO (via `bash arquivo`, não `source`).
# report() chama post(), que por sua vez lê $API/$SECRET/$ERRLOG, e o próprio
# corpo de report() referencia $RUN_ID — nada disso atravessa pro processo
# filho sem export explícito: sem isto, o report() "funciona" (não quebra a
# atualização) mas todo run_progress falha calado (achado rodando de verdade:
# 1ª tentativa deu "post: comando não encontrado"; corrigido isso, a 2ª deu
# 422 "Invalid UUID" — RUN_ID chegava vazio no filho). `declare -f` também
# precisa incluir post, não só report.
export API SECRET ERRLOG RUN_ID
# O filho sinaliza a primeira tentativa de subida pelo fd 8. Uma falha
# genérica antes da troca (inclusive no checkout) preserva os serviços.
RC=0
ETAPA="$(DESKCOMM_AGENT_REPORT=1 \
  DESKCOMM_AGENT_REPORT_CMD="$(declare -f post report log_err); report" \
  bash "$(dirname "$0")/update.sh" --to "v${DESTINO#v}" 8>&1 >"$LOG" 2>&1)" || RC=$?

# A saúde do app não comprova que o worker antigo entende um schema novo.
# O SQL conferido antes da subida deve ser idêntico nas duas versões e no disco.
mesmo_baseline() {
  local alvo checkout
  alvo=$(git rev-parse --verify "refs/tags/${LATEST_TAG}^{commit}") || return 1
  checkout=$(git rev-parse --verify HEAD) || return 1
  [[ -n $alvo && $checkout == "$alvo" ]] &&
    baseline_do_commit "$alvo" && baseline_do_commit "$CURRENT_SHA"
}

# ── 3. Só tente voltar ao trio anterior com o mesmo contrato de banco. ──────
STATUS="success"
if [[ $ETAPA == $'troca\nconfirmada' ]]; then
  if [[ $RC != 0 ]] || schema_pendente; then
    STATUS="failed"
    echo 'Serviços confirmados, mas a finalização falhou. Confira a guarda e as automações.' >>"$LOG"
  fi
elif [[ $ETAPA == $'troca\nproxy-falhou' ]]; then
  STATUS="failed"
elif [[ $ETAPA != troca ]] && { schema_pendente || [[ $RC == "$SCHEMA_FAILED_RC" ]]; }; then
  # Reverter imagens não repara o banco. Mantenha os serviços como estão.
  if [ $RC -ne "$SCHEMA_FAILED_RC" ]; then
    echo 'Operação interrompida antes da subida. Suspenda o agente e confira o banco, o backup e os pins.' >>"$LOG"
  fi
  STATUS="failed"
elif [[ $RC != 0 && $ETAPA != troca ]]; then
  STATUS="failed"
elif [[ $RC != 0 ]] && schema_pendente; then
  STATUS="failed"
  if ! mesmo_baseline 2>/dev/null; then
    echo 'Reversão automática bloqueada: baseline diferente ou não confirmado. Suspenda o agente e confira a compatibilidade do banco com a versão anterior, os serviços e o backup antes de retomar.' >>"$LOG"
  elif { exportar_trio && conferir_trio_local baixado "$CURRENT_SHA" && conferir_compose_do_trio &&
       dc up -d --no-deps app worker scheduler &&
       wait_app_healthy 20 3 >/dev/null && conferir_trio_local rodando "$CURRENT_SHA" 10 &&
       conferir_proxy_local && gravar_imagens .env && liberar_guarda; } >>"$LOG" 2>&1; then
    STATUS="failed_rolled_back"
  else
    echo 'Reversão incompleta. Confira os três serviços e o .env antes de retomar.' >>"$LOG"
  fi
elif [[ $RC != 0 ]] || schema_pendente; then
  STATUS="failed"
  echo 'Confira o resultado da subida e a guarda antes de retomar.' >>"$LOG"
fi

TAIL="$(esc "$(tail -40 "$LOG" || true)")" || true

# O app acabou de reiniciar: insiste por ~2 min antes de desistir.
for _ in $(seq 1 12); do
  OUT="$(post "{\"kind\":\"run_result\",\"run_id\":\"${RUN_ID}\",\"status\":\"${STATUS}\",\"log_tail\":\"${TAIL}\"}")"
  [ -n "$OUT" ] && break
  sleep 10
done
