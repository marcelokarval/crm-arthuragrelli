#!/usr/bin/env bash
# Atualiza o Karval CRM na VPS: código novo + banco + app — com BACKUP antes e
# CHECAGEM DE SAÚDE depois. Um comando só, pensado pra quem não é técnico:
#
#   bash hostgator-setup-kit/update.sh
#
# Flags:
#   --force        instala a versão pedida mesmo que ela seja igual ou ANTERIOR
#                  à que já está aqui (é o jeito explícito de voltar no tempo)
#   --skip-backup  pula o backup automático (não recomendado)
#   --to <tag>     instala essa tag em vez da mais recente publicada
# Absoluto e resolvido ANTES do `enter_project`, que faz `cd`: depois dele um
# `dirname "$0"` relativo apontaria para o lugar errado, e o único sintoma seria
# um script do kit "não encontrado" no meio da atualização.
KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" && pwd)"
source "$KIT_DIR/_common.sh"
enter_project

FORCE=""; SKIP_BACKUP=""; TARGET_TAG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --force) FORCE=1 ;;
    --skip-backup) SKIP_BACKUP=1 ;;
    --to) shift; TARGET_TAG="$1" ;;
  esac
  shift
done

# ── 0-. Esta cópia do repo é a dona dos contêineres? ─────────────────────────
# Antes do cron e antes do git: uma segunda cópia que atualiza por cima recria o
# parque com o .env DELA. Foi o que deixou o WhatsApp de uma VPS real três dias
# em 401. Ver `recusar_projeto_de_outra_arvore` em _common.sh.
recusar_projeto_de_outra_arvore || die "Atualização interrompida para não quebrar a instalação que está no ar."
reservar_atualizacao || refuse 'Atualização em andamento ou bloqueio indisponível. Confira o flock e as permissões da instalação.'

if schema_pendente; then
  c_red '✖ Schema em andamento ou pendente de revisão. Suspenda o agente e siga docs/runbooks/distribuicao-karval.md antes de retomar.'
  exit "$SCHEMA_FAILED_RC"
fi

# ── 0. Liga o agente da tela ANTES de qualquer decisão de versão ─────────────
# Instalar o cron aqui, e não no fim, é o que faz o bootstrap ter fim: os
# caminhos "já está na versão mais recente" e "essa versão é anterior à sua"
# saem do script mais abaixo, e se o cron dependesse deles a atualização pela
# tela nunca ligaria justamente em quem já está em dia. É idempotente.
setup_update_agent_cron

# ── 1. Tem atualização mesmo? ────────────────────────────────────────────────
step "Procurando atualizações"
git fetch --tags --quiet origin 2>/dev/null || c_ylw "⚠ não consegui falar com o GitHub — sigo com o código que já está aqui."
[ -n "$TARGET_TAG" ] || TARGET_TAG="$(git tag -l 'v*' --sort=-v:refname | awk '/^v[0-9]+\.[0-9]+\.[0-9]+$/ && !found++')"
[ -n "$TARGET_TAG" ] || refuse "Não encontrei nenhuma versão publicada para instalar."
[[ "$TARGET_TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || refuse "Versão Karval inválida."
ALVO_SHA="$(git rev-parse --verify --quiet "refs/tags/${TARGET_TAG}^{commit}")" \
  || refuse "Não conheço a versão $TARGET_TAG aqui. Confira o nome (ex.: v1.1.0) ou tente de novo quando o servidor conseguir falar com o GitHub."
CURRENT_TAG="$(git describe --tags --exact-match HEAD 2>/dev/null || true)"

# Uma tag em cache pode ter sido baixada antes de uma interrupção. Verificar
# o ID efetivo de cada contêiner, inclusive na retomada após um pull parcial.
trio_em_execucao() {
  local versao="$1" svc ref cid esperado estado
  for svc in app worker scheduler; do
    case "$svc" in
      app) ref="$IMG_APP:$versao" ;;
      worker) ref="$IMG_WORKER:$versao" ;;
      scheduler) ref="$IMG_SCHEDULER:$versao" ;;
    esac
    cid="$(dc ps -q "$svc")" || return 1
    [[ -n "$cid" && "$cid" != *$'\n'* ]] || return 1
    esperado="$(docker image inspect --format '{{.Id}}' "$ref")" || return 1
    estado="$(docker inspect --format '{{.State.Running}} {{.Image}}' "$cid")" || return 1
    [[ -n "$esperado" && "$estado" == "true $esperado" ]] || return 1
  done
}

VERSAO_ALVO="${TARGET_TAG#v}"
MESMA_TAG=""
[ "$CURRENT_TAG" = "$TARGET_TAG" ] && MESMA_TAG=1

