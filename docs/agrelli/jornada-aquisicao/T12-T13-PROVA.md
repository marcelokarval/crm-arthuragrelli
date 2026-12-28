# T12/T13 — preparação operacional sintética

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Packet mistura schema, tenant, fixture, grant, browser e IA; decompor efeitos e autorizações. Contratos delimitados: [J020](tasks/TASK-J020.md), [J021](tasks/TASK-J021.md), [J022](tasks/TASK-J022.md), [J023](tasks/TASK-J023.md), [J024](tasks/TASK-J024.md), [J025](tasks/TASK-J025.md), [J026](tasks/TASK-J026.md), [J027](tasks/TASK-J027.md), [J028](tasks/TASK-J028.md), [J047](tasks/TASK-J047.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


## Prova PG15 do adapter — candidato à revisão independente

Execução autorizada após D2 liberar MEDIDOS, em 2026-10-02. Novo invariant: tests/invariants/agrelli-journey-operational-fixture.test.ts. Resultado: 8/8, exit 0; testes 1,88s e runner 4,63s após setup. INSTALL e UPDATE do baseline passaram com ON_ERROR_STOP=1. ESLint do invariant exit 0; TypeScript createProgram root invariant/imports, types node, noEmit:true/incremental:false diagnostics=0; whitespace limpo. Nenhum core/helper/adapter/migration foi alterado.

Comando exato: TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-operational-fixture.test.ts --reporter=verbose; login:false, exec yield_time_ms=1000. Imagem PG15 já em cache sha256:f115a941954a11bc65040aa0295a4b1849c5ff553df0bb5c7be5e01c6271338a, sem install/pull. Container próprio final deskcomm-test-db-3066731, porta 127.0.0.1:33048; único volume anônimo 09bebb3cb2e7d0037ff107f0dbb87653add0471f4c340a177a078c206d59e369 montado RW em /var/lib/postgresql/data. Trap oficial removeu container com volume. Inspeções posteriores confirmaram ausência de ambos; sem remoção global ou acesso ao Supabase ativo.

O teste verifica PG major15. AuthAdmin sintético insere/lê auth.users stub do harness; REST sintético lê public.organizations por SQL. NÃO são GoTrue, SupabaseHTTP, sessão humana ou provider reais. SQL de produção do adapter/ingest/repository/T06 executa no PG real. Owner de provisionamento é postgres do harness; worker é assumido nas transações contratadas. Bootstrap e grant/login efetivo de runtime permanecem pendentes.

Casos: dry-run/recusa sem aquisição/Auth; tenant novo completo com duas definições/versões, três page sources, dois artefatos, dois episódios e um alcance, read_run/evidence keyset/episode_facts; slug duplicado sem reuso; CHECK de route_reference faz rollback completo do catálogo; FK inválida faz rollback da configuração preservando catálogo; ACL recusa anon/authenticated/service_role, acesso worker a tabelas/INSERT/purge e confirma owner/RLS FORCE; downgrade agent→viewer real recusa readback antes FP; tenant diferente não lê run e revogação real é reconsultada antes conexão T06. Faults modificam parâmetros somente no wrapper do teste e delegam ao PG, sem SQL response mocks, bypass de constraint ou fabricação de taxa. Coverage ausente não vira prova negativa.

Corrida final R3: 76 dependências foram medidas antes/depois, sem divergência. R1 passou 8/8, mas autoauditoria detectou que o fault de configuração podia atingir CHECK antes de FK; corrigido somente no invariant para consistência JSON/coluna e asserções SQLSTATE23514/23503. R2 passou 8/8, porém o snapshot inicial foi capturado antes do formatter terminar; somente o hash do novo invariant divergiu, sem alteração core. R3 repetiu a prova sem edição/formatação concorrente e é o freeze válido. Resíduos R1 container3029352/volume bb7098797b48c25191ef5fc96b3f9e1137dfab4ea5bd45a1c84eafc444d9e563 e R2 container3055746/volume 5f81e72efea22e2b335afb9830df7c47a003b87f4f888c2098c17535ad2bfc65 também foram removidos pelo trap e conferidos individualmente ausentes. Nenhum erro de core foi corrigido nesta preparação. Manifesto lista SHA256 por path CRM; inclui baseline/MANIFEST, migrations0245–0249, harness/config/setup, scripts e módulos/testes TS das famílias analytics/FP360. Não equivale a banco ativo, escala, Auth/REST vivos ou navegador. Revisão independente/root decidirão aceite.

| Dependência | SHA256 antes = depois |
|---|---|
| lib/agrelli/fingerprint/360/artifact.test.ts | 644fb0bf99f51fd82047f196fbf8375357c2ab19f619d51bc579344e0792d1c9 |
| lib/agrelli/fingerprint/360/artifact.ts | f65c10ccd85b64b9e3ede42b9fdd4ebf894358b2a94aa4976610cdb3f41ca5ce |
| lib/agrelli/fingerprint/360/catalog.ts | 022ae25f5c067dde3fa8be47c96ec368ad6cb5bd36d75ced8aaaf27648ca9212 |
| lib/agrelli/fingerprint/360/extract.test.ts | bb8d5c7253c292202b7588eb614b17be3d122cbed4c85d0544ab48e8caf4a125 |
| lib/agrelli/fingerprint/360/extract.ts | 2ae6137ab9af5f187272dbac7250f424e4dd086f7100ebee9e8f3781d6f735f1 |
| lib/agrelli/fingerprint/360/ingest.test.ts | d8e8229f5afb9f7265fb372e6dc51413a0478823c5e0b7f87630af806e3bcb80 |
| lib/agrelli/fingerprint/360/ingest.ts | a6e5eacafc669df5897f3f2cb438b825d147978612b5f1a8190cd5d1da9f7cd8 |
| lib/agrelli/fingerprint/360/postgres.ts | 6f6e5a95f1e5d409688109df98dbcbcc72000112a909e995d4415af1dfe4885e |
| lib/agrelli/fingerprint/360/report.test.ts | d425c9efc4b8b24f0f339205304baa6a154de56f86a912630fcbdb38b98b7b19 |
| lib/agrelli/fingerprint/360/report.ts | 4664c580afc5eea59026fd5c460f6baab7cadfc8d7049c802d90be04557f95ba |
| lib/agrelli/fingerprint/360/types.ts | a6b621695b7111b781ab9e06f015f23709d1b402589a98280e30435889198eb1 |
| lib/agrelli/journey/analytics/aggregation-query.test.ts | 4c695f3a67e47b84da6a94e3df5e7dc3c96755bbacc4d6ef2adff26eb81da881 |
| lib/agrelli/journey/analytics/aggregation-query.ts | ff8fae48a5b9a767e3b0b249c23ff471a2cf576cf9eb04a99650821780b40519 |
| lib/agrelli/journey/analytics/auth-adapters.test.ts | e279b98516dc366e33a2041cdd7a0d39d7cfa8d518bca3fc54158732388738f1 |
| lib/agrelli/journey/analytics/auth-adapters.ts | 2a8b25c8912655bf183f6f3cc107cefda225ba2c140b8b38b60f9d581975c734 |
| lib/agrelli/journey/analytics/configuration-catalog-contract.ts | 6370728a14c4953d4c4106a40b315e185c9e33bb4e955c49d108ab99e74d59b3 |
| lib/agrelli/journey/analytics/configuration-catalog.test.ts | 5f5be15b0e91f3e351bc9a50cfa8c23f0106bde956b429d3e2c9c727aa488d7c |
| lib/agrelli/journey/analytics/configuration-catalog.ts | b085fc815ef8bd32483e42f3e037a8a02c2e32e8d31a42a77d69395931e391e5 |
| lib/agrelli/journey/analytics/configuration-contract.ts | 30132d947043f4c61dd65fdec0cad51197b176eb61709774a0ecf4c3fd3ddfc2 |
| lib/agrelli/journey/analytics/configuration.test.ts | 1fd1d0fe732565f05e66cb312d86688678fad50233245c4540b3a1bff9efba3d |
| lib/agrelli/journey/analytics/configuration.ts | 4f603e147c97beb4cde7263b63da655dd5c6aca341afa7c5ec956968818a3f23 |
| lib/agrelli/journey/analytics/contract.test.ts | 542ef1121d71f35424056e133cd680158279c67934a543195930fc7c6817e749 |
| lib/agrelli/journey/analytics/contract.ts | 5c0f41a4ab245781f8471cb739e41ebae329dc03d27be108fb6923e0d20ba184 |
| lib/agrelli/journey/analytics/cursor-store.test.ts | c2a3570bcd0395458d09857c0a4a45d754dd27e73a009bae9bec6a3826f55bdf |
| lib/agrelli/journey/analytics/cursor-store.ts | dc7031bdba65a947d8a76100bcdbd5da380864e9babcdcbe193cdb6297b1cc58 |
| lib/agrelli/journey/analytics/episodes-query.ts | 0ea854f1c3ed704143bfd6e1cf8bddd4ed7ecaf20a2bd94b61fbefa106f17533 |
| lib/agrelli/journey/analytics/episodes.test.ts | bb0c4c3c44936162c9a6ad337aef475698c19024f3af9b0a9e9569c7820918f8 |
| lib/agrelli/journey/analytics/episodes.ts | 5fdd02b033eb0a5fa559200546d9e85f76ab3853ade78a82306ed917345a18a7 |
| lib/agrelli/journey/analytics/evidence-query.test.ts | 9f7c6d8f0ad5afcc970a0506e36b5ac737138dc126a749d897c5f37b4fc4ab18 |
| lib/agrelli/journey/analytics/evidence-query.ts | fde6c9182138432178437f137931e63f2c61ee06d80dfa768be10d83cf18c836 |
| lib/agrelli/journey/analytics/evidence-store.test.ts | b64518a0e599e6f9ecc30756f4da78c1c7a5bf659948cc50b5b02ea0784ced12 |
| lib/agrelli/journey/analytics/evidence-store.ts | 56164a6faabfc1070b4954ed43754a53a476a880a53cff66b29c51c3417e650d |
| lib/agrelli/journey/analytics/fact-set-store.ts | dedaa6e149f5a359fd942ed7dee5087cbc3283071a036a032b3edf40aee0b935 |
| lib/agrelli/journey/analytics/filters.test.ts | 86d85244e0e9ed615275ba2b475bd653c89fcd5bad18b6e1d0fbf76c9b08da75 |
| lib/agrelli/journey/analytics/filters.ts | 5bb450bb0c3508dac9144adf52a97ac784a77392ad5e1463dc65d7e2a2ee51a8 |
| lib/agrelli/journey/analytics/golden-fixture.test.ts | a9d13e2a4f405cd7e2ba24247a5f945a58eb9770629bd05739b3affae33c9043 |
| lib/agrelli/journey/analytics/golden-fixture.ts | da90e241f82234ddb776c5b0dd05d1dbbdd41bce442e6e6c6986946f3e46544b |
| lib/agrelli/journey/analytics/investigator-contract.test.ts | 9d30bf84b803f80ae65876705994b9501c93de674f66c786c72f7e05c4de5064 |
| lib/agrelli/journey/analytics/investigator-contract.ts | 77af7e18c7495a3e0e39a8504f5772a1d76f60c9a7882c76885b6eb1bf1a983e |
| lib/agrelli/journey/analytics/outcomes-query.ts | 74b13c05c7b582b523d2dd566a60e9735eac8a45dd8b4ffae79fd7ac4cdddb55 |
| lib/agrelli/journey/analytics/outcomes.test.ts | 4b13c106bee10352bca1f0749bc9732db315e919e126050ce3a8ed85b7ee4bef |
| lib/agrelli/journey/analytics/outcomes.ts | 955d6e0a37c9c51c02b5d5882165757d860f46ed2259e9403d3910ba3e3d9b2c |
| lib/agrelli/journey/analytics/policy.test.ts | bf41ef2a75cfac3320137175cd0612d19ebc2baed68a6503e4fc230a59af36cf |
| lib/agrelli/journey/analytics/policy.ts | fc8d1292b17ecfecb3d47f7d3c96e0bbb11eed17228274d2fbba4aa8086dbccd |
| lib/agrelli/journey/analytics/presentation.test.ts | 4065b898a9267e06fb2e4e4f7351dd9a5fcd79edceb5abf5b08cedabe0756ff6 |
| lib/agrelli/journey/analytics/presentation.ts | e4c575d4ec4186a12723fcc67ff46e1c032e479618f57064c60e5ebcb2018577 |
| lib/agrelli/journey/analytics/run-store.test.ts | 3bdbda77143948d19576da9065c6d324b511050ad37e40e7e6675895327ec7d5 |
| lib/agrelli/journey/analytics/run-store.ts | b03b11834d3a10038238595dc7435e794833f631fb0e038b24fd6e0ab6aafc11 |
| lib/agrelli/journey/analytics/source.test.ts | e799520b77c294e13988c53c24e387fc2563fe3debe31d9aac5c9f48b77fdf5d |
| lib/agrelli/journey/analytics/source.ts | be09c17e42e03d8088abb09a1b5b5cdd320773bc192922e98d05628248e2a9c2 |
| lib/agrelli/journey/analytics/standard-questions-contract.ts | dc1f93fe23779a6472daa3766415274e0af8dffcb98a8189f7d39d7e3a94e138 |
| lib/agrelli/journey/analytics/standard-questions-transport-contract.ts | a5a82428220d6e132643c6e878dafea77dd64642a39eb10b8f991509712fdf9a |
| lib/agrelli/journey/analytics/standard-questions-transport.test.ts | 261d06e6af44e25e0de3b21ccbe9f236d77f62c998dbfad6fef232c5bda2914f |
| lib/agrelli/journey/analytics/standard-questions-transport.ts | a7aa206c0bf6b1228aedb173bcf1d0c8070919bdb90ae8f16bc4aae507a2a4cd |
| lib/agrelli/journey/analytics/standard-questions.test.ts | 5b1ef1881050db6c2ca233b017e5fcbafb12deca1c4c75212271abb62f285a68 |
| lib/agrelli/journey/analytics/standard-questions.ts | 5977392ed9910ee7771252c01839fec4fb5450d38873729251581259ed3e5628 |
| lib/agrelli/journey/analytics/storage-query.ts | 77be9f9fd378da5d14826df8bbe6ddaba665243f6879257fc9c1445d206b30fa |
| lib/agrelli/journey/analytics/time.test.ts | f5f601edc1e8e536fb08d9807328b317f4f0bb102d6ca0421b6cdd6cc282d510 |
| lib/agrelli/journey/analytics/time.ts | 2835f06ec6963e19b7a0cfc46b3bbc64a0f04a7be010843ee036b1d24f4281d0 |
| lib/agrelli/journey/analytics/transaction.test.ts | 9b84d947c5072c6ce60339f8410028d24de576b43b406ab2d867aed742debf79 |
| lib/agrelli/journey/analytics/transaction.ts | 91135a47d7e6a2bcf81235bd69909fb38a591185a5f4a79288eddd8c51bef9f5 |
| lib/agrelli/journey/analytics/transport.test.ts | 2c3718fd6084400293c83b5783bee484f4fcbe037e0685320513f8b575130d88 |
| lib/agrelli/journey/analytics/transport.ts | 7b95ff5e9264aff47f706a2dbf2ac0420b6cdde183966feed6b3a3cdb174c4fb |
| scripts/agrelli-journey-browser-fixture.ts | 8c5a5a8254d53e4196186befc0886a3c044752709e5e6ebc1f95e0d5a6562177 |
| scripts/agrelli-journey-operational-adapter.ts | c5073c5bc9c7363d2c41d59342bb676dea0539e8ed0a690dd1c53fdd86e4a168 |
| scripts/test-db.sh | cef916649d1b80bcdc57a6f1d88e201bdce99082ce6ec2f5f51ac0683f2c7532 |
| supabase/baseline.sql | 1a07f32d4bbab77eb4c16e4613dae13eef478d271e48b911d5be1c390cfbf2ad |
| supabase/migrations/20261002120000_0245_agrelli_fingerprint_360.sql | 7dbeaa4893a3f7e7fd8a2489c7beda2f16f730fe4e403e2710175189dbc44883 |
| supabase/migrations/20261002200000_0246_agrelli_journey_source_facts.sql | e35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8 |
| supabase/migrations/20261002210000_0247_agrelli_journey_retained_runs.sql | ddc4c61a29ca08966f8693028dfdd10f87bbbfd9d3bb6cdacdd01c8388b968bb |
| supabase/migrations/20261002220000_0248_agrelli_journey_configuration_catalog.sql | de25e700cf502a8435627f3735f43821dad0fffd17d1d0eef54aa4ef66b04e8e |
| supabase/migrations/20261002230000_0249_agrelli_analytics_conversations.sql | d8610d4b3e011cf197b1e23de483a353387b1951d5eb2c521d5a30befbd2cbf0 |
| supabase/migrations/MANIFEST.md | a37f4021ba6195cc0b7dbf9412f18fb5b95dcda51b3c20767c7089eef0d18284 |
| tests/db/banco-limpo-por-arquivo.ts | 1bbd153db80f4710854a89a5a426185731beb12d02e5d18bf13d69fe2c787589 |
| tests/invariants/agrelli-journey-operational-fixture.test.ts | 8266025c0b26c650fedd132455b2ad7c9fdc92de0461bc4ec6118f75f7dc7eb8 |
| vitest.db.config.ts | 8e2ac38b5908758e6e1085fe3e76f9262ae939d340aa946e6a5d55675ee02eac |


Estado: biblioteca preparada para revisão independente; nenhum apply, banco, navegador, provider ou serviço executado por esta fatia. Este packet complementa o TASKS único e não constitui autorização operacional.

## Arquivos preparados e fronteira

`scripts/agrelli-journey-browser-fixture.ts` exporta `runJourneyBrowserFixture(options,deps)`. Sem entrypoint CLI, leitura de env, criação de client/pool, fetch, instalação, refresh de projeção global, cleanup, provider ou Playwright. O teste unitário usa somente adapters/PG mockados; o extrator e a publicação FP360 são código real.

`parameters` é obrigatório e estrito: window_ms=60000, run_ttl_ms=3600000, cursor_ttl_ms=60000. São parâmetros desta fixture sintética, não defaults comerciais. `--apply` deve aparecer literalmente no argv fornecido; sua ausência, inclusive `--apply=false`, retorna dry_run sem invocar adapters, autorização ou SQL. Dry-run gera IDs planejados novos e contagens; não reserva IDs nem prova disponibilidade.

Antes da aplicação, authorizeApply confiável precisa confirmar autorização e retenção parcial e fornecer identidade de ambiente isolado, origens app/Auth locais e identidade PG host/port/database. A biblioteca confronta essa identidade com connectionParameters do client injetado e recusa divergências, origem remota, URL com credenciais e recibo ausente. Loopback não prova isolamento: o adapter é responsável pelo readback real e pelo vínculo app/Auth/PG no mesmo ambiente autorizado. Nenhum recibo vindo do browser/modelo é autoridade.

O delta abaixo prepara implementações injetáveis dos adapters operacionais; o bootstrap ainda não foi preparado: Auth Admin, provisioning.createOrganization/createMembership/createConnection/createCatalog/createConfiguration/verifyProvisioned e authorizeApply devem ser código servidor revisado. O helper não inventa RPC pública de provisionamento nem amplia grants de worker. createOrganization deve somente inserir o ID/slug novo e falhar em colisão, sem upsert/reuso. verifyProvisioned deve conferir organização, membership único agent, conexão e catálogo/configuração exatos. A confirmação booleana do mock não prova readback real.

## Efeitos exatos propostos

Após validação de opções/ambiente e adapters:

1. Organização nova com slug journey-browser-{fixtureId}, identidade visual/texto sintéticos, timezone America/Bahia, locale pt-BR e onboarded_at do relógio fornecido.
2. User Auth novo com e-mail sintético example.invalid, email_confirm=true, senha fornecida somente em memória e full_name sintético. Nenhum envio de e-mail solicitado. Membership único agent aceito na organização nova.
3. Conexão provider sintética criada pelo adapter confiável, com namespace da fixture e versão HMAC journey.browser-fixture.hmac.v1.
4. Catálogo privado: um site, um binding com domínio de relógio sintético explícito, duas definições e duas versões de página (/aplicacao-vsl-v2 e /aplicacao-form-v2). valid_from/analytic_origin são dez minutos antes do relógio fornecido; recorded_at deve ser atribuído pelo banco, sem backdating de conhecimento. Referências de rota usam fingerprint360Reference real com domínio arrival_route, organização/conexão/chave efêmera.
5. Configuração imutável validada por journeyConfigurationSchema: entrada única, destino único, política/versionamento explícitos, labels sintéticos, catálogo Investigator proprietário, retenção fornecida, known_history_gaps vazio. Nenhum ledger de coverage é criado ou alegado.
6. Readback confiável do provisionamento antes da ingestão.
7. Dois eventos v4 de identidades técnicas distintas, via ingestFingerprint360 + PostgresFingerprint360Repository reais. Primeiro: entrada cinco minutos antes de now e destino 15 segundos depois. Segundo: entrada um segundo após a primeira entrada. Total: duas identidades, duas entradas, um destino, três page sources ligados ao binding. Cada receive/publicação usa transações existentes do repository; nenhum refresh global.

As chaves de referência/encriptação são aleatórias, efêmeras e ficam em memória. Persistem somente artefatos sintéticos encriptados, referências e fatos pelo contrato FP360. A biblioteca não devolve corpo, e-mail, senha, chaves ou credenciais. O receipt devolve IDs próprios, contagens planejadas e etapas attempted/completed; completed indica retorno do adapter/ação, não prova de runtime integrada. Falha saneada JourneyFixtureFailure inclui stage/receipt parcial, sem cause/mensagem SQL/provider. Uma etapa falha pode ter escrito estado antes de rejeitar; user Auth sem ID retornado deve ser reconciliado pelo slug derivado da fixture em canal operacional autorizado.

Nenhum retry, DELETE, TRUNCATE, bypass de trigger ou alteração de fonte/configuração existente. O client dedicado e sua conexão/release continuam responsabilidade do chamador; repository possui BEGIN/COMMIT/ROLLBACK individuais e não libera o client.

## Retenção, autorização T13 e cleanup

A aplicação pode deixar organização, user/membership, conexão, catálogo/configuração e artefatos/fontes sintéticas inclusive em falha parcial/pending. Esta retenção exige autorização humana específica e identificação pelo receipt/fixtureId. A biblioteca não remove nada automaticamente.

T0246 e configuração T0247 são imutáveis e possuem FKs RESTRICT. purge_retained_v1 existente é owner-only, global e limitado a dados expirados; não representa cleanup tenant completo nem deve ser chamado para facilitar esta prova. Não criar outro Supabase/runtime, expurgo novo ou desabilitar constraints. Exclusão posterior de user/membership ou retenção deles deve integrar a autorização específica, considerando B0249 final. Fechar contexto browser e descartar segredos em memória pertence ao futuro executor.

Pedido operacional futuro deve nomear: alvo app/Auth/PG com readback atual, migrations exatas 20261002200000_0246/20261002210000_0247/20261002220000_0248 e B0249 somente após aceite; hashes/ordem e preservação prévia; eventual grant SET ROLE agrelli_worker ao login efetivo existente; schemas/grants disponíveis ao adapter owner; parâmetros e contagens acima; estado que ficará retido; destino e retenção de evidências. Aplicar baseline completo/reset ou migration no banco ativo não está autorizado por este packet.

## Prova browser futura

Não há executor Playwright persistente nesta entrega. Conforme playwright-patterns, primeiro descobrir fluxo real por browser interativo autorizado; depois registrar locators/cenários e preparar regressão conhecida. A página depende da integração T08; conversa/provider permanece gate separado. Nenhum servidor deve ser iniciado por conveniência: conferir processo/porta/gerenciador do runtime existente antes da operação.

Não executar tests/e2e/agrelli-local-proof.mjs: tenant antigo, pnpm dlx e viewer. Não importar playwright.config.ts: lê env e inicia app. Não usar helper auth E2E que lê .env.local/Mailpit. Nenhuma leitura de env/PII ou credencial persistida por conveniência.

Prova proposta: login UI com agente sintético, navegação sidebar, catálogo/configuração, execute, números integrais cockpit/canvas, evidência paginada e episode_facts, filtro/limpeza/reexecução, recusa/reautorização e expiração sem ressuscitar resultado; PT/ES, temas, teclado/overflow e medidas DOM. Dois episódios/um alcance são expectativa sintética a verificar, não resultado já medido. Sem coverage comprovada não impor taxa madura ou inferir negativo definitivo.

Destino visual reconciliado com identidade: /home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/11-fidelidade/t12-jornada-*. Capturar região Jornada sem conta/header/login/PII. Sem storageState, HAR, cookies, tokens, corpos ou headers de rede em arquivos. Capturas/traces precisam de escopo e sanitização explícitos; trace integral da autenticação não é seguro por padrão. Atualizar docs/testing/user-journey-map.md somente após a prova real e release respectivo. Não criar docs/ux nem outro plano.

## Verificação desta preparação

Comandos na raiz CRM, login:false:

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run scripts/agrelli-journey-browser-fixture.test.ts scripts/agrelli-fingerprint-360-browser-fixture.test.ts
pnpm exec eslint scripts/agrelli-journey-browser-fixture.ts scripts/agrelli-journey-browser-fixture.test.ts
```

TypeScript createProgram com tsconfig.typecheck.json, roots dos dois arquivos, noEmit:true/incremental:false, imports transitivos e types incluindo node materializado. A primeira tentativa sem types node apresentou 20 erros de globais Node nos scripts/imports; a execução corrigida não altera tsconfig nem instala dependências. Resultado final: 12/12 testes em dois arquivos (8 do fixture novo), ESLint exit 0, TypeScript diagnostics=0, whitespace limpo. Resultados/hashes finais enviados ao root; aceitação depende de recheck independente. Unitários não provam SQL, ACL, ambiente isolado, readback de adapters ou navegador. Não houve apply/env/banco/runtime nesta fatia.


## Delta — adapter SQL real e runner injetável

Liberação root restrita a scripts/agrelli-journey-operational-adapter.ts/test e este packet. runAuthorizedJourneyFixture(options, trustedContext) recebe SupabaseClient canônico existente, callback authorizeApply e connectOwner explicitamente autorizado. Não há CLI/top-level apply, secret argv/arquivo, leitura env, criação de pool/client/runtime/endpoint ou chamada health. Não declarar comando executável autonomamente: root precisa fechar o bootstrap autorizado que fornece essas capabilities.

Dry-run chama somente planejamento da biblioteca, sem autorização, conexão ou Supabase. Apply valida opções/senha e recibo confiável de isolamento/origens/identidade PG antes de connectOwner; a biblioteca confere connectionParameters reais antes de criar organização. O adapter liga o escopo à organização criada, user Auth e conexão devolvidos, recusando divergências. Callback não representa autorização obtida do modelo/browser.

SQL real parametrizado, derivado dos setups T02/T05 aceitos: INSERT novo em public.organizations e public.user_organizations; RPC provider_connection_360_v1 dentro de BEGIN/SET LOCAL ROLE agrelli_worker/COMMIT; INSERT site/binding/duas definições/duas versões em uma transação; INSERT configuração estrita em outra transação. Erro transacional faz rollback, sem retry, upsert, grant ou alteração de trigger. recorded_at fica no default/trigger do banco. A conexão owner dedicada precisa já possuir capacidades autorizadas para inserts privados; o adapter não concede papel nem usa poolruntime como fallback. Release ocorre uma vez pelo runner depois das transações da biblioteca/repository.

Readback anterior a qualquer capture/publicação FP: REST canônico confere todos os campos organizacionais sem buscar tenant preexistente; AuthAdmin getUserById confere ID/e-mail sintético e PG auth.users confere o mesmo ID; PG confere membership único agent/accepted_at exato, conexão/provider/workspace/environment/region/key/enabled, site/binding/domínio, conjunto exato das definições e versões de página (incluindo referência HMAC, validade, ausência de revogação/sucessor), configuração/versionamento/labels/política/retenção/catálogo exatos. IDs/valores são somente da fixture recém-criada; não serializa dados lidos, corpos ou mensagens raw. Isso é implementação de readback, não execução comprovada; erro/tamper interrompe antes FP.

Falha parcial preserva JourneyFixtureFailure com receipt de IDs próprios. Falha de release após sucesso vira stage release/partial e preserva o receipt; se já havia falha parcial, preserva a etapa original e acrescenta release_failed=true. Nunca imprime erro/provider/connectionParameters/segredo. O runner não remove nada; retenção identificada continua dependendo de T13 específico.

Vínculo Auth/REST/PG será verificado pela execução dos readbacks sintéticos autorizados. Vínculo do app efetivo exige inspeção operacional autorizada de processo/cwd/listener/mapa das conexões sem ler /proc environ/envvalores, seguida da sessão autenticada e configuração visível no navegador. Não emitir same_instance confirmado com base somente em URLs locais ou testes mockados.

Verificação do delta, login:false e flag explícita:

```bash
TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run scripts/agrelli-journey-operational-adapter.test.ts scripts/agrelli-journey-browser-fixture.test.ts
pnpm exec eslint scripts/agrelli-journey-operational-adapter.ts scripts/agrelli-journey-operational-adapter.test.ts
```

TypeScript createProgram com tsconfig.typecheck.json, dois roots delta+imports transitivos, types node, noEmit:true/incremental:false. Resultado final: 15/15 testes em dois arquivos (7 do adapter), ESLint exit 0, TypeScript diagnostics=0 e whitespace limpo. Hashes finais entregues ao root. Testes usam um modelo PG/Supabase em memória para executar código SQL do adapter, sem banco ou rede. Cobrem recusa antes conexão, zero IO dry-run, parametrização/no-upsert, readback antes FP, adulteração REST/AuthPG/membership/page/config, rollback sem retry e release com receipt. SQL/ACL reais e bootstrap permanecem gates pendentes de slot/liberação; não há invariant novo nesta fatia. Falhas intermediárias de mock/TS literal foram corrigidas antes do freeze; não houve apply operacional.

## Bootstrap T13 proposto — leitura estática posterior, sem operação

Esta seção foi acrescentada após aceite root da prova PG do adapter. Preserva os freezes/evidências históricos acima. Estado: desenho concreto, não bootstrap executável autonomamente nem confirmação de ambiente atual. Não houve leitura de env/segredos, importação runtime de lib/env, processo/rede/banco/browser, apply, install ou novo serviço nesta etapa. Root aguarda fechamento de catálogo/UI/performance/wiring antes de formular a autorização sensível.

### Clients e fontes de configuração identificados no código

- AuthAdmin canônico: lib/supabase/admin.ts:createAdminClient, SupabaseClient com autoRefreshToken/persistSession/detectSessionInUrl false. Nomes de configuração: NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY. O bootstrap confiável fornece o client já configurado; não construir outro client por conveniência, expor sua chave ou usar módulo de seed com fallback .env.local.
- Sessão humana: lib/supabase/server.ts:createClient, getUser revalidado e cookie canônico sb-deskcomm-auth, httpOnly/SameSite strict. Usa NEXT_PUBLIC_SUPABASE_URL/NEXT_PUBLIC_SUPABASE_ANON_KEY; não injetar service role no browser ou montar cookie/token à mão.
- Runtime PG: lib/agent-engine/db/request-pool.ts:getRequestPool, sob demanda, SUPABASE_DB_URL obrigatório. Conexão dedicada entregue ao storage; o storage assume agrelli_worker e libera. Falta de configuração/papel deve continuar unavailable.
- Owner operacional: SUPABASE_DB_ADMIN_URL é nome existente, reservado ao DDL do kit (lib/env.ts:contrato; hostgator-setup-kit/_common.sh:url_do_schema). É proibido seu uso no app normal. O kit possui fallback histórico para SUPABASE_DB_URL, que não será importado para esta operação: bootstrap T13 precisa fornecer explicitamente a conexão owner autorizada, sem fallback, novo segredo, pool administrativo ou execução do install/update inteiro.
- lib/env.ts valida o ambiente inteiro no import e alguns avisos podem interpolar valores inválidos. Não importar para sonda/captura geral nem listar process.env. Bootstrap deverá executar no contexto privado confiável aprovado pelo root, usando somente capabilities e configuração necessárias; qualquer diagnóstico público fica em nomes/presença/booleans/códigos saneados, sem valores ou mensagens raw.

### Ordem de bootstrap e fronteiras executáveis

1. Root fixa hashes do candidato integrado, origem app existente e alvo local Auth/PG, e confirma processo/cwd/listener/gerenciador e mapa operacional dos serviços. URLs 3020/54322 são contexto anterior, não disponibilidade atual. Readback não lê /proc environ, .env, credenciais, dumps ou payloads de outros tenants. Se não houver prova de vínculo, parar no gate, sem iniciar outro app/Supabase.
2. Root fornece credenciais/capabilities necessárias apenas em memória no contexto privado aprovado: client AuthAdmin canônico, conexão owner dedicada e callback authorizeApply com escopo, fixtureId, parâmetros e autorização de retenção. Segredos não passam em argv, URL, arquivo, receipt, screenshot ou log; também não copiar o ambiente inteiro. Ainda falta o wiring desse contexto pelo root; esta seção não cria endpoint/CLI/serviço para obtê-lo.
3. Preflight de schema e login efetivo separado da fixture. Em conexão runtime já autorizada, SQL read-only pode conferir session_user/current_user/current_database, major PG e presença dos schemas/funções requeridos. pg_has_role(session_user,'agrelli_worker','MEMBER') é indicador; prova efetiva necessária é BEGIN, SET LOCAL ROLE agrelli_worker e ROLLBACK na mesma conexão, sem escrita. Publicar somente identidade operacional/booleans autorizados, sem connection string. Owner tem preflight separado; não substituir runtime por owner para obter um verde.
4. Migrations/grants ficam stage anterior e separado: comparar estado aplicado e definições com os arquivos aceitos. Somente após autorização específica aplicar exatamente o delta necessário, sem baseline completo/reset/reaplicação cega. Grant faltante, se confirmado, será limitado ao login runtime efetivo identificado e agrelli_worker, com readback do SET ROLE; nenhuma concessão PUBLIC/anon/authenticated/service_role ou permissão de tabela privada ao app. Login efetivo e necessidade ainda não foram medidos.
5. Dry-run chama runAuthorizedJourneyFixture com argv vazio e parâmetros literais 60000/3600000/60000. dryContext possui admin inacessível e authorizeApply/connectOwner que falham se chamados; não cria client nem lê configuração. Essa chamada retorna plano/IDs aleatórios sem IO; não reserva IDs nem confirma autorização. Invocação documental: await runAuthorizedJourneyFixture({argv:[],fixtureId,requested_target_kind:"shared_local_fixture_tenant",parameters:{window_ms:60000,run_ttl_ms:3600000,cursor_ttl_ms:60000}},dryContext). Nenhum comando autônomo é alegado.
6. Após aprovação humana e preflight, invocar a mesma função com --apply literal e trustedContext real. Callback authorizeApply confirma escopo/retensão antes de connectOwner; biblioteca compara connectionParameters efetivos antes das escritas. Primeiro executar somente fixture e readback AuthAdmin/REST/PG dos IDs próprios. Se etapa falhar, preservar receipt partial/attempted e estado sintético para reconciliação; não repetir silenciosamente, reutilizar tenant ou apagar fontes imutáveis.
7. Readback real do adapter confirma org REST versus org criada PG, user Auth versus auth.users PG, membership único agent, catálogo/configuração exatos e conexão. `verifyProvisioned` acontece antes do ingresso FP: não confere as fontes/artefatos posteriores. Readback posterior desses dados continua pendente na operação, assim como o vínculo do app. O readback pré-ingresso vincula Auth/REST/PG somente pelos objetos sintéticos de provisionamento conferidos. A confirmação do app efetivo só chega depois do login/UI e leitura/execução desse mesmo funnel_version_id pela API do app; o receipt environment_id/loopback sozinho não prova same_instance.

### Discovery e login no navegador — entradas atuais, sem execução

Root usará primeiro a Browser skill e descoberta interativa autorizada; ainda não preparar executor Playwright persistente. Entradas de fonte atuais:

- /login: app/(public)/login/page.tsx monta components/auth/LoginForm.tsx; campos id email/password e botão Entrar. app/actions/auth/signInWithPassword.ts chama signInWithPassword real, mantém rate limit/MFA e redirect safeNext para /app. Login usa o segredo sintético em memória; não capturar tela/trace/corpo da autenticação nem contornar MFA.
- app/app/layout.tsx resolve organização ativa pelas memberships/cookie; exige onboarded_at e recusa organização suspensa. Fixture possui membership único aceito e onboarded_at sintético. Não alterar políticas MFA/branding/plataforma para facilitar acesso. Org ativa precisa corresponder ao receipt; a fonte lib/auth/server.ts valida getUser e membership atual.
- lib/navigation/catalogo.ts aponta Jornada de aquisição para /app/journey; lib/navigation/analytic.ts define módulo Jornada. Descoberta deve localizar o link visível real e clicar pela sidebar, sem pressupor DOM legado.
- app/app/journey/page.tsx atual passa por requireRole(agent) e monta AnalyticsWorkspaceClient com organização/idioma resolvidos. Fonte confirma o wiring presente neste snapshot, não seu aceite/runtime. AnalyticsWorkspace.tsx expõe Escolher funil analítico, seletor Funil analítico, período/coorte e Executar análise; analytics-client.ts POSTa operações tipadas ao serviço. Usar os rótulos e estados descobertos na execução, sem fixar seletores antes da prova.
- Confirmar somente catálogo/configuração da fixture, versão/labels/política, execução de dois episódios/um alcance e evidências/fatos do mesmo run. Não derivar taxa por página ou ausência de coverage. Discovery também verifica cancelamento/recusa/expiração, PT/ES e layout conforme contrato; estados/conversa/provider dependerão do escopo final aprovado.

A sessão browser deve usar contexto novo limitado às origens aprovadas; fechar contexto ao final. Tráfego do shell/realtime e redirecionamentos podem exigir readback específico: não ampliar egress automaticamente. Capturas só da região Jornada sem controles da conta, no destino reconciliado /home/usuario-local/Backup/Projetos/agrelli/docs/crm/identidade-analitica/11-fidelidade/t12-jornada-*. Não salvar storageState/HAR/cookies/tokens ou trace integral de login. A retenção dessas evidências também integra a autorização.

### Lista concreta para a futura autorização sensível

Ainda não constitui pedido de execução; root aguardará os gates pendentes. A autorização deverá nomear:

- Identidade e URLs do app/Auth/PG existentes após readback atual, processo/gerenciador e destino explícito aprovado; no local compartilhado, exceção humana específica à regra de ambiente isolado, delta de migrations e retenção; uso privado das credenciais/capabilities canônicas estritamente necessárias, sem abertura de .env ou publicação de valores.
- Arquivos/hashes aceitos e delta exato a aplicar, quando necessário: 20261002200000_0246_agrelli_journey_source_facts.sql, 20261002210000_0247_agrelli_journey_retained_runs.sql, 20261002220000_0248_agrelli_journey_configuration_catalog.sql e 20261002230000_0249_agrelli_analytics_conversations.sql somente após seu fechamento. Delta adicional de catálogo/wiring deve ser listado se a versão final o exigir; não incluir por inferência.
- Grant SET ROLE agrelli_worker ao login runtime efetivamente identificado, somente se ausente; conexão owner específica para INSERT de provisionamento e nenhum fallback de privilégio.
- Um fixtureId/slug novo, user Auth sintético confirmado sem envio de e-mail solicitado, membership agent, conexão sintética, um site/binding, duas definições/versões de página, configuração versionada, dois eventos/três arrivals, chaves efêmeras e os parâmetros explícitos janela60s/run1h/cursor60s. Nenhuma pessoa/contact/Application/lead, mensagem, Typeform, provider real ou plataforma preexistente.
- Retenção identificada de tenant/user/membership/conexão/catálogo/config/fontes/artefatos e eventual pending parcial. Retenção técnica do run não implica expurgo automático global autorizado. Não há cleanup completo contratado para fontes/configuração imutáveis; nenhuma remoção/bypass por conveniência. Eventual exclusão futura user/membership será operação separada considerando B0249.
- Discovery/login browser sintético e readbacks de dados próprios, limites de egress, rotas/idiomas/temas, captura sanitizada e destino/retenção dos artefatos. Conversa/provider/env operacional adicional exige escopo explícito próprio.

A prova PG já aceita continua sendo do harness; nada desta seção transforma essa prova em live Auth, app disponível, same_instance, browser ou promoção. Próximo gate continua com o coordenador root.

### Discovery pública executada — vitrine sintética, sem prova operacional

Root usou Browser/In-app Browser no serviço existente 3020, sem iniciar/reiniciar processo. A primeira navegação em `http://127.0.0.1:3020/design-agrelli#jornada` exibiu HTML e skeleton, com interação inerte. Investigação de fontes Next e HEAD encontrou recusa de Origin 127.0.0.1 (403) versus localhost (200); o canal React de debug usa HMR e pode bloquear hidratação aguardando referências separadas do Flight. Presença de scripts/portal e readyState complete não demonstravam hidratação.

Navegação posterior para `http://localhost:3020/design-agrelli#jornada`, sem alteração de código/configuração ou restart, carregou quatro nós. Clique na relação A → formulário abriu contexto 120/0 e 120 episódios correspondentes, dois itens por página. Abrir episódio revelou âncora, prazo exclusivo, alvo e testemunhas mínimas. Próxima página trocou IDs 1/2 por 3/4 mantendo cockpit 1000/160/840 e taxa sintética16%. Expiração escolhida no controle demonstrativo ocultou canvas/cockpit/Investigator e mostrou somente a recusa.

Composição limitada a360px pelo controle público: canvas326px de largura útil, scrollWidth=clientWidth, documento sem overflow horizontal. Seleção B abriu contexto40/0, mas investigação retornou indisponível, conforme limite explícito da fixture: somente duas páginas de A são fornecidas. Não corrigir esse limite como defeito de backend nem alegar paridade de B. Estado parcial altera apenas banner/coverage demonstrativa e conserva os números; não prova recomputação de denominador. Fatos retidos, filtros, refresh e IA não têm adapters nesta vitrine.

Capturas JPEG no acervo externo `docs/crm/identidade-analitica/` do workspace, ausentes do clone:

- `11-fidelidade/t12-jornada-vitrine-hidratacao-pendente.jpg`: falha original127.
- `11-fidelidade/t12-jornada-vitrine-canvas-localhost.jpg` e `11-fidelidade/t12-jornada-vitrine-canvas-localhost-completo.jpg`: componente hidratado e seleção.
- `11-fidelidade/t12-jornada-vitrine-investigator-localhost.jpg`: detalhes do episódio sintético.
- `11-fidelidade/t12-jornada-vitrine-360-localhost.jpg`: composição estreita e seleçãoB sem adapter.
- `11-fidelidade/t12-jornada-vitrine-360-investigacao.jpg`: composição estreita e investigaçãoA suportada.

Não são capturas de sessão autenticada, GoTrue/PostgREST, PG ativo, provider, conversa, aplicação de visão salva ou produção. A janela24h e os IDs/datas são da fixture publicada. Não houve leitura direta de env/credenciais; a página existente executa seu próprio layout de branding. Não se aplicou migration, fixture, grant ou mutação de dados da Jornada nesta etapa; o comportamento normal do layout existente, incluindo diagnóstico de branding, não foi desativado nem usado como prova do backend analítico.

Complemento da discovery pública: seleção de tema pelo menu usando Enter alterou DOM para dark, mantendo quatro nós e seleçãoA120/0; preferência original Sistema foi restaurada pelo mesmo controle e conferida. Captura `11-fidelidade/t12-jornada-vitrine-dark-localhost.jpg` corresponde ao dark confirmado. Clique por automação na opção Escuro não havia produzido alteração; não foi tratado como prova de tema nem corrigido por mutação do DOM. As arestas de alcance têm stroke-dasharray none; as duas contribuições de ausência observada têm 6px,4px e não são selecionáveis, conforme inspeção do DOM renderizado. Esse recorte não aprova fidelidade completa nem substitui a trilha de identidade visual.

## T13 — capacidade humana opt-in na preparação sintética (sem apply)

Delta exclusivo dos scripts de fixture/adapter, testes adjacentes e invariant
`tests/invariants/agrelli-journey-operational-fixture.test.ts`. O chamador deve
fornecer `saved_view_limits` explicitamente, com objeto estrito:

```json
{
    "configuration_version": "journey.browser-fixture.saved-views.v1",
    "max_pending_reservations": 8,
    "max_pending_operations": 8,
    "max_views": 4
}
```

São limites técnicos da fixture T13, sem defaults de negócio. Opção ausente
preserva a preparação anterior, sem acesso à tabela de capacidade. Opção inválida
falha antes de autorização/conexão. Dry-run devolve a opção validada no plano,
com zero IO. Apply continua exigindo autorização explícita do caller e alvo
isolado: `authorizeApply` recebe os limites; recibos applied/partial os preservam.
Este delta não executa apply, bootstrap, seed automático ou grant.

O adapter usa apenas a conexão owner existente injetada. Depois de INSERT do
tenant novo e da configuração analítica, insere uma única linha parametrizada em
`saved_view_limits`, com `capacity_revision=0`, sem upsert. A organização fica
vinculada ao estado desta invocação; falha de slug não reutiliza tenant existente.
Readback anterior à publicação FP confere exatamente organização, versão,
limites e revisão, inclusive quantidade de linhas. Bigints são comparados por
representação textual exata, sem arredondamento. Falha mantém recibo partial,
sem retry, sem limpeza automática e sem declarar a fixture pronta.

Verificação desta preparação: `TEST_LOAD_LOCAL_ENV=false pnpm test:unit
scripts/agrelli-journey-browser-fixture.test.ts
scripts/agrelli-journey-operational-adapter.test.ts`: **21/21** aprovados.
`TEST_LOAD_LOCAL_ENV=false pnpm exec eslint` nos dois scripts, dois unitários e
invariant: exit 0. TypeScript `createProgram` com `tsconfig.typecheck.json`, os
cinco roots, imports transitivos, `types` incluindo node, `noEmit:true` e
`incremental:false`: diagnostics=0. Sem full typecheck. Todos os comandos usaram
shell `login:false` e não carregaram env local.

Dois casos PG foram preparados: INSERT/readback tenant-bound sem visão/grant,
compatibilidade sem opção e ACL; CHECK real faz rollback, readback alterado
recusa publicação e não repete INSERT. **Não executados nesta fatia**: aguardam
liberação do slot MEDIDOS ocupado por T05. Unitários usam adapters em memória;
não provam PostgreSQL, Auth/REST vivos ou navegador. Root continua owner da prova
browser. Nenhuma migration/baseline/types/auth/runtime/env foi editada e nenhum
Supabase ativo recebeu operações. Revisão independente e prova isolada ainda
são gates; preparação não fecha T13.

### Correção do harness T13 e reprodução PG autorizada

A primeira revisão PG reportou INSTALL/UPDATE aprovados e 8/10 invariantes:
os dois novos casos de capacidade pararam em `count scope`, porque o helper
`count()` não incluía as tabelas de visões salvas em sua allowlist. Essa falha
histórica não é prova dos cenários novos. Corrigida somente a lista fixa com
`saved_view_limits`, `saved_views`, `saved_view_versions`, `saved_view_grants` e
`saved_view_operations`; SQL arbitrário permanece proibido. Nenhuma alteração
nos scripts de preparação ou schema foi necessária.

Após liberação exclusiva do slot MEDIDOS pelo root:
`TEST_LOAD_LOCAL_ENV=false pnpm test:db
 tests/invariants/agrelli-journey-operational-fixture.test.ts`, shell
`login:false`, imagem PG15 existente cached
`sha256:f115a941954a11bc65040aa0295a4b1849c5ff553df0bb5c7be5e01c6271338a`.
Resultado: **INSTALL/UPDATE e 10/10 invariantes aprovados**, exit 0, incluindo
os cenários novos de capacidade/ACL, CHECK com rollback e readback adulterado.
ESLint focal do invariant exit 0. Nenhum fullTS, unitário novo ou apply operacional.

Freeze antes/depois: nove arquivos medidos sem divergência — fixture/adapter,
seus dois unitários, invariant, baseline, harness, vitest.db.config e setup.
SHA256 invariant corrigido:
`bf4d2638b0cf9f7745ec09c9508421a2a621accd7f9c004d7e60904318141f96`.
Scripts continuam `8c6b6ddaa500568e4974e596f8a9ff6ded13b7635ea3bbf7db35f3062a686f6b`
(fixture) e `eb12c6cf991e3e42b9222dae4cdc357d103fb39a1daa58226267263ed7cd661e`
(adapter). Baseline medido desta rodada:
`65cda0d6d1b87312c447e471a42fdf3e56401e5f6a9dcc0f08cccf3dad855a3a`;
a mudança versus registros anteriores pertence aos owners anteriores, não a
esta correção do helper.

Cleanup comprovado individualmente: container `deskcomm-test-db-289996`, ID
`bb55beb9b9ec80d808dbfb498f6fdc85a293a196566c1e4b8b70af23f6fda306`, porta
local `127.0.0.1:33072`. Mount capturado durante execução em
`/var/lib/postgresql/data`, volume
`11c7099ef3e33cf7472aa1b853100a817d79f8974a49ac59eeda3ba17d0b802a`.
O trap oficial executou teardown; inspect posterior confirmou container e
volume ausentes. Nenhum recurso ficou retido, nenhuma remoção global ou backup.
Slot MEDIDOS devolvido ao root; recheck independente ainda pendente. Esta prova
usa Auth stub/REST SQL do harness e não demonstra Auth/REST vivos, banco ativo,
UI humana, provider ou fechamento T13.


## T13 — destino explícito e escopo de autorização (preparação, 2026-10-03)

O contrato anterior `isolated:true` não distinguia harness exclusivo de ambiente
local compartilhado. Loopback, host/port/database correspondentes e tenant novo
não provam isolamento. As provas PG anteriores continuam sendo do harness;
54322 é referência histórica compartilhada, sem autorização operacional atual.
Esta reconciliação substitui a exigência genérica de flag de isolamento nas
seções preparatórias anteriores, preservando freezes e falhas históricas.

A preparação agora exige `requested_target_kind` nas opções/plano e no pedido
ao callback confiável. Dois destinos estritos: `exclusive_pg_harness` e
`shared_local_fixture_tenant`. O schema comum entre helper/adapter rejeita a
flag antiga, destinos desconhecidos, campos extras e metadados incompletos.
Dry-run apresenta somente destino solicitado, nunca destino aprovado.

O callback fornece `approved_target`, conferido antes da aquisição owner pelo
adapter e novamente antes das escritas pela biblioteca. O destino precisa
corresponder ao solicitado. No compartilhado, fixtureId e slug precisam
corresponder à invocação. As formas abaixo são contratos ilustrativos de
metadados, **não autorizações operacionais**:

```json
{
    "kind": "exclusive_pg_harness",
    "harness_id": "referencia-do-harness-exclusivo",
    "evidence_id": "referencia-da-evidencia-operacional",
    "channels": "auth_stub_rest_sql_no_live_app"
}
```

```json
{
    "kind": "shared_local_fixture_tenant",
    "human_approval_id": "referencia-da-aprovacao-humana-futura",
    "approved_packet_sha256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "fixture_id": "10000000-0000-4000-8000-000000000001",
    "organization_slug": "journey-browser-10000000-0000-4000-8000-000000000001",
    "isolation_exception": "shared_app_auth_database",
    "retention": "complete_and_partial_fixture_state"
}
```

Validação de strings/hash não confere autoridade. Somente o callback confiável,
fornecido pelo contexto operacional autorizado, pode verificar a evidência do
harness exclusivo ou corresponder o destino compartilhado ao escopo aprovado
pelo humano. Sem essa autorização real, retorna null/recusa, mesmo com metadados
bem-formados. O ramo exclusivo exige evidência do adapter, não uma declaração
booleana; seu recibo rotula Auth stub/REST SQL e ausência de app vivo. O ramo
compartilhado exige exceção humana específica futura à regra de ambiente
isolado; tenant novo é limite de escopo, não renomeação de isolamento.

A aprovação futura deverá cobrir alvo app/Auth/PG efetivo, exceção de ambiente
compartilhado, migrations/delta exatos com hashes/ordem, capacidades existentes
ou concessões expressamente aprovadas e retenção dos estados completos/parciais
e evidências. Nenhuma autorização operacional atual foi obtida. O helper não
executa DDL/grants nem autentica uma aprovação por seu identificador; referências
ficam nos recibos applied/partial para auditoria. Permanecem os gates de origens
locais sem credenciais, identidade PG efetiva, INSERT novo, parametrização,
readback, falha parcial sem retry/upsert e release.

Correção documental do passo 7 do bootstrap: `verifyProvisioned` confirma
org/Auth/membership/conexão/catálogo/configuração e capacidade opt-in **antes**
do ingresso FP. Não comprova as fontes/artefatos publicados depois. Readback
posterior e prova do app/UI permanecem gates separados, sem claim same_instance
por recibo, URL ou metadados.

Verificação preparatória: `TEST_LOAD_LOCAL_ENV=false pnpm test:unit
scripts/agrelli-journey-browser-fixture.test.ts
scripts/agrelli-journey-operational-adapter.test.ts`: **28/28 aprovados**.
Unitários do compartilhado usam aprovação explicitamente fictícia e adapters
em memória; não constituem aprovação humana nem prova de banco compartilhado.
Cobrem dry-run dos dois destinos, opção ausente/inválida, flag legada,
metadados incompletos, destino divergente, fixture/slug divergentes, recusa do
callback apesar de metadados bem-formados e recibo parcial com destino.
Invariant operacional declara somente harness exclusivo; não foi executado
nesta fatia, aguardando slot após T11. Sem PG/fullTS/CLI/bootstrap/envclients,
instalação, processo, banco ativo, provider ou alteração de migrations/TASKS.

ESLint focal dos dois scripts, dois unitários e invariant: exit 0. Whitespace
dos seis arquivos e JSON com quatro espaços conferidos; seis hashes entregues
ao root para revisão independente Astra low limpa. Nenhum PG/TypeScript foi
executado nesta nova fatia de destino; os resultados TS/PG anteriores pertencem
aos respectivos freezes históricos.

### Correção P2 — mutação do pedido de autorização

Revisão independente reproduziu uma falha no freeze de destino: o helper
entregava `parameters.data` por referência a `authorizeApply` e reutilizava o
mesmo objeto na configuração. O callback podia alterar `window_ms` para120000
depois da validação literal60000 e o helper provisionava a janela adulterada.
Os 28 unitários anteriores não cobriam essa mutação; seu verde permanece
histórico, não contraprova deste finding.

O helper agora entrega cópia defensiva dos parâmetros validados. Limites já
usavam cópia e destino solicitado é valor primitivo capturado. O adapter também
captura opções/argv/parâmetros/limites antes do primeiro await e usa esse
snapshot no planejamento, autorização e execução; a cópia entregue ao callback
não compartilha objetos com o snapshot. A aprovação continua vindo somente do
callback confiável; a correção não muda o contrato dos destinos ou seus gates.

Duas regressões tentam adulterar janela/runTTL/cursorTTL, limites e destino do
pedido. A regressão do adapter também altera parâmetros/limites/destino/fixtureId
e argv originais durante autorização. Configuração conserva60000/3600000/60000,
limites8/8/4 e destino/fixtureId originais. Valores malformados originalmente
continuam recusados pela validação anterior à conexão; nenhum upsert/grant novo.

Reteste focal `TEST_LOAD_LOCAL_ENV=false pnpm test:unit
scripts/agrelli-journey-browser-fixture.test.ts
scripts/agrelli-journey-operational-adapter.test.ts`: **30/30 aprovados**.
ESLint dos dois scripts/dois unitários/invariant exit0. Todos os comandos com
login:false; sem PG/TypeScript/fullTS/env/bootstrap/banco ativo/runtime. Uma
primeira rodada29/30 detectou mudança acidental no código de erro ao trocar o
nome da variável; erro `journey_fixture_invalid_options` restaurado antes do
reteste final. Invariant de harness exclusivo não foi editado nem executado
nesta correção. Novo freeze entregue ao root para recheck independente.

## T13 — CLI de planejamento e bootstrap privado (preparação, 2026-10-03)

Este apêndice acrescenta código de preparação às etapas anteriores, preservando
seus freezes históricos. **Não houve autorização nem execução operacional do
bootstrap, leitura de credenciais, conexão ao banco/app, migration, grant ou
fixture real nesta fatia.** Aceite de código não fecha T13 nem a reconciliação
operacional do [incidente de validação](../../../../docs/crm/identidade-analitica/13-correcao-fidelidade/INCIDENTE-VALIDACAO.md).

### Comando de planejamento

`tsx` está declarado no `package.json` existente. Exemplo de comando somente
de planejamento, documentado sem invocação operacional nesta fatia:

```bash
pnpm exec tsx scripts/agrelli-journey-operational.ts --dry-run --target shared_local_fixture_tenant --fixture-id 10000000-0000-4000-8000-000000000001 --with-saved-view-limits
```

`exclusive_pg_harness` é a outra opção de destino. O comando exige fixture ID e
destino explícitos; a flag de capacidade acrescenta exatamente os limites 8/8/4
contratados. Parâmetros da fixture continuam 60000/3600000/60000. Gera plano e IDs
sem reservar estado, consultar arquivos de aprovação ou ler ambiente/clientes.
A CLI não importa o bootstrap. `--apply` responde `approval_unavailable`, mesmo
com outros argumentos alegando aprovação. Não há senha, token ou grant por argv,
JSON, browser ou arquivo. Um comando CLI autônomo não adquire a capability do root.

### Capability confiável e escopo congelado

`bootstrapAuthorizedJourneyFixture` em
`scripts/agrelli-journey-operational-bootstrap.ts` é entrada **privada de código
servidor**, sem execução no import. O root operacional futuro injeta
`TrustedJourneyApprovalSource.authorize`; sua implementação deve resolver a
aprovação humana real e a evidência de ambiente. Não é callback preenchido a
partir de pedido do browser nem desserializado de JSON. Ausência/recusa/erro
retorna `approval_unavailable` antes de IO. Não se criou serviço de autorização,
proxy, artefato assinado ou plataforma adicional.

O pedido validado é copiado e congelado recursivamente antes do callback; opções,
parâmetros, limites e lista de paths não compartilham objetos mutáveis com o
caller. A resposta também é validada, copiada e congelada antes do próximo await, e os
loaders são capturados antes da autorização. A senha sintética é fornecida pelo
contexto privado na resposta confiável, permanece em memória e nunca sai no
recibo. O root a guarda para eventual login autorizado; a CLI não a recebe.

No destino compartilhado, fixture/slug, hash do packet, exceção explícita de
app/Auth/DB compartilhados e retenção de estado completo/parcial precisam
corresponder. Strings, identificadores, hashes e booleanos são metadados de
escopo, **não autenticam autoridade**. Somente a capability de código confiável
que verificou a decisão humana pode fornecê-los. O harness exclusivo exige
`createHarnessAdmin` explicitamente injetado, limitado a Auth stub/REST SQL; esse
ramo não constrói o cliente GoTrue vivo nem promove sua prova a app/produção.

### Fontes, readback de schema e preflight

Antes de ler ambiente ou construir clientes, o bootstrap verifica em conjunto
SHA256 do packet e de cada path fixo do manifesto: migrations 0245–0253, helper,
runner, CLI, bootstrap e factory/admin canônicos. Nenhum path vindo de metadata
é lido. 0245 é pré-requisito previamente implementado; 0246+ é delta cujo eventual
apply exige aprovação futura separada. 0253 é o limite deste candidato, não
promessa de versão final: qualquer capacidade/migration posterior exige novo
freeze, reconciliação do manifesto/packet e aprovação aplicável.

A resposta trusted também precisa de `schema_readback`: referência de evidência,
mesmo environment ID, hashes exatos das migrations do manifesto e confirmação
`expected_definitions_verified`. O executor autorizado precisa **antes** ter
verificado aplicação do delta e definições de schema/funções esperadas no alvo
aprovado. Sem essa evidência vinculada, retorna `schema_delta_required` sem
ambiente/clientes. Um booleano fornecido pelo chamador não substitui o readback;
a obrigação de verificação pertence à implementação confiável do callback.
Não se inventou tabela/histórico de mutations nem se executa DDL/grant para
produzir um verde.

Somente depois vêm os quatro nomes de configuração já existentes:
`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL` e
`SUPABASE_DB_ADMIN_URL`. Sem dotenv, cópia do ambiente completo, fallback entre
runtime e owner ou import de `lib/env.ts`. URLs de PG precisam corresponder ao
alvo aprovado e não aceitam query parameters que desviem conexão libpq.

As conexões PG são dedicadas, independentes e fechadas ao fim; não se cria pool
administrativo persistente nem runtime paralelo. Preflight compara login real,
current role/database e PG >= 15, presença das tabelas/funções esperadas, direitos
INSERT/SELECT do owner e EXECUTE do worker. Tanto runtime quanto owner precisam
provar BEGIN READ ONLY/SET LOCAL ROLE agrelli_worker/ROLLBACK. Ausência recusa;
não concede papel e não substitui runtime por owner. Presença não prova versões
aplicadas: é gate adicional ao readback trusted. Arquivos são novamente medidos
após preflight, antes da factory Auth e da fixture; root deve manter o freeze
estável durante toda execução futura.

`lib/supabase/admin-client.ts` centraliza a factory pura; `admin.ts` conserva
singleton, flags Auth false e header `X-Client-Info` existentes. O bootstrap usa
a mesma factory com credenciais mínimas explícitas, evitando a validação/log do
ambiente global. App existente não foi redirecionado nem reiniciado.

### Falhas, consumidor e prova pendente

O consumidor continua sendo `runAuthorizedJourneyFixture` e a biblioteca
aceita. Readback do provisionamento acontece antes de FP e não prova fontes
posteriores nem same_instance do app. Falha do runner conserva recibo parcial;
cleanup falho nunca retorna applied. Tentativa de fechar cada conexão continua
mesmo se a outra falhar. Erros brutos de PG/client/factory não são impressos nem
incluídos como cause no erro público. Sem retry/upsert automático ou remoção de
estado sintético: receipt/erro volta ao root para reconciliação.

Living System: entrada é a autorização humana verificada pelo contexto root;
saída é runner/receipt para esse mesmo coordenador. Não há nova tela, demanda de
cliente, rota pública ou configuração de produto. O ciclo de erro termina na
recusa/receipt parcial e decisão humana; não há agendamento/cleanup de dados
inferido. A superfície futura de avaliação continua `/app/journey`, cujo login,
readback Auth/REST/PG real e prova browser dependem de autorização e execução
separadas. Não é uma feature ativada por documentação ou teste em memória.

### Verificação desta preparação

`TEST_LOAD_LOCAL_ENV=false pnpm exec vitest list --config vitest.config.ts
--filesOnly` com a lista literal abaixo confirmou **somente cinco arquivos**
antes da execução. Não houve descoberta ampla, config nova nem importação de
seeds/invariants/E2E. A mesma lista em `pnpm exec vitest run --config
vitest.config.ts --maxWorkers 1` aprovou **81/81 testes**:

- `scripts/agrelli-journey-operational.test.ts`;
- `scripts/agrelli-journey-operational-bootstrap.test.ts`;
- `lib/supabase/admin-client.test.ts`;
- `scripts/agrelli-journey-browser-fixture.test.ts`;
- `scripts/agrelli-journey-operational-adapter.test.ts`.

Os 30 casos anteriores de helper/runner permanecem incluídos; os 51 novos usam
factories/seams mockados e aprovação explicitamente fictícia. Cobrem recusa sem
capability, hashes/packet/destino/readback divergentes, snapshot/freeze contra
mutação após await, ausência de configuração/role/privilégio, alvo PG divergente,
stub exclusivo obrigatório, conexão parcial, erro assíncrono PG, recibo parcial,
cleanup falho e conservação do singleton/flags/header. Não provam SQL/ACL vivos,
Auth/REST reais ou emissão humana da capability.

ESLint focal dos sete arquivos TypeScript alterados: exit 0. TypeScript
`createProgram` com esses sete roots e imports transitivos, opções de
`tsconfig.typecheck.json`, `types:[node]`, `noEmit:true`, `incremental:false`:
**diagnostics=0**. Todos os comandos com shell `login:false`; nenhum full
TypeScript, PG, CLI operacional, browser, instalação ou servidor executado.
Falhas intermediárias corrigidas: formato de `it.each` no teste CLI, literal
`packet_path` e retorno tipado da factory PG mockada. A última correção mudou
somente anotação de tipo, sem alterar código executado nos 81 casos. Warning
Vite sobre futuro configLoader native é do config existente e não alterou a
coleta. Freeze entregue ao root para revisão independente; operação real e
fechamento T13 continuam pendentes.


### Retificação da evidência de ambiente e revisão independente do bootstrap

A afirmação histórica de ausência de leitura de ambiente nas rodadas anteriores descrevia a intenção e o caminho manual do setup, mas não estava comprovada: Vite podia carregar `.env*` antes dos testes, mesmo com `TEST_LOAD_LOCAL_ENV=false`. Não foi apurada leitura efetiva nem exposição de valores. Nenhuma inspeção de arquivos protegidos foi realizada para esclarecer essa ocorrência. Os resultados funcionais anteriores não são prova retrospectiva da fronteira de ambiente.

A correção define `envDir:false` no config DB e no config unitário quando a flag está explicitamente falsa. `TEST_LOAD_LOCAL_ENV=false node scripts/check-test-env-isolation.mjs` passou em root e revisão independente, com contraprova sintética antes do loader e zero tentativas protegidas nas duas configurações reais. Esse guard cobre o loader conhecido, não acesso arbitrário por qualquer teste nem variáveis já herdadas pelo processo.

Após a correção, revisor limpo reproduziu81/81 testes da allowlist focal em cinco arquivos e quatro contraprovas próprias em memória: migration adicional, Auth remoto e hash adulterado recusados antes da leitura de ambiente injetada; PG14 simulado recusado com fechamento do runtime sem adquirir owner. Oito hashes do bootstrap e três do harness ficaram estáveis. Nenhum PG, cliente real, env protegido, fixture ativa ou browser foi usado nessa revisão. Preparação aceita tecnicamente; autorização operacional, incidente, vínculo app/Auth/PG e delta posterior a0253 permanecem gates próprios.

Hashes do harness corrigido: unitconfig `6fc37b08e246bd2f34e37b1b7c55c3da01446083263ceeade9c8837b462d3aa1`; DBconfig `60301b9bdbd53d1c436ab51b6ac96b690ed0675df1dcad49e0e9b2655cc1bc57`; guard `d6f84b19a0044bd0985920fc32c8263910dcd3c54b1caffb177fa4dc456cec4a`. Este apêndice documental altera o hash do packet e precisa ser incluído no freeze operacional futuro.

## Item37 — escopo concreto de ativação na retomada sequencial

Estado: preparado, não autorizado/aplicado. Conferência de catálogo sem dados de negócio em2026-10-03: container `supabase_db_deskcomm-crm` ativo, PostgreSQL15.8, database `postgres`, porta54322; schemas agrelli_* presentes e papel agrelli_worker existente, mas nenhuma função no schema agrelli_journey. Listener3020 pertence ao next-server PID154490;54321 está aberto. Isso não prova autenticação, vínculo Auth/PG ou saúde do aplicativo. Não houve leitura de env, users/tenants, PII ou investigação dos efeitos do incidente.

O bootstrap agora exige também0254 e rejeita readback sem seu hash;43 testes focalizados passaram. Antes de escrita: reconciliar os efeitos sintéticos do incidente sem expor contas reais; confirmar app/Auth/PG e login runtime/owner; comparar definições e grants com os arquivos abaixo; aplicar SOMENTE o delta faltante explicitamente autorizado. Não aplicar baseline inteiro, reset, recriar runtime, desabilitar triggers ou alterar grants não listados sem decisão humana. Não tratar presença de schema ou hash fornecido pelo chamador como comprovação de implantação.

| Migration candidata | SHA256 local |
| --- | --- |
| `supabase/migrations/20261002200000_0246_agrelli_journey_source_facts.sql` | `e35ff79c9fa61a2b7b8ce15ff89473e7cb331c863037d87c5eace6653317d6f8` |
| `supabase/migrations/20261002210000_0247_agrelli_journey_retained_runs.sql` | `ddc4c61a29ca08966f8693028dfdd10f87bbbfd9d3bb6cdacdd01c8388b968bb` |
| `supabase/migrations/20261002220000_0248_agrelli_journey_configuration_catalog.sql` | `de25e700cf502a8435627f3735f43821dad0fffd17d1d0eef54aa4ef66b04e8e` |
| `supabase/migrations/20261002230000_0249_agrelli_analytics_conversations.sql` | `d8610d4b3e011cf197b1e23de483a353387b1951d5eb2c521d5a30befbd2cbf0` |
| `supabase/migrations/20261003000000_0250_agrelli_saved_views.sql` | `f48e45f0cb3676f455a79d7d01dcbfc2a89a878a07dd35971124ae7a694c6c4e` |
| `supabase/migrations/20261003010000_0251_agrelli_journey_capture_observations.sql` | `44b420d10e846fe4f342fb5035b85276fcc2f0254926fa0e43dbef49c6e8b6f9` |
| `supabase/migrations/20261003020000_0252_agrelli_journey_validation_gates.sql` | `f159e18d29ddd9727ad740efde3632dd04cda29ed91bd4708f93a1f1b7353dcc` |
| `supabase/migrations/20261003030000_0253_agrelli_saved_view_call_history.sql` | `82016201c59a68cf0a96571db3ed2686d373e0ecec749847af492bc6dac3c9a8` |
| `supabase/migrations/20261003040000_0254_agrelli_saved_view_changes.sql` | `817b4f4eb3fb71a3761fcec12934e9e4ff054fa0602ebdd503872b7696717a29` |

Autorização operacional proposta: auditoria restrita dos recursos sintéticos do incidente e catálogo/permissões; acesso somente aos nomes NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_DB_URL e SUPABASE_DB_ADMIN_URL da configuração existente, sem imprimir/copiar valores; delta0246–0254 faltante condicionado ao vínculo e ausência de divergências; uma organização e um usuário Auth sintéticos novos com membership agent; fixture já descrita (2 identidades/eventos,3 chegadas,2 episódios esperados,1 alcance esperado), window60000/runTTL3600000/cursorTTL60000; capacidade privada8/8/4 apenas para a fixture; login e prova autenticada dos itens31/32. Reter a fixture completa/parcial para inspeção. Senha/chaves somente em memória, sem envio de e-mail. Não inclui provider de IA real, Typeform, Contacts/Applications/leads, mensagens comerciais, promoção de manifesto ou alteração de dados reais. Se os quatro nomes não bastarem ou o readback divergir, parar na fronteira específica.

A auditoria pode identificar necessidade de correção do incidente; autorização para verificar não autoriza apagar/reverter dados. Relatar somente metadados/contagens saneadas e evidência mínima. Ativação continua bloqueada até resposta humana específica por AGENTS.md seção Migrations & Banco.
