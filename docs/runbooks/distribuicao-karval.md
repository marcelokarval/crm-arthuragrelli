# Distribuição privada Karval · CRM Arthur Agrelli

Este procedimento rege o empacotamento do código deste repositório. A base técnica vem do [DeskcommCRM](https://github.com/melgarafael/DeskcommCRM); preserve licenças e atribuições. Atualizações da origem passam por PR seletivo, revisão e testes locais e no GitHub. O histórico do CHANGELOG fornece a versão inicial; os próximos incrementos seguem os fragmentos e as tags deste repositório.

## Imagens e pré-requisitos

| Serviço | Pacote | Versão / pin de execução |
| --- | --- | --- |
| app | `registry.arthuragrelli.com/karval-crm` | `APP_IMAGE` / `APP_DIGEST` |
| worker | `registry.arthuragrelli.com/karval-worker` | `WORKER_IMAGE` / `WORKER_DIGEST` |
| scheduler | `registry.arthuragrelli.com/karval-scheduler` | `SCHEDULER_IMAGE` / `SCHEDULER_DIGEST` |

## Preparar o registro privado

1. Antes da primeira release, confirme o GitHub App de release (`RELEASE_APP_ID`, `RELEASE_APP_PRIVATE_KEY`) e a política de acesso a `registry.arthuragrelli.com`. Exija TLS válido, API Docker Distribution v2, autenticação Basic, leitura anônima recusada em toda a rota (inclusive blobs) e uma identidade de publicação exclusiva do CRM, limitada ao trio. Cada VPS precisa de credencial própria de leitura. Se o proxy só oferecer uma senha compartilhada de escrita, interrompa a publicação até Infra separar os acessos. Preserve as credenciais de outros produtos.
2. No GitHub, restrinja o ambiente `registro-crm` à branch `main` e exija revisão humana antes de disponibilizar os secrets `CRM_REGISTRY_USER` e `CRM_REGISTRY_PASSWORD`. Confira o titular, a origem e o SHA antes de aprovar. Nunca cole credenciais em scripts, logs, documentos ou no `.env` da aplicação.
3. O GitHub hospeda os artefatos de um repositório público. Para transferir as imagens entre runners, use um par exclusivo para a distribuição: certificado X.509 público RSA (3072 bits ou mais) na variável do repositório `CRM_ARTIFACT_CERT_PEM` e a chave privada PEM correspondente, sem senha, apenas no secret `CRM_ARTIFACT_KEY_PEM` do ambiente protegido. Valide o par e a origem do certificado antes do despacho. Os builds só recebem o certificado público. O workflow usa OpenSSL CMS com AES-256-GCM e RSA-OAEP. Em PR e push não há transferência de imagens entre jobs.
4. Confirme que a conta responsável pelo registro reservou os três nomes e suspenda outros escritores durante a operação. O CI exige HTTP 401 anônimo e resposta autenticada da API. Só permite enviar uma versão depois de receber HTTP 404 autenticado com `NAME_UNKNOWN` ou `MANIFEST_UNKNOWN` para cada um dos três manifestos. A verificação e o envio são operações separadas. Mantenha as tags numéricas imutáveis no registro e permita mover apenas `stable`. Não há provisionamento de pacotes no GitHub.

## Da revisão à publicação

1. O PR e cada push na `main` executam CI, três builds e boot da imagem do app. O job que publica fica desativado. Push na `main` e criação de tag não publicam imagens.
2. Após aceite, execute `release` em `main`, opção `abrir-pr`. Confira os fragmentos, as notas e a versão calculada. Após aprovação, integre o PR de release com merge commit, preservando o autor da segunda ponta.
3. Com o merge ainda no topo da `main` e CI verde, execute `release` novamente, opção `cortar-tag`. Confira a tag `vX.Y.Z` e a release. Se só a tag tiver sido criada, repita `cortar-tag` para o mesmo SHA. O fluxo confere o commit e retoma a criação da release sem mover a tag. A tag pode existir antes das imagens. Mantenha a `main` estável até a conferência final.
4. Com aprovação de publicação e promoção para esse SHA, o titular deve executar **Imagens Karval (registro privado Agrelli)** na `main`, informar `vX.Y.Z` e marcar a confirmação. Use um novo despacho autorizado; repetições via **Re-run** são bloqueadas. O workflow confere tag, release e SHA; constrói o trio, testa o boot e publica `X.Y.Z` uma única vez. Compara os três digests remotos com os de envio antes de promover `stable` por digest e conferir cada alias. Não há `latest`.
5. Após reler as três tags numéricas e os três aliases `stable`, o CI confirma a versão com uma última escrita: um alias imutável `karval-crm:trio-<sha256>` para o manifesto do CRM. A soma cobre quatro linhas terminadas em LF: versão sem `v` e digests `sha256:…` do CRM, worker e scheduler, nessa ordem. Proteja também esses aliases contra alteração e exclusão. Sem o marcador correspondente, o instalador, o atualizador e o agente recusam o conjunto, mesmo que as três tags numéricas existam. A instalação automática considera a maior versão final confirmada.
6. O registro atualiza cada pacote separadamente. Se algum envio ou promoção falhar, interrompa o rollout. Compare os três digests, mantenha os consumidores na versão anterior e reconcilie os pacotes sob autorização. A execução recusa sobrescrever uma versão existente. Se a resposta da última escrita se perder, confira o marcador antes de concluir que a versão ficou indisponível: assim que ele existe e corresponde ao trio, o kit pode selecioná-la.

## Instalação nova e conferência manual

Prepare Docker com Compose v2 e Buildx, `sha256sum`, `flock`, cron ativo com `crontab` e credencial de leitura exclusiva da VPS. No clone verificado de `https://github.com/marcelokarval/crm-arthuragrelli.git`, use o mesmo usuário do kit e do cron. Faça o login diretamente no terminal. Para instalação nova autorizada, siga o [guia do kit](../../hostgator-setup-kit/README.md).

Para a primeira migração, use diretamente o bloco da próxima seção: o helper instalado pode consultar o registro antigo. Para conferir manualmente uma versão em um clone Karval já atualizado, substitua `X.Y.Z` pelo número aprovado e execute em Bash:

```bash
(
  set -eu
  source hostgator-setup-kit/_common.sh
  docker login registry.arthuragrelli.com
  versao='X.Y.Z'
  trio_publicado "$versao"
  printf '%s\n' "${TRIO_DIGESTS[@]}"
)
```

Compare o resultado, na ordem app, worker e scheduler, com a publicação aprovada. Pare em caso de erro ou divergência. O kit grava a versão numérica e os digests confirmados. O Compose usa apenas os três digests, com política `missing`. O exemplo contém `:stable` somente como entrada do instalador. Sem um dos digests, o Compose de produção recusa a configuração. Quem altera o `.env` manualmente pode substituir os pins: preserve as permissões do arquivo e use o kit para atualizá-lo.

### CloudPanel

Se o Nginx do CloudPanel já ocupa as portas 80/443, preserve o proxy e o certificado. Antes do instalador, peça à Infra que confirme a rede Docker externa dedicada ao CRM e a ponte do Nginx para `app:3000`, com acesso restrito ao host. Sem essa configuração aprovada, pare. No clone Agrelli, defina `REVERSE_PROXY=traefik` e `TRAEFIK_NETWORK` com o nome da rede confirmada. Esse modo desativa o Caddy. Use os dois arquivos Compose do kit, inclusive para conferir `config --images`. Autentique o Docker e execute apenas o instalador Karval. Para o vhost, consulte somente a [seção de proxy Nginx](cloudpanel.md#passo-5--apontar-o-vhost-para-o-app) como referência; adapte o domínio e o destino da ponte. Valide o TLS, a rota de saúde e o bloqueio da rota global WAHA antes de liberar o domínio.

## Primeira migração para Karval

Para DeskcommCRM, Karval sem proteção de schema, **kit ainda configurado para o GHCR, mesmo com proteção**, ou versão incerta, **não execute o atualizador instalado nem peça a atualização pela tela**. O kit consulta o registro definido em `IMG_NS` antes de trocar o código. O login no novo registro não muda esse destino. Versões mais antigas também podem prosseguir após falha no banco.

Só use a atualização normal se o SHA instalado corresponder a uma release aprovada e o arquivo `hostgator-setup-kit/_common.sh` instalado já declarar `IMG_NS="registry.arthuragrelli.com"` e `SCHEMA_FAILED_RC=4`. Na dúvida, siga esta migração. Mantenha os pins antigos até o novo kit concluir a troca.

1. Obtenha autorização de migração e uma janela de manutenção. Suspenda o agendamento de atualizações no host durante toda a janela, inclusive se o kit recriar a entrada de cron. Confirme que não existe operação em andamento. Registre o SHA anterior, a origem Git, os perfis, o proxy, o nome do projeto Compose, os volumes e os digests. Guarde uma cópia protegida do `.env` e um backup restaurável do banco e das sessões ativas.
2. Na **raiz da instalação existente**, preserve o diretório e o projeto Compose. Verifique se os arquivos rastreados estão sem alterações, inclusive no índice. Preserve os arquivos operacionais locais, como `.update.lock` e `.deskcomm-site-url-avisado`. Em caso de colisão no checkout, interrompa a migração sem forçar a troca nem apagar arquivos. Confirme que `origin` aponta para `https://github.com/marcelokarval/crm-arthuragrelli.git`. Se precisar trocar a origem, preserve a anterior e faça a troca no escopo da migração aprovada. Interrompa se houver tags conflitantes ou histórico divergente. Confirme o acesso ao registro privado, os três digests da versão e a compatibilidade do schema. Revise `COMPOSE_PROFILES` e o DSN antes da troca.
3. Use a tag e o SHA completo aprovados na release Karval. O bloco abaixo seleciona o próprio kit Karval antes de executar qualquer script que altere o banco. Substitua a tag, o SHA e os três digests pelos valores aprovados. O pré-voo lê somente o helper da tag conferida sem trocar a árvore instalada. Execute em Bash na raiz verificada:

```bash
(
  set -eu
  tag='vX.Y.Z'
  sha='SHA_COMPLETO_APROVADO'
  test "$(git remote get-url origin)" = 'https://github.com/marcelokarval/crm-arthuragrelli.git'
  alteracoes=$(git status --porcelain --untracked-files=no)
  test -z "$alteracoes"
  git fetch --no-tags origin "refs/tags/$tag:refs/tags/$tag"
  test "$(git rev-parse "refs/tags/$tag^{commit}")" = "$sha"
  git merge-base --is-ancestor HEAD "$sha"
  helper=$(mktemp)
  trap 'rm -f -- "$helper"' EXIT
  git show "$sha:hostgator-setup-kit/_common.sh" > "$helper"
  source "$helper"
  test "$IMG_NS" = 'registry.arthuragrelli.com'
  docker login registry.arthuragrelli.com
  trio_publicado "${tag#v}"
  test "${TRIO_DIGESTS[0]}" = 'sha256:DIGEST_CRM'
  test "${TRIO_DIGESTS[1]}" = 'sha256:DIGEST_WORKER'
  test "${TRIO_DIGESTS[2]}" = 'sha256:DIGEST_SCHEDULER'
  git checkout --detach --no-overwrite-ignore "$sha"
  grep -Fxq 'IMG_NS="registry.arthuragrelli.com"' hostgator-setup-kit/_common.sh
  grep -Fxq 'SCHEMA_FAILED_RC=4' hostgator-setup-kit/_common.sh
  bash hostgator-setup-kit/update.sh --to "$tag"
)
```

4. Em clone raso, complete a história da origem Karval antes da verificação de ancestralidade. Se uma verificação falhar, pare e reconcilie a origem, a tag e o checkout antes de repetir. Se o checkout já mudou, mantenha o cron suspenso e não execute `compose up` com os pins antigos. Após sucesso, confira no `.env` e no Compose as três versões numéricas, os digests Karval, os IDs em execução, os volumes, o domínio e a saúde. Só então retome os agendamentos autorizados.

## Operação e reversão

Deploy exige autorização separada. O repositório Git é público. Autentique o Docker em `registry.arthuragrelli.com` com leitura dos pacotes privados. Confira a origem do clone e remova do shell quaisquer overrides de imagem ou digest antes de operar. Após o kit, confira os três `@sha256:…` com `docker compose -f docker-compose.prod.yml config --images`. As variáveis `*_IMAGE` identificam a versão para o kit; mudar essas variáveis isoladamente não troca a imagem em execução. Preserve o projeto Compose, volumes e configuração do proxy. Com Traefik, inclua também `-f docker-compose.traefik.yml` em todas as operações. O override `docker-compose.build.yml` é exclusivo para builds locais `:local`.

Guarde o SHA, os digests anteriores e um backup restaurável antes de alterar a instalação. Confira versão, saúde dos três serviços e domínio após implantação. Em falha, suspenda a atualização e recoloque o conjunto anterior somente se o schema continuar compatível; se necessário, restaure o backup em procedimento autorizado. Nunca remova os volumes para reverter uma versão.

O Sentry fica desligado quando o DSN está ausente, vazio ou em `off`. Confira o destino antes de reutilizar um `.env`. O monitor de saúde consulta o WAHA interno somente com `COMPOSE_PROFILES` incluindo `waha`; sem o perfil, ele informa integração não configurada (`degraded`).

O kit VPS mantém a arquitetura de origem. Para desenvolvimento use [PGlite](../agrelli/plataforma/README.md). WAHA e WaCalls ficam fora dos perfis padrão; ativação de canais, migração e operação dos agentes OpenCode seguem decisões próprias no [SDD](../agrelli/infraestrutura/SDD.md).

O instalador aceita um pin numérico explícito ou resolve `stable` para a maior tag final com as três imagens acessíveis. Em ambos os casos, confere o marcador e seleciona a tag Git correspondente. O instalador e o atualizador forçam o download por digest, conferem os três manifestos no daemon antes do schema e verificam os IDs em execução após a subida. Use um clone dedicado e limpo. O agente suspende o anúncio enquanto o trio estiver incompleto. A atualização baixa o trio e as dependências ativas pelo Compose da versão de destino antes do checkout do atualizador e só confirma a versão quando os IDs dos três contêineres em execução correspondem às imagens da versão. Se o perfil WAHA estiver ativo, confira no backup o snapshot do volume montado em `/app/.sessions`.

Antes de executar o SQL, o instalador e o atualizador conferem a versão e o SHA dos labels OCI das três imagens por digest. Também comparam os bytes do `baseline.sql` com o arquivo do commit selecionado. Se houver divergência, preserve as alterações locais e reconcilie a tag e o checkout com a origem. O atualizador também interrompe a operação se o download ou o backup falhar. Mantenha o backup habilitado durante a migração.

O kit confere a imagem de cada serviço na configuração efetiva do Compose, incluindo o override do Traefik quando ativo. Uma alteração local pode sobreviver ao checkout. Se o Compose falhar, trocar as referências entre serviços ou indicar build local, o kit para antes de aplicar o schema. Confira as edições locais dos arquivos Compose sem divulgar a saída completa de `docker compose config`, que pode conter segredos. O agente repete a conferência com os digests anteriores antes de tentar uma reversão.

O agente recebe o `to_version` gravado no pedido. Só executa `update.sh --to` com a versão confirmada naquele ciclo se ela coincidir com o pedido. Se a oferta mudar, faltar confirmação ou o app antigo omitir a versão, o pedido falha. Confira a nova oferta antes de solicitar outra atualização. A primeira migração é manual.

O agente só tenta reverter as imagens se a subida pelo Compose começou e ainda não foi confirmada. Uma falha de checkout preserva os serviços. Para voltar automaticamente, o checkout precisa corresponder à tag de destino e o `baseline.sql` local deve ser idêntico ao dos dois commits. A reversão também exige o trio anterior confirmado antes da atualização, com os digests e labels ainda disponíveis no host. A reversão de imagens não reverte SQL nem checkout.

**Se a subida falhar e o baseline tiver mudado ou a comparação falhar**, o agente registra falha e mantém os pins de destino e `.karval-schema-pendente`. Pode haver serviços de versões diferentes em execução. Suspenda o agente, confira os três serviços e siga a retomada abaixo. Antes de autorizar uma reversão manual, verifique a compatibilidade do banco com o app, o worker e o agendador anteriores. A comparação automática cobre o SQL distribuído pelo kit; alterações externas no banco exigem verificação própria.

**Confirmação da subida:** na instalação, atualização e reversão, o kit verifica a saúde do app, os três IDs, o `GET /healthz` do worker (HTTP 200, `status` e `db` iguais a `ok`) e o processo `crond` no agendador. Essas sondas não comprovam a entrega de um trabalho da fila nem a execução de cada cron. A guarda permanece desde o início do SQL até a confirmação dos serviços e dos pins, inclusive em falhas na rede do proxy, na gravação do `.env` ou na reversão. Uma falha ao liberar a guarda após confirmar os serviços exige revisão manual.

**Proxy:** o atualizador lista os serviços ativos do Compose e inicia primeiro todos os serviços dessa lista exceto o Caddy. Em modo Caddy, recria o proxy em uma etapa separada para carregar o `Caddyfile` do checkout e confere o processo. Se a recriação ou a conferência falhar, a guarda permanece e o agente não tenta reverter o trio. Verifique o proxy e siga a retomada abaixo. Em modo Traefik, o kit mantém o Caddy desativado. Em ambos os modos, valide separadamente DNS, TLS e a rota de saúde pelo domínio.

**Crontab compartilhado:** instalações deste kit sob o mesmo usuário usam `getent passwd` para identificar o diretório pessoal cadastrado e `flock` nesse diretório para serializar a leitura, gravação e confirmação de cada alteração. O limite de espera é de 30 segundos. Se o bloqueio falhar, confira o acesso e repita a operação. Evite edições manuais ou por outros programas durante a atualização: o bloqueio depende da cooperação dos escritores.

**Cron pendente após a subida:** se o único erro for a gravação ou confirmação de `event-log-drain` e a guarda já tiver sido liberada, confira o usuário, o serviço cron e as permissões. Confirme a tag, os pins e o trio em execução. Repita `bash hostgator-setup-kit/update.sh --to vX.Y.Z` com a mesma versão, sem `--force`. Com o trio correspondente, o kit reconcilia o cron e confere a linha gravada sem repetir o baseline. Na primeira ativação, o kit também tenta marcar como concluídos eventos pendentes com mais de sete dias. Confira a execução do cron separadamente. Mantenha o conteúdo do crontab privado.

**Rascunho de instalação:** se `.env` e `.env.partial` coexistirem, o instalador recusa a tentativa com código 3 e preserva os dois arquivos. Confira localmente a versão numérica, os digests e o destino do banco no `.env`. Reconcilie as respostas necessárias e mova o rascunho para local privado fora da instalação, com acesso só do proprietário. Não publique o conteúdo desses arquivos. Sem `.env`, o instalador pode retomar pelo rascunho. Após gravar a configuração completa por substituição atômica, retira o rascunho antes de conferir o Compose e baixar as imagens.

Em cada ciclo, o agente lê os labels OCI do app, confere a tag e o SHA do checkout e consulta o marcador da versão instalada no registro. Compara os digests do `.env` e os IDs dos três contêineres em execução. Repete a conferência local antes de atender a um pedido da tela. Se o registro estiver indisponível, faltar uma tag numérica ou algum serviço divergir, informa `compare_failed`, suspende as ofertas e o preenchimento de referências e recusa pedidos pendentes. Confira o acesso de leitura, os pins e os três serviços antes de retomar. Para um SHA sem tag, siga a primeira migração. Nunca use `update.sh --force` sem alvo: ele pode selecionar a versão que falhou.

Com WAHA ativo, confira o par `db-<id>.sql.gz` e `waha-<id>.tgz`. Cada arquivo fica disponível somente após a respectiva exportação. Se o snapshot falhar, o dump SQL pode existir sozinho e a atualização para. Preserve o último par completo.

**Atualização concorrente:** instalador, atualizador e agente usam `flock` sobre `.update.lock` na raiz da instalação. O agente aguarda o próximo ciclo se o arquivo estiver bloqueado. Uma tentativa manual concorrente é recusada com código 3. Preserve o arquivo, inclusive quando estiver vazio. Se a recusa persistir, confira os processos, as permissões e a disponibilidade de `flock` no host.

O atualizador e o agente carregam o `.env` depois de obter o bloqueio. O backup prévio compara a conexão de schema com a herdada do atualizador. O atualizador confere o arquivo antes do backup e do SQL. Não edite o `.env` durante a operação: o bloqueio coordena apenas os processos do kit que o respeitam.

**Erro de schema (código 4):** o código pode já ter sido trocado. Se `supabase/baseline.sql` estiver ausente ou vazio, se as extensões falharem ou se o PostgreSQL interromper a aplicação do SQL, o atualizador mantém as referências das imagens e o agente não reinicia os serviços. Suspenda o agente e as atualizações agendadas. Confira o SHA, o arquivo de schema, a conexão administrativa e o backup anterior. Comandos SQL anteriores ao erro podem ter sido aplicados. Verifique os dados e a compatibilidade antes de retomar ou voltar a versão. Não use `--force` para corrigir o banco.

**Retomada após falha ou interrupção:** antes do SQL, o kit cria o diretório vazio `.karval-schema-pendente` na raiz da instalação. Enquanto ele existir, o agente suspende ofertas e preenchimento de pins, e o instalador e o atualizador bloqueiam novas tentativas, inclusive na mesma tag. O código 4 também pode indicar uma operação em curso. Mesmo que `organizations` já exista, a instalação para no primeiro erro de extensão ou baseline e exige a verificação das tabelas antes de liberar a guarda. O `.env` do instalador pode já conter os novos pins. Não inicie serviços manualmente. Confira o terminal da tentativa original: o kit informa a etapa, o código de saída do cliente e, quando o PostgreSQL fornece, a linha do baseline e o SQLSTATE. O conteúdo das consultas e os dados da conexão ficam fora do diagnóstico.

1. Mantenha o agente suspenso e a janela de manutenção aberta. Confirme que nenhum atualizador, cliente ou comando SQL da tentativa anterior continua em execução. Preserve o backup anterior à falha, mesmo que uma nova tentativa gere outro dump. Identifique o que foi aplicado e corrija a causa. Se a reaplicação não for segura, mantenha a guarda e avalie a [restauração isolada](#restaurar-o-banco) ou uma correção específica do banco.
2. Depois de reconciliar o banco, o backup e as imagens e obter autorização de retomada, execute `rmdir -- .karval-schema-pendente` na raiz verificada se a guarda persistir. Pare se o diretório não estiver vazio ou a remoção falhar.
3. **Instalação interrompida:** confira o destino do banco e os pins no `.env`, repita `bash hostgator-setup-kit/install.sh` na versão aprovada e valide a conclusão da instalação. **Atualização na mesma tag:** se for necessário reaplicar o SQL, confirme a segurança da reaplicação, o SHA aprovado e os três digests. Substitua `vX.Y.Z` pela tag exata e execute `bash hostgator-setup-kit/update.sh --to vX.Y.Z --force`. Aqui `--force` permite executar de novo os passos da mesma versão. A opção não corrige a causa da falha. Sem ela, quando checkout, pins e contêineres já coincidem, a mensagem “Nada a atualizar” e o código 0 indicam que o script pulou o baseline e conferiu o cron. Para uma reversão, confira também a compatibilidade do kit anterior antes da troca.
4. Exija o sucesso do comando completo e a ausência da guarda. Se o atualizador reaplicou o SQL, confira a confirmação “banco atualizado”. Confira no banco as alterações esperadas e a integridade dos dados. Valide os três serviços e o domínio antes de reativar o agente. Em caso de dúvida ou nova falha, mantenha as atualizações suspensas.

A fonte Inter vem de `@fontsource-variable/inter` fixada no lockfile, com a licença original em `public/inter-OFL.txt`. Ao trocar a versão, confira a licença e os intervalos Unicode do CSS. Outras famílias ainda usam `next/font/google` no build.

## Restaurar o banco

1. Preserve a instalação e o banco de origem. Use uma cópia isolada do kit e um destino vazio, com papéis e extensões compatíveis. Confira a conexão de schema efetiva (`SUPABASE_DB_ADMIN_URL`, ou `SUPABASE_DB_URL` na ausência dela) sem expor a senha. O endereço público da aplicação pode apontar para outro destino.
2. Use somente o dump confiável gerado pelo `backup.sh`. O diretório de backups precisa aceitar links físicos. Cada dump novo tem um sufixo próprio, inclusive quando dois backups começam no mesmo segundo. Reserve em `TMPDIR` espaço privado para o SQL descompactado. Substitua o exemplo pelo nome exato do arquivo: `bash hostgator-setup-kit/restore.sh backups/db-20261228-030000-aB3xY7.sql.gz`. Confirme com `RESTAURAR`. O kit verifica o gzip e os marcadores do dump e executa o SQL em uma transação. Em caso de erro, mantenha a conexão original e investigue antes de repetir em destino limpo.
3. Compare os dados por organização e valide a aplicação sob as permissões esperadas. O dump usa `--no-owner --no-privileges`: reconcilie donos, concessões e políticas de acesso antes de liberar o destino. Sessões WAHA e arquivos externos têm recuperação separada. A troca de conexão requer autorização e validação de compatibilidade do trio anterior.

Na CI, `PG_MAJOR=15 bash scripts/test-update-com-dados.sh` e a variante com `17` exercitam o kit com PostgreSQL descartável, extensões e dados sintéticos. A prova cobre a recuperação lógica de oito tabelas e falhas de exportação, gzip e SQL. A restauração em Supabase gerenciado, o retorno das imagens e a retomada dos canais exigem ensaios próprios.