if [ -n "$MESMA_TAG" ] && [ -z "$FORCE" ] &&
   [[ ${APP_IMAGE:-} == "$IMG_APP:$VERSAO_ALVO" && ${WORKER_IMAGE:-} == "$IMG_WORKER:$VERSAO_ALVO" &&
      ${SCHEDULER_IMAGE:-} == "$IMG_SCHEDULER:$VERSAO_ALVO" ]] && trio_em_execucao "$VERSAO_ALVO"; then
  c_grn "✓ Você já está na versão mais recente ($TARGET_TAG). Nada a atualizar."
  exit 0
fi

# Alvo que JÁ está contido no que roda aqui = andar pra trás, não pra frente.
# Numa instalação que segue a `main`, `git describe --exact-match` é vazio: a
# comparação de tags acima passa batido e, sem esta guarda, o script instalaria
# alegremente uma versão MAIS VELHA que a instalada — desligando o que o dono
# já tem (foi assim que este próprio botão se autodestruiria, voltando pra uma
# imagem que não conhece o agente de atualização). Recusar é o padrão; voltar
# no tempo continua possível, mas só quando alguém pede de propósito.
# Quando o alvo é a MESMA tag já instalada, a guarda não se aplica: não há para
# onde voltar no tempo — só a imagem é que ficou para trás.
if [ -z "$FORCE" ] && [ -z "$MESMA_TAG" ]; then
  is_already_in_head "$ALVO_SHA" && CONTIDA=0 || CONTIDA=$?
  case "$CONTIDA" in
    0) refuse "A versão $TARGET_TAG é ANTERIOR à que já está instalada neste servidor.
     Instalar ela seria voltar no tempo e desligar coisas que você já tem.
     Não mexi em nada: nem no banco, nem no app — está tudo como estava.
     Se você REALMENTE quer voltar para a $TARGET_TAG, rode:
       bash hostgator-setup-kit/update.sh --to $TARGET_TAG --force" ;;
    2) refuse "Não consegui ter CERTEZA de que a versão $TARGET_TAG é mais nova que a instalada
     aqui — a cópia do código neste servidor veio abreviada e eu não consegui completá-la
     (o servidor precisa conseguir falar com o GitHub para isso).
     Prefiro não mexer a arriscar te levar para uma versão anterior sem querer.
     Não mexi em nada. Tente de novo em alguns minutos; se insistir, confira a internet do
     servidor. Para instalar assim mesmo, por sua conta:
       bash hostgator-setup-kit/update.sh --to $TARGET_TAG --force" ;;
  esac
fi
if [ -n "$MESMA_TAG" ]; then
  c_ylw "O código já está na $TARGET_TAG, mas o app está rodando uma imagem antiga. Vou atualizar a imagem."
else
  c_ylw "Vou atualizar para a versão $TARGET_TAG com segurança."
fi

# ── 2. Conferir a distribuição antes de trocar checkout, schema ou pins ───────
trio_publicado "$VERSAO_ALVO" || refuse "Trio Karval indisponível. Confira a versão e o acesso com docker login ghcr.io."

# Ler só os manifestos Compose do commit selecionado. A raiz de resolução do
# .env e dos caminhos relativos continua sendo a instalação. Sem serviços
# nomeados, o Compose respeita os perfis ativos, inclusive no proxy externo.
baixar_imagens_do_alvo() (
  local dir arquivo
  local -a arquivos=("$COMPOSE") args=(--project-directory "$PROJECT_DIR")
  dir="$(mktemp -d)" || return 1
  trap 'rm -rf -- "$dir"' EXIT
  if [[ ${REVERSE_PROXY:-caddy} == traefik ]]; then arquivos+=("$COMPOSE_TRAEFIK"); fi
  for arquivo in "${arquivos[@]}"; do
    git show "$ALVO_SHA:$arquivo" > "$dir/$arquivo" || return 1
    args+=(-f "$dir/$arquivo")
  done
  export APP_IMAGE="$IMG_APP:$VERSAO_ALVO" WORKER_IMAGE="$IMG_WORKER:$VERSAO_ALVO" SCHEDULER_IMAGE="$IMG_SCHEDULER:$VERSAO_ALVO"
  docker compose "${args[@]}" pull --policy always
)
baixar_imagens_do_alvo || refuse "Download incompleto. Confira as imagens e o acesso aos registros antes de repetir."

if [ -z "$SKIP_BACKUP" ]; then
  step "Backup de segurança (antes de mexer no banco)"
  bash "$KIT_DIR/backup.sh" || refuse "Backup incompleto. Verifique o banco e os volumes antes de repetir a atualização."
  c_grn "✓ backup concluído"
