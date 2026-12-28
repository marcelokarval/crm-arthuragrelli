# Distribuição privada Karval · CRM Arthur Agrelli

Este procedimento rege o empacotamento do código deste repositório. A base técnica vem do [DeskcommCRM](https://github.com/melgarafael/DeskcommCRM); preserve licenças e atribuições. Atualizações da origem passam por PR seletivo, revisão e testes locais e no GitHub. O histórico do CHANGELOG fornece a versão inicial; os próximos incrementos seguem os fragmentos e as tags deste repositório.

## Imagens e pré-requisitos

| Serviço | Pacote | Override de produção |
| --- | --- | --- |
| app | `ghcr.io/marcelokarval/karval-crm` | `APP_IMAGE` |
| worker | `ghcr.io/marcelokarval/karval-worker` | `WORKER_IMAGE` |
| scheduler | `ghcr.io/marcelokarval/karval-scheduler` | `SCHEDULER_IMAGE` |

Antes da primeira release, o administrador deve confirmar a instalação do GitHub App de release (`RELEASE_APP_ID`, `RELEASE_APP_PRIVATE_KEY`) e provisionar os três pacotes **privados** vinculados a `marcelokarval/crm-arthuragrelli`, com acesso de escrita para Actions desse repositório. O primeiro provisionamento, se necessário, exige autorização específica. O workflow recusa pacote ausente, inacessível, público ou ligado a outro repositório. A privacidade do repositório por si só não comprova a dos pacotes. Não cole tokens em scripts, logs ou arquivos do kit.

## Da revisão à publicação

1. O PR e cada push na `main` executam CI, três builds e boot da imagem do app. O job que publica fica desativado. Push na `main` e criação de tag não publicam imagens.
2. Após aceite, execute `release` em `main`, opção `abrir-pr`. Confira os fragmentos, as notas e a versão calculada. Após aprovação, integre o PR de release com merge commit, preservando o autor da segunda ponta.
3. Com o merge ainda no topo da `main` e CI verde, execute `release` novamente, opção `cortar-tag`. Confira a tag `vX.Y.Z` e a release. Se só a tag tiver sido criada, repita `cortar-tag` para o mesmo SHA. O fluxo confere o commit e retoma a criação da release sem mover a tag. A tag pode existir antes das imagens. Mantenha a `main` estável até a conferência final.
4. Com aprovação de publicação para esse SHA, execute **Imagens Karval (GHCR privado)** na `main`, informe `vX.Y.Z` e marque a confirmação. O workflow confere tag, release e SHA; constrói o trio, testa o boot e publica `X.Y.Z` uma única vez. Só depois promove `stable` e confere os digests. Não há `latest`.
5. O GHCR atualiza cada pacote separadamente. Se algum envio ou promoção falhar, interrompa o rollout. Compare os três digests, mantenha os consumidores na versão anterior e reconcilie os pacotes sob autorização. A execução recusa sobrescrever uma versão existente.

## Operação e reversão

Deploy exige autorização separada. Acesse o Git privado e autentique o Docker em `ghcr.io` com leitura de pacotes. Confira a origem do clone e os overrides existentes antes de qualquer atualização: valores explícitos prevalecem sobre os defaults `:stable`. Fixe `X.Y.Z` nos três serviços com política `missing` e valide `docker compose -f docker-compose.prod.yml config --images`. Preserve o projeto Compose, volumes e configuração do proxy. Com Traefik, inclua também `-f docker-compose.traefik.yml` em todas as operações. O override `docker-compose.build.yml` é exclusivo para builds locais `:local`.

Guarde o SHA, os digests anteriores e um backup restaurável antes de alterar a instalação. Confira versão, saúde dos três serviços e domínio após implantação. Em falha, suspenda a atualização e recoloque o conjunto anterior somente se o schema continuar compatível; se necessário, restaure o backup em procedimento autorizado. Nunca remova os volumes para reverter uma versão.

O Sentry fica desligado quando o DSN está ausente, vazio ou em `off`. Confira o destino antes de reutilizar um `.env`. O monitor de saúde consulta o WAHA interno somente com `COMPOSE_PROFILES` incluindo `waha`; sem o perfil, ele informa integração não configurada (`degraded`).

O kit VPS mantém a arquitetura de origem. Para desenvolvimento use [PGlite](../agrelli/plataforma/README.md). WAHA e WaCalls ficam fora dos perfis padrão; ativação de canais, migração e operação dos agentes OpenCode seguem decisões próprias no [SDD](../agrelli/infraestrutura/SDD.md).

O instalador resolve `stable` para uma versão numérica, confere os manifestos e seleciona a tag Git correspondente antes do schema. Use um clone dedicado e limpo. O agente suspende o anúncio enquanto o trio estiver incompleto. A atualização baixa as três imagens antes do checkout e só confirma a versão quando os IDs dos três contêineres em execução correspondem às imagens da versão. Se o perfil WAHA estiver ativo, confira no backup o snapshot do volume montado em `/app/.sessions`.

A fonte Inter vem de `@fontsource-variable/inter` fixada no lockfile, com a licença original em `public/inter-OFL.txt`. Ao trocar a versão, confira a licença e os intervalos Unicode do CSS. Outras famílias ainda usam `next/font/google` no build.
