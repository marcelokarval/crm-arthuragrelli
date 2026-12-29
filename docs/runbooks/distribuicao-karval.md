# Distribuição privada Karval · CRM Arthur Agrelli

Este procedimento rege o empacotamento do código deste repositório. A base técnica vem do [DeskcommCRM](https://github.com/melgarafael/DeskcommCRM); preserve licenças e atribuições. Atualizações da origem passam por PR seletivo, revisão e testes locais e no GitHub. O histórico do CHANGELOG fornece a versão inicial; os próximos incrementos seguem os fragmentos e as tags deste repositório.

## Imagens e pré-requisitos

| Serviço | Pacote | Override de produção |
| --- | --- | --- |
| app | `ghcr.io/marcelokarval/karval-crm` | `APP_IMAGE` |
| worker | `ghcr.io/marcelokarval/karval-worker` | `WORKER_IMAGE` |
| scheduler | `ghcr.io/marcelokarval/karval-scheduler` | `SCHEDULER_IMAGE` |

Antes da primeira release, o administrador deve confirmar a instalação do GitHub App de release (`RELEASE_APP_ID`, `RELEASE_APP_PRIVATE_KEY`) e provisionar os três pacotes **privados** vinculados a `marcelokarval/crm-arthuragrelli`, com acesso de escrita para Actions desse repositório. O primeiro provisionamento, se necessário, exige autorização específica. O workflow recusa pacote ausente, inacessível, público ou ligado a outro repositório. A privacidade do repositório por si só não comprova a dos pacotes. Não cole tokens em scripts, logs ou arquivos do kit.

## Primeiro provisionamento do GHCR

1. Com a conta `marcelokarval` e `read:packages`, confirme `gh api user --jq .login` e liste o inventário completo com `gh api --paginate 'user/packages?package_type=container&per_page=100' --jq '.[] | [.name, .visibility, .repository.full_name] | @tsv'`. Se a consulta falhar, houver dúvida sobre acesso ou algum pacote existente não for privado e vinculado ao CRM, pare. Para uma criação parcial, siga a reconciliação abaixo antes de qualquer novo despacho. O token do workflow sozinho pode não enxergar pacotes desvinculados.
2. **Nunca crie os pacotes pelo CRM público.** Ao criar um pacote com `GITHUB_TOKEN`, [o Actions herda a visibilidade do repositório de origem](https://docs.github.com/en/packages/managing-github-packages-using-github-actions-workflows/publishing-and-installing-a-package-with-github-actions#default-permissions-and-access-settings-for-packages-modified-through-workflows). Mesmo um envio recusado pode deixar uma versão pública sem tag. Se o trio já existe, pule a criação. Suspenda todos os outros envios: a concorrência do Actions é local a cada repositório e o registro não reserva nomes atomicamente.
3. Use exclusivamente um repositório de inicialização dedicado, privado, do titular, sem código do CRM. Confira `gh api repos/PROPRIETARIO/REPOSITORIO --jq '[.id,.owner.id,.private,.visibility,.default_branch]'`, os administradores e os acessos do Actions. Exija titular `46399382`, `true`, `private` e `main`. Copie apenas o [modelo](provisionar-ghcr.yml) para o destino `REPOSITORIO_PRIVADO/.github/workflows/provisionar-ghcr.yml`, substituindo todas as ocorrências de `__ID_PRIVADO__` pelo ID numérico conferido. Revise o arquivo e o SHA remoto antes do despacho. Preserve a origem privada durante toda a operação.
4. Após autorização específica e nova consulta nominal e paginada pelo titular, execute **Inicializar pacotes privados Karval** na `main` privada. Em `ausentes`, informe só os nomes livres, na ordem da tabela, separados por vírgulas, sem espaços. Exemplo: `karval-crm,karval-worker,karval-scheduler`. O job usa `bootstrap-<execução>-<tentativa>` e um arquivo de texto, sem checkout. O manifesto simples evita publicar atestações separadas nesta reserva. A imagem de reserva não instala o CRM.
5. Reconfirme inventário, IDs, visibilidade privada, origem privada e uma única versão com a tag de reserva para cada pacote novo: `gh api --paginate "user/packages/container/$nome/versions?per_page=100" --jq '.[] | [.id,.name,.metadata.container.tags]'`. Em caso de falha, pare e reconcilie inclusive versões sem tag. Nunca repita um envio sem novo inventário e autorização.
6. Em **Package settings**, [transfira o vínculo](https://docs.github.com/en/packages/learn-github-packages/connecting-a-repository-to-a-package#migrating-a-package-to-another-repository) de cada pacote privado para `marcelokarval/crm-arthuragrelli`. Mantenha permissões próprias, sem herdar acesso do repositório público. Em **Manage Actions access**, confira escrita para o CRM. Mantenha a aprovação obrigatória de workflows externos e revise os pedidos antes de aprovar: [forks podem ter acesso a pacotes privados](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility). Confira que o ID e a versão permaneceram iguais, a visibilidade continua privada e a leitura anônima é recusada. Remova o acesso temporário da origem de inicialização apenas quando o trio estiver completo. Se qualquer condição falhar, interrompa a entrega.

**Retomada parcial.** O titular deve conferir cada pacote criado na tentativa anterior conforme o passo 5, inclusive o ID da execução na tag. Pare diante de versão incompleta, origem desconhecida ou visibilidade divergente. Transfira os pacotes válidos conforme o passo 6. Antes de retomar, com autorização, mantenha ou conceda à origem privada acesso temporário **Read** em **Manage Actions access** para cada pacote já vinculado ao CRM. O job precisa enxergar o trio: sem leitura, um pacote existente pode responder 404 e a divergência bloqueia o envio. Nunca inclua esse nome em `ausentes`. Repita o inventário do titular e despache somente os nomes realmente livres. Ao concluir, confira a remoção da leitura temporária nos três pacotes.

O primeiro job (`inventario`) usa apenas `packages: read` para consultar cada nome indicado. Exige HTTP 404 com a mensagem `Package not found.`; qualquer outra resposta bloqueia a criação. O job com escrita reconfere o trio e repete a consulta de cada nome imediatamente antes do envio. Confira o resultado dos dois jobs: **Re-run** reutiliza o inventário anterior e é bloqueado, mesmo que o GitHub mostre a execução como concluída com jobs pulados. Após falha, faça nova consulta com a conta do titular e use **Run workflow** com a lista atualizada e autorização vigente.

## Da revisão à publicação

1. O PR e cada push na `main` executam CI, três builds e boot da imagem do app. O job que publica fica desativado. Push na `main` e criação de tag não publicam imagens.
2. Após aceite, execute `release` em `main`, opção `abrir-pr`. Confira os fragmentos, as notas e a versão calculada. Após aprovação, integre o PR de release com merge commit, preservando o autor da segunda ponta.
3. Com o merge ainda no topo da `main` e CI verde, execute `release` novamente, opção `cortar-tag`. Confira a tag `vX.Y.Z` e a release. Se só a tag tiver sido criada, repita `cortar-tag` para o mesmo SHA. O fluxo confere o commit e retoma a criação da release sem mover a tag. A tag pode existir antes das imagens. Mantenha a `main` estável até a conferência final.
4. Com aprovação de publicação para esse SHA, execute **Imagens Karval (GHCR privado)** na `main`, informe `vX.Y.Z` e marque a confirmação. O workflow confere tag, release e SHA; constrói o trio, testa o boot e publica `X.Y.Z` uma única vez. Só depois promove `stable` e confere os digests. Não há `latest`.
5. O GHCR atualiza cada pacote separadamente. Se algum envio ou promoção falhar, interrompa o rollout. Compare os três digests, mantenha os consumidores na versão anterior e reconcilie os pacotes sob autorização. A execução recusa sobrescrever uma versão existente.

## Primeira migração para Karval

Para DeskcommCRM, **Karval anterior à proteção de schema** ou versão incerta, **não execute o atualizador instalado nem peça a atualização pela tela**. O processo antigo continua rodando após o checkout. Ele pode gravar referências do upstream ou prosseguir após falha no banco. Confirme a procedência do kit instalado pelo SHA de uma release aprovada com a proteção de schema (código 4). Na dúvida, siga esta migração.

1. Obtenha autorização de migração e uma janela de manutenção. Suspenda o agendamento de atualizações no host durante toda a janela, inclusive se o kit recriar a entrada de cron. Confirme que não existe operação em andamento. Registre o SHA anterior, a origem Git, os perfis, o proxy, o nome do projeto Compose, os volumes e os digests. Guarde uma cópia protegida do `.env` e um backup restaurável do banco e das sessões ativas.
2. Na **raiz da instalação existente**, preserve o diretório e o projeto Compose. Verifique se os arquivos rastreados estão sem alterações, inclusive no índice. Preserve os arquivos operacionais locais, como `.update.lock` e `.deskcomm-site-url-avisado`. Em caso de colisão no checkout, interrompa a migração sem forçar a troca nem apagar arquivos. Confirme que `origin` aponta para `https://github.com/marcelokarval/crm-arthuragrelli.git`. Se precisar trocar a origem, preserve a anterior e faça a troca no escopo da migração aprovada. Interrompa se houver tags conflitantes ou histórico divergente. Confirme o acesso ao GHCR, os três digests da versão e a compatibilidade do schema. Revise `COMPOSE_PROFILES` e o DSN antes da troca.
3. Use a tag e o SHA completo aprovados na release Karval. O bloco abaixo seleciona o próprio kit Karval antes de executar qualquer script que altere o banco. Substitua os dois valores e execute em Bash na raiz verificada:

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
  git checkout --detach --no-overwrite-ignore "$sha"
  grep -Fxq 'IMG_NS="ghcr.io/marcelokarval"' hostgator-setup-kit/_common.sh
  grep -Fxq 'SCHEMA_FAILED_RC=4' hostgator-setup-kit/_common.sh
  bash hostgator-setup-kit/update.sh --to "$tag"
)
```

4. Em clone raso, complete a história da origem Karval antes da verificação de ancestralidade. Se uma verificação falhar, pare e reconcilie a origem, a tag e o checkout antes de repetir. Se o checkout já mudou, mantenha o cron suspenso e não execute `compose up` com os pins antigos. Após sucesso, confira no `.env` e no Compose as três referências numéricas Karval, os IDs em execução, os volumes, o domínio e a saúde. Só então retome os agendamentos autorizados.

## Operação e reversão

Deploy exige autorização separada. O repositório Git é público. Autentique o Docker em `ghcr.io` com leitura dos pacotes privados. Confira a origem do clone e os overrides existentes antes de qualquer atualização: valores explícitos prevalecem sobre os defaults `:stable`. Fixe `X.Y.Z` nos três serviços com política `missing` e valide `docker compose -f docker-compose.prod.yml config --images`. Preserve o projeto Compose, volumes e configuração do proxy. Com Traefik, inclua também `-f docker-compose.traefik.yml` em todas as operações. O override `docker-compose.build.yml` é exclusivo para builds locais `:local`.

Guarde o SHA, os digests anteriores e um backup restaurável antes de alterar a instalação. Confira versão, saúde dos três serviços e domínio após implantação. Em falha, suspenda a atualização e recoloque o conjunto anterior somente se o schema continuar compatível; se necessário, restaure o backup em procedimento autorizado. Nunca remova os volumes para reverter uma versão.

O Sentry fica desligado quando o DSN está ausente, vazio ou em `off`. Confira o destino antes de reutilizar um `.env`. O monitor de saúde consulta o WAHA interno somente com `COMPOSE_PROFILES` incluindo `waha`; sem o perfil, ele informa integração não configurada (`degraded`).

O kit VPS mantém a arquitetura de origem. Para desenvolvimento use [PGlite](../agrelli/plataforma/README.md). WAHA e WaCalls ficam fora dos perfis padrão; ativação de canais, migração e operação dos agentes OpenCode seguem decisões próprias no [SDD](../agrelli/infraestrutura/SDD.md).

O instalador aceita um pin numérico explícito ou resolve `stable` para a maior tag final com as três imagens acessíveis. Em ambos os casos, confere os manifestos e seleciona a tag Git correspondente antes do schema. Use um clone dedicado e limpo. O agente suspende o anúncio enquanto o trio estiver incompleto. A atualização baixa o trio e as dependências ativas pelo Compose da versão de destino antes do checkout do atualizador e só confirma a versão quando os IDs dos três contêineres em execução correspondem às imagens da versão. Se o perfil WAHA estiver ativo, confira no backup o snapshot do volume montado em `/app/.sessions`.

O atualizador interrompe a operação se o download ou o backup falhar. Corrija a causa e repita com a mesma versão aprovada. Mantenha o backup habilitado durante a migração.

O agente lê versão e revisão dos labels OCI do app em execução. Sem confirmação ou com divergência do checkout, suspende o anúncio de versões e a correção de referências ausentes. Confira os três serviços antes de retomar. Se a origem for um SHA sem tag, consulte os registros da implantação e os digests. Nunca use `update.sh --force` sem alvo: ele pode selecionar a versão que falhou.

Com WAHA ativo, confira o par `db-<id>.sql.gz` e `waha-<id>.tgz`. Cada arquivo fica disponível somente após a respectiva exportação. Se o snapshot falhar, o dump SQL pode existir sozinho e a atualização para. Preserve o último par completo.

**Atualização concorrente:** o agente e o terminal usam `flock` sobre `.update.lock` na raiz da instalação. O agente aguarda o próximo ciclo se o arquivo estiver bloqueado. Uma tentativa manual concorrente é recusada com código 3. Preserve o arquivo, inclusive quando estiver vazio. Se a recusa persistir, confira os processos, as permissões e a disponibilidade de `flock` no host.

**Erro de schema (código 4):** o código pode já ter sido trocado. Se `supabase/baseline.sql` estiver ausente ou vazio, se as extensões falharem ou se o PostgreSQL interromper a aplicação do SQL, o atualizador mantém as referências das imagens e o agente não reinicia os serviços. Suspenda o agente e as atualizações agendadas. Confira o SHA, o arquivo de schema, a conexão administrativa e o backup anterior. Comandos SQL anteriores ao erro podem ter sido aplicados. Verifique os dados e a compatibilidade antes de retomar ou voltar a versão. Não use `--force` para corrigir o banco.

**Retomada após falha ou interrupção:** antes do SQL, o kit cria o diretório vazio `.karval-schema-pendente` na raiz da instalação. Enquanto ele existir, o agente suspende ofertas e preenchimento de pins, e o atualizador bloqueia novas tentativas, inclusive na mesma tag. O código 4 também pode indicar uma operação em curso, antes de qualquer mudança na nova tentativa. Confira o terminal ou os detalhes técnicos da tentativa original: o kit informa a etapa, o código de saída e, quando o PostgreSQL fornece, a linha do baseline e o SQLSTATE. O conteúdo das consultas e os dados da conexão ficam fora do diagnóstico.

1. Mantenha o agente suspenso e a janela de manutenção aberta. Confirme que nenhum atualizador, cliente ou comando SQL da tentativa anterior continua em execução. Preserve o backup anterior à falha, mesmo que uma nova tentativa gere outro dump. Identifique o que foi aplicado e corrija a causa. Se a reaplicação não for segura, mantenha a guarda e avalie a [restauração isolada](#restaurar-o-banco) ou uma correção específica do banco.
2. Depois de reconciliar o banco, o backup e as imagens e obter autorização de retomada, execute `rmdir -- .karval-schema-pendente` na raiz verificada se a guarda persistir. Pare se o diretório não estiver vazio ou a remoção falhar.
3. **Se for necessário reaplicar o SQL na mesma tag**, confirme a segurança da reaplicação, o SHA aprovado e os três digests. Substitua `vX.Y.Z` pela tag exata e execute `bash hostgator-setup-kit/update.sh --to vX.Y.Z --force`. Aqui `--force` permite executar de novo os passos da mesma versão. A opção não corrige a causa da falha. Sem ela, quando checkout, pins e contêineres já coincidem, a mensagem “Nada a atualizar” e o código 0 indicam que o script pulou o SQL. Para uma reversão, confira também a compatibilidade do kit anterior antes da troca.
4. Se houve reaplicação, exija a confirmação “banco atualizado”, o sucesso do comando completo e a ausência da guarda. Confira no banco as alterações esperadas e a integridade dos dados. Valide os três serviços e o domínio antes de reativar o agente. Em caso de dúvida ou nova falha, mantenha as atualizações suspensas.

A fonte Inter vem de `@fontsource-variable/inter` fixada no lockfile, com a licença original em `public/inter-OFL.txt`. Ao trocar a versão, confira a licença e os intervalos Unicode do CSS. Outras famílias ainda usam `next/font/google` no build.

## Restaurar o banco

1. Preserve a instalação e o banco de origem. Use uma cópia isolada do kit e um destino vazio, com papéis e extensões compatíveis. Confira a conexão de schema efetiva (`SUPABASE_DB_ADMIN_URL`, ou `SUPABASE_DB_URL` na ausência dela) sem expor a senha. O endereço público da aplicação pode apontar para outro destino.
2. Use somente o dump confiável gerado pelo `backup.sh`. O diretório de backups precisa aceitar links físicos. Cada dump novo tem um sufixo próprio, inclusive quando dois backups começam no mesmo segundo. Reserve em `TMPDIR` espaço privado para o SQL descompactado. Substitua o exemplo pelo nome exato do arquivo: `bash hostgator-setup-kit/restore.sh backups/db-20261228-030000-aB3xY7.sql.gz`. Confirme com `RESTAURAR`. O kit verifica o gzip e os marcadores do dump e executa o SQL em uma transação. Em caso de erro, mantenha a conexão original e investigue antes de repetir em destino limpo.
3. Compare os dados por organização e valide a aplicação sob as permissões esperadas. O dump usa `--no-owner --no-privileges`: reconcilie donos, concessões e políticas de acesso antes de liberar o destino. Sessões WAHA e arquivos externos têm recuperação separada. A troca de conexão requer autorização e validação de compatibilidade do trio anterior.

Na CI, `PG_MAJOR=15 bash scripts/test-update-com-dados.sh` e a variante com `17` exercitam o kit com PostgreSQL descartável, extensões e dados sintéticos. A prova cobre a recuperação lógica de oito tabelas e falhas de exportação, gzip e SQL. A restauração em Supabase gerenciado, o retorno das imagens e a retomada dos canais exigem ensaios próprios.