fi
# Avisa o agente do host (se for ele quem está dirigindo) — é o que faz a tela
# de atualização avançar passo a passo enquanto o app ainda está de pé.
[ -n "${DESKCOMM_AGENT_REPORT:-}" ] && eval "${DESKCOMM_AGENT_REPORT_CMD}" backup

# ── 3. Código novo ───────────────────────────────────────────────────────────
step "Baixando o código novo"
if ! git checkout --quiet --detach "$ALVO_SHA" 2>&1; then
  die "Não consegui trocar para a versão $TARGET_TAG (parece haver mudanças locais que divergem).
     Rode 'git status' pra ver, ou peça ajuda. NÃO mexi no banco — está tudo como estava."
fi
[ -n "${DESKCOMM_AGENT_REPORT:-}" ] && eval "${DESKCOMM_AGENT_REPORT_CMD}" codigo

# ── 4. Banco: schema + correções de dados (schema ANTES do app) ──────────────
# O test:db exige que o baseline seja reaplicável com ON_ERROR_STOP=1.
# O status do cliente também cobre falhas de conexão e do próprio Docker.
# Re-aplicar o baseline é DDL, então vai por `url_do_schema` (_common.sh) e não
# pela string do app: numa instalação em Supabase próprio, com a role menor no
# `.env` como recomendamos, este passo passava a falhar em silêncio a cada
# atualização — e é o update.sh que entrega migration nova ao clone (issue #192).
step "Atualizando o banco de dados"
falha_de_schema() {
  c_red "✖ $1 O código já mudou. As imagens foram mantidas."
  c_ylw "Suspenda o agente e confira o banco, o backup e a conexão de schema (SUPABASE_DB_ADMIN_URL) antes de retomar."
  exit "$SCHEMA_FAILED_RC"
}
# O log chega à tela. Filtre stderr antes de armazenar qualquer texto: o
# PostgreSQL pode imprimir dados da linha, a consulta ou o endereço da conexão.
executar_schema() {
  local diagnostico rc
  if diagnostico=$("$@" 2>&1 >/dev/null | LC_ALL=C sed -nE '
    s/^psql:\/b\.sql:([0-9]+):[[:space:]]*(ERROR|FATAL|PANIC):[[:space:]]+([A-Z0-9]{5}):.*/baseline.sql:\1 SQLSTATE=\3/p
    s/^(ERROR|FATAL|PANIC):[[:space:]]+([A-Z0-9]{5}):.*/SQLSTATE=\2/p
  '); then return 0; else rc=$?; fi
  case "$rc" in
    2) c_red 'psql: conexão indisponível ou interrompida (2)' ;;
    125|126|127) c_red "Docker: falha ao executar o cliente ($rc)" ;;
    *) c_red "psql: saída $rc" ;;
  esac
  if [[ -n "$diagnostico" ]]; then c_red "${diagnostico%%$'\n'*}"; fi
  return 1
}

# Inclusive com checkout e app na mesma tag, a falha ou interrupção deve
# sobreviver ao próximo cron. Só a conclusão do SQL remove esta guarda.
pendencia="$PROJECT_DIR/.karval-schema-pendente"
mkdir -- "$pendencia" || falha_de_schema 'Não consegui reservar a aplicação do schema.'
[[ -f supabase/baseline.sql && -s supabase/baseline.sql ]] || falha_de_schema 'supabase/baseline.sql ausente ou vazio.'
executar_schema docker run --rm postgres:17-alpine psql "$(url_do_schema)" -X -v VERBOSITY=verbose -v ON_ERROR_STOP=1 -c \
  "create extension if not exists vector with schema public; create extension if not exists citext with schema public; create extension if not exists pg_trgm with schema public;" \
  || falha_de_schema 'Falha ao preparar as extensões do banco.'
executar_schema docker run --rm -i -v "$PROJECT_DIR/supabase/baseline.sql:/b.sql:ro" \
  postgres:17-alpine psql "$(url_do_schema)" -X -v VERBOSITY=verbose -v ON_ERROR_STOP=1 -f /b.sql \
  || falha_de_schema 'Falha ao aplicar o baseline. O banco pode ter sido atualizado parcialmente.'
rmdir -- "$pendencia" || falha_de_schema 'Schema aplicado, mas a guarda não pôde ser removida.'
c_grn "✓ banco atualizado."
[ -n "${DESKCOMM_AGENT_REPORT:-}" ] && eval "${DESKCOMM_AGENT_REPORT_CMD}" banco

