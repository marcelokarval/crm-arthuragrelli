# T06-C — descoberta de configurações

> **Reclassificação de execução — 2026-10-03.** Este arquivo é especificação/evidência histórica do pacote, não uma ordem executável ampla. Descoberta não cria catálogo; provar cadastro e leitura separadamente. Contratos delimitados: [J022](tasks/TASK-J022.md), [J023](tasks/TASK-J023.md), [J026](tasks/TASK-J026.md). Estado e prioridade somente em [TASKS.md](TASKS.md); registros e aceites anteriores preservados.


Estado: candidato implementado e congelado para revisão independente; PostgreSQL e testes focados verificados. Extensão de T06, sem criação de configuração ou novo plano.

`listJourneyConfigurations({limit,after}, dependencies)` reautoriza o principal atual e usa a transação dedicada existente. Limit é inteiro de 1 a 50; after é UUID ou null, ambos obrigatórios. Tenant não vem do request. A resposta contém items com funnel_version_id, connection_id, configuration_version, entry_labels e target_labels, além de next_after. Não há nome de funil inventado, política, período ou seleção padrão.

SQL implementado: `agrelli_journey.list_configurations_v1(uuid,integer,uuid)`, SECURITY DEFINER privado, owner restrito, worker EXECUTE-only sem grant de tabela. Filtro tenant obrigatório, UUID crescente e limit+1 determinam continuação. After não é acesso nem exige consulta ao tenant de origem. Lista vazia é sucesso; falha de autorização/compatibilidade não é convertida em lista vazia.

Labels devem ser resolvidos pela chave completa da página configurada, na ordem das páginas, preservando textos repetidos. Configuração incompatível ou labels incompletos falham fechado. Seleção posterior chama novamente loadJourneyConfiguration sob o principal atual; descoberta não concede acesso posterior. Inserções concorrentes antes de after poderão aparecer somente ao reiniciar a paginação; não há promessa de snapshot entre requests.

Nenhum provisioning, banco ativo, dado real ou efeito comercial é parte desta fatia. Revisão independente e integração do dispatcher/UI permanecem pendentes.


## Validação e limites

Migration 0248 é aditiva e espelhada no fim do baseline. O catálogo usa read_configuration_v1 no SQL e loadJourneyConfiguration para cada item entregue na mesma conexão RR (máximo 50). Isso reutiliza o registry e a validação completa existentes sem copiar schemas SQL nem retornar configuração completa ao browser. Não há histórico factual no Node. Configuração malformada falha unavailable; não é omitida silenciosamente.

Extração mecânica para módulos browser-safe: configuration-contract.ts contém o funnel schema e o configuration schema/constantes/tipos originais; configuration-catalog-contract.ts contém os contratos do catálogo. episodes.ts e configuration.ts importam/reexportam os mesmos objetos, preservando consumidores existentes. Corpos de schema foram movidos literalmente antes da formatação; nenhum corpo de leitura/algoritmo de episódios mudou. Fechamento local dos imports conferido sem node builtins, pool ou SQL.

Hashes antes/depois da extração: episodes.ts `ee203dcff5d62fbe67aedaafd4d9d60c5d22887abb014330cfd44349868fb1ab` → `5fdd02b033eb0a5fa559200546d9e85f76ab3853ade78a82306ed917345a18a7`; configuration.ts `8ac3496bb41bf6326217d7fcd11c3f575b74b7ddf4abdbb50f489154678f3509` → `4f603e147c97beb4cde7263b63da655dd5c6aca341afa7c5ec956968818a3f23`.

- `pnpm exec vitest run lib/agrelli/journey/analytics/configuration-catalog.test.ts lib/agrelli/journey/analytics/configuration.test.ts lib/agrelli/journey/analytics/episodes.test.ts`: 12/12, exit 0.
- ESLint focado nos arquivos C, módulos extraídos, configuração, episódios e invariant: exit 0.
- `TEST_LOAD_LOCAL_ENV=false pnpm test:db tests/invariants/agrelli-journey-configuration-catalog.test.ts`: INSTALL/UPDATE, 6/6, exit 0, seed 1790980641575. Cobre 51 configurações em páginas 50+1, tenant, after estrangeiro, limites, ACL/owner, labels exatos e compatibilidade. Primeira corrida teve somente expectativa de ordem alfabética de Object.keys errada no teste; SQL e geração passaram, assert corrigido e suíte repetida.
- Tipos gerados oficialmente por postgres-meta v0.99.0 cached contra inv_baseline do harness, mesmo recipe T02. AST verificou preservação de nomes dos objetos anteriores; hook temporário removido e ausência conferida. Nenhuma edição manual dos tipos.
- `pnpm typecheck`: exit 2 por erros fora desta fatia em tests/fixtures/agrelli-journey-performance.test.ts:60 (projection inexistente / unknown). Nenhum erro C reportado; root informado. Não é declarado typecheck global verde.
- Containers 2455003, 2455003-types e 2466621 ausentes por readback individual. Volumes capturados 7fdfc1d0dcac79ab2ef9e7621ab2b4942e37c169ff84d834a30cb22ac07f52b6 e a829e25d7707d84f2704621253dfa194a0639692e29c6c2123a6b3ca5276165d ausentes individualmente após rm-fv do harness. Nenhum serviço, instalação, backup ou banco ativo alterado.