# ── 4.5 E-mails de acesso, para quem já estava instalado ────────────────────
# Só COM o token no ambiente, e por isso duas coisas:
#
#  - é assim que um clone ANTIGO recebe os e-mails com a marca dele. O
#    `install.sh` dele nunca chamou este passo (ele não existia), e nenhuma
#    atualização toca em config de auth por conta própria;
#  - sem o token, o script imprimiria o passo manual — útil UMA vez, na
#    instalação, e ruído em toda atualização a partir daí. Atualização que
#    resmunga toda vez ensina a ignorar a saída dela.
#
# E sem o token, UMA vez na vida: quem instalou antes de a entrevista pedir o
# token tem o Site URL do projeto em `localhost:3000` — o link de "esqueci minha
# senha" leva a uma máquina que não existe fora do laptop de quem desenvolve.
# Esse parque não é alcançado por nada: o `install.sh` dele não perguntou o
# token, e o bloco acima só roda com token. Sem esta linha, a população
# REALMENTE quebrada hoje nunca fica sabendo.
#
# Uma vez, e nunca mais — o marcador em disco garante isso, que é o que separa
# um recado de um resmungo mensal. E o texto CONFERE, não acusa: quem já
# configurou à mão está certo, e ler "seus e-mails estão quebrados" numa
# atualização que correu bem seria alarme falso na cara de quem fez tudo certo.
AVISO_SITE_URL=""
MARCA_AVISO_SITE_URL="$PROJECT_DIR/.deskcomm-site-url-avisado"
if [ -n "${SUPABASE_ACCESS_TOKEN:-}" ]; then
  bash "$KIT_DIR/marca-emails.sh" --projeto "$PROJECT_DIR" || true
  : > "$MARCA_AVISO_SITE_URL" 2>/dev/null || true   # o passo automático rodou
elif [ ! -e "$MARCA_AVISO_SITE_URL" ]; then
  AVISO_SITE_URL=1
fi

# ── 5. App novo ──────────────────────────────────────────────────────────────
step "Reiniciando os serviços da versão conferida"
# Imagem da TAG publicada (não "latest" solto): garante que o código (checkout
# acima) e a imagem do container sejam sempre da mesma versão. Gravada no .env,
# não só exportada: o compose lê a imagem de lá, e um `up -d` rodado à mão
# depois voltaria pro ":latest" do install — desfazendo a atualização.
#
# As TRÊS imagens são gravadas juntas, na mesma versão. O worker e o scheduler
# passaram a ter imagem publicada porque, antes, eram `build:`-only no compose:
# `dc pull` os PULAVA ("Skipped - No image to be pulled") e o `dc up -d` abaixo
# recriava o contêiner sobre a imagem velha, sem `--build`. Resultado: o worker
# — que é o runtime do agente de IA — ficava congelado no código do dia da
# instalação e atravessava todas as atualizações. Esta é a linha que conserta
# isso para o parque já instalado, sem que ninguém precise editar arquivo.
#
# `gravar_imagens` também resolve o pull_policy pela mutabilidade da tag: como
# aqui o alvo é sempre uma tag de versão (imutável), sai `missing`. Isso além de
# tudo desfaz o "missing" que um rollback anterior deixava para trás — antes ele
# ficava no .env para sempre, e o `up -d` manual do dono nunca mais puxava nada.
# Lido ANTES de `gravar_imagens` corrigir — senão a informação some. Este é o
# estado que a execução ANTERIOR deixou, e o dono nunca soube: o `update.sh`
# antigo grava só `APP_IMAGE`, e o worker fica seguindo um canal móvel.
PIN_FALTANDO_ANTES="$(pin_incompleto .env)"

export APP_IMAGE="${IMG_APP}:${VERSAO_ALVO}"
export WORKER_IMAGE="${IMG_WORKER}:${VERSAO_ALVO}"
export SCHEDULER_IMAGE="${IMG_SCHEDULER}:${VERSAO_ALVO}"
export APP_PULL_POLICY=missing WORKER_PULL_POLICY=missing SCHEDULER_PULL_POLICY=missing
gravar_imagens .env "$VERSAO_ALVO"

# Os segredos da chamada de voz (spec 18), para quem instalou antes dela existir.
# LACUNA apenas — chave presente, mesmo vazia, é decisão de quem opera. Isto NÃO
# liga a feature: sem `voz` em COMPOSE_PROFILES o serviço nem é criado. O que
# isto compra é o dia em que o dono QUISER ligar não começar por inventar dois
# segredos num editor dentro da VPS, que é o passo manual que a doutrina de
# packaging proíbe.
VOZ_CRIADA="$(completar_segredos_da_voz .env)" || VOZ_CRIADA=""
[ -n "$VOZ_CRIADA" ] && c_ylw "  (preparei as credenciais da chamada de voz no .env — ela segue DESLIGADA)"

garantir_rede_do_proxy
dc up -d

# O Caddyfile entra no container por bind mount de UM ARQUIVO, e bind mount de
# arquivo fica preso ao inode. O `git pull` não edita o arquivo: escreve outro e
# renomeia, gerando inode novo — o container continua lendo o antigo, para
# sempre. Medido nesta VPS: host inode 3283869, container 3271833, com o
# conteúdo velho lá dentro.
#
# Sem este force-recreate, TODA mudança de proxy enviada numa atualização
# (inclusive correção de segurança na borda) some em silêncio: o update diz
# "concluída" e a configuração antiga segue valendo.
#
# Com proxy externo não há Caddy para recriar — e não basta o profile inativo
# do override: nomear o serviço explicitamente (`up -d ... caddy`) ATIVA o
# profile dele no Compose e sobe o contêiner assim mesmo, indo bater de frente
# com o Traefik nas portas 80/443. O resultado era um "⚠ não consegui recriar o
# proxy" em TODA atualização de quem usa proxy externo: alarme falso, num
# momento em que o dono precisa confiar no que está lendo.
if [ "${REVERSE_PROXY:-caddy}" = "traefik" ]; then
  c_grn "✓ proxy externo (Traefik): o Caddy não é usado aqui — nada a recarregar"
else
  dc up -d --force-recreate --no-deps caddy >/dev/null 2>&1 \
    && c_grn "✓ proxy recarregado com a configuração desta versão" \
    || c_ylw "⚠ não consegui recriar o proxy — rode: docker compose $(dc_files) up -d --force-recreate caddy"
fi

# ── 6. O app voltou no ar? ───────────────────────────────────────────────────
step "Conferindo se o app voltou no ar"
ok=""
wait_app_healthy 20 3 >/dev/null && trio_em_execucao "$VERSAO_ALVO" && ok=1
if [ -n "$ok" ]; then
  c_grn "✓ Atualização concluída — app no ar e saudável."
  # Dito no fim, e não no início, porque é aqui que o dono lê. Se a execução
  # anterior deixou o pin pela metade, ele nunca soube — a tela dizia "concluída"
  # e o worker seguia um canal móvel. Agora ele sabe que existiu e que acabou.
  if [ -n "$PIN_FALTANDO_ANTES" ]; then
    c_ylw "  (de quebra: a versão de $PIN_FALTANDO_ANTES estava solta e foi fixada agora)"
  fi
  # Dito aqui pelo mesmo motivo do pin: é no fim que o dono lê.
  if [ -n "$AVISO_SITE_URL" ]; then
    DOM_AVISO="$(printf '%s' "${NEXT_PUBLIC_APP_URL:-https://SEU_DOMINIO}")"
    cat <<AVISO

$(c_ylw "  ─── CONFIRA UMA COISA, UMA VEZ SÓ ─────────────────────")

  Os e-mails de acesso (esqueci minha senha, confirmação de cadastro,
  aceite de convite) levam para o endereço que estiver em Authentication
  → URL Configuration, no painel do Supabase. Instalações feitas antes de
  o instalador perguntar o token do Supabase ficaram com o padrão de
  projeto novo, \`http://localhost:3000\`, que só existe na máquina de
  quem desenvolve — e aí ninguém consegue redefinir a própria senha.

  Vale conferir. Se já estiver com os valores abaixo, não há nada a fazer:

       Site URL:       ${DOM_AVISO}
       Redirect URLs:  ${DOM_AVISO%/}/auth/confirm

  Este aviso não se repete — para o instalador cuidar disso sozinho, rode
  o update com \`export SUPABASE_ACCESS_TOKEN=sbp_...\` no ambiente.
AVISO
    : > "$MARCA_AVISO_SITE_URL" 2>/dev/null || true
  fi
else
  c_ylw "⚠ Falha de saúde ou divergência entre os três contêineres e a versão selecionada. Veja os logs:"
  c_ylw "  docker compose $(dc_files) logs --tail=50 app"
  # Código de saída != 0: é o que o agent.sh usa pra saber que precisa voltar
  # pra imagem anterior (guardada por ele ANTES do pull). Sem isso, não existe
  # rede de proteção — o app novo, quebrado, ficaria no ar sem ninguém saber.
  exit 1
fi

# ── 7. Automações (cron do drain de eventos; o da tela já subiu no bloco 0) ──
step "Conferindo as automações"
ensure_encryption_key .env
setup_event_log_drain_cron
