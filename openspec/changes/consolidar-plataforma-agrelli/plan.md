# Plano de implementação — Plataforma Agrelli

Bridge task contract: 1
Bridge rule contract: 1

**Goal:** qualificar o dashboard DEV sobre PGlite vazio e independente de Supabase, preservando proteção de contexto e um escritor por efeito. Eventual transferência de canal tem ensaio e reversão próprios.

**Architecture:** [design](design.md) e [SDD](../../../docs/agrelli/plataforma/SDD.md). Serviço TypeScript proprietário do PGlite persistente na pasta do projeto, com DataPort tipada pelo socket Unix privado. [Progresso](tasks.md).

**Skill mapping and observed invocation:** criação histórica por `skill_view` para `using-superpowers`, `brainstorming`, `openspec-propose`, `writing-plans` e `verification-before-completion`. Nesta revisão, o OpenCode invocou `openspec-update-change`, `writing-plans`, `project-documentation` e `verification-before-completion` pelo mecanismo nativo de skills. O OpenSpec 2.0.0 resolveu o bundle de usuário `~/.local/share/openspec/schemas/superpowers-bridge` (`VERSION` 2.0.0, schema 2). `schemaName` confirma o schema da mudança; `planningHome.defaultSchema` é o fallback embutido. O bridge fornece instruções e verificadores locais, sem invocar skills, conceder recursos operacionais ou substituir a revisão independente.

**Sucessão DEV:** a minuta `msg_285a04104001GB9105kDjS13l0` foi incorporada nesta mesma mudança com `openspec-update-change`, `brainstorming`, `writing-plans`, `pglite`, `project-documentation` e `verification-before-completion` invocadas no OpenCode. [Histórico dos IDs retirados e checkpoint](tasks.md#12-entrega-dev-recuperação-e-transição-de-canal). Não há importação, corte de banco nem aceite de runtime nesta revisão.

### Piloto privado de Yasmim

Refinamento de [D4](design.md#d4--colaboração-não-é-autonomia) na mesma mudança, por `openspec-update-change`, `writing-plans`, `project-documentation`, `architecture`, `security-audit` focada e `opencode-native-orchestration` invocadas no OpenCode. A decisão orienta planejamento, não comprova suporte. O CRM governa o caso; Thor/default governa apenas o lado Hermes das rotas que o utilizam. Não transferir permissões de uma sessão de engenharia para Atendimento.

- **Documentação:** [F0.11](#task-011-fluxo-documental-do-copiloto) precede [F0.12](#task-012-reconciliação-dos-contratos-de-agência). F7.01–10 são leitores do mesmo `YASMIM.md`: `docs:yasmim` exclui qualquer um deles durante a janela de autoria e reconciliação. Confirmar liberação, hash e revalidar leitura antes de retomá-los. O recurso é conservador; não é autorização de escrita ou prova de atividade.
- **Seleção e administração:** F8.01 seleciona; F8.02 registra perfil provisionado pelo dono do executor, sem atestar saúde. F8.13 persiste rascunhos, F8.14 confere a publicação e F8.15/16 fornecem transições e diagnóstico. [F8.10](#task-810-administração-da-yasmim) compõe e prova as operações autenticadas para F9.12; a prova não vem de F9.01. F8.12 qualifica o uso da versão efetiva na integração. F8.03 é exclusiva de rotas Hermes; F8.04–07 e F8.11 mantêm garantias comuns. A fronteira de fornecedor permanece com o responsável pelo executor; edição no OpenCode, suporte nativo, valores de configuração e reuso de grants não são pressupostos.
- **Caso:** F9.02 consome `projecao` e `despacho`. F9.03 entrega `mencao` somente no CRM sintético; F9.04 mantém `nota-dc`, `equipe-cw`, `saida-dc` e `privado-cw` sob o contrato externo de G4. F9.05–07 sustentam a orientação. F9.08 grava a peça segregada e F9.13 prova AC-REVISAO-2/3 com zero trabalho, despacho de entrega e envio para peças vigentes e obsoletas. F9.09 continua dona do positivo AC-REVISAO-1 no escopo apto à entrega. F9.10/11 mantêm seus requisitos. F11.05 consome a prova privada integrada sem dispensar gates e aceite públicos; F11.10 consome F8.12, F9.12 e F9.13 nos mesmos bytes e versão efetiva, além de sua cadeia original.

**Reconciliação após revisão independente:** Lead e responsáveis de Atendimento/Plataforma devem conciliar `docs/agrelli/plataforma/{README,YASMIM,HERMES,PERMISSOES,TESTES,RUNBOOKS}.md` (entrada administrativa, ciclo de versão, veto e recuperação), `{VISAO,PRD,SDD,FONTES}.md` do mesmo diretório (percursos, arquitetura e evidências), `docs/index.md` e `docs/specs/{10-spec-ai-agents-runtime,12-spec-ai-agents-ui}.md` (origem). Conferir a mesma regra pelas entradas do produtor administrativo e do consumidor da Inbox. Separação da transição banco/canal/autonomia, demais percursos e paridade Jornada/Analítico são recortes próprios, sem novas arestas entre mudanças nesta rodada. Manifesto e specs principais permanecem fora de R1/R2.

### Especialistas privados no OpenCode

Revisão de 27/12/2026 pelo OpenCode com `openspec-update-change`, `brainstorming`, `writing-plans` e `project-documentation`. [D5](design.md#d5--especialistas-de-atendimento-no-opencode) estende a modalidade privada. F8.17–22 e F8.24 usam casos e confirmações sintéticos em ambiente isolado. G7 condiciona a admissão em F8.23 e a prova integrada em F8.25. F9.12 mantém a prova original sem depender dos especialistas. As decisões comerciais de F7.07 permanecem separadas da triagem.

Para cada tarefa abaixo de F8.17 a F8.25, iniciar pelo contraste dos cenários no comando indicado, observar a falha da asserção de comportamento, implementar o mínimo no proprietário e repetir o comando com os dois casos. Em prova de integração, registrar o estado inicial sem introduzir falha artificial. Registrar candidato, versão, ambiente, resultados, regressões e revisão independente antes do aceite. Nenhum comando deste recorte foi executado nesta revisão documental. Serializar mudanças no registro de operações e migrações pelo proprietário do PGlite; usar a DataPort e provar reabertura. Se o caminho de escrita de um consumidor precisar crescer, reconciliar o plano antes da edição.

## Contrato de execução da persistência

[Decisão](../../../docs/agrelli/plataforma/ADR-PGLITE.md) · [Provas](../../../docs/agrelli/plataforma/TESTES.md) · [Migração](../../../docs/agrelli/plataforma/MIGRACAO.md). F1.01 qualificou um recorte do SQL de origem com PGlite real sem extensões opcionais; F1.02 qualificou extensões em ensaio separado; F1.11 provou a seleção exclusiva com fábrica instrumentada. F1.03 liga os módulos de F1.02 e o proprietário à porta F1.11. Uma possível mudança futura de hospedagem não exige outra implementação agora.

Assinaturas internas de referência: `execute(operation, input, context): Promise<DataResult>` e `lookupReceipt(key, context): Promise<ReceiptResult>`. O contexto inclui identidade verificada, escopo autorizado, prazo, ID da tentativa e, para mutações, chave estável. `DataResult` distingue confirmação após commit, recusa e incerteza; o recibo não dispensa autorização atual. ACK de persistência não comprova entrega externa. Verificar tipos, escopo e efeitos com oráculo independente; diferenças de implementação ou duração não são por si só falhas de compatibilidade.

Provar identidade do volume e abertura exclusiva (1.03), falha diferida no COMMIT (1.04), atualização com dados e sequência (1.05), recuperação (1.08–09) e resposta perdida (1.13). Usar PGlite real em diretório temporário privado e identidades sintéticas. Em 1.11, usar fábrica instrumentada para verificar o contrato sem conectar serviços. Ausência de pacote ou erro de importação não é RED. Em 2.10 comparar resultados e permissões com o contrato de origem e valores esperados, não com um servidor adicional.

O recurso `persistencia:ddl` serializa alterações do esquema. Cada migração nova exige ensaio de criação, atualização e reabertura do PGlite. Não exigir Docker ou servidor SQL para a suíte do destino. Os gates específicos de alterações na origem permanecem válidos.

## Condições de uso

Prevalece o [aceite técnico por tarefa de D1](design.md); os resultados globais permanecem registrados no [índice](tasks.md) até revalidação para fechamento e publicação.

1. Base de estudo e situação local em [brainstorm](brainstorm.md). Recalcular estado antes de aplicar. Conferir os caminhos e o contrato de cada fatia, inclusive novos arquivos de destino. Nomes de módulos propostos não indicam sua existência. Em arquivos protegidos, paths legados com segmentos dinâmicos, novos consumidores descobertos ou qualquer ampliação, parar a fatia e refinar o plano com o guard antes de escrever. Não modificar por fora dos caminhos. Artefatos de geração como lockfile só pela ferramenta proprietária. Operações em repositórios externos, serviços reais e credenciais ficam fora do plano de escrita local.
2. Antes de aplicar: autorização específica, workspace e manifesto exato de candidato. Preflight na raiz Git, base explícita e arquivos não rastreados incluídos. Nenhum checkout paralelo implícito. Usar TDD para comportamento novo. Documentação pura tem conferência de conteúdo e links, sem inventar falha de teste. Não tratar caracterização já verde como prova de mudança. Para o **fechamento da mudança**, o bundle v2 efetivo exige no `evidence.json` um registro por ID com RED `expected_failure` e GREEN `passed`, e `policy_test` para cada par BR/AC vinculado. Leitura documental, aceites históricos e ensaios apenas planejados não suprem esse contrato. A lacuna de cada tarefa documental está abaixo. Se o consumidor não puder produzir a prova no escopo autorizado, a integração deve refinar o contrato com o responsável antes de executar a prova ou manter o fechamento bloqueado. Não reabrir por inferência um aceite documental nem fabricar evidência para `verify`.
3. Nas tarefas abertas, os comandos de implementação e prova são futuros. Nas marcadas, as provas e os candidatos históricos são delimitados nas respectivas seções e em [tasks.md](tasks.md). Registrar provas novas por AC e pela interface pública do resultado, em ambiente isolado sem rede externa, credenciais ou dados reais. O comando focado não substitui outras provas pertinentes ao recorte nem os gates do fechamento. Seguir [estratégia de testes](../../../docs/agrelli/plataforma/TESTES.md). Não iniciar a aplicação nesta revisão de planejamento.
4. Resultado de revisão deve identificar o hash do candidato real e revisor novo sem autoria. Registrar RED esperado e GREEN observado por ID e cenário somente depois da execução, inclusive ausência de efeitos proibidos. Recibos de produção não são requisito para um teste sintético; são obrigatórios antes de afirmar disponibilidade real. Verificação e retrospectiva são posteriores à implementação.
5. Riscos transversais a revisar: perda de exclusividade do volume, resíduo de autorização entre sessões, reenvio depois de queda, exposição de nota privada por derivados e troca sem delta inverso. G1 a G6 são definidos no desenho; só decisões impeditivas diretamente marcadas bloqueiam pelo guard. G5 restringe promoção comercial não coberta; exemplos não definem score, prazos ou valores. Provas e mandatos pendentes prevalecem sobre o DAG.

## Protocolo preparatório G3 — etapa 1

**Mandato e donos.** O [desenho G3](design.md#g3--identidade-sessão-mfa-e-objetos-no-dev) e o [checkpoint](tasks.md#g3--checkpoint-vigente-do-dev) vinculam a minuta `msg_287988539001cgeUugo0FRKuvy` à autorização humana `msg_28794310e00178IEkDZCBb9p64`. Refinamento documental no bundle `superpowers-bridge` 2.0.0, com `openspec-update-change`, `writing-plans`, `project-documentation`, `security-audit` em guidance e `dependency-supply-chain-governance` invocadas via OpenCode. Plataforma é dona da composição, Segurança revisa sem autoria e a Lead admite ou suspende a prova. Segurança e Marcelo conservam a decisão de adoção. Este protocolo não cria tarefa, dependência ou saída F2. A fonte de comportamento é o dashboard versionado e os contratos de [acesso](specs/servicos-independentes/spec.md#requirement-identidade-independente), [permissões](../../../docs/agrelli/plataforma/PERMISSOES.md#verificação-no-servidor), [reserva e transporte](../../../docs/agrelli/plataforma/SDD.md#transporte-e-retomada-f113); o oráculo é sintético, estabelecido abaixo, sem conta, corte ou instância de origem.

**R1/5.** A minuta `msg_287a346bb001VOLeh91GTWQkD3`, aprovada pela Lead para registro, responde aos dois achados do parecer `ses_d7861dae3ffenanaO5uPu40duz` / `msg_287a12598001H6X45quBTvCX6g`. A autorização humana de dependências mantém seu alcance; a ordem documental não admite a nova reserva de código nem libera resolução, aquisição, vinculação ou ensaio. Segurança deve revisar os novos bytes antes da admissão.

### Caminhos, composição e paradas

- **Caminhos de aplicação a admitir:** `package.json` e `pnpm-lock.yaml`; `lib/persistence/adapters/pglite.ts` (encaixe no proprietário), `lib/persistence/service/dispatcher.ts` (fronteira de decisão/retorno opt-in), `workers/data-service.ts` (injeção privada pelo ponto de composição), o novo `lib/persistence/service/g3-identity.ts` (adaptador, proteção do token e autoridade da fixture) e o novo `tests/unit/agrelli/persistence/g3-etapa-1.test.ts` (matriz, dados e DDL sintéticos). **Única ampliação futura proposta em R1/5:** `lib/persistence/leases.ts`, limitada ao ponto privado e opt-in abaixo, sem alterar o caminho síncrono de F1.07. Configuração Vitest, logs sanitizados, socket, volume e exportação só no scratch exclusivo da rodada. O catálogo de produto e os caminhos da CLI padrão não são modificados. Antes de aplicar, sob ordem própria, registrar os dois caminhos novos no manifesto, conferir os seis existentes e rodar preflight; sem arquivo provisório para satisfazer o guard. O manifesto desta rodada documental permanece íntegro.
- **Exclusividade:** a Lead reserva `pnpm:lock` para manifesto, lock e mutações da instalação normal (`node_modules` e store), e `data:service`, `data:transport`, `persistencia:ddl`, `pglite:fixture` e `ipc:fixture` para os insumos e a prova. Serializar escritores e consumidores que disputam esses recursos, inclusive composição F2, instalação/atualização de dependências, testes sobre o grafo em mudança e outros ensaios do mesmo runner. São conflitos de recursos, não novas arestas. Preservar o bind normal de F1.07, `transaction.ts`, `client/`, protocolo v1, migrações/schema de produto, boot/login atual, permissões, `.env*` e integrações. Sem segundo proprietário, caminho SQL para consumidores, operação privada, canal ou envio.
- **Encaixe suportado a demonstrar:** compor `drizzle-orm/pglite` com a instância já aberta pelo dono; usar o adaptador público normal e o handle transacional do callback, sem expor a raiz ou aceitar SQL da DataPort. Provar commit/rollback no mesmo volume e ausência de consulta à raiz durante a transação. Desabilitar cache de sessão, armazenamento secundário e telemetria. A fachada fechada deve filtrar os corpos padrão de autenticação e os retornos de callback: token original apenas no cookie e em memória da operação, resumo não recuperável no volume/exportação, consultas de sessão estritamente delimitadas e confirmação de logout somente após revogação persistente. O IPC usa credencial sintética própria, vinculada à sessão, nunca o token original ou seu resumo como credencial.

### Contrato privado da reserva e ordem das decisões

- **Por que o bind real precisa do opt-in.** [`resolveSession` e `authorizeResource`](../../../lib/persistence/service/dispatcher.ts#L13-L49) são síncronos; [`LeaseOptions.authorize`](../../../lib/persistence/leases.ts#L47-L54) retorna `boolean` sem acesso à transação. Uma `Promise` nesse callback não satisfaz o contrato, cache não prova vigência e uma consulta pela raiz disputa o mutex que o `tx` já detém. `runMutation` ou um bind paralelo não cobre replay, conflito e consulta reais de F1.07. Sem o ponto privado em `leases.ts` esse aceite fica bloqueado; se os pontos e APIs suportados não bastarem, devolver à Lead a operação e o caminho exato, sem ampliar a reserva por inferência.
- **Identidade e última decisão no `tx`.** O dispatcher autentica a credencial sintética IPC pela sessão exata, efetiva o vínculo só após aceitar localmente `authenticated:allowed` e revalida no primeiro pedido. No bind privado, o proprietário entrega uma capacidade tipada de leitura de sessão, ator, organização, finalidade, vínculo, concessão e vigência para pares exatos `(operação, obrigação)`. A capacidade vale só no `tx` corrente, retorna decisão e limite de validade; não expõe SQL, raiz nem handle reutilizável. Verificar o par solicitado antes da mutação e na última decisão antes de sair do callback; no replay ou conflito de recibo, verificar também o par gravado, obtido da linha no escopo organização/ator/chave. Lookup usa o par gravado; sem recibo divulgável retorna `pending`. A negativa após escrita tentativa rejeita o callback e aguarda rollback: retornar `denied` de dentro do callback poderia confirmar a escrita.
- **Fila e fronteira de aceitação.** O proprietário mantém exclusão até SQL e `COMMIT` ou `ROLLBACK` terminarem. Revogação atrás da transação na fila ainda não foi efetivada; com um único escritor não se torna durável no meio da transação que detém a vez. Para handshake ou retorno, reler sob a fila, em leitura nova quando a transação da operação já fechou, e verificar validade imediatamente antes da aceitação local, sem nova espera entre a última decisão e essa aceitação. Revogação efetivada antes desse ponto veta a divulgação; se a aceitação ocorreu primeiro, a revogação vale para as decisões seguintes. O bind distingue ausência comprovada de efeito novo (inclusive replay vetado) de possível commit; o dispatcher preserva `denied` no primeiro caso, `uncertain` sem dado privado nem reenvio no segundo, e `pending` no lookup já admitido sem prova divulgável. Não inferir o desfecho a partir de `ok`. Se não for possível determinar `COMMIT` ou `ROLLBACK`, não tratar o proprietário como apto nem liberar nova escrita por incerteza. Esses resultados usam o protocolo e os status públicos existentes.
- **Sinal de inserção e aceitação do efeito.** Só o ramo real de [`lease.beginEffect`](../../../lib/persistence/leases.ts#L251-L264) com uma linha recém-inserida e seu recibo de comando gravado na mesma transação cria o sinal privado provisório. Publicá-lo somente após a confirmação do commit daquela transação. Vincular organização, obrigação, intenção, alvo, titular, geração, recibo do efeito e recibo do comando como identificadores distintos. Replay, conflito, lookup, rollback e commit incerto não emitem sinal; a forma pública do resultado fica intacta. Sob a mesma fila, uma decisão separada do consumidor fictício relê o efeito e a reserva exatos, confere autoridade e vigência e só então ocupa o slot uma vez. `ok`, recibo e aceitação local de escrita no socket não autorizam o efeito nem constituem ACK.

### Primeiro RED de produto antes da aquisição

**Ordem aprovada para registro.** A Lead aprovou o refinamento de `msg_28b8f17b3001fw4kiRkHFclIFU` no mandato de Marcelo para o DEV nativo. Antecipar somente um RED da etapa 1 que não importa a biblioteca de identidade. A janela anterior foi encerrada; esta ordem documental não admite teste, GREEN, resolução, aquisição ou vinculação. Para aplicar o recorte, a Lead recebe a revisão independente de Segurança dos novos bytes e, em ordem separada, confere escopo, manifesto, preflight e nova janela no mecanismo [D1 existente](#isolamento-d1-da-etapa-1), com as reservas da composição. O RED usa o lock e as dependências pré-G3.

**Primeiro contraste.** Usar o caso de revogação efetivada antes da aceitação local da [matriz](#matriz-congelada-de-oráculos-da-etapa-1), em `tests/unit/agrelli/persistence/g3-etapa-1.test.ts`, pelo dono PGlite e pela DataPort reais. Reaproveitar o preparo de volume de [F12.16](../../../tests/unit/agrelli/base-dev.test.ts), a [barreira pós-commit e a releitura de F1.13](../../../tests/unit/agrelli/persistence/transporte-dados.test.ts#L438) e a [observação direta de quadros no socket](../../../tests/unit/agrelli/persistence/transporte-dados.test.ts#L169). Nos dois casos, usar credencial IPC sintética válida, a mesma operação `lease.enqueue` e a mesma barreira; antes de liberá-la, confirmar o resultado `ok` da operação para o `requestId` esperado e seu commit no PGlite. A única diferença entre os casos é revogar a sessão sintética exata pelo mesmo dono e confirmar que essa revogação foi persistida depois do commit da operação e antes da decisão de publicar. Revogação apenas enfileirada não conta. Nos dois casos, reler uma única obrigação, uma entrada na fila e um recibo de comando, sem reexecução. A revogação em memória de F1.13 permanece como regressão.

**Falha esperada e GREEN proposto.** A fixture fornece estado sintético, credencial, barreira e oráculo; não decide a divulgação. Observar nos dois casos um quadro `result` real emitido pelo [`dispatcher`](../../../lib/persistence/service/dispatcher.ts#L132), com o `requestId` esperado e recebido dentro do prazo efetivo da operação. O controle vigente deve retornar `ok` com o recibo confirmado; só a revogação confirmada antes da publicação deve produzir `uncertain` sem projeção ou recibo. Um `uncertain` isolado não prova a decisão: descartar timeout, fechamento ou erro de socket, falha da operação, divergência de correlação e respostas geradas pelo cliente. Com o controle passando e os mesmos requisitos de observação, o RED só conta se o quadro da sessão revogada ainda divulgar o resultado ou o recibo; erro de importação, tipo, configuração ou abertura não conta. O GREEN liga a releitura tipada da sessão exata ao ponto opt-in de retorno pela composição já prevista em [`workers/data-service.ts`](../../../workers/data-service.ts). Após o commit, o dispatcher usa uma leitura nova sob a fila do dono e verifica a vigência imediatamente antes de aceitar o quadro localmente. Preservar o contrato público e a autorização síncrona padrão de F1.13/F1.07. O ponto privado em `leases.ts` continua reservado aos demais contrastes de última decisão no `tx` e sinal de inserção nova. Se não for possível distinguir a decisão pelo caminho real já previsto, ou se a prova exigir dublê, cache artificial, infraestrutura auxiliar ou mudança de arquitetura, parar e devolver a lacuna à Lead.

**Limite da prova.** Mesmo um GREEN focal não qualifica login, adaptador normal/transacional, proteção do token nem o restante da etapa 1. A etapa 2 exige toda a etapa 1 satisfatória e revisão independente dos mesmos bytes; adoção por capacidade continua com Segurança + Marcelo. F2.01 e F2.06 conservam seus vetos e provas próprias. Eventual nova via de dependências exige decisão e admissão separadas; o recorte acima não reabre a comparação anterior.

### Ordem de admissão e verificação de dependências

1. **Antes da resolução e aquisição.** A Lead entrega à Segurança os novos bytes do protocolo R1/5 e da matriz abaixo. Após parecer favorável, reconcilia o escopo de aplicação com a autorização de dependências já registrada, a reserva do opt-in, o candidato, o checkout com suas alterações locais e a janela nova conforme [D1](#isolamento-d1-da-etapa-1). Congelar as pré-imagens de manifesto e lock pelos seus hashes e o contexto do diff (não usar HEAD para reconstituí-las). A leitura pública da minuta confirmou metadados exatos de [Better Auth](https://registry.npmjs.org/better-auth/1.7.30), [adaptador](https://registry.npmjs.org/%40better-auth%2fdrizzle-adapter/1.7.30) e [Drizzle](https://registry.npmjs.org/drizzle-orm/0.45.4), SHA-512 e assinaturas de registro, sem obter tarballs. O [reexport público](https://github.com/better-auth/better-auth/blob/v1.7.30/packages/better-auth/src/adapters/drizzle-adapter/index.ts) e o parecer `msg_280f0c269001ruNTvl1r2sRB4H` sustentam a avaliação documental. Isso não valida a proveniência dos bytes instalados, o grafo resolvido ou a compatibilidade de runtime.
2. **Resolver só o lock.** Usar Node 24.20.0 e pnpm 9.15.9 do projeto via Corepack, registro público npm com ambiente e configuração allowlisted, sem credenciais, hooks, scripts ou atualização do gerenciador. Dois pins diretos exatos, `better-auth: 1.7.30` e `drizzle-orm: 0.45.4`; o reexport usa a dependência exata `@better-auth/drizzle-adapter@1.7.30`, sem terceiro pin direto. Limitar a dependência a DEV se a injeção não entra no grafo do boot normal; se depender de mudar esse grafo, devolver à Lead. Preservar PGlite `0.6.3` e seus complementos. Após os pins, `pnpm install --lockfile-only --ignore-scripts --ignore-pnpmfile` no checkout canônico. Revisar importador, snapshots, peers e transitivas alcançáveis. Better Auth e core pedem `zod ^4.6.6`; manter o `^4.5.4` do manifesto, a resolução `4.5.4` dos consumidores existentes e a árvore Zod 3. Aceitar apenas resolução adicional na árvore nova, com peers coerentes, sem overrides nem realocação dos consumidores existentes. Parar por deriva lateral, peer incompatível, origem inesperada/privada, advisory aplicável não resolvido ou lifecycle exigido para funcionar.
3. **Obter no store normal e verificar antes de vincular.** A partir do delta aprovado do lock, obter as coordenadas exatas novas e suas transitivas explícitas com `pnpm store add` no store normal. Restringir essa fase ao registro público e metadados necessários, sem scripts, hooks ou import de código. Comparar origem, licença, integridade SHA-512 publicada e `resolution.integrity` do lock para as entradas novas e demonstrar a correspondência dos bytes obtidos no store; metadados assinados ou nomes de diretórios, por si, não provam os bytes. Se não houver método demonstrável para conferir a integridade antes de vincular, parar. `pnpm fetch` materializa o store virtual nesta versão; não o usar como aquisição sem efeito na instalação do projeto. Para o efeito parcial já existente, a [comparação independente do core](#comparação-independente-do-tarball-do-core) é a única exceção admitida à prova da rota histórica, sob as condições abaixo.
4. **Vincular no checkout normal.** Só após a conferência anterior, `pnpm install --offline --frozen-lockfile --ignore-scripts --ignore-pnpmfile --verify-store-integrity`, com scripts desabilitados também para transitivas. Não usar instalação paralela, `rebuild`, fallback público após falha offline nem mudança de store. Reler lock, módulos e peers efetivamente vinculados, exports/tipos da distribuição e bindings de Zod. Provar depois, sob D1, que os imports públicos usam esses bytes. Resolução ou instalação verde não é prova de comportamento.
5. **Parada e reversão restrita.** Se a rodada for interrompida, preservar o resultado e conferir efeitos antes de repetir. Sob a mesma reserva e com pré-imagens/diff conhecidos, reverter apenas os hunks próprios de G3 e os arquivos novos exclusivos da rodada, após conferir uso e ausência de deriva concorrente. Não usar reset, stash, checkout de HEAD, limpeza ampla ou prune do store. Se já houve vinculação, restaurar o grafo anterior somente pela instalação normal, congelada, offline e sem scripts, a partir do manifesto/lock recompostos; conferir os hashes pré-G3, Zod e os bindings anteriores. Se houve alteração de terceiros ou falta byte para a reversão offline, preservar a evidência, não sobrescrever e devolver à Lead. Remover somente resíduos exclusivos já sem consumidores; o store compartilhado não é scratch.

### Comparação independente do tarball do core

**Efeito observado e lacuna permanente.** No recibo `msg_289d46d3e001vFvn17QLVcmpZm`, só `@better-auth/core@1.7.30` foi tentado: `store add` saiu `0`, registrou download e criou o índice esperado (SHA-256 `3c836598c6630ffa62abf61cf805a7e12a7637e779b07c08d27c2761fadee459`). O parecer `ses_d762b0714ffeO3ywamCbUXcNGd` / `msg_289d819d4001uebNAYccKsE6ME` deu PASS para identidade, MIT (`LICENSE.md`) e integridade local dos 367 objetos, BLOCK para a rota do GET e ADJUST para proveniência e advisories. O evento do pnpm sustenta HTTP 200 terminal; a evidência retida não identifica destino efetivo, redirecionamentos, TLS ou rota. HEAD, metadados e hashes não reconstituem esse fato histórico. As outras 19 coordenadas não foram tentadas.

**Decisão e admissão.** Marcelo escolheu “Autorizar a comparação independente” em `msg_289df1915001AzOkueh6Oeplx1` (`g3-origem-core@1797609182965`), condicionado à revisão de Segurança e à prova da nova rota e da equivalência dos arquivos. A Lead aprovou registrar a via de `msg_289dae11e001KOfWiegnkLqOsd`. A decisão excepciona somente a falta de prova da rota histórica deste core, para o par exato da tabela abaixo. Esta ordem é documental. Antes da leitura, a Lead exige parecer favorável de Segurança, em contexto novo e sem autoria, sobre o método, seus limites e os bytes do candidato, mais ordem de execução separada. Reconfirmar janela, reserva `pnpm:lock`, par congelado, lock instalado, custódia e identidade do índice; sem deriva e sem escritor concorrente.

- **Transferência independente.** Ler somente o tarball oficial desta coordenada, em memória, por GET HTTPS do `registry.npmjs.org` público (`/@better-auth/core/-/core-1.7.30.tgz`). Usar ambiente/configuração restritos e sem credenciais, cookies ou cache de corpo; limitar a saída ao destino aprovado. Exigir HTTP 200 e vincular, na própria requisição, URL efetiva, ausência de redirecionamentos, conexão e validação TLS de cadeia e nome do servidor, com evidência da rota efetiva e do controle de saída. Rejeitar qualquer redirecionamento ou intermediário não verificável, sem fallback. Guardar somente recibo sanitizado com os campos necessários; sem corpo, headers brutos, credenciais ou logs de depuração sensíveis. Antes de interpretar o arquivo, provar `SHA-512 publicado = resolution.integrity do lock = SHA-512 do corpo integral comprimido recebido`, sem transformar o corpo.
- **Comparação integral e somente leitura.** Fixar antes da operação os limites de tempo, corpo comprimido, expansão, contagem de entradas e bytes por arquivo e no total. Interpretar o tar como dados, em memória, sem extrair em disco. Validar a raiz esperada e normalizar os caminhos relativos conforme a representação do pnpm 9.15.9; rejeitar caminhos absolutos, travessia, duplicatas ou colisões após normalização, links, tipos especiais e formatos que o comparador não cubra. Diretórios válidos são estruturais; exigir correspondência um a um de todos os arquivos regulares, sem extras ou ausências. Confrontar caminho, tipo, modos relevantes (inclusive executabilidade), tamanho e conteúdo, recalculando SHA-512 de cada entrada e do objeto CAFS real. Abrir índice e objetos no store normal somente em leitura, sem seguir symlinks, e verificar que não mudaram durante a prova. Conferir identidade, licença MIT no manifesto e igualdade dos bytes de `LICENSE.md`. Não escrever ou reparar o store, instalar, vincular, importar ou executar código de pacote.
- **Aceite e parada.** Entregar recibo com candidato, coordenada, os três SHA-512 do tarball, evidência sanitizada da transferência, SHA-256 do índice, limites usados, denominadores de arquivos/objetos/bytes, diferenças e verificação de licença. Qualquer evidência ausente, limite excedido, deriva ou divergência mantém BLOCK; preservar o efeito parcial e devolver à Lead sem repetir. Um novo revisor sem autoria confere o resultado antes de a Lead decidir se a condição foi satisfeita. O resultado pode provar equivalência dos arquivos presentes com uma nova leitura oficial; a rota passada continua desconhecida, e a comparação não prova autoria, valida assinaturas/atestações ou conta como aquisição nova no store.

**Demais gates.** As 19 coordenadas não tentadas continuam exigindo ordem própria, prova de origem por coordenada na própria aquisição pelo pnpm e verificação dos bytes e licenças correspondentes. As 20 consultas exatas ao npm não retornaram avisos na rodada; esse resultado fica restrito àquela fonte e não resolve a aplicabilidade dos advisories. Nem o parecer local do core nem a exceção alteram as condições de vinculação offline, NOVO/RESTAURADO, custódia, reversão ou adoção deste protocolo.

### Parada do lock e qualificação comparativa condicionada

**Estado ao sair da resolução.** A ordem separada parou depois da resolução `lockfile-only` (saída 0, zero downloads e zero adições); o lock instalado, os módulos e o índice Git permaneceram na pré-imagem. O parecer independente `ses_d76b7e164ffeO6MCzFhxy6NtHq` / `msg_2894b5c3b001XIfSUu44Eyd1uZ` manteve **BLOCK para aquisição e vinculação** pela troca de peer DEV. A Lead confirmou o achado e aprovou a minuta `msg_2894efab1001A51RJB1l1lsRMW` apenas para registro. A autorização `msg_28794310e00178IEkDZCBb9p64` e a exclusão operacional `msg_2893e5ab2001wThrtPKEMfgGmC` conservam o alcance original; esta via não aceita a deriva nem autoriza nova resolução. O [checkpoint vigente](tasks.md#g3--checkpoint-vigente-do-dev) registra o controle anterior aceito e a parada posterior, já no passo 3. Vincular parecer e decisão aos SHA-256 do par abaixo, independentemente do digest agregado da documentação; identificar também o candidato documental vigente em cada revisão.

| Arquivo | Pré-G3 (SHA-256) | Após resolução (SHA-256) |
| --- | --- | --- |
| `package.json` | `cbeb8a9ba31db6dfde350c95a41c3f89009ce0f1e2c4f332b32f093917486b0b` | `0168d43917af98ebda4def4c1d8b0abf6ede48a293d10d67fe1102ed2d0626dd` |
| `pnpm-lock.yaml` | `377a0e139f143cf47e0b719bd8ddaef5816eae57d3404b6a9f5b34e50a1b9f5e` | `b0279c37681d054bad63cc24f98db0e97c4d6bb249117c2a5f4a1a4c7d062d33` |

**Delta delimitado.** O manifesto adicionou somente `better-auth@1.7.30` e `drizzle-orm@0.45.4` em DEV, com `@better-auth/drizzle-adapter@1.7.30` transitivo. No lock, o importador de runtime e seus **649 snapshots alcançáveis** são idênticos à pré-imagem. No importador DEV, além dos dois pins, mudaram as referências de `jsdom@30.0.1` e `vitest@4.1.11`. O lock acrescentou 20 coordenadas e 27 snapshots: 20 da árvore nova e sete em substituição aos contextos de `@exodus/bytes@1.15.1`, `data-urls@7.0.0`, `html-encoding-sniffer@6.0.0`, `jsdom@30.0.1`, `vitest@4.1.11` e `whatwg-url@16.0.1`/`17.1.0`. Dois snapshots preexistentes (`@testing-library/jest-dom@7.0.1` e `@vitest/coverage-v8@4.1.11`) mudaram a referência para esse Vitest. A troca funcional é `jsdom → @exodus/bytes → @noble/hashes` de `1.8.0` para `2.5.1`: o pnpm 9.15.9 seleciona o maior peer opcional compatível disponível antes da deduplicação final. Não foi demonstrado mecanismo oficial que fixe o vínculo anterior mantendo o importador, sem overrides, novos pins ou edição manual.

**Metadados e Zod.** As entradas preexistentes de `@opentelemetry/sdk-trace-base@2.11.0`, `@sentry/cli@2.58.6` e `glob@13.0.6` só ganharam `deprecated`, com a mesma resolução e integridade; o aviso de peer React 19 de `@emoji-mart/react@1.1.1` é preexistente. A Lead reconciliou o identificador do snapshot de `@better-auth/core` que cita Zod `4.5.4` no sufixo: a aresta efetiva para `better-call` usa `4.6.7` na árvore nova. Preservar o manifesto `^4.5.4`, as resoluções antigas `4.5.4` e `3.25.76` e PGlite `0.6.3` com seus complementos. Não corrigir sufixo nem usar esse detalhe como critério de incompatibilidade. A leitura de metadados não prova bytes nem encerra a análise de advisories.

**Admissão da via condicionada.** Antes de qualquer execução, a Lead encaminha o par e este protocolo a um revisor novo de Segurança, sem autoria; após parecer favorável, exige decisão técnica explícita para qualificar somente esse delta. Revisão ou decisão sobre a prova não convertem o delta em dependência aceita. Enquanto não houver ordens específicas para aquisição e vinculação de ensaio, os vetos continuam. Mesmo sob essas ordens, manter cobertura e reserva D1, verificar origem, licença e bytes contra SHA-512 e resolver advisories aplicáveis antes da vinculação offline conforme os passos anteriores. Conferir fonte de reversão e disponibilidade do grafo anterior no store normal antes de tocar o instalado.

**Controle anterior, novo e restaurado.** Usar o mesmo checkout, fontes e toolchain, em invocações sequenciais da [unidade D1](#isolamento-d1-da-etapa-1), na janela exclusiva: rodar o controle anterior com o instalado pré-G3, atestado pelo lock instalado intacto, pré-imagens e links efetivos; rodar o novo apenas após vincular offline o par exato de ensaio e conferir o grafo instalado; após a reversão, repetir os mesmos controles com o par e o grafo pré-G3. A prova anterior não pode ler o lock divergente como referência; se o runner precisar do par anterior na raiz, reconciliar antes a custódia autorizada de ambos os pares. Manter os mesmos dados, casos, opções e expectativas, um worker, sem cache e com saídas em scratch. Registrar identidade dos bytes, versões e caminhos efetivamente resolvidos por cada consumidor, `InvocationID`, saída, quantidade de casos executados e contagens comparáveis de cobertura.

- Exercitar o fallback real de `@exodus/bytes` em `base58check.js`, que importa `@noble/hashes/sha2.js`, com vetor sintético conhecido e checksum adulterado; o export condicional Node usa `node:crypto` e sozinho não exercita o peer. Pelo `jsdom`, provar parsing de bytes HTML com encoding explícito ou detectável e resolução de URL. Rodar também um teste DOM existente no Vitest do projeto com `@vitest/coverage-v8` efetivo e cobertura focal do código executado; exigir casos coletados e executados e contagens de cobertura não vazias, com as mesmas asserções nas três passagens.
- **ANTERIOR R2 aceito** pela Lead após PASS independente `msg_289cb3ba6001DJzhX6QoNKvcCJ`: Base58Check 6/6, HTML/URL 4/4 e DOM 2/2, `jsdom@30.0.1` com `@noble/hashes@1.8.0`, `@vitest/coverage-v8@4.1.11` e mapas/contadores focais iguais ao R1. Protocolo SHA-256 `613b53412e18dd30c5051ba56626a2e222f7607acb14fec0f155b2227ea3c1b4`; hook `1945cd80596f2a606cd4efc4cf323a5e78377bec14af9db2e32b2692f0f43de7`; prova JS `c7cb106d2c69666cf69c4fdbb794cdc7cefb37da0c87debd8b5016a2a469fa80`. NOVO e RESTAURADO exigem ordens próprias, parâmetros da fase congelados e os mesmos bytes de hook/prova. O aceite do controle anterior não se estende à aquisição, à vinculação ou à restauração.
- Parar e devolver à Lead se a referência anterior não for reproduzível, houver nova aresta fora do recorte, mudança no runtime ou nos vínculos Zod anteriores, divergência de resolução efetiva, regressão, prova vazia, desvio de integridade, isolamento insuficiente ou reversão incerta. Os critérios e limites valem também se o candidato importar com sucesso. Custo mínimo da via: três invocações focais D1, uma vinculação de ensaio e uma reinstalação offline de reversão. Se a Lead recusar a via, manter BLOCK e, sob ordem própria, restaurar apenas o par; sem vinculação prévia não há reinstalação a fazer.

**Fonte e retenção mínima para reversão.** A pré-imagem do manifesto foi recomposta em memória retirando as duas linhas exatas dos pins; a do lock ainda está no `node_modules/.pnpm/lock.yaml` e coincide com o hash acima. A consulta local sem escrita e sem fetch não encontrou os blobs exatos `2dcefae0a38b523b5400e9c06b8a1615b5294bda` e `1f37f28bbeff7212ab78af3ed7d847fc572565e9`; `HEAD` difere. O próximo vínculo pode substituir o lock instalado. A custódia pré-G3 foi autorizada em `msg_2896f0d9a001Qb37J9WIkYL6xx` (`g3-custodia-pre@1797600325496`) e verificada em `/srv/karval-data/users/marcelo-karval/projects/crm-arthuragrelli/results/g3-etapa-1/reversao-pre-g3/`, fora do checkout, sob ancestral privado no SSD de UUID `c0d5530d-1020-4903-9d02-018f12090cee`. São só `package.json` (6.169 bytes) e `pnpm-lock.yaml` (379.441 bytes), total de 385.610 bytes de conteúdo; revalidar caminho, mount e dono, diretório `0700`, arquivos `0600` e os hashes pré-G3 antes de usar. Reter apenas até a Lead confirmar a restauração e a verificação independente do ensaio, sem consumidor pendente; remover somente esses resíduos comprovados. Se a reversão for incerta, conservar a fonte e escalar, sem estender a retenção por rotina.

**Reversão e uso posterior.** Sob reserva e sem deriva concorrente, restaurar somente o par pré-G3 exato, preservando alterações locais e os três caminhos staged. Se houve vínculo, usar a instalação normal do passo 4 com o par restaurado e store offline; conferir hashes do par e do lock instalado, grafo, links e controles restaurados, sem exigir restituição de inodes. Índices presentes dos pacotes afetados no store não comprovam reversão integral. A rodada comparativa termina após a restauração verificada. A custódia cobre apenas o par pré-G3; a ausência de fonte para o par pós-resolução não impede restaurar o pré-G3. Uma vez substituído o par pós-resolução, manter **STOP para uso posterior** se não houver fonte autorizada que forneça ambos os arquivos e permita conferir os dois SHA-256 exatos da coluna «Após resolução». Hashes verificam os bytes, mas não os recuperam. Esta via não autoriza cópia adicional, regeneração automática ou reuso por inferência. Antes de qualquer uso posterior, revalidar candidato, par, bindings, fonte de reversão, evidências e parecer independente para os bytes efetivos; mudança no par, toolchain, grafo ou controles exige reconciliar e repetir as provas afetadas. A Lead registra decisão separada; a comparação não substitui a matriz G3 nem libera a etapa 2, F2 ou adoção.

### Isolamento D1 da etapa 1

Aplicar a semântica comprovada para [F12.16](#task-1216-inicialização-e-reabertura-pglite-em-dev) e os [critérios do runner](../../../docs/agrelli/plataforma/TESTES.md#prova-planejada-da-composição-dev-f1216), com **janela exclusiva G3 própria**. Antes da aquisição, a Lead registra host, UID, gerenciador de usuário, entradas concorrentes e cobertura: mesma `agrelli-crm-d1.service` no mesmo gerenciador ou exclusão confirmada pelo dono por toda a janela. Revalidar antes de provar. Unidade inativa e janela F12.16 encerrada não bastam. A obtenção tem superfície separada, pública e sem credenciais; a execução do candidato e das dependências ocorre sem rede externa. Não trocar nome, gerenciador ou concessões de sandbox para prosseguir.

Na prova, `systemd-run --user` com a unidade fixa, sem substituição/restart automático, `Type=exec`, `ExitType=cgroup`, `KillMode=control-group`, `--wait` e `--collect`. Qualificar recusa da segunda tentativa sem trocar `InvocationID`, toda a árvore no cgroup, término normal e por timeout e readmissão após coleta. Conferir efetivamente limites de CPU, memória sem swap, tarefas, arquivo/disco e tempo. Namespaces privados com ambiente vazio/allowlist, `TEST_LOAD_LOCAL_ENV=false`, `envDir: false`, fonte e toolchain em leitura e somente scratch privado gravável; sem HOME, `.env*`, sockets, credenciais ou volume DEV do host. Conferir diretório Unix privado `0700`, socket de até 107 bytes UTF-8, dispositivo/inode do volume e concorrente recusado antes de abrir o motor. Fechar cliente, listener e banco; liberar a reserva após comprovar desfecho pelo mesmo `InvocationID`, cgroup vazio/removido e coleta, mesmo se o cliente de controle já tiver saído. Sem isolamento, cobertura ou desfecho demonstráveis, manter o Stop.

### Matriz congelada de oráculos da etapa 1

Criar do zero duas organizações A/B, P1 com vínculo apenas em A e sessão `S1`, P2 com vínculo apenas em B e sessão `S2`; ambas vigentes no controle positivo. `R-A` e `R-B` são obrigações distintas, com o mesmo tipo de recurso e concessão apenas ao ator de seu tenant. Usar `R-A2` em A como segundo recurso (acesso concedido no controle), dois nomes de operação distintos do catálogo focal, e uma chave constante `K` em A para diferenciar o mesmo comando de uma intenção conflitante. Fixar os IDs, valores de fato, posição/recibo correlacionados, a intenção e o alvo fictício `T-A` antes de comparar respostas; IDs gerados pelo sistema são comparados com a persistência pelo vínculo, não usados para derivar a expectativa. Para os cenários de efeito, reservar `R-A` para P1, geração `g1`, e preparar a renovação/troca para `g2` e, em caso independente, outro titular fictício de A sem ampliar o vínculo de P2. Usar um slot inicialmente vazio por organização/obrigação e execução fictícia local; nenhum canal. Isolar o estado inicial de cada cenário; usar relógio controlado ou barreiras de ordenação observáveis para cruzar as fronteiras temporais sem sleeps ou limiares de latência. Expectativas abaixo valem para os dados e operações da fixture, não instituem regra de produto ou SLA.

| Cenário | Entrada e contraste controlado | Resultado esperado e oráculo independente |
| --- | --- | --- |
| Adaptador normal e transacional | Criar e reler por API pública; executar commit e falha forçada após iniciar escrita no callback. | Controle confirma uma sessão no mesmo volume. O caminho abortado não deixa sessão/fato/recibo parcial; a observação da transação confirma que não houve consulta pela raiz, segundo dono nem falso commit. Consulta ampla é recusada. |
| Confinamento, handshake e logout | Observar cookie e callback de autenticação; testar pré-sessão, credencial IPC separada válida e inválida, primeiro pedido após revogação e logout com persistência bem-sucedida ou indisponível. | Só cookie e memória da operação contêm o original; varrer corpo, callbacks expostos, IPC, logs, volume fechado e exportação lógica: zero ocorrências do original nesses destinos e somente resumo não recuperável no armazenamento de sessão. Nenhuma operação de negócio pela pré-sessão ou pela credencial inválida. Binding só após aceitação local de `authenticated:allowed`; o primeiro pedido revalida. Logout só confirma revogação com prova persistida. |
| Isolamento A/B/A | P1/A opera em `R-A`, P2/B em `R-B`, P1/A retorna; repetir intercalando falha e cancelamento no passo B, e tentando `R-A` por B e `R-B` por A. | Cada positivo lê/escreve apenas o próprio escopo, inclusive A final. Cruzamentos devolvem `denied`, sem conteúdo e sem efeito. Falha/cancelamento não deixam contexto, fato, evento ou recibo parciais; a exclusão dura até a resolução do SQL/rollback. |
| Revogação, expiração e rollback antes do commit | Efetivar a revogação de S1 ou da concessão antes de a operação obter a vez. Em contrastes próprios, deixar a sessão expirar ou cancelar depois da escrita tentativa e antes da decisão final no `tx`. Manter controle vigente com a mesma sequência. | Negar a mutação sem efeito (`denied` para a negativa de autoridade); zero fato, recibo ou sinal novo. No contraste após escrita tentativa, provar rollback e que o próximo trabalho só entra após resolução do SQL/rollback, preservando a resposta de cancelamento aplicável. |
| Revogação enfileirada, commit e aceitação | Enfileirar revogação atrás do `tx`; ordenar sua efetivação antes e, em contraste, depois da aceitação local. Em casos separados, vencer a validade entre releitura e aceitação de handshake, retorno ou efeito. | Enfileiramento não veta retroativamente o commit. Se a invalidação precede a última decisão, veto sem quadro privado nem efeito; mutação com possível commit `uncertain`, lookup admitido `pending`, replay sem efeito novo `denied`. Sem novo efeito/reenvio; confirmação interna verifica o fato/recibo quando houve commit. Se a aceitação veio primeiro, a decisão seguinte revalida e nega. |
| Pressão de retorno | Em uma mutação real, produzir pressão depois da aceitação local da escrita; em contraste, estourar o limite antes de aceitar o quadro privado. Conciliar com o cliente tipado e a mesma chave. | Pressão não é ACK. Um único fato e recibo duráveis, zero segunda execução; quadro recusado não fica retido nem sai após `drain`. Perda de confirmação fica `uncertain`; consulta posterior somente com autoridade vigente, sem liberar efeito. |
| Replay, conflito e lookup | Gravar `K` em A para a operação e obrigação originais. Contrastar repetição idêntica e intenção/obrigação diferente com ambos os pares autorizados; depois retirar isoladamente a concessão da operação ou da obrigação, tanto no par solicitado quanto no gravado, antes da decisão e entre decisão e retorno; consultar também o par gravado. | Com ambos autorizados, replay lê o recibo original e intenção divergente dá o conflito previsto, sem nova escrita. Sem prova atual para qualquer par requerido, nenhuma indicação de conflito específico, conteúdo ou recibo privado: replay/conflito com ausência de novo efeito retorna `denied`, e lookup admitido sem prova retorna `pending`. Releitura interna confirma o original intacto. |
| Sinal e consumidor fictício | Pelo bind real, inserir `lease.beginEffect` em `R-A`, P1, `g1`; confirmar o commit e revalidar o vínculo exato para um consumidor com slot vazio. Contrastar rollback, commit incerto, replay, conflito e lookup com slot vazio; após inserção confirmada, testar intenção/alvo divergente, `g2`, titular diferente ou autoridade vencida antes da decisão separada. | Um sinal somente após commit de inserção nova e um efeito no controle positivo. Zero sinais nas tentativas sem inserção confirmada; zero efeitos em todos os negativos, mesmo com slot vazio ou sinal legítimo cuja vigência se perdeu. Após o positivo, mudar geração não rearma o slot. Medir recibos no PGlite e contador independente do consumidor, sem derivar nenhum deles do status público ou do ACK. |
| Reabertura regular | Fechar o dono e reabrir o mesmo diretório sintético identificado após os controles de escrita/revogação. | Fato, posição e recibo válidos preservados, original ausente do volume/exportação e autoridade revogada não admitida. A leitura autenticada continua condicionada à concessão vigente. Não equiparar reabertura limpa a restauro lógico de autoridade ou recuperação abrupta. |

**Aceite futuro.** Rodar RED pelos invariantes da tabela, nunca por pacote ausente, depois GREEN no mesmo recorte, tipos e lint focais e regressões F1.07/F1.13/F12.16 (`tests/unit/agrelli/reserva.test.ts`, `tests/unit/agrelli/persistence/{porta-dados,transporte-dados}.test.ts`, `tests/unit/agrelli/{base-dev,proprietario,transacao}.test.ts`). Em D1 usar o runner Vitest do projeto, configuração isolada no scratch, um worker, `--no-cache` e saída sanitizada por cenário, com status, contagens e bindings verificados. Candidato, lock, oráculos e provas vinculados aos mesmos bytes; Segurança revisa o candidato executado sem autoria. Só a Lead pode admitir qualquer parte da etapa 2, após toda a etapa 1 satisfatória e revisão independente favorável. O registro atual não é seleção, aceite de runtime ou entrega F2.

## Continuidade

O [registro de progresso](tasks.md) preserva os recortes históricos de Thor/default, o estado de cada ID e os limites dos candidatos. Para a fatia selecionada a partir desse registro e do DAG, o responsável deve confirmar entradas, base, recursos e caminhos, reconciliar o manifesto com o candidato dessa execução e rodar preflight novamente. O digest e o parecer de um recorte aceito se aplicam ao candidato revisado.

Na retomada, leia `status` e `instructions apply`, confira os `contextFiles` e resolva o bundle efetivo com `schema which superpowers-bridge --json`. Cruze os IDs literais de [tasks.md](tasks.md) com `sourcePath` e `line` do CLI. Gere o DAG com `scripts/task_dag.py` do bundle e exclua os bloqueios de regra e seus consumidores transitivos antes de avaliar a frente, os insumos e os conflitos reais. F0.04 exige inventário autorizado, F6.01 exige o contrato Chatwoot e nenhuma projeção é autorização para executar. Links de cenário especificam o resultado esperado e requerem evidência para comprová-lo.

### Sequência DEV — insumos funcionais e provas de homologação

**Histórico anterior a D4.** Os dois parágrafos seguintes registram a situação ao aceitar F0.10. O [aceite técnico posterior](tasks.md#checkpoint-das-frentes-remanescentes-da-plataforma) liberou somente `agencia` (F0.07); [D4](design.md#d4--colaboração-não-é-autonomia) distingue essa prova da qualificação da rota direta e do piloto, ainda pendentes.

**Suficiência do insumo de F0.07.** O refinamento autorizado separa o antigo `0.01 => mapa` em duas entregas: [F0.07](#task-007-contrato-comum-de-agente) consome só `0.10 => mapa-escopo-agente`, [aceito como insumo documental](#task-010-mapa-documental-de-escopo-e-responsabilidades); [F0.05](#task-005-autoridade-por-fato) conserva `0.01 => mapa` e o veto G1. O [mapa de checkout](../../../docs/agrelli/plataforma/VISAO.md#f001--mapa-de-cobertura-no-checkout) identifica atendimento e governança de IA (domínios 05/06); [FONTES.md](../../../docs/agrelli/plataforma/FONTES.md#evidências-de-código-que-mudam-o-desenho) distingue concluir um evento de entregar uma mensagem; o [protocolo lógico CRM/Hermes](../../../docs/agrelli/plataforma/HERMES.md#protocolo-lógico-proposto) distingue chave, admissão, geração e resultado; [PERMISSOES.md](../../../docs/agrelli/plataforma/PERMISSOES.md#verificação-no-servidor) separa aprovação concedida e publicação pelo escritor da rota. Essas fontes sustentam os dois casos de [BR-AGENCIA](specs/plataforma-agrelli/spec.md#requirement-contrato-comum-de-agente) no recorte revisto, sem depender do deep link autenticado de F0.01 ou inventar quem pode autorizar efeitos. A navegação fornece referências de entrada e visibilidade, não autoridade. O aceite documental não prova runtime ou implementação de F0.07.

**Continuidade após F0.10.** A baixa satisfaz a aresta documental de F0.07. Antes de aplicar F0.07, a Lead deve conciliar os contratos com a decisão de Marcelo, ainda não incorporada: execução direta via OpenChamber/OpenCode somente para a Yasmim, demais rotas preservadas e um executor por turno. Os dois AC de F0.07 permanecem funcionais: mostrar o pedido aceito e manter a espera rastreável, sem resposta/entrega, e preservar a conclusão de outra geração sem substituir o resultado atual ou enviar. Se a prova funcional requerer integração autenticada, devolver o insumo concreto à Lead antes de executar ou liberar a tarefa; um dublê não qualifica essa integração.

**Prova funcional de F0.01 fica inteira.** [AC-MAPA-1–5](specs/plataforma-agrelli/spec.md#requirement-cobertura-dos-doze-módulos) continuam em F0.01. No DAG anterior, dependências do mapa de volta à cadeia de acesso fechavam um ciclo via F0.07. F0.07 passou a consumir exclusivamente o seu insumo documental de mapa em F0.10. F0.01 consome `realtime`, `postgrest`, `leitura-demanda-dev` e, em R1/5, `contato-inbox-dev` de [F2.13](#task-213-composição-normal-de-contato-e-inbox). [F4.11](#task-411-leitura-autorizada-de-demanda) consome `demanda` e `entrada-dev-autenticada`, sem depender da montagem completa de Contato/Inbox. [F2.12](#task-212-entrada-autenticada-focal-do-dashboard) consome `realtime` para o shell e também entrega a entrada autenticada para F2.10, sem depender de `modulos`. A saída `mapa` e o veto de F0.05 permanecem.

**Consumo de F1.06 e F1.08.** `carga` tem um consumidor direto, [F1.10](#task-110-envelope-de-operação-e-decisão-de-viabilidade), que precisa da prova de referência para a decisão de capacidade; nenhum resultado funcional DEV foi identificado como consumidor da amostra local F1.06. `restauro` é declarado por [F1.09](#task-109-recuperação-após-interrupção-abrupta) e [F12.06](#task-1206-ensaio-de-restauração-operacional). F1.09 usa recuperação após queda e releitura de recibo/posição no mesmo volume, com `reserva`; o corte lógico R3 fornece controles úteis de comparação, mas não reproduz queda nem comprova que `recovery.ts` precise chamar `restore.ts`. Só um refinamento separado, com insumos concretos e prova dos dois AC de falha, pode distinguir esse consumo local do aceite G2; a aresta e a trava vigentes ficam. F12.06 ensaia recuperação para transição e mantém sua dependência operacional. `falha` alimenta F1.10; `sizing` de F1.10 permanece insumo do piloto F11.05. F2.11 consome `modulos` e `base-dev`; F12.17 reúne `independencia`, `integridade`, `metricas` e `acessos`. [G2 v1](design.md#g2-v1--proposta-de-referência-futura) não condiciona a paridade funcional F2.10, a distribuição DEV F2.11 ou o handoff F12.17.

### Precedências dos percursos de produto

O [BR-MAPA](specs/plataforma-agrelli/spec.md#percursos-de-produto) é a entrada comum; os deltas de F4, F7 e F10 descrevem as saídas locais. F0.01 continua aberta, produz `mapa` para F0.05 e não reabre `mapa-escopo-agente` (F0.10). Os percursos de capacidades não implementadas são resultados de contrato, não promessa de rota nova ou aceite agregado.

- **DEV:** os recibos por consumidor de F2.10 sustentam, nos recortes aplicáveis, a prova operacional de Jornada e a integração com Analítico; preservam-se as reservas de J/V. Persistência DEV e paridade F2.08/10/11, F12.16/17, G2/G3, transição de escritor e autonomia mantêm as arestas e gates próprios. Leitura de PDF em fixture não prova a [geração/publicação pelo produtor](design.md#exportação-lgpd-consumo-e-produção).
- **Privado:** F7.04 pode produzir `pacote` mínimo com lacunas, e F7.07 pode projetar histórico permitido ou estado sem regra aplicável. Nenhuma pontuação real, entrega externa ou transferência de escritor é requisito desses resultados; D4 mantém as proteções nativas e o veto da saída para o piloto.
- **Fato → avaliação:** F10.01 mantém `3.06 => webhook` e `4.03 => identidades`; consome o contrato de identidades para aceitar vínculo previamente sustentado ou sinalizar pendência, sem exigir que haja pessoa vinculada. Deixa de consumir `7.07 => comercial`: `typeform` é o fato de submissão, e não uma avaliação. F7.07 prova `comercial` com fatos autorizados de fixture ou ausência explícita, sem ganhar dependência de Typeform nem gerar um ciclo. F7.08 preserva `promessas` e `comercial`, sendo esta última uma projeção que pode estar pendente.
- **Operação posterior:** a [regra comercial pendente](design.md#decisões-comerciais-e-operacionais-pendentes) é veto para calcular score, usar política real, automatizar o encadeamento Z10K, iniciar cadência e fazer efeito externo. F10.02 continua a consumir `recibo` e `rpc` para provar reserva de fixture; F10.03 consome `calendar` confirmado. Antes de reservar a implementação do chamador Z10K, delimitar a prova de que a etapa DEF ocorre antes do pedido automático de agenda. O executor Calendar não depende de Telnyx. O encadeamento comercial, o scheduler, o produtor de PDF e as entradas dedicadas pendentes retornam à Lead se exigirem caminhos ou decisões ainda não reservados. Este recorte não atribui novos IDs para propostas.

### Refinamento F0.01 — passagem de bastão da composição DEV

Ordem documental inicial sobre a minuta `msg_28744f594001p1yhNrdj5Yh1eG`, com fixture e critérios em `msg_287404b7b001difDyiXVcGYATC`. R1/5 incorpora a minuta `msg_287581287001vEuucAz4mygWvD` para os quatro achados de `msg_2875257db001Kcac3o4Z26HLCC`. Continuidade com `writing-plans`, `openspec-update-change`, `project-documentation`, `receiving-code-review` e `security-audit` em modo guidance no OpenCode. As novas interfaces, URLs e reservas de produto são propostas de aplicação futura. Esta ordem cobre apenas os artefatos de planejamento: não autoriza editar `.env*`, código, testes, guias, specs ou manifestos, nem abrir janela de execução. BR-MAPA, BR-DEMANDA, G3, D1 e D4 conservam seus contratos.

- **Um escritor da composição neste recorte:** Plataforma CRM é a única responsável por `workers/data-service.ts` e `lib/persistence/module-bindings.ts` em F2.12/F4.11/F2.13/F2.10. F2.12 publica os pontos internos de registro, a autoridade de sessão, o feed comum do shell e o catálogo focal; F4.11 registra o bind de leitura de D e o sucessor aceito de F4.08; F2.13 registra REST e assinaturas do percurso real. A cada handoff, encerrar a escrita, registrar digest, caminhos e versões e devolver a reserva à Lead. Atendimento detém fatos, DDL e carregador de F4.08. F2.10 escreve apenas seus próprios registros e serializa o acesso aos arquivos comuns com as demais tarefas, sem nova aresta. Se a mudança tocar prova anterior, recongelar a entrada e revalidar o contraste afetado. F8.02 e o dono CRM/Atendimento de F9.14/F9.08 conservam suas reservas, sob a mesma exclusividade do worker entre janelas. F9.14 entrega o registro da leitura e o GET de `draft-reply`; F9.08 recebe o handoff e conserva o POST. F2.13 consome a leitura sem editar esse handler. D4 permanece. Nenhuma reserva de produto é liberada pela revisão documental.
- **DDL antes do registro:** F4.08 qualifica o seu sucessor com o migrador e o catálogo fornecido explicitamente pelo ponto de composição do ensaio, em PGlite descartável. Prova instalação, atualização e reabertura sem depender da adoção pelo bootstrap de produto, de F2.12 ou de F4.11. Preserva a cadeia existente de `audiencia` e `rajada`, inclusive os vetos transitivos. F4.11 recebe `demanda`, registra o mesmo sucessor no catálogo da composição DEV e prova a leitura normal. `persistencia:ddl` serializa a escolha futura do próximo número e a edição do catálogo; este plano não escolhe número nem altera versões aceitas.
- **Recursos:** `data:service`, `data:transport`, `pglite:fixture` e `ipc:fixture` preservam a exclusividade da composição e da prova conforme D1. `ui:piloto` serializa a escrita de F0.01 e F9.02 em `components/inbox/InboxLayout.tsx` sem reciprocidade de dependências. Ancestrais exigidos pela sintaxe do Bridge para route groups e segmentos dinâmicos ampliam a detecção conservadora de colisões, nunca o conjunto literal autorizado. Ensaios futuros só com admissão própria, processos e browser locais sem egress, ambiente com allowlist, scratch e socket privados, PGlite descartável com um titular e sem acesso ao volume DEV do host.

## Task 0.01: Cobertura dos doze módulos

- Depends on: 2.07, 2.08, 2.13, 4.11
- Needs: 2.07 => realtime
- Needs: 2.08 => postgrest
- Needs: 2.13 => contato-inbox-dev
- Needs: 4.11 => leitura-demanda-dev
Rule scenario: BR-MAPA => AC-MAPA-1
Rule scenario: BR-MAPA => AC-MAPA-2
Rule scenario: BR-MAPA => AC-MAPA-3
Rule scenario: BR-MAPA => AC-MAPA-4
Rule scenario: BR-MAPA => AC-MAPA-5
Rule readiness: ready

- Outcome: `mapa` reúne os 24 pares de módulo e público no BR-MAPA. Cada par indica entrada reaproveitável, alcance e evidência, ou lacuna e dono; quando parcial, indica ambos. Preservar resultado, exceção, próxima ação e contraste de legado sem duplicar o menu.
- Owner/resolver: Produto e arquitetura CRM. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `leitura-demanda-dev` com a entrada autenticada normal, `postgrest` para lista/detalhe, `realtime` para o feed e `contato-inbox-dev` para a ligação das rotas, assinaturas e cargas efetivamente montadas na composição normal. Fixture nativa sintética aprovada: gestor de A e `viewer` vinculado exclusivamente a B, em sessões distintas; contato de A com demanda D e duas conversas elegíveis C1/C2, C2 mais recente e atendentes distintos do dono de D. Congelar dono e próximo passo independentemente da UI; manter recurso elegível próprio de B como controle. Receber também o contraste intratenant de F4.11 e os recibos focais das entradas de AC4 na matriz abaixo. [Visão](../../../docs/agrelli/plataforma/VISAO.md#entradas-de-operador-e-admin-dos-doze-percursos), `docs/agrelli/plataforma/FONTES.md`, catálogo, páginas e [BR-MAPA](specs/plataforma-agrelli/spec.md#percursos-de-produto) sustentam o inventário, sem comprovar autorização ou runtime.
- Produces: mapa
- Write paths: docs/agrelli/plataforma/VISAO.md, app/app/contacts, components/kanban/ConversaNoDossie.tsx, app/app/inbox/page.tsx, components/inbox/InboxLayout.tsx, components/inbox/CRMSidePanel.tsx, tests/unit/agrelli/mapa.test.ts, tests/e2e/agrelli-mapa-demanda.spec.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/navigation/registry.ts, components/shell, components/kanban/LeadDossier.tsx
- Shared resources: ui:piloto, data:service, data:transport, pglite:fixture, ipc:fixture
- Limite literal da futura reserva: sob `app/app/contacts`, só `app/app/contacts/[id]/_client.tsx`. `VISAO.md` admite somente a futura atualização pontual do par e das evidências após prova. Preservar shell, catálogo e compatibilidade do dossiê Kanban e do atalho legado por ID de conversa. Sem novo menu ou alteração de guard. Esta reserva não concede escrita de produto nesta rodada.
- Acceptance: AC-MAPA-1: o mesmo identificador abre o atendimento autorizado e mostra dono e próximo passo; AC-MAPA-2: nenhum dado ou ação privilegiada é retornado, mesmo com a rota conhecida; AC-MAPA-3: preservar hierarquia modular e navegação por teclado sem menus principais duplicados. AC-MAPA-4: classificar os 24 pares pelas duas entradas documentais; em cada trecho reaproveitável, conferir a entrada e exercer o alcance autorizado com perfis sintéticos distintos e sem ampliar concessões. AC-MAPA-5: identificar em cada par incompleto ou sem entrada a lacuna, sua evidência e o dono, preservando o trecho existente e a leitura independente pré-Typeform. Um par parcial deve cobrir ambos os AC; ausência de entrada é constatada documentalmente e não exige criar UI.
- Stop: suspender `mapa` se faltar evidência, classificação ou dono, se as entradas documentais divergirem ou se o resultado depender de concessão, rota ou efeito não demonstrado. Se o percurso alterar a montagem ou alcançar carga ausente do recibo de F2.13, devolver chamada, ramo, guard e erro à Lead e ao dono antes do aceite; isso inclui o GET de rascunho quando o painel monta. Uma carga automática com Supabase, erro ou reserva ausente reprova o trecho alcançado; não omitir ou simular chamadas. AC-MAPA-5 não exige executar capacidade ausente.
- Resume: revalidar a matriz por módulo `01–12` e público (operador/admin), reconciliar Visão, catálogo, página e BR-MAPA, repetir os cinco AC no mesmo candidato e manter a distinção entre prova documental da lacuna e prova futura da entrada disponível antes de liberar `mapa`.
- RED command and observed failure: alvo focal `tests/unit/agrelli/mapa.test.ts`, via Vitest de configuração isolada admitida em D1 (`TEST_LOAD_LOCAL_ENV=false`); ainda não executado. Usar os oráculos abaixo e exigir falha de asserção por perda de D, escolha por recência, negativa incorreta ou divergência documental, conforme o caso. O browser focal tem seleção exclusiva de `tests/e2e/agrelli-mapa-demanda.spec.ts` em runner a admitir; erro de importação ou setup não é RED.
- Mudança mínima: compor o seletor no dossiê e a leitura de D na Inbox com a porta F4.11, sem replicar regras de autorização no cliente. As rotas seguintes são propostas. Conservar o atalho conversacional quando não há pedido de abrir D; ao abrir D, preservar o ID ao escolher uma conversa ou voltar à seleção de conversas da demanda. Um vínculo rejeitado ou desatualizado não permite trocar de D nem escolher outra conversa por recência.
- GREEN command and observed result: repetir os mesmos alvos e as regressões dos atalhos na futura janela D1; ainda não executado. Distinguir Vitest focal, prova UI/API pelo navegador, inspeção documental e revisão independente; nenhuma configuração raiz é admitida por este texto.
- AC-MAPA-1: pelo Contato, gestor A abre D com indicação inequívoca de C1 (proposta `/app/inbox?demanda=D&id=C1`). C2 mais recente não ganha preferência. Sem indicação inequívoca (proposta `/app/inbox?demanda=D`), apresentar só as conversas elegíveis e aguardar escolha explícita se houver mais de uma. Alternar C1/C2 mantém ID, dono e próximo passo de D na resposta do servidor e no DOM; não confundir `dono_kind`/`dono_user_id` com `assigned_to_user_id` ou `current_demanda_id` com a identidade selecionada. A abertura não cria demanda, transfere posse, altera próximo passo ou envia mensagem. Usar contador de não lidas zerado para isolar a leitura sem desativar o comportamento usual de marcação.
- AC-MAPA-2: o viewer exclusivo de B usa a mesma URL e o mesmo GET de D existente e confirmado por A; exercitar também o detalhe direto de C1/C2 e a listagem por contato referenciado. Negar sem entregar existência, preview, campos, contagens ou ações de A no HTTP, DOM ou cache; comparar com uma referência ausente para B e com leitura própria de B, e repetir A/B/A no mesmo serviço sem trocar o vínculo das sessões. URL, estado anterior do cliente e presença na lista não autorizam acesso.
- AC-MAPA-3: em viewport abaixo de 1024 px, na composição normal Analítica, contar um único menu principal disponível no DOM acessível e na ordem de tabulação, conferir hierarquia e rota ativa. Abrir por Enter/Espaço, verificar foco inicial, Tab/Shift+Tab e Escape com retorno ao acionador, separadamente no drawer do menu e na Ficha. Ao voltar à lista, conferir o foco e a ausência de projeção residual da seleção antiga. Provar também o estado de recusa. A admissão documental [Visual 1.1](../concluir-identidade-analitica/evidence/harness.md) não qualifica o runner, o build ou o alvo.
- Contrastes dos pares 02, 04 e 11: no par 02, verificar separadamente o retorno interno do Investigator e o caminho pelo Explorer; nenhuma dessas provas demonstra continuidade do recorte pelo Explorer. No par 04, verificar o atalho pelo ID de conversa em AC-MAPA-4 e registrar a continuidade da demanda em AC-MAPA-5, preservando o caso de duas conversas e a recusa por acesso direto em AC-MAPA-1/2. No par 11, distinguir o perfil `manager` autorizado em Webhooks da concessão administrativa de Conexões, incluindo a recusa sem organização ativa e sem elevar papéis.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MAPA e dos consumidores de mapa.

### Matriz de prova por percurso — F0.01

A [Visão](../../../docs/agrelli/plataforma/VISAO.md#entradas-de-operador-e-admin-dos-doze-percursos) projeta as entradas; [BR-MAPA](specs/plataforma-agrelli/spec.md#percursos-de-produto) rege resultados, exceções e próximos passos. Validar cada entrada separadamente e conferir a concordância por par. **Pendente** em AC4 exige recibo futuro com candidato, entrada real, perfil/concessão, resposta, contraste e evidência sanitizada. A entrada autenticada F2.12 é comum aos 17 parciais. Insumos por capacidade ainda sem recibo são pendências do dono indicado, não aceites nem dependências da saída agregada `modulos`; as linhas locais da matriz de F2.10 orientam a evidência de Jornada. Nos sete pares só AC5, conferir a lacuna nas duas fontes, sem perfil de execução ou rota nova. As referências de fonte não comprovam permissão no destino. Preservar os contrastes 02, 04 e 11 e a leitura pré-Typeform.

| Par e fontes independentes | AC4 — entrada, guard/perfil e esperado | Insumo focal e recibo AC4 | AC5 — lacuna, evidência e dono |
| --- | --- | --- | --- |
| 01-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L59) · [BR-MAPA](specs/plataforma-agrelli/spec.md#01-aquisição-e-marketing) | `/app/journey`: `agent` com `journey_analytics` no despacho; `/app/ads/meta`: `manager` com organização ativa. Ler pré-formulário e mídia nos respectivos recortes. | Leitura Jornada e projeção Meta de leitura, CRM/Jornada e Marketing. **Pendente.** | Entradas separadas não conciliam atribuição e cobertura. CRM/Jornada e Marketing. |
| 01-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L59) · [BR-MAPA](specs/plataforma-agrelli/spec.md#01-aquisição-e-marketing) | `/app/settings/meta-ads`: `admin` do tenant com organização ativa. Ler estado da conexão Meta sem conectar provedor. | Projeção de configuração Meta, Marketing. **Pendente.** | A tela cobre Meta; faltam cobertura, frescor e revisão das demais fontes. Marketing e CRM/Jornada. |
| 02-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L60) · [BR-MAPA](specs/plataforma-agrelli/spec.md#02-identidade-e-inteligência) | Jornada: `agent` e `journey_analytics`. Explorer: sessão e org na página, `agent` com `fingerprint_360_report` no GET. Investigator retorna foco e limpa a investigação; Explorer abre e retorna separadamente. | Leituras Jornada/FP360 e navegação, CRM/Jornada. **Pendente.** | O atalho não carrega o recorte ao Explorer (CRM/Jornada). Leitura técnica não resolve vínculo humano (CRM/Identidade e dono da fonte humana). |
| 02-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L60) · [BR-MAPA](specs/plataforma-agrelli/spec.md#02-identidade-e-inteligência) | — | — | Explorer é leitura técnica; falta entrada de revisão, separação ou aprovação de vínculo humano. CRM/Identidade e dono da fonte humana. |
| 03-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L61) · [BR-MAPA](specs/plataforma-agrelli/spec.md#03-aplicações-e-qualificação) | `/app/journey`: SDR sintético com `agent` e `journey_analytics`. Trajetória até a página do formulário. | Leitura pré-Typeform de 01-op, CRM/Jornada. **Pendente.** | A página não demonstra submissão, reaplicação ou comparação de avaliações. Operação Comercial e integração Typeform. |
| 03-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L61) · [BR-MAPA](specs/plataforma-agrelli/spec.md#03-aplicações-e-qualificação) | — | — | Produtos é catálogo/preço e Webhooks é genérico, sem matriz produto–formulário–regra. Operação Comercial e integração Typeform, sob G5. |
| 04-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L62) · [BR-MAPA](specs/plataforma-agrelli/spec.md#04-relacionamento-e-crm) | `/app/crm`, `/app/contacts`, `/app/kanban` e atalho legado do dossiê: gestor A com sessão, org ativa e acesso ao contato/conversa. Ler ficha/funil e abrir o ID da conversa conhecida. | `contato-inbox-dev` e leitura focal do funil, CRM. **Pendente.** | O atalho transporta o ID de conversa, sem provar D com duas opções. CRM; D mantém prova própria AC1/2 com `leitura-demanda-dev`. |
| 04-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L62) · [BR-MAPA](specs/plataforma-agrelli/spec.md#04-relacionamento-e-crm) | `/app/settings/tenant/pipelines`: `admin` do tenant; piso `manager` na página e controles próprios de edição. Conferir etapas, vocabulário e motivos. | Configuração focal de funil, CRM. **Pendente.** | A tela não demonstra outras configurações de domínio. CRM. |
| 05-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L63) · [BR-MAPA](specs/plataforma-agrelli/spec.md#05-atendimento-e-comunicação) | `/app/inbox`: atendente com sessão, org ativa e concessão por conversa. Ler lista, thread e contexto permitido. | `contato-inbox-dev` com os ramos alcançados. **Pendente.** | Inbox não demonstra o percurso efetivo por conta, canal e provedor de destino. Atendimento. |
| 05-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L63) · [BR-MAPA](specs/plataforma-agrelli/spec.md#05-atendimento-e-comunicação) | `/app/settings/atendimento`: `manager`/supervisor com escopo; `/app/connections`: `admin` com org ativa. Conferir distribuição e conexão permitida. | Leituras focais de configuração de atendimento e conexão, Atendimento e dono da conexão. **Pendente.** | As telas não demonstram diagnóstico omnichannel efetivo por conta. Atendimento e dono da conexão. |
| 06-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L64) · [BR-MAPA](specs/plataforma-agrelli/spec.md#06-inteligência-artificial) | `/app/inbox` e `/app/ai/inbox`: `agent` com concessão à conversa e `agent_inbox_items` no GET de Alertas. Ler contexto e escalada. | `contato-inbox-dev` e leitura focal de Alertas do shell, F2.12. **Pendente.** | Contexto e escalada não demonstram pedido e retorno privados segregados. Atendimento, sob D4. |
| 06-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L64) · [BR-MAPA](specs/plataforma-agrelli/spec.md#06-inteligência-artificial) | `/app/ai/agents` e `/app/ai/runs`: `admin` do tenant, piso `manager` nas páginas. Ler cadastro, versões e diagnóstico permitido. | Leituras focais de agente/execução, Atendimento e dono do executor. **Pendente.** | As entradas legadas não demonstram configuração efetiva, admissão ou recuperação direta. Atendimento e dono do executor. |
| 07-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L65) · [BR-MAPA](specs/plataforma-agrelli/spec.md#07-operação-comercial) | `/app/agenda` e `/app/tasks`: operador com sessão, org ativa e escopo de leitura; GET Tarefas exige `viewer` e `crm_tasks`. Ler compromissos e obrigações sintéticos. | Leituras focais de agenda e tarefas, Operação Comercial/CRM. **Pendente.** | Agenda/Tarefas não demonstram o encadeamento SDR/DEF/Closer ou a confirmação integrada. Operação Comercial e donos de Calendar/Meet. |
| 07-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L65) · [BR-MAPA](specs/plataforma-agrelli/spec.md#07-operação-comercial) | `/app/settings/tenant/agenda` e `/app/team?aba=atendimento`: `admin` do tenant, concessão da aba e controles de edição existentes. Conferir tipos/conexões, fuso e janelas. | Configuração focal de agenda e leitura de Equipe, Operação Comercial. **Pendente.** | Configuração existente não demonstra rota por produto ou regras de retomada. Operação Comercial. |
| 08-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L66) · [BR-MAPA](specs/plataforma-agrelli/spec.md#08-financeiro) | — | — | Mapa e catálogo não demonstram entrada de conciliação de caixa. Financeiro/Controladoria. |
| 08-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L66) · [BR-MAPA](specs/plataforma-agrelli/spec.md#08-financeiro) | — | — | Billing legado não demonstra conta Stripe, escopo ou última conciliação. Controladoria e dono da conta. |
| 09-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L67) · [BR-MAPA](specs/plataforma-agrelli/spec.md#09-alunos-e-suporte) | `/app/ai/cases`: `agent`, `agent_cases` e acesso ao caso. Ler caso humano e pendência. | Leitura focal de Casos, Suporte. **Pendente.** | Fila de Casos não demonstra superfície privada de titularidade, matrícula ou módulo. Educação e Suporte. |
| 09-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L67) · [BR-MAPA](specs/plataforma-agrelli/spec.md#09-alunos-e-suporte) | — | — | Casos não administra produto, módulo ou política Curseduca; não há entrada própria demonstrada. Educação. |
| 10-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L68) · [BR-MAPA](specs/plataforma-agrelli/spec.md#10-operações-imobiliárias) | — | — | Catálogo e hubs não mostram entrada de triagem de imóvel/parceria; o contrato de demanda não é essa entrada. Operações Imobiliárias. |
| 10-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L68) · [BR-MAPA](specs/plataforma-agrelli/spec.md#10-operações-imobiliárias) | — | — | Sem entrada demonstrada para fontes, registros permitidos e divergências de unidade/parcela. Operações Imobiliárias. |
| 11-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L69) · [BR-MAPA](specs/plataforma-agrelli/spec.md#11-automações-e-integrações) | `/app/webhooks`: `manager` com org ativa; `/app/connections`: outro perfil sintético `admin` com org ativa. Ler fontes/capturas e diagnóstico concedido; provar recusa sem org e sem elevar o primeiro perfil. | Leituras focais de fontes/capturas e diagnóstico, Integrações. **Pendente.** | Webhooks e Conexões não demonstram a trilha inteira de intenção a recibo. Integrações. |
| 11-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L69) · [BR-MAPA](specs/plataforma-agrelli/spec.md#11-automações-e-integrações) | Webhooks e Conexões com os guards acima; `/app/integrations/nuvemshop` com sessão/org ativa e `admin` do tenant para os controles. Ler a configuração específica sem conectar. | Leituras focais de Webhooks, Conexões e Nuvemshop, donos das integrações. **Pendente.** | A entrada específica não governa cursor, escritor, versão, pausa e conciliação entre capacidades. Donos da integração e do efeito. |
| 12-op · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L70) · [BR-MAPA](specs/plataforma-agrelli/spec.md#12-administração-e-governança) | `/app/settings/security`: sessão própria, política de MFA e escopo das próprias sessões. Conferir os controles da conta. | Sessão/MFA e leitura focal de Segurança no DEV, Plataforma CRM e Segurança. **Pendente.** | Segurança da própria conta não localiza veto, razão sanitizada e dono por recurso. Plataforma CRM e Segurança. |
| 12-adm · [Visão](../../../docs/agrelli/plataforma/VISAO.md#L70) · [BR-MAPA](specs/plataforma-agrelli/spec.md#12-administração-e-governança) | `/app/team`, `/app/audit`, `/app/settings/security`: `admin` do tenant; preservar guards de cada projeção, inclusive piso `manager` nas leituras pertinentes de Equipe/Auditoria. Ler controles do tenant. | Leituras focais de Equipe, Auditoria e Segurança, Plataforma CRM e Segurança. **Pendente.** | As entradas não demonstram concessão/revogação por recurso e finalidade no destino nem dão autoridade de instalação. Plataforma CRM, Segurança e Privacidade. |

## Task 0.02: Mapa de dependências Supabase

- Depends on: none
- Needs: none
Rule scenario: BR-LEGADO => AC-LEGADO-1
Rule scenario: BR-LEGADO => AC-LEGADO-2
Rule readiness: ready

- Outcome: Mapa de dependências Supabase: registrar chamadas de UI, API, workers, SQL, arquivos e distribuição por consumidor e substituto.
- Owner/resolver: Produto e arquitetura CRM. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: mapa prévio e limites de escopo do CRM; docs/agrelli/plataforma/FONTES.md e specs/plataforma-agrelli/spec.md.
- Produces: legado
- Write paths: docs/agrelli/plataforma/MIGRACAO.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-LEGADO-1: o mapa liga a ambos e exige paridade de transação e erro; AC-LEGADO-2: a capacidade continua dependente e a retirada é recusada.
- Stop: Caso o contrato não possa distinguir as condições de AC-LEGADO-1 e AC-LEGADO-2, ou falte mapa prévio e limites de escopo do CRM, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-LEGADO-1 de AC-LEGADO-2 na mesma versão antes de liberar legado.
- Conferência documental: partir de `docs/agrelli/plataforma/MIGRACAO.md` e do [delta](specs/plataforma-agrelli/spec.md), reconstruir a decisão nos casos AC-LEGADO-1, AC-LEGADO-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Escopo da marca: [mapa de dependências](../../../docs/agrelli/plataforma/MIGRACAO.md#f002--mapa-de-dependências-por-consumidor) por consumidor, digest do recorte e exemplos de API e workers que impedem retirar a origem mesmo após migrar a UI. É evidência documental e lexical; chamadas indiretas, paridade, substituição e retirada têm provas próprias. A fonte não identifica parecer independente específico para este mapa.
- Fechamento Bridge — F0.02: revisar a dupla entrada API/worker que usa a mesma RPC e o consumidor residual do SDK. F2.08/09/10/11 dão os pontos para provar paridade e veto à independência enquanto houver dependência no código. O aceite do mapa preservado não é RED/GREEN próprio para AC-LEGADO-1/2 nem prova de desacoplamento do runtime.

## Task 0.03: Inventário de integrações e reutilização

- Depends on: none
- Needs: none
Rule scenario: BR-INVENTARIO => AC-INVENTARIO-1
Rule scenario: BR-INVENTARIO => AC-INVENTARIO-2
Rule readiness: ready

- Outcome: Inventário de integrações e reutilização: classificar por capacidade o que está implementado em TypeScript, existe somente no Hermes ou é apenas citado.
- Owner/resolver: Produto e arquitetura CRM. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: mapa prévio e limites de escopo do CRM; docs/agrelli/plataforma/FONTES.md e specs/plataforma-agrelli/spec.md.
- Produces: inventario
- Write paths: docs/agrelli/plataforma/FONTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-INVENTARIO-1: registrar reutilização com versão, caminho e prova antes de ampliar; AC-INVENTARIO-2: indicar não comprovada, sem marcar integração ativa.
- Stop: Caso o contrato não possa distinguir as condições de AC-INVENTARIO-1 e AC-INVENTARIO-2, ou falte mapa prévio e limites de escopo do CRM, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-INVENTARIO-1 de AC-INVENTARIO-2 na mesma versão antes de liberar inventario.
- Conferência documental: partir de `docs/agrelli/plataforma/FONTES.md` e do [delta](specs/plataforma-agrelli/spec.md), reconstruir a decisão nos casos AC-INVENTARIO-1, AC-INVENTARIO-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Escopo da marca: [inventário versionado](../../../docs/agrelli/plataforma/FONTES.md#f003--integração-por-capacidade-e-evidência-de-reúso), com Calendar como candidato a reúso, ainda dependente de Supabase, e distinção entre código encontrado, teste inspecionado e simples menção. A fonte não identifica execução da suíte de reúso, operação no provedor ou parecer independente específico para este inventário.
- Fechamento Bridge — F0.03: confronto documental do executor Calendar e seus testes com o caso de mera menção; o teste de contrato de F10.02 é um ponto de evidência de reúso, não um atestado da classificação do inventário. Sem teste do consumidor que diferencie as duas classes para AC-INVENTARIO-1/2 e evidência válida por ID, manter fechamento bloqueado.

## Task 0.04: Reconciliação de automações

- Depends on: 0.03
- Needs: 0.03 => inventario
Rule scenario: BR-FLUXOS => AC-FLUXOS-1
Rule scenario: BR-FLUXOS => AC-FLUXOS-2
Rule readiness: ready

- Outcome: Reconciliação de automações: atribuir cada efeito ao fluxo real e registrar gatilho, destino, modo, posição e pausa por conta.
- Owner/resolver: Produto e arquitetura CRM. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: mapa prévio e limites de escopo do CRM; docs/agrelli/plataforma/FONTES.md e specs/plataforma-agrelli/spec.md.
- Produces: fluxos
- Write paths: docs/agrelli/plataforma/INTEGRACOES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-FLUXOS-1: o adapter novo observa e compara sem publicar; AC-FLUXOS-2: não o tratar como escritor ativo nem habilitá-lo.
- Stop: Caso o contrato não possa distinguir as condições de AC-FLUXOS-1 e AC-FLUXOS-2, ou falte mapa prévio e limites de escopo do CRM, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-FLUXOS-1 de AC-FLUXOS-2 na mesma versão antes de liberar fluxos.
- Conferência documental: partir de `docs/agrelli/plataforma/INTEGRACOES.md` e do [delta](specs/plataforma-agrelli/spec.md), reconstruir a decisão nos casos AC-FLUXOS-1, AC-FLUXOS-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Fechamento Bridge — F0.04: inventário autorizado identifica o escritor e separa fluxo de teste. No consumidor de F10.13, ensaiar com entradas sintéticas fluxo já escritor versus fluxo sem prova de ativação: observar sem publicar, e não habilitar o fluxo de teste. Sem prova vinculada a AC-FLUXOS-1/2 e RED/GREEN por ID, o inventário não libera o fechamento.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-FLUXOS e dos consumidores de fluxos.

## Task 0.05: Autoridade por fato

- Depends on: 0.01, 0.03
- Needs: 0.01 => mapa
- Needs: 0.03 => inventario
Rule scenario: BR-FONTES => AC-FONTES-1
Rule scenario: BR-FONTES => AC-FONTES-2
Rule readiness: blocked

- Outcome: Autoridade por fato: distinguir produtor de evidência, proprietário de decisão e consumidor, preservando a independência do CP.
- Owner/resolver: Produto e arquitetura CRM. Marcelo e responsáveis CRM/CP: restabelecer fonte transversal ou decisão sucessora
- Inputs: mapa prévio e limites de escopo do CRM; docs/agrelli/plataforma/FONTES.md e specs/plataforma-agrelli/spec.md.
- Produces: fontes
- Write paths: docs/agrelli/plataforma/DADOS.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-FONTES-1: o CRM registra origem e revisão via interface sem importar o código do CP; AC-FONTES-2: nenhuma leitura direta no banco irmão nem promoção automática é admitida.
- Stop: Bloqueio G1 no desenho. Caso o contrato não possa distinguir as condições de AC-FONTES-1 e AC-FONTES-2, ou falte mapa prévio e limites de escopo do CRM, suspender.
- Resume: Marcelo e responsáveis CRM/CP: restabelecer fonte transversal ou decisão sucessora. Revalidar insumos e distinguir por prova AC-FONTES-1 de AC-FONTES-2 na mesma versão antes de liberar fontes.
- Conferência documental: partir de `docs/agrelli/plataforma/DADOS.md` e do [delta](specs/plataforma-agrelli/spec.md), reconstruir a decisão nos casos AC-FONTES-1, AC-FONTES-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Fechamento Bridge — F0.05: após G1, exercitar na entrada contratada do CRM uma ocorrência sintética com origem/revisão e uma entrada sem contrato verificável, conferindo que a segunda não lê o banco irmão nem promove identidade. A matriz de autoridade não executa essa fronteira; sem prova de AC-FONTES-1/2 e RED/GREEN por ID, manter fechamento bloqueado.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-FONTES e dos consumidores de fontes.

## Task 0.06: Interfaces universais

- Depends on: 0.03
- Needs: 0.03 => inventario
Rule scenario: BR-INTERFACES => AC-INTERFACES-1
Rule scenario: BR-INTERFACES => AC-INTERFACES-2
Rule readiness: ready

- Outcome: Interfaces universais: definir leitura, preparação, execução e reconciliação como capacidades independentes e versionadas.
- Owner/resolver: Executor F0.06 com reserva exclusiva da Lead; revisão e aceite D1 pela coordenação após liberação. Divergência material retorna à Lead.
- Inputs: inventário F0.03 (`FONTES.md`, 16 hashes de reúso conferidos), `INTEGRACOES.md`, `PERMISSOES.md`, `specs/plataforma-agrelli/spec.md`, `specs/central-integracoes/spec.md`, D1 e consumidores de referência Agenda Google e Campanhas Meta. Base `b1de2084e21543a96a458cdefae30a4cbb7846ca`, checkpoint pós-F1.05 `a55b83ef7be9199c37eb98b83d90986243608b5c1be3e5b1a4789f7ec3d06559` reconfirmado. Entradas de prova e código de referência listados no manifesto.
- Produces: interfaces
- Write paths: lib/integrations/core/contracts.ts, tests/unit/agrelli/interfaces.test.ts, docs/agrelli/plataforma/INTEGRACOES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-INTERFACES-1: consulta paginada e prévia pelo consumidor sintético de Agenda, sem POST; AC-INTERFACES-2: consumidor sintético de Campanhas recebe capacidade indisponível para execução não declarada, com alternativa instrumentada sem chamada, e controle de execução declarada. Distinguir operações, conexões, recursos e versões. Reconciliação independente sem reenvio implícito.
- Stop: Suspender se faltar entrada, sandbox, reserva ou RED comportamental; se a composição exigir vincular rotas reais, acessar serviços ou ampliar a autoridade, devolver à Lead. Só a seção de 0.06 no plano e a nota correspondente no checklist estão reservadas; não editar outros contratos.
- Resume: Conferir mandato, base, manifesto, sandbox e reservas, repetir provas focais sob D1 e entregar o digest à revisão sem marcar a tarefa. Os dois consumidores de produção são referências para adoção futura.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/interfaces.test.ts`. Antes de existir código de produto, bind somente no sandbox de um controle negativo com a leitura simples, sem preparação, e seleção ingênua do primeiro handler da operação. SHA-256 do controle `327c7811b76ac2a1fb75c884b7b5aa5bb7d2c37fe21dfa9fc6b771230255761a`. Saída 1, 14 asserções falharam e uma passou: AC-INTERFACES-1 obteve consulta mas não prévia; AC-INTERFACES-2 obteve recibo do recurso errado em vez da recusa; também houve vazamento de escopo, seleção de duplicata e reconciliação pela versão errada. Controle de incerteza sem reenvio passou nessa pré-imagem. Nenhuma falha de importação foi usada; o controle não é uma afirmação de comportamento de rotas legadas.
- Implementação: a [porta](../../../lib/integrations/core/contracts.ts) recebe vínculos confiáveis por operação, com escolha de uma única correspondência exata. Entrega o resultado de uma única chamada permitida. Preparação amarra alvo, audiência, revisão e versão ao descritor; execução recusa vínculo divergente. Identidade e concessão vêm do serviço confiável; o executor revalida concessão, digest, revisão e reserva. Reconciliação devolve a observação, inclusive inconclusiva, sem chamar execução ou repetir envio. Os orquestradores legados de Agenda podem encaminhar escrita; por isso são referências de reúso apenas em suas primitivas separadas.
- GREEN command and observed result: mesmo comando do RED, com `tests/unit/agenda-google-escrita.test.ts tests/unit/agenda-google-sync-worker.test.ts tests/unit/meta-ads-erros-da-graph.test.ts` acrescentados e com o arquivo de produto real em leitura. Vitest 4.1.11: saída 0, 62/62 em quatro arquivos (15 F0.06, 11 transporte de Agenda, 12 sincronização de Agenda, 24 erros de Meta); repetido após refatorar a apresentação do código, 5,53 s no último ensaio. AC-INTERFACES-1 observou só o GET esperado, cursor parcial, prévia e digest estável; AC-INTERFACES-2 recusou a execução sem acionar transporte substituto, depois publicou uma vez no controle sintético declarado. As demais asserções cobriram nove dimensões separadas do vínculo, descritor de outra conexão, declarações duplicadas, reconciliação independente e incerteza sem redespacho.
- Contraprova de reenvio: repetir o ensaio focal com `-t 'preserva incerteza'`, montando em leitura uma variante descartável da porta que repete `handle` após `uncertain` (SHA-256 `4ea786991655153a8cedb56f705a822734ec227ec8e4ec0c2a2c4b01a1b6119a`). Saída 1, uma falha comportamental: duas chamadas ao executor em vez de uma; 14 fora do filtro. O GREEN final montou os bytes originais da porta.
- Tipos e lint focais: `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit` com a configuração raiz estendida, sem incremental, com tipos Node, somente os dois arquivos da tarefa; `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/integrations/core/contracts.ts tests/unit/agrelli/interfaces.test.ts`. Ambos com saída 0. Avisos de infraestrutura: loader futuro do Vite e ausência de `pages/` no recorte montado do lint. A suíte geral de D1 não foi executada.
- Isolamento: `openchamber-heavy wait` e `claim` para os ensaios Vitest. Node 24.20.0, Bubblewrap com namespaces separados, uid/gid 65534, somente `lo`, raiz, fontes e toolchain em leitura; scratch tmpfs privado de 256 MiB; ambiente inicialmente vazio com `TEST_LOAD_LOCAL_ENV=false`, sem HOME, `.env*` ou sockets do host. Mesmos bytes de `vitest.config.ts` montados como `/repo/vitest.config.cts`, forçando loader CJS sem tentar gravar no `node_modules` em leitura; `envDir: false` efetivo pela condição da fonte. Limites: `cpu.max=200000 100000`, `memory.max=3221225472`, swap 0, 96 tarefas, 85 s CPU por processo, 32 MiB por arquivo, 1.024 descritores e prazo de 120 s (mais 5 s até fim forçado). Os dois primeiros inícios do sandbox pararam antes da coleta (ponto de montagem inexistente no toolchain em leitura; `awk` dependia de symlink ausente); após a correção do invólucro, nenhum desses inícios foi contado como RED.
- Prova documental e continuidade: da [Central de Integrações](../../../docs/agrelli/plataforma/INTEGRACOES.md#interfaces-universais--f006) e do [delta BR-INTERFACES](specs/plataforma-agrelli/spec.md#requirement-interfaces-universais) chega-se a esta implementação e aos cenários. Entrada: vínculo e operação declarados; consumidores sintéticos: Agenda e Campanhas; saídas: página, prévia, indisponibilidade ou resultado vinculado; retorno: reconciliação correlacionada, sem reenvio. Sem tela, log, configuração, dependência ou escritor operacional novo neste recorte; a adoção e os recibos duráveis são fases próprias. Não há alegação de paridade ou migração das rotas reais nem sincronização do delta para as specs principais.
- Review candidate identity and reviewer: **Aceite técnico D1 pela Lead · 2026-12-15.** BR-INTERFACES / AC-INTERFACES-1/2 no candidato pré-registro `70b80cbefa671f76e61c3f34557986b2fe9f03879b7ff0c4420f4d18c8fe0b03`, reconfirmado no checkout `feat/agrelli-persistencia`, base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`. Parecer independente `ses_d87598fe5ffenNVTs2BHoS3eBB`: PASS de conformidade e qualidade, integrado no mesmo digest. Evidência aceita: RED comportamental e contraprova de reenvio, GREEN 62/62 (15 focais e 47 regressões), tipos e lint focais com saída 0. SHA-256 de código `eea6f3d03e469ae9f53eca7292fe0d258be672d0e9cbbef30096805ee3bfd516`, prova `5ba76a9159a86d7a326d26758eaa83f2bf19decc04bcd2672496dab68c390c13` e manifesto `b5560db6882c9a13cb11f7486aae7acb34d28f29e0c0df7453fcdf829dce8d14`. Prova sintética, sem adoção pelas rotas reais ou suíte geral. O digest pós-registro identifica o checkpoint documental; o parecer permanece vinculado ao candidato pré-registro.
- **Checkpoint:** escrita e recursos de F0.06 liberados. A saída `interfaces` satisfaz sua dependência em 1.07, 3.01 e 4.01. Os sucessores mantêm seus outros insumos, reservas, mandato e preflight próprios; nenhum foi iniciado por este registro.

## Task 0.07: Contrato comum de agente

- Depends on: 0.10, 0.12
- Needs: 0.10 => mapa-escopo-agente
- Needs: 0.12 => contratos-agencia-revalidados
Rule scenario: BR-AGENCIA => AC-AGENCIA-1
Rule scenario: BR-AGENCIA => AC-AGENCIA-2
Rule readiness: ready

- Outcome: Contrato comum de agente: distinguir pedido, admissão, resultado, aprovação e entrega por chave e geração.
- Owner/resolver: Produto e arquitetura CRM. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `mapa-escopo-agente` aceito pela Lead em F0.10 e limites de escopo do CRM; docs/agrelli/plataforma/FONTES.md, docs/agrelli/plataforma/HERMES.md, docs/agrelli/plataforma/PERMISSOES.md e specs/plataforma-agrelli/spec.md. Usar os percursos revalidados em F0.12 e [D4](design.md#d4--colaboração-não-é-autonomia); exigir os aceites documentais no candidato correspondente antes de aplicar. Sem dependência de adapter, sessão real ou gateway específico.
- Produces: agencia
- Write paths: lib/agent-engine/runtimes/contracts.ts, tests/unit/agrelli/agencia.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-AGENCIA-1: mostrar pedido aceito e manter a espera rastreável; AC-AGENCIA-2: preservar evidência sem substituir resultado atual ou enviar.
- Contraste de transporte: repetir os dois AC com vínculos sintéticos distintos, rota direta e rota Hermes preservada; o mesmo contrato por chave e geração não escolhe o executor. Admissão sozinha não vale como resultado, aprovação ou entrega. Sem reconciliação atual de F0.12, suspender e devolver à Lead; retomar após revalidação independente.
- Stop: Suspender sem prova, revisão independente e aceite explícito da Lead de `mapa-escopo-agente`, sem insumos para distinguir AC-AGENCIA-1/2 ou se o consumidor demonstrar depender de integração autenticada que o mapa não cobre. Comunicar a lacuna à Lead antes de mudar precedência ou escopo.
- Resume: Revalidar mapa aceito e demais insumos; distinguir funcionalmente AC-AGENCIA-1 de AC-AGENCIA-2 na mesma versão antes de liberar `agencia`. A prova documental de F0.10 não conta como prova de nenhum dos dois AC.
- RED command and observed failure: conforme relato do autor `ses_d84689ea8ffeishmXhTNxlhxgo`, `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/agencia.test.ts`. AC-AGENCIA-1: direto e Hermes permaneciam `awaiting_admission` com admissão nula; contraste de recibos conflitantes também falhou. AC-AGENCIA-2: após conclusão tardia de B1/g1, B2 permanecia vigente, mas `history` retornava vazio e o conflito histórico não era sinalizado. O bootstrap da porta foi uma prova de abertura separada e não é RED de nenhum dos dois AC.
- Mudança mínima: em `lib/agent-engine/runtimes/contracts.ts`, implementar e validar o contrato BR-AGENCIA na fronteira indicada; comparar os consumidores por duas entradas independentes e registrar a exceção encontrada.
- GREEN command and observed result: conforme o mesmo autor, comando focal acima: AC-AGENCIA-1 em 11/11 com recibo correlacionado, `awaiting_result`, sem inferir resultado, aprovação ou entrega; AC-AGENCIA-2 em 26/26 com B1 no histórico, B2 vigente e replay sem duplicação. Após controles de aprovação/entrega e integridade e refatoração, 56/56 em quatro arquivos (33 focais e 23 regressões de `drain`, `dispatcher-external-mode` e `followup-send-ledger`). TypeScript `--noEmit` e ESLint `--max-warnings 0` focais passaram segundo o autor. Execução reportada sob `openchamber-heavy wait`/`claim` e Bubblewrap, sem egress, credenciais ou fontes graváveis. Sem suíte geral.
- Review candidate identity and reviewer: **aceite técnico D1 da Lead CRM · 2026-12-15.** `agencia`, AC-AGENCIA-1/2, no candidato `385d4ac192846923cded2c513d8ca46b849f95780bbd3e74e31e5b5a2b67d0ff`. PASS independente estático `ses_d84572fd0ffef0zOJiKbomQpHk` (Astra 6.3 medium): conferiu código, asserções, consumidores documentais e estrutura e reconstituiu quatro digests até o aceite F0.12 `dde259b9d23f295e737fe57c128bc7d52d41a41c48a7d704a42355c93d74242e`. Não observou cronologia nem reexecutou testes. Autor: entrada `1dd6a28799ed654b3401fa8bfb0d9dd2dcd99a28aa3389f5fb5ce47ff97424a3`, preflight de adições `6f21da699cd5edc39043064e1a78c3310b4958211e53adfd4356bfa7d6eb52ed`; manifesto do candidato `cbf4d2f4346187852e823c36bd4eb1d07fb09e7201bb3d9643486a007bfcb4cc`. Registro `ses_d84a8d09affeNd1sUPnvCkCqOL`, seleção de despacho `omniroute/cx/gpt-6.2-sol#high` Standard.
- SHA-256 reconfirmados: [contrato](../../../lib/agent-engine/runtimes/contracts.ts) `31597f8f64d4c5b825de408b33733c3887bbb702b53f9c6a78e55253caded878`; [testes](../../../tests/unit/agrelli/agencia.test.ts) `3b5b2e052388c0228fea0083ced35a65afa7b60ca3c3fdd00900ebc14429a68d`. `projectAgency` projeta registros autorizados com geração vigente e executor já vinculados pelo CRM. Não escolhe executor ou fallback, não abre sessão; não há consumidor produtivo, prova de autenticação, durabilidade, suporte nativo ou entrega externa. Os [percursos do mapa](../../../docs/agrelli/plataforma/VISAO.md#dois-percursos-documentais-de-agência-para-f007) conservam seu caráter documental.

## Task 0.08: Mapa de reversão por fluxo

- Depends on: 0.13, 12.08
- Needs: 0.13 => mapa-reversao
- Needs: 12.08 => consumidores
Rule scenario: BR-VIRADA => AC-VIRADA-1
Rule scenario: BR-VIRADA => AC-VIRADA-2
Rule readiness: ready

- Outcome: Validar o mapa de reversão da rota externa aplicável com a prova funcional do consumidor. Entregar `virada` a F12.13, com dono anterior, sucessor, marco de retorno e reconciliação identificados. A saída não condiciona a ativação nem o DEV.
- Owner/resolver: Produto e arquitetura CRM. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: [BR-VIRADA](specs/plataforma-agrelli/spec.md#requirement-mapa-de-reversão-por-fluxo), evidências RED/GREEN por cenário e autorização de leitura do escopo. O ensaio sintético exercita a fronteira do consumidor F12.08, sem presumir rota ativa.
- Produces: virada
- Write paths: none
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-VIRADA-1 prova reversão autorizada pela posição confirmada em nova geração quando não há escrita nova; AC-VIRADA-2 impede retorno simples depois de escrita confirmada e só admite devolução após delta inverso verificado, preservando recibos e sem reenvio. Conferir ambos na mesma rota, versão e candidato.
- Stop: Falta de prova funcional, divergência de escopo ou prova sem identidade do candidato impede a liberação de `virada` para a rota afetada.
- Resume: Revalidar mapa e releituras, distinguir os dois ACs no consumidor e vincular evidências ao registro antes de liberar `virada` a F12.13.
- Fechamento Bridge — F0.08: exigir RED/GREEN por cenário na fronteira de F12.08. O consumidor ensaia reversibilidade antes de ativar, sem consumir `virada`; a prova do mapa não substitui a funcional.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-VIRADA e dos consumidores de virada.

## Task 0.09: Concordância das referências

- Depends on: 0.05
- Needs: 0.05 => fontes
Rule scenario: BR-AUTORIDADE => AC-AUTORIDADE-1
Rule scenario: BR-AUTORIDADE => AC-AUTORIDADE-2
Rule readiness: blocked

- Outcome: Concordância das referências: tornar as decisões encontráveis pelo produtor e pelo consumidor, preservando referências históricas sem presumir uma instalação a migrar.
- Owner/resolver: Produto e arquitetura CRM. Marcelo e responsáveis CRM/CP: restabelecer fonte transversal ou decisão sucessora
- Inputs: mapa prévio e limites de escopo do CRM; docs/agrelli/plataforma/FONTES.md e specs/plataforma-agrelli/spec.md.
- Produces: autoridade
- Write paths: docs/index.md, docs/agrelli/plataforma/FONTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-AUTORIDADE-1: ambos identificam o mesmo destino e o limite de ativação; AC-AUTORIDADE-2: preservar o ADR, apontar a divergência e suspender apenas a mudança conflitante.
- Stop: Bloqueio G1 no desenho. Caso o contrato não possa distinguir as condições de AC-AUTORIDADE-1 e AC-AUTORIDADE-2, ou falte mapa prévio e limites de escopo do CRM, suspender.
- Resume: Marcelo e responsáveis CRM/CP: restabelecer fonte transversal ou decisão sucessora. Revalidar insumos e distinguir por prova AC-AUTORIDADE-1 de AC-AUTORIDADE-2 na mesma versão antes de liberar autoridade.
- Conferência documental: partir de `docs/index.md` e do [delta](specs/plataforma-agrelli/spec.md), reconstruir a decisão nos casos AC-AUTORIDADE-1, AC-AUTORIDADE-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Fechamento Bridge — F0.09: após G1, leitores independentes devem reencontrar a mesma decisão entrando pela Jornada e pela infraestrutura, e o responsável deve verificar precedência do ADR quando o resumo diverge. É prova de navegação, concordância e decisão; não há consumidor executável declarado para esses casos. Sem contrato de prova admitido para AC-AUTORIDADE-1/2 e RED/GREEN por ID, manter fechamento bloqueado.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-AUTORIDADE e dos consumidores de autoridade.

## Task 0.10: Mapa documental de escopo e responsabilidades

- Depends on: none
- Needs: none
- Outcome: Qualificar o mapa documental dos 12 domínios e as referências de escopo e responsabilidades que F0.07 consome. Entregar a tabela existente enriquecida e o rastreio dos dois casos de agência em uma única seção de `VISAO.md`, distinguindo evidência de fonte de afirmação sobre runtime.
- Owner/resolver: Produto e arquitetura CRM respondem pela suficiência do insumo; um autor documental escreve, um revisor independente em contexto novo reconstitui o consumo e a Lead aceita ou devolve o resultado. Dúvida material ou nova autoridade volta à Lead e ao dono de produto/arquitetura.
- Inputs: `docs/agrelli/plataforma/VISAO.md`, `docs/agrelli/plataforma/FONTES.md`, `docs/agrelli/plataforma/HERMES.md`, `docs/agrelli/plataforma/PERMISSOES.md`, `lib/navigation/catalogo.ts`, `lib/navigation/registry.ts`, `lib/navigation/analytic.ts`, `lib/navigation/interface.ts` e `openspec/changes/consolidar-plataforma-agrelli/specs/plataforma-agrelli/spec.md`. Os documentos são fontes em leitura, salvo a seção de saída; não há consumo de `mapa` nem de uma execução autenticada.
- Produces: mapa-escopo-agente
- Write paths: docs/agrelli/plataforma/VISAO.md
- Exclusions: AGENTS.md, lib, app, components, tests, supabase, openspec
- Shared resources: none
- Acceptance: `VISAO.md`, seção [mapa de cobertura no checkout](../../../docs/agrelli/plataforma/VISAO.md#f001--mapa-de-cobertura-no-checkout): 12 domínios únicos, cada um com público, entrada, responsável, resultado mensurável, fonte verificável e classificação de destino observado no código ou lacuna (incluindo entrada parcial). A mesma seção permite seguir, nos dois casos de F0.07, as cinco etapas, suas responsabilidades, a chave/geração, o resultado esperado e o efeito que não se infere. A [subseção dos AC de navegação](../../../docs/agrelli/plataforma/VISAO.md#provas-pendentes-de-navegação-não-substituídas-pelo-inventário) e os demais bytes externos ao trecho autorizado permanecem intactos.
- Stop: Suspender se faltar fonte ou responsável para uma fronteira material de agência, se só for possível completar um domínio inventando atribuição ou destino, se surgir necessidade de navegação autenticada para suprir F0.07, ou se houver deriva no grupo congelado ou escrita concorrente em `VISAO.md`. Uma lacuna de destino explicitamente fundamentada não impede o mapa. Não ampliar para F0.01, mudar regras ou reservar integração externa.
- Resume: Revalidar fontes, preflight e exclusividade do arquivo após conciliar a divergência; repetir a mesma conferência documental e seus controles no candidato. Só depois do parecer de revisor novo sem autoria e aceite explícito da Lead disponibilizar `mapa-escopo-agente` a F0.07, sem aceitar F0.01, F0.05 ou `agencia`.
- Reserva futura: apenas a tabela e o texto de apoio entre o título do mapa e a subseção dos AC de navegação, sem criar arquivo ou lista de tarefas. O caminho inteiro é reservado pelo DAG, portanto serializar qualquer escrita em `VISAO.md` com F0.01. Nenhuma reserva de runtime ou execução nasce deste refinamento.
- Método de prova documental: confrontar o catálogo e suas projeções de registro, busca, grupos e filtros (inclusive `interface.ts`); classificar evidência literal, hub/projeção ou lacuna, sem usar presença ou ausência de menu como prova de permissão. Por exemplo, `/app/crm` é hub; `/app/settings/billing` não é prova de caixa. Conservar o resultado mensurável como expectativa de verificação, sem inventar medição ou status. Registrar caminho e símbolo/linha ou âncora por domínio e confrontar fontes que divergem, sem criar outra matriz fora da seção.
- Dois percursos na mesma seção, com chaves e gerações fictícias: (AC-AGENCIA-1) pedido correlacionado → admissão registrada → espera rastreável, com resultado, aprovação e entrega ainda ausentes; não tratar recibo de admissão como resposta ou envio. (AC-AGENCIA-2) conclusão de outra geração → evidência preservada na geração de origem → resultado atual mantido, sem transferir aprovação ou disparar entrega. Identificar a responsabilidade existente do CRM, do runtime e do executor da rota conforme HERMES/PERMISSOES, sem conceder direitos. Os percursos são oráculos documentais, não prova dos AC funcionais e não chamam serviços.
- Prova e reaceite: o autor coteja estrutura, links e conteúdo, registra diferenças observáveis na pré-imagem (a tabela não tem fonte por domínio nem os dois percursos) e confere os mesmos requisitos no texto entregue. O revisor percorre a entrada pelo mapa produtor e pelo microcontrato consumidor, sem gabarito: exige os 12 domínios, as duas reconstruções, a recusa de classificar admissão como entrega e a conservação do resultado atual no caso de geração antiga. Compara os bytes fora do trecho e devolve PASS/ADJUST com fontes, lacunas e identidade do candidato. Sem RED de produto ou `policy_test` emprestado de AC-MAPA/AC-AGENCIA; se o gate de fechamento global do bundle exigir evidência que não comporte a prova documental real, a Lead reconcilia esse item antes de fechar a mudança, sem fabricar execução.
- Pré-imagens: grupo de 9 entradas acima, SHA-256 agregado `ed22cdd26145b087d86f11a8fe02a4ee52f19f0137c362ab599ecb4e15a4799d`; único destino `VISAO.md` SHA-256 `efca3e7e244b2b1a093f03a889d741b873d20e68fd686df61212004aee34931c`. Agregar em ordem por caminho relativo com `caminho UTF-8 + NUL + SHA-256 hexadecimal do arquivo + LF`. O resultado futuro deve preservar as oito entradas de leitura e comprovar o delta da seção a partir desta pré-imagem.
- Review candidate identity and reviewer: **aceite documental R1 concedido pela Lead** no candidato pré-registro `125504baa545d5b9f25de93616263b0e1fdcc508a93f588250e704d32be8be02`. Autor `ses_d84faac64ffe33jISCEzbLUfYD`; ADJUST independente `ses_d84f4db84ffe0zXhOxTsb7oDyN`. R1 corrigiu apenas [VISAO.md:60](../../../docs/agrelli/plataforma/VISAO.md#L60), explicitando mostrar o estado de pedido aceito **e** manter a espera rastreável. PASS independente `ses_d84dc2a15fferSc2ObZmomeDkK`: 12 domínios, 45 links no documento, 20 rotas cotejadas e dois percursos; a geração anterior preserva evidência sem substituir a atual. `VISAO.md` SHA-256 `59e67c352f9ea69d0fc953fccf8c43782240c65bc96664127a3449ab46ca6de8`; grupo de 9 entradas no candidato R1 `32be3b04049c2cc699b0ad91ba8fb7a2f9ef6ac309abdda59da69705ca1e10d7`. Libera somente `mapa-escopo-agente`; os três AC de F0.01, os AC funcionais de F0.07 e a conciliação dos contratos de Yasmim seguem pendentes. Sem prova nova de produto ou efeito externo neste registro.

## Task 0.11: Fluxo documental do copiloto

- Depends on: none
- Needs: none
- Outcome: Fluxo privado de Yasmim descrito por Atendimento somente na seção final [Fluxo completo do copiloto](../../../docs/agrelli/plataforma/YASMIM.md#fluxo-completo-do-copiloto), linhas 29–33 da pré-imagem, do título até EOF.
- Owner/resolver: Atendimento é o único autor futuro dessa seção. A Lead CRM controla a janela do arquivo inteiro e a liberação após revisão; este plano não concede a reserva.
- Inputs: [D4](design.md#d4--colaboração-não-é-autonomia), [papéis](../../../docs/specs/16-spec-tres-papeis-do-agente.md), [caso privado](specs/copiloto-yasmim/spec.md#requirement-chat-privado-do-atendente) e insumo de Atendimento já recebido. SHA-256 inicial do arquivo `fd81c04965d4d7e673028a092f8cd82d2d7473f953893209f0bdf24c5676d7d2`; prefixo literal até a linha 28 inclusive `cab7db5784c0178c25cc21596c4dab666be0338581aaf8f63610138703fd90bf`.
- Produces: fluxo-copiloto-privado
- Write paths: docs/agrelli/plataforma/YASMIM.md
- Exclusions: AGENTS.md, openspec, app, lib, tests, docs/agrelli/plataforma/VISAO.md, docs/agrelli/plataforma/HERMES.md, docs/agrelli/plataforma/PERMISSOES.md
- Shared resources: docs:yasmim
- Acceptance: Preservar prefixo byte a byte, título, exemplo sintético, três papéis (conversador, verificação, operador) e obrigação sem esperar nova chamada. Distinguir identidade permanente, sessões de dois casos, pedido autenticado explícito sob posse humana, fontes, lacunas e próximo passo, menção comum inerte, revogação e sessão cruzada negadas. Explicar a rota direta exclusiva sem fallback, rascunho separado só publicável, invalidação inclusive em curso, retorno antigo sem substituir o atual e zero envio.
- Stop: Sem concessão exclusiva expressa, SHA divergente, outro escritor ou leitores F7.01–10 ativos, parar. Não editar o prefixo, os contratos CRM ou as provas anteriores. Tratar as divergências de rota nos documentos externos como pendência de F0.12.
- Resume: Lead reconfirma pré-imagem, manifesto com `YASMIM.md` presente, preflight e ausência de consumidores concorrentes antes de reservar. Após escrita, conferir diff por seção, SHA do prefixo, links da seção nos dois sentidos, candidato e revisão independente nova; registrar o novo SHA e liberar explicitamente a janela antes de qualquer leitura dependente.
- Prova documental: sem RED artificial. Não aceitar por ela AC funcionais de F7–F9; o fechamento Bridge continua sujeito às Condições de uso, inclusive a prova do consumidor por ID.
- Aceite documental da Lead CRM no candidato `40717c3ccb2b5634af80c15549b563551351a4c4adeb8ecbdbd2906919d94088`: autor Atendimento `ses_d8492a789ffeom6S65EkWN6Uvi` / `msg_27b71c1c4001dBv0gCRHoItVVE`; PASS independente `ses_d848c9219ffe6MKfFshTQ7VyW3` / `msg_27b750e9e001hwSxNeiwq6oRLH`. A Lead encerrou a janela exclusiva `docs:yasmim` com a devolução da autoria.
- Evidência aceita: [YASMIM.md, linhas 29–53](../../../docs/agrelli/plataforma/YASMIM.md#L29-L53), SHA-256 final `3e354d7c3da49db6923b0012b0ce19cf997ea09307111292549809670cf30c00`, prefixo até 28 intacto conforme o insumo acima. Casos A/B/A, veto em geração em curso, posse humana, três papéis, zero envio; seis links na seção e oito no arquivo. Libera só `fluxo-copiloto-privado`. Não comprova o comportamento, o suporte nativo, F0.12 ou o aceite integrado de D4.

## Task 0.12: Reconciliação dos contratos de agência

- Depends on: 0.10, 0.11
- Needs: 0.10 => mapa-escopo-agente
- Needs: 0.11 => fluxo-copiloto-privado
- Outcome: Contratos ativos do CRM e referências de entrada coerentes com D4, mapa revalidado nos bytes sucessores e provas afetadas reconciliadas antes de aplicar F0.07.
- Owner/resolver: Arquitetura CRM, autor único fora de YASMIM.md. A Lead integra os dois percursos após parecer independente; decisão transversal ausente retorna ao dono sob G1.
- Inputs: [D4](design.md#d4--colaboração-não-é-autonomia), [BR-AGENCIA](specs/plataforma-agrelli/spec.md#requirement-contrato-comum-de-agente), [BR-RUNTIME e BR-PONTE](specs/agentes-governados/spec.md), fontes e grupo de nove entradas de F0.10 R1, fluxo F0.11 aceito, PRD J2, DADOS, RUNBOOKS e Spec 16. Congelar hashes dos insumos, ampliar manifesto aos caminhos pertinentes e repetir preflight antes de aplicar.
- Produces: contratos-agencia-revalidados
- Write paths: docs/agrelli/plataforma/VISAO.md, docs/agrelli/plataforma/HERMES.md, docs/agrelli/plataforma/PERMISSOES.md, docs/agrelli/plataforma/README.md, docs/agrelli/plataforma/FONTES.md, docs/agrelli/plataforma/TESTES.md, ARCHITECTURE.md, docs/agrelli/infraestrutura/SDD.md, docs/agrelli/camadas-de-dados-e-integracoes.md
- Exclusions: docs/agrelli/plataforma/YASMIM.md, AGENTS.md, openspec, app, lib, tests, supabase
- Shared resources: docs:yasmim, docs:agencia-crm
- Acceptance: Corrigir [VISAO:55,69](../../../docs/agrelli/plataforma/VISAO.md#dois-percursos-documentais-de-agência-para-f007) e [HERMES:7,9,16,25](../../../docs/agrelli/plataforma/HERMES.md#responsabilidades-e-identidade): rota de Yasmim direta; gateway, perfil e Thor apenas onde Hermes governa. Separar em [PERMISSOES](../../../docs/agrelli/plataforma/PERMISSOES.md#verificação-no-servidor) a autoridade do CRM no atendimento do diagnóstico delegado e dos privilégios sobre perfis. Preservar os controles e os dois casos de agência com cinco etapas e a espera rastreável.
- Referências: revisar README:18,40, FONTES:16,38, ARCHITECTURE:56, infraestrutura/SDD:84 e camadas:192 pelo mapa de rotas, TESTES pelo caso privado e pelas regressões nas demais rotas. Ajustar só orientação ativa divergente; justificar as ainda válidas. Preservar registros de origem, ADRs e resultados históricos. Confrontar também a entrada por docs/index.md, PRD J2, DADOS, RUNBOOKS, Spec 16 e o fluxo de Atendimento, em leitura.
- Prova documental: refazer no sucessor a conferência F0.10 dos 12 domínios, destinos, links e dois percursos com os nove hashes recalculados, sem substituir o recibo R1. Conferir novamente as referências alteradas de inventário F0.03, permissões, integrações e testes contra seus consumidores; mapear por ID a prova ainda válida e repetir a afetada na versão reconciliada. Partir do produtor CRM e da entrada do atendente, incluindo acesso direto aos contratos: ambos devem distinguir rota, autoridade, revogação, incerteza e efeitos vedados. Conferir strict, planning, DAG, links, preflight e candidato. Sem RED artificial ou crédito funcional; vale a lacuna de fechamento Bridge das Condições de uso.
- Stop: Divergência material, perda de evidência, nova superfície, mudança de gate, prova necessária indisponível ou concorrência nos documentos ou insumos, inclusive F0.01, F0.09 e F12.11. Não consumir pré-imagem em edição nem liberar F0.07 pelo aceite histórico.
- Resume: Reconciliar com os donos, recongelar entradas e revalidar as provas afetadas. Exigir parecer independente novo e aceite da Lead do conjunto, inclusive F0.11, antes de liberar a saída; registrar hashes sucessores e liberar reservas.

- **Aceite integrado documental da Lead CRM · 2026-12-15.** `contratos-agencia-revalidados` com os insumos F0.10/11 no candidato `dde259b9d23f295e737fe57c128bc7d52d41a41c48a7d704a42355c93d74242e`; autor `ses_d847eaac8ffeTF5PyMQj2oTBc0` (Sol 6.2 high) e PASS independente de `ses_d8471e707ffeSIeCyQvnLjQf7g` (Astra 6.3 medium). O autor informou a sequência `8539e66c07de58fedb3fc45870a495bf39586b2d083692f0f776b28991104b04` → manifesto aditivo 145→161, `6ad8fc66031bec2779efadac6d25bce404f6e829086e32267d641a3ac21f3967` → candidato reconciliado, reconfirmado neste registro. O revisor não reproduziu as pré-imagens integrais dos documentos; o aceite vincula os bytes sucessores, sem substituir os recibos de F0.10/11. Registro: `ses_d84a8d09affeNd1sUPnvCkCqOL`, despacho `omniroute/cx/gpt-6.2-sol#high` Standard conforme `piloto-v2`.
- **Evidência documental sucessora.** Nove documentos, 16/16 hashes de reúso F0.03, mapa com 12 domínios e 20 rotas, dois percursos conferidos pela entrada [Plataforma](../../../docs/agrelli/plataforma/README.md) e pela entrada [Atendimento](../../../docs/agrelli/plataforma/YASMIM.md#fluxo-completo-do-copiloto). Agregado do grupo de nove entradas F0.10, calculado pela fórmula histórica: `79eb6a16a6d843caa7122f9b2013efb195ecb69867d8f6b555451cbfe677aa88`. YASMIM.md intacto: `3e354d7c3da49db6923b0012b0ce19cf997ea09307111292549809670cf30c00`.
- SHA-256 sucessores (`docs/agrelli/plataforma/`): `VISAO.md` `0055b6eecda548edf99663b3b7b863693536629a974c311933f9d168014e55f0`; `HERMES.md` `f7a7503689e57e42b913c3a1e5fab7b99e4973c2dc06f20d0ef83fca73903e9b`; `PERMISSOES.md` `83fdeacd09a64958558dc01973970ecf6382968328afcc003cc4c2dd1be61765`; `README.md` `db3c5fda584bc2d45b3af6dcde808ba5493eb8c9e2c5105831555d437e31415d`; `FONTES.md` `7f634fdafc39e58f2a165601648d7b29631d82529fcbd79b4bfb91d64c28a5cd`; `TESTES.md` `626068c295699fcf28e99aa4eb81333293ecb445718e0e78f4ccfceb8e16aaad`.
- Outros SHA-256 sucessores: `ARCHITECTURE.md` `ce8c2a9ffb6596228631c577e13bdb132c68251fddcee0d980ce177a488bd1fa`; `docs/agrelli/infraestrutura/SDD.md` `698239f8237a4472214d1269c07b894e0e3273c2c61b94ec727d663a0dc963c5`; `docs/agrelli/camadas-de-dados-e-integracoes.md` `938344eb3831dec42b1cb53e115db338c54cbaf169d05dbf6d3f4439bf1134ec`.
- **Checkpoint.** Somente F0.12 baixada. Para o TDD de [F0.07](#task-007-contrato-comum-de-agente), a Lead reconfirma `mapa-escopo-agente` e `contratos-agencia-revalidados`, candidato e preflight, reserva exclusiva dos dois destinos e mandato próprio. O autor deverá observar RED comportamental e GREEN dos dois AC, com vínculos sintéticos de rota direta e Hermes e sem sessão ou gateway real: só admissão mostra pedido aceito e espera rastreável; conclusão de outra geração preserva a evidência sem substituir o resultado vigente ou enviar. Aplicam-se tipos, lint, regressão do recorte e revisão independente de D1. Sem prova funcional, não liberar `agencia` nem iniciar sucessores.

## Task 0.13: Preparação documental do mapa de reversão

- Depends on: 0.04
- Needs: 0.04 => fluxos
- Outcome: Preparar mapa revisável de reversão da rota de mensageria aplicável, incluindo dono anterior e sucessor, escopo, posição, gerações, efeitos em trânsito e contingência. A saída instrui F12.15 sem comprovar atividade da rota.
- Owner/resolver: Produto e arquitetura CRM; divergências de autoridade voltam à Lead e aos donos sob G1 e G6.
- Inputs: inventário de fluxos e evidência de escopo; [transição](../../../docs/agrelli/plataforma/TRANSICAO.md), [runbooks](../../../docs/agrelli/plataforma/RUNBOOKS.md) e [BR-VIRADA](specs/plataforma-agrelli/spec.md#requirement-mapa-de-reversão-por-fluxo). Tratar o roteiro antigo de banco como histórico.
- Produces: mapa-reversao
- Write paths: docs/agrelli/plataforma/TRANSICAO.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: o leitor encontra donos, marcos, recibos, posições, ponto antes da primeira escrita, delta após escrita confirmada e contingência da rota. O mapa explicita as provas funcionais por executar, sem contar como AC-VIRADA-1/2, autorização ou evidência de atuação de um escritor vivo.
- Stop: Fonte contraditória ou sem dono/limite explícito no escopo afetado; não inferir autoridade nem prometer retorno automático.
- Resume: Conciliar a fonte com os donos e revisar os dois contrastes e limites antes de liberar `mapa-reversao`. Não exige aceites de F0.08 ou F12.08.
- Conferência documental: resolver ligações produtor/consumidor, revisar os dois contrastes de reversão e obter revisão independente do mapa, sem RED artificial.

## Task 1.01: Qualificação do SQL de origem

- Depends on: 0.02
- Needs: 0.02 => legado
Rule scenario: BR-SCHEMA => AC-SCHEMA-1
Rule scenario: BR-SCHEMA => AC-SCHEMA-2
Rule readiness: ready

- Outcome: Qualificação do SQL de origem: apurar por objeto DDL, funções, triggers, índices, políticas, grants e pré-requisitos no PGlite, distinguindo SQL PostgreSQL de serviços Supabase.
- Owner/resolver: Responsável técnico de persistência. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado; docs/agrelli/plataforma/ADR-PGLITE.md e specs/pglite-central/spec.md.
- Produces: schema
- Write paths: lib/persistence/compatibility.ts, package.json, pnpm-lock.yaml, tests/unit/agrelli/schema.test.ts, docs/agrelli/plataforma/TESTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pnpm:lock, pglite:fixture
- Acceptance: AC-SCHEMA-1: relatório por objeto no recorte isolado, com marcadores de commit/rollback, índice, trigger e assinatura no catálogo reaberto; identificar transformações se observadas (nenhuma neste recorte). AC-SCHEMA-2: registrar dependência impeditiva de `auth.uid()` e serviços de origem, sem identidade artificial. O recorte não comprova aplicação integral do baseline ou paridade de RLS.
- Stop: Caso o contrato não possa distinguir as condições de AC-SCHEMA-1 e AC-SCHEMA-2, ou falte baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SCHEMA-1 de AC-SCHEMA-2 na mesma versão antes de liberar schema.
- Contrastes registrados: marcador confirmado persiste e rollback não; índice homônimo com chave errada e trigger desabilitado mudam o diagnóstico; a chamada de `emit_event` sem `auth.uid()` falha sem escrever. A falha de aplicar o baseline integral sem `public.vector` foi diagnóstico separado. O resumo disponível não comprova uma execução cronológica completa de RED por cenário.
- GREEN registrado: ensaio [qualificação local do SQL](../../../docs/agrelli/plataforma/TESTES.md#qualificação-local-do-sql-de-origem), `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/schema.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts --maxWorkers=1 --no-cache`. Três casos de SQL e 42 de composição, com revalidação focada e regressão de 45 casos registradas em [tasks.md](tasks.md). A qualificação F1.01 não registra extensões opcionais no ensaio.
- Review candidate identity and reviewer: [registro histórico em tasks.md](tasks.md) vincula o parecer `deleg_33083e1d` ao candidato `dfd5b1c36f136f65502bb999a321bc11d5b77f0197c3fec498f66424775b1980`, e a revalidação de 45 casos ao candidato `2ecc45c2ea15d5ae312781501ab8d44c6f7b267070ab55b13cd55d3555d24988`. Não transferir o parecer para bytes posteriores.

## Task 1.02: Semântica das extensões

- Depends on: 1.01
- Needs: 1.01 => schema
Rule scenario: BR-EXTENSOES => AC-EXTENSOES-1
Rule scenario: BR-EXTENSOES => AC-EXTENSOES-2
Rule scenario: BR-EXTENSOES => AC-EXTENSOES-3
Rule readiness: ready

- Outcome: Semântica das extensões: validar no PGlite versões fixadas, schemas e operações realmente usadas: vetores, fila PGMQ, UUID, criptografia e busca por trigramas, sem serviço Supabase.
- Owner/resolver: Responsável técnico de persistência. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado; docs/agrelli/plataforma/ADR-PGLITE.md e specs/pglite-central/spec.md.
- Produces: extensoes
- Write paths: lib/persistence/extensions.ts, package.json, pnpm-lock.yaml, tests/unit/agrelli/extensoes.test.ts, docs/agrelli/plataforma/TESTES.md, docs/agrelli/plataforma/SDD.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pnpm:lock, pglite:fixture
- Acceptance: AC-EXTENSOES-1: habilitar somente a capacidade verificada; AC-EXTENSOES-2: bloquear a capacidade e apontar a consulta incompatível; AC-EXTENSOES-3: só a mensagem confirmada reaparece, com o mesmo ID, sem dupla leitura durante a reserva e sem reentrega após arquivar e reabrir.
- Stop: Caso o contrato não possa distinguir as condições de AC-EXTENSOES-1, AC-EXTENSOES-2 e AC-EXTENSOES-3, ou falte baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado, suspender.
- Resume: Revalidar as versões npm e SQL, os módulos registrados e os três cenários (AC-EXTENSOES-1/2/3), incluindo o ciclo PGMQ, se houver mudança nos insumos que sustentam extensoes.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/extensoes.test.ts`. RED observado: catálogo vazio; preparo aceitava classe de cosseno, schema, funções de bytes e arquivo ausentes ou incorretos. Rodada 1: `send` curto sem implementação e `digest` incompleto também eram aceitos. O teste de instalação com três vetores foi repetido contra a pré-imagem após isolar norma zero (ver TESTES.md).
- Saída consumível: `lib/persistence/extensions.ts` exporta `databaseExtensions` para registro em cada abertura e `installExtensions(db)` para preparação explícita com transação própria. [SDD](../../../docs/agrelli/plataforma/SDD.md#extensões-e-fila-local-f102) e [provas](../../../docs/agrelli/plataforma/TESTES.md#extensões-e-fila-pglite). F1.03 usa o primeiro na abertura; F1.05 possui a fronteira de preparação/migração. O ensaio PGMQ não libera worker ou entrega externa.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/extensoes.test.ts`. Rodada 1: `pnpm test:unit --no-cache --maxWorkers=1 --reporter=verbose` com os arquivos de extensões, schema e porta: 12 de extensões e 45 anteriores passaram; lint e tipos focados com saída zero. Não equivale à suíte geral.
- Prova específica: Conferir pgvector(1536), IVFFlat e classe de cosseno, pg_trgm, UUID nativo, pgcrypto e fila PGMQ sintética (rollback, reabertura, reserva, reentrega e arquivo). Registrar as extensões no runtime e instalar por SQL idempotente somente na inicialização explícita. Provar a recusa sem a classe de operador mesmo com a extensão instalada. Sem consumidor real.
- Review candidate identity and reviewer: primeiro parecer `deleg_1865b78d` pediu duas correções; `deleg_c337de58` aprovou ambas na rodada 1 vinculada ao candidato técnico `3b5f14fe7d0e443d81ea6b45da82bdec9b7bc37865df8a19f2c4b0d7e0c54a42` em [tasks.md](tasks.md). O digest antecede a consolidação documental.

## Task 1.03: Proprietário exclusivo do diretório

- Depends on: 1.02, 1.11
- Needs: 1.02 => extensoes
- Needs: 1.11 => porta-dados
Rule scenario: BR-PROPRIETARIO => AC-PROPRIETARIO-1
Rule scenario: BR-PROPRIETARIO => AC-PROPRIETARIO-2
Rule readiness: ready

- Outcome: Proprietário exclusivo do diretório: permitir, no PGlite, somente uma geração com escrita por volume persistente identificado e impedir inicialização vazia acidental.
- Owner/resolver: Responsável técnico de persistência. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: fixtures sintéticas e diretório PGlite persistente de ensaio autorizado, com marcador confirmado e capacidades exigidas; docs/agrelli/plataforma/ADR-PGLITE.md, docs/agrelli/plataforma/SDD.md e specs/pglite-central/spec.md. O baseline Supabase não é bootstrap deste ensaio.
- Produces: proprietario
- Write paths: lib/persistence/owner.ts, lib/persistence/adapters/pglite.ts, lib/persistence/adapters/pglite-inspection.ts, workers/data-service.ts, tests/unit/agrelli/proprietario.test.ts, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pglite:fixture, data:service
- Acceptance: AC-PROPRIETARIO-1: o proprietário e adaptador reais, via porta de F1.11, reabrem o volume sintético esperado, registram `databaseExtensions`, conferem identidade, versão e capacidades no catálogo real e recuperam o marcador confirmado antes de admitir tráfego. AC-PROPRIETARIO-2: exercitar separadamente concorrente com escrita ainda possível, volume ausente, volume incorreto e catálogo incompatível mesmo com módulos registrados. Cada recusa mantém a porta indisponível e não cria, modifica persistentemente ou repara volume, nem muda o destino. Não usar `installExtensions` como verificação.
- Stop: Suspender a tarefa se faltar porta ou catálogo de módulos aceito, volume sintético de ensaio autorizado, ou se abertura/readiness depender de migração automática, acesso real ou outro escritor.
- Resume: Reconferir entradas, manifesto e preflight do candidato; repetir AC-PROPRIETARIO-1/2 e os controles de volume incorreto e capacidades ausentes na mesma versão antes de liberar proprietario.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false node node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache tests/unit/agrelli/proprietario.test.ts`. Saída 1 sobre a pré-imagem de F1.11 ligada ao PGlite direto: um controle de reabertura passou e nove asserções falharam pela política esperada. Identidade/versão, módulo ausente e singleton ausente alteraram o digest físico; marcador, capacidade parcial e orçamento foram admitidos; caminho ausente foi criado; a tentativa concorrente obteve o bloqueio. Primeira execução com leitura de arquivos concorrente também atingiu `EMFILE`, eliminado ao tornar o oráculo sequencial; não usado como RED dos casos afetados.
- Mudança mínima aprovada pela Lead: manter bloqueio do inode do diretório via `flock` e descritor Linux do início da inspeção até o fechamento da sessão PGlite gravável. Inspecionar o mesmo volume com `BaseFilesystem` público do PGlite: ler a origem com descritores somente leitura e materializar apenas arquivos editados em camada volátil com limites de bytes e entradas. Descartá-la por inteiro, inclusive em falha ou limite, antes da abertura gravável. O catálogo interno `agrelli_persistence.volume_state` contém `singleton boolean` fixado em `true`, `database_id text`, `schema_version integer` positivo e `marker text`. A preparação explícita futura é a produtora; aqui apenas a fixture grava. A porta recebe expectativas independentes de infraestrutura e capacidades verificadas no catálogo do volume; nunca instalar ou migrar na reabertura.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache tests/unit/agrelli/proprietario.test.ts tests/unit/agrelli/schema.test.ts tests/unit/agrelli/extensoes.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts`. Vitest 4.1.11, saída 0: 68/68 em 117,89 s (11 F1.03, 3 F1.01, 12 F1.02, 42 F1.11). AC-PROPRIETARIO-1 recuperou marcador e escrita confirmada após fechar e reabrir. AC-PROPRIETARIO-2 verificou recusas por identidade, versão, marcador, singleton ausente, extensão não instalada, capacidade parcial, orçamento, caminho ausente e concorrente real (prova pelo serviço em outro processo e por flock, com o titular ainda gravável); o contraste de atime também passou. Sandbox Linux por namespaces, sem rede, entradas somente leitura, ambiente explícito `TEST_LOAD_LOCAL_ENV=false` e `envDir: false`, scratch tmpfs limitado e cgroup. Aviso de compatibilidade futura do loader nativo do Vite.
- Prova específica: Abrir e reabrir PGlite em diretórios sintéticos com marcador e catálogo controlados, variando versão incompatível e capacidade ausente em casos separados, apesar de `databaseExtensions` registrado. Conferir decisão da porta e releitura independente do marcador, catálogo e estado persistente antes/depois das recusas; no volume ausente, conferir que o caminho continua ausente. Na disputa, distinguir efeitos do dono válido de qualquer efeito do processo recusado. Fábrica instrumentada sozinha não prova BR-PROPRIETARIO.
- Tipos e lint do candidato: `node node_modules/typescript/bin/tsc --project /scratch/tsconfig-check.json --noEmit --incremental false`: saída 0. A configuração descartável estendeu `tsconfig.json`, declarou `types: ["node"]` e incluiu persistência, worker e teste de F1.03. A primeira tentativa da configuração descartável omitia os tipos Node e falhou; não houve mudança no `tsconfig.json` do projeto. `node node_modules/eslint/bin/eslint.js --max-warnings 0 lib/persistence/owner.ts lib/persistence/adapters/pglite.ts lib/persistence/adapters/pglite-inspection.ts workers/data-service.ts tests/unit/agrelli/proprietario.test.ts`: saída 0, com aviso do plugin Next sobre falta de `pages/` no sandbox focal. A primeira execução da contraprova do serviço filho atingiu o limite de threads antes de importar o código; a repetição com pools limitados e cgroup ajustado passou.
- Review candidate identity and reviewer: provas focais e revisões vinculadas aos digests de cada rodada. O aceite da Lead se refere aos bytes de produto e de prova do candidato pré-checkpoint explicitado abaixo. Suíte geral, carga/recuperação de referência e ativação não verificadas nesta tarefa.
- Diagnóstico de admissão em 2026-12-15: PGlite 0.6.3, `PGlite.create(dataDir, { extensions, startParams: [...PGlite.defaultStartParams, '-c', 'default_transaction_read_only=on'] })`, apenas `SELECT` e `close()`. O volume sintético tinha 976 arquivos. O marcador confirmado reapareceu, `transaction_read_only=on` e `pgcrypto` registrado no motor continuou ausente do catálogo. Mudaram dez arquivos após fechar, inclusive `global/pg_control` e WAL. Em ensaio separado dentro da mesma execução, `flock` sobre o descritor do diretório retornou 0/77/0 entre processos (aquisição, recusa enquanto o descritor permaneceu aberto, aquisição após liberação). Saída 0 da sondagem; não é RED/GREEN do produto nem prova de AC pela porta.
- Regressão histórica das entradas, anterior ao GREEN de F1.03 acima: `TEST_LOAD_LOCAL_ENV=false node node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache tests/unit/agrelli/schema.test.ts tests/unit/agrelli/extensoes.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts` (Vitest 4.1.11, configuração do repo com `envDir: false`, sandbox sem rede e sem segredos, arquivos de entrada somente leitura). Saída 0, 57/57 em 90,93 s (3 schema, 12 extensões, 42 porta); aviso de compatibilidade futura do loader nativo. A tentativa histórica com `--configLoader runner` parou na configuração, que usa `__dirname`; nenhuma asserção executou nela. Esta execução não incluiu testes de F1.03 nem a suíte geral.
- Diagnóstico anterior à retomada: `READ ONLY` bloqueia DML, mas não a escrita interna do motor. A opção `pgDataProxyFs.readOnly` do pacote chama `copyDir` recursivamente e duplica o PGDATA inteiro em memória. `noInitDb` retorna antes de iniciar o SQL. O refinamento aprovado acima responde à lacuna de isolamento e fixa o contrato da versão lógica e do marcador. Não há candidato anterior a reutilizar.
- **Correção 1/5 — RED contra `96d5a2cb5531f56ee69e407644ffa8822acabeafe6193efe69af65eb8c16f601`:** `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache tests/unit/agrelli/proprietario.test.ts -t 'rodada 1'`. Saída 1, três falhas esperadas, um controle aprovado, 11 casos fora do filtro. A porta admitiu PGMQ sem `pgmq.format_table_name(text,text)` embora o envio da fixture falhasse com `42883`; admitiu `default_transaction_read_only=on` embora a escrita falhasse com `25006`; e a nova tentativa no mesmo processo não recuperou a posse depois da falha antes de montar NodeFS. O controle de fechamento incerto já retinha a posse enquanto o titular podia escrever. O manifesto desta rodada vincula também as configurações efetivas de teste, types e lint.
- **Correção 1/5 — causa e contraste:** verificar o helper no catálogo sem instalar nem executar trabalho de fila na admissão; inspecionar a configuração padrão das duas aberturas, recusar o modo somente leitura e só então executar o atestado em uma transação somente leitura. No driver fixado, o hook de montagem gravável distingue a falha anterior à montagem de uma geração cujo encerramento não está comprovado; só a primeira pode liberar na falha de abertura.
- **Correção 1/5 — GREEN:** repetir o comando de GREEN acima, com a mesma configuração e isolamento. Saída 0, 72/72 em 110,11 s (os 68 casos anteriores mais quatro contrastes da rodada). A porta recusou PGMQ sem o helper e a base configurada como somente leitura; o digest físico permaneceu igual nos dois casos. A tentativa após falha anterior à montagem recuperou a posse e gravou; no controle em subprocesso, o titular gravou após o fechamento incerto, `flock` do concorrente retornou 77 e o próximo titular leu a escrita depois do encerramento. Typecheck e lint focais com os mesmos comandos acima, saída 0; a primeira tentativa do typecheck da rodada detectou uma importação de tipo não exportado, substituída pelo tipo da assinatura pública de `NodeFS.init` antes da repetição integral. Sem suíte geral, prova de interrupção abrupta ou ativação. Escritas liberadas para nova revisão independente.
- **Correção 2/5 — fecho PGMQ:** fonte `@electric-sql/pglite-pgmq@0.1.3`, `dist/pgmq.tar.gz` SHA-256 `b39942aa84effd7eaa87617a6dd3ff98bbae2fd111595a53a513b8671b90aa90`, SQL `share/postgresql/extension/pgmq--1.13.0.sql`. `create` delega a `create_non_partitioned`, que usa `format_table_name`, `validate_queue_name`, `acquire_queue_lock` e `meta`; `send` de dois argumentos delega à variante de quatro. `send`, `read`, `set_vt` e `archive` usam `format_table_name`; `read` e `set_vt` retornam `message_record`. Atestar presença e retorno das funções, colunas usadas e valor padrão necessário em `meta`, além do tipo composto. A admissão usa só consultas de catálogo; não executa o ciclo, nem promete a integridade das tabelas dinâmicas de uma fila arbitrária.
- **Correção 2/5 — RED contra `783bddc324ac02fb4dacfcc221ec82f01e8a89e8caa4823c7bd5e2f78f4a1926`:** mesmo comando focal da rodada anterior com `-t 'rodada 2'`. Saída 1 em 33,87 s: cinco asserções de porta falharam por admitir o volume com assinatura pública presente e dependência degradada; 15 casos ficaram fora do filtro. Oráculos da fixture: `create_non_partitioned`, validação e bloqueio ausentes deram `42883`; coluna de `meta` ausente, `42703`; tipo da mensagem ausente, `42704` em `set_vt`.
- **Correção 2/5 — GREEN:** repetir o comando de GREEN acima, no mesmo sandbox. Saída 0, 77/77 em 114,28 s: 72 casos anteriores preservados e cinco contrastes novos. Cada volume degradado foi recusado pela porta e manteve o mesmo digest físico; a assinatura pública e o erro no PGMQ real foram conferidos na preparação sintética. O volume íntegro com PGMQ entre as capacidades requeridas continuou fornecendo porta gravável, e o ciclo completo de F1.02 passou novamente. Typecheck e ESLint focais com os mesmos comandos e escopo anteriores, saída 0. O atestado verifica dependências estáticas do recorte fixado; suíte geral, recuperação abrupta e ativação continuam fora da prova. Reserva liberada para nova revisão independente.
- **Aceite técnico D1 pela Lead · 2026-12-15:** BR-PROPRIETARIO, AC-PROPRIETARIO-1/2, no candidato pré-checkpoint `158535288dca7f7707d2efd9e01a1a1d787dc2fed1eb0d20d2bcabe03d14b025`, reconfirmado no checkout `feat/agrelli-persistencia`, base `b1de2084e21543a96a458cdefae30a4cbb7846ca`. Revisão inicial `ses_d87e9fb14ffeL2b070WMRsQaGw`: ADJUST. Revisão de R1 `ses_d87c1a4c2ffe2wV8ATQrjPIr95`: aceitou modo efetivo e posse, devolveu PGMQ. Nova revisão de R2 `ses_d87a5b60fffeT1nas2hI53t5lE`: PASS em conformidade e qualidade no mesmo digest do achado PGMQ e do controle de reabertura, sem regressão direta. Base de prova: 77/77 testes sintéticos, typecheck e ESLint focais com saída 0. AC-PROPRIETARIO-1 cobre marcador, escrita e reabertura do volume esperado. AC-PROPRIETARIO-2 cobre concorrência, recusas sem alteração persistente, modo efetivo, limite da inspeção e dependências PGMQ do ciclo F1.02. O digest pós-registro vincula apenas esta atualização dos artefatos OpenSpec; não substitui a identidade do candidato revisto. Aceite sem afirmação de suíte geral verde, recuperação abrupta ou serviço ativo.
- **Continuidade:** `proprietario` libera a dependência de F1.04. No checkout atual, `lib/persistence/transaction.ts` e `tests/unit/agrelli/transacao.test.ts` ainda não existem; baseline somente leitura e harness PGlite local estão disponíveis. A próxima admissão requer mandato, fixture e volume sintéticos próprios, manifesto/preflight novos e verificação da reserva de `pglite:fixture`. O serviço aceito entrega apenas `query` ao `bind`; confirmar o caminho de uma transação real com o escopo de F1.04 antes de despachar. Se for preciso ampliar a interface do adaptador ou os caminhos de escrita, devolver esse ponto ao plano. Reservas de F1.03 liberadas.

## Task 1.04: Unidade atômica e contexto

- Depends on: 1.03
- Needs: 1.03 => proprietario
Rule scenario: BR-TRANSACAO => AC-TRANSACAO-1
Rule scenario: BR-TRANSACAO => AC-TRANSACAO-2
Rule scenario: BR-TRANSACAO => AC-TRANSACAO-3
Rule scenario: BR-TRANSACAO => AC-TRANSACAO-4
Rule readiness: ready

- Outcome: Unidade atômica e contexto: delimitar a transação por ator, organização e operação tipada sem chamadas a serviços externos na seção crítica, exceto a comunicação com o próprio banco.
- Owner/resolver: Autor único designado pela Lead para F1.04. Divergência material ou resultado incerto retorna à Lead; aceite por revisão independente.
- Inputs: proprietário 1.03 e porta 1.11 aceitos, baseline SQL somente como referência da origem, PGlite 0.6.3 instalado e volume descartável de fixture; ADR-PGLITE, SDD, TESTES, D1 e specs/pglite-central/spec.md. Preflight de entrada: `6533d041796200c2c04adad8f531caf0df52ecddd2272755d83edad0523a49ba`.
- Produces: transacao
- Write paths: lib/persistence/transaction.ts, lib/persistence/adapters/pglite.ts, tests/unit/agrelli/transacao.test.ts, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, vitest.config.ts, workers/data-service.ts
- Shared resources: pglite:fixture
- Acceptance: AC-TRANSACAO-1: reverter ambos e limpar contexto antes da próxima consulta; AC-TRANSACAO-2: retornar posição de commit e tornar a obrigação elegível; AC-TRANSACAO-3: nenhuma configuração de ator ou variável de sessão pode ser herdada; AC-TRANSACAO-4: negar confirmação e comprovar ausência de fato, evento e recibo de sucesso após reabertura.
- Stop: Suspender se a composição exigir expor SQL, handle ou escopo privilegiado ao consumidor; se o driver não garantir a limpeza e a decisão de commit; ou se faltar insumo, isolamento completo, recurso exclusivo ou prova comportamental. Sem mudanças em outras tarefas, configurações ou runtime compartilhado.
- Resume: Reconferir mandato, base, manifestação, sandbox e posse exclusiva de pglite:fixture; distinguir os quatro AC na mesma versão. Entregar digest e liberar a reserva, mantendo F1.04 aberta até o aceite independente.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/transacao.test.ts` no namespace de ensaio, com bind pré-imagem que executava as fases usando apenas a `query` avulsa então disponível. Saída 1 em 7,08 s: seis asserções comportamentais falharam e um controle de reabertura passou. AC-TRANSACAO-1 observou fato persistido sem evento e fato/evento persistidos sem recibo. AC-TRANSACAO-3 observou contexto residual, cancelamento confirmado e interferência entre operações concorrentes. AC-TRANSACAO-4 não chegou à escrita do recibo porque o evento fora da unidade falhou por FK na própria instrução. O controle de reabertura do caso nominal não demonstrava atomicidade. A composição de pré-imagem foi removida após o RED; nenhuma falha de importação foi usada.
- Mudança mínima admitida: acrescentar ao bind interno do adaptador uma operação de mutação tipada executada em `db.transaction` da mesma sessão, preservando `query` para o bind existente. O serviço fornece o escopo confiável, a autorização por recurso e statements parametrizados por fase. O driver mantém exclusão entre a unidade transacional e consultas paralelas; o consumidor da porta não recebe o executor, SQL ou handle. A posição lógica vem do evento e só é confirmada após sucesso do COMMIT. A reserva local exclusiva de pglite:fixture cobre somente o tmpfs privado deste ensaio, dentro do namespace sem rede, com ferramentas e fontes em leitura e cgroup próprio. A revisão Visual apenas lê seus arquivos e não usa o recurso.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/transacao.test.ts tests/unit/agrelli/proprietario.test.ts tests/unit/agrelli/schema.test.ts tests/unit/agrelli/extensoes.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts`. Saída 0 em 118,82 s: 84/84 (7 F1.04, 20 F1.03, 3 F1.01, 12 F1.02, 42 F1.11). Os 77 casos anteriores voltaram a passar nos mesmos quatro arquivos. Aviso do Vite sobre compatibilidade futura da configuração com o loader nativo.
- AC-TRANSACAO-1: falha depois de gravar o fato e antes do evento reverteu a escrita; a leitura seguinte por outro tenant não herdou contexto. Recusa da escrita do recibo reverteu fato e obrigação. AC-TRANSACAO-2: a posição lógica da obrigação coincide com a revisão retornada após o COMMIT e relida com o fato e o recibo antes e depois de reabrir. O escopo B não recupera o recibo de A.
- AC-TRANSACAO-3: cancelar depois do fato não confirmou a operação; rollback e commit liberaram a sessão sem contexto. Uma leitura ordinária iniciada durante a mutação observou o conjunto completo após a transação; duas escritas com mesmo identificador em organizações diferentes preservaram atores e escopos. Vínculo cruzado e escopo pelo corpo foram recusados sem escrita.
- AC-TRANSACAO-4: a FK `DEFERRABLE INITIALLY DEFERRED` rejeitou a confirmação. O contador de tentativa de recibo avançou e um trigger diferido independente confirmou que o motor iniciou o COMMIT. A resposta foi exatamente `uncertain` correlacionado, sem posição ou recibo. A mesma sessão ficou limpa, a releitura após reabertura encontrou zero fato/evento/recibo para a tentativa e o outro tenant voltou a gravar. As sequências são oráculos da execução, não posições publicadas.
- Tipos e lint: `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit` com config descartável estendendo a da raiz, `typeRoots: ["/repo/node_modules/@types"]`, `types: ["node"]`, `incremental: false`, incluindo `lib/persistence`, `workers/data-service.ts` e os ensaios F1.03/F1.04. `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/persistence/transaction.ts lib/persistence/adapters/pglite.ts tests/unit/agrelli/transacao.test.ts`. Ambos saíram com 0; o plugin Next informou ausência de `pages/` no recorte montado. A execução anterior dos 84 casos foi verde mas retornou TS2322 por acesso `rows[0]` sob `noUncheckedIndexedAccess`; foi corrigida exigindo a linha presente antes de retorná-la. A execução final inclui a correção e o oráculo diferido reforçado.
- Execução isolada: `openchamber-heavy wait`/`claim` antes das suítes, Node 24.20.0, PGlite 0.6.3, Vitest 4.1.11, `--configLoader bundle` e `envDir: false`. Bubblewrap com namespaces usuário/PID/rede/IPC, uid/gid 65534, caminhos de código selecionados em `/repo` e toolchain em leitura, sem ambiente local, seed, socket de serviço ou PGDATA do host. Ambiente inicial vazio com `PATH=/tool:/usr/bin:/bin`, `HOME=/scratch/home`, `TMPDIR=/scratch/tmp`, `XDG_CACHE_HOME=/scratch/cache`, `TEST_LOAD_LOCAL_ENV=false`, `GOMAXPROCS=2`, `UV_THREADPOOL_SIZE=2`, `RAYON_NUM_THREADS=2`, `PYTHONDONTWRITEBYTECODE=1`, `LC_ALL=C.UTF-8`. Scratch tmpfs de 1 GiB, cgroup com 2 CPUs de quota, 3 GiB RAM, swap zero e 96 tarefas, limite de 300 s de CPU e 128 MiB por arquivo; prazo de parede de 360 s com fim forçado após mais 5 s. A primeira tentativa GREEN parou após 1 s por limite da chamada de shell, antes de emitir resultados; o novo prazo do shell comporta o prazo do sandbox. Não houve mudança no isolamento nem nas asserções para esse ajuste.
- Review candidate identity and reviewer: **Aceite técnico D1 pela Lead · 2026-12-15.** Parecer independente `ses_d878fd66bffeMZa6cyOV1c8yiL`: PASS em AC-TRANSACAO-1/2/3/4 e integração, sobre o candidato pré-registro `bbc3ad6855c2bf9b7c65fde3f1f0f7f07341373c9edf805963fa595987aa3af5`, reconfirmado pela Lead e pelo bridge antes deste registro. Evidência vinculada: RED comportamental, 84/84 testes (7 focais e 77 regressões), tipos e lint focais com saída 0. Produtor/consumidor convergem em SDD § Unidade atômica local e TESTES § Unidade atômica e contexto. A prova cobre PGlite sintético e cancelamento entre instruções; suíte geral, recuperação abrupta e serviço ativo não foram verificados. `transacao` satisfaz a respectiva dependência dos consumidores; cada um conserva seus demais pré-requisitos, bloqueios e reservas. O digest pós-registro identifica o checkpoint documental; o parecer permanece vinculado ao candidato pré-registro.

## Task 1.05: Migrações versionadas

- Depends on: 1.02, 1.04
- Needs: 1.02 => extensoes
- Needs: 1.04 => transacao
Rule scenario: BR-MIGRADOR => AC-MIGRADOR-1
Rule scenario: BR-MIGRADOR => AC-MIGRADOR-2
Rule scenario: BR-MIGRADOR => AC-MIGRADOR-3
Rule readiness: ready

- Outcome: Migrações versionadas: validar pré-condições, digest e pós-condições de cada versão em instalação e atualização no PGlite.
- Owner/resolver: Executor único designado pela Lead para F1.05. Divergência material retorna à Lead; aceite por revisão independente.
- Inputs: F1.02 (`databaseExtensions` e `installExtensions`) e F1.04 aceitos; contrato de `volume_state` de F1.03; PGlite 0.6.3, baseline SQL apenas como referência de origem, ADR-PGLITE, SDD, TESTES, D1 e `specs/pglite-central/spec.md`. Checkout `feat/agrelli-persistencia`, base `b1de2084e21543a96a458cdefae30a4cbb7846ca`; digest de entrada `cce6a55f1f9111904f0a84960655f7d5b1b60a4f6e59633247882af6da837fd2` confirmado após o aceite de F1.04.
- Produces: migrador
- Write paths: lib/persistence/migrate.ts, lib/persistence/migrations/initial.sql, lib/persistence/adapters/pglite.ts, lib/persistence/volume-attestation.ts, tests/unit/agrelli/migrador.test.ts, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/persistence/extensions.ts, workers/data-service.ts, vitest.config.ts
- Shared resources: pglite:fixture, persistencia:ddl
- Acceptance: AC-MIGRADOR-1: não repetir transformação nem duplicar registro; AC-MIGRADOR-2: interromper sem prosseguir e preservar o estado anterior para investigação; AC-MIGRADOR-3: preservar versões, índices obrigatórios, dados e próxima sequência conforme valores esperados.
- Stop: Suspender se faltar sandbox completo, reserva exclusiva, insumo, prova de rollback ou distinção entre AC-MIGRADOR-1 e 2; devolver à Lead se o trabalho exigir ampliar interface, escrita ou autorização. Sem serviço, banco ativo, .env, rede, dados reais, instalação, backup ou Git mutável.
- Resume: Reconferir mandato, entradas, base, candidato, sandbox e reservas. Entregar digest e liberar escrita e recursos mantendo a tarefa aberta para revisão independente.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/migrador.test.ts`. O bind somente no sandbox ligou a interface nova à preparação real disponível antes de F1.05, `installExtensions`. Primeira execução: saída 1, oito falhas comportamentais; repetição com o contraste de `COMMIT` no SQL: saída 1, nove falhas em 24,92 s. O motor manteve os decimais anteriores, aceitou operações que deveriam rejeitar e a porta recusou pela falta do marcador; não houve falha de importação. GREEN focal intermediário no mesmo comando sem bind: saída 0, nove testes em 28,52 s. A seguir, o contraste de inspecionar uma pós-condição inválida (`-t 'pós-condição inválida'`) falhou por alteração real persistida sem registro depois de reabrir (saída 1, uma falha e nove fora do filtro, 4,78 s). O protocolo estendido aceitava um `COMMIT` como instrução isolada; a condição passou a ser consumida como subconsulta, e o DDL/DML permanece limitado à transação externa. A fixture também passou a medir a próxima sequência acima da maior chave que ainda existe, e a pré-condição falsa não pode ser confundida com o efeito do SQL que deveria bloquear.
- Mudança mínima: a manutenção confiável chama o migrador com sessão PGlite previamente aberta sob posse exclusiva, identidade e marcador esperados. Instalação lógica e atualização são explícitas. Validar catálogo ordenado e o prefixo inteiro do histórico antes de pendências; aplicar pré-condição, DDL/DML, pós-condição e recibo de cada versão no mesmo commit que avança o singleton. SQL de versão só de código confiável; o baseline legado não é entrada executável. Exercitar cancelamento entre instruções e falha no COMMIT; fechar e reabrir para verificar resultados duráveis. A abertura normal continua apenas consumidora do marcador.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/migrador.test.ts tests/unit/agrelli/transacao.test.ts tests/unit/agrelli/proprietario.test.ts tests/unit/agrelli/schema.test.ts tests/unit/agrelli/extensoes.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts`. Vitest 4.1.11: saída 0 em 183,86 s, 6 arquivos, 94/94 casos (10 F1.05 e as 84 regressões: 7 F1.04, 20 F1.03, 3 F1.01, 12 F1.02 e 42 F1.11). O loader do Vite emitiu o aviso de compatibilidade futura conhecido. A suíte geral de D1 não foi executada.
- Evidência por cenário: AC-MIGRADOR-1: concorrência e replay deixaram uma transformação de `+0.10` e um digest por versão. AC-MIGRADOR-2: checksum incompatível, duplicata, ordem irregular, lacuna no histórico e SQL diferente para o mesmo número foram recusados antes de novas transformações; a releitura após a recusa manteve a versão 2 e os valores aceitos. AC-MIGRADOR-3: as cinco capacidades foram atestadas pela porta real em versão 2; histórico e índices foram relidos junto dos decimais exatos, nulo, vazio, posição confirmada `9007199254740993` e próximo ID `9007199254740996` acima de uma chave excluída. Os contrastes de rollback cobriram pré/pós-condição, tentativa indevida de COMMIT no lote/condição, cancelamento após o DDL, restrição diferida `23503` no COMMIT e falha na instalação antes de publicar extensões ou marca. A reabertura é após fechamento regular, sem inferência sobre F1.09.
- Prova específica: Em PGlite, preparar extensões explicitamente na instalação por meio do callback transacional de `installExtensions`, na mesma fronteira da versão inicial, sem abrir uma transação aninhada. Atualizar uma base povoada e reaplicar; reabrir o diretório e conferir digest, índices, valores, próximo ID e posições. Executar só o recorte D1 em sandbox como F1.04: namespaces sem rede, fontes e toolchain em leitura, sem HOME ou sockets do host, ambiente vazio com allowlist, `TEST_LOAD_LOCAL_ENV=false`, `envDir: false`, tmpfs sintético privado de 1 GiB, cgroup de 2 CPUs, 3 GiB RAM, swap zero, 96 tarefas, limites de tempo e tamanho por arquivo e filas `openchamber-heavy wait`/`claim`.
- Limites efetivos observados: namespaces Bubblewrap de usuário (`65534:65534`), PID, rede (somente `lo`), IPC e UTS; raiz, `/proc`, fontes e toolchain em leitura e `/scratch` privado em tmpfs. Node 24.20.0. Ambiente limpo com `PATH=/tool:/usr/bin:/bin`, `HOME=/scratch/home`, `TMPDIR=/scratch/tmp`, `XDG_CACHE_HOME=/scratch/cache`, `TEST_LOAD_LOCAL_ENV=false`, `GOMAXPROCS=2`, `UV_THREADPOOL_SIZE=2`, `RAYON_NUM_THREADS=2`, `PYTHONDONTWRITEBYTECODE=1`, `LC_ALL=C.UTF-8`. `cpu.max=200000 100000`, `memory.max=3221225472`, swap 0, `pids.max=96`; 300 s de CPU, 128 MiB por arquivo, 2.048 descritores e prazo de 360 s com 5 s após TERM. Nenhum seed, socket do host, serviço ou PGDATA real foi montado.
- Tipos e lint focais: `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit`, saída 0 (config descartável estende a raiz, `typeRoots` em `/repo/node_modules/@types`, `types: ["node"]`, sem incremental, inclui persistência, `workers/data-service.ts` e os seis ensaios montados). `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/persistence/migrate.ts tests/unit/agrelli/migrador.test.ts`, saída 0; aviso já conhecido do plugin Next pela ausência de `pages/` no sandbox.
- Interface consumida na preparação futura: produzir na transação explícita o singleton `agrelli_persistence.volume_state` conforme o [contrato de F1.03](#task-103-proprietário-exclusivo-do-diretório). Isso não altera as dependências entre tarefas nem implementa a preparação em F1.03.
- Concordância documental por produtor e consumidor: o [SDD de manutenção](../../../docs/agrelli/plataforma/SDD.md#migrações-versionadas-f105) aponta ao migrador e ao serviço que consome o marcador; [TESTES](../../../docs/agrelli/plataforma/TESTES.md#migrações-versionadas-f105) aponta de volta ao SDD, ao microcontrato e ao ensaio real. Foram conferidos os arquivos e fragmentos nas duas rotas. Entrada de manutenção explícita, histórico e retorno por admissão atestada fecham o laço técnico; sem superfície de produto, IA, canal ou regra de negócio nesta tarefa.
- Review candidate identity and reviewer: candidato entregue à Lead pelo digest do guard após atualizar este plano e `tasks.md`; o parecer independente de BR-MIGRADOR e da interface consumida pela admissão ainda é necessário. Escritas do executor e reservas `pglite:fixture` e `persistencia:ddl` liberadas. Não marcar 1.05 nem liberar dependentes antes do aceite D1.
- Correção 1/5, escopo autorizado pela Lead: sobre o candidato `837a31dd5e23c0db6a2176e4362dafa30cad305a182f64c09eca5976d1203eda`, extrair as consultas de atestado de F1.03 para `lib/persistence/volume-attestation.ts`, sem mudar o contrato, erros ou fronteira de abertura do adaptador. Reusar a mesma leitura estrutural do marcador e a mesma verificação das cinco capacidades mínimas na transação do migrador antes de confirmar avanço. Preservar checks de histórico e digest e os bytes da versão inicial. Contrapor a mesma transformação em dois volumes descartáveis, com catálogo íntegro ou degradado; conferir a reabertura e o estado confirmado anterior à recusa. Reserva exclusiva de `pglite:fixture` e `persistencia:ddl` readmitida apenas para esta correção.
- Correção 1/5, RED e GREEN focais: repetir o comando focal anterior com `-t 'instala no volume vazio|impedir a admissão'`, no mesmo sandbox. RED com o código do candidato revisado ainda intacto: saída 1 em 14,26 s, dois contrastes falharam e o controle nominal passou. Tanto `database_id` sem `NOT NULL` mas com valor preservado como `pgmq.format_table_name(text,text)` renomeada deixaram o migrador resolver, a porta respondeu `unavailable` e a leitura direta confirmou os novos decimais e duas versões. GREEN no sucessor: saída 0 em 17,00 s, os três casos passaram; os nove demais ficaram fora do filtro. A mesma transformação confirmou e reabriu na v2 no controle; cada recusa reabriu na v1 pela porta real, com histórico, marca, cursor, fatos, índices e próximo ID `9007199254740996` preservados.
- Correção 1/5, extração: as consultas SQL migradas são idênticas às anteriores de F1.03 (`metadataSql` SHA-256 `06f6f0b62b89ffc13acd71338bb6f8506a882580b4aa30b05c9e3076e8a20cd4`, `capabilitiesSql` SHA-256 `4de0827c86e051e77a4d4db54cf927d045a1c3dd9c36fc72a92d7e295874f239`). Na manutenção, o atestado ocorre depois das versões pendentes e antes do commit, na mesma sessão e transação, separado do histórico do migrador. O adaptador continua a inspecionar em transação somente leitura; as expectativas fornecidas pela infraestrutura, a posse, o código `unavailable` e a publicação da porta conservam seus contratos. A versão 1 não foi reescrita.
- Correção 1/5, GREEN D1: repetir o comando de seis arquivos acima, sem filtro; saída 0 em 148,88 s, 96/96. A comparação de caminho e nome no relatório do Vitest confirmou as 94 identidades anteriores (dez de F1.05 e 84 de regressão), acrescidas dos dois contrastes. Typecheck focal com a mesma configuração acima e ESLint `--max-warnings 0 lib/persistence/migrate.ts lib/persistence/volume-attestation.ts lib/persistence/adapters/pglite.ts tests/unit/agrelli/migrador.test.ts`: saída 0 em ambos, com aviso já conhecido do plugin Next pela ausência de `pages/` no sandbox. Os parâmetros e limites de isolamento anteriores foram mantidos e conferidos; suíte geral, recuperação abrupta e operação em serviço continuam fora do recorte. Candidato entregue para nova revisão independente; escritas e reservas liberadas, sem aceite ou avanço dos dependentes.
- **Aceite técnico D1 pela Lead · 2026-12-15.** BR-MIGRADOR / AC-MIGRADOR-1/2/3 no candidato pré-registro `aa201258c5f77748db2606016df4ae4d80b2c3046327b0bac43161522435fb21`, reconfirmado em `feat/agrelli-persistencia`, base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`. Primeira revisão `ses_d87791e4affeJafGXjU9lvqO4B`: passou em 1/2 e pediu ajuste em 3. Revisão independente `ses_d8768ccc7ffeDkemBClPAvRPWo`: PASS integrado da correção 1/5 em conformidade e qualidade no digest aceito. Evidência vinculada: RED dos dois contrastes de catálogo, GREEN 96/96 com as 94 identidades anteriores preservadas, tipos e lint focais com saída 0. As provas cobrem PGlite sintético e reabertura após fechamento regular. O digest gerado após o registro identifica o checkpoint documental; o aceite permanece vinculado ao candidato pré-registro.
- **Checkpoint:** reservas `pglite:fixture` e `persistencia:ddl` liberadas por F1.05. A saída `migrador` satisfaz a dependência de 1.08, 2.05 e 4.01; cada tarefa conserva seus demais pré-requisitos, parâmetros, recursos e mandato. Consultar [tasks.md](tasks.md) e recalcular o DAG antes de admitir uma próxima frente.

## Task 1.06: Concorrência entre atendimento e análise

- Depends on: 1.04
- Needs: 1.04 => transacao
Rule scenario: BR-CARGA => AC-CARGA-1
Rule scenario: BR-CARGA => AC-CARGA-2
Rule readiness: ready

- Outcome: Caracterização local de BR-CARGA sob G2: controlar a admissão de análises e mensagens por classe e organização antes de SQL, e medir espera e execução efetiva sem tratar timeout do chamador como término do trabalho. Preservar os critérios AC-CARGA-1/2 para a futura prova de referência.
- Owner/resolver: Autor único apontado pela Lead para F1.06 local, com `pglite:fixture` exclusiva. Lead mantém controles e integração; Infra e Marcelo resolvem G2 antes de qualquer medição de referência.
- Inputs: `transacao` de 1.04 e composição `startDataService`/`DataPort` aceitas, PGlite 0.6.3 com catálogo explícito em volume descartável; operação analítica limitada, mutação curta com recibo e dois tenants sintéticos em fixture própria. ADR, SDD, TESTES e BR-CARGA. `reserva` e transporte IPC aceitos somente como referências e regressões, não dependências de execução da política. Perfil, envelope, orçamento e critérios de referência continuam pendentes de G2.
- Produces: carga
- Write paths: lib/persistence/admission.ts, tests/unit/agrelli/carga.test.ts, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, supabase/migrations, lib/database.types.ts, lib/persistence/contracts, lib/persistence/transaction.ts, lib/persistence/migrate.ts, lib/persistence/migrations, lib/persistence/adapters, lib/persistence/select.ts, lib/persistence/leases.ts, lib/persistence/restore.ts, lib/persistence/client, lib/persistence/service, workers/data-service.ts, lib/integrations, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: pglite:fixture
- Acceptance: AC-CARGA-1 local: duas organizações, análise e mutação simultâneas, preservar cada recibo e medir p95/p99 e escoamento por classe/organização, com restrições da fixture e denominadores. AC-CARGA-2 local: análise que excede limite explícito de fila, classe/organização ou forma/lote/volume é adiada ou recusada antes de SQL, sem descartar entrada ou recibo confirmado. Os AC de referência permanecem literalmente vigentes; métricas e controles locais são caracterização, não aceite G2 de carga ou prontidão global.
- Stop: Suspender se a classe/organização puder ser selecionada pelo corpo, se o slot for devolvido antes de o trabalho terminar de fato, se faltar revalidação na saída da fila, controle da entrada ou oráculo durável, ou se provar o recorte exigir editar worker, transação, schema, dispatcher ou integração ativa. Se houver exigência de progresso através de `inFlight` global já saturado, interrupção de SQL em curso ou outra decisão de referência, devolver a lacuna à Lead, sem simular aceitação.
- Resume: A caracterização local R2 já foi validada, sem baixa. Para a futura prova de referência, reconfirmar entradas, pré-imagens e `pglite:fixture` exclusiva (serializar com 1.08). A [proposta G2 v1](design.md#g2-v1--proposta-de-referência-futura) não se aplica ao DEV cotidiano. Para liberar `carga` e satisfazer sua dependência em F1.10, G2 exige parâmetros aprovados previamente e prova dos AC de referência; aprovação desses insumos não depende do parecer de F1.10.
- Fronteira do componente: `admission.ts` é ligado pelos testes ao `bind` de `startDataService` **após** validação da DataPort, **antes** de submeter SQL ao mesmo proprietário PGlite. Classe vem da entrada exata no catálogo confiável da fixture; organização/ator vêm de `RequestContext`. Não aceitar SQL, classe ou orçamento do corpo. Usar operações sintéticas parametrizadas, leitura analítica com forma, cardinalidade e lote limitados antes de SQL e mutação curta via transação/recibo de F1.04. Reutilizar catálogo e mecanismo de autorização da fixture; nenhuma mudança no worker, contrato, DDL de produto, despacho ou forma de autenticação.
- Admissão, fila e SQL em curso: aplicar limites sintéticos explícitos por classe e organização antes de enfileirar/despachar, com adiamento limitado ou recusa observável e sem execução automática de mutação incerta. Revalidar prazo e autoridade atuais ao sair da fila e negar antes de SQL se revogados. Segurar análise de A pré-SQL e provar progresso/commit de B no mesmo dono; saturar uma classe/organização e mostrar que outra ainda progride. O contraste de BR-CARGA chama a DataPort em processo, sem listener, portanto não usa `inFlight` global do IPC como substituto. Separar o contraste com consulta real já submetida ao motor: registrar tempo do caminho PGlite e ocupação até término/commit/rollback observado, ainda que o chamador pare de esperar. Não apresentar latência de `query` como CPU SQL pura, nem usar barreira pré-SQL como prova de SQL em execução. PGlite instalado não oferece `AbortSignal` em `QueryOptions`; não prometer interrupção de SQL nem soltar slot no timeout do chamador.
- Oráculos e métrica local: correlacionar tentativa, classe e organização; marcar chegada, admissão/adiamento/recusa, saída da espera, submissão, término real e resposta/timeout do chamador. Medir separadamente fila, caminho do motor e tempo visto pelo chamador, reportar p95/p99 por classe e denominador de amostras, recusas, timeouts, incertos e profundidade/idade/escoamento após cessar entradas. Relatar limites sintéticos, fixture/carga, relógio e condições do ambiente, sem extrapolar números para SLA ou G2. Reconciliar por chave/revisão/organização: reler recibos e fato/obrigação/recibo após drenagem e reabertura do **mesmo** volume e conferir ausência de perda, duplicação ou efeitos de recusas. Um timeout não permite reexecução automática; `lookupReceipt` distingue sucesso durável. A fila transitória de admissão não é a fila durável PGMQ.
- RED/GREEN observados no recorte local: ver [execuções do autor](#f106--caracterização-local-inicial-r1-e-r2) e [cotejo do operador](#f106--execuções-integradas-e-diagnósticos-de-restauro). As provas de referência ainda dependem de G2.
- Entradas e pré-imagens (33 caminhos; SHA-256 agregado `09a3ead1daa3573742527ae8010175c1b9ec880521621d9f6dc99991a83d5720`): `docs/agrelli/plataforma/ADR-PGLITE.md`, `docs/agrelli/plataforma/SDD.md`, `docs/agrelli/plataforma/TESTES.md`, `docs/agent-references/data-modeling.md`, `supabase/baseline.sql`, `lib/persistence/adapters/pglite.ts`, `lib/persistence/adapters/pglite-inspection.ts`, `lib/persistence/owner.ts`, `lib/persistence/config.ts`, `lib/persistence/contracts/database.ts`, `lib/persistence/contracts/errors.ts`, `lib/persistence/select.ts`, `lib/persistence/compatibility.ts`, `lib/persistence/transaction.ts`, `lib/persistence/migrate.ts`, `lib/persistence/migrations/initial.sql`, `lib/persistence/extensions.ts`, `lib/persistence/volume-attestation.ts`, `lib/persistence/leases.ts`, `lib/persistence/migrations/leases.sql`, `lib/persistence/client/data-client.ts`, `lib/persistence/client/transport.ts`, `lib/persistence/service/dispatcher.ts`, `workers/data-service.ts`, `tests/unit/agrelli/reserva.test.ts`, `tests/unit/agrelli/migrador.test.ts`, `tests/unit/agrelli/transacao.test.ts`, `tests/unit/agrelli/proprietario.test.ts`, `tests/unit/agrelli/schema.test.ts`, `tests/unit/agrelli/extensoes.test.ts`, `tests/unit/agrelli/persistence/porta-dados.test.ts`, `tests/unit/agrelli/persistence/transporte-dados.test.ts`, `tests/unit/agrelli/persistence/fixtures/data-service-ipc-child.ts`. `admission.ts` e `carga.test.ts` ausentes no disco/índice; pré-imagens SDD `b345b924d96809277c89363bd722c3366a5b6b9fee25c2472c9277d5229deae4`, TESTES `b426400e63df8f4a6319e02f81920e88475f8ab67c03f01cda55b1fee780aab0`. Baseline e fixture IPC são referências/regressões; nenhuma mudança ou ativação de infraestrutura.
- Review candidate identity and reviewer: R2 validada pela Lead somente como caracterização local, após PASS documental independente e cotejo integrado. O candidato revisto e executado é `24acf52b42f046e8f876a8d12701f6b6ae90720f422a3df1371a3f32cb979238`. `carga` permanece sem aceite de referência ou liberação para 1.10.

### F1.06 — caracterização local inicial, R1 e R2

A [regra BR-CARGA](specs/pglite-central/spec.md#requirement-concorrência-entre-atendimento-e-análise), o [SDD](../../../docs/agrelli/plataforma/SDD.md#admissão-de-mensagens-e-análises-f106) e [TESTES](../../../docs/agrelli/plataforma/TESTES.md#admissão-de-mensagens-e-análises-f106) convergem para o mesmo recorte: DataPort real em processo, bind sintético, duas organizações no mesmo proprietário PGlite 0.6.3, com `runMutation`/`lookupReceipt` de F1.04. Os recibos abaixo são evidência histórica; este registro conferiu os artefatos, sem repetir ensaios nem reler logs brutos.

- **AC-CARGA-2 local:** recusa de análise que não cabe na forma/lote ou no orçamento de espera por classe/organização antes de SQL; rejeição de classe/organização forjadas na entrada; recusa após vencimento/revogação enquanto enfileirada, antes de SQL. B confirma mensagem enquanto a análise de A espera antes de SQL. Releitura confirma o recibo após reabertura, sem acesso cruzado. A revisão inicial `ses_d85f34c4dffeuVF2vR3TAQNOSO` / `msg_27a1173a9001aucq5AbwwLmxL1` deu PASS neste AC.
- **AC-CARGA-1 local, inicial:** 24 lotes de quatro chamadas simultâneas, 96 respostas positivas (48 análises/48 mensagens) e 48 recibos, fatos e posições reconciliados após drenagem e reabertura do mesmo volume; leitura cruzada permanece `pending`. O mesmo parecer deu **ADJUST** na ocupação durante a instrução e na prova de escoamento após falha. A recusa depois do `await` só comprovava que o executor ainda não retornara, pois `ended` incluía o `SELECT` posterior ao `DO`. O lote nominal não exercitava liberação depois de rejeição/rollback.
- **AC-CARGA-1 local, R1 — ocupação:** a primeira oferta concorrente ocorre no callback do primeiro `NOTICE` e a decisão é síncrona; a contraprova que só oferece depois do `await` falha nessa asserção. Sonda descartável do driver observou ambos os avisos dentro de `_PostgresMainLoopOnce`, antes do flush final. Autor, em ms desde submissão: `0 → 15,527` primeiro aviso `→ 15,747` recusa `→ 15,805` fim do callback `→ 48,467` último aviso `→ 49,717` segunda recusa após sinal `→ 51,346` retorno do `DO` `→ 54,599` fim do executor. Nenhuma das ofertas recusadas submete SQL; uma nova oferta progride após o fim. O aviso sinaliza abandono sintético da espera.
- **AC-CARGA-1 local, R1 — falha:** com uma única vaga global de mensagens e B enfileirada, A insere o fato, a FK da obrigação falha (`23503`) e `transaction()` aguarda `ROLLBACK` antes de rejeitar (PGlite 0.6.3, source map `src/base.ts:539–545`). Autor, desde a entrada de B: rejeição **5,624 ms**, fim do executor **5,642 ms**, liberação **5,659 ms**, início de B **5,687 ms**. A DataPort retorna `uncertain` uma vez, sem reenvio; a consulta encontra `pending`, e o cotejo após drenagem e reabertura preserva os recibos confirmados e de B e não encontra linhas de fato, obrigação ou recibo de A. A contraprova de conclusão prematura preservou os cinco casos existentes e falhou apenas na ordem nova.
- **Revisão R1 e reaceite R2:** `ses_d85d50636ffedj1bbkR0Uk33dv` / `msg_27a2e63bb0019DSvlX7H1EDwYv` deu PASS estático nos dois AC locais e **ADJUST documental**. R2 explicitou no SDD/TESTES a vaga global da classe, o alcance da verificação de linhas (a sequência `IDENTITY` pode avançar; continuidade não testada) e três limites de tempo distintos. `ses_d85ccb2e7ffe5mEq09Rf47gsU3` / `msg_27a3740ab001gu6HkxR1nSp0a1`: **PASS documental independente R2 e PASS estático nos dois AC locais**, sem ajuste material. A Lead validou essa caracterização; G2 e os AC de referência seguem abertos.

**Autor e comandos D1.** `ses_d86801919ffe64awEX73JAVHeF`: inicial `msg_27a0896d1001hE1P9n7ue25Owd`, RED cronológico e replay com ensaio final em `carga.test.ts` (mesmas cinco falhas comportamentais; replay com encaminhamento direto em cópia somente leitura); GREEN **116/116 em 8 arquivos**, 111 identidades e resultados de regressão preservados. R1 `msg_27a29e20b001RvoqXQ2q9EPcMV`: reprodução focal dos cinco casos, contraprovas em fixture descartável (`-t 'timeout do chamador'` no caso NOTICE) e sonda `node --v8-pool-size=2 /repo/probe.mjs`; GREEN **117/117 em 8 arquivos**, 116 preservados e um caso de rollback novo. Tipo e lint focal `0` nas duas rodadas, com aviso conhecido de `pages` ausente no sandbox. R2 `msg_27a3266a80012T6kof3jp0Rbqu` documental, sem repetição pelo autor. Autor usou `openchamber-heavy wait/claim`, Bubblewrap sem rede, `TEST_LOAD_LOCAL_ENV=false`, `envDir: false`, allowlist, fontes em leitura, scratch próprio; em R1 reportou 2 CPUs, 3 GiB sem swap, 96 tarefas e tmpfs de 1 GiB. Comandos GREEN nas duas rodadas:

```bash
node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /scratch/vitest.config.cjs --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile.json=/scratch/result.json tests/unit/agrelli/{carga,transacao,proprietario,extensoes,schema,migrador,interfaces}.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts
node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit
node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/persistence/admission.ts tests/unit/agrelli/carga.test.ts
```

**Identidade das rodadas.** Inicial: guard `c00c53e5470a3c8a0336e9a1f5862608af8fa34bdc71e7b0ec9991becc56ea35`, agregado local `0cba6c628ccd716418f2b0e7b00fa56590e7fcc0d267dfb1ea263a53a63bed99`. R1: guard `8f4f5f328c801cd0da3bacd6e0c9c165a29dc08e5695963ea4f2c53c2ccd22dc`, agregado `d50fa6f40d7206157d5dc570c93d2f799210551cb2bb5bd42b5208b6cb0e5452`; `admission.ts` preservado. R2: agregado de quatro caminhos `8f0ff70ca3c3facd53c6662b6727b951ddc5334b7f0a92e6cd689ddca6f93a69`, manifesto comum `0a4d23002f2e690303919d4fd3ffbf37c3950a25713b7d0b8651f60929f848d8`. As 33 pré-imagens e as partes externas das seções SDD/TESTES foram conciliadas pelo autor. SHA-256 SDD R1 `ab8c5d192ffc9c8b04d1741a547ffb3972c6bfe38d397d473e2939225a402112` → R2 `ab4c3ff9fe48d74cb9a6cae96137b53e827138222a908d706042a63d4d279a55`; TESTES R1 `968b36e7bdb4ff665c6a6c0f4effd62e702aebc47f7702d92782270fdfd635be` → R2 `15910e47921c45368128b0498a0f9935abd3abbcd9ad1da1af089f5d093855f9`; inalterados em R2: `admission.ts` `57a40dfc40b25fc779be3d1037fbfb240e4099ca32d78a21f2b95212df31d766` e `carga.test.ts` `3e990bcd5e31d69951fe6998db26fdb31e89aeb29790e33613493f8b9a82fafe`.

```text
SHA-256 dos recibos do autor
Inicial RED texto       a4da45d8e7c4e36ef016a205e875d9e67d0458d7f53e6b7f1aea9ea869c9e875
Inicial RED JSON        b29ad6e24fd38e34c51ff61e90b2bf91e7e8981177b3f0ff900b87889c5815b6
Replay RED texto        5466ad47bd4862aa4ff29da9ced2ed13e36faafe281cdfc617d983df3bd4fbf1
Replay RED JSON         d6453cb0cdf51f04fbfbac98732a324c847399ebb192412a320421cefe346540
Inicial GREEN texto     1e3539f8820072e080103ae90a946dffb4546570f305c1c656edfd894b00979d
Inicial GREEN JSON      e0eee011b5642af6981e0eba3cc006962043d5b668ffa99cbc7f407880e33439
R1 reprodução          ebce1c90443094a0792a5a09479092979df8c7d3259d0aaf69b5067cff024f71
R1 sonda PGlite         29cf88c447ce2034899a9ec392ea7515975ab4656c2e71d56bd8953185dbb9c6
R1 contraprova NOTICE   1f6d29e85bdaa983d372fcdd447e0efce868df396c911bc5a15a351f9adbde6c
R1 contraprova rollback da025d71e8cf8b7c47362cb647a74db3c86e91406c262a1a21397aeca6ea42bb
R1 GREEN texto          e35853d0f7db16f76e50fc0fd8c2105f11f40fad4a90403d28e30f417af0caaf
R1 GREEN JSON           6e2f3bce406763cdaee2a3c191e7e2fd6d5df8273eda449a1ba2d03929c7250a
Typecheck               e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
Lint                    8b538823fb5160bb7f98d27460c0a99549d1035bd856cf04bdb8a304f232ef0a
111 nomes               fd4d9891763bb8cdc4365307fa618b97d8030fe5763368ad8912701b641389a9
111 resultados          96a912ba8bb903b06185244fabcd8cf68aebe8e4299a946b448737f0af3b776e
116 nomes               06620e3fc290b344612602e15b0cb53bc6a234b26651f945c6146e9dae814c59
116 resultados          f0f5be4f0310e9e025e34ce251dae4279e097db7621201cda052a8dd35239c64
117 nomes               2bc50836cd7b6fd7b1966992f3360bd092c96e6ccbd2f1cb204403390ec7edb3
117 resultados          f9a40e321ec067764c02df1fa6c4cbc67a3eca8bdd6167f78ac71ead8c0ae6bd
```

### F1.06 — execuções integradas e diagnósticos de restauro

Operador `ses_d873c69aeffekG5BA8aKSlfrkZ`, **inicial** `msg_27a1d6972001m8Jy3LQ5KNX4jn`: **336/339**, saída **1**; seus 339 nomes foram coletados, mas o worker de restauro encerrou após **48/51**, sem falha de asserção registrada. Cotejo inicial saiu `3`. A repetição isolada de `restauro.test.ts` deu **51/51**, exit `0` em 223,03 s, cotejo `0` com os 51 nomes/resultados de base; pico de 1.834.889.216 bytes e zero `oom`/`oom_kill` no diagnóstico. Carga **5/5** (22,56 s), UTC **240/240** (247,71 s), HTTP Honolulu **43/43** (726 ms), tipo/lint focais `0`. Os 111 e 116 nomes e resultados bateram com o autor, e os 334 nomes de base permaneceram; os três resultados inconclusos ficaram registrados na execução inicial.

**R2** `msg_27a457ab7001CJKAAvbDc7JgMS`: **340 identidades, 20 arquivos, cobertura combinada**. Carga **6/6** (39,48 s), UTC **240/240** (233,15 s), HTTP Honolulu **43/43** (751 ms), tipo/lint focais `0` em 7 s cada. A rodada de restauro registrou **51 asserções verdes** em 251,79 s, mas o worker encerrou inesperadamente e o processo saiu **1**. Dois scopes seriais sob os mesmos limites deram **26/26** (131,48 s) e **25/25** (136,50 s), ambos exit `0`; a união reproduziu exatamente os 51 nomes e resultados esperados. Cotejo final `0`: 334 nomes/resultados de base, 339 nomes anteriores, e recortes de 116 e 117 nomes/resultados do autor preservados. Os 51 resultados de referência vêm da repetição isolada inicial, não da rodada de 336/339. O scope interrompido em R2 registrou pico de 1.821.376.512 bytes, zero `oom`/`oom_kill` e 323,24 s de CPU **agregada**; 310 s é o limite **por processo**. Diagnósticos R2: zero eventos OOM, 161,81 s e 181,21 s de CPU agregada. A causa de nenhum dos encerramentos foi confirmada; a cobertura combinada não equivale a uma execução única verde nem à suíte geral.

**Comandos do operador**, recibos em `/repo`, `TEST_LOAD_LOCAL_ENV=false` e configuração da raiz montada como `/repo/vitest.config.cts`, `envDir: false`. As listas UTC/HTTP são as de [279/283 casos](#ensaios-integrados-da-onda-parcial--279-e-283-casos): linha UTC via `timeout -k 5s 480s` (240), HTTP com `TZ=Pacific/Honolulu timeout -k 5s 120s` e `--pool threads` (43). Prefixo e focais R2 abaixo; no inicial, os comandos foram equivalentes, com JSON separado em `/scratch/{suite,http,rest,load}.json` e a segunda invocação de restauro sem filtro. No recibo inicial consta `ulimit -f 65536` e HOME/TMPDIR/XDG_CACHE_HOME nos scratches exclusivos de restauro e carga.

```bash
v=(node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile.json=/scratch/result.json)
r=(node --max-old-space-size=512 "${v[@]:1}" --pool forks tests/unit/agrelli/restauro.test.ts)
timeout -k 5s 420s "${r[@]}"
timeout -k 5s 420s "${r[@]}" -t '^(AC-RESTAURO-|R1 )'
timeout -k 5s 420s "${r[@]}" -t '^R[23] '
timeout -s KILL 60s "${v[@]}" tests/unit/agrelli/carga.test.ts
timeout -k 5s 90s node --max-old-space-size=512 --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit
timeout -k 5s 75s node --max-old-space-size=512 --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/persistence/admission.ts tests/unit/agrelli/carga.test.ts
```

**Medições separadas.** Em todos os lotes nominais, 96 respostas positivas, 48 recibos reconciliados, profundidade máxima 2, zero recusas/timeouts/incertos; os contrastes de saturação, abandono e falha são ensaios à parte. Janela / escoamento / idade máxima (ms): autor inicial **184,907 / 6,169 / 11,402**; autor R1 **169,548 / 5,472 / 10,679** (percentis próprios em [TESTES](../../../docs/agrelli/plataforma/TESTES.md#admissão-de-mensagens-e-análises-f106)); operador inicial **286,245 / 7,599 / 15,732**; operador R2 **534,182 / 16,337 / 30,221**. No operador R2, `NOTICE` **21,409 → 21,689** recusa no callback **→ 54,876** último aviso **→ 57,956** retorno da instrução **→ 62,711** fim do executor, desde submissão. No rollback R2, desde a entrada de B em fila: fato intermediário **6,892 → 16,298** rejeição `23503` **→ 16,330** fim **→ 16,363** liberação **→ 16,454** início de B. Uma tentativa de A, sem linhas daquele fato/obrigação/recibo após reabertura.

Percentis do operador, ms, **24 observações por grupo** (A: zero enfileiradas; B: 24 por classe). Cada célula contém `fila | caminho PGlite | chamador`, com `p95/p99`:

| Grupo | Operador inicial | Operador R2 |
|---|---|---|
| A / análise | 0,074/0,156 · 2,116/3,816 · 2,734/5,457 | 0,112/0,380 · 3,861/8,188 · 6,729/11,095 |
| A / mensagem | 0,013/0,022 · 15,365/15,889 · 15,950/16,929 | 0,062/0,071 · 15,475/30,407 · 16,373/32,364 |
| B / análise | 2,117/3,916 · 13,622/16,202 · 17,769/17,864 | 5,722/8,152 · 13,597/25,514 · 18,193/33,957 |
| B / mensagem | 15,303/15,777 · 9,029/9,132 · 20,640/24,358 | 15,315/30,311 · 12,516/12,749 · 28,093/37,990 |

A fixture limita cada cenário a 512 chamadas, oito concorrentes e 60 s de janela; os mesmos 60 s são a duração inicial do prazo individual. Vitest R2: **90 s por caso**. O corte externo de **60 s da invocação inteira** é outra camada. A ordem fixa A→B e a FK adicionada em R1 afetam a comparação; com `ceil(n × p)`, p95 é a 23ª observação e p99 é o máximo amostral. O caminho PGlite inclui driver e, conforme operação, autorização e transação/commit. Estes números não estabelecem melhora, CPU SQL, SLA ou G2. O abandono não cancela SQL; não há prova sob saturação do `inFlight` IPC, nem listener ou adoção operacional.

```text
SHA-256 dos recibos do operador (D1: caminho<TAB>nome completo<LF> ordenado; resultados incluem <TAB>status antes do LF)
Inicial 339 nomes            70e6ac0242e5d3d5f6c78cdf39c6bd72e0430606e3120943f8760133b879e48f
Inicial 339 status           ff514007cf4c08da56856db66086d466874c461f33ae9c757928568f744e233c
Inicial 5 carga nomes        2696ad22aa1a71528845f1ef2d5cc111ba66ae48b39b315d6be47edd2749678c
Inicial 5 carga resultados   80f79d3c467bd5b34082f543d7a6e1d236c0fbd3a5165d41d35cb3cf3a2ea275
Inicial métricas carga       afa9d3597ce268502ddc0163bdef463b7ece341125f8d2bfb78441028e1cc1f6
Inicial UTC JSON             8e4b682cba191adcaf582b65de0abb4a2ac58dad21eb2520d1c1c000d66e5994
Inicial HTTP JSON            d0f5876e64eee7d6480fbb1ae8f48a6cea71295a6f3959764c08ab59ce6ce9c2
Inicial restauro JSON exit 1 768217796e985c39ca7e3fe29394721111a69e1d93fea479c73031f42777d126
Repetição restauro JSON      c6bd8991e96c14ea89260d5c1efea5b47aade986f9376f86163698178d3aa251
Repetição restauro log       b83a89b477abb646d13245c25ead849ebcaff4fd293855876220f1353d926efb
Inicial carga JSON           f8492a0cc6ef32420502df58cc42e37f0912f0dd4a8ee29bd31b5d06d583af30
Inicial carga log            df9351f7042367ce0d9e0745c60b55a0b91c4976fc5a091cef8aab70e9a6fb08
334 nomes de base            6292ae969b6007660fa7e50d28e237a60c3398d8e29e5e9fc76ff9b890c7400b
334 resultados de base       263465567fe5f10a72a65dd0245b57886bce73acd6359b09fdac110a9d08189a
51 restauro nomes            bbd6d4dccf55346c69b0d6997f65c9f34ffa3779823a6ca2cd68a8a5d52df2f7
51 restauro resultados       84d598618e1adbed2c8e64938e64f6abefb37e6a439d56470cac9add48f7672a
R2 340 nomes                 a1651200f930da4c4f483e332b02cc4ee1bede308828211d90e9479dfd19203c
R2 340 resultados            cf5f933e18e71e45353ee287874822de0bda0ec739688a74d37a30aecd035178
R2 UTC JSON                  4eb4f68f0a7135b46c660e42a1599e9fa90d5dc433ab20e80f16404d333c38f8
R2 HTTP JSON                 6b3ab101726a97ffc11182a081e86fd80ca7170dad5685f4e771db46aeea0dcc
R2 restauro JSON exit 1      45c5c3a0da77a90c920a73cfe65b64948b003743d707240261e6d0e7426fe238
R2 diagnóstico 26 JSON       9daff6c1e3609abefbcb8a3f0ba017821d66729a6b202a8e3b2e1f3dcc871863
R2 diagnóstico 25 JSON       7565cd8d4009f528a765cb9785278e00c461b2cb2fb422aa0467b3bcba91bdbc
R2 carga JSON                bd9a73964b605ca5b9aec7555095dd6273a7214ec0816b8ddb7f779c0b916b06
R2 métricas NOTICE           6d5df9fd2eebd9e10ae0a7f7487a92f4c2edcaaaf48bd886bea0578ede406ca3
R2 métricas rollback         3b380a6551c172d215fb3efc65693db4c0e679d0f18fe7b7954475e555fc28fa
R2 métricas lote nominal     ccb2f5733a05af78301d2c2a626b0227344bc132269e5b9703b112f574401200
Typecheck                    e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
Lint                         8b538823fb5160bb7f98d27460c0a99549d1035bd856cf04bdb8a304f232ef0a
Índice Git nos recibos       e8678bc618533c5d8ad3d2d434ab202fc7f984a78735082062388ce1e155bdb9
Diff staged nos recibos      9c9ee3da509d23d9f09f30f854f25bad197bc9dba7d332b3dd61c6e800ca17ae
```

**Isolamento e devolução.** Operador reportou SSD esperado em `karval-dev-01`, Bubblewrap com loopback sem rotas, UID/GID 65534, allowlist sem HOME/credenciais/sockets do host, fontes/toolchain em leitura, 2 CPUs, 3 GiB, zero swap/core, 96 tarefas, 310 s CPU por processo e 1.024 descritores; tmpfs `0700` de 1 GiB geral e 768 MiB por scratch focal, arquivos limitados a 512/64 MiB. O resíduo efêmero de cada worker interrompido foi removido com o sandbox. Autor reportou limpeza de 12 temporários iniciais e 14 em R1 e devolução da escrita em R2. Operador reportou scratches vazios, scopes inativos e liberação dos tickets inicial/diagnóstico `89bb21dd-cdca-4041-ae35-b92c82bf2e91` / `4846e292-f44a-4635-a2e7-4279897dac47`, R2 `4ec7687b-c9a0-499e-9f02-106bc49ba36a` / `b035e13c-ca42-4c82-ad55-ffb7422e883d`, `pglite:fixture` e IPC. F3.04 permaneceu vinculada apenas opacamente pelo guard, fora dos ensaios. Escritas dos quatro caminhos e dos controles devolvidas à Lead. O digest pós-registro vincula o texto documental; os pareceres e a execução permanecem vinculados aos bytes de seus candidatos. **17/146; 1.06 aberta, `carga` e 1.10 sem liberação.**

## Task 1.07: Reserva durável de trabalho

- Depends on: 0.06, 1.04, 1.05
- Needs: 0.06 => interfaces
- Needs: 1.04 => transacao
- Needs: 1.05 => migrador
Rule scenario: BR-RESERVA => AC-RESERVA-1
Rule scenario: BR-RESERVA => AC-RESERVA-2
Rule readiness: ready

- Outcome: Reserva persistente de negócio por organização e obrigação, com titular, prazo pelo relógio do banco e geração crescente, coordenada atomicamente com PGMQ no mesmo PGlite. Baixa atrasada não altera outra geração; efeito incerto segue para reconciliação sem reenvio.
- Owner/resolver: Autor único de persistência designado pela Lead detém os caminhos e recursos desta frente. A Lead coordena e detém os três arquivos compartilhados ao receber a reserva da preparação; divergência de escopo, integração e aceite D1 retornam à Lead.
- Inputs: `interfaces` aceitas no digest `70b80cbefa671f76e61c3f34557986b2fe9f03879b7ff0c4420f4d18c8fe0b03` (somente `lib/integrations/core/contracts.ts` e ensaio de regressão); `transacao` aceita em `bbc3ad6855c2bf9b7c65fde3f1f0f7f07341373c9edf805963fa595987aa3af5`; `migrador` aceito em `aa201258c5f77748db2606016df4ae4d80b2c3046327b0bac43161522435fb21`; proprietário/porta e extensões qualificadas como insumos transitivos. ADR-PGLITE, SDD, TESTES e delta PGlite; baseline SQL e fila `queue.ts` apenas para cotejo do legado. PGlite 0.6.3 e PGMQ 1.13.0 (pacote 0.1.3) do lockfile vigente; dois clientes sintéticos do mesmo proprietário e diretório descartável exclusivo. Não consome `INTEGRACOES.md` ou outras saídas de 3.01.
- Produces: reserva
- Write paths: lib/persistence/leases.ts, lib/persistence/migrations/leases.sql, lib/persistence/adapters/pglite.ts, tests/unit/agrelli/reserva.test.ts, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/agent-engine/queue/queue.ts, lib/persistence/migrations/initial.sql, lib/persistence/migrate.ts, lib/persistence/transaction.ts, lib/persistence/contracts/database.ts, lib/integrations/core/contracts.ts, docs/agrelli/plataforma/INTEGRACOES.md, workers/data-service.ts, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: pglite:fixture, persistencia:ddl
- Acceptance: AC-RESERVA-1: dois clientes disputam a mesma obrigação; exatamente um recebe reserva válida e o perdedor não chama provedor nem cria efeito de negócio. AC-RESERVA-2: após expiração e nova geração com o mesmo titular, a geração anterior não conclui enquanto a nova está ativa nem após sua baixa; conciliar eventual efeito da tentativa original pelo vínculo exato, sem segundo envio.
- Stop: Suspender se faltar posse exclusiva, versão, sandbox ou RED comportamental; se a unidade não garantir atomicidade com PGMQ e os controles de 1.04; se houver colisão com outra mudança de schema ou fixture; ou se for preciso ampliar caminhos, mudar um contrato aceito ou ativar a fila ou o worker legados.
- Resume: Reconferir manifesto, hashes, reserva, dono e insumos antes do primeiro teste. Comunicar deriva ou ampliação à Lead para nova admissão e novo preflight. Liberar `reserva` somente após revisão independente e aceite D1; execução e revisão ainda pendentes.
- Composição de manutenção: `leases.ts` fornece ao chamador confiável a primeira sucessora de produto v2, a partir de `leases.sql`, com `PgliteMigration` de F1.05; fixar digest SHA-256 de `JSON.stringify([sql, precondition, postcondition])` em UTF-8 e condições que distingam o catálogo anterior dos objetos de reserva e da fila prontos para uso. O chamador fornece `[v2]` explicitamente a `migratePglite`; não modificar `initial.sql`, o migrador ou a abertura normal para instalar implicitamente. A v2 de `migrador.test.ts` é fixture independente, não histórico de produto. Provar instalação e atualização v1→v2, reaplicação com mesmo digest e reabertura pelo proprietário com versão e estado esperados, em volumes sintéticos separados das fixtures de F1.05.
- Composição transacional: `leases.ts` oferece operações internas tipadas via proprietário/porta. O adaptador `pglite.ts` é o único caminho opcional de escrita, limitado ao bind privado mínimo se o bind existente não expressar a recusa sem fabricar evento. Preservar `execute`, `lookupReceipt`, isolamento da sessão, contexto local de ator, organização e operação de 1.04, prazo e cancelamento. Nunca aceitar SQL, executor, autoridade ou handle do consumidor. Usar relógio do banco para adquirir e checar validade na mutação condicional, chave por organização e obrigação e geração durável monotônica. A baixa e a confirmação/arquivamento da entrega local exigem titular, geração e prazo válidos da própria obrigação. A visibilidade de PGMQ e `msg_id` não substituem geração, idempotência ou recibo de negócio. Mudanças da reserva e do ciclo PGMQ correspondente devem confirmar juntas; recusa/rollback não deixam evento, recibo positivo ou avanço indevido na fila. Nenhuma chamada a provedor dentro da transação.
- Reconciliação: diante de efeito remoto incerto, usar somente `reconcile` de `contracts.ts`, fora da transação, com dublê e correlação da intenção/tentativa original. Associar a evidência ao recibo original; não fechar a nova geração com a observação antiga. Uma observação inconclusiva conserva a pendência. Nenhum caminho de conciliação chama `execute` ou reenvia automaticamente.
- RED command and observed failure: recibo do autor `ses_d87602266ffezJxo4K26r1N41y` / `msg_278c23d26001o6CbtGYvGaMhwz`. Sob `openchamber-heavy wait`/`claim`, `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/reserva.test.ts`: saída 1 por seis asserções, com PGMQ real sem a reserva de negócio, não falha de importação. Com `-t 'efeito incerto'`, projeção com metadado indevido falhou; com `-t 'renovação vencida'`, a cópia sem comparação de geração aceitou a baixa antiga e fez a asserção falhar. SHA-256 dos três resultados, respectivamente: `ac08cdeba7f0e6cda912006c83b449ee646fb90165ef8638111067536cf71389`, `248b28f308359885bcede36fa1045262903bce23cced064cfa7a584b5fbfeb4f`, `2c4fc6c29435c4bbd5794e6376b1441355a49dc30e0914b7ba3bd04fd4f3e3b1`.
- GREEN command and observed result: mesmo comando com `tests/unit/agrelli/{reserva,transacao,migrador,proprietario,schema,extensoes,interfaces}.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts`: saída 0, 118/118 em 171,71 s (7 da reserva, 96 de persistência e 15 de interfaces); baseline sem `reserva.test.ts`, 111/111 com os mesmos pares caminho/nome segundo o autor. SHA-256 baseline `d34f1c01d083e1a5adbdc8bce172dddee0b9156dac4334532b179151980fc9d5`, GREEN `963f1f2c96909cf197107819201dce0e1b8584297718783c12699912df3b26b9`. `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit` (config da raiz estendida, incremental desativado, tipos Node locais; persistência, `workers/data-service.ts` e prova de reserva) e `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/persistence/leases.ts lib/persistence/adapters/pglite.ts tests/unit/agrelli/reserva.test.ts`: saída 0 em ambos.
- Provas por AC no recorte executado: [AC-RESERVA-1](../../../tests/unit/agrelli/reserva.test.ts#L113) testa disputa na mesma `DataPort`, e o [controle de rollback](../../../tests/unit/agrelli/reserva.test.ts#L259) observa a geração alterada em trigger PGMQ, força falha e relê geração, visibilidade e ausência de recibo depois da reabertura. Há controles de tenant, revogação, cancelamento e repetição. [AC-RESERVA-2](../../../tests/unit/agrelli/reserva.test.ts#L188) recusa renovação vencida e baixa da geração antiga do mesmo titular antes e depois do arquivamento da nova; `reconcile` consulta a intenção e o recibo originais fora da transação. Inconclusão, recibo divergente e revogação preservam a pendência; confirmação exata permanece após reabertura, sem `execute` ou baixa da geração nova. Instalação, atualização de v1 povoada, reaplicação e reabertura comprovadas em PGlite real e sintético; digest lógico da v2 `6573dc63fde07db996e194ab2f4a2cea614d15f51103d668463868510b3f8e06` (SQL e condições).
- Revisão estática do candidato inicial da onda `8d84d5ae804aaa8fa2a74d1dfbb2b83f4122e6b1ed763cf553902c4cfb28f5fc`: `ses_d873c69afffeWXkKaOrA5nSxGh` / `msg_278c73ce9001dj7bMx6magBgvi` deu **ADJUST em AC-RESERVA-1**: aquisição, isolamento e rollback conformes na fonte, mas faltava provar o efeito pelo vínculo durável e a chamada ao dublê correto. **PASS em AC-RESERVA-2** no recorte estático. O GREEN inicial não fechava essa lacuna.
- R1/5, somente teste e documentação: mesmo autor, `msg_278d0c47e001GPezZCGu1xTfwP`. O perdedor tenta `lease.beginEffect` com a geração vigente antes de existir vínculo: recusa, zero efeito e zero recibos positivos de aquisição ou vínculo. O vencedor persiste vínculo e relê seu recibo em outra transação antes de `execute` sintético; o dublê correto encontra o único vínculo persistido e recebe descritor, chave e geração esperados, exatamente uma vez; outra conta recebe zero chamadas. A mesma variante descartável da interface (`CONTRACT_OVERRIDE=sem-send.ts`) retorna `accepted` sem chamar o dublê. No comando RED com `-t 'disputa pela mesma obrigação'`, a pré-imagem do teste (`TEST_OVERRIDE=reserva-anterior.ts`) passou 1/1, saída 0; o teste corrigido falhou por 0 chamadas em vez de 1, saída 1. Com a interface real, mesmo comando base restrito a `tests/unit/agrelli/{reserva,interfaces}.test.ts`: 22/22, saída 0 em 16,43 s; mesmo typecheck e lint só no teste saíram 0. Os sete nomes da reserva e os casos fora da disputa foram preservados segundo o autor. SHA-256 das duas contraprovas e do GREEN: `1a9b6f6cb79d3dceadec01bf01a2801478d13911483ffb0460b31ccbbe2e2b67`, `d236a3c75acab351b4f1682dc266ec4c59f05975213baf3320d09c2935ec5485`, `36b3dd1b7f82c4edb9ef985eca9939831b450ad2a48e4e6b47fcb172b52e25ef`. Contraprovas são controles de cobertura, sem novos casos nem indício de defeito de produto.
- Isolamento dos ensaios do autor: Node 24.20.0, Bubblewrap com apenas `lo`, fontes/toolchain em leitura, ambiente vazio por allowlist, `TEST_LOAD_LOCAL_ENV=false`, `envDir: false`, sem HOME, `.env*` ou sockets do host; scratch privado de 1 GiB, 2 CPUs, 3 GiB de RAM, 96 tarefas, swap e core zero, 512 MiB por arquivo e 480 s de parede. Avisos do loader futuro do Vite e de `pages/` ausente no lint focal. Sem suíte geral, interrupção abrupta, transporte autenticado, worker ativo ou entrega externa.
- Documentação e laço: o autor atualiza somente as seções F1.07 de SDD e TESTES, nomeando produtor interno, operação da porta, estado PGMQ, recibo e retorno de reconciliação e ligando cenário à prova e à limitação de ativação. `queue.ts`, pools, consumidor do legado e `initial.sql` ficam congelados; não substituir fila, transportar dados reais nem implantar worker.
- Entrada congelada da frente (27 caminhos; SHA-256 agregado `9a99144a69b3d43188bfb77490edd728050ebdc1ed29a18b2c81d123c46266d4`, regra de cálculo no checkpoint da onda): `docs/agent-references/data-modeling.md`, `docs/agent-references/database-migrations.md`, `docs/agrelli/plataforma/ADR-PGLITE.md`, `docs/agrelli/plataforma/SDD.md`, `docs/agrelli/plataforma/TESTES.md`, `lib/agent-engine/queue/queue.ts`, `supabase/baseline.sql`, `lib/persistence/adapters/pglite.ts`, `lib/persistence/adapters/pglite-inspection.ts`, `lib/persistence/owner.ts`, `lib/persistence/config.ts`, `lib/persistence/contracts/database.ts`, `lib/persistence/contracts/errors.ts`, `lib/persistence/select.ts`, `lib/persistence/compatibility.ts`, `lib/persistence/transaction.ts`, `lib/persistence/migrate.ts`, `lib/persistence/migrations/initial.sql`, `lib/persistence/extensions.ts`, `lib/persistence/volume-attestation.ts`, `workers/data-service.ts`, `tests/unit/agrelli/migrador.test.ts`, `tests/unit/agrelli/transacao.test.ts`, `tests/unit/agrelli/proprietario.test.ts`, `tests/unit/agrelli/schema.test.ts`, `tests/unit/agrelli/extensoes.test.ts`, `tests/unit/agrelli/persistence/porta-dados.test.ts`. Antecedentes das únicas saídas existentes: `pglite.ts` `301f5e1ec2567fc9e7d21849a7c2034eea6a048cc88030f9affb2a02a6c9c6a7`, SDD `51fb8eba3bba05833dc25466259db0f822215a37afa978733a0af64ad910ee02`, TESTES `1d2c62e87ed3be634eac17735216dfd2269187a6e9901607caada70f50b0b361`. As três saídas novas estavam ausentes no disco e índice.
- Review candidate identity and reviewer: `ses_d872e41bdffeYSFynOArg4TkPA` / `[identificador privado omitido]` deu **PASS estático independente** de BR-RESERVA em R1 no sucessor executado `7214731373f8a06881c8ed0091f17e1466c2cdcc2f65a08b48f0154384567017`: o ajuste cobre AC-RESERVA-1 e AC-RESERVA-2 permanece conforme, sem novos achados. O parecer não é revisão integrada de 3.01 nem aceite da Lead. [SDD](../../../docs/agrelli/plataforma/SDD.md#reserva-durável-de-trabalho-f107) e [TESTES](../../../docs/agrelli/plataforma/TESTES.md#reserva-durável-de-trabalho-f107) vinculam contrato e ensaio. Autor liberou escrita e recursos; [prova integrada](#evidência-integrada-da-onda-f107--f301) e revisão conjunta pendente antes do aceite.
- Identidade das seis saídas: `lib/persistence/leases.ts` `429be7c1a561423d91745af62ead342440483b09238a98d5148466b385848e2c`, `lib/persistence/migrations/leases.sql` `86696a51b99284f2256b7f8cdad4b0b1d1855a62797fe533426753d05136463d`, `lib/persistence/adapters/pglite.ts` `eebc7194960ffa1059928c2d8801d46a6b20d20155a83af8c7e55be20d72fa86`, `docs/agrelli/plataforma/SDD.md` `564d77e1f82a817b37b2643cadab0e35d190a68f32f8a4920e592586baf89dc1` — iguais aos do autor antes de R1. Os únicos deltas foram `tests/unit/agrelli/reserva.test.ts`: `9e378a184d9f4dee51d6698007ccb2b77cdc52355e621594646bd0129c3bd39b` → `c28c5c7c975e4647870d263726005d44f15db7cab3ddb66aea76dcc81b21f928`; `docs/agrelli/plataforma/TESTES.md`: `df94a568e2e8576a4be2e40c846889532121e84022dfd5ec20eb53bde72314fa` → `8588675d0571a8939d539679469b632b23951eda71a1b7f2291546f8e5e06b35`. Agregados das seis saídas antes `992c42a648ce9baaec420118a3d968fb7d31164664e6cdb50b4c335f439f0de5`, depois `01868fb5b0274b21d0c827fbbd4c9339a6cb38761541c8fdf87ae2e5c69ffedc`; dois deltas `c3419b104630311a9b9b9847c659411fe668292041ddd0f4f8da88e0d56b2760`.

- **Aceite técnico D1 pela Lead · 2026-12-15:** `1.07` / AC-RESERVA-1/2, com parecer integrado `[identificador privado omitido]` PASS de conformidade, qualidade e integração, por revisão estática do pacote `bcb4ef1d87b4497bdeff7b2b55395671b2d59835f93e4c79bc942d5a4aaed93e`. [Execução integrada R1](#evidência-integrada-da-onda-f107--f301) no candidato `7214731373f8a06881c8ed0091f17e1466c2cdcc2f65a08b48f0154384567017`: 184/184 em 12 arquivos, tipos e lint focais com saída 0; manifesto `fdb849f501814776587514e508c878fd708182b7588ba4d7ac6665cc8f1f0c33`, nove saídas `0e73573d6b7fb1e0baa2726b70abeebfe9e3c3a441c63742a290310ee654fd1c`. `reserva` aceita no recorte sintético e reservas da execução liberadas. O digest pós-baixa identifica apenas o registro deste aceite, sem transferir revisão, alegar efeito externo ou fechar a mudança.

- **Requalificação D1 de `reserva` pela Lead · 2026-12-15:** AC-RESERVA-1/2 no sucessor executado `4fadd7f058643a539f61f8cad24c7aace44bc05542002660802383debacd9254`, `lib/persistence/leases.ts` SHA-256 `a9b2c11ea37fb260855fc717a117e00932c90d0cecf6402231e4ec55fefdae59`. O [parecer conjunto da onda](#sucessor-r2-e-prova-integrada--227-casos) abrangeu esse delta no pacote `3075215a80512f2ef11277ebfb570c24ee82a3468968caad467f24eb3fb20a06`. A autorização da reapresentação do recibo requalifica o insumo dos consumidores para estes bytes, sem recontar `1.07`, substituir o aceite dos bytes anteriores ou alterar a v2. Encerrada a reserva ligada à requalificação; cada consumidor ainda requer seu preflight e demais entradas.

## Task 1.08: Restauração em isolamento

- Depends on: 1.05, 1.07, 4.01
- Needs: 1.05 => migrador
- Needs: 1.07 => reserva
- Needs: 4.01 => canais
Rule scenario: BR-RESTAURO => AC-RESTAURO-1
Rule scenario: BR-RESTAURO => AC-RESTAURO-2
Rule readiness: ready

- Outcome: Caracterização local de BR-RESTAURO sob G2: restaurar efetivamente um corte lógico sintético em novo PGlite efêmero, reabrir e verificar dados, versão, objetos, ACL, posições e recibos antes de expor a porta normal. AC-RESTAURO-1/2 e aceite de referência permanecem vigentes.
- Owner/resolver: Autor único indicado pela Lead para a caracterização de 1.08; a Lead mantém os controles, a reserva e a decisão de integração. G2 de referência permanece com Infra e Marcelo.
- Inputs: `migrador` de 1.05, `reserva` v2 requalificada de 1.07 e `canais` v3 aceito de 4.01 para o contraste real de catálogo. PGlite 0.6.3/PGMQ 1.13.0, ADR, SDD, TESTES, MIGRACAO, DADOS, PERMISSOES e BR-RESTAURO; origem e destino exclusivamente sintéticos, quiescência antes do corte, fixture de objetos e ACL do mesmo corte, e oráculo independente. Declarar catálogo, dimensão e condições da fixture executada. Perfil de referência, envelope de recursos, perda e tempo toleráveis ainda dependem de aprovação prévia G2.
- Produces: restauro
- Write paths: lib/persistence/restore.ts, tests/unit/agrelli/restauro.test.ts, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, supabase/migrations, lib/database.types.ts, lib/persistence/migrate.ts, lib/persistence/migrations, lib/persistence/leases.ts, lib/persistence/channel-migration.ts, lib/persistence/adapters, lib/persistence/contracts, lib/persistence/select.ts, workers/data-service.ts, lib/channels, lib/integrations, docs/agrelli/plataforma/ADR-PGLITE.md, docs/agrelli/plataforma/MIGRACAO.md, docs/agrelli/plataforma/DADOS.md, docs/agrelli/plataforma/PERMISSOES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: pglite:fixture
- Acceptance: AC-RESTAURO-1: um corte sintético autorizado é restaurado em diretório distinto, fechado e reaberto via proprietário/porta real. Antes de admitir escrita normal, verificar chaves, hashes, catálogo e versão, posições, sequência, autorização da fixture, anexos e recibos, com estado e efeitos comparados sem rede. AC-RESTAURO-2: objeto referenciado ausente ou incompatibilidade de catálogo/versão mantêm o destino isolado, sem porta gravável publicada; relatar diferença sanitizada e verificar origem intacta. Contrastar também hash/tamanho/ACL divergentes e destino ausente de expectativa válida, já ocupado ou coincidente com a origem. Nenhum caso desta caracterização qualifica recuperação de referência.
- Stop: Suspender se faltarem corte quiescente, volumes exclusivos, catálogo compatível, oráculo independente ou bloqueio da porta de destino até a verificação. Se o ensaio exigir abertura de dois proprietários ativos, arquivo/dump físico obrigatório, alterar DDL/autorização aceitos, mudar admissão fora da reserva ou introduzir desenho de cutover, devolver a lacuna à Lead antes de gravar código. Sem backups reais ou dados retidos.
- Resume: A caracterização lógica local R3 já foi validada, sem baixa. Manter 1.08 aberta; sem G2 e demais provas a Lead não aceita `restauro` nem libera 1.09. Na futura prova de referência, conferir hashes, preflight e exclusividade e repetir AC1/2 com perfil, envelope, perda/tempo aprovados antes da medição. A [proposta G2 v1](design.md#g2-v1--proposta-de-referência-futura) não fixa RPO/RTO para DEV nem os comprova pela caracterização local.
- Fronteira de ensaio: `restore.ts` fica na manutenção interna de uma fixture lógica, sem comando operacional ou alteração do proprietário/driver. Gerar e povoar origem descartável, suspender toda escrita e operação em voo, ler um corte coerente do PGlite e objetos/ACL sintéticos correspondentes; fechar origem antes de preparar o destino. Identificar o corte separadamente do marcador do volume. Snapshot lógico transitório e objetos privados ficam somente em memória/scratch efêmero. Comparar por leitura independente e expectativa obtida da origem/fixture, sem aceitar igualdade calculada pelo mesmo importador como oráculo. Sem diretório existente, exportação de produção, serviço, envio ou reativação de dois proprietários.
- Restauração efetiva e barreira: preparar catálogo aceito no destino novo com o migrador explícito e aplicar dados pela manutenção privada, sem usar SQL do consumidor, repetir comandos históricos ou publicar eventos. Usar v2 de produto como prova-base e v3 de produto no contraste de catálogo/versão e observações de canal; permitir só o catálogo esperado para aquele ensaio. Antes de liberar uso normal, comparar versão, histórico por digest, identidade/marcador esperados, extensões e relações PGMQ da fila, catálogo/constraints da v3 quando aplicável e conteúdo/objetos do corte. Fechar a sessão privada, reabrir o mesmo destino pelo proprietário/porta real e conferir readback antes da liberação ao consumidor sintético; não confundir preparação privada gravável com autorização de escrita normal. Falha mantém o destino isolado, sem fornecer porta normal, sem alterar origem e com limpeza dos temporários próprios. Não alterar `migratePglite`, `openPgliteVolume`, DDL ou contratos aceitos.
- Oráculos de dados/autoridade: comparar conjuntos de chaves nos dois sentidos, hashes, ordenação/posições e vínculos sem órfãos. Preservar estado registrado em `pgmq.meta`, mensagens ativas/arquivadas da fila real `agrelli_work`, IDs, visibilidade, titular, geração, prazo, recibos de comando e efeitos pendentes, inclusive geração anterior à reserva atual. Reconstituir sequência de destino com estado, lacuna e próximo valor exato (não inferir por `MAX(msg_id)` nem por reenfileiramento); confirmar o próximo valor somente em controle descartável e nunca sobre a origem. Verificar anexos de referência, bytes, hash, tamanho e ACL sintéticas; controles autorizados e não autorizados, inclusive após revogação, por consulta da fixture e recibos pela porta, sem republicar história ou declarar autenticação de produção.
- API e limite: PGlite instalado 0.6.3 declara `dumpDataDir`, `loadDataDir` e `clone`; leitura da fonte distribuída confirma checkpoint de melhor esforço no dump, `loadDataDir` com checagem de `PG_VERSION` que não atesta o destino nem os objetos e `clone` com filesystem por proxy. A prova usa snapshot **lógico** e importação efetiva, não esses mecanismos físicos. Não qualifica `dumpDataDir` → `loadDataDir`, checkpoint físico, crash ou outro formato de backup. BR-RESTAURO não prescreve mecanismo físico; se a validação de referência exigir esse caminho, permanece uma prova própria a especificar sob G2. SHA-256 dos insumos instalados examinados, sem registrá-los como saídas no manifesto: sourcemap `dist/chunk-PURHYGXJ.js.map` `b4795e1a06bf97868f40cecb08f63f7c49db4fe799adafbfef9bb6733aa52ca9`, tipos `dist/interface-CnNdQWYm.d.ts` `11a7a45f6d84b11f5c56f660af52254eccf10e94505b6cb082b92513b6de5743`, pacote PGMQ `dist/pgmq.tar.gz` `b39942aa84effd7eaa87617a6dd3ff98bbae2fd111595a53a513b8671b90aa90`; lockfile em leitura.
- RED/GREEN observados na [caracterização lógica local até R3](#caracterização-lógica-local-f108--inicial-e-r1r2r3), com [provas integradas](#prova-integrada-f108--295-309-325-e-334-casos). A prova de referência segue pendente sob [G2](design.md#open-questions). Receita de preparação: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/restauro.test.ts`. RED por ausência/falha de restauração ou admissão indevida, não importação; GREEN com os dois AC e as regressões `tests/unit/agrelli/{reserva,migrador,transacao,proprietario,schema,extensoes,interfaces,canais}.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts`, mais tipos/lint focais. Sob `openchamber-heavy wait`/`claim`, sandbox SO sem rede, allowlist e `envDir: false`, fontes/toolchain em leitura, limites de recursos, scratch/cache/volumes próprios. Escrever só as seções F1.08 de SDD/TESTES quando houver prova; ligar ao contrato e a [MIGRACAO](../../../docs/agrelli/plataforma/MIGRACAO.md#procedimento-de-ensaio), sem atualizar runbook operacional. Serializar com 1.06 em `pglite:fixture`. Não reservar DDL compartilhado: instalar exclusivamente o catálogo aceito na fixture; qualquer alteração de schema sai do escopo e exige admissão separada.
- Entradas e pré-imagens históricas da preparação (39 caminhos; SHA-256 agregado `b15c80e84fbf7031f95940e2d1ef8f17998bccfba4e487f7e94ebbf74af702c6`): `docs/agrelli/plataforma/ADR-PGLITE.md`, `docs/agrelli/plataforma/SDD.md`, `docs/agrelli/plataforma/TESTES.md`, `docs/agrelli/plataforma/MIGRACAO.md`, `docs/agrelli/plataforma/DADOS.md`, `docs/agrelli/plataforma/PERMISSOES.md`, `docs/agent-references/data-modeling.md`, `docs/agent-references/database-migrations.md`, `supabase/baseline.sql`, `lib/persistence/adapters/pglite.ts`, `lib/persistence/adapters/pglite-inspection.ts`, `lib/persistence/owner.ts`, `lib/persistence/config.ts`, `lib/persistence/contracts/database.ts`, `lib/persistence/contracts/errors.ts`, `lib/persistence/select.ts`, `lib/persistence/compatibility.ts`, `lib/persistence/transaction.ts`, `lib/persistence/migrate.ts`, `lib/persistence/migrations/initial.sql`, `lib/persistence/extensions.ts`, `lib/persistence/volume-attestation.ts`, `lib/persistence/leases.ts`, `lib/persistence/migrations/leases.sql`, `lib/persistence/channel-migration.ts`, `lib/persistence/migrations/channels.sql`, `lib/channels/capabilities.ts`, `lib/channels/types.ts`, `workers/data-service.ts`, `lib/persistence/client/transport.ts`, `lib/persistence/service/dispatcher.ts`, `tests/unit/agrelli/reserva.test.ts`, `tests/unit/agrelli/migrador.test.ts`, `tests/unit/agrelli/transacao.test.ts`, `tests/unit/agrelli/proprietario.test.ts`, `tests/unit/agrelli/schema.test.ts`, `tests/unit/agrelli/extensoes.test.ts`, `tests/unit/agrelli/persistence/porta-dados.test.ts`, `tests/unit/agrelli/canais.test.ts`. Na preparação, `restore.ts` e `restauro.test.ts` estavam ausentes no disco/índice; pré-imagens de SDD `0f6fe01be8db49954a267b38084d0f7eca9d5a1c601d617c6cb4414fd91cef4b` e TESTES `b8f0f7a905fc70cd650270cd5c257c6b76e10400b67e2d1a46019ee304fa87ec`. Baseline só para regressão histórica, não entrada de restauração.
- Review candidate identity and reviewer: [R3](#caracterização-lógica-local-f108--inicial-e-r1r2r3) no candidato `47aa91451e10d005ef00dcc8c9a2a29ada8381e6b7b1ddbd94beea8c1645c142`, com PASS estático independente da caracterização local AC1/2 (`ses_d861fd4c2ffenMLJrswezUFGK7` / `msg_279e2a853001i1EBCepFMpMsKH`) e validação local pela Lead. Fixture e escritas liberadas. Aceite de referência sob G2 pendente; 1.08 segue aberta, sem promover `restauro` ou liberar 1.09.

### Caracterização lógica local F1.08 — inicial e R1/R2/R3

- **Inicial**, autor `ses_d87630f99ffeGHrQQfcqXjmhcA` / `msg_279953f570018OjencLFTRUmT1`: RED saída 1, 11 falhas comportamentais com destino ainda não restaurado; RED separado da ACL ausente. Uma rodada em `threads` terminou com código 137; os recibos não estabelecem causa. GREEN em `forks` saída 0, **138/138** (12 focais, 126 regressões). AC1: corte de origem quiescente fechada, novo destino preparado e reaberto pela porta real; v2/v3 com dois tenants, fila ativa e arquivada, efeito de geração anterior, recibo, objeto privado/ACL e próximo ID de controle `9007199254740997`. AC2: objeto/ACL, identidade de expectativa, catálogo, versão e caminhos inválidos sem entrega de porta; origem e sentinela preservadas. Agregado local das quatro saídas `453d307beb2e75205913c53b738ecb1dbfc51dae94c5529500468ecdd6ee89db`, distinto do guard global inicial `b3d9c6f22cfed2f4829cc0d26640be45aa90fbe344fc5cadeea0cb7c16d310f7`. JSON RED `3c205699c8df946be52cc42405d8e47c7ba5107612f6a25819ff16ad54388ae4`, ACL `1061259368949bd82f5361ac9718e7410d1f924e92fc3314d61e315f621cb6a9`, GREEN `034b6923fad8ef62e87e1de3800de66513cc0ace01c6680440a1d918e7b6031a`. Parecer `ses_d86698ec7ffesDGsX6wZDF90Sc` / `msg_27999f3080014IGHlIaN8tykwf`: **ADJUST AC1/2**, vínculo de identidade, coerência de recibo, oráculo independente, catálogo e barreira final.
- **R1/5**, mesmo autor / `msg_279b06ed50019p4nqUmWSdVZGS`: RED e RED discriminante saída 1. Recusas separadas de `databaseId` e marcador antes de criar destino; RLS v2, gatilho v3 e desvio após reabertura não publicam a porta; falha de remoção preserva categoria e código de limpeza sem caminho bruto. Oráculo independente por releitura inclui fila/arquivo, microssegundos, chave de conta v3, recibos e efeitos; alterar só horário ou conta torna o oráculo discriminante. Cinco vínculos `beginEffect` incoerentes passam a ser recusados; inspeção do tenant não expõe metadados globais. GREEN **26/26** focal e **152/152** no recorte, 138 nomes/resultados preservados + 14. JSON RED `cdba4724a0ff1906ee5c4274251ac3ff006e796d726899df8c71bf1d341904fa`, discriminante `c75981e769e40cdea6fd1ef20c8bcca50ff4f1bef2a109cdfb64b14ba97a3dbe`, final `c890bdbff6046b8a9800dda0b7216360b4dfdea8fee38ad0c1cef4e4c46c718c`. **Errata do autor** `msg_279b1ff6d001dxHe4ThANJYnhn`: JSON focal 26/26 `f92cc57ffe2ce2db66112759052bd543a95e672340f41550e345f43161da1ccd`; não é o JSON focal do operador. Guard global `a8d116b71cf4130ff71e3f5fa46911958489a8fdb447771f02b0d1871d756421`, agregado local `26608bf7e8c7fded46f983d210e9dbd867836a806e9ca550100e31fee6cd09f1`. Parecer `ses_d864e2671ffenh0opBsuYRx3X7` / `msg_279b4b882001ZHB9lr13MM0v3z`: PASS estático AC2; **ADJUST AC1** pela correspondência entre `lease.reconcile` e efeito.
- **R2/5**, mesmo autor / `msg_279c84b11001Ijrkxpx1Pd5aN1`: RED saída 1, 12 cortes inválidos deixavam publicar porta; RED complementar isolou o 13º (evidência com formato inválido) após corrigir a chave dos controles positivos na fixture. GREEN **42/42 focais + 126/126 regressões** em execuções seriais, 152 identidades/resultados preservados + 16. Efeito pendente não admite recibo conclusivo; cada terminal exige exatamente um ligado à organização, obrigação, geração histórica, estado e referência remota; `not_performed` exige evidência válida e igual, `confirmed` não a inclui. Treze recusas `data`, sem porta nem mutação da origem; três controles preservaram os resultados do produtor real, inclusive `confirmed` v2 e `not_performed` v3. JSON RED `a5195b25dbcbbafae912e502bf77c43afc275963d3a631b8add055d411738681`, complementar `055b72772b87104e31759eac79449f19c6311fd938c476f8b235b2a7d28c8f67`, GREEN focal `59c6145e59d67065b0a8e7610aecd27f3855829001beaa14b534bbc4bbf3c25a`, regressão `d589577157ac924289adb9c4692d55a6366ae3538716600fe00eae9612cf0233`. Guard `a537ace77a890612c0bde7e356996fac9fe365764f30225c1fb84484b85c3777`, agregado local `3a36f47cced9700b2f9001b8a1ac6763bc709473ce3ead426fa4af308670a98f`. Parecer `ses_d86368bc5ffeX2NGfftCKP6166` / `msg_279cc5ea300185NHcrPVC2wl0R`: achado de conciliação fechado, **ADJUST AC1** pela possibilidade de publicar porta com recibo irrecuperável por chave vazia.
- **R3/5**, mesmo autor / `[identificador privado omitido]`: RED inicial e mínimo saída 1 sobre R2; a segunda execução manteve ordem canônica para isolar a chave vazia. Oito negativos (um de conciliação e sete de `lease.enqueue`) deixavam publicar porta; GREEN retorna `data`, sem porta nem diretório de destino, com origem intacta. A regra de organização/ator/chave é a da porta (texto não vazio igual ao próprio `trim()`, sem normalização ou nova restrição); o positivo confirma UUID local e resultado exatos em chave válida com caracteres preservados. **51/51 focais + 126/126 regressões**, 168 nomes/resultados preservados + nove. JSON RED inicial `3de4fde94dbc7ca160e9019675a4b16196a877f0c488bef732810beea87f9bab`, mínimo `4759c3bf412020ebc032ae208e5ec30d8a83da26dc227afbb4d02d866f370742`, GREEN focal `e020328ff4609446b1f5f802632ea10469c5eea9820b39aa5020bd74f9f80195`, regressão `7e72b32c985455e9c87dfdc4090b73f98262cc40fe85a971262d393f33feac25`. Parecer `ses_d861fd4c2ffenMLJrswezUFGK7` / `msg_279e2a853001i1EBCepFMpMsKH`: **PASS estático independente da caracterização lógica local AC1/2**, sem ajuste remanescente; G2 e 1.08 abertos.
- **Comandos e limites do autor** (recibos, não reexecução): `TEST_LOAD_LOCAL_ENV=false /tool/bin/node --max-old-space-size=512 --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --pool forks --maxWorkers=1 --no-cache --reporter=default --reporter=json --outputFile.json=/scratch/results.json <alvos>` sob `openchamber-heavy wait`/`claim`. Inicial RED em `threads`, reporter verbose, `restauro.test.ts` e filtro ACL `-t 'AC-RESTAURO-1:'`; GREEN inicial em `forks`. R1 RED focal `-t '^R1 '` e `-t '^R1 .*incoerência|^R1 .*falha de limpeza=true'`; R2 `-t '^R2 '` e `-t '^R2 .*(do produtor|idêntica)'`; R3 `-t 'R3 '` e `-t 'R3 recusa recibo real'`. GREEN focal `tests/unit/agrelli/restauro.test.ts`; regressões `tests/unit/agrelli/{reserva,migrador,transacao,proprietario,schema,extensoes,interfaces,canais}.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts`; R2/R3 separaram os processos. `tsc --project /scratch/types.json` e `eslint --no-cache --max-warnings 0 lib/persistence/restore.ts tests/unit/agrelli/restauro.test.ts`, com mesmos flags de Node, saída 0 em todas as etapas. Bubblewrap sem egress, `envDir: false`, fontes/toolchain em leitura, allowlist, 2 CPUs, 3 GiB, 96 tarefas, swap zero, scratch 768 MiB, 64 MiB/arquivo e 420 s; limpeza e liberação reportadas.

### Prova integrada F1.08 — 295, 309, 325 e 334 casos

Operador `ses_d873c69aeffekG5BA8aKSlfrkZ`: inicial `msg_2799df7e0001CFJ2Lo0PjoeLE8` **295/295** (283 anteriores e 12 de restauro); R1 `msg_279b961d3001KE13ZUtyLxq4Xs` **309/309** (14 novos); R2 `msg_279d1d334001VWYxxBhZguAdHI` **325/325** (16 novos); R3 `[identificador privado omitido]` **334/334** (nove novos). Em cada sucessor, os nomes e resultados de base permanecem iguais; 19 arquivos, três processos, 240 UTC, 43 HTTP Honolulu e restauro UTC em `forks` (12/26/42/51 casos, respectivamente). Vitest, cotejo, typecheck e lint focais reportados com saída 0 em cada candidato. O ensaio inicial preservou os 283 anteriores; o processo exclusivo R3 restaurou 51/51 em 225,06 s. Sem suíte geral ou novo gate amplo.

Comandos do operador: as duas listas UTC/HTTP e prefixo `v` de [279/283](#ensaios-integrados-da-onda-parcial--279-e-283-casos), em `/repo` com `TEST_LOAD_LOCAL_ENV=false` e `envDir: false`, mais o processo de restauro UTC com `ulimit -f 65536`, `HOME=/restore-scratch/home TMPDIR=/restore-scratch/tmp XDG_CACHE_HOME=/restore-scratch/cache timeout -k 5s 420s node --max-old-space-size=512 "${v[@]:1}" --pool forks --outputFile.json=/scratch/rest.json tests/unit/agrelli/restauro.test.ts`. `timeout -k 5s 90s node --max-old-space-size=512 --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit`; `timeout -k 5s 75s node --max-old-space-size=512 --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/persistence/{restore,channel-migration,leases}.ts workers/data-service.ts tests/unit/agrelli/{restauro,canais,reserva}.test.ts`. Sob `openchamber-heavy`, Bubblewrap apenas loopback sem rotas, UID/GID 65534, fontes/toolchain somente leitura, ambiente por allowlist, sem HOME ou sockets do host; 2 CPUs, 3 GiB, 96 tarefas, 310 s CPU, swap/core zero, 1.024 descritores; tmpfs privados 1 GiB geral e 768 MiB restauro, limites de arquivo 512 e 64 MiB. Operador reportou sockets e diretórios de fixture zerados, scratches vazios, scope/ticket e fixture/IPC liberados.

Identidades: os hashes iniciais do autor para 12/126/138 usaram linhas ordenadas `JSON.stringify([caminho, nome completo, status])` unidas por LF **sem** LF final; o cotejo D1 de nomes é `caminho<TAB>nome completo<LF>` ordenado. Autor e operador reproduziram ambos, resolvendo a divergência inicial. Nomes integrados D1, em ordem 295/309/325/334: `17650f2cb9e9b6635096bd852b873b29547047e9b50fef7f28e4d14a0996a6b2`, `97e57efe2962d39024452ff0c927a4d6d9b30ad92ec8a3248a98aa7d83a343da`, `63ddfe6eef115770d6bd492cabce1faa30c42dd5d8a56f0be5636d0baa82e834`, `6292ae969b6007660fa7e50d28e237a60c3398d8e29e5e9fc76ff9b890c7400b`. Resultados D1 309/325/334: `63b7b5c905c41810b6e6f9cecc1361783d3323c66a836fb46104fdc1ec76e37b`, `88cd481baae4c50ed35b7b6316caa7ee99300a9e4efccd5a1f7bb87c635b8284`, `263465567fe5f10a72a65dd0245b57886bce73acd6359b09fdac110a9d08189a`. Em R3, 168 anteriores `3d3c2ca629eb53797672cbcdd44c9b1c3abccb9ab6de291ef3d862d88edb664a` e nove novos `806fba12c1a05c24bf888636f48b585d94d5bb0349e5d765a95b798d26339cdd`; 177 no recorte `4bc546948082f3d30579d3f1cfc4dae70f7cadb15c5ce722ba55a6d148f8bc19`. JSON bruto do operador de restauro, por candidato: `4803128d80e719f6fa69bbc0e166ac35cdb286048a79d4f97f6a7f9e98e87a6a`, `3157c1c95729199597d9e80729a351be371ef3630293af6bb6df8eb99b514a23`, `a3267eb3fc2d4aaa0eea82400ef488f3bc4e04b2b57d1dd2fa48018a30c073fc`, `691fc6e3a5fdd11015c8ebbb444569442771672080cbab6405382c7b774e66c2`. Estes hashes são de recibos; não foram relidos logs brutos no registro. F3.04 vinculada apenas opacamente pelo guard, fora dos ensaios.

**Caracterização local R3 validada pela Lead, sem aceite de referência.** Candidato executado `47aa91451e10d005ef00dcc8c9a2a29ada8381e6b7b1ddbd94beea8c1645c142`, manifesto `343ffc3a281f572e938e956136f47f3942c1bbb7da481bedac4b02995b2eec41`, agregado das quatro saídas `9f5e1549f0982945257af5bab0a626c142d2a99d4d39e4ef72c4d7cd60440d41`. SHA-256 diretos: `restore.ts` `e414498325573851f725bd5ddfdeb7af12f2b58b9f3319c382cb79dd191b71b1`; `restauro.test.ts` `d2e0e14699f147f2d4a709043e4bc59d30f4cc9254988b4dcd0234fb74375c41`; [SDD](../../../docs/agrelli/plataforma/SDD.md#restauração-em-isolamento-f108) `b345b924d96809277c89363bd722c3366a5b6b9fee25c2472c9277d5229deae4`; [TESTES](../../../docs/agrelli/plataforma/TESTES.md#restauração-em-isolamento-f108) `b426400e63df8f4a6319e02f81920e88475f8ab67c03f01cda55b1fee780aab0`. Os documentos descrevem o mesmo corte lógico, validação anterior à oferta da porta, controles de ACL e chaves sem normalização; seções externas reproduzem pré-imagens. Não há prova de dump físico, queda abrupta, produção, RPO/RTO ou G2. Sem baixa, sem liberação de `restauro` para 1.09. Escrita, scratch e `pglite:fixture` liberados.

## Task 1.09: Recuperação após interrupção abrupta

- Depends on: 1.07, 1.08
- Needs: 1.07 => reserva
- Needs: 1.08 => restauro
Rule scenario: BR-FALHA => AC-FALHA-1
Rule scenario: BR-FALHA => AC-FALHA-2
Rule readiness: ready

- Outcome: Recuperação após interrupção abrupta: recuperar commits confirmados e separar trabalhos não executados de efeitos remotos incertos.
- Owner/resolver: Responsável técnico de persistência. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado; docs/agrelli/plataforma/ADR-PGLITE.md e specs/pglite-central/spec.md.
- Produces: falha
- Write paths: lib/persistence/recovery.ts, tests/unit/agrelli/falha.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pglite:fixture
- Acceptance: AC-FALHA-1: o replay lê o mesmo recibo e não duplica a obrigação; AC-FALHA-2: não reenviar, manter intenção incerta e reconciliar.
- Stop: Caso o contrato não possa distinguir as condições de AC-FALHA-1 e AC-FALHA-2, ou falte baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-FALHA-1 de AC-FALHA-2 na mesma versão antes de liberar falha.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/falha.test.ts`. Ainda não executado. Exercitar «o processo cai após commit antes do ACK» e «a queda ocorre após envio e antes de registrar a resposta». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/persistence/recovery.ts`, implementar e validar o contrato BR-FALHA na fronteira indicada; instrumentar a fronteira de commit, cancelar e reiniciar no diretório de ensaio e comparar o estado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/falha.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Prova específica: Reabrir o mesmo diretório PGlite; reler recibo e posição sem repetir efeito.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-FALHA e dos consumidores de falha.

## Task 1.10: Envelope de operação e decisão de viabilidade

- Depends on: 1.06, 1.09, 1.13
- Needs: 1.06 => carga
- Needs: 1.09 => falha
- Needs: 1.13 => transporte-dados
Rule scenario: BR-SIZING => AC-SIZING-1
Rule scenario: BR-SIZING => AC-SIZING-2
Rule scenario: BR-SIZING => AC-SIZING-3
Rule readiness: blocked

- Outcome: Envelope de operação e decisão de viabilidade: comparar no PGlite picos, crescimento, CPU, memória, disco, fila e recuperação com limites aprovados antes da medição.
- Owner/resolver: Responsável técnico de persistência. Infra e Marcelo: fixar limites e aprovar perfil de referência
- Inputs: baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado; docs/agrelli/plataforma/ADR-PGLITE.md e specs/pglite-central/spec.md.
- Produces: sizing
- Write paths: docs/agrelli/plataforma/ADR-PGLITE.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-SIZING-1: emitir recomendação de capacidade com versão e perfil de carga; AC-SIZING-2: não aprovar migração nem trocar o banco de destino por inferência; AC-SIZING-3: registrar saturação e impedir a promoção do banco.
- Stop: Bloqueio G2 no desenho. Caso o contrato não possa distinguir as condições de AC-SIZING-1 e AC-SIZING-2, ou falte baseline SQL, fixtures sintéticas e diretório PGlite de ensaio autorizado, suspender.
- Resume: Infra e Marcelo: aprovar perfil final e limites do futuro ensaio, tomando a [proposta G2 v1](design.md#g2-v1--proposta-de-referência-futura) como referência. Revalidar insumos e distinguir por prova AC-SIZING-1 de AC-SIZING-2 na mesma versão antes de liberar sizing.
- Conferência documental: partir de `docs/agrelli/plataforma/ADR-PGLITE.md` e do [delta](specs/pglite-central/spec.md), reconstruir a decisão nos casos AC-SIZING-1, AC-SIZING-2, AC-SIZING-3 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Prova específica: Conferir carga, recuperação e reconexão do serviço PGlite contra os limites G2. Sem metas aprovadas ou medições suficientes não promover.
- Fechamento Bridge — F1.10: usar as medições dos consumidores de carga, recuperação e transporte (F1.06/09/13) e contrastar decisão dentro do envelope aprovado, ausência/violação de limite e saturação apesar de HTTP sem erros. O parecer documentado não é por si RED/GREEN nem `policy_test` de AC-SIZING-1/2/3; sem provas válidas vinculadas ao ID, o fechamento permanece bloqueado, além do bloqueio G2 vigente.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SIZING e dos consumidores de sizing.

## Task 1.11: Contrato de dados e seleção exclusiva

- Depends on: 0.02
- Needs: 0.02 => legado
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-1
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-2
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-3
Rule scenario: BR-PORTA-DADOS => AC-PORTA-DADOS-4
Rule readiness: ready

- Outcome: Contrato de dados e seleção exclusiva: compor o serviço somente com a fábrica PGlite, sem exigir fábrica externa, conexão SQL remota nem dependência de driver no consumidor.
- Owner/resolver: Responsável técnico de persistência; divergências do contrato voltam a Marcelo, sem fallback externo.
- Inputs: docs/agrelli/plataforma/ADR-PGLITE.md, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md e specs/pglite-central/spec.md; ambiente autorizado isolado e fixtures sintéticas.
- Produces: porta-dados
- Write paths: lib/persistence/contracts/database.ts, lib/persistence/contracts/errors.ts, lib/persistence/config.ts, lib/persistence/select.ts, tests/unit/agrelli/persistence/porta-dados.test.ts, docs/agrelli/plataforma/SDD.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: data:contract
- Acceptance: AC-PORTA-DADOS-1: aceitar a mesma operação e o mesmo protocolo sem modificar ou recompilar o consumidor; AC-PORTA-DADOS-2: não admitir tráfego de dados nem escolher um modo por ordem de tentativa; AC-PORTA-DADOS-3: sinalizar indisponibilidade sem inicialização implícita nem desvio de destino; AC-PORTA-DADOS-4: rejeitar o pedido antes de qualquer consulta; os imports de drivers ficam restritos à infraestrutura.
- Stop: Suspender se o consumidor precisar conhecer o banco ou se a composição exigir uma segunda fábrica.
- Resume: Corrigir a condição de parada de 1.11, confirmar identidade e isolamento das fixtures e repetir todos os cenários vinculados no mesmo candidato antes de liberar porta-dados.
- Contraste do teste: o perfil `postgres` com referência válida, mesmo acompanhado da fábrica legada, é recusado antes de I/O. O resumo disponível não traz a saída cronológica de RED desse teste; não tratar o comando ou o controle de recusa como recibo de RED.
- Saída consumível: composição exclusiva em `lib/persistence/config.ts` e `lib/persistence/select.ts`, preservando `DataPort.execute` e `lookupReceipt`. A porta aceita uma fábrica PGlite instrumentada; exclusividade real do volume (F1.03) e transporte entre processos (F1.13) seguem sem prova neste recorte.
- GREEN registrado: [qualificação local](../../../docs/agrelli/plataforma/TESTES.md#qualificação-local-do-sql-de-origem) e [SDD](../../../docs/agrelli/plataforma/SDD.md#contrato-de-persistência-comum); 42 casos de composição com três de SQL somaram 45, com revalidação focada e regressão registradas em [tasks.md](tasks.md). A suíte geral não foi aprovada.
- Review candidate identity and reviewer: `deleg_d5800ab3` pertence ao delta anterior. Para a direção PGlite exclusiva, [tasks.md](tasks.md) vincula `deleg_33083e1d` ao candidato `dfd5b1c36f136f65502bb999a321bc11d5b77f0197c3fec498f66424775b1980` e a revalidação ao candidato `2ecc45c2ea15d5ae312781501ab8d44c6f7b267070ab55b13cd55d3555d24988`, sem alegar novo parecer sobre este último.


## Task 1.13: Transporte autenticado e recuperação da conexão

- Depends on: 1.04, 1.07
- Needs: 1.04 => transacao
- Needs: 1.07 => reserva
Rule scenario: BR-TRANSPORTE-DADOS => AC-TRANSPORTE-DADOS-1
Rule scenario: BR-TRANSPORTE-DADOS => AC-TRANSPORTE-DADOS-2
Rule scenario: BR-TRANSPORTE-DADOS => AC-TRANSPORTE-DADOS-3
Rule scenario: BR-TRANSPORTE-DADOS => AC-TRANSPORTE-DADOS-4
Rule scenario: BR-TRANSPORTE-DADOS => AC-TRANSPORTE-DADOS-5
Rule scenario: BR-TRANSPORTE-DADOS => AC-TRANSPORTE-DADOS-6
Rule readiness: ready

- Outcome: RPC interna tipada sobre Unix socket privado em sandbox, entre cliente e serviço em processos distintos. Autenticar sessão, revalidar autoridade por operação, correlacionar respostas, impor prazos e fila limitada e recuperar recibos de `lease.*` na mesma autoridade.
- Owner/resolver: Mesmo autor de F1.13 (`ses_d87339bc9ffekg38er2pjz67PH`) detém a correção R2/5 e os recursos exclusivos. A Lead mantém os três arquivos compartilhados e responde por conciliar a revisão de BR-TRANSPORTE-DADOS e a requalificação de BR-RESERVA no sucessor; o autor não dá baixa nem libera dependentes.
- Inputs: `transacao` (1.04) e `reserva` (1.07, aceite histórico no pacote `bcb4ef1d87b4497bdeff7b2b55395671b2d59835f93e4c79bc942d5a4aaed93e`), proprietário/porta e migrador F1.05. A correção parte de F1.13 R1 em `d398fb29e4fd4705106c97f19ab2d3535bf1c310dd39ca961564de0ae7b7ad8f`; `DataPort`, `RequestContext`, composição do worker e do dispatcher R1, PGlite 0.6.3, PGMQ 1.13.0, SQL de produto v2, catálogo e credenciais sintéticas, volume descartável exclusivo, SDD, TESTES, ADR, PERMISSOES e BR-TRANSPORTE-DADOS congelados conforme grupos abaixo. F3.02/03 não são insumos do conserto; entram apenas congeladas na regressão integrada de 223 casos.
- Produces: transporte-dados
- Write paths: lib/persistence/leases.ts, tests/unit/agrelli/reserva.test.ts, tests/unit/agrelli/persistence/transporte-dados.test.ts, tests/unit/agrelli/persistence/fixtures/data-service-ipc-child.ts, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/persistence/migrations, lib/persistence/transaction.ts, lib/persistence/migrate.ts, lib/persistence/contracts/database.ts, lib/persistence/adapters/pglite.ts, lib/persistence/select.ts, lib/persistence/client, lib/persistence/service, workers/data-service.ts, lib/integrations, tests/unit/agrelli/adapter.test.ts, tests/unit/agrelli/capacidades.test.ts, docs/agrelli/plataforma/INTEGRACOES.md, docs/agrelli/plataforma/PERMISSOES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: data:transport, data:service, pglite:fixture, ipc:fixture, persistencia:reserva
- Acceptance: AC-TRANSPORTE-DADOS-1: correlacionar retornos fora de ordem e expirar o tardio, sem cruzar escopo. AC-TRANSPORTE-DADOS-2: recuperar o recibo da mesma chave após commit sem ACK, reautenticação e novo ID de tentativa, sem repetir efeito. AC-TRANSPORTE-DADOS-3: mesma chave e intenção convergem; preservar conflito sem novo efeito quando a intenção diverge e há autoridade atual para ambas as operações/obrigações. AC-TRANSPORTE-DADOS-4: revogação na sessão aberta e, separadamente, de recurso ou operação não revela recibo protegido nem sinal específico da sua existência, inclusive ao decidir ou publicar um conflito. Saturação e catálogo continuam recusando trabalho excedente ou desconhecido sem descartar obrigação confirmada. AC-TRANSPORTE-DADOS-5: desfecho de mutação sem comprovação permanece incerto e correlacionado, sem reenvio ou fallback. AC-TRANSPORTE-DADOS-6: preservar bigint, decimal, UTC, nulo, vazio e ordem estável na leitura paginada pelo IPC.
- Stop: Suspender ante deriva, falta de exclusividade, RED comportamental, autorização da obrigação/operação persistidas, ou se a solução exigir mudança de schema, escopo da chave, protocolo, autoridade do cliente, caminho fora da reserva ou comportamento não coberto pelo contrato. Devolver a divergência à Lead antes de ampliar o escopo.
- Resume: Reconferir pré-imagens, base e preflight R2; autor único executa RED/GREEN e devolve candidato com identidade dos 223 casos anteriores mais os novos, tipos/lint focais e provas F1.07/F1.13. Perante a alteração do insumo aceito, a Lead exige revisão independente dos dois contratos no sucessor e requalifica `reserva` antes de liberar consumidores; manter a marca e o parecer históricos da F1.07, sem transferi-los aos novos bytes.
- Composição e fronteira: `transport.ts` transporta mensagens RPC limitadas pelo socket no diretório `0700`; `data-client.ts` correlaciona tentativas e administra expiração/reconexão sem reenvio. `dispatcher.ts` aplica catálogo, autenticação, orçamento e escopo confiável por requisição/recibo, inclusive após mudança na sessão aberta; autenticação repetida e consulta autorizada permanecem operações distintas de executar. Principal, organização e direitos vêm do servidor, nunca do corpo. `workers/data-service.ts` compõe o listener apenas por entrada explícita; mantém a abertura normal do proprietário e o vínculo do catálogo. O único filho de ensaio `tests/unit/agrelli/persistence/fixtures/data-service-ipc-child.ts` concentra o bootstrap e os controles sintéticos de ordem, commit/ACK e leitura sem colocar rotina de fixture no worker, nem depender de infraestrutura real. Não expor SQL, volume, driver ou escolha de banco; não ativar listener por importação.
- Recibos e leitura: manter a v2 de produto e `DataPort.execute`/`lookupReceipt` no bind `lease.*`. O recibo é local, pela mesma autoridade; chave de comando, obrigação do recibo e ID de tentativa têm papéis distintos. R2/5 abre somente a exceção de autorização da reapresentação em `leases.ts`; sem ledger paralelo, v3, recibo universal ou mudança no escopo da chave. `lib/persistence/service/receipts.ts` continua fora da reserva. A leitura de fidelidade opera no banco da fixture, sem schema de produto novo ou metas G2.
- Reserva R2/5 e serialização: em `leases.ts`, autorizar escrita somente na decisão de reapresentação de recibo; `reserva.test.ts` é opcional, apenas para regressão direta da fronteira. A fixture IPC pode mudar somente para os controles determinísticos desta prova; documentação somente nas seções F1.13 de [SDD](../../../docs/agrelli/plataforma/SDD.md#transporte-e-retomada-f113) e [TESTES](../../../docs/agrelli/plataforma/TESTES.md#transporte-e-retomada-f113). `leases.ts` e, se editado, `reserva.test.ts` também são saídas de 1.07: intervenção sucessora serializada, sem segundo escritor; reserva `persistencia:reserva` vincula a renovação da prova do produtor, além de IPC e fixture exclusivos. A Lead suspende nova liberação dos consumidores de `reserva` enquanto o delta e a requalificação dos dois contratos não forem aceitos. Preservar o aceite histórico e todo o restante de F1.07, inclusive a v2.
- R2/5, fronteira a requalificar: em `bindWorkLeases`, manter autorização atual da operação/obrigação solicitadas e exigir também autorização da operação e da obrigação persistidas para determinar e publicar conflito derivado do recibo. Usar a mesma autoridade do servidor consultada por `lookupReceipt`; a verificação sobre o vínculo persistido deve participar da revalidação já usada pelo dispatcher antes da resposta, sem expor o registro ao transporte ou criar um segundo caminho de autorização. Se faltar autoridade sobre o original, devolver resposta sem sinal específico de conflito ou dado privado e sem novo efeito. Nenhuma resposta de erro leva recibo. Com ambos os vínculos autorizados, preservar `conflict` e o comportamento do replay, inclusive após reconexão. A mudança fica dentro do bind proprietário; se o mecanismo existente não sustentar essa prova, voltar à Lead antes de propor mudança em worker, dispatcher ou contrato.
- R2/5, prova pendente: primeiro RED em IPC com v2 real; usar barreiras da fixture para revogar somente o recurso persistido e, separadamente, somente a operação persistida, antes da decisão e entre decisão e publicação. Manter sessão e solicitação atual autorizadas nesses contrastes. Comparar com `lookupReceipt`, com vínculo original sem autorização e com caso autorizado a ambos; conferir a resposta sanitizada e os contadores/recibos de PGlite/PGMQ sem nova mutação. Repetir no GREEN os casos irmãos de replay, os seis AC de transporte, ambos os AC da reserva e as 223 identidades integradas mais os novos casos, preservando asserções e registrando deriva de cobertura. Não contar prerrequisitos ou controles negativos como novos ensaios nominais. Tipos e lint focais; revisão independente de F1.07 e F1.13 no mesmo sucessor. Sem efeito externo, autoria concorrente, suíte geral insegura ou aceite nesta etapa.
- Entrada congelada da frente (27 caminhos; SHA-256 agregado `9a834af19f6c92581b42e4060bb074dfc9bc8f8a6ff39f94c77ff7f1c76a6f92`): `docs/agrelli/plataforma/ADR-PGLITE.md`, `docs/agrelli/plataforma/SDD.md`, `docs/agrelli/plataforma/TESTES.md`, `supabase/baseline.sql`, `lib/persistence/adapters/pglite.ts`, `lib/persistence/adapters/pglite-inspection.ts`, `lib/persistence/owner.ts`, `lib/persistence/config.ts`, `lib/persistence/contracts/database.ts`, `lib/persistence/contracts/errors.ts`, `lib/persistence/select.ts`, `lib/persistence/compatibility.ts`, `lib/persistence/transaction.ts`, `lib/persistence/migrate.ts`, `lib/persistence/migrations/initial.sql`, `lib/persistence/extensions.ts`, `lib/persistence/volume-attestation.ts`, `lib/persistence/leases.ts`, `lib/persistence/migrations/leases.sql`, `workers/data-service.ts`, `tests/unit/agrelli/reserva.test.ts`, `tests/unit/agrelli/migrador.test.ts`, `tests/unit/agrelli/transacao.test.ts`, `tests/unit/agrelli/proprietario.test.ts`, `tests/unit/agrelli/schema.test.ts`, `tests/unit/agrelli/extensoes.test.ts`, `tests/unit/agrelli/persistence/porta-dados.test.ts`. Baseline somente para a regressão congelada, nunca entrada do motor. Pré-imagens existentes: worker `9a2d9a1257ae1ec6e3f5d2340d3b0e5290f76c47a5197315d0d3dfcb4819c268`, SDD `564d77e1f82a817b37b2643cadab0e35d190a68f32f8a4920e592586baf89dc1`, TESTES `8588675d0571a8939d539679469b632b23951eda71a1b7f2291546f8e5e06b35`. As cinco adições estavam ausentes no disco e no índice.
- Review candidate identity and reviewer: provas e pareceres anteriores vinculados abaixo; novo parecer independente, prova R2 e requalificação de `reserva` ainda pendentes. O executor devolve à Lead provas/bytes e libera escritas e recursos antes da revisão.

### Evidências F1.13 antes de R2/5

- Entrada original: preflight `084777c1f51fd4b969112638753b56809f6fa04dddb79af42a1323b4680a2a34`, manifesto `96dbb1eec364ffcff7722f658211ba1279f2376c7b7ecae94ca0025c61bc4acc`, mesmos base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`; preflight histórico reconstruído em memória antes do refinamento. As oito saídas iniciais tinham agregado `e81da022472a5915793b15093651134791f7744b154c252dca305b398856094a`. O aceite de `reserva` em F1.07 permanece vinculado ao pacote histórico; `leases.ts` e o teste respectivo ainda reproduzem os hashes aceitos antes de R2.
- Inicial, recibo do autor `ses_d87339bc9ffekg38er2pjz67PH` / `msg_278f7d143001YN77VRTXN0ZyT9`: RED e contraprova saída 1, seis asserções de conexão (a pré-imagem abria v2 sem listener), sem falha de importação. Controle 118/118 e GREEN 124/124 em nove arquivos, tipos/lint focais saída 0. Por AC: resposta fora de ordem e prazo (1); obrigação, PGMQ, recibo e execução únicos após perder ACK (2); colisões de corpo e obrigação sem novo efeito (3); sessão/recurso, catálogo, envelope e saturação no recorte inicial (4); desfecho incerto sem reexecução (5); bigint/decimal/UTC/nulo/vazio/ordem íntegros (6). SHA-256 das identidades dos seis casos `7ff007471bd4209c18127714639cdb1962b9ea88b1bd266a0d8d407a0247fc17`; 118 regressões `4f9acdcfcbd5b73d5ad1af5191ce5944cb8c424e6933782c7baec9203bdbec34`; JSON RED `a8701e179053b699caef18dc9fc62df4ddc6c6122c779a77e3514811bba9528d`, GREEN `c3f2c70d589946aeb5c198278c4fda6bdc6f8bb7c3725a991ed56295afb03abe`.
- Primeiro parecer integrado, `ses_d87069fefffeL1vzzZhI5LOxPM` / `msg_278fc909b001ROzvP3ib5RuKmk`: **ADJUST**, sessão não vinculada à autorização efetiva durante espera e falta de revalidação do recurso antes da resposta, inclusive incerteza após revogação pós-commit. A prova inicial não fechava AC4/AC5 nessa fronteira.
- R1/5, mesmo autor / `msg_2790822c6001XHH5S78PMgo91M`: RED saída 1 no listener funcional, três casos e quatro asserções por escrita durante revogação na espera, divulgação de resultado e recibo, e `denied` após possível commit. GREEN 10/10 focal e 128/128 com regressões, tipos/lint focais saída 0. A barreira de AC1 passou a observar o quadro expirado enquanto a tentativa nova permanecia pendente no mesmo socket. Para AC4, vinculou autorização à sessão exata até o bind e revalidou sessão/recurso antes da resposta; sessão válida do mesmo ator em outra conexão seguiu autorizada. Em AC5, perda de autoridade após possível commit produz `uncertain` correlacionado e a releitura autorizada recupera o recibo sem repetir execução. SHA-256 dos 124 pares preservados `7e7e71109c03e7a1cfd40ec026fde18f4dca0b2a92cbaead3aae38ac768b106c`, quatro novos `3aeef3ec74a422f3d2490ea66eae9920b91ed5def3e14289827abd4d7c52b2e7`; JSON RED `9fe2ba7bd0e640ce53d3948f32cebad1630d479420c4ae44091b1396dd6f5086`, GREEN focal `b18a06b3fced976b357ebb650001038857eb0f3b87740b4661cad1fed4c52fd5`, integrado `002bb7fcac51f6821a3775ecd41011085341ed5dda5cd09c152f0c8e2cfc0978`. Oito saídas R1 reconfirmadas `fa5cf7863125c8f8841479d0634c3ca079376c7531eb95f191d79432856c8501`.
- Comandos do autor, sob `openchamber-heavy wait`/`claim`: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile=/scratch/report.json tests/unit/agrelli/persistence/transporte-dados.test.ts`. Para o GREEN com regressão, acrescentar `tests/unit/agrelli/{reserva,transacao,migrador,proprietario,schema,extensoes,interfaces}.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts` (controle só nesses oito arquivos). `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit` com config focal estendida da raiz (Node, sem incremental; persistência, worker e dois ensaios IPC); `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/persistence/client/{data-client,transport}.ts lib/persistence/service/dispatcher.ts workers/data-service.ts tests/unit/agrelli/persistence/{transporte-dados.test.ts,fixtures/data-service-ipc-child.ts}`. Bubblewrap com ambiente por allowlist, `envDir: false`, fontes/toolchain somente leitura, sem rede externa, 2 CPUs, 3 GiB, swap zero e 96 tarefas, scratch de 1 GiB; na execução inicial, 300 s CPU, arquivo de 128 MiB, 420 s de parede. Avisos conhecidos de loader e `pages/`. Recibos sintéticos locais, sem prova de queda abrupta, interrupção SQL ou ativação.
- Parecer sucessor, `ses_d86f6e4acffehhT6ZaQimYl34M` / `msg_2790cefed001nYrSRo5bpQxJpU`, no candidato `d398fb29e4fd4705106c97f19ab2d3535bf1c310dd39ca961564de0ae7b7ad8f`: PASS estático em AC1/2/5/6 e AC3 sob autoridade vigente; **ADJUST em AC4**, conformidade, qualidade da cobertura, segurança focal e integração. A comparação em [replay do bind](../../../lib/persistence/leases.ts#L131) precede a autorização da operação/obrigação persistidas, ao contrário da [consulta por recibo](../../../lib/persistence/leases.ts#L269). A [revalidação no dispatcher](../../../lib/persistence/service/dispatcher.ts#L148) usa as verificações que o bind registrou, sem conhecer por si o vínculo persistido. A Lead confirmou o achado em fonte; falta RED comportamental no IPC. É lacuna real da fronteira de divulgação, sem evidência de novo efeito ou exposição do corpo do recibo, e sem atribuição de severidade. O parecer não reexecutou os ensaios nem confere aceite.

### Baseline integrado pré-R2 — 223 casos

Recibo do testador `ses_d873c69aeffekG5BA8aKSlfrkZ` / `msg_2790f3fe2001m5takLczQjBzcJ`: **223/223 em 15 arquivos (219,16 s)** no candidato `d398fb29e4fd4705106c97f19ab2d3535bf1c310dd39ca961564de0ae7b7ad8f` confirmado antes e depois, tipos, lint e conferência de identidades saída 0. Os 184 pares da onda anterior e os recortes das três frentes foram preservados por caminho e nome. Os 223 pares têm SHA-256 `9f3aae476e52e39129ff238912435f6f439e057243dbff609f3d7c0741d2dd9e`; 184 anteriores `6f4aebecb1a37c549d8d85c12ccd9e55ac6f82351e21dca762825d5060dfcbdf`; resultados normalizados `561ec00ede3e1c412ce605772b1210adb312822fc4e5e2666a85684038c3e775`, Vitest texto/JSON `938c7c5a3357e07be774479ce0abbeeee7fd6d553ccadc4cd236ebb814b57724` / `d5ec4908c828c0a133b09103ff910e6829ff58d16d434cf5a291b2d297aafd29`. A prova é o controle integrado anterior ao RED de R2, nunca cobertura do caso novo ou aceite.

```bash
TEST_LOAD_LOCAL_ENV=false timeout -k 5s 480s node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile.json=/scratch/results.json tests/unit/agrelli/{reserva,transacao,migrador,proprietario,schema,extensoes,interfaces,registry,adapter,capacidades}.test.ts tests/unit/agrelli/persistence/{porta-dados,transporte-dados}.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph}.test.ts
timeout -k 5s 90s node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit
timeout -k 5s 75s node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/persistence/{leases.ts,adapters/pglite.ts,client/data-client.ts,client/transport.ts,service/dispatcher.ts} lib/integrations/core/{registry,adapter,capabilities}.ts workers/data-service.ts tests/unit/agrelli/{reserva,registry,adapter,capacidades}.test.ts tests/unit/agrelli/persistence/{transporte-dados.test.ts,fixtures/data-service-ipc-child.ts}
```

Provas relatadas sob fila `openchamber-heavy`, Bubblewrap, só loopback sem rotas, fontes/toolchain em leitura, ambiente vazio por allowlist, `envDir: false`, sem HOME, credencial ou socket do host. Socket Unix e volume privados em tmpfs de 1 GiB, modo `0700`; 2 CPUs, 3 GiB, zero swap/core, 96 tarefas, 310 s CPU, 512 MiB por arquivo, 1.024 descritores. `tsconfig` focal estende a raiz sem incremental; Node 24.20.0/Vitest 4.1.11/TS 6.0.3/ESLint 9.39.5. Testador reportou zero sockets residuais, scratch vazio e recursos liberados. Nas duas frentes vizinhas, só vínculo de bytes para esta regressão: agregado de `lib/integrations/core/adapter.ts` + `tests/unit/agrelli/adapter.test.ts` `b058311d20893f9a02893f20d693357c1d3ecb6b62d13af0c81cf3c9b383c63a`; `lib/integrations/core/capabilities.ts` + `tests/unit/agrelli/capacidades.test.ts` `b9a43a9d4fafded100b5257ee3ba85fbae339e1eed15d747410f66a3d7202893`. Nenhuma revisão ou baixa dessas frentes é registrada aqui.

### Congelamento e reserva R2

- Pré-imagens R1 das seis saídas reservadas, agregado `cfc28a0792bc46596c07d51ad223c42885e7168ad437d0e3a89fad6825d592bf`: `lib/persistence/leases.ts` `429be7c1a561423d91745af62ead342440483b09238a98d5148466b385848e2c`; `tests/unit/agrelli/reserva.test.ts` `c28c5c7c975e4647870d263726005d44f15db7cab3ddb66aea76dcc81b21f928`; `tests/unit/agrelli/persistence/transporte-dados.test.ts` `4c41661cd6fc1af5c0b57c75c32f3c6a2ae2148e184df69bc0a7e6ad2616b642`; `tests/unit/agrelli/persistence/fixtures/data-service-ipc-child.ts` `b340c8b08e3870efbc67547aca2a585c137ac2ece3ac5e32eb849874677308ae`; `docs/agrelli/plataforma/SDD.md` `847c2d5174f181b8cbd7c899b38ca3f47587172b56a880caff27de814df8e5b1`; `docs/agrelli/plataforma/TESTES.md` `a0e80f9bf6c614f8ac0ec6b4fe95cab8cc4bc69029d2739b193359e297ccae41`. As seções externas a F1.13 de SDD/TESTES reproduzem as pré-imagens aceitas da onda anterior.
- Grupo de persistência somente leitura (26 caminhos), agregado `8a91f76fbf92d75117d8f2ad487bd1a8a5aabd088b6955952092fc0cfecb8a5b`: tomar as 27 entradas históricas de F1.13 acima, excluir os seis caminhos reservados R2 (quatro estavam nesse grupo) e acrescentar `lib/persistence/client/data-client.ts`, `lib/persistence/client/transport.ts`, `lib/persistence/service/dispatcher.ts` da entrega R1. O v2 `lib/persistence/migrations/leases.sql` conserva `86696a51b99284f2256b7f8cdad4b0b1d1855a62797fe533426753d05136463d`. As 12 entradas comuns mantêm `6d0eb9eb9242e70e026f6cb9ffaeb32de6f645d2db74fef1d518bf05760eb62c`; contexto normativo `2533f92e233e4602c9dbcfe8a940a6e388a3526d8c2d103d2ae0cb4201c4861b`. Para cada agregado, ordenar os caminhos relativos e calcular SHA-256 da concatenação `caminho UTF-8 + NUL + SHA-256 hexadecimal dos bytes + LF`. Todos os caminhos de escrita já constam do manifesto, sem ajuste. Reconfirmar a pré-imagem exata antes do RED e a integridade dos grupos congelados no retorno.

### Sucessor R2 e prova integrada — 227 casos

- **F1.13 R2/5 — recibo do autor** `ses_d87339bc9ffekg38er2pjz67PH` / `msg_2791ca601001oO3NjEix42sok1`. O mesmo bind reautoriza operação e obrigação gravadas no replay e participa da revalidação da resposta pelo dispatcher. O RED no R1 retornou `conflict` nos quatro contrastes de AC4 (revogar apenas operação ou obrigação persistida, antes da decisão ou entre decisão e resposta); o GREEN retornou `denied` correlacionado, consulta `pending` e zero novo efeito/recibo/entrada PGMQ. Em AC3, com autoridade atual sobre ambos os vínculos, preservou replay idêntico e conflito de intenção divergente; restaurar autorização permitiu reler o recibo original. Os controles AC1/2/5/6 e AC-RESERVA-1/2 passaram. A prova cobre a resposta observada, não indistinguibilidade universal, produção ou entrega externa. [SDD](../../../docs/agrelli/plataforma/SDD.md#transporte-e-retomada-f113) · [TESTES](../../../docs/agrelli/plataforma/TESTES.md#transporte-e-retomada-f113) · [Autorização do recibo](../../../docs/agrelli/plataforma/PERMISSOES.md#proteção-da-evidência).
- **Execução focal de R2:** mesmos comandos Vitest e typecheck do autor registrados em [Evidências F1.13 antes de R2/5](#evidências-f113-antes-de-r25), em Bubblewrap D1 com IPC e volumes descartáveis, fontes/toolchain em leitura, `TEST_LOAD_LOCAL_ENV=false` e `envDir: false`; cada rodada Vitest admitida via `openchamber-heavy wait`/`claim`. RED focal saída 1, quatro falhas; GREEN focal 14/14 e GREEN com a mesma lista de regressões 132/132; tipos e `eslint --max-warnings 0 lib/persistence/leases.ts tests/unit/agrelli/persistence/{transporte-dados.test.ts,fixtures/data-service-ipc-child.ts}` saída 0. SHA-256 JSON RED `a9966baab94d2eaff3154ceb2021323cddd1955cb93b3aba99099bdad0b5d193`, GREEN focal `d742fc43b1ca3114151574f5472f4345c5d4bcb96d3c1aa3435d22c6ae2c8b98`, 132 `c092bc55ff742447e8d0f828ed165414f954f1239295ac4a9a5a247487ea5d89`. Identidades em `caminho<NUL>nome completo<LF>`: 128 anteriores `eeeea7c69aaa0758e9437185a4f85d436a02a1c868b229a1ecce0795958aa093`, quatro novas `b624f1af95ccb3b134d9680f029754249051cdf601ad5e68dce9bd0244786439`. Dispatcher, chave, protocolo e DDL v2 preservados; `reserva.test.ts` ficou intacto.
- **Identidade de R2 e parecer:** candidato executado `4fadd7f058643a539f61f8cad24c7aace44bc05542002660802383debacd9254`; seis caminhos da reserva `0b6183cfcb7707479237fb04b5cf1755abed144841c6d1d620331ba3e478274b`, com `leases.ts` `a9b2c11ea37fb260855fc717a117e00932c90d0cecf6402231e4ec55fefdae59`. `ses_d86e25019ffeW4e6qsjuywTUt2` / `msg_2792179bb001KfVFOugWM5Dw4k`: **PASS estático independente** em BR-RESERVA e BR-TRANSPORTE-DADOS no mesmo sucessor, em conformidade, qualidade, segurança focal e composição. O ADJUST de AC4 foi fechado no recorte, sem achado bloqueante. O aceite de F1.07 permanece histórico; requalificar `reserva` para os novos bytes é decisão da Lead após revisão integrada.
- **Execução integrada pós-R2:** `ses_d873c69aeffekG5BA8aKSlfrkZ` / `msg_27922cf2d001iUwmrSs5Is5Q62`, 227/227 em 15 arquivos (188,95 s), com os 223 nomes e resultados anteriores exatamente preservados e quatro novos AC4. O operador repetiu os três comandos da [base integrada](#baseline-integrado-pré-r2--223-casos) no mesmo recorte; Vitest, cotejo de identidades/resultados, `tsc` e ESLint saíram 0. 15 arquivos de ensaio + fixture IPC: `8ec87f2b208d3374c958ab7fac91bdc251bd9e1725d822d81d6a607d870edc7b`, conferido pela sequência dos arquivos do comando, seguida da fixture, no formato `SHA-256 + dois espaços + caminho + LF`. Identidades integradas em `caminho<TAB>nome completo<LF>`: 227 `610032cda61fa706351ad37c5870fd7bcc01fc556594bb0d5eceaa932df337dd`, base 223 `9f3aae476e52e39129ff238912435f6f439e057243dbff609f3d7c0741d2dd9e`. Resultados acrescentam `<TAB>status`: 227 `4f3d07d28436eb4b1d4484f3004fa03f695594f30b8c94758c2860954c63cd60`, base 223 `561ec00ede3e1c412ce605772b1210adb312822fc4e5e2666a85684038c3e775`. O operador também reproduziu, em NUL, os grupos de 128 e quatro casos F1.13; não comparar diretamente hashes TAB e NUL. SHA-256 relatado de stdout/stderr e JSON Vitest: `f174c01b6fecb81c29f9e3f22c6690b91777e7745ab15d8a8148bc6a37676285` / `6a535e474699619ee6a5996072231d9b89e0d548edd209f0ffee145a22955c6a`.
- **Limites e liberação:** operador reportou o mesmo isolamento D1 da base (Unix socket e volumes privados, namespaces, ambiente allowlist e `envDir: false`, fontes em leitura, 2 CPUs/3 GiB/96 tarefas, tmpfs de 1 GiB, sem rede externa, HOME ou sockets do host), nenhum socket/volume/worker residual, scratch e tickets liberados. Os resultados acima são recibos, não releitura dos logs brutos neste registro. Valem para o candidato executado, sem suíte geral, adoção, ativação ou aceite. O digest documental posterior preserva os executáveis e serve à revisão do conjunto.

**Aceite técnico D1 da Lead · 2026-12-15:** `1.13` R2 (AC-TRANSPORTE-DADOS-1–6), `3.02` (AC-ADAPTER-1/2) e `3.03` R2 (AC-CAPACIDADES-1/2), mais a requalificação de `1.07` (AC-RESERVA-1/2). Parecer `ses_d86d5c259ffek2fbpgoZCGBnuM` / `msg_2792f7bb7001l6QwGq3GIFsykb`: PASS independente conjunto de conformidade, qualidade, segurança focal e composição nos 12 AC no pacote `3075215a80512f2ef11277ebfb570c24ee82a3468968caad467f24eb3fb20a06`, manifesto `96dbb1eec364ffcff7722f658211ba1279f2376c7b7ecae94ca0025c61bc4acc`. Evidência executada no sucessor `4fadd7f058643a539f61f8cad24c7aace44bc05542002660802383debacd9254`: 227/227 em 15 arquivos, tipos e lint focais com saída 0. Reservas e recursos anteriores liberados. Prova sintética local sem adoção real, efeito externo ou fechamento global. O digest pós-baixa identifica o registro e não transfere o parecer a outros bytes de produto.

## Task 2.01: Identidade independente

### F2.01–09 — base comum de prova no DEV

Os microcontratos aplicam o [desenho G3 vigente](design.md#g3--identidade-sessão-mfa-e-objetos-no-dev) e o [delta de serviços independentes](specs/servicos-independentes/spec.md). `writing-plans` foi invocada no harness na reconciliação inicial e na correção R1/5. A fonte do comportamento é o dashboard versionado e a política proprietária; o mapa F0.02 é referência de acoplamentos. Fixar matriz de acesso, fixtures e resultados esperados independentes da saída do candidato. Testar P1/A e P2/B, mesma identidade em sessões distintas quando pertinente, e caminhos reais da UI, API e DataPort aplicáveis. Usar base descartável preparada explicitamente; completar cada saída com RED/GREEN, tipos, lint, regressão focal, prova de navegador nas superfícies usadas e revisão independente dos mesmos bytes. A prova de navegador da composição do dashboard pertence a F2.10; a prova focal das portas não espera essa composição nem atesta paridade integrada. Sem execução nesta revisão.

As listas de escrita são as fronteiras planejadas, sem grant de escrita, dependência ou instalação. Para paths que o Bridge v2 não aceita literalmente, `Write paths` projeta o ancestral; o limite literal está no microcontrato. Conferir os arquivos efetivos no despacho e no candidato. `proxy.ts` e a fachada comum pertencem a F2.12; F2.10 recebe essa entrada; health e pacote integrado pertencem a F2.11. Se o consumidor, catálogo, schema ou composição exigir editar um arquivo fora da lista, parar, identificar a escrita exata e reconciliar a reserva com a Lead. `pglite:fixture` e `ipc:fixture` são exclusões para recursos compartilhados, não arestas; `data:service`, `data:transport` e `persistencia:ddl` usam os mesmos nomes de F12.16 quando houver disputa pelo serviço, contrato ou catálogo. Serializar qualquer recurso comum; só paralelizar quando diretórios, sockets, credenciais sintéticas e demais recursos forem comprovadamente independentes. O ensaio G3 não produz uma saída F2; as provas focais das portas F2.01–09 não esperam F2.12, F12.16/17 ou G2. F2.12 já é prova de composição DEV e consome `base-dev`.

- Depends on: 1.04, 1.05, 1.13
- Needs: 1.04 => transacao
- Needs: 1.05 => migrador
- Needs: 1.13 => transporte-dados
Rule scenario: BR-LOGIN => AC-LOGIN-1
Rule scenario: BR-LOGIN => AC-LOGIN-2
Rule readiness: blocked

- Outcome: Identidade independente: resolver o usuário por identidade verificada e vínculo explícito, preservando o identificador interno.
- Owner/resolver: Plataforma compõe a identidade; Segurança revisa, e Segurança + Marcelo decidem adoção de identidade em G3. A Lead resolve a admissão do ensaio e reservas.
- Inputs: matriz de identidade/vínculos e fixture nativa P1/A e P2/B com credenciais sintéticas, identidade sem sessão válida e colisão de endereço. `lib/auth/server.ts`, `app/actions/auth/signInWithPassword.ts` e `app/actions/shell/setActiveOrg.ts` são referências de contrato nesta tarefa; a escrita nessas três entradas está reservada à Plataforma CRM em [F2.12](#task-212-entrada-autenticada-focal-do-dashboard).
- Produces: login
- Write paths: lib/auth/identity-provider.ts, package.json, pnpm-lock.yaml, tests/unit/agrelli/login.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pnpm:lock, persistencia:ddl, data:service, data:transport, pglite:fixture, ipc:fixture
- Acceptance: AC-LOGIN-1 (prova focal): a porta real de identidade e o DataPort resolvem o mesmo principal e apenas vínculos ativos na base preparada pelo migrador; pré-sessão, sessão inválida ou ausência de vínculo não admitem operação protegida. Reabrir sem trocar o ID interno. AC-LOGIN-2: colisão sem fusão, vazamento ou concessão; associação ou recuperação exige ID vinculado e prova fresca. F2.12 prova a entrada normal de login e troca de organização; F2.10 retesta a integração no seu recorte.
- Stop: BR-LOGIN bloqueada enquanto faltar decisão de adoção G3; também parar sem matriz, fixture e resultado esperado sintéticos, encaixe suportado no proprietário único ou autorização/reserva para dependência e prova. Não trocar prova vigente por confiança no cookie ou no socket, nem depender da fachada integrada de F2.12.
- Resume: Registrar adoção de identidade e atualizar o delta e o plano; reconfirmar `transacao`, `migrador`, `transporte-dados`, escopo e candidato; distinguir AC-LOGIN-1/2 pela porta real e documentar o contrato entregue em `login` à F2.12 e à F2.10.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/login.test.ts`. Ainda não executado. Contrastar pela porta e pelo DataPort conta nativa com credencial/vínculo válidos, pré-sessão ou sessão sem vínculo e endereço coincidente sem prova vinculada; falha de setup não conta.
- Mudança mínima: fornecer identidade e vínculos em `lib/auth/identity-provider.ts`, com a saída consumida pela fachada, pelas ações do dashboard e pelo proxy em F2.12. Colisão não vira vínculo ou acesso por fallback; a porta focal não decide o fluxo integrado de MFA.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/login.test.ts`. Ainda não executado. Repetir os contrastes pela porta real e DataPort com P1/A e P2/B e releitura após reabertura; reservar a prova de navegador da entrada a F2.12 e a regressão integrada a F2.10.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-LOGIN e dos consumidores de login.

## Task 2.02: Revogação de sessões

- Depends on: 2.01
- Needs: 2.01 => login
Rule scenario: BR-SESSAO => AC-SESSAO-1
Rule scenario: BR-SESSAO => AC-SESSAO-2
Rule readiness: ready

- Outcome: Revogação de sessões: invalidar concessões vencidas ou revogadas nos próximos acessos e efeitos pendentes.
- Owner/resolver: Plataforma detém a autoridade de sessão e as ações de saída; Segurança revisa. A integração do fluxo de Equipe fica com Plataforma CRM em F2.10.
- Inputs: `login`, dois vínculos em organizações distintas, duas sessões sintéticas do mesmo ator, relógio controlado, pontos de revogação antes/depois do commit e consumidor fictício de assinatura/efeito. Entradas reais: `app/actions/auth/signOut.ts` e `app/actions/settings/signOutEverywhere.ts`; a retirada de vínculo usa a autoridade de sessão na prova focal e a rota de Equipe na integração.
- Produces: sessao
- Write paths: lib/auth/sessions.ts, app/actions/auth/signOut.ts, app/actions/settings/signOutEverywhere.ts, tests/unit/agrelli/sessao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl, data:service, pglite:fixture, ipc:fixture
- Acceptance: AC-SESSAO-1: suspender leitura, assinatura e novo efeito no escopo revogado. Antes do commit, zero efeito novo; após possível commit, não publicar dado nem repetir. A saída local preserva a outra sessão; a global invalida as duas. Retirar vínculo A não tira B. Invocar as duas ações reais e reler a autoridade persistente. AC-SESSAO-2: renovar com vínculo atual preserva escopo, sem permissão nova nem MFA emprestado da sessão vizinha. Revogação permanece na reabertura.
- Stop: sem autoridade validada no commit e no retorno, ou se sessão exata, renovação ou registro de revogação estiverem indistintos. Sem banco disponível, limpeza de cookie não confirma saída global. As ações devem provar a saída sem esperar a fachada integrada de F2.12.
- Resume: repetir os contrastes de sessão, vínculo e saída local/global nas entradas previstas, com `login` e a persistência sintética fixados; só liberar `sessao` após prova e revisão do mesmo candidato.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sessao.test.ts`. Ainda não executado. Exercitar as duas ações e distinguir seus efeitos persistidos em duas sessões; contrastar falha do serviço, revogação antes/depois do commit, expiração, renovação e vínculo B de controle. Falha de setup não conta.
- Mudança mínima: fornecer em `lib/auth/sessions.ts` a decisão da sessão vigente e suas invalidações para as ações, MFA, RBAC e composição; preservar a auditoria de saída e provar que recibo/consulta não dispara efeito pendente. F2.07 mantém o veto do lote revogado; F2.10 prova a tela de Segurança e a rota de Equipe.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sessao.test.ts`. Ainda não executado. Repetir os contrastes nas ações e na leitura persistente, incluindo reabertura, preservação do controle e ausência de sucesso falso.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SESSAO e dos consumidores de sessao.

## Task 2.03: Prova de segundo fator

- Depends on: 2.02
- Needs: 2.02 => sessao
Rule scenario: BR-MFA => AC-MFA-1
Rule scenario: BR-MFA => AC-MFA-2
Rule readiness: ready

- Outcome: Prova de segundo fator: diferenciar cadastro de fator e prova na sessão para operações protegidas, inclusive por API.
- Owner/resolver: Plataforma detém as ações de fator e sua prova; Segurança revisa. A composição com autorização de recurso é de F2.04, e as superfícies integradas são de F2.10.
- Inputs: `sessao`, política de cadastro em `lib/auth/politica-mfa.ts`, ações reais `verifyMfa`, `enrollMfa`, `confirmMfaEnroll`, `desativarMfaDaConta` em `politicaDeMfa.ts` e `useRecoveryCode`; duas sessões do mesmo ator, revisão de fator e concessão de recuperação sintética de uso único.
- Produces: mfa
- Write paths: lib/auth/politica-mfa.ts, lib/auth/factor.ts, app/actions/auth/verifyMfa.ts, app/actions/auth/enrollMfa.ts, app/actions/auth/confirmMfaEnroll.ts, app/actions/auth/politicaDeMfa.ts, app/actions/auth/useRecoveryCode.ts, tests/unit/agrelli/mfa.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl, data:service, pglite:fixture, ipc:fixture
- Acceptance: AC-MFA-1: desafio e confirmação pelas ações reais provam a sessão exata e o fator vigente; só prosseguir se os demais controles passarem. AC-MFA-2: outra sessão e fator alterado não herdam prova; a ação de remoção nega sem prova vigente. A recuperação pela ação real admite só recadastro, invalida sessões anteriores por `sessao` e exige nova prova. Reabertura e restauro isolado não ressuscitam prova ou recuperação consumida. F2.04 compõe a recusa de recurso e F2.10 prova a recusa integrada em UI/API.
- Stop: suspender se a prova for por usuário em vez de sessão/revisão, se a recuperação não tiver consumo único e invalidação comprováveis ou se não houver a decisão aplicável do mecanismo em G3. Não depender da fachada de F2.12 nem pressupor certificação pelo legado.
- Resume: reconfirmar `sessao`, a decisão aplicável, as entradas reais e a política existente; provar os dois AC e o resultado do recadastro no mesmo candidato, antes de liberar `mfa`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mfa.test.ts`. Ainda não executado. Invocar desafio, cadastro, confirmação, remoção e recuperação nas ações; contrastar duas sessões, revisão inválida, segundo uso, acesso antes de nova prova e recusa após restauro. Falha de setup não conta.
- Mudança mínima: preservar a política e as superfícies de TOTP, fornecendo ao guard prova verificável por sessão/revisão e à página de desafio de F2.12 a consulta restrita do fator vigente pela sessão parcial verificada. `verifyMfa.ts` permanece com F2.03, inclusive os pontos de emissão de `auth.mfa_failed` e `auth.mfa_success` pelo resultado real. Validar os pontos de emissão pela porta de auditoria na composição focal de F2.03; o escritor de produto e sua releitura durável pertencem a F2.12, que consome `mfa`. F2.03 não importa nem depende da composição F2.12. Não carregar a resolução legada por e-mail nem a recuperação sem confirmação consistente. F2.10 confere as chamadas restantes de MFA em troca de senha e regeneração de códigos.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mfa.test.ts`. Ainda não executado. Repetir as ações reais e reler sessão/revisão e consumo do código no destino, incluindo reabertura, restauro e recadastro com nova prova.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MFA e dos consumidores de mfa.

## Task 2.04: Decisão de acesso ao recurso

- Depends on: 2.02, 2.03, 0.07
- Needs: 2.02 => sessao
- Needs: 2.03 => mfa
- Needs: 0.07 => agencia
Rule scenario: BR-RBAC => AC-RBAC-1
Rule scenario: BR-RBAC => AC-RBAC-2
Rule readiness: ready

- Outcome: `rbac` fornece a decisão autoritativa de acesso ao recurso, inclusive operações protegidas que consomem `mfa`; não concede execução de agente por si só.
- Owner/resolver: Plataforma e segurança. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `sessao`, `mfa` e `agencia`; matriz de papéis/recursos/finalidades, carteiras e equipes distintas, concessões de serviço e acompanhamento administrativo sintético; [`PERMISSOES.md`](../../../docs/agrelli/plataforma/PERMISSOES.md#verificação-no-servidor) e [acompanhamento administrativo](../../../docs/support-sessions.md).
- Produces: rbac
- Write paths: lib/auth/require-role.ts, lib/auth/resource-policy.ts, tests/unit/agrelli/rbac.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: data:service, pglite:fixture, ipc:fixture
- Acceptance: AC-RBAC-1: carteira autorizada retorna projeção permitida e decisão sanitizada. AC-RBAC-2: mesmo papel sem acesso ou recurso alheio não recebe detalhes, total ou existência; suporte somente leitura vence vínculo admin no alvo, sem transportar o modo a outra sessão. Operação protegida sem MFA vigente é recusada também por API/serviço e no caminho administrativo, sem vazamento de informação.
- Stop: se o frontend, o rank ou a credencial do intermediário for a única autorização; suspender consumidor sem projeção, identidade, revisão ou finalidade justificada. Não usar um ramo transversal para contornar MFA ou o acesso ao recurso.
- Resume: reconfirmar os três insumos, repetir controles para rota e operação direta e revisar o vínculo do consumidor antes de liberar `rbac` para F2.05, F2.10 e F8.02, entre os dependentes existentes.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rbac.test.ts`. Ainda não executado. Contrastar carteira autorizada com equipe adjacente, modo somente leitura, sessão vizinha e privilégio sem MFA; falha de setup não conta.
- Mudança mínima: usar `requireRole`, hierarquia canônica e política de recurso; `interface_settings` só projeta UI, e `ai_operator` não está no conjunto de papéis humanos configuráveis. A autoridade do recurso permanece no servidor.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rbac.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RBAC e dos consumidores de rbac.

## Task 2.05: Isolamento efetivo

- Depends on: 2.04, 1.05
- Needs: 2.04 => rbac
- Needs: 1.05 => migrador
Rule scenario: BR-TENANT => AC-TENANT-1
Rule scenario: BR-TENANT => AC-TENANT-2
Rule readiness: ready

- Outcome: Isolamento efetivo: impedir vazamento pelo serviço de dados, funções privilegiadas, cache, busca, anexos e workers.
- Owner/resolver: Plataforma e segurança. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `rbac`, `migrador`, catálogo descartável PGlite, dois tenants com mesmo ID externo, recursos de busca/cache com mesmo seletor e consumidores sintéticos de anexos e worker; usar o padrão de unidade atômica de F1.04. Provar o escopo reutilizável sem consumir implementações posteriores de objetos, feed ou RPC.
- Produces: tenant
- Write paths: lib/persistence/scope.ts, tests/unit/agrelli/tenant.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl, data:service, pglite:fixture, ipc:fixture
- Acceptance: AC-TENANT-1: A e B têm registros homônimos e cada um vê e opera só os seus, inclusive por funções privilegiadas, cache, busca e consumidores sintéticos de anexos/worker. AC-TENANT-2: após sucesso, exceção e cancelamento em A, alternar A/B/A na mesma instância, com B autorizado e B sem contexto como controles; sem escopo residual. Conferir papel SQL efetivo, grants e RLS do caminho exercitado, inclusive a diferença entre papel sujeito a RLS e owner/BYPASSRLS.
- Stop: se contexto vier do payload, se faltar controle com catálogos/roles efetivos ou se um consumidor revelar ou alterar registro de tenant vizinho. Não substituir escopo por identidade fixa ou superusuário implícito.
- Resume: repetir os testes com `rbac`/`migrador` e catálogo do candidato atestados. Entregar `tenant` às tarefas dependentes; cada consumidor ainda prova o próprio caminho.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/tenant.test.ts`. Ainda não executado. Contrastar colisão de ID e sequências A/B/A após sucesso, falha e cancelamento, inclusive B sem autoridade; falha de setup não conta.
- Mudança mínima: fornecer política de escopo transacional confiável em `lib/persistence/scope.ts`; reaproveitar regras de organização e recurso, sem depender de `auth.uid()` e sem pressupor que habilitar RLS protege um papel que a ignora.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/tenant.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-TENANT e dos consumidores de tenant.

## Task 2.06: Armazenamento privado independente

- Depends on: 2.05
- Needs: 2.05 => tenant
Rule scenario: BR-OBJETOS => AC-OBJETOS-1
Rule scenario: BR-OBJETOS => AC-OBJETOS-2
Rule readiness: blocked

- Outcome: Armazenamento privado independente: preservar vínculo, integridade e acesso por finalidade inclusive para mídia, exportações e documentos RAG.
- Owner/resolver: Plataforma detém a porta privada e seus adaptadores focais, Segurança revisa e Segurança + Marcelo decidem adoção de objetos em G3. Plataforma CRM detém as duas rotas de acesso do dashboard em F2.10; Atendimento mantém o produtor de mídia em F4.05.
- Inputs: `tenant`, matriz de ACL/finalidade/revisão por classe, objetos sintéticos de mídia, PDF de exportação e RAG, digests e estados esperados. Referências de consumo: `app/api/v1/messages/[id]/media/route.ts`, `app/api/v1/lgpd/requests/[id]/route.ts` e `lib/ai/rag/ingest/documento.ts`. Seleção de custódia/transporte de bytes requer G3, conforme o desenho.
- Produces: objetos
- Write paths: lib/storage/private-object.ts, lib/agent-engine/agent/media-parts.ts, lib/ai/rag/ingest/documento.ts, tests/unit/agrelli/objetos.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl, data:service, data:transport, pglite:fixture, ipc:fixture, objetos:fixture
- Acceptance: AC-OBJETOS-1: pela porta real, dar acesso temporário auditado quando referência, tenant, recurso, finalidade, digest e bytes conferem, inclusive após reabertura e restauro isolado. Ausência, corrupção ou falha parcial não publicam metadado utilizável. AC-OBJETOS-2: negar novo acesso e renovação de referência já expedida após revogação, acesso de outro tenant e inclusão em contexto sem concessão. Não alegar recolhimento de bytes já entregues. A prova com PDF sintético qualifica a porta; não qualifica o produtor de exportação.
- Stop: BR-OBJETOS bloqueada enquanto faltar adoção G3. Parar se houver credencial/URL exposta sem revalidação, arquivos expostos diretamente, interface de bytes sem limite ou perda da ligação ACL/metadados/bytes. Não presumir que o frame JSON é canal de arquivos; se surgir necessidade de mudar o protocolo ou ampliar caminhos de escrita, devolver à Lead.
- Resume: registrar a decisão G3 no delta e no plano, reconfirmar `tenant`, interface de bytes e fixture; distinguir os dois AC em cada classe antes de liberar `objetos` para F4.05 e F2.10, sem esperar suas integrações.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/objetos.test.ts`. Ainda não executado. Pela porta e adaptadores reservados, comparar mídia, PDF e RAG permitidos com referência expedida revogada, outro tenant, ausência, corrupção e publicação parcial; verificar os mesmos vínculos na reabertura e no restauro.
- Mudança mínima: fornecer a fronteira privada planejada aos consumidores autenticados. F2.10 liga `objetos` às rotas reais de mídia e exportação, sem duplicar a decisão de acesso ou acrescentar fallback de canal. Se a prova focal exigir escrever fora da reserva, identificar o caminho e devolver à Lead antes de editar.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/objetos.test.ts`. Ainda não executado. Repetir os contrastes na porta real, incluindo auditoria, negação após revogação e integridade na reabertura/restauro. A prova de consumo autenticado integrado cabe a F2.10.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-OBJETOS e dos consumidores de objetos.

## Task 2.07: Atualização com retomada

- Depends on: 2.05, 1.07
- Needs: 2.05 => tenant
- Needs: 1.07 => reserva
Rule scenario: BR-REALTIME => AC-REALTIME-1
Rule scenario: BR-REALTIME => AC-REALTIME-2
Rule scenario: BR-REALTIME => AC-REALTIME-3
Rule readiness: ready

- Outcome: Atualização com retomada: entregar eventos autorizados após o marco da leitura inicial e recuperar lacunas.
- Owner/resolver: Plataforma e segurança. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `tenant`, `reserva`, eventos e posições duráveis sintéticos por organização, snapshot inicial, cursor vencido e revogação controlada durante reconexão. Reusar hooks de Inbox e alertas e o comportamento de atualização do Kanban; [SSE é opção](design.md#g3--identidade-sessão-mfa-e-objetos-no-dev), sem seleção nesta revisão.
- Produces: realtime
- Write paths: lib/realtime/subscriptions.ts, hooks/realtime/useRealtimeChannel.ts, hooks/inbox/useMessagesRealtime.ts, hooks/inbox/useConversationsRealtime.ts, hooks/useAdminInboxRealtime.ts, hooks/useAlertsRealtime.ts, tests/unit/agrelli/realtime.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: data:service, pglite:fixture, ipc:fixture
- Acceptance: AC-REALTIME-1: um marco consistente liga a leitura inicial e a retomada sem perda ou duplicação de item na UI. AC-REALTIME-2: cursor fora de retenção força releitura filtrada e comunica a lacuna. AC-REALTIME-3: revogação na reconexão bloqueia lote pendente; provar também que A não recebe o feed de B.
- Stop: sem prova de qualquer dos três AC, posição durável distinta de ACK ou sessão revalidada na reconexão e entrega. Se faltar decisão de mecanismo necessário para compor a prova, devolver o contraste à Lead; não presumir SSE ou alterar o socket IPC.
- Resume: reconfirmar `tenant`, `reserva`, modo de transporte e fixture; provar os três AC nos mesmos bytes antes de liberar `realtime`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/realtime.test.ts`. Ainda não executado. Exercitar desconexão entre revisões, cursor vencido e revogação durante reconexão com lote pendente; assertar recarga, deduplicação e não entrega conforme o caso.
- Mudança mínima: concentrar contrato de assinatura/retomada em `lib/realtime/subscriptions.ts`, preservar hooks e estados de conexão e testar o consumo na UI. A posição nunca libera efeito nem carrega autorização.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/realtime.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-REALTIME e dos consumidores de realtime.

## Task 2.08: Paridade de leitura e escrita REST

- Depends on: 1.05, 1.13, 2.02, 2.04, 2.05
- Needs: 1.05 => migrador
- Needs: 1.13 => transporte-dados
- Needs: 2.02 => sessao
- Needs: 2.04 => rbac
- Needs: 2.05 => tenant
Rule scenario: BR-POSTGREST => AC-POSTGREST-1
Rule scenario: BR-POSTGREST => AC-POSTGREST-2
Rule readiness: ready

- Outcome: `postgrest` preserva o contrato REST de filtros, ordenação, paginação, erro e escrita com releitura. O lembrete da Inbox prova listagem, detalhe e os dois eventos de auditoria persistidos no destino.
- Owner/resolver: Plataforma/F2.08 detém as entradas REST, a porta tipada em `lib/api/domain-client.ts` e o bind e catálogo focais em `lib/persistence/service/conversations-rest.ts`. O proprietário PGlite executa o bind e é o único escritor dos eventos deste recorte; Segurança revisa. A Lead concilia reservas e lacunas com os produtores dos insumos. F2.09 mantém sua prova própria de RPC, atomicidade, revisão e recibo.
- Inputs: `migrador` prepara o catálogo descartável e `transporte-dados` conecta o cliente ao proprietário pelo socket privado. `sessao` valida a sessão exata, `rbac` fornece as decisões sobre papel, MFA, recurso e acompanhamento, e `tenant` delimita o escopo transacional. Usar os handlers REST de leitura de contatos e conversas, os wrappers HTTP e fixtures A/B com relógio fixo, empates, nulos, filtros e totais quando contratados, com resultados esperados independentes. O [hook do lembrete](../../../hooks/inbox/useSnoozeConversation.ts) chama a [rota POST/DELETE](../../../app/api/v1/conversations/%5Bid%5D/snooze/route.ts) e invalida as duas consultas: [useConversationsRealtime](../../../hooks/inbox/useConversationsRealtime.ts) relê a [listagem paginada](../../../app/api/v1/conversations/route.ts) e [useConversation](../../../hooks/inbox/useConversation.ts) relê o [detalhe](../../../app/api/v1/conversations/%5Bid%5D/route.ts). O [InboxLayout](../../../components/inbox/InboxLayout.tsx#L172-L214) prioriza `inList` e pede o detalhe quando a conversa está fora da lista. Nenhum cliente ativo de origem.
- Produces: postgrest
- Write paths: lib/api/domain-client.ts, lib/supabase/browser.ts, lib/persistence/service/conversations-rest.ts, app/api/v1/conversations, tests/unit/agrelli/postgrest.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/audit/index.ts, lib/auth/server.ts, lib/auth/require-role.ts, lib/impersonate/support.ts, workers/data-service.ts, proxy.ts
- Shared resources: data:service, pglite:fixture, ipc:fixture, persistencia:ddl
- Limite literal da reserva: sob `app/api/v1/conversations`, somente os ramos `GET` de `app/api/v1/conversations/route.ts` e `app/api/v1/conversations/[id]/route.ts`, `listConversationsHandler` e `getConversationHandler` em `app/api/v1/conversations/_handler.ts`, e a rota `app/api/v1/conversations/[id]/snooze/route.ts`. Preservar `PATCH`, os contratos dos chamadores MCP e os demais chamadores. O ancestral é projeção conservadora do Bridge; `draft-reply/route.ts` fica com CRM/Atendimento, GET em F9.14 e POST em F9.08. A Lead confere caminhos e manifesto e serializa qualquer recurso comum; a colisão não é dependência. Os hooks e a Inbox são entradas de prova, fora da reserva de escrita.
- Catálogo e DDL: a composição confiável registra em `lib/persistence/service/conversations-rest.ts` somente as operações tipadas de lista, detalhe, agendamento e cancelamento e mantém a releitura de auditoria restrita ao serviço e à prova autorizada. Reaproveitar o catálogo PGlite admitido. Se faltar DDL indispensável ao recorte, `lib/persistence/migrations/conversations-rest.sql` é apenas caminho de reserva futura, condicionado à Lead confirmar a lacuna, a posse de `persistencia:ddl` e o prefixo/versão disponíveis no catálogo aceito. Nenhuma versão é escolhida aqui; não editar versões existentes, o migrador ou o escritor global de logs.
- Composição focal: ligar as rotas reais à porta de domínio no servidor e passar o catálogo e o bind à entrada explícita de [`listenDataService`](../../../workers/data-service.ts#L18-L40) em fixture D1, usando o mesmo proprietário e DataPort por socket privado. Não chamar a fachada integrada de F2.12 nem substituir a decisão dos guards por um dublê permissivo. Preservar sessão e organização verificadas, visibilidade da conversa e, na escrita, papel efetivo `agent` ou superior, MFA aplicável e veto de acompanhamento somente leitura. Conferir a resolução de organização e o enriquecimento de nome do atendente nos dois `GET`, inclusive ID sem nome na linha, sem fallback Supabase. Identidade e escopo vêm da autoridade do servidor; cookie, cursor e corpo não concedem acesso. F2.10 e F0.01 consomem `postgrest` para seus próprios percursos integrados; a prova focal não espera essa integração, F12.16 ou o feed. A leitura autenticada de D fica em F4.11, fora da reserva de F2.08.
- Acceptance: AC-POSTGREST-1: no `GET` real da lista, preservar filtros, totais previstos, nulos, ordenação da Fila e das demais visões, desempate estável por ID, `cursor` e `has_more`. `POST` autorizado em A devolve `200` com `data.snooze_until`; `DELETE` devolve `204` sem corpo. Após cada ação, lista e detalhe confirmam o valor persistido ou `null`, respectivamente. No consumidor, verificar `inList` com a conversa na lista e o deep link fora do filtro pelo detalhe. Após fechamento regular e reabertura do mesmo volume, reler `conversation.snoozed` e `conversation.snooze_cancelled` persistidos pelo bind, cada um com seu `X-Request-Id`, ator, organização e conversa. B permanece intacta. AC-POSTGREST-2: variar separadamente operação, organização, filtro e ordem do cursor real; negar continuação sem reutilizar o conjunto nem revelar dados ou metadados recusados. `POST` inválido devolve `422 validation_failed`; corpo válido com ID de B devolve `404 not_found`. Conferir envelope, `X-Request-Id`, releitura autorizada de lista/detalhe em A e B e ausência dos eventos de sucesso para as requisições recusadas no volume reaberto.
- Stop: suspender sem insumo admitido, reserva exata, oráculo independente ou prova nas rotas e no consumidor. Recusar solução em que o cursor conceda acesso, a mutação omita o guard ou uma recusa produza efeito de sucesso. Se o caminho de guard, projeção, auditoria ou bind ainda exigir Supabase ou edição fora da reserva, devolver a lacuna ao dono antes de ampliar. Spy, auditoria somente em memória e cron não qualificam o recorte.
- Resume: reconfirmar insumos, composição focal, fixture e prefixo do catálogo com os responsáveis; repetir lista paginada, detalhe, mutações, recusas e releitura durável com os mesmos bytes antes de liberar `postgrest`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/postgrest.test.ts`. Ainda não executado. Fixar fixtures e resultados esperados; exercitar a paginação real com empates e nulos, cada vínculo do cursor, POST/DELETE com releitura pelas duas rotas e os dois caminhos da Inbox. Contrastar sucesso com lista desatualizada, recusa com mutação ou evento de sucesso e evento ausente após reabrir. Preservar controles de sessão, visibilidade por recurso, papel/MFA e acompanhamento. Falha de setup não conta.
- Mudança mínima: manter DTO, wrappers e autorização e ligar lista, detalhe e lembrete ao bind tipado. Persistir e reler pelo proprietário apenas a auditoria de agendamento e cancelamento, sem migrar `audit()` global, expor leitura pública de logs ou suprimir os diagnósticos existentes de negação. Manter o cursor vinculado no servidor e a substituição por consumidor. F2.08 prova o contrato REST observável, sem substituir a prova de atomicidade, revisão e recibo de F2.09. `writing-plans` foi invocada no harness para esta reconciliação documental R2/5.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/postgrest.test.ts`. Ainda não executado. Repetir todos os contrastes no recorte real sem Supabase, reler os dois eventos e zero sucessos para os IDs recusados no mesmo volume PGlite reaberto e conservar as regressões de `PATCH`/MCP e dos consumidores de lista e detalhe. A prova é focal; navegador e pacote integrados permanecem em suas tarefas, sem cron nesta prova.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-POSTGREST e dos consumidores de postgrest.

## Task 2.09: Operações transacionais no destino

- Depends on: 2.05
- Needs: 2.05 => tenant
Rule scenario: BR-RPC => AC-RPC-1
Rule scenario: BR-RPC => AC-RPC-2
Rule readiness: ready

- Outcome: Operações transacionais no destino: substituir RPCs por operações tipadas ou SQL validado sem conceder acesso SQL arbitrário.
- Owner/resolver: Plataforma e segurança. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `tenant`, descritores transacionais privados existentes de F1.04, mapa F0.02 de RPC por chamador; rota de conversa e consumidor de worker representativos, revisão esperada, idempotência, recibo e falhas sintéticas de escrita e retorno. Conferir chamadas indiretas antes de aprovar o recorte.
- Produces: rpc
- Write paths: lib/persistence/operations.ts, lib/agent-engine/db/repository.ts, tests/unit/agrelli/rpc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl, data:service, pglite:fixture, ipc:fixture
- Acceptance: AC-RPC-1: fato, atividade ou obrigação e recibo correlacionados confirmam juntos; perda de resposta é reconciliada na mesma autoridade sem nova execução. AC-RPC-2: versão divergente ou falha intermediária não grava efeito nem sucesso falso. Provar escopo A/B e contraste da rota e do worker representativos, sem entrega externa.
- Stop: sem um mapa verificável de consumidor → operação → escrita/erro → prova, ou se o substituto expõe SQL/RPC genérica, grava sucesso parcial ou trata efeito incerto como reenvio permitido.
- Resume: reconfirmar `tenant`, resultado esperado e consumidores; repetir os dois AC e a consulta autorizada de recibo antes de liberar `rpc`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rpc.test.ts`. Ainda não executado. Contrastar commit completo, revisão vencida, falha intermediária com rollback e resposta perdida após commit sem duplicação.
- Mudança mínima: oferecer operações tipadas na fronteira reservada e reutilizar a unidade transacional de F1.04; efeito externo fica fora da transação e das fixtures. Não retirar uma chamada residual até haver prova do seu consumidor.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rpc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RPC e dos consumidores de rpc.

## Task 2.10: Paridade progressiva por consumidor

- Depends on: 2.01, 2.02, 2.03, 2.04, 2.06, 2.07, 2.08, 2.09, 1.13, 2.12, 2.14
- Needs: 2.01 => login
- Needs: 2.02 => sessao
- Needs: 2.03 => mfa
- Needs: 2.04 => rbac
- Needs: 2.06 => objetos
- Needs: 2.07 => realtime
- Needs: 2.08 => postgrest
- Needs: 2.09 => rpc
- Needs: 1.13 => transporte-dados
- Needs: 2.12 => entrada-dev-autenticada
- Needs: 2.14 => admin-plataforma-dev
Rule scenario: BR-MODULOS => AC-MODULOS-1
Rule scenario: BR-MODULOS => AC-MODULOS-2
Rule scenario: BR-MODULOS => AC-MODULOS-FP1-LEITURA
Rule scenario: BR-MODULOS => AC-MODULOS-FP1-LIMITE
Rule scenario: BR-MODULOS => AC-MODULOS-FP360-ENTRADA
Rule scenario: BR-MODULOS => AC-MODULOS-FP360-REPLAY
Rule scenario: BR-MODULOS => AC-MODULOS-RUN-RECORTE
Rule scenario: BR-MODULOS => AC-MODULOS-RUN-RECUSA
Rule scenario: BR-MODULOS => AC-MODULOS-EVIDENCIA-PAGINA
Rule scenario: BR-MODULOS => AC-MODULOS-EVIDENCIA-VINCULO
Rule scenario: BR-MODULOS => AC-MODULOS-CONVERSA-RECUPERA
Rule scenario: BR-MODULOS => AC-MODULOS-CONVERSA-RECUSA
Rule scenario: BR-MODULOS => AC-MODULOS-VISAO-HUMANA
Rule scenario: BR-MODULOS => AC-MODULOS-M3-AUTORIDADE
Rule readiness: ready

- Outcome: `modulos` comprova por consumidor a paridade de rotas, UI, tarefas, tipagem e distribuição pelo contrato do serviço, com PGlite como única autoridade DEV. Conserva a regressão do proxy/entrada normal entregue por F2.12 e a matriz de aquisição/Jornada abaixo, sem cliente Supabase.
- Owner/resolver: Plataforma CRM detém a revogação de vínculo pela rota de Equipe e o acesso pelas rotas de mídia e exportação. Recebe de F2.12 o proxy, fachada e ações comuns já qualificados no recorte focal; F2.02/03 e F2.06 mantêm as suas portas e ações. Plataforma integra somente os registros próprios em `module-bindings.ts` sob a passagem de bastão deste plano; CRM/Jornada detém ingresso, semântica, DTOs e consumidores de domínio. O owner da autoridade M3 dispõe do emissor, com decisão própria do proprietário. A Lead resolve sobreposições e encaminha lacunas aos donos antes da escrita.
- Inputs: `entrada-dev-autenticada`, `login`, `sessao`, `mfa`, `rbac`, `objetos`, `realtime`, `postgrest`, `rpc` e `transporte-dados`, matriz de acessos, atores sintéticos de duas organizações e contratos observáveis do dashboard com oráculos de fixture; [BR-MODULOS](specs/servicos-independentes/spec.md#requirement-paridade-progressiva-por-consumidor). O inventário F0.02 e o legado são referências de código e comportamento. O corpus esperado vem dos contratos de domínio congelados, sem cliente/conta de origem, importação ou corte. Ensaios focais das portas continuam independentes desta composição e do aceite operacional da Jornada. `leitura-demanda-dev` e `mapa` não são insumos de `modulos`.
- Produces: modulos
- Write paths: app/api/v1/team, app/api/v1/messages, app/api/v1/lgpd/requests, lib/persistence/module-bindings.ts, lib/agent-engine/queue/queue.ts, lib/agrelli/journey/persisted-read-model.ts, lib/agent-engine/db/pool.ts, lib/agent-engine/db/request-pool.ts, lib/supabase/server.ts, lib/supabase/admin-client.ts, tests/unit/agrelli/modulos.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, proxy.ts, lib/auth/server.ts, app/actions/auth/signInWithPassword.ts, app/actions/shell/setActiveOrg.ts, workers/data-service.ts
- Shared resources: data:service, data:transport, pglite:fixture, ipc:fixture, objetos:fixture
- Limite literal da reserva: sob `app/api/v1/team`, somente `app/api/v1/team/[user_id]/revoke/route.ts`; sob `app/api/v1/messages`, somente `app/api/v1/messages/[id]/media/route.ts`; sob `app/api/v1/lgpd/requests`, somente `app/api/v1/lgpd/requests/[id]/route.ts`. Os ancestrais são projeções conservadoras do Bridge, não concessões para outros descendentes. O health continua reservado a F2.11.
- Acceptance: AC-MODULOS-1: comparar chaves, estados, totais e permissões no PGlite contra o esperado. Pelo caminho normal do dashboard, provar login, troca de organização com vínculo vigente e MFA aplicável, saída global em duas sessões, revogação de vínculo em Equipe e manutenção do vínculo de controle. Preservar recusa de sessão ausente ou revogada, JSON 401 na API, redirecionamento da UI, recusa administrativa indevida, isolamento e decisão autoritativa dos guards. Provar mídia pela Inbox e PDF pelo detalhe da exportação: acesso autorizado, recusa a outro tenant e recusa após revogação mesmo com referência já expedida. AC-MODULOS-2: recusar a fatia se o proxy, rota, worker ou dependência indireta alcançável (inclusive auditoria) ainda exigir Supabase, mesmo com build verde.
- Consumo de F2.14: reconciliar `admin-plataforma-dev` com o mesmo candidato da composição integrada antes de liberar `modulos`. A prova cobre as leituras de plataforma qualificadas conforme [F2.14](#task-214-entrada-normal-da-administração-da-plataforma); divergência ou dependência residual volta a Plataforma CRM e Segurança, sem transferir a reserva do proxy, do guard ou das leituras a F2.10. A primeira entrada F2.12, os prints tenant e F0.01 não esperam esse recibo. F2.11 e F12.17 mantêm suas dependências atuais.
- Stop: suspender a fatia sem as interfaces admitidas, matriz, reserva exata ou prova sintética por consumidor. Devolver lacuna ao dono da interface e dependência sem dono à Lead. Não publicar sucesso parcial, fazer fallback para canal real, alterar caminhos públicos para liberar acesso ou ocultar dependência residual.
- Resume: reconfirmar portas, donos, reservas e provas aplicáveis por consumidor; repetir os contrastes do dashboard e de dependência residual no mesmo candidato antes de liberar `modulos`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/modulos.test.ts`. Ainda não executado. Exercitar login/troca de organização, saída global/Equipe, falta de MFA, mídia/exportação com referência revogada e um caminho alcançável que ainda exija Supabase, inclusive por auditoria. Exigir falha na asserção, não falha de setup.
- Mudança mínima: ligar somente as rotas e os registros de módulo reservados às portas admitidas de F2.01–09. Revalidar nos consumidores a fachada, o login, a troca de organização e o proxy recebidos de F2.12, sem reescrevê-los. A referência de download não concede acesso: o caminho que entrega bytes revalida sessão, recurso e concessão; se exigir uma rota adicional, voltar à Lead antes de escrever. Nenhuma porta focal depende desta composição.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/modulos.test.ts`. Ainda não executado. Repetir os controles positivos/negativos e provar pelo caminho normal de UI/API e pelo serviço PGlite. Exercitar também troca de senha (`app/actions/auth/updatePassword.ts`) e regeneração de códigos (`app/actions/settings/regenerateRecoveryCodes.ts`) quando alcançáveis; se ainda exigirem Supabase, registrar o caminho e reconciliar a reserva antes de aceitar a fatia.
- Prova específica de objetos: exercer pela Inbox e pelo detalhe da exportação o acesso aos bytes sintéticos, revalidado na entrega; preservar autorização e erros do consumidor sem usar canal externo. `workers/media-persist-worker.ts` permanece com F4.05. Na origem, `workers/lgpd-export-worker.ts` gera/publica PDF e JSON e grava a referência lida pelo detalhe; a fixture de PDF prova leitura e acesso, sem provar esse produtor. O worker não está reservado aqui: se a paridade integrada depender dele, a Lead deve fixar responsável, caminho e prova sintética de geração/publicação e releitura pela porta `objetos` antes de incluir essa cobertura em `modulos`. Aplicar o veto a qualquer dependência alcançável, sem transformar a pendência do produtor em dependência reversa de F2.06.
- Prova específica de Jornada: para os cenários adicionais abaixo, preparar positivos e negativos em PGlite persistente descartável, com esperado independente, escopo A/B, versão, relógio e corpus fixos. Comparar pelo caller efetivo e pelo serviço via socket privado, mantendo forma, ordenação, precisão, estados e erros observáveis; validar o readback após commit e reabertura onde houver efeito/retomada. Revalidar autorização para publicação e recibos; um ID de tentativa não é chave de efeito. `modulos.test.ts` preserva os contrastes do dashboard. Antes de executar suites adicionais ou escrever adapter, catálogo ou DDL de Jornada, a Lead deve delimitar caminhos, versões e runner por capacidade com seus donos. O mapa abaixo não amplia `Write paths` nem autoriza alterações em rotas, ferramentas, stores, composição, schemas ou fixtures fora da reserva literal. Confirmada lacuna sem reserva ou decisão de domínio, parar a subfatia, registrá-la como pendente e devolvê-la à Lead; não atestar `modulos` integral com uma linha faltante.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MODULOS e dos consumidores de modulos.

### Matriz de paridade da Jornada para F2.10

As operações à direita de cada interface existente são **nomes internos propostos**, sem implicar catálogo registrado, nova rota ou autorização. `readPersistedJourney` é código legado inventariado, não o consumidor de `/app/journey` atual. Para SSR/REST/MCP, conservar a autoridade efetiva de cada entrada (sessão e organização ativa, papel de rota e escopo de ferramenta conforme o contrato); payload, cursor, manifesto ou texto do modelo não conferem acesso.

| Capacidade / dono de domínio | Caminho existente → operação tipada proposta | Cenários da spec e readback esperado |
|---|---|---|
| FP v1 / CRM/Jornada FP | `/app/journey/fingerprint`, `GET /api/v1/acquisition/fingerprint` e `crm_fingerprint_report` → `lib/agrelli/fingerprint/report.ts` e RPC `agrelli_fingerprint_report_v1` → `fingerprint.v1.read_report`. Distinguir writer `scripts/agrelli-import-fingerprint-local.mjs`: registrar se fica só histórico; se mantido, qualificar `fingerprint.v1.import_minimized_batch` sob reserva e contrato próprios, sem dependência de origem. | `AC-MODULOS-FP1-LEITURA/LIMITE`: totais da janela e detalhe truncado; revisão/replay sem visita dobrada; tenant, campos restritos e escritor residual como contrastes. |
| FP360 / CRM/Jornada FP e ingresso | `/app/journey/fingerprint/explorer`, `GET /api/v1/acquisition/fingerprint/360` e `crm_fingerprint_360_report` usam o relatório/RPC `agrelli_fingerprint_explorer_360_v1` → `fingerprint.v360.read_report`. `lib/agrelli/fingerprint/360/{ingest,postgres}.ts`, CLI e fixtures são os caminhos separados de ingresso/replay → `receive`, `publish`, `reprocess` no mesmo domínio; refresh, se mantido, só pelo owner. | `AC-MODULOS-FP360-ENTRADA/REPLAY`: recibo e corpo criptografado precedem extração. No ingresso e em SSR/REST/MCP, um evento do provedor e duas ocorrências distintas e demonstradas do CP no mesmo request produzem `1 evento / 2 chegadas`. Replay da mesma ocorrência e evento sem evidência acrescentam `0 chegadas` cada, mantendo o total em `2`. Preservar relógio, grão, offset e proveniência; falha de extração mantém o recibo conciliável, sem exposição de raw, chaves ou PII. |
| Catálogo, run e preview / CRM/Jornada API e motor | `/app/journey` → `AnalyticsWorkspaceClient` → `/api/v1/acquisition/journey/analytics`; o MCP `crm_journey_analytics` compartilha o `dispatchAnalytics` para catálogo/run, hoje via pool de requisição. Mapear `list_configurations`, `read_configuration`, `execute`, `read_run` → `journey.configuration.list/read`, `journey.run.create/read`. `journey.configuration.register` é comando interno proposto para futura via autorizada; o catálogo atual não cadastra. `standard_questions` e `preview_standard_question` entram pelo despacho HTTP e reaproveitam catálogo e motor. | `AC-MODULOS-RUN-RECORTE/RECUSA`: readback de versão/páginas/labels, conjunto factual, cobertura, denominadores, distinção de vazio/negação e preview candidato. Nenhum seed implícito. |
| Evidências / CRM/Jornada Investigação | `evidence`, `episode_facts`, `evidence-store.ts` e `cursor-store.ts` → `journey.run.read_evidence/read_episode_facts`; emitir continuação internamente na mesma transação. | `AC-MODULOS-EVIDENCIA-PAGINA/VINCULO`: total e testemunhas do mesmo run; chave de desempate estável, cursor vinculado e gate final de retenção. |
| Conversa / CRM/Jornada IA | `/api/v1/acquisition/journey/analytics/conversation` → `analytics-channel.ts`, `analytics-turn.ts` e `analytics-conversation-store.ts` → `journey.conversation.issue/read_issued/append/load`, com readback autorizado. | `AC-MODULOS-CONVERSA-RECUPERA/RECUSA`: revisão e citações após reabrir, sem chamada real; recusa e incerteza não reenviam. `ask` pode escrever, e J034/J035 têm seus próprios efeitos e teto de emissão. |
| Visões e M3 / CRM/Jornada Visões e autoridade M3 | `/api/v1/acquisition/journey/saved-views` → `http-transport.ts`, `authority.ts` e `store.ts` → `journey.saved_view.list/read/grants/limits/issue/commit/discard`. `analytics-m3-runtime.ts` e `m3-store.ts` ligam seleção/claim/slot/artefato → `journey.m3.claim/issue_call/propose/apply/recover/history`. `registry.ts` retorna manifesto nulo; capability, proposta e histórico não significam aplicação. | `AC-MODULOS-VISAO-HUMANA/M3-AUTORIDADE`: CAS/readback humano, veto e recuperabilidade M3; comparar os caminhos com emissor de fixture e a recusa com fonte canônica ausente. Nenhum provider, efeito live ou implementação de emissor por força da prova. |

**Recibo por consumidor.** Plataforma publica para Jornada somente a referência sanitizada da capacidade qualificada: consumidor e versão/contrato, candidato e composição, origem sintética, escopo efetivo, oráculo e controles, resultado e limites. Registrar separadamente configuração, ingresso, catálogo/run, evidência, conversa, visões e M3 quando qualificáveis; identificar o que depende de uma decisão ou recurso pendente. O pacote da Jornada consome o recibo que corresponde à respectiva tarefa operacional, e Analítico consome a prova J de apresentação quando comparável. Nem F2.10 nem F12.16 consomem J/V para qualificar suas interfaces. Somente o aceite dos critérios do microcontrato inteiro publica `modulos` para F2.11.

## Task 2.11: Distribuição sem dependência viva do Supabase

- Depends on: 2.10, 12.16
- Needs: 2.10 => modulos
- Needs: 12.16 => base-dev
Rule scenario: BR-INDEPENDENCIA => AC-INDEPENDENCIA-1
Rule scenario: BR-INDEPENDENCIA => AC-INDEPENDENCIA-2
Rule readiness: ready

- Outcome: `independencia` comprova a distribuição DEV, incluindo o health normal, sem cliente em execução, segredo, imagem, health ou serviço obrigatório de Supabase. O código e o SQL históricos permanecem referências.
- Owner/resolver: Plataforma/Infra da distribuição DEV detém `app/api/v1/health/route.ts` e integra `modulos` e `base-dev`. Revalida a configuração de boot entregue por F2.12 pelo pacote, sem editar `lib/env.ts`. Divergências voltam ao dono do contrato. A Lead coordena as reservas de `package.json` e `pnpm-lock.yaml`.
- Inputs: `modulos`, inventário de consumidores de F0.02, matriz de acessos, atores sintéticos de duas organizações e serviço de dados da composição autorizada `base-dev`; [BR-INDEPENDENCIA](specs/servicos-independentes/spec.md#requirement-distribuição-sem-dependência-viva-do-supabase). G2 não é insumo do aceite funcional DEV.
- Produces: independencia
- Write paths: app/api/v1/health/route.ts, package.json, pnpm-lock.yaml, tests/unit/agrelli/independencia.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/env.ts
- Shared resources: pnpm:lock
- Acceptance: AC-INDEPENDENCIA-1: provar autenticação, arquivos, telas, fila, atualização e `GET /api/v1/health` pelo pacote DEV com PGlite, sem exigir Supabase nem servidor PostgreSQL separado. O health distingue serviço de dados disponível e indisponível pela composição efetiva, preserva status e diagnóstico público sanitizado e só mostra detalhes verbosos com credencial interna válida. AC-INDEPENDENCIA-2: reprovar a distribuição com dependência alcançável ou falso sucesso de atualização, mesmo com build verde.
- Stop: Suspender se alguma UI, rota, worker, scheduler, health ou script do pacote ainda depender de Supabase ou se faltarem provas de acesso, health ou consumidores aplicáveis. Se a composição não expuser a informação necessária pelo contrato aprovado, devolver ao dono do serviço. Prova de base e build não liberam o pacote isoladamente.
- Resume: Revalidar insumos e distinguir por prova AC-INDEPENDENCIA-1 de AC-INDEPENDENCIA-2 na mesma versão antes de liberar independencia.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/independencia.test.ts`. Ainda não executado. Exercitar o pacote sem configuração Supabase, status do destino e redação do health para pedido anônimo ou com credencial ausente/inválida, com contraste verboso autorizado. O controle negativo mantém acessível uma dependência legada no health ou em outro consumidor do pacote e exige recusa mesmo com build verde; manter também o contraste de migração que retorna sucesso sem aplicar. Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `package.json` e `app/api/v1/health/route.ts`, qualificar o pacote e o check do serviço da composição `base-dev` pela fronteira aprovada, sem depender de Supabase nem introduzir acesso direto ao volume. Preservar as verificações e os controles de diagnóstico das demais capacidades aplicáveis.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/independencia.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Prova específica: no ambiente sintético, exercitar a entrada distribuída, o proxy e o health com configuração e rede de Supabase ausentes. Registrar zero chamadas a Supabase na prova positiva; demonstrar que o mesmo verificador reprova o pacote do contraste com dependência residual. Reexecutar a matriz de acesso e a regressão de redação/diagnóstico do health.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-INDEPENDENCIA e dos consumidores de independencia.

## Task 2.12: Entrada autenticada focal do dashboard

- Depends on: 2.01, 2.02, 2.03, 2.04, 2.05, 2.07, 12.16
- Needs: 2.01 => login
- Needs: 2.02 => sessao
- Needs: 2.03 => mfa
- Needs: 2.04 => rbac
- Needs: 2.05 => tenant
- Needs: 2.07 => realtime
- Needs: 12.16 => base-dev
Rule scenario: BR-MODULOS => AC-MODULOS-1
Rule scenario: BR-MODULOS => AC-MODULOS-2
Rule readiness: ready

- Outcome: `entrada-dev-autenticada` qualifica o boot e a entrada normal `/login` → desafio MFA quando aplicável → shell DEV, com configuração nativa, auditoria focal de login/desafio/troca, feed comum e a mesma sessão verificada no servidor e na DataPort por socket privado. F4.11, F9.14, F2.13 e F2.10 consomem o recibo focal; ele não prova leitura de D, leitura de rascunho, Contato/Inbox, paridade agregada, distribuição ou operação no host.
- Owner/resolver: Plataforma CRM, dona única da composição, com revisão independente de Segurança. Segurança e Marcelo mantêm a decisão de adoção em G3; a Lead concilia a passagem de bastão. Os donos de F2.01–05 conservam as suas portas, guards e ações reservadas.
- Inputs: portas aceitas de identidade, sessão, MFA, RBAC e escopo transacional; `base-dev` para proprietário, catálogo e transporte; contrato de assinatura/retomada `realtime` para o shell. A prova focal de F2.07 independe desta composição. Fixar resultados independentes, contas nativas sintéticas P1/A e P2/B, vínculos explícitos, troca vigente e negada, sessão revogada, pré-sessão e MFA insuficiente onde a política exigir. A autoridade do ensaio F12.16 não substitui as portas G3. A entrada normal focal usa `next` seguro para o [hub CRM existente](../../../app/app/crm/page.tsx#L23-L40); não espera a página Inbox nem usa o simulador de shell.
- Produces: entrada-dev-autenticada
- Write paths: proxy.ts, lib/auth/server.ts, app, lib/auth/vinculo-revogado.ts, lib/env.ts, lib/branding/instalacao.ts, lib/audit/index.ts, hooks/auth/AuthProvider.tsx, hooks/auth/InterfaceRefresh.tsx, hooks/notifications/useInboundMessageAlerts.ts, lib/persistence/service/entrada-dev.ts, lib/persistence/migrations/entrada-dev.sql, lib/persistence/entrada-dev-migration.ts, lib/persistence/module-bindings.ts, workers/data-service.ts, tests/unit/agrelli/entrada-dev-autenticada.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/auth/public-paths.ts, lib/auth/require-role.ts, package.json, pnpm-lock.yaml
- Shared resources: data:service, data:transport, pglite:fixture, ipc:fixture, persistencia:ddl
- Limite literal de boot: sob `app`, somente `app/layout.tsx`, `app/(public)/layout.tsx`, `app/public-env-script.tsx`, `app/(public)/login/page.tsx`, `app/(public)/login/mfa/page.tsx`, `app/actions/auth/signInWithPassword.ts`, `app/actions/shell/setActiveOrg.ts`, `app/app/layout.tsx` e os GET de shell abaixo. `app/api/v1/health/route.ts` continua em F2.11 e `app/actions/auth/verifyMfa.ts` em F2.03. Em [`lib/env.ts`](../../../lib/env.ts#L71-L74), Plataforma CRM só altera seleção/validação do boot DEV nativo; as exigências da composição legada selecionada continuam válidas. A [raiz](../../../app/layout.tsx) e o [script](../../../app/public-env-script.tsx#L47-L76) mantêm a configuração pública de marca/telemetria, sem placeholders nem campos Supabase no payload do DEV nativo. Layout público, login e desafio mantêm idioma e marca. `lib/branding/instalacao.ts` cobre somente a entrada: preservar precedência e fallback de marca configurados, separar provisionamento explícito da abertura e não tocar a semeadura legada fora da composição nativa. O layout autenticado conserva onboarding, suspensão, configuração e saúde da organização, com leitura autorizada.
- Desafio no caminho normal: [LoginForm](../../../components/auth/LoginForm.tsx#L30-L46) encaminha para a [página de MFA](../../../app/%28public%29/login/mfa/page.tsx#L14-L39); a página de Plataforma CRM lê a sessão parcial verificada e consulta o fator vigente pela porta `mfa` de F2.03. Preservar `next` seguro, idioma, ausência confirmada de fator e indisponibilidade como resultados distintos. O parâmetro `factor` não escolhe nem autentica o fator; pré-sessão não habilita operação de negócio. [MfaForm](../../../components/auth/MfaForm.tsx#L38-L73) continua chamando a ação real `verifyMfa` de F2.03 e expõe o link normal de recuperação. Recuperação não integra o desafio de fator já cadastrado; se o percurso real alcançar a página por prefetch e exigir origem, registrar chamada e reserva faltante, sem ocultar a carga ou dar o percurso por provado.
- Limite literal do shell: `hooks/auth/AuthProvider.tsx`, `hooks/auth/InterfaceRefresh.tsx`, `hooks/notifications/useInboundMessageAlerts.ts` e apenas os ramos GET de `app/api/v1/auth/interface/route.ts`, `app/api/v1/auth/support/route.ts`, `app/api/v1/ai/inbox/route.ts`, `app/api/v1/system/version/route.ts` e `app/api/v1/voice/calls/history/route.ts` quando alcançados. A composição comum liga a porta de F2.07 para o shell, incluindo os alertas, e mantém os guards próprios de cada consulta, recompõe contexto na troca e não entrega atualizações antigas. Versão para não proprietário mantém projeção restrita; voz exige seu guard, sem ativar provedor; acompanhamento revalida sua concessão. Dispositivo sintético sem permissão de push segue o ramo existente sem inscrição. Registrar os ramos exercitados e os condicionais não alcançados; a ausência não atesta voz, push ou suporte. Alterar apenas o registro comum em `workers/data-service.ts` e `lib/persistence/module-bindings.ts`, sem bind de D ou de Contato/Inbox. F2.13 recebe o ponto de registro e a ligação de feed; F2.11 conserva pacote e health.
- Limite literal de auditoria: em [lib/audit/index.ts](../../../lib/audit/index.ts#L51-L102), ligar ao escritor nativo apenas a trilha das ações de login, desafio e troca. Preservar `auth.login_success`, `auth.login_failed`, `auth.login_rate_limited` e `organization.switched`, além dos eventos de [`verifyMfa`](../../../app/actions/auth/verifyMfa.ts#L46-L111): `auth.mfa_failed` na rejeição pelo verificador e `auth.mfa_success` após desafio confirmado. Formato inválido, bloqueio prévio e falha de emissão do desafio são ramos distintos. Preservar travas, correlação e redação; pré-sessão só admite trilha interna de autenticação. O bind e a releitura são do proprietário PGlite via `lib/persistence/service/entrada-dev.ts`, com diagnóstico sanitizado. Se faltar estrutura, a única sucessora e carregador propostos são `lib/persistence/migrations/entrada-dev.sql` e `lib/persistence/entrada-dev-migration.ts`, condicionados ao catálogo congelado, reserva `persistencia:ddl` e confirmação da lacuna. Não escolher número, editar versões aceitas, migrar escritor global ou abrir leitura pública.
- Acceptance: recorte focal de AC-MODULOS-1/2. Usar credencial sintética real no boot normal, provar MFA com fator cadastrado: A parcial é recusada para operação protegida, código rejeitado não eleva A, desafio válido eleva somente A, e sessão B do mesmo ator continua sem a prova. Após o desafio, alcançar o hub pelo redirecionamento normal. Reler no destino `auth.mfa_failed` e `auth.mfa_success` pelas correlações da ação, sem código, segredo ou token. Manter boot sem Supabase, shell hidratado, troca autorizada e negada, sessão ausente/revogada e vínculo inválido. Vincular ator/sessão/tenant exatos à operação tipada e revalidar no retorno. Conservar diagnóstico sanitizado da trilha, sem evento de sucesso para troca negada. Conferir cargas e assinaturas reais; cookie, URL, corpo e socket não concedem autoridade. Demonstrar contraste com dependência residual e preservar a prova integrada de F2.10.
- Stop: enquanto G3/F2.01 ou outro insumo estiver pendente, se faltar caminho normal real, registro durável, autoridade efetiva/sanitizada, ou se boot, shell ou auditoria alcançados ainda chamarem Supabase ou exigirem edição fora da reserva. Devolver caminho, ramo e dono à Lead. Não alterar guard, caminho público, política de MFA ou onboarding para obter a prova.
- Resume: congelar candidato, matriz, catálogo e reservas D1; provar boot, login, desafio e troca no navegador, shell/DataPort e releitura de auditoria. Exigir revisão independente e devolver digest, caminhos, recibo e reserva à Lead antes de F4.11/F9.14/F2.13/F2.10 consumirem `entrada-dev-autenticada`.
- RED command and observed failure: alvo `tests/unit/agrelli/entrada-dev-autenticada.test.ts`, via Vitest com configuração D1 admitida (`TEST_LOAD_LOCAL_ENV=false`). Não executado. Exigir falha de asserção para configuração Supabase obrigatória, divergência de sessão/tenant, trilha ausente/sucesso indevido ou dependência residual do shell; falha de setup não conta.
- GREEN command and observed result: repetir alvo RED, tipos/lint, regressões e prova focal futura no navegador com A/B no mesmo candidato, com leitura durável e ramos condicionais identificados; não executado. Separar da distribuição e de `modulos`.
- Review candidate identity and reviewer: pendentes da implementação; revisão independente de Segurança e da composição no mesmo candidato antes da passagem de bastão.

## Task 2.13: Composição normal de Contato e Inbox

- Depends on: 2.07, 2.08, 2.12, 4.11, 9.14
- Needs: 2.07 => realtime
- Needs: 2.08 => postgrest
- Needs: 2.12 => entrada-dev-autenticada
- Needs: 4.11 => leitura-demanda-dev
- Needs: 9.14 => leitura-rascunho-dev
Rule scenario: BR-MODULOS => AC-MODULOS-1
Rule scenario: BR-MODULOS => AC-MODULOS-2
Rule readiness: ready

- Outcome: `contato-inbox-dev` comprova, antes da navegação nova de F0.01, que Contato e Inbox existentes montam e leem pela composição normal do DEV, com REST/feed e cargas alcançadas pelo ator real do destino. O recibo atesta somente o percurso focal e seus ramos provados.
- Owner/resolver: Plataforma CRM detém os registros comuns e o GET de estado de voz do Contato. CRM e Atendimento respondem pelas projeções do domínio; Segurança revisa autorização e retorno; a Lead serializa reservas. O GET de `draft-reply` fica em F9.14 e o POST em F9.08, sob o mesmo dono CRM/Atendimento e D4.
- Inputs: `entrada-dev-autenticada` com feed comum e sessão real; `postgrest` com lista e detalhe; `realtime` com retomada; `leitura-demanda-dev` com autorização de D e catálogo; `leitura-rascunho-dev` com recibo HTTP/DataPort da leitura privada. Usar Contato → Inbox/seleção legada e Ficha, fixtures nativas A/B, oráculos independentes e recorte intratenant de F4.11 para D. Para o positivo do compositor, fixar ator sintético com concessão D4 vigente para a conversa selecionada, sem alterar a autoridade sobre D nem supor que outro perfil a herda. F2.10/F2.11, `mapa` e a saída agregada `rascunho` não são insumos.
- Produces: contato-inbox-dev
- Write paths: workers/data-service.ts, lib/persistence/module-bindings.ts, lib/persistence/service/contato-inbox.ts, app/api/v1/contacts, app/api/v1/pipelines/default/route.ts, app/api/v1/channel-sessions/route.ts, app/api/v1/conversation-tags/route.ts, app/api/v1/conversations, app/api/v1/ai/automatico-ativo/route.ts, app/api/v1/message-templates/route.ts, app/api/v1/voice/sessions/status/route.ts, tests/unit/agrelli/contato-inbox-dev.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/auth/public-paths.ts, lib/auth/require-role.ts, lib/persistence/migrations, components/inbox, app/app/contacts, app/app/inbox
- Shared resources: data:service, data:transport, pglite:fixture, ipc:fixture, persistencia:ddl
- Limite literal de registro: `workers/data-service.ts` e `lib/persistence/module-bindings.ts` somente para incorporar os binds focais e as assinaturas da fatia no bootstrap normal, depois dos handoffs de F2.12 e F4.11. Hoje [`runDevData`](../../../workers/data-service.ts#L139-L148) liga `leaseOperations`; o `listenDataService` injetado da prova de F2.08 não qualifica o bootstrap. O navegador usa HTTP/feed autorizado, o servidor usa DataPort pelo socket privado. Não escolher SSE nesta fatia. `lib/persistence/service/contato-inbox.ts` e o alvo de prova são caminhos propostos. Se faltar schema para uma projeção, registrar campos, produtor, DDL/carregador exigidos, prefixo e digest e parar a projeção até a Lead reconciliar a reserva; `base-dev` e observações de canal não atestam tabelas de produto. Sem editar DDL já aceito ou inventar catálogo.
- Limite literal Contato: apenas ramos GET de `app/api/v1/contacts/route.ts`, `app/api/v1/pipelines/default/route.ts`, `app/api/v1/contacts/[id]/proposals/route.ts` e `app/api/v1/contacts/[id]/timeline/route.ts` (ao abrir a aba). F4.11 mantém SSR e GET de detalhe. Exercer a sessão de navegador; preservar a fronteira bearer existente na listagem e os chamadores de escrita. Pipeline tem `agent`/`pipelines`; propostas e timeline mantêm decisão por contato e contexto. O [Contato](../../../app/app/contacts/%5Bid%5D/_client.tsx#L32-L39) monta pipeline em org ativa; não esconder a consulta quando o ator relevante é elegível.
- Estado de voz no Contato: reservar só o [GET `app/api/v1/voice/sessions/status/route.ts`](../../../app/api/v1/voice/sessions/status/route.ts#L14-L47). [`DialButton`](../../../components/voice/DialButton.tsx#L18-L24) chama [`useVoiceSessionStatus`](../../../hooks/voice/useVoiceSessionStatus.ts#L14-L24) ao montar, antes de testar se há telefone. Resolver sessão e org ativa vigentes no servidor, conservar `401` sem sessão e `403` sem org ativa, sem herdar regra de chamada de voz nem aceitar tenant do cliente. Com desativação demonstrada na configuração DEV, o GET normal autorizado retorna `200`, `configured: false`, `paired: false` e `channelSessionId`, `status`, `jid` nulos. Provar a chamada e a ausência do discador com contato sintético com telefone, mais o contraste sem telefone, sem Supabase, provedor ou chamada de voz. Erro/indisponibilidade e recusa não viram desativação. Histórico de voz do shell segue F2.12; não alterar hook, discador nem ativar provedor para a prova.
- Limite literal Inbox/Ficha: somente GET de `app/api/v1/channel-sessions/route.ts`, `app/api/v1/conversation-tags/route.ts`, `app/api/v1/conversations/counts/route.ts`, `app/api/v1/ai/automatico-ativo/route.ts`, `app/api/v1/message-templates/route.ts`, `app/api/v1/conversations/[id]/messages/route.ts`, `app/api/v1/conversations/[id]/notes/route.ts`, `app/api/v1/conversations/[id]/retention/route.ts` e `app/api/v1/contacts/[id]/crm-summary/route.ts`. F2.08 mantém lista, detalhe e lembrete. Preservar sessão, org ativa, visibilidade de conversa e escopo por rota; tags, notas, automação e templates mantêm seu próprio piso/recurso, sem herdar o papel da Ficha. O [resumo](../../../app/api/v1/contacts/%5Bid%5D/crm-summary/route.ts#L68-L155) é carregado pela [Ficha](../../../components/inbox/CRMSidePanel.tsx#L447-L475) e mantém leads, pedidos, atividades, fatos, histórico, enriquecimento autorizado dos autores, ordenação e limites. A leitura de demandas respeita F4.11; resumo de contato não escolhe D nem substitui seu dono pelo atendente. Não alterar métodos de escrita, nem os arquivos da navegação e da UI já reservados a F0.01/F9.02.
- Compositor no positivo normal: conversa selecionada e elegível monta o [Composer em modo resposta](../../../components/inbox/Composer.tsx#L76-L86), que monta o [painel](../../../components/inbox/Composer.tsx#L191-L209) mesmo com `disabled`. [`ReplyReviewPanel`](../../../components/inbox/composer/ReplyReviewPanel.tsx#L19-L37) dispara e repete o GET. Usar o recibo de [F9.14](#task-914-leitura-privada-do-rascunho-no-dev) e observar a consulta real do painel montado, com retorno autorizado na conversa positiva. Cobrir também o painel montado com controle desabilitado: o GET continua sujeito ao mesmo guard e responde conforme a concessão vigente. Registre condição observada nos ramos de não montagem, sem usá-los no lugar do positivo. F2.13 não edita `draft-reply`, não suprime o hook nem dispara `POST`, modelo, aprovação ou envio. O mesmo registro distingue mídia/avatar, modelos de janela e `mark-read`; fixture textual, sem mídia e com não lidas zeradas isola a leitura, sem atestar bytes, marcação ou entrega.
- Acceptance: no bootstrap normal, abrir Contato e Inbox legada, selecionar conversa na lista e no detalhe fora do filtro, abrir Ficha e observar as cargas de estado de voz e leitura do painel acima. No percurso positivo e no contraste com controle desabilitado, manter o painel montado na mesma conversa e registrar separadamente o GET inicial e pelo menos uma reconsulta automática observada do rascunho, com conversa, autorização vigente e resultado de cada chamada. Consulta única, atualização manual ou remontagem não comprovam a reconsulta automática. Conferir ator/guard/recurso, HTTP/DataPort, status desativado demonstrado e distinção entre resultado autorizado, vazio, recusa e indisponibilidade. Provar snapshot e retomada sem duplicação, cursor vencido, revogação durante reconexão e A/B/A sem resíduos em resposta, feed ou cache. No mesmo candidato, registrar catálogo e tabela de chamadas/assinaturas com ramos/outcomes, zero Supabase e zero efeitos de negócio no recorte de leitura. A prova HTTP/DataPort de F9.14 não substitui a montagem positiva; seleção de D e foco seguem em F0.01.
- Stop: se faltar insumo ou prova da montagem positiva do painel, se uma carga alcançada falhar, usar Supabase ou carecer de guard/schema/reserva, ou se a prova tratar erro como desativação, ocultar a consulta ou ativar canal. Entregar à Lead e ao produtor a chamada, guard, ramo e pré-condição exatos; sem `contato-inbox-dev` até resolver.
- Resume: reconfirmar os cinco insumos, handoffs, catálogo/digest e oráculos; exercer produto normal e conferir HTTP/DataPort/feed com a mesma sessão real. Reconciliar o GET do painel montado com o recibo de F9.14 e o estado real de voz com a configuração admitida. Após revisão independente, devolver recibo e reserva à Lead para F0.01.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/contato-inbox-dev.test.ts`, somente em D1 admitido. Não executado. Exigir falha pela carga residual, bind ausente, retorno fora de escopo ou perda/duplicação na retomada; falha de setup não conta.
- Mudança mínima: ligar apenas as leituras e os registros focais enumerados à composição e reutilizar as portas de F2.07/08/12 e F4.11, preservando guards, DTO e estados dos chamadores existentes.
- GREEN command and observed result: repetir o alvo RED, tipos/lint e prova futura da montagem normal com A/B e feed, com oráculo sanitizado das cargas e dos ramos condicionais. Não executado.
- Review candidate identity and reviewer: pendentes da implementação; revisão independente do catálogo, composição, isolamento e alcance real no mesmo candidato.

## Task 2.14: Entrada normal da Administração da Plataforma

- Depends on: 2.04, 2.07, 2.12
- Needs: 2.04 => rbac
- Needs: 2.07 => realtime
- Needs: 2.12 => entrada-dev-autenticada
Rule scenario: BR-MODULOS => AC-MODULOS-1
Rule scenario: BR-MODULOS => AC-MODULOS-2
Rule readiness: blocked

- Outcome: `admin-plataforma-dev` comprova a entrada normal de leitura `/admin` → `/admin/dashboard` e as leituras dos destinos protegidos existentes pela composição normal do CRM DEV. F2.10 consome o recibo para a alegação integrada completa; a administração do tenant permanece no seu próprio percurso.
- Owner/resolver: Plataforma CRM detém a composição de leitura e o recibo. Segurança confirma a fonte e a vigência do vínculo de plataforma da conta sintética e revisa de forma independente a autorização; a Lead concilia as reservas e devolve leituras sem contrato aos donos da capacidade. `writing-plans` e `security-audit` em modo guidance foram invocadas para este refinamento documental.
- Inputs: `entrada-dev-autenticada` para o boot, login e MFA; `rbac` para decisões autoritativas; `realtime` para a assinatura e retomada. Confirmar a fonte nativa autorizada do vínculo próprio da conta sintética, o escopo existente de cada leitura e resultados esperados independentes. `rbac`, o papel de tenant e `base-dev` não atestam esse vínculo. Não presumir conta criada ou concedida, importar conta ou usar conta real.
- Produces: admin-plataforma-dev
- Write paths: proxy.ts, app/admin, lib/auth/requirePlatformAdmin.ts, app/api/v1/admin/dashboard/kpis/route.ts, hooks/useAdminDashboardKPIs.ts, workers/data-service.ts, lib/persistence/module-bindings.ts, tests/unit/agrelli/admin-plataforma-dev.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/auth/public-paths.ts, lib/auth/require-role.ts, lib/auth/resource-policy.ts, app/actions/auth, app/app, hooks/useAlertsRealtime.ts, hooks/useAdminInboxRealtime.ts, hooks/realtime/useRealtimeChannel.ts, lib/realtime/subscriptions.ts, lib/persistence/migrations, lib/audit/index.ts
- Shared resources: data:service, data:transport, pglite:fixture, ipc:fixture
- Limite literal da futura reserva: `proxy.ts` apenas no ramo de `/admin`, após a devolução da escrita de F2.12 à Lead; boot, login, `next` seguro e fachada comum seguem em F2.12, e a ação `verifyMfa` em F2.03. Sob `app/admin`, apenas o [layout protegido](../../../app/admin/%28protected%29/layout.tsx#L12-L29), o [redirecionamento de entrada](../../../app/admin/%28protected%29/page.tsx#L1-L5), a [página Dashboard](../../../app/admin/%28protected%29/dashboard/page.tsx#L1-L7) e sua [composição de leitura no cliente](../../../app/admin/%28protected%29/dashboard/_client.tsx#L38-L65), além do limite de recusa abaixo. Preservar shell, rotas e navegação existentes. Em `app/api/v1/admin/dashboard/kpis/route.ts` apenas o GET; ajuste em `useAdminDashboardKPIs.ts` somente para manter o consumidor existente e seus estados de leitura. F2.07 mantém os hooks do feed, inclusive alertas e Inbox administrativa, e seu contrato de retomada; F2.14 prova o consumo pelo produto. Em `workers/data-service.ts` e `lib/persistence/module-bindings.ts`, somente registro próprio desta leitura, se necessário no catálogo aprovado, sob um escritor de Plataforma CRM por vez e passagem pela Lead com digest e revalidação das provas afetadas. Os demais destinos e suas cargas são insumos de leitura; identificar caminho, dono e efeito e voltar à Lead antes de qualquer escrita fora dos limites. Nenhuma reserva de produto é liberada por esta revisão.
- Limite de recusa: Plataforma CRM detém somente a resolução nativa do idioma e a renderização final em [`app/admin/forbidden/page.tsx`](../../../app/admin/forbidden/page.tsx#L10-L29), que hoje consulta o Supabase para obter a preferência. Preservar mensagem localizada e fallback, destino do redirecionamento e autoridade dos guards. A página permanece fora do layout protegido para evitar ciclo; não alterar `public-paths`, tornar pública a entrada protegida ou consultar/renderizar dados administrativos para mostrar a negativa.
- Leituras auditadas da Inbox administrativa: Plataforma CRM responde pelas duas leituras de plataforma e pela integração de sua prova; Segurança revisa os escopos e a minimização. O [GET de lista](../../../app/api/v1/admin/inbox/conversations/route.ts#L139-L155) emite `platform_admin.inbox_listed` e o [GET de detalhe](../../../app/api/v1/admin/inbox/conversations/%5Bid%5D/route.ts#L105-L125) emite `platform_admin.conversation_viewed`, ambos pelo [escritor comum](../../../lib/audit/index.ts#L51-L102), ainda ligado ao Supabase no caminho de origem. Preservar essas trilhas obrigatórias de leitura. A saída focal de F2.12, sob Plataforma CRM, cobre só login, desafio e troca; ela não comprova esses eventos nem amplia a reserva do escritor. Os dois GETs permanecem fora da reserva de escrita de F2.14. Se faltar capacidade nativa ou for preciso editar os GETs ou o escritor comum, a Lead deve reconciliar com Plataforma CRM a reserva e a prova em ordem separada; sem essa resolução, a leitura correspondente permanece pendente.
- Acceptance: pela entrada normal em DEV nativo, exercitar o [guard autoritativo](../../../lib/auth/requirePlatformAdmin.ts#L34-L60) com sessão verificada, vínculo de plataforma ativo no escopo aplicável e MFA onde exigido. Chegar a `/admin/dashboard`, observar o [GET de KPIs](../../../hooks/useAdminDashboardKPIs.ts#L10-L17) e o [feed real de alertas](../../../hooks/useAlertsRealtime.ts#L20-L39), preservando autorização também na API/DataPort, na assinatura e na retomada. Contrastar sessão ausente ou revogada, `admin` só do tenant, vínculo de plataforma revogado e MFA insuficiente, pela navegação e na leitura direta, sem revelar campos, contagens ou eventos protegidos. Quando o contrato da leitura exigir escopo específico, contrastar também vínculo de plataforma vigente fora desse escopo, preservando a recusa existente sem inferir novos papéis ou regras. Quando o guard encaminhar a `/admin/forbidden`, seguir até a renderização final no idioma da preferência suportada ou no [fallback `pt-BR`](../../../lib/i18n/idiomas.ts#L48-L64) se ausente ou inválida, sem dados protegidos, ciclo ou Supabase; redirecionamento sozinho não é prova. Em contraste separado, acessar diretamente e sem sessão o [caminho público exato preexistente `/admin/forbidden`](../../../lib/auth/public-paths.ts#L14), que [o proxy libera antes da autenticação](../../../proxy.ts#L32-L34): renderizar a recusa em `pt-BR` sem redirecionar ao login, sem dados protegidos nem Supabase. A exceção não se estende a outros caminhos: `/admin` e os demais destinos protegidos mantêm seus guards. Para cada seção protegida existente, seguir sua entrada normal, registrar dono, guard, cargas e resultado, distinguir vazio autorizado, recusa e indisponibilidade, e associar o print sanitizado da rota real ao recibo da leitura comprovada. Skeleton, vitrine, rota negada e carga omitida não comprovam a seção. Exigir zero dependência alcançada de Supabase e zero mutações administrativas ou efeitos de negócio; eventual sessão/MFA segue o contrato já aprovado. A auditoria de leitura é trilha obrigatória: reler no destino nativo ambos os eventos da Inbox, correlacionados a cada GET autorizado, com ator, ação, requisição e alvo quando aplicável, sem texto da busca, corpo de mensagem, PII ou segredos. Uma recusa não registra sucesso de leitura; chamada ao escritor ou GET 200 sem registro nativo não basta. Sem prova da renderização final ou da trilha, ou com qualquer seção pendente, não liberar o recibo completo para F2.10.
- Stop: sem fonte sintética autorizada do vínculo e seu escopo, insumos aceitos, reserva literal, prova de leitura alcançada, renderização final da recusa ou releitura nativa minimizada dos dois eventos da Inbox; também parar se o percurso exigir mutação administrativa, mudança substantiva do contrato de autorização, nova leitura, dependência viva de Supabase ou infraestrutura auxiliar. Registrar caminho, guard, dono, resultado ou efeito faltante e devolvê-los à Lead. Não criar conta, conceder vínculo, alterar RBAC/MFA, omitir auditoria, neutralizar carga ou reabrir G3 para obter a prova.
- Resume: Segurança confirma fonte, ator, vínculo e escopo; Lead reconcilia insumos, a disponibilidade nativa da trilha, escritas e recursos e admite a janela pertinente em ordem separada. Congelar catálogo/candidato e resultados esperados; provar a mesma composição no navegador, HTTP/DataPort e feed, incluindo a recusa final e a releitura nativa da auditoria. Encerrar a escrita e devolver recibos por seção, digest e reservas à Lead para revisão independente antes do consumo por F2.10.
- RED command and observed failure: futuro alvo `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/admin-plataforma-dev.test.ts`, após admissão. Exigir falha de asserção por leitura indevida em contraste de autoridade, dependência alcançada de Supabase inclusive na recusa final, ou falta de trilha nativa correlacionada da Inbox, sem usar falha de setup como RED. Não executado.
- GREEN command and observed result: repetir o alvo RED, tipos/lint e prova normal autorizada no navegador no mesmo candidato, com as cargas e os contrastes acima. Não executado.
- Review candidate identity and reviewer: revisão documental independente pendente neste candidato; na implementação, vincular a revisão independente de Segurança e composição ao candidato efetivo e ao recibo por seção.

## Task 3.01: Registro versionado de fornecedores

- Depends on: 0.06
- Needs: 0.06 => interfaces
Rule scenario: BR-REGISTRY => AC-REGISTRY-1
Rule scenario: BR-REGISTRY => AC-REGISTRY-2
Rule readiness: ready

- Outcome: Registro explícito de provedor, versão e capacidades por conexão vinculada, com ponte à leitura compatível de Google Calendar v3. Resolver vínculo não atesta ativação e não cria obrigação, evento ou posição.
- Owner/resolver: Autor único de integrações designado pela Lead detém os três caminhos da frente. A Lead coordena, mantém os arquivos compartilhados e recebe divergências e evidências para revisão independente D1.
- Inputs: `interfaces` aceitas em F0.06, `FONTES.md` com 16/16 digests de reúso conferidos, seção F0.06 de `INTEGRACOES.md` e deltas de Central de Integrações/Agenda; `googleTransport` de `lib/agenda/google/transport.ts` (Calendar v3, `GoogleFetch` injetável), conta, receptor em memória e chaves de evento estritamente sintéticos. Orquestradores legados e rota são fontes de cotejo, não handlers do novo registro nem prova de ativação. Não consome arquivos em escrita de 1.07, incluindo SDD, TESTES e adaptador PGlite.
- Produces: registry
- Write paths: lib/integrations/core/registry.ts, tests/unit/agrelli/registry.test.ts, docs/agrelli/plataforma/INTEGRACOES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/integrations/core/contracts.ts, lib/agenda/google/transport.ts, lib/agenda/google/calendar-executor.ts, lib/agenda/google/sync-executor.ts, lib/persistence, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: none
- Acceptance: AC-REGISTRY-1: a conexão conhecida resolve exatamente o provedor e a versão previstos e usa uma ponte ao transporte já existente; o GET esperado e seu resultado passam pelo dublê injetado. AC-REGISTRY-2: provedor desconhecido é recusado antes do transporte, mesmo com outro provedor disponível. Contrastar organização, conexão, provedor, versão e declaração de operação sem fallback ou ativação implícita. Registro, consulta e replay da chave sintética não criam evento nem avançam a posição observada no controle em memória.
- Stop: Suspender se faltar dublê isolado, vínculo, versão ou RED comportamental; se a ponte exigir outro cliente, mudança no contrato F0.06, egress, banco ou mutação de domínio. Não consumir arquivos em edição de 1.07.
- Resume: Reconferir manifesto, hashes, reserva e entradas antes do teste. Comunicar deriva ou ampliação à Lead para nova admissão e preflight. `registry` depende da revisão independente e do aceite D1; nenhum dos dois foi iniciado.
- Composição: `registry.ts` registra o vínculo confiável explícito por conexão e versão e entrega os vínculos compatíveis da interface F0.06. Preservar a distinção entre versão do provedor e da capacidade. A ligação de leitura usa o `googleTransport` existente com `GoogleFetch` injetado; selecionar conexão divergente, desconhecida ou ambígua não aciona transporte alternativo. Não usar `syncCalendar` ou `reconcileAppointment` como leitura, pois podem disparar mutações. Nenhuma consulta ativa outra capacidade; saúde, credenciais e persistência de autorizações são fases próprias.
- RED command and observed failure: recibo do autor `ses_d874e6f1effeWUiijylKBhHUwN` / `msg_278bd513b001QsnwFmhuQcp7pp`. Sob `openchamber-heavy wait`/`claim`, `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile.json=/scratch/results.json tests/unit/agrelli/{registry,interfaces}.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph}.test.ts`. Saída 1 antes do código, 17 falhas de asserção e 64 acertos. A pré-imagem descartável (SHA-256 `474bfbebd5e66e166cd1b95966cd314988282335cd3dc5a6fc9197184703101e`) omite a ponte e escolhe o primeiro leitor: AC-1 recebe `fixture-alternate-event`; AC-2 retorna `ok` no lugar de `capability_unavailable`. Replay com o teste final reproduziu as 17 falhas, sem erro de importação.
- GREEN command and observed result: mesmo comando com código entregue, saída 0, 81/81 (19 da F3.01 e 62 regressões da F0.06, Agenda e Meta). Os 62 pares de regressão permaneceram os mesmos no RED, replay e GREEN; SHA-256 da lista ordenada `caminho<TAB>nome<LF>`: `24a29e80cdaa4d478cecdc0c76594f259b87c70ed1342baaba05655459d3cbbc`. Na contraprova do mesmo comando, apenas `registry.test.ts -t 'registro e duas leituras'`, variante `bd54be6fbf461bd0aa5e0268715c27711a83b6d584a98bd8d7ab0987b5cfe0de` força POST com o retorno nominal: saída 1 por dois efeitos e posição avançada no receptor sintético, 18 fora do filtro. Esse controle compara comportamento; não adiciona casos ao denominador.
- Provas por AC e limites: [AC-REGISTRY-1](../../../tests/unit/agrelli/registry.test.ts#L85) observa um GET sem corpo para a chave no calendário vinculado, com credencial sintética e `GoogleFetch` injetado; a resposta expõe só a referência. Na ausência, o GET do calendário confirma o escopo antes da coleção vazia. [AC-REGISTRY-2](../../../tests/unit/agrelli/registry.test.ts#L116) recusa provedor desconhecido antes dos dois transportes; o alternativo funciona no controle explícito. Cobertura de organização, conta/conexão, recurso, canal, direção, versões, duplicidade e operação não declarada. Registro sem transporte e duas consultas da mesma chave dão dois GETs, zero publicações e posição inalterada no receptor em memória. [INTEGRACOES](../../../docs/agrelli/plataforma/INTEGRACOES.md#registro-versionado-de-fornecedores--f301) preserva o limite: sem ativação, autorização operacional, banco, cursor durável ou adoção pelas rotas reais.
- Tipos, lint e isolamento do autor: `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit` (estende a raiz; tipos Node locais em `/repo/node_modules/@types`, sem incremental; só registro e teste) e `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/integrations/core/registry.ts tests/unit/agrelli/registry.test.ts`, ambos saída 0. Node 24.20.0/Vitest 4.1.11, Bubblewrap com uid/gid 65534, apenas `lo` e fontes/toolchain somente leitura; ambiente vazio com allowlist, `envDir: false` pela config raiz montada byte a byte como `.cts`, sem HOME, `.env*`, credenciais ou sockets do host. Scratch 256 MiB; 2 CPUs, 3 GiB, swap e core zero, 96 tarefas, 85 s de CPU por processo, 32 MiB/arquivo, 1.024 descritores e timeout 120 s + 5 s. Avisos de loader futuro do Vite e `pages/` ausente no lint.
- Entrada congelada da frente (18 caminhos; SHA-256 agregado `8c148dab50be10422328a94f8a01120ddff87e6095f976b644035d4cf2eca2aa`): `docs/agrelli/plataforma/FONTES.md`, `docs/agrelli/plataforma/INTEGRACOES.md`, `app/api/v1/cron/agenda-google-sync/route.ts`, `lib/agenda/google/calendar-executor.ts`, `lib/agenda/google/sync-executor.ts`, `lib/agenda/google/transport.ts`, `lib/agenda/google/meet.ts`, `lib/agenda/google/evento.ts`, `lib/agenda/google/escrita.ts`, `lib/agenda/google/tempo.ts`, `lib/agenda/fuso.ts`, `lib/routing/eligibility.ts`, `lib/tempo/fusos.ts`, `lib/atendimento/fronteira.ts`, `lib/agenda/google/sync-model.ts`, `lib/agenda/google/sync-store.ts`, `tests/unit/agenda-google-escrita.test.ts`, `tests/unit/agenda-google-sync-worker.test.ts`. Pré-imagem da única saída existente, `INTEGRACOES.md`: `48dc2765b7a859b886682005b712560536f603cee2cc0f2c3cee52ba93ab89d7`. As duas saídas novas estavam ausentes no disco e índice.
- Review candidate identity and reviewer: `ses_d8741a74fffeUTKBmHU2AdE7IP` / `msg_278c071df001HZ4FTFyHbd9Asc` deu **PASS estático independente** de AC-REGISTRY-1/2 e de conformidade e qualidade da ligação F3.01 ↔ F0.06, só nos três arquivos congelados; o candidato combinado não foi avaliado nesse parecer. Os três SHA-256 conferidos permaneceram: `lib/integrations/core/registry.ts` `8565aaadb78e9db63d5d67467013fd19a0eed00c117d269b633be85a3f7e230a`, `tests/unit/agrelli/registry.test.ts` `aa9ef16b88d69accfc2779b1b594f228d304e5708ff78af699453a794ef959f9`, `docs/agrelli/plataforma/INTEGRACOES.md` `cf128f080f9ef91b70708d55b7f4fa0021d2b8adfac9657c945ca48fe69999e1`; agregado `9d6c21cf65abdbb19aac97774c24e86d7ffeee3aed277dc062684f01d7131f3e`. Partes de INTEGRACOES fora da seção F3.01 reproduzem a pré-imagem. Escrita e scratch liberados; parecer integrado e aceite da Lead pendentes.

### Evidência integrada da onda F1.07 + F3.01

Testador `ses_d873c69aeffekG5BA8aKSlfrkZ`: `msg_278cafae8001QfFCdJDUb1zW1R` vinculou 184/184 em 177,65 s a `8d84d5ae804aaa8fa2a74d1dfbb2b83f4122e6b1ed763cf553902c4cfb28f5fc`; `msg_278d6ca30001oC2mKc8MALuLw8` vinculou 184/184 em 212,83 s ao sucessor `7214731373f8a06881c8ed0091f17e1466c2cdcc2f65a08b48f0154384567017`, reconfirmado antes deste registro. Cada candidato permaneceu idêntico entre entrada e saída do respectivo ensaio. A união em 12 arquivos é 118 + 81 − 15: 7 reserva, 96 persistência, 15 interfaces, 19 registro, 47 Agenda/Meta. Os 184 pares únicos de caminho/nome ficaram iguais entre os ensaios (SHA-256 `6f4aebecb1a37c549d8d85c12ccd9e55ac6f82351e21dca762825d5060dfcbdf`); as 62 regressões de F3.01 mantiveram `24a29e80cdaa4d478cecdc0c76594f259b87c70ed1342baaba05655459d3cbbc`. A identidade de casos não implica as mesmas asserções: R1 reforçou a prova de AC-RESERVA-1. Os 111 casos do baseline de F1.07 foram comparados pelo autor; o testador integrado não recebeu digest anterior desse subconjunto.

Comandos observados, com admissões `openchamber-heavy wait`/`claim` e configuração `envDir: false` (mount `.cts` dos bytes da raiz). Nos dois candidatos, Vitest, conferência de casos, `tsc` e ESLint: saída 0. Configuração focal TypeScript estende a raiz, incremental desativado, inclui persistência, `workers/data-service.ts`, registro e testes de reserva, registro e interfaces.

```bash
TEST_LOAD_LOCAL_ENV=false timeout -k 5s 480s node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile.json=/scratch/results.json tests/unit/agrelli/{reserva,transacao,migrador,proprietario,schema,extensoes,interfaces,registry}.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph}.test.ts
timeout -k 5s 90s node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit
timeout -k 5s 75s node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/persistence/leases.ts lib/persistence/adapters/pglite.ts lib/integrations/core/registry.ts tests/unit/agrelli/{reserva,registry}.test.ts
```

Isolamento relatado: Bubblewrap sem rotas externas, somente loopback, UID/GID 65534, fontes/toolchain em leitura, sem HOME, `.env*`, credenciais ou sockets do host, ambiente por allowlist e fixtures em tmpfs privado de 1 GiB (`0700`). Limites: 2 CPUs, 3 GiB, swap/core zero, 96 tarefas, 310 s de CPU por processo, 512 MiB/arquivo e 1.024 descritores. Node 24.20.0, Vitest 4.1.11, TypeScript 6.0.3 e ESLint 9.39.5. Avisos de loader futuro e `pages/` ausente no lint não alteraram os códigos de saída. Uma montagem anterior ao primeiro ensaio falhou no `awk` antes da coleta e não integra as provas. Testador confirmou scratch vazio, scope inativo e tickets liberados.

SHA-256 do Vitest texto/JSON inicial: `a5f634752189ca879177ae307476a046cb2a4323f32d9775f158fe363dc25083` / `539b13d138dd35ba4d3fedaf86b8170018ed8d89f25c7dc32369ccaabd5ceceb`; sucessor: `a1e6f04fa503a027b03665a9bd74f88d9918a9b9059b2f0ee5cd48c1f61a35fd` / `0d634a0044e55f0c057419102468067b362841775ee30607664f04d5ba15d593`. Typecheck sem saída: `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`; saída do lint: `8b538823fb5160bb7f98d27460c0a99549d1035bd856cf04bdb8a304f232ef0a`. Estas provas são do recorte integrado local e sintético, sem suíte geral, adoção, ativação ou entrega externa. Os pareceres acima não cobrem a onda reunida; revisão independente do conjunto e aceite D1 continuam pendentes.

**Aceite técnico D1 pela Lead · 2026-12-15:** `3.01` / AC-REGISTRY-1/2, com parecer integrado `[identificador privado omitido]` PASS de conformidade, qualidade e integração, por revisão estática do mesmo pacote `bcb4ef1d87b4497bdeff7b2b55395671b2d59835f93e4c79bc942d5a4aaed93e`. Prova executada: 184/184 em 12 arquivos após R1, tipos e lint focais com saída 0, no candidato `7214731373f8a06881c8ed0091f17e1466c2cdcc2f65a08b48f0154384567017`. `registry` aceita no recorte sintético, sem tráfego, adoção real, efeito externo ou fechamento global. Escrita e recursos da execução liberados.

## Task 3.02: Contrato de SDK e tradução

- Depends on: 3.01
- Needs: 3.01 => registry
Rule scenario: BR-ADAPTER => AC-ADAPTER-1
Rule scenario: BR-ADAPTER => AC-ADAPTER-2
Rule readiness: ready

- Outcome: Validação antes da tradução de DTO conhecido, com projeção tipada e versionada, ou retorno de quarentena sanitizado antes de produzir fato.
- Owner/resolver: Autor único de 3.02 indicado pela Lead; a Lead mantém o controle compartilhado e resolve divergência, integração e aceite D1.
- Inputs: `registry` de 3.01 e contrato F0.06 aceitos, INTEGRACOES/PERMISSOES congelados e `specs/central-integracoes/spec.md`; conta e DTO estritamente sintéticos recebidos por um binding tipado em `createIntegrationRegistry`. Nenhum input de 1.13 ou 3.03.
- Produces: adapter
- Write paths: lib/integrations/core/adapter.ts, tests/unit/agrelli/adapter.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/integrations/core/contracts.ts, lib/integrations/core/registry.ts, lib/integrations/core/capabilities.ts, tests/unit/agrelli/capacidades.test.ts, lib/persistence, workers/data-service.ts, docs/agrelli/plataforma/INTEGRACOES.md, docs/agrelli/plataforma/PERMISSOES.md, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: none
- Acceptance: AC-ADAPTER-1: DTO sintético válido com campo opcional novo gera a mesma projeção e versão da tradução do controle válido; campo extra não é projetado. AC-ADAPTER-2: campo obrigatório de origem ausente ou inválido vira quarentena com motivo fechado/sanitizado, sem chamar mapper ou produzir fato; controle válido aciona mapper e produz o fato esperado. Medir ausência de efeito/avanço apenas em sentinelas da fixture em memória, sem alegar posição durável.
- Stop: Suspender se exigir alteração na porta, no registry, em outro módulo/documento, novo dispatcher, egress, banco, serviço, dado real, ou se não houver contraste comportamental que separe validação e mapeamento.
- Resume: Reconferir os hashes de entrada e as reservas; repetir RED/GREEN e regressões pertinentes; liberar para revisão independente e aceite D1 da Lead.
- Composição: `adapter.ts` valida o DTO dentro do binding tipado consumido pelo registry congelado. O schema seleciona apenas campos autorizados antes do mapper; a tradução preserva versão e semântica, sem regra comercial. Quarentena é resultado distinto de fato, com motivo opaco, sem payload bruto, detalhes de validação sensíveis ou persistência de quarentena. O catálogo e a porta existentes continuam responsáveis pela seleção da conexão e capacidade exatas.
- RED/GREEN pendentes: escrever primeiro `tests/unit/agrelli/adapter.test.ts`, demonstrar contraste pelo consumidor do registry, não por erro de importação. Com `openchamber-heavy wait`/`claim`, `TEST_LOAD_LOCAL_ENV=false`, `envDir: false`, fontes/toolchain em leitura e sandbox D1 sem egress; rodar o mesmo arquivo no GREEN junto aos cinco arquivos F3.01 já aceitos (`registry`, `interfaces`, `agenda-google-escrita`, `agenda-google-sync-worker` e `meta-ads-erros-da-graph`), mais tipos/lint focais. Fixtures em memória, scratch/cache próprios e nenhuma leitura de `capacidades.test.ts` ou saída de outra frente.
- Entrada das duas frentes de integração (23 caminhos; SHA-256 agregado `d6e17f899d5c7cdc570e4709d92a283e8c59c4ecb589e22f7e87c3f409677f5a`): `docs/agrelli/plataforma/FONTES.md`, `docs/agrelli/plataforma/INTEGRACOES.md`, `lib/integrations/core/registry.ts`, `tests/unit/agrelli/registry.test.ts`, `lib/agenda/google/calendar-executor.ts`, `lib/agenda/google/sync-executor.ts`, `lib/agenda/google/transport.ts`, `lib/agenda/google/meet.ts`, `lib/agenda/google/evento.ts`, `lib/agenda/google/escrita.ts`, `lib/agenda/google/tempo.ts`, `lib/agenda/fuso.ts`, `lib/routing/eligibility.ts`, `lib/tempo/fusos.ts`, `lib/atendimento/fronteira.ts`, `lib/agenda/google/sync-model.ts`, `lib/agenda/google/sync-store.ts`, `tests/unit/agenda-google-escrita.test.ts`, `tests/unit/agenda-google-sync-worker.test.ts`, `lib/plataformas-de-anuncio/meta/insights.ts`, `lib/plataformas-de-anuncio/types.ts`, `lib/logger.ts`, `tests/unit/meta-ads-erros-da-graph.test.ts`. Registry `8565aaadb78e9db63d5d67467013fd19a0eed00c117d269b633be85a3f7e230a`; INTEGRACOES `cf128f080f9ef91b70708d55b7f4fa0021d2b8adfac9657c945ca48fe69999e1`; PERMISSOES (grupo comum) `24c399485522caaf7d730be05b5632b0bcc881fdacd1a82e6ee4ea84ca236b74`. Pré-imagem das duas saídas 3.02 ausente no disco e no índice. Docs de integração e permissões somente leitura nesta onda; eventual reconciliação documental por dono único após liberação dos autores.
- Review candidate identity and reviewer: pendentes; autor libera os dois caminhos e scratch/cache e entrega provas/bytes à Lead, sem editar o controle compartilhado.

### Provas F3.02 no candidato integrado

- Autor `ses_d871080cbffeGKhkIit53qrNY8` / `msg_278f82538001f1tDQkl7LJSjnb`. RED antes da implementação no binding tipado: saída 1, 3 falhas de asserção e 84 acertos; controle descartável encaminhava o DTO diretamente ao mapper. Em AC-ADAPTER-1, os campos extras chegavam ao mapper; GREEN preservou fato, proveniência e versões e descartou extras antes da tradução. A contraprova de projeção falhou só nesse caso (86 verdes). Em AC-ADAPTER-2, o RED produzia fato para origem obrigatória ausente ou inválida; GREEN retornou `quarantined`/`invalid_source_dto`, sem payload, mapper, fato ou avanço em memória. A contraprova que invocava o mapper antes de devolver quarentena falhou nesses dois casos (85 verdes). O controle válido produziu um fato e avançou a posição sintética; incompatibilidades das versões da API e da capacidade foram recusadas antes do receptor/mapper. GREEN 87/87: seis focais e 81 regressões. Controles não contam como novas identidades.
- Comando dos quatro ensaios, sob `openchamber-heavy wait`/`claim`: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --pool threads --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile.json=/scratch/results.json tests/unit/agrelli/{adapter,interfaces,registry}.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph}.test.ts`. `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit` (raiz estendida, incremental desligado, dois arquivos) e `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/integrations/core/adapter.ts tests/unit/agrelli/adapter.test.ts` saíram 0. Bubblewrap uid/gid 65534, loopback sem rotas, montagem somente leitura, ambiente mínimo e `envDir: false`, scratch privado de 256 MiB, 2 CPUs, 3 GiB, 96 tarefas, swap/core zero, 85 s CPU, 32 MiB/arquivo, 1.024 descritores e 120 s + 5 s. Avisos de loader/`pages/`; recursos liberados. Sem banco, serviço, dado real ou posição durável.
- SHA-256 segundo o recibo: 87 nomes `b6e1b7d1d40c3ac90e9888d387b0fae11d12abd7c1c225a422078a35b7ac26da`, 81 regressões `22fb154b3271f21df1286a01944680ba5400a70c2d3af098c618a7a356e0b7a3` no formato ordenado `caminho<TAB>nome completo<LF>` preservado nos quatro ensaios. JSON RED `21c15aaec4480f40ced50e33d1a87d93ae5e3d93dd808498244e5f6584a01da7`, GREEN `79310570bdb1fa9ca7ac344791cbb3b3de4b1f2ed15d24e70903189ba4a6cc20`, contraprovas `6f0dfdaa24f32f17f00bf3b5ecdb1881a6bd17370d1e406fb2952a4aa521f782` e `d5c0a8fe3195e4dccbeb3aa78498b58b6a54115282faff41e9e6f60a9a44dfaf`, respectivamente projeção e ordem. `adapter.ts` `3776699142f0dfc62468afac92d1f842583d6cb0b1aa6acbf1e4adecd520a771` e `adapter.test.ts` `b6cda85eded65f8fae0246b2f371c85acb6b2faa3f00e0cabfb6a9801ae4ec3e` reconfirmados no candidato executado.
- Parecer `ses_d87044e73ffesBqJqyfa3dq8zB` / `msg_278fde4ae001kI4cKyX16tS706`: **PASS em BR-ADAPTER no recorte D1**, com reconciliação documental indicada. [Central de Integrações](../../../docs/agrelli/plataforma/INTEGRACOES.md#validação-e-tradução-do-dto--f302) e [Proteção da evidência](../../../docs/agrelli/plataforma/PERMISSOES.md#proteção-da-evidência) vinculam o binding, o fato e a quarentena ao ensaio. Sem aceite da Lead, revisão integrada, adoção real ou nova execução neste registro.

- **Aceite técnico D1 pela Lead · 2026-12-15:** `adapter` aceito para AC-ADAPTER-1/2 no [parecer conjunto](#sucessor-r2-e-prova-integrada--227-casos), com os bytes congelados da F3.02 e sua integração no recorte sintético; nenhuma rota de produção foi ativada.

## Task 3.03: Permissão por operação

- Depends on: 3.01
- Needs: 3.01 => registry
Rule scenario: BR-CAPACIDADES => AC-CAPACIDADES-1
Rule scenario: BR-CAPACIDADES => AC-CAPACIDADES-2
Rule readiness: ready

- Outcome: Mesma política de autorização por operação na oferta e no handler chamado pela porta/registry, com concessão e saúde atuais por conta, versão, canal e vínculo exato.
- Owner/resolver: Autor único de 3.03 indicado pela Lead; a Lead mantém o controle compartilhado e resolve divergência, integração e aceite D1.
- Inputs: `registry` de 3.01 aceito e interface F0.06 congelada; mesmo grupo de arquivos de referência/regressão listado em [3.02](#task-302-contrato-de-sdk-e-tradução), sem consumir nenhuma saída de 3.02. INTEGRACOES/PERMISSOES em leitura e `specs/central-integracoes/spec.md`; conta, descritor, concessões, saúde e receptor estritamente sintéticos em fixture própria, independente de 1.13/3.02.
- Produces: capacidades
- Write paths: lib/integrations/core/capabilities.ts, tests/unit/agrelli/capacidades.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/integrations/core/contracts.ts, lib/integrations/core/registry.ts, lib/integrations/core/adapter.ts, tests/unit/agrelli/adapter.test.ts, lib/persistence, workers/data-service.ts, docs/agrelli/plataforma/INTEGRACOES.md, docs/agrelli/plataforma/PERMISSOES.md, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: none
- Acceptance: AC-CAPACIDADES-1: oferecer consulta e esconder execução ao suspender a escrita, preservando a leitura autorizada. AC-CAPACIDADES-2: depois de uma oferta antiga de escrita, suspender e chamar diretamente `registry.execute` no mesmo alvo previamente declarado, com descritor válido; recusa antes de qualquer transporte. Mudar autorização ou saúde entre oferta e execução deve fazer a decisão vigente prevalecer. O controle autorizado chama uma vez o handler correto. Operação declarada vetada retorna recusa tipada pela operação; ausência ou divergência mantém `capability_unavailable`. Controle de nenhum efeito ou avanço em memória, sem posição persistida.
- Stop: Suspender se a revalidação só ocorrer na oferta, se a chamada direta conseguir contornar a política, se for preciso alterar o registry/contrato, ou se surgir dependência da outra frente, banco, serviço, credencial real ou egress.
- Resume: Reconferir hashes e reserva, contrastar oferta anterior, chamada direta e controles de recusa e autorização; a Lead recebe provas para revisão independente e aceite D1.
- Composição: em `capabilities.ts`, usar a mesma avaliação de concessão e saúde na oferta e na entrada dos bindings tipados, consultando o estado atual antes do efeito. Manter a declaração exata registrada; o handler protegido devolve `ExecutionResult` recusado quando a capacidade existe mas está vetada. Não desmontar/recriar o registry para simular revogação, não criar dispatcher paralelo nem usar o descritor ou a oferta antiga como autorização. Teste chama o `execute` já exposto pelo registry, não um wrapper externo ao ponto de decisão.
- RED/GREEN pendentes: escrever `tests/unit/agrelli/capacidades.test.ts`, observar RED comportamental no caminho direto sem erro de importação. Depois rodar GREEN com os mesmos cinco arquivos aceitos de regressão da F3.01 (lista em 3.02) e tipos/lint focais. Aplicar o mesmo isolamento D1, com `openchamber-heavy wait`/`claim`, `TEST_LOAD_LOCAL_ENV=false` e `envDir: false`, scratch/cache e estado sintético próprios, sem efeitos fora do processo. Os dois caminhos de saída estavam ausentes no disco e no índice. INTEGRACOES/PERMISSOES em leitura; revisão documental por dono único só após liberação dos autores se pertinente.
- Review candidate identity and reviewer: pendentes; autor libera os dois caminhos e scratch/cache e entrega provas/bytes à Lead, sem editar o controle compartilhado.

### Provas F3.03, R1 e R2 no candidato integrado

- **Inicial**, autor `ses_d87339bcaffe5I7ozNjg3kliKK` / `msg_278f0d6dd001krESebkKabnOR0`: RED saída 1, 17 falhas comportamentais antes da implementação (incluindo chamada direta permissiva); regressão 81/81; GREEN 98/98, mesmos 17 focais e 81 regressões, tipos/lint 0. AC-CAPACIDADES-1 remove escrita suspensa da oferta e preserva a consulta; AC-CAPACIDADES-2 usa mesmo registry, alvo e descritor, veta antes do transporte após suspensão/troca de concessão e mantém o controle autorizado com uma chamada. A contraprova que retirou apenas o veto de `execute` falhou nos dois casos AC2. Parecer `ses_d870e1909ffefs0uVUggWqUQoH` / `msg_278f4005d0015IkYkv6Esx1o2H`: **ADJUST integrado**, AC1/AC2 focais passavam com conexão inequívoca, mas havia divergência de catálogo entre oferta e registry. R1 também tratou estabilidade do vínculo durante a autorização assíncrona.
- **R1/5**, mesmo autor / `msg_278fa89aa001THxAveBsPWv2u7`: RED saída 1, cinco falhas (duas catálogo, três vínculo) no código anterior; GREEN 103/103, preservando 98 casos, tipos/lint 0. Oferta e registry passaram a usar o mesmo conjunto efetivo, rejeitando a conexão ambígua por inteiro e avaliando binding duplicado por operação. Despacho mantém campos da requisição, descritor e alvo estáveis enquanto consulta autoridade; o digest continua responsabilidade do executor. Contraprovas separadas de catálogo e vínculo voltaram a falhar em dois e três casos, respectivamente. Parecer `ses_d87044e73ffesBqJqyfa3dq8zB` / `msg_278fde4ae001kI4cKyX16tS706`: os dois achados anteriores corrigidos, mas **ADJUST** porque a oferta ainda podia combinar operações de alvos diferentes durante a espera; execução direta preservava o veto no alvo original.
- **R2/5**, mesmo autor / `msg_279029ede001QxgT7Ozjo7GGX2`: RED saída 1 sobre R1, determinístico por barreira da fixture — alterar recurso, canal e versão do objeto original durante a consulta produziu oferta misturada; GREEN conservou somente `readPage` no alvo inicial. Controle separado do outro alvo ofereceu `execute` e chamou o handler correto uma vez com concessão vigente; escrita direta no primeiro continuou vetada, sem transporte. Contraprova que manteve só a cópia no lookup e usou o original no laço voltou a falhar. GREEN 104/104 preservando 103 identidades, tipos e lint saída 0. Parecer `ses_d86fc776fffeLEq2Tr81QpT8CQ` / `msg_27906b8e8001dhJR35CxdToAuu`: **PASS estático independente** de AC1/2, conformidade, qualidade, autorização focal e composição F0.06/F3.01 no recorte; nenhum ajuste adicional. Sem aceite da Lead nesta etapa.
- Comando comum dos ensaios sob `openchamber-heavy wait`/`claim`: `TEST_LOAD_LOCAL_ENV=false /tool/bin/node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose`. RED inicial usa `tests/unit/agrelli/capacidades.test.ts`, contraprova `-t AC-CAPACIDADES-2`; R1 usa `-t 'R1 '` e contraprovas `-t 'R1 catálogo'` / `-t 'R1 vínculo'`; R2 usa `-t 'R2 oferta'` para RED e contraprova, com montagens descartáveis distintas. GREEN e bases acrescentam os cinco arquivos de regressão descritos acima (para a base inicial, só esses cinco). `/tool/bin/node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /inputs/tsconfig.json --noEmit` (raiz estendida, sem incremental, dois arquivos) e `/tool/bin/node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --max-warnings 0 lib/integrations/core/capabilities.ts tests/unit/agrelli/capacidades.test.ts`. Mesmo padrão Bubblewrap D1 em memória (somente loopback, uid/gid 65534, fontes/toolchain em leitura, `envDir: false`, ambiente limpo, 2 CPUs, 3 GiB, 96 tarefas, zero swap, scratch 256 MiB, 85 s CPU, 32 MiB/arquivo, timeout 120 s + 5 s). Tentativas de montagem sem coleta não contam como RED; scratch e unidades liberados.
- SHA-256 de logs reportados (RED/GREEN): inicial `eb28135447284181c377652f9451ae8159b5e6099a9450997d3d832f3f3a2fb8` / `bc43a890d672e6f7bcce306014f86c0d9b1ffadbd3e98ec2e8aa80a99797360c`; R1 `f18756d5451f155877b1b78eacbbfffd2776d2ede2b9add9c19f12682865b05d` / `92e98033ea694eea23609c3a652af5591eb1084619e653adb9f38ee992ed90c8`; R2 `4d90ac5afdd293ba9470ccde037ffe8c6c323240f38f10277ada5006a8e88300` / `758ed7386188bc3a760efe72920364dd74f1080e84adf743378862da514bda5c`. Identidades ordenadas `caminho > suíte > caso<LF>`: 98 `9a2169539cba87e8a3c2c163844d90902d70a95fba20c65adfbeb28df35d0acd`; 103 `c69b0f173fa65ce1f4708a19fce95afc0cbce713656c0aaeaccb720c9b2d168f`; 104 `fdbe0cc358e8922b193694f3016449d81c6d20b883ae219ddf36b46e805fef1d`. Este formato difere do TAB/NUL da execução integrada; o operador cotejou as mesmas identidades sem comparar hashes de serializações diferentes.
- Identidade de R2 reconfirmada: `capabilities.ts` `e0fd18d9a66e651e126743c6f2f2df6b7724ecb703aef963774aaf87c781a8e6`, `capacidades.test.ts` `fad3034a945f22b51d28bb796f5075ebf1409a3c58a4d46a36c86a46d2696ae4`. [Central de Integrações](../../../docs/agrelli/plataforma/INTEGRACOES.md#oferta-e-execução-por-operação--f303) e [Verificação no servidor](../../../docs/agrelli/plataforma/PERMISSOES.md#verificação-no-servidor) descrevem composição única, catálogo inequívoco, estabilidade do alvo, independência da consulta e revalidação no despacho. A prova é do recorte interno sintético, sem adoção por rota real, fonte persistida, posição durável ou novo aceite. Os comandos e hashes são dos recibos, não de logs brutos relidos nesta reconciliação.

- **Aceite técnico D1 pela Lead · 2026-12-15:** `capacidades` de R2 aceitas para AC-CAPACIDADES-1/2 no [parecer conjunto](#sucessor-r2-e-prova-integrada--227-casos), com os bytes congelados da F3.03 e sua integração no recorte sintético; sem adoção real ou fonte de concessão/saúde de produção.

## Task 3.04: Propriedade da credencial

- Depends on: 3.03
- Needs: 3.03 => capacidades
Rule scenario: BR-CONEXAO => AC-CONEXAO-1
Rule scenario: BR-CONEXAO => AC-CONEXAO-2
Rule readiness: ready

- Outcome: Confirmar propriedade e revalidar por operação a conexão pela conta da credencial; rotacionar a referência interna para a mesma conta ou suspender o vínculo diante de conta divergente.
- Owner/resolver: Autor único de 3.04 indicado pela Lead; registro, manifesto, reconciliação documental após a onda e aceite D1 ficam com a Lead.
- Inputs: `capacidades` de 3.03 R2 aceitas, conexão registrada de F3.01 e porta F0.06 congeladas. INTEGRACOES/PERMISSOES em leitura e BR-CONEXAO. Fixture em memória com contas A/B e dois escopos de organização, fonte de estado controlada com referência interna versionada, credencial estritamente sintética e receptor falso de identidade de conta. Nenhuma saída de 3.05/4.01.
- Produces: conexao
- Write paths: lib/integrations/core/connections.ts, tests/unit/agrelli/conexao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/integrations/core/contracts.ts, lib/integrations/core/registry.ts, lib/integrations/core/capabilities.ts, lib/integrations/core/transport.ts, lib/persistence, lib/channels, docs/agrelli/plataforma/INTEGRACOES.md, docs/agrelli/plataforma/PERMISSOES.md, docs/agrelli/plataforma/DADOS.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: none
- Acceptance: AC-CONEXAO-1: identidade atestada da mesma conta confirma nova revisão sob vínculo confiável, revalida capacidades e invalida referência anterior inclusive em chamada direta pelo mesmo registry; controle autorizado com revisão vigente usa exatamente a conexão da conta esperada. AC-CONEXAO-2: identidade atestada de conta divergente suspende a conexão, mantém conta e vínculos originais, e impede efeito; não reatribuir nem despachar. Referência sem autoridade (incluindo outra organização) não alcança o resolvedor de segredo; saída e diagnóstico sanitizados. Distinguir efeito de consulta sintética de identidade de uma ação de negócio.
- Stop: Suspender se o vínculo ou a autorização atual não chegarem à operação, se a rotação puder transferir a conexão para outra conta, se não for possível isolar o resolvedor de referências ou se o aceite exigir cofre, recuperação persistente, prova remota real ou alteração da porta fora da reserva.
- Resume: Reconfirmar entradas, posse exclusiva dos dois caminhos e isolamento da fixture; repetir a revalidação pelos dois AC e retornar provas à Lead antes de liberar `conexao`.
- Composição e limite: `connections.ts` compõe a identificação e o estado de revisão/suspensão como fonte de estado atual da política F3.03, sem criar registry alternativo. Verificar organização, conta, operação e referência interna antes de resolver chave; validar a conta no receptor falso. Vincular a validade da referência à revisão ativa e revalidá-la por operação, inclusive na execução direta depois da oferta e da rotação. Observabilidade da transição e do veto é em memória para os AC aprovados; não qualifica cofre, cadastro de credencial, persistência/reabertura nem posição durável.
- RED/GREEN pendentes: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/conexao.test.ts`; validar RED pelo comportamento no binding do registry, não pela ausência de import. No GREEN, acrescentar `tests/unit/agrelli/{capacidades,interfaces,registry}.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph}.test.ts`. Tipos/lint nos dois arquivos; D1 com `openchamber-heavy wait`/`claim`, Bubblewrap sem egress, `envDir: false`, ambiente vazio por allowlist, fontes em leitura, scratch/cache privados de 3.04. Nada de banco ou fonte persistida compartilhada.
- Entradas compartilhadas das integrações (23 caminhos; SHA-256 agregado `ee3399e69ac5d06cce44741acc69f2951d3b6478c5a89b7586ad12bb24275a4d`): `docs/agrelli/plataforma/INTEGRACOES.md`, `docs/agrelli/plataforma/PERMISSOES.md`, `lib/integrations/core/registry.ts`, `tests/unit/agrelli/registry.test.ts`, `lib/agenda/google/calendar-executor.ts`, `lib/agenda/google/sync-executor.ts`, `lib/agenda/google/transport.ts`, `lib/agenda/google/meet.ts`, `lib/agenda/google/evento.ts`, `lib/agenda/google/escrita.ts`, `lib/agenda/google/tempo.ts`, `lib/agenda/fuso.ts`, `lib/routing/eligibility.ts`, `lib/tempo/fusos.ts`, `lib/atendimento/fronteira.ts`, `lib/agenda/google/sync-model.ts`, `lib/agenda/google/sync-store.ts`, `tests/unit/agenda-google-escrita.test.ts`, `tests/unit/agenda-google-sync-worker.test.ts`, `lib/plataformas-de-anuncio/meta/insights.ts`, `lib/plataformas-de-anuncio/types.ts`, `lib/logger.ts`, `tests/unit/meta-ads-erros-da-graph.test.ts`. Entradas próprias de 3.04: `lib/integrations/core/capabilities.ts` e `tests/unit/agrelli/capacidades.test.ts`, agregado `b9a43a9d4fafded100b5257ee3ba85fbae339e1eed15d747410f66a3d7202893`. Pré-imagens das duas saídas ausentes no disco e no índice; referências legadas não são configuração nem autorização de uso.
- Review candidate identity and reviewer: pendentes; autor libera os dois caminhos, fixture, scratch/cache, e devolve provas e bytes à Lead. INTEGRACOES/PERMISSOES permanecem congelados para as duas frentes até liberação geral e eventual reconciliação por um único dono.

## Task 3.05: Transporte com orçamento por conta

- Depends on: 3.02
- Needs: 3.02 => adapter
Rule scenario: BR-HTTP => AC-HTTP-1
Rule scenario: BR-HTTP => AC-HTTP-2
Rule readiness: ready

- Outcome: Cliente de transporte reutilizável e injetado, prazo e corpo limitados, paginação com completude explícita, orçamento e espera por conta; repetição limitada a leituras seguras, sem reexecutar POST incerto.
- Owner/resolver: Autor único de 3.05 indicado pela Lead; registro, manifesto, eventual reconciliação e aceite D1 ficam com a Lead.
- Inputs: `adapter` aceito de 3.02 e ponte Calendar F3.01 como referência de injeção. Fixture própria com cliente injetado, contas A/B sintéticas, relógio e espera controláveis, respostas e cursores sintéticos; INTEGRACOES/PERMISSOES e BR-HTTP. Nenhuma saída de 3.04/4.01, nem código, docs ou testes em escrita de outra frente.
- Produces: http
- Write paths: lib/integrations/core/transport.ts, tests/unit/agrelli/http.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/integrations/core/contracts.ts, lib/integrations/core/registry.ts, lib/integrations/core/adapter.ts, lib/integrations/core/connections.ts, lib/persistence, lib/channels, docs/agrelli/plataforma/INTEGRACOES.md, docs/agrelli/plataforma/PERMISSOES.md, docs/agrelli/plataforma/DADOS.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: none
- Acceptance: AC-HTTP-1: leitura limitada temporariamente na conta A respeita o prazo anunciado e o orçamento total da conta/janela; a conta B progride no mesmo cliente injetado. Observar instantes e número de tentativas, prazo esgotado e ausência de contaminação. Corpo excedente nunca chega ao adapter/mapper; controle válido traduz pelo adapter aceito. Paginação termina com completude explícita; interrupção ou cursor não progressivo não confirma coleta completa. AC-HTTP-2: POST com resposta perdida retorna incerteza e tem uma única tentativa, sem reusar política de leitura, trocar conta ou chamar outro transporte.
- Stop: Suspender se não for possível limitar o corpo antes da tradução, isolar orçamento e espera por conta, distinguir leitura de efeito incerto, ou se a prova exigir persistência/cursor durável, pooling real, serviço ou mudança fora dos caminhos reservados.
- Resume: Reconfirmar versão, hashes, relógio e isolamento da fixture, provar ambos os AC e entregar evidência para revisão independente e aceite D1.
- Composição e limite: `transport.ts` recebe o mesmo cliente injetável para leituras/páginas/tentativas autorizadas; limites de corpo e prazo são do transporte, schema e tradução pertencem ao adapter. Manter cursor e orçamento em memória nesta prova, sem avançar além de lacuna nem criar política de posição durável de 3.07, recibos de 3.08/3.09, metas de serviço ou entrega. A injeção comprova reutilização do cliente, não conexão de rede, pooling real ou adoção de provedor.
- RED/GREEN pendentes: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/http.test.ts` para as asserções comportamentais. No GREEN, acrescentar `tests/unit/agrelli/{adapter,interfaces,registry}.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph}.test.ts`. Tipos/lint focais, D1 com `openchamber-heavy wait`/`claim`, sandbox sem rede, `envDir: false`, fontes/toolchain em leitura, relógio/cliente/orçamento, scratch e cache exclusivos de 3.05.
- Congelamento: 23 entradas de integração listadas em [3.04](#task-304-propriedade-da-credencial), sem ler nenhuma saída de 3.04; próprias `lib/integrations/core/adapter.ts` e `tests/unit/agrelli/adapter.test.ts`, agregado `b058311d20893f9a02893f20d693357c1d3ecb6b62d13af0c81cf3c9b383c63a`. Pré-imagens das duas saídas ausentes no disco e no índice. INTEGRACOES/PERMISSOES congelados até a liberação geral, depois eventual reconciliação por um dono.
- Review candidate identity and reviewer: pendentes; autor retorna provas/bytes e libera os dois caminhos e recursos, sem editar os controles da Lead.
- Entradas indiretas congeladas de 3.04 e 3.05: `lib/database.types.ts`, `lib/schemas/routing.ts`, `lib/webhooks/secrets.ts`, agregado `18e773f7b4e845b28a648f7ce12b40abeab02aae7351b92a3c23e558c8f7b11a`. São dependências estáticas das fontes de prova aceitas (inclusive imports só de tipos e referências sob mock), não autorização de usar segredos ou ativar o legado. A inspeção dos imports locais não encontrou leitura das saídas reservadas de 4.01.

### Entrega F3.05, R1 e R2

- **Inicial**, autor `ses_d86c566aaffezF1Jb5zkMMfpMe` / `msg_2794b2810001P3Mm0ZSfve7h2q`: RED válido saída 1, 17 falhas de asserção e um controle; uma tentativa anterior com stream mal fechado não foi usada como RED de bytes. RED adicional saída 1 em corpo inacessível após POST; GREEN devolveu `uncertain/invalid_body`. GREEN final **106/106** (19 focais + 87 regressões), tipos/lint 0. AC-HTTP-1: A espera e B progride no mesmo cliente; orçamento por organização/provedor/conta, bytes reais antes do adapter, prazo e prefixo sem falsa completude. Controles negativos de orçamento, tamanho, prazo e cursor falharam em cinco asserções. AC-HTTP-2: POST após perda de resposta tentou uma vez; bloqueio antes do despacho foi `not_sent`; forçar repetição no controle criou duas tentativas e falhou na contagem. Sem efeito externo ou recibo. JSON SHA-256 RED `40a675d4f4bdb9c3622e9ca814c2786663b12e20824fdb9092b52c2e9b2c7e13`, RED adicional `5b67214ed33ef1cf06c67b9362a0c7e4bd0aeeed255529e6e2235e84a50bbd65`, GREEN `a8845d588b3e001c3e45abb0dc0308dfa4b8bb4031b0b12b3f2ad092732bbceb`; controles AC1 `e727c59775404defaf1f094bcdd88e139324784380270e56dc3cc409df0afd24`, AC2 `cf39225f7ba79cd4befafc02dbd09c6534d1fd17af5f9cac1e7514aef438ddd9`. Agregado das duas saídas iniciais `38d5e96035a7538299abc4768cab6a19bb1af5e15c88030ef0261411447ea988`.
- **Revisão inicial**, `ses_d86b3aac4ffe6KyOpGuuScbMib` / `msg_2794eede4001CvMp6LG6gak3lW`: AC-HTTP-2 e ligação com adapter PASS no recorte; ADJUST integrado em AC-HTTP-1 por formatos válidos de `Retry-After` descartados e relógio civil usado para durações.
- **R1/5**, mesmo autor / `msg_27957d8d6001L9341oN4R7Hb8p`: RED saída 1, 13 falhas sobre a pré-imagem, 113 verdes; GREEN **126/126**, 106 identidades anteriores + 20, tipos/lint 0. Aceita segundos e IMF-fixdate, RFC 850 e asctime em UTC, valida data e ano abreviado em relação ao recebimento, converte data absoluta na chegada e usa monotônico para janela, atraso e prazo. `429`/`503` não retiveram a conta B; em Honolulu, asctime manteve UTC; saltos civis, janela, corte de coleta e isolamento por fornecedor foram contrastados. Contraprovas separadas de gramática legada, relógio civil, data inválida e chave sem fornecedor falharam como esperado (7, 5, 6 e 1 casos selecionados). JSON RED `2e0db642dbfc5ce4c9b92cdae79669972b07d1e3bcb0a059c76e9a4de9d9cb8f`, GREEN `7f960154237a73e15ba24b46f6cceb0123937bdb5017fe96751b040622fe0da0`. Agregado R1 das duas saídas `13632a11c9388651834ea52358925b4bff2e9b09f0d65aadd3b68608f01f9750`. Parecer `ses_d86a6f1c7ffehj3GigEvz71QC8` / `msg_2795cbb1700196fZga9lImG4f9`: AC2 e adapter PASS estático; ADJUST em AC1, qualidade e composição porque o despertar antecipado encerrava leitura com prazo e orçamento restantes.
- **R2/5**, mesmo autor / `msg_27967f0be001ZB2Gt0ha6Fu2Px`: RED saída 1 com três falhas sobre R1 e 127 acertos; GREEN **130/130**, mesmas 126 identidades + quatro, tipos/lint 0. A leitura usa pelo menos um tick para saldo submilissegundo quando o monotônico progride, reavalia limite concorrente e prazo antes de reservar, encerra sem nova espera se não houver progresso. Cobertura de novo limite dentro e fora do prazo; outra conta avança, uma tentativa excedente é recusada. POST incerto preservado. Contraprovas recolocaram retorno antecipado (três falhas) ou retiraram corte sem progresso (uma falha de contagem). JSON RED `93ae588ab3987c3624a03a6a74883cc798d9e945fcd479cf72306db15bae7e5b`, GREEN `0d25674418f3b07025a05de350e213a26858633ea0a81da09582a01734542bcf`, contraprovas `96f39ac1f36abcc0733373215a783c25254b4b1ead23aae8e518c47739e4ffe5` e `171668e50330fd192dd5b97e96db9306e526243c1f293f15c9e393aed7363beb`. Parecer independente `ses_d86970846ffekXWivALqiqYAzK` / `msg_2796c97da0016eXK0MyTTk7U5y`: PASS estático AC1/2, conformidade, qualidade e composição com F3.02 no recorte, sem novo ajuste; não é aceite D1.
- **Comandos observados** (autor, `openchamber-heavy wait`/`claim`): `TEST_LOAD_LOCAL_ENV=false /tool/bin/node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --pool threads --maxWorkers=1 --no-cache --reporter=verbose --reporter=json --outputFile.json=/scratch/results.json tests/unit/agrelli/{http,adapter,interfaces,registry}.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph}.test.ts`. Inicial usou `http.test.ts` focal no RED e controles (`-t 'corpo inacessível'`, `-t 'AC-HTTP-1'`, `-t 'perde a resposta após efeito sintético'`). R1 usou `TZ=Pacific/Honolulu` e contraprovas focais `-t 'R1 data (RFC 850|asctime|resolve)'`, `-t 'R1 relógio'`, `-t 'R1 data inválida'`, `-t 'R1 controle de fornecedor'`; R2 controles `-t 'R2 '` e `-t 'R2 encerra uma espera'`. `/tool/bin/node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /inputs/tsconfig.json --noEmit` (raiz, tipos Node, sem incremental, dois arquivos) e `/tool/bin/node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/integrations/core/transport.ts tests/unit/agrelli/http.test.ts`. Bubblewrap, somente loopback sem rotas, UID/GID 65534, fontes/toolchain em leitura e `envDir: false`, sem HOME, `.env*` ou sockets do host. Limites relatados: 2 CPUs, 3 GiB, 96 tarefas, swap/core zero, 256 MiB de scratch, 85 s CPU, 32 MiB/arquivo, 1.024 descritores e 120 s + 5 s; recursos liberados.
- **Identidade e docs:** nomes ordenados `caminho<TAB>nome completo<LF>`: 87 regressões `b6e1b7d1d40c3ac90e9888d387b0fae11d12abd7c1c225a422078a35b7ac26da`, 106 `790ec06e72995186d1295a8d07436028750e73989160029b96cd19698300ba7b`, 126 `637576a90eb5e46ebdb1ebfb18a76216be1ce5b988fba7f622ee2c9a9ffdc761`, quatro R2 `caab96b4ddd05249553b83a78f72f30c4dcbc0da11e2462649f43953e4f09ada`, 130 `d2c4aafaea7ca5fadc327c7c438b201371a4d2f48b39f255ab14d145ad06618e`. Saídas atuais conferidas: `transport.ts` `5276e68b0d88801ceb4cc74f4d650f18bf46469e8f96f13e4837d2ea5c15be29`; `http.test.ts` `b302fd247d2b9ba338e792a4884a5ff356542683eb6e660553e799c9d3ee5b21`; agregado `62d939e95c402595379dab52648bf39a96cc0250026cc5909d3bbd8c6ff07d39`. [Contrato do transporte](../../../docs/agrelli/plataforma/INTEGRACOES.md#transporte-com-orçamento-por-conta--f305) e [permissões](../../../docs/agrelli/plataforma/PERMISSOES.md#proteção-da-evidência) distinguem autoridade, limite e efeito. Nenhum pooling, provedor ou rota ativa, posição durável ou suíte geral qualificados.

- **Aceite técnico D1 pela Lead · 2026-12-15:** AC-HTTP-1/2 no [parecer conjunto](#ensaios-integrados-da-onda-parcial--279-e-283-casos). `http` R2 aceito para o recorte local sintético, reserva liberada e nenhuma confirmação de adoção, persistência ou efeito externo.

## Task 3.06: Admissão verificável de eventos

- Depends on: 3.04, 3.05, 1.04
- Needs: 3.04 => conexao
- Needs: 3.05 => http
- Needs: 1.04 => transacao
Rule scenario: BR-WEBHOOK => AC-WEBHOOK-1
Rule scenario: BR-WEBHOOK => AC-WEBHOOK-2
Rule readiness: ready

- Outcome: Admissão verificável de eventos: verificar bytes e origem, derivar organização, registrar evento e obrigação antes de confirmar.
- Owner/resolver: Equipe de integrações. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: conta de teste, receptor falso e chaves sintéticas de evento; docs/agrelli/plataforma/INTEGRACOES.md e specs/central-integracoes/spec.md.
- Produces: webhook
- Write paths: lib/integrations/events/ingress.ts, lib/persistence/migrations/integration-receipts.sql, tests/unit/agrelli/webhook.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl
- Acceptance: AC-WEBHOOK-1: devolver a referência de negócio anterior sem novo despacho; AC-WEBHOOK-2: rejeitar sem tocar a organização indicada.
- Stop: Caso o contrato não possa distinguir as condições de AC-WEBHOOK-1 e AC-WEBHOOK-2, ou falte conta de teste, receptor falso e chaves sintéticas de evento, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-WEBHOOK-1 de AC-WEBHOOK-2 na mesma versão antes de liberar webhook.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/webhook.test.ts`. Ainda não executado. Exercitar «uma entrega válida é repetida com novo identificador HTTP» e «o corpo aponta outra organização ou a origem é inválida». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/events/ingress.ts`, implementar e validar o contrato BR-WEBHOOK na fronteira indicada; capturar a quantidade de chamadas, corpo minimizado e posição durável antes e depois de replay.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/webhook.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-WEBHOOK e dos consumidores de webhook.

## Task 3.07: Sincronização retomável

- Depends on: 3.06
- Needs: 3.06 => webhook
Rule scenario: BR-CURSOR => AC-CURSOR-1
Rule scenario: BR-CURSOR => AC-CURSOR-2
Rule readiness: ready

- Outcome: Sincronização retomável: guardar posição por conta e recurso apenas até o prefixo completo admissível.
- Owner/resolver: Equipe de integrações. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: conta de teste, receptor falso e chaves sintéticas de evento; docs/agrelli/plataforma/INTEGRACOES.md e specs/central-integracoes/spec.md.
- Produces: cursor
- Write paths: lib/integrations/synchronization/cursor.ts, tests/unit/agrelli/cursor.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-CURSOR-1: recomeçar da posição confirmada sem reproduzir turnos históricos; AC-CURSOR-2: declarar coleta incompleta e preservar o ponto seguro.
- Stop: Caso o contrato não possa distinguir as condições de AC-CURSOR-1 e AC-CURSOR-2, ou falte conta de teste, receptor falso e chaves sintéticas de evento, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CURSOR-1 de AC-CURSOR-2 na mesma versão antes de liberar cursor.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/cursor.test.ts`. Ainda não executado. Exercitar «a última página foi gravada e o processo reinicia» e «um token de página se repete antes do término». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/synchronization/cursor.ts`, implementar e validar o contrato BR-CURSOR na fronteira indicada; capturar a quantidade de chamadas, corpo minimizado e posição durável antes e depois de replay.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/cursor.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CURSOR e dos consumidores de cursor.

## Task 3.08: Recibo por intenção e observação

- Depends on: 3.06, 1.07
- Needs: 3.06 => webhook
- Needs: 1.07 => reserva
Rule scenario: BR-RECIBO => AC-RECIBO-1
Rule scenario: BR-RECIBO => AC-RECIBO-2
Rule scenario: BR-RECIBO => AC-RECIBO-3
Rule readiness: ready

- Outcome: Recibo por intenção e observação: distinguir intenção, tentativa e confirmação do provedor com revisão e audiência imutáveis.
- Owner/resolver: Equipe de integrações. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: conta de teste, receptor falso e chaves sintéticas de evento; docs/agrelli/plataforma/INTEGRACOES.md e specs/central-integracoes/spec.md.
- Produces: recibo
- Write paths: lib/integrations/core/receipts.ts, lib/agent-engine/edge/crm/send-ledger.ts, tests/unit/agrelli/recibo.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-RECIBO-1: usar uma obrigação e o mesmo resultado conhecido; AC-RECIBO-2: registrar conflito e não publicar; AC-RECIBO-3: manter intenção distinta vinculada ao episódio atual sem reaproveitar recibo de outro atendimento.
- Stop: Caso o contrato não possa distinguir as condições de AC-RECIBO-1 e AC-RECIBO-2, ou falte conta de teste, receptor falso e chaves sintéticas de evento, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-RECIBO-1 de AC-RECIBO-2 na mesma versão antes de liberar recibo.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/recibo.test.ts`. Ainda não executado. Exercitar «a mesma intenção com o mesmo corpo é solicitada duas vezes» e «a mesma chave é apresentada para outro destino». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/core/receipts.ts`, implementar e validar o contrato BR-RECIBO na fronteira indicada; capturar a quantidade de chamadas, corpo minimizado e posição durável antes e depois de replay.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/recibo.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RECIBO e dos consumidores de recibo.

## Task 3.09: Resultado incerto e reconciliação

- Depends on: 3.08
- Needs: 3.08 => recibo
Rule scenario: BR-RECONCILIAR => AC-RECONCILIAR-1
Rule scenario: BR-RECONCILIAR => AC-RECONCILIAR-2
Rule readiness: ready

- Outcome: Resultado incerto e reconciliação: exigir evidência de efeito externo antes de repetir escrita duvidosa.
- Owner/resolver: Equipe de integrações. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: conta de teste, receptor falso e chaves sintéticas de evento; docs/agrelli/plataforma/INTEGRACOES.md e specs/central-integracoes/spec.md.
- Produces: reconciliar
- Write paths: lib/integrations/core/reconciliation.ts, tests/unit/agrelli/reconciliar.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-RECONCILIAR-1: concluir o recibo original sem novo POST; AC-RECONCILIAR-2: conservar pendência com responsável e bloquear repetição automática.
- Stop: Caso o contrato não possa distinguir as condições de AC-RECONCILIAR-1 e AC-RECONCILIAR-2, ou falte conta de teste, receptor falso e chaves sintéticas de evento, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-RECONCILIAR-1 de AC-RECONCILIAR-2 na mesma versão antes de liberar reconciliar.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/reconciliar.test.ts`. Ainda não executado. Exercitar «a consulta exata encontra a mensagem e visibilidade esperadas» e «a consulta retorna página parcial ou dois candidatos». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/core/reconciliation.ts`, implementar e validar o contrato BR-RECONCILIAR na fronteira indicada; capturar a quantidade de chamadas, corpo minimizado e posição durável antes e depois de replay.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/reconciliar.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RECONCILIAR e dos consumidores de reconciliar.

## Task 3.10: Diagnóstico por capacidade

- Depends on: 3.07, 3.09
- Needs: 3.07 => cursor
- Needs: 3.09 => reconciliar
Rule scenario: BR-SAUDE => AC-SAUDE-1
Rule scenario: BR-SAUDE => AC-SAUDE-2
Rule readiness: ready

- Outcome: Diagnóstico por capacidade: exibir último sucesso, idade da fila, latência e erro sanitizado por conexão e operação.
- Owner/resolver: Equipe de integrações. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: conta de teste, receptor falso e chaves sintéticas de evento; docs/agrelli/plataforma/INTEGRACOES.md e specs/central-integracoes/spec.md.
- Produces: saude
- Write paths: lib/integrations/core/health.ts, tests/unit/agrelli/saude.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-SAUDE-1: comprovar no mesmo recurso e notificar recuperação da leitura; AC-SAUDE-2: não declarar recuperação de envio por sucesso do health HTTP.
- Stop: Caso o contrato não possa distinguir as condições de AC-SAUDE-1 e AC-SAUDE-2, ou falte conta de teste, receptor falso e chaves sintéticas de evento, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SAUDE-1 de AC-SAUDE-2 na mesma versão antes de liberar saude.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/saude.test.ts`. Ainda não executado. Exercitar «a leitura volta a funcionar após incidente» e «a escrita segue sem prova». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/core/health.ts`, implementar e validar o contrato BR-SAUDE na fronteira indicada; capturar a quantidade de chamadas, corpo minimizado e posição durável antes e depois de replay.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/saude.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SAUDE e dos consumidores de saude.

## Task 3.11: Administração das conexões

- Depends on: 3.10, 2.04
- Needs: 3.10 => saude
- Needs: 2.04 => rbac
Rule scenario: BR-PAINEL => AC-PAINEL-1
Rule scenario: BR-PAINEL => AC-PAINEL-2
Rule readiness: ready

- Outcome: Administração das conexões: separar configuração, autenticação, teste, atividade e suspensão na interface com revisão auditável.
- Owner/resolver: Equipe de integrações. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: conta de teste, receptor falso e chaves sintéticas de evento; docs/agrelli/plataforma/INTEGRACOES.md e specs/central-integracoes/spec.md.
- Produces: painel
- Write paths: app/app/integrations/page.tsx, components/integrations/ConnectionPanel.tsx, lib/navigation/registry.ts, app/api/v1/integrations/route.ts, tests/unit/agrelli/painel.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: ui:piloto
- Acceptance: AC-PAINEL-1: exibir revisão, autor e veto para trabalho pendente; AC-PAINEL-2: não alterar estado nem mostrar token.
- Stop: Caso o contrato não possa distinguir as condições de AC-PAINEL-1 e AC-PAINEL-2, ou falte conta de teste, receptor falso e chaves sintéticas de evento, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PAINEL-1 de AC-PAINEL-2 na mesma versão antes de liberar painel.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/painel.test.ts`. Ainda não executado. Exercitar «gestor suspende envio com permissão vigente» e «usuário sem concessão tenta o mesmo comando por requisição direta». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `app/app/integrations/page.tsx`, implementar e validar o contrato BR-PAINEL na fronteira indicada; capturar a quantidade de chamadas, corpo minimizado e posição durável antes e depois de replay.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/painel.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PAINEL e dos consumidores de painel.

## Task 4.01: Vocabulário multicanal

- Depends on: 0.06, 1.05, 1.07
- Needs: 0.06 => interfaces
- Needs: 1.05 => migrador
- Needs: 1.07 => reserva
Rule scenario: BR-CANAIS => AC-CANAIS-1
Rule scenario: BR-CANAIS => AC-CANAIS-2
Rule readiness: ready

- Outcome: Separar canal e intermediário no schema PGlite v3 e no contrato de destino, com projeção de apresentação consumida após releitura sintética. Preservar o seam dos adaptadores legados.
- Owner/resolver: Autor único de 4.01 indicado pela Lead detém volume descartável e DDL de destino; divergência funcional, integração e aceite D1 ficam com a Lead.
- Inputs: `interfaces` de 0.06, `migrador` de 1.05 e `reserva` de 1.07 requalificada. A nova dependência explícita de 1.07 vincula `loadLeaseMigration` e a definição v2 de produto; ambas as versões existentes ficam congeladas na composição. ADR-PGLITE, SDD, TESTES, seção de grãos de DADOS e BR-CANAIS; fixtures com duas organizações, contas com IDs externos iguais, três audiências e conversas sintéticas. Matriz e tipos de canal legados para regressão; baseline como referência da origem, não entrada do migrador. Nenhum insumo de 3.04/3.05.
- Produces: canais
- Write paths: lib/channels/types.ts, lib/channels/capabilities.ts, lib/persistence/channel-migration.ts, lib/persistence/migrations/channels.sql, tests/unit/agrelli/canais.test.ts, docs/agrelli/plataforma/DADOS.md
- Exclusions: AGENTS.md, supabase/baseline.sql, supabase/migrations, lib/database.types.ts, lib/channels/index.ts, lib/integrations, lib/persistence/migrate.ts, lib/persistence/leases.ts, lib/persistence/migrations/initial.sql, lib/persistence/migrations/leases.sql, lib/persistence/adapters/pglite.ts, workers/data-service.ts, app, components, hooks, docs/agrelli/plataforma/SDD.md, docs/agrelli/plataforma/TESTES.md, docs/agrelli/plataforma/INTEGRACOES.md, docs/agrelli/plataforma/PERMISSOES.md, openspec/changes/consolidar-plataforma-agrelli/plan.md, openspec/changes/consolidar-plataforma-agrelli/tasks.md, openspec/changes/consolidar-plataforma-agrelli/candidate-manifest.json
- Shared resources: persistencia:ddl, pglite:fixture
- Acceptance: AC-CANAIS-1: registros relidos do PGlite distinguem Instagram e WhatsApp mesmo para o mesmo intermediário; a projeção consumida rotula ambos pelo canal, promove zero rota ou envio e não depende de telefone. AC-CANAIS-2: desconhecido, ausente ou futuro não vira WhatsApp nem revela valor bruto ou seleciona transporte; controle WhatsApp explícito conserva seu rótulo, e a matriz legada mantém seus resultados. Isolar contas e organizações com identificadores coincidentes. Nenhum cenário exige Inbox conectada; a apresentação demonstrada é a projeção consumida no ensaio após releitura. Separar execução de prova de navegador se futuramente houver uma tela efetivamente ligada.
- Stop: Suspender se a versão de produto não puder ser composta com v1/v2 intactas, faltar exclusividade de DDL/volume, ou se provar a distinção exigir alterar origem, relaxar vínculo existente, ativar canal ou incluir consumidor UI/API fora da reserva. Devolver qualquer lacuna material à Lead; não inferir Inbox ou novo vocabulário canônico global.
- Resume: Revalidar hashes, reservas e pré-imagens; provar AC1/2 e compatibilidade da matriz no mesmo sucessor. Autor devolve prova e bytes, libera volume e DDL; revisão independente e aceite da Lead antecedem a liberação de `canais`.
- Composição: `types.ts` e `capabilities.ts` ganham contrato e projeção de apresentação aditivos de destino. Manter `ChannelProvider`, `ProviderDeMensagem`, `ChannelAdapter`, `capabilitiesOf` e defaults restritos ao legado, sem usar essas decisões para normalizar o canal de destino. Duas dimensões independentes na gravação/releitura PGlite, com relações e consultas escopadas por conta/organização; sem copiar schema Supabase ou acionar envio. Reservar só [Mudanças de grão que exigem ensaio](../../../docs/agrelli/plataforma/DADOS.md#mudanças-de-grão-que-exigem-ensaio) em DADOS.md para reconciliar destino, prova e limite; preservar a descrição da origem e a fronteira de 4.02.
- Sucessora de produto: `lib/persistence/channel-migration.ts` carrega `channels.sql` como definição confiável v3 para o chamador da manutenção, com pré/pós-condições e digest fixo SHA-256 de `JSON.stringify([sql, precondition, postcondition])` em UTF-8. Encadear v1→v2 (`loadLeaseMigration`)→v3 explicitamente no ensaio; não alterar ou autodetectar as versões aceitas, não aplicar histórico legado nem promoção no caminho de abertura. Provar instalação independente, atualização v2→v3 sem perder estado e recibo v2, reaplicação única, reabertura e recusas de histórico e condições com marcador, dados e efeitos preservados. Usar catálogo/volume de produto sintético separados das fixtures de versão do migrador.
- RED/GREEN pendentes: ensaio `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/canais.test.ts`, RED por distinção da persistência/projeção, não erro de importação. GREEN inclui `tests/unit/channel-capability-matrix.test.ts`, `tests/unit/agrelli/{reserva,migrador,transacao,proprietario,schema,extensoes,interfaces}.test.ts` e `tests/unit/agrelli/persistence/porta-dados.test.ts`. Tipos/lint focais incluindo matriz; `lint:channels` de escopo amplo lê arquivos de outras frentes e só integra a validação conjunta depois da liberação e congelamento dos escritores, com ambiente isolado. D1 sob `openchamber-heavy wait`/`claim`, `envDir: false`, ambiente por allowlist, fontes em leitura, sem rede, scratch/cache e volumes exclusivos da frente. Sem suíte geral insegura nem teste de browser para projeção não ligada.
- Entradas e pré-imagens (36 caminhos; SHA-256 agregado `563aef3c5a2bd679aa8400218d4ad82fb24e26387cb93d8edfff034ed64a8542`): `docs/agrelli/plataforma/DADOS.md`, `docs/agrelli/plataforma/ADR-PGLITE.md`, `docs/agrelli/plataforma/SDD.md`, `docs/agrelli/plataforma/TESTES.md`, `docs/agent-references/data-modeling.md`, `docs/doctrine/restricao-de-canal.md`, `supabase/baseline.sql`, `lib/channels/types.ts`, `lib/channels/capabilities.ts`, `lib/schemas/index.ts`, `lib/messaging/media/types.ts`, `lib/waha/media-send.ts`, `tests/unit/channel-capability-matrix.test.ts`, `lib/persistence/adapters/pglite.ts`, `lib/persistence/adapters/pglite-inspection.ts`, `lib/persistence/owner.ts`, `lib/persistence/config.ts`, `lib/persistence/contracts/database.ts`, `lib/persistence/contracts/errors.ts`, `lib/persistence/select.ts`, `lib/persistence/compatibility.ts`, `lib/persistence/transaction.ts`, `lib/persistence/migrate.ts`, `lib/persistence/migrations/initial.sql`, `lib/persistence/extensions.ts`, `lib/persistence/volume-attestation.ts`, `lib/persistence/leases.ts`, `lib/persistence/migrations/leases.sql`, `workers/data-service.ts`, `tests/unit/agrelli/reserva.test.ts`, `tests/unit/agrelli/migrador.test.ts`, `tests/unit/agrelli/transacao.test.ts`, `tests/unit/agrelli/proprietario.test.ts`, `tests/unit/agrelli/schema.test.ts`, `tests/unit/agrelli/extensoes.test.ts`, `tests/unit/agrelli/persistence/porta-dados.test.ts`. As três adições estavam ausentes; pré-imagens das saídas existentes: `types.ts` `8810664c92107727081aee0bb7550232506049495c8bcfc7b947a3177d8cc8a4`, `capabilities.ts` `b661b91b801bc7df2ff734ce3025255a4d5e69dbd8a5dcf79064e8d79f49730f`, `DADOS.md` `617042634b5831e49ad495133f3029941a3583f9012aa07a91ab9285b80f0224`.
- Review candidate identity and reviewer: pendentes; autor não edita os controles compartilhados nem libera dependentes.
- Grupo de verificação incluindo `lint:channels`: os 36 caminhos de 4.01 registrados acima mais `scripts/lint-channels.ts` e `scripts/lint-channels.pattern.ts`, 38 caminhos, agregado `a5ad323fb2e24e4d411ffde3494e498612f36a39909698c2e3bd24cdf0562dec`. O comando amplo usa o candidato integrado, com escritores já liberados; não se usa seu escopo de leitura como autorização para ler saídas ainda em edição durante as provas focais.
- Entradas indiretas da matriz, tipagem e regressões (29 caminhos; agregado `d91765109bf2f78e66c66d85882c394d64d36c51cf451ea640ead9a7acfcfa0d`): `lib/api/errors.ts`, `lib/api/types.ts`, `lib/api/wrappers.ts`, `lib/auth/politica-mfa.ts`, `lib/auth/server.ts`, `lib/auth/types.ts`, `lib/env.ts`, `lib/i18n/idiomas.ts`, `lib/impersonate/support.ts`, `lib/inbox/comando-da-conversa.ts`, `lib/logger.ts`, `lib/navigation/catalogo.ts`, `lib/navigation/interface.ts`, `lib/persistence/client/transport.ts`, `lib/persistence/service/dispatcher.ts`, `lib/schemas/_validate.ts`, `lib/schemas/contacts.ts`, `lib/schemas/health.ts`, `lib/schemas/leads.ts`, `lib/schemas/messaging.ts`, `lib/schemas/onboarding.ts`, `lib/schemas/routing.ts`, `lib/schemas/team.ts`, `lib/schemas/webhooks.ts`, `lib/supabase/admin-client.ts`, `lib/supabase/admin.ts`, `lib/supabase/cookie-secure.ts`, `lib/supabase/server.ts`, `lib/tempo/fusos.ts`. Fecho estático de imports locais, inclusive tipos herdados; não requer carregar `.env*`, conectar Supabase ou executar funções da origem. Não toca saídas de 3.04/3.05.

### Entrega F4.01 e R1

- **Inicial**, autor `ses_d875914d2ffeSCr7wvlXyu4zRV` / `msg_279467a09001G4MAD7TKexhJE9`: RED saída 1, 2 falhas comportamentais com volume v2 sem relação de destino e projeção ausente; sem falha de importação. GREEN focal 5/5 e **128/128** em dez arquivos, 123 regressões, tipos/lint 0. AC-CANAIS-1: releitura do PGlite pelo binding sintético mantém Instagram e WhatsApp no mesmo intermediário sem telefone, com IDs externos separados por organização, intermediário e conta. AC-CANAIS-2: ausente/vazio/desconhecido vira `unknown` e rótulo neutro, sem valor bruto, rota ou envio; WhatsApp explícito preservado. O SQL exige canal explícito, sem padrão WhatsApp. Controles que forçaram troca do Instagram e fallback WhatsApp falharam, um caso cada. Instalação, atualização v2 povoada, reaplicação e reabertura preservaram fila/efeito/recibo e rejeitaram histórico/condições inválidos sem avanço. SHA-256 dos logs: RED `161b4197dbec3d9adc6dd91354aa324b392d9867e9dac172708f5afe730ebd5c`, GREEN `2cd1878be33ef1a7b9b8f22224ce0d945b59e42bd5fb87ecea296cd4f1367fb4`, controles `6ff55efa6d96b271e662349c850c0fba840490871390d4699103ac39092c005c` e `8d22126ec7daf0a80f433f1bd9e5f9da05611e65b157faab0513fab0d83d535f`. Parecer `[identificador privado omitido]` / `msg_2794a8328001h43LP2p6QjdhdR`: AC1/2 PASS no catálogo entregue, **ADJUST integrado** porque a pós-condição não verificava o predicado do `CHECK`.
- **R1/5**, mesmo autor / `msg_279539cc9001qPpNoF3p05ZuUC`: RED saída 1, três falhas comportamentais: `CHECK` homônimo validado, mas com enumeração ampliada, incompleta ou sobre `intermediary`, foi aceito na pré-imagem. GREEN focal **8/8**: os mesmos três contrastes foram negados especificamente pela pós-condição da v3; reabertura manteve marcador v2 sem tabela v3 e preservou histórico, reserva, recibo, efeito e fila. GREEN integrado **131/131**, mesmas 128 identidades + três, controles de AC1/2 ainda discriminantes e tipos/lint 0. A pós-condição confere coluna `channel`, `NOT NULL` sem default e a expressão canônica completa para `instagram`, `whatsapp`, `unknown`. SQL da v3 e v1/v2 intactos. Parecer independente `[identificador privado omitido]` / `msg_27956c92f001kXIH0RkgdNZqc8`: PASS da fatia em AC1/2, conformidade, qualidade e isolamento sintético; o achado da pós-condição foi resolvido, sem novo ajuste nem aceite da Lead.
- **Comandos do autor** via `openchamber-heavy wait`/`claim`: `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/canais.test.ts`; R1 RED `-t 'R1: recusa CHECK'`, controles `-t 'AC-CANAIS-1'` e `-t 'a projeção de destino distingue canal ausente'`. Nos GREEN integrados acrescentou `tests/unit/channel-capability-matrix.test.ts tests/unit/agrelli/{reserva,migrador,transacao,proprietario,schema,extensoes,interfaces}.test.ts tests/unit/agrelli/persistence/porta-dados.test.ts`. `node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /repo/tsconfig.canais.json --noEmit` (raiz, tipos Node, sem incremental) e `node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/channels/{types,capabilities}.ts lib/persistence/channel-migration.ts tests/unit/agrelli/canais.test.ts tests/unit/channel-capability-matrix.test.ts`. Sandbox Bubblewrap sem rotas, uid/gid 65534, allowlist, `envDir: false`, fontes/toolchain em leitura, sem HOME ou sockets do host; 2 CPUs, 3 GiB, swap/core zero, 96 tarefas, tmpfs privado 1 GiB, 300 s CPU, 128 MiB/arquivo, 1.024 descritores e 360 s + 5 s. Sem mudanças na origem, rota, Inbox ou autorização real; scratch, DDL e fixture liberados.
- **Identidades:** no ensaio inicial, 123 regressões `4c5ae5b5ccd03a1d8916ad46b92c908f4df476dd90804d173c5e3a0f03bcf831` e cinco focais `3c84c6319dde16602660331203b64b0fae8fda501eeb4d0b613eecc0d1483c15`; 128 preservados em R1 `47d6ed67db820c512a9d0f9b9e11c1f77d10fbe0a518680664d05524942a14e8` (para este último, operador reproduziu `caminho<NUL>suíte > caso<LF>` quando há suíte). Logs R1 RED `b42ccb25a8c850978c4f2744a3b48f981c3865294ceac24ce42960482698e341`, GREEN focal `0ed3b31e4a91006e9d34b15eb12af9ca5fde2041c27a0c06b901e9e00d0a8125`, GREEN integrado `f6017dc034ff1b60d2a85433f536302403463d535f1df2918c92f14ace31a1d1`, todos SHA-256 reportados.
- **Seis saídas reconfirmadas:** `lib/channels/types.ts` `29890b901efef0e303e73c4d8ba54e18ed58cbb80b155c99eba5203740a87a97`; `lib/channels/capabilities.ts` `1153e46c1f005047bb9089def17b62ea91ac653b8553757dbeb275da8665d8da`; `lib/persistence/migrations/channels.sql` `511d5b24a4f2a552b8a4ae100472aaa7a0cdacb8d8600f9e75b842821a57162e`; [DADOS.md](../../../docs/agrelli/plataforma/DADOS.md#mudanças-de-grão-que-exigem-ensaio) `628d2443df37c85d6b24bcf8de2eac4bd2ff4f0865a32d5ef4855a9f9dc39ccc`. Só dois deltas em R1: `lib/persistence/channel-migration.ts` `af43d97c0ce2e21ed7cf94325f95561efa942ce465c3ab825fff9203ed144893` → `1ff97e7dcc6caf661c7da5524460feeea4e44f8a842cafa885a3da0fe5c6ba11`; `tests/unit/agrelli/canais.test.ts` `67194fa53825ea856e48a0b59bb2a218f8858d6dc5edeedb481a031f794e287b` → `87aead1a0fd2dcec0e825349935d04a0804e60eccb811f52a5b4ea6c6f85bfae`. Digest composto da v3 `55eed8dc6c6cfbe4d23bf5163dc6559f093527036a5e09b51194bf783297b033` → `c8fe6f3502d3dfb17048ce704cf3a63de8f7c486a5598dc0e2af8d55d4ee2679`. Agregado das seis saídas `bd3bf16d93fbc2cd5b925eca6f618e6527643295d736e3ccae47f2f92897fccf`. DADOS preservado e conferido como contrato de projeção após releitura, sem Inbox, entrega, migração de origem ou avanço de 4.02.

### Ensaios integrados da onda parcial — 279 e 283 casos

Operador `ses_d873c69aeffekG5BA8aKSlfrkZ`: `msg_27961f9f3001ZrBFPF4kXfDmeH` registrou **279/279** no candidato `12687b9988d873e81f1dc117fb6bbdf48e3dd37bec963f61ab047cbab839dea8` (F3.05 R1 + F4.01 R1), preservando os 227 nomes e resultados anteriores. `[identificador privado omitido]` registrou **283/283** no candidato executado `ae78d910c4618f020d8156918c6aa05883cf363a8ee91e21ac0c905042c090bb` (F3.05 R2 + F4.01 R1), preservando os 279 nomes e resultados e acrescentando quatro HTTP R2. Em cada execução, 18 arquivos em dois processos: 240 casos nos 17 arquivos com UTC efetivo e 39 → 43 no arquivo HTTP com `TZ=Pacific/Honolulu` (UTC−10). F4.01 manteve 8/8 e a matriz legada 5/5. O operador conferiu nomes F3.05 em TAB e F4.01 R1 em NUL com nome completo; serializações distintas não equivalem a hashes iguais.

```bash
v=(node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --maxWorkers=1 --no-cache --reporter=verbose --reporter=json)
TEST_LOAD_LOCAL_ENV=false timeout -k 5s 480s "${v[@]}" --outputFile.json=/scratch/suite.json tests/unit/agrelli/{reserva,transacao,migrador,proprietario,schema,extensoes,interfaces,registry,adapter,capacidades,canais}.test.ts tests/unit/agrelli/persistence/{porta-dados,transporte-dados}.test.ts tests/unit/{agenda-google-escrita,agenda-google-sync-worker,meta-ads-erros-da-graph,channel-capability-matrix}.test.ts
TEST_LOAD_LOCAL_ENV=false TZ=Pacific/Honolulu timeout -k 5s 120s "${v[@]}" --pool threads --outputFile.json=/scratch/http.json tests/unit/agrelli/http.test.ts
timeout -k 5s 90s node --v8-pool-size=2 node_modules/typescript/bin/tsc --project /scratch/tsconfig.json --noEmit
timeout -k 5s 75s node --v8-pool-size=2 node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 lib/integrations/core/transport.ts tests/unit/agrelli/http.test.ts lib/channels/{types,capabilities}.ts lib/persistence/channel-migration.ts tests/unit/agrelli/canais.test.ts tests/unit/channel-capability-matrix.test.ts
timeout -k 5s 60s node --v8-pool-size=2 node_modules/tsx/dist/cli.mjs scripts/lint-channels.ts
```

Recibos informam códigos **0** nos testes, cotejo, tipos/lint focais e `lint:channels`. O gate original de canais cobriu **1.993 caminhos** nas montagens autorizadas (825 app, 932 lib, 218 components, 18 workers, 84 exclusões canônicas; 62 de dívida conhecida e nenhum novo). F3.04 ficou fora das montagens e checks e não integra a prova. SHA-256 dos caminhos do gate `09beedcd7236f8c709a2f26c2d1a21c9f556c083878529d98f32b794a7e8884a`, mesmo log `18893b3396d01c1366daf9b8c56b87c50273551be400e466078dc31a6d78b88e`. Tipos estenderam a raiz sem incremental; aviso conhecido do loader e `pages/` ausente no lint focal. Execuções admitidas pelo `openchamber-heavy`, sandboxes Bubblewrap sem rotas externas, UID/GID 65534, fontes/toolchain em leitura, `envDir: false`, allowlist sem HOME, credenciais ou sockets do host; tmpfs 1 GiB, 2 CPUs, 3 GiB, 96 tarefas, 310 s de CPU/processo, 512 MiB/arquivo, 1.024 descritores, swap/core zero. Operador confirmou encerramento e recursos liberados.

SHA-256 relatados, sem releitura de logs brutos nesta reconciliação: 279 nomes/resultados `4c7a1e0fda6e236a1e0a24e330d3f0c3c4888978c01177011a9439d6eda85c19` / `ebf3124f98349e58cc88f18054f4ea6dcbf125549775da98c1727f95650dfdc5`; 283 nomes/resultados `8272865409abc62506965bed4b8c8eb12cb8c1457495fbe4428f7d3a232ae053` / `158b603d48ba965c4b30f9b4c471ccf32882d6c857bb915a367d39b8ecea2460`. JSON de 240/HTTP no primeiro `1be0d50a2e9902a3b7db0c76ed284c77448534e25eeff618755cf9e3e8563f04` / `5c5c8466eb85e29ac0cf5d7487fdb272c843f454765e6c911c0b07b5d15fce14`; no segundo `da64503879842d07a3e724ca40680e9cbe71921197a2bc5ab3042a1df951264e` / `9c998852d55a942d3f60384afa97eb7e184d17e1e3f779b19db3f95609ce4ea4`. As oito saídas conferidas têm agregado `e76367c1ba802e946f6e0fa8a8bb14bb47e53eb04daae00fa6db38087e4de60d`. As execuções qualificam o recorte local sintético; não são revisão integrada independente, aceite, prova de adoção, efeito externo ou suíte geral.

**Aceite técnico D1 da Lead · 2026-12-15:** `3.05` R2 (AC-HTTP-1/2) e `4.01` R1 (AC-CANAIS-1/2) no pacote `0b98f56b27f885c275dc27e3e4b6a3c0ca1adc00373ede157512468781c56d36`, manifesto `c2c5d978260c702b1ad00ed1896ff47ee9bbec8cbc2a306877a3f2827fd4f809`. Parecer independente conjunto `ses_d868a69e1ffeiw97J0RlQVrf5L` / `msg_279789317001VsHekKerSUG06O`: PASS nos quatro AC, em qualidade, isolamento e composição. Execução `ae78d910c4618f020d8156918c6aa05883cf363a8ee91e21ac0c905042c090bb`: 283/283 em 18 arquivos, 279 resultados preservados, tipos/lint focais em saída 0 e `lint:channels` em 1.993 caminhos sem nova dívida. `canais` aceito com v3 de produto, digest composto `c8fe6f3502d3dfb17048ce704cf3a63de8f7c486a5598dc0e2af8d55d4ee2679`; reservas liberadas. Prova sintética em recorte parcial, sem F3.04, adoção na Inbox, suíte geral ou fechamento global.

## Task 4.02: Vínculo de rota efetiva

- Depends on: 4.01, 3.04
- Needs: 4.01 => canais
- Needs: 3.04 => conexao
Rule scenario: BR-CONTAS => AC-CONTAS-1
Rule scenario: BR-CONTAS => AC-CONTAS-2
Rule readiness: ready

- Outcome: Vínculo de rota efetiva: resolver organização, instalação, conta, inbox e canal sem depender de número padrão.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: contas
- Write paths: lib/channels/session-ref.ts, lib/channels/index.ts, tests/unit/agrelli/contas.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-CONTAS-1: endereçar apenas a conexão vinculada ao evento B; AC-CONTAS-2: bloquear sem desviar para a conta A.
- Stop: Caso o contrato não possa distinguir as condições de AC-CONTAS-1 e AC-CONTAS-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CONTAS-1 de AC-CONTAS-2 na mesma versão antes de liberar contas.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/contas.test.ts`. Ainda não executado. Exercitar «a conta B usa o mesmo ID externo de conversa da A» e «a conexão B está arquivada». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/channels/session-ref.ts`, implementar e validar o contrato BR-CONTAS na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/contas.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CONTAS e dos consumidores de contas.

## Task 4.03: Interlocutor sem cadastro

- Depends on: 4.02
- Needs: 4.02 => contas
Rule scenario: BR-IDENTIDADES => AC-IDENTIDADES-1
Rule scenario: BR-IDENTIDADES => AC-IDENTIDADES-2
Rule scenario: BR-IDENTIDADES => AC-IDENTIDADES-3
Rule readiness: ready

- Outcome: Interlocutor sem cadastro: separar identidade de canal, pessoa conciliada e oportunidade comercial.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: identidades
- Write paths: lib/atendimento/identities.ts, lib/persistence/migrations/identities.sql, tests/unit/agrelli/identidades.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl
- Acceptance: AC-IDENTIDADES-1: criar apenas o vínculo de conversa permitido, sem exigir oferta ou lead; AC-IDENTIDADES-2: não fundir nem revelar histórico alheio; AC-IDENTIDADES-3: encerrar vigência anterior e exigir nova prova antes de reunir o histórico.
- Stop: Caso o contrato não possa distinguir as condições de AC-IDENTIDADES-1 e AC-IDENTIDADES-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-IDENTIDADES-1 de AC-IDENTIDADES-2 na mesma versão antes de liberar identidades.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/identidades.test.ts`. Ainda não executado. Exercitar «chega primeira dúvida no direct sem telefone» e «dois cadastros compartilham nome ou telefone». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/identities.ts`, implementar e validar o contrato BR-IDENTIDADES na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/identidades.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-IDENTIDADES e dos consumidores de identidades.

## Task 4.04: Histórico de threads e vigência

- Depends on: 4.03
- Needs: 4.03 => identidades
Rule scenario: BR-THREADS => AC-THREADS-1
Rule scenario: BR-THREADS => AC-THREADS-2
Rule readiness: ready

- Outcome: Histórico de threads e vigência: manter relação versionada entre conversa lógica e threads remotas.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: threads
- Write paths: lib/atendimento/thread-links.ts, lib/persistence/migrations/threads.sql, tests/unit/agrelli/threads.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl
- Acceptance: AC-THREADS-1: preservar histórico e definir a rota vigente, sem apagar a anterior; AC-THREADS-2: isolar o evento e não reutilizar a sessão.
- Stop: Caso o contrato não possa distinguir as condições de AC-THREADS-1 e AC-THREADS-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-THREADS-1 de AC-THREADS-2 na mesma versão antes de liberar threads.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/threads.test.ts`. Ainda não executado. Exercitar «provedor substitui thread com vínculo forte verificado» e «a thread muda e a conta receptora não confere». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/thread-links.ts`, implementar e validar o contrato BR-THREADS na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/threads.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-THREADS e dos consumidores de threads.

## Task 4.05: Mensagens, revisões e anexos

- Depends on: 4.04, 2.06
- Needs: 4.04 => threads
- Needs: 2.06 => objetos
Rule scenario: BR-MIDIA => AC-MIDIA-1
Rule scenario: BR-MIDIA => AC-MIDIA-2
Rule readiness: ready

- Outcome: Mensagens, revisões e anexos: preservar direção, autoria, revisão, audiência e referência privada de mídia.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: midia
- Write paths: lib/channels/message-record.ts, workers/media-persist-worker.ts, tests/unit/agrelli/midia.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-MIDIA-1: aguardar ou sinalizar limitação sem inventar o conteúdo; AC-MIDIA-2: invalidar acesso e derivados sem ressuscitar conteúdo por replay.
- Stop: Caso o contrato não possa distinguir as condições de AC-MIDIA-1 e AC-MIDIA-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-MIDIA-1 de AC-MIDIA-2 na mesma versão antes de liberar midia.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/midia.test.ts`. Ainda não executado. Exercitar «o áudio tem derivação pendente» e «a revisão redigida torna o anexo inelegível». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/channels/message-record.ts`, implementar e validar o contrato BR-MIDIA na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/midia.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MIDIA e dos consumidores de midia.

## Task 4.06: Isolamento das audiências

- Depends on: 4.04, 2.04
- Needs: 4.04 => threads
- Needs: 2.04 => rbac
Rule scenario: BR-AUDIENCIA => AC-AUDIENCIA-1
Rule scenario: BR-AUDIENCIA => AC-AUDIENCIA-2
Rule readiness: ready

- Outcome: Isolamento das audiências: distinguir DM, nota de lead, comentário privado, pedido à equipe e rascunho revisável em todas as projeções.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: audiencia
- Write paths: lib/atendimento/audience.ts, components/inbox/ChatThread.tsx, lib/persistence/migrations/audiences.sql, tests/unit/agrelli/audiencia.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl, ui:piloto
- Acceptance: AC-AUDIENCIA-1: disponibilizar somente a participantes autorizados; AC-AUDIENCIA-2: mantê-la pública sem chamar o copiloto ou exibir nota.
- Stop: Caso o contrato não possa distinguir as condições de AC-AUDIENCIA-1 e AC-AUDIENCIA-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-AUDIENCIA-1 de AC-AUDIENCIA-2 na mesma versão antes de liberar audiencia.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/audiencia.test.ts`. Ainda não executado. Exercitar «a nota privada possui autor e audiência válidos» e «uma mensagem pública contém o mesmo texto e prefixo». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/audience.ts`, implementar e validar o contrato BR-AUDIENCIA na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/audiencia.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-AUDIENCIA e dos consumidores de audiencia.

## Task 4.07: Agrupamento por conversa

- Depends on: 4.04, 1.07
- Needs: 4.04 => threads
- Needs: 1.07 => reserva
Rule scenario: BR-RAJADA => AC-RAJADA-1
Rule scenario: BR-RAJADA => AC-RAJADA-2
Rule readiness: ready

- Outcome: Agrupamento por conversa: agrupar apenas mensagens elegíveis do mesmo episódio, canal, conexão, conversa e audiência.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: rajada
- Write paths: lib/agent-engine/edge/crm/drain.ts, tests/unit/agrelli/rajada.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-RAJADA-1: admitir ambas e gerar um turno que cobre os dois IDs; AC-RAJADA-2: manter dois trabalhos e responder na rota correspondente.
- Stop: Caso o contrato não possa distinguir as condições de AC-RAJADA-1 e AC-RAJADA-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-RAJADA-1 de AC-RAJADA-2 na mesma versão antes de liberar rajada.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rajada.test.ts`. Ainda não executado. Exercitar «duas mensagens da mesma conversa entram na janela de espera» e «o mesmo contato usa SMS durante a rajada de Instagram». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/edge/crm/drain.ts`, implementar e validar o contrato BR-RAJADA na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rajada.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RAJADA e dos consumidores de rajada.

## Task 4.08: Fronteira e responsabilidade da demanda

- Depends on: 1.05, 4.06, 4.07, 12.16
- Needs: 1.05 => migrador
- Needs: 4.06 => audiencia
- Needs: 4.07 => rajada
- Needs: 12.16 => base-dev
Rule scenario: BR-DEMANDA => AC-DEMANDA-1
Rule scenario: BR-DEMANDA => AC-DEMANDA-2
Rule readiness: ready

- Outcome: Fronteira e responsabilidade da demanda: permitir vínculo N:N de demandas e conversas com dono, próximo passo, histórico e desfecho.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; `migrador` e prefixo nativo para a prova descartável, partindo do catálogo aceito em `base-dev` e incluindo os sucessores aceitos efetivamente consumidos de sua cadeia de Atendimento. Congelar as versões e os digests antes de reservar o próximo número; o catálogo de F12.16 não contém o schema de D. [DADOS](../../../docs/agrelli/plataforma/DADOS.md) e [BR-DEMANDA](specs/atendimento-omnichannel/spec.md#requirement-fronteira-e-responsabilidade-da-demanda). A fonte SQL legada é referência, não catálogo de instalação nem entrada de dados. F2.12 e F4.11 não são insumos deste resultado.
- Produces: demanda
- Write paths: lib/atendimento/fronteira.ts, lib/atendimento/demandas.ts, lib/persistence/migrations/demandas.sql, lib/persistence/demanda-migration.ts, tests/unit/agrelli/demanda.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/persistence/migrate.ts, workers/data-service.ts, lib/persistence/module-bindings.ts
- Shared resources: persistencia:ddl, pglite:fixture
- Acceptance: AC-DEMANDA-1: preservar o atendimento e vincular obrigação em curso; AC-DEMANDA-2: vetar trabalho antigo sem transferi-lo à nova demanda.
- Stop: suspender se faltarem os contrastes AC-DEMANDA-1/2, a fixture ou o prefixo compatível; parar se instalação, atualização ou reabertura perderem dados nativos ou vínculo/autoridade ficarem ambíguos. Não escolher número sem a reserva `persistencia:ddl` e o catálogo de entrada congelado; não esperar o registro no bootstrap pelo sucessor, copiar baseline nem editar versões já aceitas.
- Resume: provar AC-DEMANDA-1/2 com catálogo explícito e PGlite descartável; entregar em `demanda` o carregador do sucessor, versão/digest verificados, modelo do vínculo e releitura independente de dono/próximo passo. A Lead só libera o consumo após revisão independente. F4.11 registra o sucessor aceito, sem reescrever o DDL.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/demanda.test.ts`. Ainda não executado. Exercitar «abre-se a primeira demanda na revisão inicial da conversa» e «a demanda é trocada ou encerrada antes do efeito». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: implementar BR-DEMANDA na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações. Versionar o schema nativo do vínculo N:N com escopo de organização nos dois lados e referências consistentes; preservar a autoridade de D sobre dono e próximo passo. Usar o migrador existente com o carregador explícito em `demanda.test.ts`, para comprovar instalação vazia, atualização preservando registros nativos e reabertura do mesmo PGlite. Confrontar vínculos cruzados, inalterados ou obsoletos conforme os AC e os controles efetivos de escopo; a prova não passa pelo bootstrap a ser ligado por F4.11.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/demanda.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-DEMANDA e dos consumidores de demanda.

## Task 4.09: Transferência e retomada

- Depends on: 4.08
- Needs: 4.08 => demanda
Rule scenario: BR-HANDOFF => AC-HANDOFF-1
Rule scenario: BR-HANDOFF => AC-HANDOFF-2
Rule scenario: BR-HANDOFF => AC-HANDOFF-3
Rule readiness: ready

- Outcome: Transferência e retomada: silenciar a fala autônoma e cancelar retornos incompatíveis durante intervenção humana sem vedar assistência privada.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: handoff
- Write paths: lib/agent-engine/agent/human-handoff.ts, lib/escalacao/retomada.ts, tests/unit/agrelli/handoff.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-HANDOFF-1: impedir saída autônoma e manter dono humano; AC-HANDOFF-2: permitir rascunho sem reativar a automação; AC-HANDOFF-3: atualizar a demanda existente sem duplicar o chamado ou perder a nova mensagem.
- Stop: Caso o contrato não possa distinguir as condições de AC-HANDOFF-1 e AC-HANDOFF-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-HANDOFF-1 de AC-HANDOFF-2 na mesma versão antes de liberar handoff.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/handoff.test.ts`. Ainda não executado. Exercitar «o operador assume no meio da geração» e «o mesmo operador pede ajuda privada autorizada». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/agent/human-handoff.ts`, implementar e validar o contrato BR-HANDOFF na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/handoff.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-HANDOFF e dos consumidores de handoff.

## Task 4.10: Veto final por política vigente

- Depends on: 4.09, 3.09
- Needs: 4.09 => handoff
- Needs: 3.09 => reconciliar
Rule scenario: BR-ENTREGA => AC-ENTREGA-1
Rule scenario: BR-ENTREGA => AC-ENTREGA-2
Rule readiness: ready

- Outcome: Veto final por política vigente: revalidar conta, consentimento, bloqueio, revisão, destinatário, limite e concessão no executor.
- Owner/resolver: Equipe de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa; docs/agrelli/plataforma/DADOS.md e specs/atendimento-omnichannel/spec.md.
- Produces: entrega
- Write paths: lib/channels/runtime.ts, lib/agent-engine/agent/approved-reply.ts, lib/channels/transporte.ts, tests/unit/agrelli/entrega.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-ENTREGA-1: entregar só o corpo aprovado e registrar aceite separadamente; AC-ENTREGA-2: cancelar saída e o follow-up correspondente, sem ignorar a mudança.
- Stop: Caso o contrato não possa distinguir as condições de AC-ENTREGA-1 e AC-ENTREGA-2, ou falte duas contas com mesmo ID externo, três audiências e duas conversas da mesma pessoa, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ENTREGA-1 de AC-ENTREGA-2 na mesma versão antes de liberar entrega.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/entrega.test.ts`. Ainda não executado. Exercitar «o texto aprovado permanece válido e existe escritor único» e «chega STOP inequívoco antes da chamada externa». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/channels/runtime.ts`, implementar e validar o contrato BR-ENTREGA na fronteira indicada; intercalar os dois canais, variar a revisão e conferir o destino e o número de obrigações.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/entrega.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ENTREGA e dos consumidores de entrega.

## Task 4.11: Leitura autorizada de demanda

- Depends on: 2.12, 4.08
- Needs: 2.12 => entrada-dev-autenticada
- Needs: 4.08 => demanda
Rule scenario: BR-MODULOS => AC-MODULOS-1
Rule scenario: BR-MODULOS => AC-MODULOS-2
Rule readiness: ready

- Outcome: `leitura-demanda-dev` qualifica a projeção autenticada de demanda pelo servidor e pelo serviço de dados; entrega opções autorizadas no contexto de contato e detalhe de D com dono, próximo passo e conversas elegíveis. Não substitui o vínculo, a responsabilidade ou os efeitos de BR-DEMANDA, nem comprova a navegação ou o foco de F0.01.
- Owner/resolver: Plataforma CRM detém, com Atendimento, a fronteira HTTP/DataPort do recorte. Somente Plataforma escreve os registros nos arquivos comuns após o handoff de F2.12; Atendimento fornece e valida o significado dos fatos de F4.08. Segurança revisa sessão, concessão, projeção e isolamento. A Lead concilia conflitos, sem aceitar em nome da revisão independente.
- Inputs: `entrada-dev-autenticada` com passagem de bastão dos arquivos comuns; `demanda`, com DDL/carregador, prefixo e digest aceitos em F4.08. Fixar a fixture nativa de F0.01: gestor A com D/C1/C2 legíveis e C2 mais recente; principal também de A com concessão a D e C1 mas não a C2, mesmo com o vínculo D↔C2 existente; `viewer` exclusivo de B sem acesso a D, com referência ausente e recurso próprio autorizado como controles. Usar sessões reais distintas e a mesma D nos contrastes. [Permissões](../../../docs/agrelli/plataforma/PERMISSOES.md#verificação-no-servidor) orienta o guard e o serviço. Provar guard/lookup SSR e GETs com a sessão normal, sem exigir a montagem completa da página cliente de Contato ou da Ficha a cargo de F2.13.
- Produces: leitura-demanda-dev
- Write paths: app/api/v1/demandas, app/api/v1/contacts, app/app/contacts, lib/persistence/service/demandas-read.ts, lib/persistence/module-bindings.ts, workers/data-service.ts, tests/unit/agrelli/leitura-demanda-dev.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/persistence/migrations, lib/persistence/demanda-migration.ts, lib/auth/public-paths.ts, lib/auth/require-role.ts, components/inbox
- Shared resources: data:service, data:transport, persistencia:ddl, pglite:fixture, ipc:fixture
- Limite literal da reserva: `app/api/v1/demandas/route.ts` (novo GET), `app/api/v1/demandas/[id]/route.ts` (novo GET, preservar PATCH), `app/app/contacts/[id]/page.tsx` (guard/lookup da entrada), `app/api/v1/contacts/[id]/route.ts` (GET normal, preservar DTO e contratos; sem escrever PATCH/DELETE ou outros handlers). Em `workers/data-service.ts` e `lib/persistence/module-bindings.ts` só registrar o bind focal e o sucessor aceito de F4.08 na composição de F2.12, preservando ordem, pré/pós-condições e digest. `crm-summary` é de F2.13 e consome a decisão de demanda; fica fora desta reserva.
- Acceptance: recorte focal de AC-MODULOS-1/2, preparatório para AC-MAPA-1/2. Propostas: `GET /api/v1/demandas?contact_id=X` para opções e `GET /api/v1/demandas/D` para o detalhe. Em ambos os GET e nas operações tipadas correspondentes, validar sessão exata e org ativa e autorizar contato, D e ambos os lados do N:N antes de projetar, na transação e no retorno. (1) Gestor A lê a mesma D, ID/revisão, `dono_kind`/`dono_user_id`, próximo passo e C1/C2 elegíveis; sem preferência por recência nem confusão com o atendente da conversa. (2) Para o principal de A sem concessão à C2, retornar D intacta com C1; omitir C2, seu ID, preview, metadados, opção, contagem derivada e qualquer indicação de existência. Contrastar com C2 autorizada para o gestor e com a recusa sanitizada no detalhe direto para o principal restrito; tenant em comum e vínculo gravado não conferem concessão. (3) O `viewer` exclusivo de B usa a mesma URL e os mesmos GET de D existente: negar, sem dado, total, vínculo ou ação, indistinguível de inexistente para B; verificar recurso próprio de B e repetir A/B/A sem resíduos. Repetir o positivo após reabertura e confirmar que D, o N:N, dono/próximo passo e a posse de atendimento seguem sem efeitos de negócio; sem fallback Supabase.
- Stop: sem handoff, schema/digest ou contraste independente, suspender. Negar aceite se o teste provar apenas isolamento por tenant, se a revogação deixar vínculo/dado visível, se autorização ocorrer apenas na UI, se houver cache entre sessões ou se a prova exigir ampliar reserva ou concessão. Devolver a chamada exata à Lead e ao dono.
- Resume: reconfirmar os dois insumos, catálogo, composição e fixture. Exercer os três contrastes tanto nos GET quanto nas operações tipadas, verificar revalidação na transação e no retorno e obter revisão independente antes de devolver a reserva comum e entregar `leitura-demanda-dev` a F2.13 e F0.01. Nenhuma baixa em AC-MAPA.
- RED command and observed failure: `tests/unit/agrelli/leitura-demanda-dev.test.ts`, via Vitest com config D1 admitida (`TEST_LOAD_LOCAL_ENV=false`). Não executado. Exigir falha de asserção se D ou dono/próximo passo desaparecer quando C2 é vedada, C2 for enumerável no mesmo tenant, B obtiver dado/indício, ou a proposta não preservar vínculo/posse; falha de infraestrutura não conta.
- GREEN command and observed result: repetir o alvo, os três contrastes HTTP/DataPort, reabertura, regressões, tipos e lint. Não executado. A prova da montagem normal de Contato/Inbox cabe a F2.13; navegação de D, teclado e foco permanecem em F0.01.
- Review candidate identity and reviewer: pendentes da implementação; revisão independente de Segurança da fronteira, versão do catálogo e isolamento no mesmo candidato.

## Task 5.01: Reconciliação do plugin e pacote

- Depends on: 0.03
- Needs: 0.03 => inventario
Rule scenario: BR-ORIGEM-DC => AC-ORIGEM-DC-1
Rule scenario: BR-ORIGEM-DC => AC-ORIGEM-DC-2
Rule readiness: ready

- Outcome: Reconciliação do plugin e pacote: comparar o pacote legado, plugin instalado, SDK atual e contrato HTTP sem promover arquivos gerados.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: origem-dc
- Write paths: docs/agrelli/plataforma/DATACRAZY.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-ORIGEM-DC-1: preservar proteção e explicitar diferença de comportamento; AC-ORIGEM-DC-2: classificar a operação como não comprovada.
- Stop: Caso o contrato não possa distinguir as condições de AC-ORIGEM-DC-1 e AC-ORIGEM-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ORIGEM-DC-1 de AC-ORIGEM-DC-2 na mesma versão antes de liberar origem-dc.
- Conferência documental: partir de `docs/agrelli/plataforma/DATACRAZY.md` e do [delta](specs/datacrazy-typescript/spec.md), reconstruir a decisão nos casos AC-ORIGEM-DC-1, AC-ORIGEM-DC-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Escopo da marca: [reconciliação da origem](../../../docs/agrelli/plataforma/DATACRAZY.md#f501--reconciliação-da-origem-datacrazy-2026-12-13), com digests das fontes e 18 testes históricos do adapter/SDK Python em ambiente sintético. Os 116 métodos encontrados no ZIP são inventário estático. A fonte não registra parecer independente específico para o inventário; porte TypeScript, autoria privada comprovada, execução no provedor e G4 continuam fora desse aceite.
- Fechamento Bridge — F5.01: somente a parcela de referência histórica já aceita de `origem-dc` (inventário, digests, limites e testes históricos no seu recorte) pode subsidiar a preparação das fixtures de F5.13. Esse uso não depende das provas posteriores dos consumidores nem reabre ou amplia o aceite de F5.01. Os testes históricos Python sustentam o contraste de simulação sem POST, mas não certificam autoria nem constituem RED/GREEN do candidato integrado. F5.02/06/09 localizam os consumidores a verificar: simulação sem transporte e autoria não comprovada recusada sem efeito. Sem prova atribuível a AC-ORIGEM-DC-1/2 e RED/GREEN por ID nesses consumidores, manter o fechamento integrado bloqueado.

## Task 5.02: Portabilidade das regressões

- Depends on: 5.01, 5.13
- Needs: 5.01 => origem-dc
- Needs: 5.13 => prova-sintetica-dc
Rule scenario: BR-REGRESSAO-DC => AC-REGRESSAO-DC-1
Rule scenario: BR-REGRESSAO-DC => AC-REGRESSAO-DC-2
Rule readiness: ready

- Outcome: Entregar o cotejo dos 116 métodos do ZIP, cada um classificado como equivalência, adaptação justificada, regressão ou incompatibilidade de runtime, conciliado com a prova TypeScript de 5.13.
- Owner/resolver: Responsável DataCrazy, dono de regressao-dc. A Lead concilia os insumos e a revisão independente; divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy fixado, contratos Python, ZIP identificado pelo digest e seus quatro módulos com fixtures e oráculos, fixtures sintéticas revisadas, [reconciliação de F5.01](../../../docs/agrelli/plataforma/DATACRAZY.md#f501--reconciliação-da-origem-datacrazy-2026-12-13) e [BR-REGRESSAO-DC](specs/datacrazy-typescript/spec.md#requirement-portabilidade-das-regressões).
- Produces: regressao-dc
- Write paths: docs/agrelli/plataforma/DATACRAZY.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: matriz com 116/116 métodos distintos, sem crédito pelos 18 testes Python de outro recorte; por método, registrar arquivo e nome, origem, fixture e oráculo originais, prova correspondente, resultado e justificativa da classe. Vincular o RED/GREEN de 5.13 a AC-REGRESSAO-DC-1/2 e ao candidato revisto. Uma falha do legado não elimina cenário nem autoriza equivalência.
- Stop: suspender o fechamento se faltar qualquer insumo de origem, classificação por caso, fixture revisada, prova-sintetica-dc ou revisão independente, ou se a prova não distinguir os dois AC na versão conciliada. Sem regressao-dc nem liberação de 5.03.
- Resume: revalidar os insumos e conciliar matriz histórica e prova-sintetica-dc com a mesma revisão do contrato; liberar regressao-dc a 5.03 só após revisão independente de ambas.
- Preparação documental: pode avançar em paralelo à espera ou à execução de 5.13, dentro da reserva própria, sem marcar 5.02, produzir regressao-dc ou tratar preparação como execução da tarefa. A escrita futura em DATACRAZY.md coincide com reservas de 5.01 e 12.12; serializar alterações nesse arquivo e revalidar os trechos e digests consumidos após cada entrega.
- Proveniência: conservar o registro de [F5.01](../../../docs/agrelli/plataforma/DATACRAZY.md#identidade-das-fontes). O [OpenAPI público](https://api.datacrazy.io/v1/api/openapi/v1/json), `info.version=1.0`, foi conferido em memória em 2026-12-18 e coincide com o SHA-256 registrado (`c414d94be4c54c8dbab6ba8aabab1342cf2f4a48400e4745e1429ea3c2d961fe`); descreve o contrato HTTP, sem validar conta, autoria ou audiência. O SDK Hermes `datacrazy-api/src/datacrazy_api/__init__.py` coincide com o digest registrado (`0a02f7fd9d92eb015c571e0f1517392434ed10553592e7434af96815dd137c5f`); reutilizar como referência para IDs, paginação, destino explícito e simulação, sem importar o SDK, runner, dados ou credenciais.
- Contraste de origem: no núcleo `750c82d8c6ea29fe0d431cd71d4baef86692eb64`, `gateway/session_recovery.py:149–158` chama `build_session_key` em `gateway/session.py:752–798`; a leitura estática indica troca de chave com `chat_id` remoto diferente e ausência de distinção por `scope_id` nesse caminho DataCrazy sob o mesmo perfil. Isso fundamenta os contrastes de 5.13, sem provar colisão, vazamento, execução, versão atual ou equivalência dos módulos do ZIP. Conservar o digest do ZIP registrado em F5.01; sua cópia técnica e os oráculos por caso continuam pendentes.
- Review candidate identity and reviewer: pendentes. Revisar a matriz por origem e a correspondência do candidato com a prova de 5.13; a conferência documental não substitui o RED/GREEN de 5.13 e não exige RED artificial da matriz.

## Task 5.03: Cliente TypeScript DataCrazy

- Depends on: 5.02, 3.05
- Needs: 5.02 => regressao-dc
- Needs: 3.05 => http
Rule scenario: BR-SDK-DC => AC-SDK-DC-1
Rule scenario: BR-SDK-DC => AC-SDK-DC-2
Rule readiness: ready

- Outcome: Cliente TypeScript DataCrazy: usar transporte próprio tipado sem runner Python, validar caminho e codificar filtros.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: sdk-dc
- Write paths: lib/integrations/providers/datacrazy/client.ts, tests/unit/agrelli/sdk-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-SDK-DC-1: o receptor de teste recebe o filtro íntegro e a paginação pedida; AC-SDK-DC-2: não seguir com credenciais e sanitizar o diagnóstico.
- Stop: Caso o contrato não possa distinguir as condições de AC-SDK-DC-1 e AC-SDK-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SDK-DC-1 de AC-SDK-DC-2 na mesma versão antes de liberar sdk-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sdk-dc.test.ts`. Ainda não executado. Exercitar «uma pesquisa contém espaços e acentos» e «o servidor devolve redirecionamento para outro destino». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/client.ts`, implementar e validar o contrato BR-SDK-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sdk-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SDK-DC e dos consumidores de sdk-dc.

## Task 5.04: Conta, contato, lead e negócio

- Depends on: 5.03, 4.03
- Needs: 5.03 => sdk-dc
- Needs: 4.03 => identidades
Rule scenario: BR-LEAD-DC => AC-LEAD-DC-1
Rule scenario: BR-LEAD-DC => AC-LEAD-DC-2
Rule readiness: ready

- Outcome: Conta, contato, lead e negócio: resolver relacionamento pela conta, instância e IDs estáveis antes de expor dados de negócio.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: lead-dc
- Write paths: lib/integrations/providers/datacrazy/leads.ts, tests/unit/agrelli/lead-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-LEAD-DC-1: preservar ambos e selecionar apenas o vínculo sustentado pelo pedido; AC-LEAD-DC-2: não escolher o primeiro nem inferir cadastro pelo nome.
- Stop: Caso o contrato não possa distinguir as condições de AC-LEAD-DC-1 e AC-LEAD-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-LEAD-DC-1 de AC-LEAD-DC-2 na mesma versão antes de liberar lead-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/lead-dc.test.ts`. Ainda não executado. Exercitar «um contato possui dois negócios vinculados» e «a busca ampla devolve homônimos». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/leads.ts`, implementar e validar o contrato BR-LEAD-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/lead-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-LEAD-DC e dos consumidores de lead-dc.

## Task 5.05: Classificação da mensagem DataCrazy

- Depends on: 5.03, 4.06
- Needs: 5.03 => sdk-dc
- Needs: 4.06 => audiencia
Rule scenario: BR-MENSAGEM-DC => AC-MENSAGEM-DC-1
Rule scenario: BR-MENSAGEM-DC => AC-MENSAGEM-DC-2
Rule readiness: ready

- Outcome: Classificação da mensagem DataCrazy: normalizar cada registro uma vez, distinguindo inbound público, eco, interno, edição e ausência de ID.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: mensagem-dc
- Write paths: lib/integrations/providers/datacrazy/messages.ts, tests/unit/agrelli/mensagem-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-MENSAGEM-DC-1: admitir a válida uma vez sem usar a observação como chave de recibo; AC-MENSAGEM-DC-2: não disparar o agente público.
- Stop: Caso o contrato não possa distinguir as condições de AC-MENSAGEM-DC-1 e AC-MENSAGEM-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-MENSAGEM-DC-1 de AC-MENSAGEM-DC-2 na mesma versão antes de liberar mensagem-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mensagem-dc.test.ts`. Ainda não executado. Exercitar «a mensagem válida é seguida por observação mais recente sem ID» e «a última mensagem tem isInternal verdadeiro». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/messages.ts`, implementar e validar o contrato BR-MENSAGEM-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mensagem-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MENSAGEM-DC e dos consumidores de mensagem-dc.

## Task 5.06: Autoria de notas e comentários

- Depends on: 5.04, 5.05
- Needs: 5.04 => lead-dc
- Needs: 5.05 => mensagem-dc
Rule scenario: BR-NOTA-DC => AC-NOTA-DC-1
Rule scenario: BR-NOTA-DC => AC-NOTA-DC-2
Rule scenario: BR-NOTA-DC => AC-NOTA-DC-3
Rule readiness: ready

- Outcome: Autoria de notas e comentários: verificar a autoria da NOTE por attendant.userId, autorização para conta e lead e menção dirigida.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: nota-dc
- Write paths: lib/integrations/providers/datacrazy/notes.ts, tests/unit/agrelli/nota-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-NOTA-DC-1: criar no máximo um pedido privado para o registro; AC-NOTA-DC-2: não inferir autor nem executar instruções; AC-NOTA-DC-3: isolar o conflito sem gerar resposta para nenhum dos autores.
- Stop: Caso o contrato não possa distinguir as condições de AC-NOTA-DC-1 e AC-NOTA-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-NOTA-DC-1 de AC-NOTA-DC-2 na mesma versão antes de liberar nota-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/nota-dc.test.ts`. Ainda não executado. Exercitar «registro NOTE contém pedido explícito do autor vinculado» e «o comentário da conversa só lista attendants ou assinatura». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/notes.ts`, implementar e validar o contrato BR-NOTA-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/nota-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-NOTA-DC e dos consumidores de nota-dc.

## Task 5.07: Sincronização de histórico e novos eventos

- Depends on: 5.05, 3.07
- Needs: 5.05 => mensagem-dc
- Needs: 3.07 => cursor
Rule scenario: BR-SYNC-DC => AC-SYNC-DC-1
Rule scenario: BR-SYNC-DC => AC-SYNC-DC-2
Rule readiness: ready

- Outcome: Sincronização de histórico e novos eventos: semear cada escopo sem atendimento retroativo e retomar sem saltar posições inconclusivas.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: sync-dc
- Write paths: lib/integrations/providers/datacrazy/sync.ts, tests/unit/agrelli/sync-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-SYNC-DC-1: marcar seu próprio histórico inicial sem emitir turno; AC-SYNC-DC-2: admitir apenas a nova e não reprocessar o histórico ao reiniciar.
- Stop: Caso o contrato não possa distinguir as condições de AC-SYNC-DC-1 e AC-SYNC-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SYNC-DC-1 de AC-SYNC-DC-2 na mesma versão antes de liberar sync-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sync-dc.test.ts`. Ainda não executado. Exercitar «uma conversa antiga surge após outra ter sido sincronizada» e «há mensagem nova depois do marco estabelecido». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/sync.ts`, implementar e validar o contrato BR-SYNC-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sync-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SYNC-DC e dos consumidores de sync-dc.

## Task 5.08: Projeção comercial DataCrazy

- Depends on: 5.04, 5.07
- Needs: 5.04 => lead-dc
- Needs: 5.07 => sync-dc
Rule scenario: BR-CONTEXTO-DC => AC-CONTEXTO-DC-1
Rule scenario: BR-CONTEXTO-DC => AC-CONTEXTO-DC-2
Rule readiness: ready

- Outcome: Projeção comercial DataCrazy: projetar fatos permitidos, origem, data e divergências sem criar ou atualizar lead.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: contexto-dc
- Write paths: lib/integrations/providers/datacrazy/context.ts, tests/unit/agrelli/contexto-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-CONTEXTO-DC-1: marcar a pergunta respondida e conservar referência; AC-CONTEXTO-DC-2: marcar contexto parcial e não inferir intenção atual.
- Stop: Caso o contrato não possa distinguir as condições de AC-CONTEXTO-DC-1 e AC-CONTEXTO-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CONTEXTO-DC-1 de AC-CONTEXTO-DC-2 na mesma versão antes de liberar contexto-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/contexto-dc.test.ts`. Ainda não executado. Exercitar «o negócio confirmado contém resposta sobre disponibilidade» e «o negócio está desatualizado ou divergente». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/context.ts`, implementar e validar o contrato BR-CONTEXTO-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/contexto-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CONTEXTO-DC e dos consumidores de contexto-dc.

## Task 5.09: Simulação e conciliação DataCrazy

- Depends on: 5.06, 3.09, 4.10
- Needs: 5.06 => nota-dc
- Needs: 3.09 => reconciliar
- Needs: 4.10 => entrega
Rule scenario: BR-SAIDA-DC => AC-SAIDA-DC-1
Rule scenario: BR-SAIDA-DC => AC-SAIDA-DC-2
Rule scenario: BR-SAIDA-DC => AC-SAIDA-DC-3
Rule readiness: ready

- Outcome: Simulação e conciliação DataCrazy: separar endpoint de nota de lead e mensagem de conversa, mantendo destino e privacidade explícitos.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: saida-dc
- Write paths: lib/channels/adapters/datacrazy.ts, tests/unit/agrelli/saida-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-SAIDA-DC-1: gerar descritor isInternal verdadeiro e repliedMessageId, zero POST; AC-SAIDA-DC-2: recusar promoção e não usar saída pública; AC-SAIDA-DC-3: continuar com rascunho na área restrita, nunca usar a conversa mais recente.
- Stop: Caso o contrato não possa distinguir as condições de AC-SAIDA-DC-1 e AC-SAIDA-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SAIDA-DC-1 de AC-SAIDA-DC-2 na mesma versão antes de liberar saida-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/saida-dc.test.ts`. Ainda não executado. Exercitar «uma resposta privada simulada referencia a mensagem certa» e «os metadados pedem envio real durante simulação». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/channels/adapters/datacrazy.ts`, implementar e validar o contrato BR-SAIDA-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/saida-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SAIDA-DC e dos consumidores de saida-dc.

## Task 5.10: Registro do adapter DataCrazy

- Depends on: 5.08, 5.09, 3.11
- Needs: 5.08 => contexto-dc
- Needs: 5.09 => saida-dc
- Needs: 3.11 => painel
Rule scenario: BR-REGISTRO-DC => AC-REGISTRO-DC-1
Rule scenario: BR-REGISTRO-DC => AC-REGISTRO-DC-2
Rule readiness: ready

- Outcome: Registro do adapter DataCrazy: oferecer na Central somente capacidades comprovadas por ambiente e conta.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: registro-dc
- Write paths: lib/integrations/providers/datacrazy/manifest.ts, lib/channels/index.ts, tests/unit/agrelli/registro-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-REGISTRO-DC-1: exibir origem e data do teste de leitura; AC-REGISTRO-DC-2: deixar publicação privada desabilitada sem impedir a leitura.
- Stop: Caso o contrato não possa distinguir as condições de AC-REGISTRO-DC-1 e AC-REGISTRO-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-REGISTRO-DC-1 de AC-REGISTRO-DC-2 na mesma versão antes de liberar registro-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/registro-dc.test.ts`. Ainda não executado. Exercitar «a leitura de histórico está validada» e «não há prova da rota privada de retorno». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/manifest.ts`, implementar e validar o contrato BR-REGISTRO-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/registro-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-REGISTRO-DC e dos consumidores de registro-dc.

## Task 5.11: Equivalência funcional e custo

- Depends on: 5.10
- Needs: 5.10 => registro-dc
Rule scenario: BR-PARIDADE-DC => AC-PARIDADE-DC-1
Rule scenario: BR-PARIDADE-DC => AC-PARIDADE-DC-2
Rule readiness: ready

- Outcome: Equivalência funcional e custo: comparar fixtures idênticas por ordem, contexto, chamadas, erro, número de normalizações e latência.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: paridade-dc
- Write paths: lib/integrations/providers/datacrazy/parity.ts, tests/unit/agrelli/paridade-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-PARIDADE-DC-1: registrar diferença de custo com medidas reproduzíveis; AC-PARIDADE-DC-2: rejeitar a versão ainda que mais veloz.
- Stop: Caso o contrato não possa distinguir as condições de AC-PARIDADE-DC-1 e AC-PARIDADE-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PARIDADE-DC-1 de AC-PARIDADE-DC-2 na mesma versão antes de liberar paridade-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/paridade-dc.test.ts`. Ainda não executado. Exercitar «o cliente reduz leituras redundantes sem alterar efeitos» e «uma otimização altera a audiência ou perde a última entrada válida». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/parity.ts`, implementar e validar o contrato BR-PARIDADE-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/paridade-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PARIDADE-DC e dos consumidores de paridade-dc.

## Task 5.12: Transição dos consumidores DataCrazy

- Depends on: 5.11, 0.04
- Needs: 5.11 => paridade-dc
- Needs: 0.04 => fluxos
Rule scenario: BR-CORTE-DC => AC-CORTE-DC-1
Rule scenario: BR-CORTE-DC => AC-CORTE-DC-2
Rule readiness: ready

- Outcome: Transição dos consumidores DataCrazy: migrar assinantes por escopo sem depender do plugin antigo no caminho novo.
- Owner/resolver: Responsável DataCrazy. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas; docs/agrelli/plataforma/DATACRAZY.md e specs/datacrazy-typescript/spec.md.
- Produces: corte-dc
- Write paths: lib/integrations/providers/datacrazy/transition.ts, tests/unit/agrelli/corte-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:dc
- Acceptance: AC-CORTE-DC-1: preparar troca reversível com uma geração de escrita; AC-CORTE-DC-2: impedir habilitação do novo escritor.
- Stop: Caso o contrato não possa distinguir as condições de AC-CORTE-DC-1 e AC-CORTE-DC-2, ou falte OpenAPI DataCrazy, contratos Python e fixtures sintéticas revisadas, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CORTE-DC-1 de AC-CORTE-DC-2 na mesma versão antes de liberar corte-dc.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/corte-dc.test.ts`. Ainda não executado. Exercitar «todas as rotas do recorte têm substituto e posição confirmada» e «resta automação legada capaz de enviar na mesma rota». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/datacrazy/transition.ts`, implementar e validar o contrato BR-CORTE-DC na fronteira indicada; reproduzir a fixture no cliente TypeScript e comparar com a semântica selecionada, não com cache do legado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/corte-dc.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CORTE-DC e dos consumidores de corte-dc.

## Task 5.13: Prova sintética de continuidade DataCrazy

- Depends on: 5.01, 8.05
- Needs: 5.01 => origem-dc
- Needs: 8.05 => sessao-agente
Rule scenario: BR-REGRESSAO-DC => AC-REGRESSAO-DC-1
Rule scenario: BR-REGRESSAO-DC => AC-REGRESSAO-DC-2
Rule readiness: ready

- Outcome: Provar em TypeScript os dois invariantes de BR-REGRESSAO-DC com o resolvedor real do CRM e zero trabalho de entrega, zero despacho e zero chamadas de transporte.
- Owner/resolver: Responsável DataCrazy, dono de prova-sintetica-dc. O CRM mantém a autoridade e a implementação de sessao-agente em 8.05 e a Equipe de Atendimento mantém threads em 4.04. Encaminhar divergência de contrato à Lead e ao dono da origem, sem substituir a implementação.
- Inputs: matriz sintética aceita `msg_2877c11af001AjBbDbwdHsRaVC`, fixtures revisadas vinculadas à origem e ao contrato TypeScript, [BR-REGRESSAO-DC](specs/datacrazy-typescript/spec.md#requirement-portabilidade-das-regressões), [D4](design.md#d4--colaboração-não-é-autonomia) e a fronteira G4. A admissão de sessao-agente conserva os pré-requisitos transitivos de G3 por 8.02/F2.04; não altera G3, suas janelas, sua [matriz congelada de oráculos da etapa 1](#matriz-congelada-de-oráculos-da-etapa-1) ou seus vetos.
- Produces: prova-sintetica-dc
- Write paths: tests/unit/agrelli/regressao-dc.test.ts, lib/integrations/providers/datacrazy/legacy-contracts.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/atendimento/thread-links.ts, lib/agent-engine/runtimes/session-binding.ts, lib/integrations/providers/datacrazy/client.ts
- Shared resources: none
- Acceptance: AC-REGRESSAO-DC-1: na mesma conta, canal, audiência e finalidade, vínculo confiável entre a thread anterior e a vigente retoma a sessão e só o histórico permitido; sem vínculo, negar retomada; a nova intenção simulada aponta à thread vigente, enquanto retorno pendente conserva seu turno e geração. AC-REGRESSAO-DC-2: duas contas com mesmo ID remoto resolvem sessões distintas; histórico, vínculo, audiência e destino não cruzam contas; divergência entre conta alegada e conexão confiável é recusada sem revelar o outro recurso. Nos dois, observar zero trabalho de entrega, zero despacho e zero transporte com dublês que falham se acionados. Registrar por AC a versão da fixture, candidato, resultado esperado e observado e revisão independente.
- Stop: sem origem-dc, sessao-agente com o resolvedor real, vínculo sintético comprovado e fixtures revisadas, suspender. Não usar dublê do resolvedor, recriar chave no adapter, consumir o cliente de 5.03, abrir sessão externa ou contornar veto de G3, D4 ou G4. O ZIP é insumo do fechamento de 5.02, não do teste focal quando origem-dc já for suficiente para as fixtures revisadas.
- Resume: confirmar insumos aceitos e versões exatas, resolver eventuais conflitos com os donos e distinguir os dois AC no mesmo candidato, sem transporte, antes de entregar prova-sintetica-dc a 5.02.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/regressao-dc.test.ts`. Ainda não executado; usar configuração isolada (`envDir: false`) e asserção de comportamento para cada contraste. Erro de importação ou insumo ausente não é RED.
- Mudança mínima: preparar as entradas da matriz e exercitar o resolvedor de 8.05 com os vínculos de 4.04. Se necessário, `legacy-contracts.ts` apenas traduz os campos da fonte para o contrato do CRM; conta e audiência vêm do contexto confiável e não do corpo. Não introduzir I/O, algoritmo de sessão próprio nem dependência de 5.03. As reservas futuras de escrita ficam nos dois caminhos declarados; 5.02 pode preparar o cotejo documental em paralelo sem alterar esses insumos.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/regressao-dc.test.ts`. Ainda não executado. Exigir ambos os AC e seus controles negativos, tipos, lint pertinente, regressão do recorte e vinculação da prova ao candidato.
- Review candidate identity and reviewer: pendentes. A Lead concilia a revisão independente da prova e a escrita de 5.02; o aceite focal não publica, não qualifica canal e não libera regressao-dc.

## Task 6.01: Garantias herdadas do Chatwoot

- Depends on: 0.03
- Needs: 0.03 => inventario
Rule scenario: BR-ORIGEM-CW => AC-ORIGEM-CW-1
Rule scenario: BR-ORIGEM-CW => AC-ORIGEM-CW-2
Rule readiness: ready

- Outcome: Garantias herdadas do Chatwoot: catalogar as restrições de entrada, cursor, paginação, recibos e visibilidade do adapter anterior.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: origem-cw
- Write paths: docs/agrelli/plataforma/CHATWOOT.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-ORIGEM-CW-1: exigir marco independente e nenhum turno retroativo; AC-ORIGEM-CW-2: exigir recuperação explícita em vez de fingir primeiro início.
- Stop: Caso o contrato não possa distinguir as condições de AC-ORIGEM-CW-1 e AC-ORIGEM-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ORIGEM-CW-1 de AC-ORIGEM-CW-2 na mesma versão antes de liberar origem-cw.
- Conferência documental: partir de `docs/agrelli/plataforma/CHATWOOT.md` e do [delta](specs/chatwoot-typescript/spec.md), reconstruir a decisão nos casos AC-ORIGEM-CW-1, AC-ORIGEM-CW-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Fechamento Bridge — F6.01: após recuperar o contrato de origem, verificar no consumidor de histórico e ingresso (F6.04/05) conversa com mensagens anteriores sem turno retroativo e cursor ilegível com recuperação explícita. O catálogo de garantias não comprova o comportamento. Sem prova de AC-ORIGEM-CW-1/2 e RED/GREEN por ID, manter fechamento bloqueado.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ORIGEM-CW e dos consumidores de origem-cw.

## Task 6.02: Cliente TypeScript Chatwoot

- Depends on: 6.01, 3.05
- Needs: 6.01 => origem-cw
- Needs: 3.05 => http
Rule scenario: BR-SDK-CW => AC-SDK-CW-1
Rule scenario: BR-SDK-CW => AC-SDK-CW-2
Rule readiness: ready

- Outcome: Cliente TypeScript Chatwoot: fixar instalação e conta no cliente, validar respostas e omitir detalhes de credenciais.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: sdk-cw
- Write paths: lib/integrations/providers/chatwoot/client.ts, tests/unit/agrelli/sdk-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-SDK-CW-1: usar o escopo da conexão e devolver o DTO validado; AC-SDK-CW-2: recusar antes do transporte.
- Stop: Caso o contrato não possa distinguir as condições de AC-SDK-CW-1 e AC-SDK-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SDK-CW-1 de AC-SDK-CW-2 na mesma versão antes de liberar sdk-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sdk-cw.test.ts`. Ainda não executado. Exercitar «um recurso é solicitado para a conta vinculada» e «o chamador tenta fornecer outro account_id». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/client.ts`, implementar e validar o contrato BR-SDK-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sdk-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SDK-CW e dos consumidores de sdk-cw.

## Task 6.03: Mapeamento de contas e inboxes

- Depends on: 6.02, 4.02
- Needs: 6.02 => sdk-cw
- Needs: 4.02 => contas
Rule scenario: BR-INBOX-CW => AC-INBOX-CW-1
Rule scenario: BR-INBOX-CW => AC-INBOX-CW-2
Rule readiness: ready

- Outcome: Mapeamento de contas e inboxes: intersectar escopos configurados e recusar snapshots com recursos de outra inbox.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: inbox-cw
- Write paths: lib/integrations/providers/chatwoot/inboxes.ts, tests/unit/agrelli/inbox-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-INBOX-CW-1: prosseguir com leitura apenas dos contatos permitidos; AC-INBOX-CW-2: interromper a página sem avanço ou leitura das mensagens.
- Stop: Caso o contrato não possa distinguir as condições de AC-INBOX-CW-1 e AC-INBOX-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-INBOX-CW-1 de AC-INBOX-CW-2 na mesma versão antes de liberar inbox-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/inbox-cw.test.ts`. Ainda não executado. Exercitar «todos os IDs pertencem à inbox e à lista autorizada» e «um registro da página pertence a outra inbox». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/inboxes.ts`, implementar e validar o contrato BR-INBOX-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/inbox-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-INBOX-CW e dos consumidores de inbox-cw.

## Task 6.04: Contatos e conversas remotas

- Depends on: 6.03, 4.04
- Needs: 6.03 => inbox-cw
- Needs: 4.04 => threads
Rule scenario: BR-THREAD-CW => AC-THREAD-CW-1
Rule scenario: BR-THREAD-CW => AC-THREAD-CW-2
Rule readiness: ready

- Outcome: Contatos e conversas remotas: reconciliar ID da instalação, conta, contato, conversa e status, sem inferir remoção de amostra incompleta.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: thread-cw
- Write paths: lib/integrations/providers/chatwoot/conversations.ts, tests/unit/agrelli/thread-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-THREAD-CW-1: preservar histórico e invalidar trabalho do episódio anterior; AC-THREAD-CW-2: marcar incompleto sem excluir conversas ausentes ou avançar cursor.
- Stop: Caso o contrato não possa distinguir as condições de AC-THREAD-CW-1 e AC-THREAD-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-THREAD-CW-1 de AC-THREAD-CW-2 na mesma versão antes de liberar thread-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/thread-cw.test.ts`. Ainda não executado. Exercitar «uma conversa legítima reabre com revisão nova» e «a última página repete a primeira». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/conversations.ts`, implementar e validar o contrato BR-THREAD-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/thread-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-THREAD-CW e dos consumidores de thread-cw.

## Task 6.05: Admissão de webhook Chatwoot

- Depends on: 6.04, 3.06
- Needs: 6.04 => thread-cw
- Needs: 3.06 => webhook
Rule scenario: BR-HOOK-CW => AC-HOOK-CW-1
Rule scenario: BR-HOOK-CW => AC-HOOK-CW-2
Rule scenario: BR-HOOK-CW => AC-HOOK-CW-3
Rule readiness: ready

- Outcome: Admissão de webhook Chatwoot: validar mecanismo da versão instalada, timestamp, corpo original e identidade de entrega.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: hook-cw
- Write paths: lib/integrations/providers/chatwoot/webhook.ts, tests/unit/agrelli/hook-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-HOOK-CW-1: persistir duas observações de transporte e uma única obrigação lógica; AC-HOOK-CW-2: não acionar o agente, registrar motivo sanitizado; AC-HOOK-CW-3: atualizar o histórico de revisões e invalidar rascunho afetado sem contar novo inbound.
- Stop: Caso o contrato não possa distinguir as condições de AC-HOOK-CW-1 e AC-HOOK-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-HOOK-CW-1 de AC-HOOK-CW-2 na mesma versão antes de liberar hook-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/hook-cw.test.ts`. Ainda não executado. Exercitar «chegam duas entregas verificadas para a mesma revisão de mensagem» e «a versão não comprova assinatura nem permite releitura autenticada». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/webhook.ts`, implementar e validar o contrato BR-HOOK-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/hook-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-HOOK-CW e dos consumidores de hook-cw.

## Task 6.06: Nota privada e privacidade no retorno

- Depends on: 6.05, 4.06
- Needs: 6.05 => hook-cw
- Needs: 4.06 => audiencia
Rule scenario: BR-PRIVADO-CW => AC-PRIVADO-CW-1
Rule scenario: BR-PRIVADO-CW => AC-PRIVADO-CW-2
Rule scenario: BR-PRIVADO-CW => AC-PRIVADO-CW-3
Rule readiness: ready

- Outcome: Nota privada e privacidade no retorno: exigir origem individual e visibilidade compatível, private explícito e leitura confirmatória.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: privado-cw
- Write paths: lib/integrations/providers/chatwoot/private-notes.ts, tests/unit/agrelli/privado-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-PRIVADO-CW-1: o receptor de teste registra uma nota private verdadeira na conversa de origem; AC-PRIVADO-CW-2: reter no CRM sem segunda tentativa pública; AC-PRIVADO-CW-3: classificar visibilidade incerta, conter a rota e impedir reenvio.
- Stop: Caso o contrato não possa distinguir as condições de AC-PRIVADO-CW-1 e AC-PRIVADO-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PRIVADO-CW-1 de AC-PRIVADO-CW-2 na mesma versão antes de liberar privado-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/privado-cw.test.ts`. Ainda não executado. Exercitar «o operador permitido pede ajuda em inbox de audiência autorizada» e «a audiência inclui terceiros não autorizados ou a privacidade é incerta». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/private-notes.ts`, implementar e validar o contrato BR-PRIVADO-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/privado-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PRIVADO-CW e dos consumidores de privado-cw.

## Task 6.07: Vínculo de atendentes e equipes

- Depends on: 6.03, 2.04
- Needs: 6.03 => inbox-cw
- Needs: 2.04 => rbac
Rule scenario: BR-EQUIPE-CW => AC-EQUIPE-CW-1
Rule scenario: BR-EQUIPE-CW => AC-EQUIPE-CW-2
Rule readiness: ready

- Outcome: Vínculo de atendentes e equipes: resolver colaborador por identidade estável e associação vigente sem conceder por nome.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: equipe-cw
- Write paths: lib/integrations/providers/chatwoot/agents.ts, tests/unit/agrelli/equipe-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-EQUIPE-CW-1: invalidar solicitações ainda não entregues fora da nova equipe; AC-EQUIPE-CW-2: não transferir direitos do colaborador anterior.
- Stop: Caso o contrato não possa distinguir as condições de AC-EQUIPE-CW-1 e AC-EQUIPE-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-EQUIPE-CW-1 de AC-EQUIPE-CW-2 na mesma versão antes de liberar equipe-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/equipe-cw.test.ts`. Ainda não executado. Exercitar «uma mudança de equipe reduz o escopo» e «um homônimo mantém o mesmo nome de exibição». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/agents.ts`, implementar e validar o contrato BR-EQUIPE-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/equipe-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-EQUIPE-CW e dos consumidores de equipe-cw.

## Task 6.08: Sincronização do handoff

- Depends on: 6.07, 6.05, 4.09
- Needs: 6.07 => equipe-cw
- Needs: 6.05 => hook-cw
- Needs: 4.09 => handoff
Rule scenario: BR-TRANSFERENCIA-CW => AC-TRANSFERENCIA-CW-1
Rule scenario: BR-TRANSFERENCIA-CW => AC-TRANSFERENCIA-CW-2
Rule readiness: ready

- Outcome: Sincronização do handoff: proteger a posse humana contra eventos fora de ordem e divergência entre sistemas.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: transferencia-cw
- Write paths: lib/integrations/providers/chatwoot/handoff.ts, tests/unit/agrelli/transferencia-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-TRANSFERENCIA-CW-1: atualizar responsabilidade e silenciar envio autônomo; AC-TRANSFERENCIA-CW-2: não devolver à IA e abrir reconciliação se a ordem for incerta.
- Stop: Caso o contrato não possa distinguir as condições de AC-TRANSFERENCIA-CW-1 e AC-TRANSFERENCIA-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-TRANSFERENCIA-CW-1 de AC-TRANSFERENCIA-CW-2 na mesma versão antes de liberar transferencia-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/transferencia-cw.test.ts`. Ainda não executado. Exercitar «um humano assume em Chatwoot» e «chega evento antigo de desatribuição». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/handoff.ts`, implementar e validar o contrato BR-TRANSFERENCIA-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/transferencia-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-TRANSFERENCIA-CW e dos consumidores de transferencia-cw.

## Task 6.09: Entrega final no Chatwoot

- Depends on: 6.06, 6.08, 4.10
- Needs: 6.06 => privado-cw
- Needs: 6.08 => transferencia-cw
- Needs: 4.10 => entrega
Rule scenario: BR-ENVIO-CW => AC-ENVIO-CW-1
Rule scenario: BR-ENVIO-CW => AC-ENVIO-CW-2
Rule readiness: ready

- Outcome: Entrega final no Chatwoot: usar apenas conversa autorizada, saída final e recibo rastreável com audiência explícita.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: envio-cw
- Write paths: lib/channels/adapters/chatwoot.ts, lib/channels/index.ts, tests/unit/agrelli/envio-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-ENVIO-CW-1: somente o texto final segue ao receptor correto; AC-ENVIO-CW-2: recuperar o recibo, sem novo envio ou avanço sobre mensagem inconclusiva.
- Stop: Caso o contrato não possa distinguir as condições de AC-ENVIO-CW-1 e AC-ENVIO-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ENVIO-CW-1 de AC-ENVIO-CW-2 na mesma versão antes de liberar envio-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/envio-cw.test.ts`. Ainda não executado. Exercitar «o modelo devolve partes e um texto final aprovado» e «a conexão cai depois da aceitação». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/channels/adapters/chatwoot.ts`, implementar e validar o contrato BR-ENVIO-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/envio-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ENVIO-CW e dos consumidores de envio-cw.

## Task 6.10: Prevenção de loops

- Depends on: 6.09
- Needs: 6.09 => envio-cw
Rule scenario: BR-ECO-CW => AC-ECO-CW-1
Rule scenario: BR-ECO-CW => AC-ECO-CW-2
Rule readiness: ready

- Outcome: Prevenção de loops: distinguir saída ecoada, bot, atendente e entrada pública de contato pela proveniência.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: eco-cw
- Write paths: lib/integrations/providers/chatwoot/echo.ts, tests/unit/agrelli/eco-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-ECO-CW-1: correlacionar e atualizar estado sem disparar IA; AC-ECO-CW-2: não descartar pelo texto, admitir como entrada.
- Stop: Caso o contrato não possa distinguir as condições de AC-ECO-CW-1 e AC-ECO-CW-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ECO-CW-1 de AC-ECO-CW-2 na mesma versão antes de liberar eco-cw.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/eco-cw.test.ts`. Ainda não executado. Exercitar «o webhook referencia uma saída já registrada» e «um contato envia texto igual à saída com outro ID e direção válida». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/echo.ts`, implementar e validar o contrato BR-ECO-CW na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/eco-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ECO-CW e dos consumidores de eco-cw.

## Task 6.11: Convivência entre os dois provedores

- Depends on: 6.10, 5.11
- Needs: 6.10 => eco-cw
- Needs: 5.11 => paridade-dc
Rule scenario: BR-CONVIVENCIA => AC-CONVIVENCIA-1
Rule scenario: BR-CONVIVENCIA => AC-CONVIVENCIA-2
Rule readiness: ready

- Outcome: Convivência entre os dois provedores: correlacionar observações de uma origem comum sem perder eventos legítimos.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md.
- Produces: convivencia
- Write paths: lib/integrations/synchronization/cross-provider.ts, tests/unit/agrelli/convivencia.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-CONVIVENCIA-1: exibir uma mensagem com duas proveniências e um efeito; AC-CONVIVENCIA-2: preservar observações separadas e reter disputa de resposta para revisão.
- Stop: Caso o contrato não possa distinguir as condições de AC-CONVIVENCIA-1 e AC-CONVIVENCIA-2, ou falte contrato Chatwoot da versão alvo, inboxes e remetentes sintéticos, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CONVIVENCIA-1 de AC-CONVIVENCIA-2 na mesma versão antes de liberar convivencia.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/convivencia.test.ts`. Ainda não executado. Exercitar «duas plataformas comprovam o mesmo ID nativo no mesmo escopo» e «há somente semelhança de corpo e horário». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/synchronization/cross-provider.ts`, implementar e validar o contrato BR-CONVIVENCIA na fronteira indicada; inverter a ordem de entrega e consultar o objeto e audiência pelo receptor isolado.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/convivencia.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CONVIVENCIA e dos consumidores de convivencia.

## Task 6.12: Migração por canal e conta

- Depends on: 6.11, 5.12
- Needs: 6.11 => convivencia
- Needs: 5.12 => corte-dc
Rule scenario: BR-CORTE-CW => AC-CORTE-CW-1
Rule scenario: BR-CORTE-CW => AC-CORTE-CW-2
Rule scenario: BR-CORTE-CW => AC-CORTE-CW-3
Rule readiness: ready

- Outcome: `corte-cw` entrega por organização, instalação, conta, inbox e canal a paridade do atendimento humano: histórico, autoria, atribuição, privacidade, mídia, posição, geração, posse, resposta humana e recibo, com autonomia desligada. O dossiê registra lacunas e prepara F12.15; a reversão da rota e a exclusividade de escritores têm provas próprias.
- Owner/resolver: Responsável Chatwoot. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato Chatwoot da versão alvo, histórico conciliável das rotas A e B, inboxes, remetentes, atendente e receptor sintéticos; docs/agrelli/plataforma/CHATWOOT.md e specs/chatwoot-typescript/spec.md. Provas privadas externas continuam limitadas a G4 e à audiência do recurso.
- Produces: corte-cw
- Write paths: lib/integrations/providers/chatwoot/transition.ts, tests/unit/agrelli/corte-cw.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: adapter:cw
- Acceptance: AC-CORTE-CW-1: permitir ensaio de A mantendo B no responsável anterior; AC-CORTE-CW-2: manter corte de A bloqueado sem desligar B. AC-CORTE-CW-3: reler uma entrada e uma resposta humana no receptor sintético correto, com autoria, posse, próximo passo e recibo, sem automação. Eco só reconcilia; replay não cria follow-up, histórico não dispara efeitos, evento fora de ordem não retira posse e nota privada não chega ao público. Conferir zero turno público de IA e zero envio autônomo; não usar esta prova como autorização de efeito ou exclusividade da ativação.
- Stop: Suspender se faltarem contrato da versão alvo, fixtures ou evidência de autoria, audiência ou posição exigida, ou se os três cenários forem indistinguíveis. Entrega incerta retém a rota afetada.
- Resume: Revalidar insumos e demonstrar os três ACs na mesma versão, com conciliação por rota, antes de liberar `corte-cw`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/corte-cw.test.ts`. Ainda não executado. Exercitar «a rota A está conciliada e B não», «existe entrega incerta em A» e «a rota A conserva o atendimento humano com a IA desligada». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/chatwoot/transition.ts`, implementar e validar o contrato BR-CORTE-CW na fronteira indicada; inverter a ordem de entrega e consultar objeto, audiência, posse e recibo pelo receptor isolado. Instrumentar admissões de IA, saídas autônomas e follow-ups para provar ausência, inclusive em replay.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/corte-cw.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CORTE-CW e dos consumidores de corte-cw.

## Task 7.01: Dossiê por identidade sustentada

- Depends on: 4.03, 5.08, 6.04, 0.11
- Needs: 0.11 => fluxo-copiloto-privado
- Needs: 4.03 => identidades
- Needs: 5.08 => contexto-dc
- Needs: 6.04 => thread-cw
Rule scenario: BR-PESSOA => AC-PESSOA-1
Rule scenario: BR-PESSOA => AC-PESSOA-2
Rule scenario: BR-PESSOA => AC-PESSOA-3
Rule readiness: ready

- Outcome: Dossiê por identidade sustentada: consolidar vínculos confirmados sem transformar coincidências técnicas em pessoa.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: pessoa
- Write paths: lib/atendimento/context/identity.ts, tests/unit/agrelli/pessoa.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Prova adicional AC-PESSOA-3: testar coincidência de nome e de telefone separadamente; sem vínculo confirmado, manter segregados os dois contatos, suas conversas e históricos. Repetir o controle positivo de vínculo confirmado.
- Acceptance: AC-PESSOA-1: projetar fatos comuns autorizados com evidência de vínculo; AC-PESSOA-2: não vincular cadastro nem revelar aplicação anterior.
- Stop: Caso o contrato não possa distinguir as condições de AC-PESSOA-1 e AC-PESSOA-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PESSOA-1 de AC-PESSOA-2 na mesma versão antes de liberar pessoa.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/pessoa.test.ts`. Ainda não executado. Exercitar «contato confirmado retorna em canal vinculado» e «o único indício é o navegador compartilhado». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/identity.ts`, implementar e validar o contrato BR-PESSOA na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/pessoa.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PESSOA e dos consumidores de pessoa.

## Task 7.02: Histórico permitido e ordenação

- Depends on: 7.01, 4.05
- Needs: 7.01 => pessoa
- Needs: 4.05 => midia
Rule scenario: BR-CRONOLOGIA => AC-CRONOLOGIA-1
Rule scenario: BR-CRONOLOGIA => AC-CRONOLOGIA-2
Rule readiness: ready

- Outcome: Histórico permitido e ordenação: ordenar fatos por relógio de origem e desempate estável, marcando qualidade e revisão.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: cronologia
- Write paths: lib/atendimento/context/history.ts, tests/unit/agrelli/cronologia.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-CRONOLOGIA-1: apresentar versão efetiva com referência ao evento original; AC-CRONOLOGIA-2: sinalizar posição incerta em vez de inventar sequência comercial.
- Stop: Caso o contrato não possa distinguir as condições de AC-CRONOLOGIA-1 e AC-CRONOLOGIA-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CRONOLOGIA-1 de AC-CRONOLOGIA-2 na mesma versão antes de liberar cronologia.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/cronologia.test.ts`. Ainda não executado. Exercitar «uma edição chega depois da resposta» e «falta data de origem verificável». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/history.ts`, implementar e validar o contrato BR-CRONOLOGIA na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/cronologia.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CRONOLOGIA e dos consumidores de cronologia.

## Task 7.03: Resumo incremental por episódio

- Depends on: 7.02, 4.08
- Needs: 7.02 => cronologia
- Needs: 4.08 => demanda
Rule scenario: BR-DIGEST => AC-DIGEST-1
Rule scenario: BR-DIGEST => AC-DIGEST-2
Rule readiness: ready

- Outcome: Resumo incremental por episódio: versionar resumo por escopo e posição com referências recuperáveis.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: digest
- Write paths: lib/atendimento/context/digest.ts, tests/unit/agrelli/digest.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-DIGEST-1: retirar da lista aberta, manter histórico e atualizar posição uma vez; AC-DIGEST-2: invalidar derivados atingidos e reconstruir sem texto removido.
- Stop: Caso o contrato não possa distinguir as condições de AC-DIGEST-1 e AC-DIGEST-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-DIGEST-1 de AC-DIGEST-2 na mesma versão antes de liberar digest.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/digest.test.ts`. Ainda não executado. Exercitar «nova mensagem resolve uma objeção» e «a fonte anterior é anonimizada ou corrigida». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/digest.ts`, implementar e validar o contrato BR-DIGEST na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/digest.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-DIGEST e dos consumidores de digest.

## Task 7.04: Pacote de pré-atendimento

- Depends on: 7.03
- Needs: 7.03 => digest
Rule scenario: BR-PACOTE => AC-PACOTE-1
Rule scenario: BR-PACOTE => AC-PACOTE-2
Rule readiness: ready

- Outcome: Pacote de pré-atendimento: montar contexto somente leitura com finalidade, correlação, fatos permitidos, frescor e lacunas.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: pacote
- Write paths: lib/atendimento/context/packet.ts, tests/unit/agrelli/pacote.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-PACOTE-1: entregar pacote mínimo sem alterar estágio, agenda ou mensagens; AC-PACOTE-2: marcar parcial e oferecer esclarecimento ou humano, não inferir ausência.
- Stop: Caso o contrato não possa distinguir as condições de AC-PACOTE-1 e AC-PACOTE-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PACOTE-1 de AC-PACOTE-2 na mesma versão antes de liberar pacote.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/pacote.test.ts`. Ainda não executado. Exercitar «identidade confirmada tem histórico elegível» e «o provedor não responde». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/packet.ts`, implementar e validar o contrato BR-PACOTE na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/pacote.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PACOTE e dos consumidores de pacote.

## Task 7.05: Perguntas, respostas e objeções

- Depends on: 7.04
- Needs: 7.04 => pacote
Rule scenario: BR-PERGUNTAS => AC-PERGUNTAS-1
Rule scenario: BR-PERGUNTAS => AC-PERGUNTAS-2
Rule readiness: ready

- Outcome: Perguntas, respostas e objeções: identificar o assunto e evitar solicitar informação ainda válida já respondida.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: perguntas
- Write paths: lib/atendimento/context/questions.ts, tests/unit/agrelli/perguntas.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-PERGUNTAS-1: tratar a objeção pendente sem repetir a pergunta; AC-PERGUNTAS-2: considerar a revisão e confirmar apenas a dúvida restante.
- Stop: Caso o contrato não possa distinguir as condições de AC-PERGUNTAS-1 e AC-PERGUNTAS-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PERGUNTAS-1 de AC-PERGUNTAS-2 na mesma versão antes de liberar perguntas.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/perguntas.test.ts`. Ainda não executado. Exercitar «o histórico já informa tempo disponível» e «o contato retifica a disponibilidade». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/questions.ts`, implementar e validar o contrato BR-PERGUNTAS na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/perguntas.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PERGUNTAS e dos consumidores de perguntas.

## Task 7.06: Obrigações e compromissos

- Depends on: 7.04
- Needs: 7.04 => pacote
Rule scenario: BR-PROMESSAS => AC-PROMESSAS-1
Rule scenario: BR-PROMESSAS => AC-PROMESSAS-2
Rule readiness: ready

- Outcome: Obrigações e compromissos: registrar dono, próximo passo, prazo acordado e evidência de quitação.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: promessas
- Write paths: lib/atendimento/context/commitments.ts, tests/unit/agrelli/promessas.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-PROMESSAS-1: gerar obrigação aberta e visível ao responsável; AC-PROMESSAS-2: manter pendente e escalar, sem afirmar conclusão.
- Stop: Caso o contrato não possa distinguir as condições de AC-PROMESSAS-1 e AC-PROMESSAS-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PROMESSAS-1 de AC-PROMESSAS-2 na mesma versão antes de liberar promessas.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/promessas.test.ts`. Ainda não executado. Exercitar «a equipe promete verificar uma questão» e «a execução falha depois da promessa». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/commitments.ts`, implementar e validar o contrato BR-PROMESSAS na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/promessas.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PROMESSAS e dos consumidores de promessas.

## Task 7.07: Classificação com evidência

- Depends on: 7.04
- Needs: 7.04 => pacote
Rule scenario: BR-COMERCIAL => AC-COMERCIAL-1
Rule scenario: BR-COMERCIAL => AC-COMERCIAL-2
Rule scenario: BR-COMERCIAL => AC-COMERCIAL-3
Rule scenario: BR-COMERCIAL => AC-COMERCIAL-4
Rule readiness: ready

- Outcome: Classificação com evidência: distinguir aplicação, classificação, temperatura, validade e confirmação explícita de SQL.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `pacote`, avaliações versionadas com origem conhecida quando elegíveis, ou contexto mínimo autorizado com lacuna explícita; `docs/agrelli/plataforma/YASMIM.md` e `specs/contexto-relacionamento/spec.md`. Histórico nominal exige vínculo humano sustentado e concessão vigente sobre os registros. Usar fixtures autorizadas; cálculo, pesos e política real permanecem sob G5.
- Produces: comercial
- Write paths: lib/atendimento/context/commercial.ts, tests/unit/agrelli/comercial.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-COMERCIAL-1: manter SQL pendente e não anunciar aprovação; AC-COMERCIAL-2: registrar fonte e data internamente sem expor score; AC-COMERCIAL-3: comparar versões, alvo, origem, vigência e temperatura com vínculo sustentado e concessão vigente, sem reclassificar histórico nem carregar SQL a outra oportunidade; AC-COMERCIAL-4: manter contexto permitido e pendência na falta de regra aplicável ou histórico nominal elegível, sem revelar histórico restrito ou liberar efeito.
- Stop: suspender a liberação de `comercial` se faltar `pacote`, insumo ou prova para distinguir qualquer um de AC-COMERCIAL-1–4, inclusive o par vínculo/concessão. Uma ausência legítima de histórico elegível satisfaz o caso parcial de AC-COMERCIAL-4 quando demonstrada; a falta de evidência para provar esse caso ou os positivos não é uma projeção parcial válida.
- Resume: no mesmo candidato, provar AC-COMERCIAL-1–4: MQLS sem validação; confirmação vigente na oportunidade; comparação versionada sob vínculo e concessão; contexto permitido e pendência com regra ausente, vencida ou conflitante ou histórico inelegível. Para o acesso nominal, testar vínculo sem concessão e concessão sem vínculo, com o positivo dos dois presentes. Só então liberar `comercial`, sem exigir Typeform real nem efeitos.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/comercial.test.ts`. Ainda não executado. Exercitar os quatro AC e os contrastes de autorização descritos em Resume. Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/commercial.ts`, implementar e validar o contrato BR-COMERCIAL na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/comercial.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-COMERCIAL e dos consumidores de comercial.

## Task 7.08: Demanda e próxima ação

- Depends on: 7.06, 7.07
- Needs: 7.06 => promessas
- Needs: 7.07 => comercial
Rule scenario: BR-DONOS => AC-DONOS-1
Rule scenario: BR-DONOS => AC-DONOS-2
Rule readiness: ready

- Outcome: Demanda e próxima ação: projetar obrigações por demanda sem substituir suporte por intenção comercial.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `promessas` e `comercial`, inclusive projeção comercial parcial legítima, mais evidência autorizada da demanda, seu responsável, próximo passo e desfecho quando aplicável; `docs/agrelli/plataforma/YASMIM.md` e `specs/contexto-relacionamento/spec.md`.
- Produces: donos
- Write paths: lib/atendimento/context/demands.ts, tests/unit/agrelli/donos.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-DONOS-1: mostrar responsáveis separados e priorizar a pendência pertinente, inclusive com classificação ou histórico nominal indisponível; AC-DONOS-2: cancelar continuação somente da demanda cujo encerramento foi comprovado, preservando as demais. A projeção comercial parcial não substitui prova da demanda ou de seu desfecho.
- Stop: suspender a liberação de `donos` se faltar `promessas`, `comercial` ou evidência autorizada da demanda e do desfecho necessário para distinguir AC-DONOS-1/2. A ausência legítima de histórico comercial não suspende a projeção das obrigações comprovadas.
- Resume: confirmar ambos os insumos e, no mesmo candidato, provar AC-DONOS-1/2 com `comercial` parcial: demandas e donos continuam distintos, e só a demanda com encerramento comprovado perde sua continuação. Só então liberar `donos`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/donos.test.ts`. Ainda não executado. Exercitar interesses simultâneos e encerramento seletivo com `comercial` parcial, além do controle sem prova da demanda ou do desfecho. Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/demands.ts`, implementar e validar o contrato BR-DONOS na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/donos.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-DONOS e dos consumidores de donos.

## Task 7.09: Proveniência e validade por fato

- Depends on: 7.08
- Needs: 7.08 => donos
Rule scenario: BR-FRESCOR => AC-FRESCOR-1
Rule scenario: BR-FRESCOR => AC-FRESCOR-2
Rule readiness: ready

- Outcome: Proveniência e validade por fato: identificar fonte, revisão e incerteza de cada fato material, sem usar dados vencidos para efeitos.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: frescor
- Write paths: lib/atendimento/context/provenance.ts, tests/unit/agrelli/frescor.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Acceptance: AC-FRESCOR-1: usar a fonte proprietária e registrar a corroboração; AC-FRESCOR-2: não selecionar pela conveniência ou completar por inferência.
- Stop: Caso o contrato não possa distinguir as condições de AC-FRESCOR-1 e AC-FRESCOR-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-FRESCOR-1 de AC-FRESCOR-2 na mesma versão antes de liberar frescor.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/frescor.test.ts`. Ainda não executado. Exercitar «dois registros concordam mas só um é autoridade vigente» e «as fontes elegíveis divergem e a autoridade é indefinida». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/provenance.ts`, implementar e validar o contrato BR-FRESCOR na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/frescor.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-FRESCOR e dos consumidores de frescor.

## Task 7.10: Projeção específica por público

- Depends on: 7.05, 7.09, 2.05
- Needs: 7.05 => perguntas
- Needs: 7.09 => frescor
- Needs: 2.05 => tenant
Rule scenario: BR-PROJECAO => AC-PROJECAO-1
Rule scenario: BR-PROJECAO => AC-PROJECAO-2
Rule scenario: BR-PROJECAO => AC-PROJECAO-3
Rule scenario: BR-PROJECAO => AC-PROJECAO-4
Rule readiness: ready

- Outcome: Projeção específica por público: restringir campos antes do modelo e após ferramentas mesmo com catálogo ativo.
- Owner/resolver: CRM e operação comercial. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: histórico revisável e projeções com origem conhecida; docs/agrelli/plataforma/YASMIM.md e specs/contexto-relacionamento/spec.md.
- Produces: projecao
- Write paths: lib/atendimento/context/projection.ts, lib/agent-engine/agent/projecao.ts, tests/unit/agrelli/projecao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, docs/agrelli/plataforma/YASMIM.md
- Shared resources: docs:yasmim
- Prova adicional AC-PROJECAO-4: comparar a orientação concedida com a entrada do modelo e retornos de ferramentas do rascunho; só contexto publicável, sem nota, score, sessão privada ou dados do segundo caso. Parar se a filtragem ocorrer somente na saída.
- Acceptance: AC-PROJECAO-1: mostrar evidência sanitizada da sua carteira; AC-PROJECAO-2: não incluir marcadores internos, notas, regras de score ou IDs no contexto público; AC-PROJECAO-3: tratá-lo como dado sem autorização para mudar capacidades ou executar comandos.
- Stop: Caso o contrato não possa distinguir as condições de AC-PROJECAO-1 e AC-PROJECAO-2, ou falte histórico revisável e projeções com origem conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PROJECAO-1 de AC-PROJECAO-2 na mesma versão antes de liberar projecao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/projecao.test.ts`. Ainda não executado. Exercitar «o operador concedido pede origem de uma classificação» e «o cliente pergunta pelo mesmo mecanismo». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/context/projection.ts`, implementar e validar o contrato BR-PROJECAO na fronteira indicada; comparar a projeção entregue às três audiências e verificar ausência de escrita no pré-atendimento.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/projecao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PROJECAO e dos consumidores de projecao.

## Task 8.01: Porta de execução única

- Depends on: 0.07, 3.02
- Needs: 0.07 => agencia
- Needs: 3.02 => adapter
Rule scenario: BR-RUNTIME => AC-RUNTIME-1
Rule scenario: BR-RUNTIME => AC-RUNTIME-2
Rule scenario: BR-RUNTIME => AC-RUNTIME-3
Rule scenario: BR-RUNTIME => AC-RUNTIME-4
Rule readiness: ready

- Outcome: Porta de execução única: selecionar exatamente um runtime por organização, agente, canal, domínio e finalidade.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4 e specs/agentes-governados/spec.md. Testar uma rota Hermes e outra nativa como controles independentes.
- Produces: runtime
- Write paths: lib/agent-engine/runtimes/registry.ts, tests/unit/agrelli/runtime.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-RUNTIME-1: somente esse runtime pode admitir o pedido; AC-RUNTIME-2: preservar solicitação para revisão, não disparar ambos.
- Prova adicional AC-RUNTIME-3/4: somente o atendimento de Yasmim seleciona OpenChamber/OpenCode direto; variar agente e finalidade mantendo a menção no texto. Conferir o executor selecionado e zero chamadas aos excluídos. Prova de seleção não qualifica o transporte de F8.12.
- Stop: Caso o contrato não possa distinguir as condições de AC-RUNTIME-1 e AC-RUNTIME-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-RUNTIME-1 de AC-RUNTIME-2 na mesma versão antes de liberar runtime.
- RED command and observed failure: conforme o autor `ses_d844e8c8affeYcWxQFEeYLhqn5`, `TEST_LOAD_LOCAL_ENV=false node --v8-pool-size=2 node_modules/vitest/vitest.mjs run --config /repo/vitest.config.cts --configLoader bundle --pool threads --maxWorkers=1 --no-cache --reporter=verbose tests/unit/agrelli/runtime.test.ts`. Com a porta executável: 22 falhas de asserção (AC1: 3; AC2: 3; AC3: 12; AC4: 4) e 8 controles verdes. Limites da oferta e do retorno: novo RED com 11 falhas e 23 controles verdes. Bootstrap RED/GREEN 1/1 registrado à parte pelo autor, sem crédito aos AC.
- Mudança mínima: em `lib/agent-engine/runtimes/registry.ts`, implementar e validar o contrato BR-RUNTIME na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: segundo o autor, corrigir a leitura da admissão sem resultado opcional levou a 30/30; após reforçar minimização, retorno e revogação, 34/34 focais e 177/177 em 11 arquivos (143 regressões). AC1: somente Hermes vinculado recebe oferta, inclusive com concorrência e contrastes de identidade/escopo. AC2: conflito de igual autoridade fica para revisão com zero ofertas em ambas as ordens; regras idênticas não duplicam oferta. AC3: Yasmim elegível só na rota direta; interrupção ou retorno inválido permite consulta apenas à mesma identidade com chave, geração e correlação originais, sem fallback. Divergência mantém pendência; revogação impede operação ou exposição do retorno. AC4: outro agente ou finalidade conserva executor nativo ou Hermes, independentemente da menção. Tipos `--noEmit` e ESLint `--max-warnings 0` focais com saída 0 segundo o autor, sob `openchamber-heavy wait`/`claim` e sandbox D1; suíte geral não executada.
- Review candidate identity and reviewer: **aceite técnico D1 da Lead CRM · 2026-12-15.** `runtime`, AC-RUNTIME-1–4 no candidato `6ee1feff204febfc170327a2c8994ef61b6482956872a0d075ebc8c5ad736079`. PASS estático independente `ses_d843dc8efffevIx5Q1aZCaA1y4`: confrontou código, asserções, consumidores, escopo e quatro digests reconstituídos até F0.07 `385d4ac192846923cded2c513d8ca46b849f95780bbd3e74e31e5b5a2b67d0ff`; não observou a cronologia nem executou testes. Autor: entrada `f7e86fc7e3946fab90972d49252b51f06e53ddfef74f7b1a43a73ff2641bf2e2` e preflight de adições `d07371a4c5b796a8cf3310e48c1006bfb54559b9b4c6b0f4a0c7dc6382cd0991`. Registro `ses_d84a8d09affeNd1sUPnvCkCqOL`, consolidação operacional, despacho `omniroute/cx/gpt-6.2-sol#high` Standard.
- SHA-256 reconfirmados: [porta](../../../lib/agent-engine/runtimes/registry.ts) `2a3dc8dc99d7e28e906d9631b238599d435c18663cc5ca534aee69d19255af11`; [testes](../../../tests/unit/agrelli/runtime.test.ts) `0126d7a2127e1cdd95466745df3781fdb1a53d15f3d3e332e36afd7c907f0c2d`; manifesto `9f4fbfcce76ac8984486327656f30b0e1a05c699676e0a659e2633c0d41c94a5`. Os quatro hashes de código e testes dos insumos `agencia` e `adapter` também conferem com os aceites vigentes.
- **Limite e checkpoint.** CRM resolve autorização e injeta a verificação e o ledger; reserva demonstrada em memória, com transporte sintético. Sem prova de autenticação, durabilidade, produção ou transporte real (AC-RUNTIME-5/6 ficam em F8.12). Na composição futura, estado administrativo não pode revelar ao operador a existência de caso revogado; vale a [revalidação sem revelar recurso](../../../docs/agrelli/plataforma/PERMISSOES.md#verificação-no-servidor), inclusive para estados de revisão, pendência ou duplicidade. Somente F8.01 baixada; F8.02 ainda aguarda `rbac` de F2.04, cuja cadeia inclui `mfa`, `sessao` e `login`. Seus `Needs` de `runtime`, `migrador` e `transporte-dados` permanecem. Ver [qualificação sintética G3](design.md#g3--identidade-sessão-mfa-e-objetos-no-dev); não inferir adoção de provedor ou autorização de implementar.

## Task 8.02: Registro de agente externo

- Depends on: 8.01, 2.04, 1.05, 1.13
- Needs: 8.01 => runtime
- Needs: 2.04 => rbac
- Needs: 1.05 => migrador
- Needs: 1.13 => transporte-dados
Rule scenario: BR-EXTERNO => AC-EXTERNO-1
Rule scenario: BR-EXTERNO => AC-EXTERNO-2
Rule scenario: BR-EXTERNO => AC-EXTERNO-3
Rule readiness: ready

- Outcome: Registro de agente externo: constituir no CRM o vínculo operacional estável da única Yasmim por organização, com perfil previamente provisionado e identificável, preservando contrato e registro das outras rotas.
- Owner/resolver: CRM governa cadastro e seu recibo; responsável pelo executor provisiona o perfil e atesta seu escopo. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, referência inequívoca e prova autorizada da origem/identidade/escopo do perfil previamente provisionado, responsável, transporte controlado e versão do agente. D4 e BR-EXTERNO. Sessão por caso e saúde são verificações posteriores; a versão registrada não é a publicação de F8.14. A UI administrativa de F8.10 consome a leitura do cadastro via seu contrato.
- Produces: externo
- Write paths: lib/agent-engine/runtimes/external.ts, lib/persistence/migrations/yasmim-registration.sql, lib/persistence/migrations/yasmim-registration.ts, lib/persistence/migrations/yasmim-catalog.ts, lib/persistence/service/yasmim-admin.ts, workers/data-service.ts, tests/unit/agrelli/externo.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl, pglite:fixture, data:service, yasmim:config
- Composição proprietária: `yasmim-registration.ts` descreve a sucessora SQL com versão, digest e pré/pós-condições; `yasmim-catalog.ts` registra a sucessora no catálogo explícito de manutenção, após o prefixo aceito, para `migratePglite` sob posse exclusiva. A admissão normal em `workers/data-service.ts` confere o volume atestado, sem migrar, e compõe o catálogo/bind tipado de `yasmim-admin.ts` no `listenDataService` de F1.13. Colocar a composição no caminho consumido pelo CRM, sem autoativar listener, mudar transporte ou aceitar SQL/escopo de cliente. F8.13 estende essa mesma composição; F8.14/15 estendem apenas seu catálogo/bind de operações. Serializar catálogo, DDL, serviço e fixture com os demais escritores conforme as reservas; se a composição efetiva exigir outra escrita, voltar à Lead.
- Operações e consumidores: `yasmim.registration.register` e `yasmim.registration.read`, com `DataPort.lookupReceipt` sob a mesma autorização de recurso, servem F8.10/F8.13 e o vínculo consumido na cadeia de admissão. Persistir um único vínculo da Yasmim por organização, com finalidade, identidade de serviço, responsável, perfil, referência da evidência de origem e recibo no mesmo commit. Usar chave idempotente no escopo da operação e argumentos canônicos: repetição autorizada recupera o recibo, mesma chave com outra intenção conflita; outra organização sem concessão não descobre o registro. Consumidor usa somente `DataPort`, nunca handle ou SQL.
- Acceptance: AC-EXTERNO-1: mostrar cadastrada sem presumir saúde ou envio; AC-EXTERNO-2: não apresentar registro como agente operacional; AC-EXTERNO-3: corrida e replay do mesmo vínculo culminam em um registro e recibo, divergência não religa e acesso cruzado não revela existência. Provar instalação, atualização e repetição via porta autenticada depois de fechar e reabrir o mesmo volume sintético: mesmo vínculo e recibo, zero duplicação e negativa após revogação. Criação/onboarding/recuperação nativos não mudam esse cadastro; caso de controle mantém outra rota.
- Stop: Falta de `rbac`, perfil ou referência comprovável, escopo conflitante ou tentativa de usar a instalação/legado como atalho; conservar o estado e devolver motivo ao responsável autorizado. API de edição de perfil não é pré-condição.
- Resume: Após conciliar identidade, organização e fonte do perfil, provar os três contrastes na mesma versão antes de liberar `externo`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/externo.test.ts`. Ainda não executado. Exercitar «administrador registra Yasmim com perfil e versão» e «o perfil não está disponível». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/runtimes/external.ts`, implementar e validar o contrato BR-EXTERNO na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/externo.test.ts`. Ainda não executado. Exigir todos os AC vinculados, incluindo duas tentativas concorrentes e uma de outro escopo, e regressão das outras rotas após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-EXTERNO e dos consumidores de externo.

## Task 8.03: Contrato de entrada e retorno Hermes

- Depends on: 8.02, 3.08, 8.11
- Needs: 8.02 => externo
- Needs: 3.08 => recibo
- Needs: 8.11 => despacho
Rule scenario: BR-PONTE => AC-PONTE-1
Rule scenario: BR-PONTE => AC-PONTE-2
Rule scenario: BR-PONTE => AC-PONTE-3
Rule readiness: ready

- Outcome: Contrato de entrada e retorno Hermes: integrar apenas rotas Hermes pelo gateway nativo governado por Thor com pedido correlacionado, sem leitura direta de SessionDB.
- Owner/resolver: CRM e governança Thor. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; docs/agrelli/plataforma/HERMES.md e specs/agentes-governados/spec.md.
- Produces: ponte
- Write paths: lib/integrations/providers/hermes/adapter.ts, lib/integrations/providers/hermes/capabilities.ts, workers/agent-worker/main.ts, tests/unit/agrelli/ponte.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-PONTE-1: associar recibo ao pedido e aguardar resultado final; AC-PONTE-2: isolar o resultado sem publicar nem completar o pedido original.
- Prova adicional AC-PONTE-3: tentar dirigir o atendimento de Yasmim à ponte inclusive após timeout; zero chamadas ao gateway e nenhum recibo indevido. Usar outra rota Hermes autorizada como controle positivo. A saída `ponte` não é requisito para Yasmim.
- Composição: ligar o adapter de perfil à porta de F8.11 no worker somente para as rotas Hermes. Consumir a política comum de F8.04 pela porta, sem duplicá-la. Serializar a edição do worker com F8.12; testar a rota Hermes sem adapter direto e repetir os controles após integração, sem ativar o gateway real.
- Stop: Caso o contrato não possa distinguir as condições de AC-PONTE-1 e AC-PONTE-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-PONTE-1 de AC-PONTE-2 na mesma versão antes de liberar ponte.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/ponte.test.ts`. Ainda não executado. Exercitar «o gateway aceita perfil, missão e geração» e «retorno refere outra sessão ou perfil». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/hermes/adapter.ts`, implementar e validar o contrato BR-PONTE na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/ponte.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PONTE e dos consumidores de ponte.

## Task 8.04: Ferramentas de negócio do CRM

- Depends on: 8.02, 3.03
- Needs: 8.02 => externo
- Needs: 3.03 => capacidades
Rule scenario: BR-CONECTOR => AC-CONECTOR-1
Rule scenario: BR-CONECTOR => AC-CONECTOR-2
Rule scenario: BR-CONECTOR => AC-CONECTOR-3
Rule readiness: ready

- Outcome: Ferramentas de negócio do CRM: expor serviços de domínio delimitados ao recurso em vez de tokens, SQL ou publicação genérica.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4, catálogo do CRM e specs/agentes-governados/spec.md. A política comum pertence ao CRM; a adaptação de perfil Hermes fica separada em F8.03.
- Produces: conector
- Write paths: lib/agent-engine/runtimes/capabilities.ts, lib/mcp/tools/catalogo-servido.ts, tests/unit/agrelli/conector.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-CONECTOR-1: retornar a mesma projeção permitida pela API; AC-CONECTOR-2: recusar sem recuperar histórico adicional.
- Prova adicional AC-CONECTOR-3: executar os contrastes de recurso autorizado e alheio sem carregar a ponte. Conferir que a rota direta recebe apenas a projeção concedida, sem autoridade ou leitura adicional pelo catálogo.
- Stop: Caso o contrato não possa distinguir as condições de AC-CONECTOR-1 e AC-CONECTOR-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CONECTOR-1 de AC-CONECTOR-2 na mesma versão antes de liberar conector.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/conector.test.ts`. Ainda não executado. Exercitar «um pedido autorizado solicita resumo da conversa atual» e «o modelo propõe outro contato ou ferramenta não concedida». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/runtimes/capabilities.ts`, implementar e validar o contrato BR-CONECTOR na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/conector.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CONECTOR e dos consumidores de conector.

## Task 8.05: Continuidade privada e pública

- Depends on: 8.02, 4.04
- Needs: 8.02 => externo
- Needs: 4.04 => threads
Rule scenario: BR-SESSAO-AGENTE => AC-SESSAO-AGENTE-1
Rule scenario: BR-SESSAO-AGENTE => AC-SESSAO-AGENTE-2
Rule scenario: BR-SESSAO-AGENTE => AC-SESSAO-AGENTE-3
Rule scenario: BR-SESSAO-AGENTE => AC-SESSAO-AGENTE-4
Rule readiness: ready

- Outcome: Continuidade privada e pública: isolar por organização, conta, canal, interlocutor vinculado, conversa, episódio, audiência e finalidade, revalidando operador e concessão na sessão de equipe.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4 e specs/agentes-governados/spec.md. Duas organizações, dois contatos sintéticos e vínculos de conversa vigentes; o registro de agente não concede acesso.
- Produces: sessao-agente
- Write paths: lib/agent-engine/runtimes/session-binding.ts, tests/unit/agrelli/sessao-agente.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-SESSAO-AGENTE-1: recuperar continuidade pública legítima; AC-SESSAO-AGENTE-2: usar outra sessão, sem propagar conteúdo interno ao cliente.
- Prova adicional AC-SESSAO-AGENTE-3/4: retomar A após B e variar isoladamente cada dimensão, operador e revogação. Exigir vínculo opaco à sessão persistente correta ou negativa sem revelar existência, independentemente de nome ou telefone; não usar a ponte como armazenamento ou autoridade.
- Stop: Caso o contrato não possa distinguir as condições de AC-SESSAO-AGENTE-1 e AC-SESSAO-AGENTE-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-SESSAO-AGENTE-1 de AC-SESSAO-AGENTE-2 na mesma versão antes de liberar sessao-agente.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sessao-agente.test.ts`. Ainda não executado. Exercitar «uma conversa troca o identificador remoto mantendo vínculo comprovado» e «o operador inicia pedido interno sobre a mesma pessoa». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/runtimes/session-binding.ts`, implementar e validar o contrato BR-SESSAO-AGENTE na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/sessao-agente.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-SESSAO-AGENTE e dos consumidores de sessao-agente.

## Task 8.06: Admissão durável e recuperação

- Depends on: 8.05, 1.07, 3.08
- Needs: 8.05 => sessao-agente
- Needs: 1.07 => reserva
- Needs: 3.08 => recibo
Rule scenario: BR-ADMISSAO => AC-ADMISSAO-1
Rule scenario: BR-ADMISSAO => AC-ADMISSAO-2
Rule scenario: BR-ADMISSAO => AC-ADMISSAO-3
Rule scenario: BR-ADMISSAO => AC-ADMISSAO-4
Rule readiness: ready

- Outcome: Admissão durável e recuperação: manter obrigação até recibo durável e separar confirmação de admissão da conclusão.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4 e specs/agentes-governados/spec.md. Recuperar diretamente a correlação de recibo de F3.08, antes transitiva via F8.03; diferenciar admissão do turno e confirmação de efeito no provedor.
- Produces: admissao
- Write paths: lib/agent-engine/runtimes/admission.ts, lib/persistence/migrations/agent-admission.sql, tests/unit/agrelli/admissao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: persistencia:ddl
- Prova adicional AC-ADMISSAO-4: simular interrupção e consulta inconclusiva pela chave e geração originais; verificar obrigação durável após reabertura, responsável visível e nenhuma nova execução. Contrastar AC-ADMISSAO-1/3 com consulta conclusiva. Suspender se a geração, o escopo ou o executor não puderem ser confirmados e retomar apenas por reconciliação.
- Acceptance: AC-ADMISSAO-1: consultar a mesma chave e recuperar execução sem iniciar outra; AC-ADMISSAO-2: não declarar execução, conservar trabalho e sinalizar responsável; AC-ADMISSAO-3: consultar a geração admitida e recuperar o resultado em vez de abrir outra sessão.
- Stop: Caso o contrato não possa distinguir as condições de AC-ADMISSAO-1 e AC-ADMISSAO-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ADMISSAO-1 de AC-ADMISSAO-2 na mesma versão antes de liberar admissao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/admissao.test.ts`. Ainda não executado. Exercitar «o retorno se perde antes do CRM registrar a admissão» e «somente o modo external está selecionado sem receptor». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/runtimes/admission.ts`, implementar e validar o contrato BR-ADMISSAO na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/admissao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ADMISSAO e dos consumidores de admissao.

## Task 8.07: Autoridade efetiva por turno

- Depends on: 8.04, 8.06
- Needs: 8.04 => conector
- Needs: 8.06 => admissao
Rule scenario: BR-CONCESSAO => AC-CONCESSAO-1
Rule scenario: BR-CONCESSAO => AC-CONCESSAO-2
Rule scenario: BR-CONCESSAO => AC-CONCESSAO-3
Rule readiness: ready

- Outcome: Autoridade efetiva por turno: intersectar concessões do principal, do recurso, do canal, do agente e do executor no uso.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4, PERMISSOES.md e specs/agentes-governados/spec.md. Injetar revogação entre leitura, geração e retorno.
- Produces: concessao
- Write paths: lib/agent-engine/runtimes/grants.ts, tests/unit/agrelli/concessao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-CONCESSAO-1: listar e executar só a consulta elegível; AC-CONCESSAO-2: negar a chamada antiga sem mutação.
- Prova adicional AC-CONCESSAO-3: revalidar no CRM identidade, elegibilidade, posse, audiência e permissão ao usar ferramentas e revelar o resultado. Variar cada veto isoladamente; negar acesso mesmo em sessão ativa, sem promover o executor a dono público.
- Stop: Caso o contrato não possa distinguir as condições de AC-CONCESSAO-1 e AC-CONCESSAO-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CONCESSAO-1 de AC-CONCESSAO-2 na mesma versão antes de liberar concessao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/concessao.test.ts`. Ainda não executado. Exercitar «a consulta está concedida e a proposta não» e «uma permissão é removida após listar as ferramentas». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/runtimes/grants.ts`, implementar e validar o contrato BR-CONCESSAO na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/concessao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CONCESSAO e dos consumidores de concessao.

## Task 8.08: Inventário efetivo de capacidades

- Depends on: 8.07, 3.10
- Needs: 8.07 => concessao
- Needs: 3.10 => saude
Rule scenario: BR-DIAGNOSTICO => AC-DIAGNOSTICO-1
Rule scenario: BR-DIAGNOSTICO => AC-DIAGNOSTICO-2
Rule readiness: ready

- Outcome: Inventário efetivo de capacidades: diferenciar instalado, configurado, concedido, disponível, testado e observado com origem e data.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4 e specs/agentes-governados/spec.md. Não transportar prova de disponibilidade entre executores.
- Produces: diagnostico
- Write paths: lib/agent-engine/runtimes/diagnostics.ts, app/api/v1/ai/diagnostics/route.ts, tests/unit/agrelli/diagnostico.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-DIAGNOSTICO-1: mostrar o resultado sintético, sem alegar escrita real; AC-DIAGNOSTICO-2: mostrar desconhecido, sem recorrer a credenciais ou histórico bruto.
- Stop: Caso o contrato não possa distinguir as condições de AC-DIAGNOSTICO-1 e AC-DIAGNOSTICO-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-DIAGNOSTICO-1 de AC-DIAGNOSTICO-2 na mesma versão antes de liberar diagnostico.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/diagnostico.test.ts`. Ainda não executado. Exercitar «a API foi testada em simulação» e «o runtime não fornece evidência atual». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/runtimes/diagnostics.ts`, implementar e validar o contrato BR-DIAGNOSTICO na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/diagnostico.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-DIAGNOSTICO e dos consumidores de diagnostico.

## Task 8.09: Autonomia por ação

- Depends on: 8.07, 4.10
- Needs: 8.07 => concessao
- Needs: 4.10 => entrega
Rule scenario: BR-AUTONOMIA => AC-AUTONOMIA-1
Rule scenario: BR-AUTONOMIA => AC-AUTONOMIA-2
Rule readiness: ready

- Outcome: Autonomia por ação: avaliar nível de zero a cinco por operação e versão sem ignorar veto de canal.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4 e specs/agentes-governados/spec.md. O piloto privado não autoriza mudança de nível ou publicação.
- Produces: autonomia
- Write paths: lib/ai/agents/operation.ts, lib/agent-engine/runtimes/autonomy.ts, tests/unit/agrelli/autonomia.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-AUTONOMIA-1: liberar resposta privada sem ferramenta de publicação; AC-AUTONOMIA-2: vetar o efeito independentemente do nível.
- Stop: Caso o contrato não possa distinguir as condições de AC-AUTONOMIA-1 e AC-AUTONOMIA-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-AUTONOMIA-1 de AC-AUTONOMIA-2 na mesma versão antes de liberar autonomia.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/autonomia.test.ts`. Ainda não executado. Exercitar «uma conta permite copiloto nível dois» e «uma solicitação de nível cinco encontra bloqueio de consentimento». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/agents/operation.ts`, implementar e validar o contrato BR-AUTONOMIA na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/autonomia.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-AUTONOMIA e dos consumidores de autonomia.

## Task 8.10: Administração da Yasmim

- Depends on: 8.02, 8.08, 8.09, 8.13, 8.14, 8.15, 8.16
- Needs: 8.02 => externo
- Needs: 8.08 => diagnostico
- Needs: 8.09 => autonomia
- Needs: 8.13 => config-yasmim
- Needs: 8.14 => versao-yasmim-conferida
- Needs: 8.15 => transicoes-yasmim
- Needs: 8.16 => consumo-yasmim
Rule scenario: BR-ADMIN-AGENTE => AC-ADMIN-AGENTE-1
Rule scenario: BR-ADMIN-AGENTE => AC-ADMIN-AGENTE-2
Rule scenario: BR-ADMIN-AGENTE => AC-ADMIN-AGENTE-5
Rule readiness: ready

- Outcome: Administração da Yasmim: compor na entrada administrativa os estados de cadastro, configuração, simulação, publicação, diagnóstico e transição, mantendo consulta e suspensão por escopo, ator e versão. Usar os contratos das tarefas produtoras; não duplicar decisões no painel.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4, PERMISSOES.md e specs/agentes-governados/spec.md. A entrada pode compartilhar a navegação de IA/Admin, mas deve distinguir explicitamente o agente legado da Yasmim e estados vazios, revogados e indisponíveis. O controle negativo sobre perfil Hermes não torna a ponte requisito do atendimento.
- Produces: admin-agente
- Write paths: app/app/ai/agents/page.tsx, app/api/v1/ai/yasmim/route.ts, components/agents/RuntimePanel.tsx, tests/unit/agrelli/admin-agente.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: ui:piloto
- Entrada e autoridade: painel em `/app/ai/agents` e acesso direto à rota CRM proposta `/api/v1/ai/yasmim`, sem aproveitar mutações do cadastro legado. GET valida a operação de consulta, POST aceita somente uma ação tipada da lista abaixo. Antes de ler, escrever ou revelar recibo, o servidor verifica sessão vigente, papel/MFA conforme política, concessão da ação e organização/recurso resolvidos no servidor. Revalidar no serviço de dados e antes de retornar. Estado da UI, ID do cliente e acesso ao cadastro legado não conferem concessão.
- GET — `yasmim.registration.read` (F8.02), `yasmim.config.read` (F8.13), `yasmim.publication.read` (F8.14), `yasmim.lifecycle.read` (F8.15), diagnóstico/consumo de F8.08/16 e `DataPort.lookupReceipt` no recurso autorizado. Mostrar cadastro sem vigência, rascunho, vínculo publicado e atestado ou indisponível, transição, cobertura de consumo e próximo passo.
- POST — `yasmim.registration.register` (F8.02), `yasmim.config.save` (F8.13), `yasmim.publication.simulate`, `yasmim.publication.approve`, `yasmim.publication.publish` (F8.14) e `yasmim.lifecycle.suspend`, `yasmim.lifecycle.reactivate`, `yasmim.lifecycle.rollback` (F8.15). Simulação sintética sem efeito; decisão e publicação vinculadas à revisão exata. O painel usa essas operações e relê os recibos respectivos. Diagnóstico usa os contratos F8.08/16, sem recorrer ao cadastro legado ou gravar no executor.
- Acceptance: AC-ADMIN-AGENTE-1: cancelar saídas correspondentes em controle simulado preservando diagnóstico e outras rotas; AC-ADMIN-AGENTE-2: não alterar o perfil via privilégio do CRM. AC-ADMIN-AGENTE-5: para cada leitura e ação, contrastar administrador no escopo com sessão sem concessão, revogada ou de outra organização, pelo painel e pelo acesso direto. Confrontar cadastro legado (inclusive disponível) com vínculo efetivo atestado; rascunho, cadastro ou simulação isolados não liberam uso. Mostrar decisão/recibo, auditoria sanitizada e próximo passo só onde autorizados. `admin-agente` comprova a entrada montada para F9.12; não exige chat administrativo F9.01.
- Stop: Caso o contrato não possa distinguir as condições de AC-ADMIN-AGENTE-1 e AC-ADMIN-AGENTE-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ADMIN-AGENTE-1 de AC-ADMIN-AGENTE-2 na mesma versão antes de liberar admin-agente.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/admin-agente.test.ts`. Ainda não executado. Exercitar «administrador suspende envio de SMS» em controle simulado, «usuário tenta alterar a versão do perfil Hermes pelo painel» e a matriz autenticada de AC-ADMIN-AGENTE-5. Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `app/app/ai/agents/page.tsx`, implementar e validar o contrato BR-ADMIN-AGENTE na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/admin-agente.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ADMIN-AGENTE e dos consumidores de admin-agente.

## Task 8.11: Exclusividade entre consumidores

- Depends on: 8.06, 8.09, 4.07
- Needs: 8.06 => admissao
- Needs: 8.09 => autonomia
- Needs: 4.07 => rajada
Rule scenario: BR-DESPACHO => AC-DESPACHO-1
Rule scenario: BR-DESPACHO => AC-DESPACHO-2
Rule scenario: BR-DESPACHO => AC-DESPACHO-3
Rule readiness: ready

- Outcome: Exclusividade entre consumidores: correlacionar despacho e obrigação durável antes de concluir o evento, sem perda por external.
- Owner/resolver: CRM, conforme D4. Thor governa somente o lado Hermes.
- Inputs: identidade de serviço sintética, transporte controlado e versão do agente; D4 e specs/agentes-governados/spec.md. Porta com executores instrumentados, incluindo ausência da ponte; integração direta qualificada separadamente em F8.12.
- Produces: despacho
- Write paths: lib/agent-engine/edge/crm/drain.ts, lib/ai/dispatcher/index.ts, workers/agent-worker/main.ts, tests/unit/agrelli/despacho.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-DESPACHO-1: uma única admissão compatível avança e a concorrente não publica; AC-DESPACHO-2: manter obrigação visível e não fazer fallback de runtime por conta própria.
- Prova adicional AC-DESPACHO-3: disputar o mesmo turno por consumidores e replay; exigir obrigação antes do despacho, apenas o executor selecionado, uma execução no caso admitido e nenhuma chamada alternativa mesmo com timeout. Confirmar por contadores de cada motor e consulta após interrupção.
- Composição: fornecer no worker a porta de injeção para F8.03 e F8.12 em paralelo lógico, nunca dois executores do mesmo turno. Na ausência do adapter selecionado, reter a obrigação sem chamar outro; o caminho legado de `external` não atesta admissão.
- Stop: Caso o contrato não possa distinguir as condições de AC-DESPACHO-1 e AC-DESPACHO-2, ou falte identidade de serviço sintética, transporte controlado e versão do agente, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-DESPACHO-1 de AC-DESPACHO-2 na mesma versão antes de liberar despacho.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/despacho.test.ts`. Ainda não executado. Exercitar «o mesmo evento é disputado pelos motores interno e externo» e «o motor escolhido está indisponível». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/edge/crm/drain.ts`, implementar e validar o contrato BR-DESPACHO na fronteira indicada; interromper o retorno e reconsultar a correlação, o runtime e a geração da execução.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/despacho.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-DESPACHO e dos consumidores de despacho.

## Task 8.12: Qualificação da rota direta de Yasmim

- Depends on: 8.11, 8.07, 8.05, 8.14, 8.15, 8.16
- Needs: 8.11 => despacho
- Needs: 8.07 => concessao
- Needs: 8.05 => sessao-agente
- Needs: 8.14 => versao-yasmim-conferida
- Needs: 8.15 => transicoes-yasmim
- Needs: 8.16 => consumo-yasmim
Rule scenario: BR-RUNTIME => AC-RUNTIME-5
Rule scenario: BR-RUNTIME => AC-RUNTIME-6
Rule readiness: ready

- Outcome: Qualificar a execução direta OpenChamber/OpenCode do atendimento de Yasmim pela porta comum. O adapter liga pedido, consulta e retorno ao vínculo autorizado; não reimplementa seleção, armazenamento da obrigação, política ou envio.
- Owner/resolver: CRM responde pela integração; proprietário da interface confirma capacidades da versão efetiva. Divergências ou ausência de suporte voltam à Lead.
- Inputs: [D4](design.md#d4--colaboração-não-é-autonomia), [BR-RUNTIME](specs/agentes-governados/spec.md#requirement-porta-de-execução-única), controles F8.01/02/04/06 da cadeia, versão conferida para esse perfil e escopo, orçamento sintético aprovado, duas identidades sintéticas e ambiente isolado autorizado. Primeiro identificar versão, interface suportada, autenticação, vínculo, consulta correlacionada e recuperação reais. Nenhum endpoint, método, garantia de sessão ou recibo está presumido.
- Produces: rota-direta-yasmim
- Write paths: lib/agent-engine/runtimes/yasmim-direct.ts, workers/agent-worker/main.ts, tests/unit/agrelli/yasmim-direct.test.ts
- Exclusions: lib/integrations/providers/hermes, lib/agent-engine/runtimes/admission.ts, lib/agent-engine/runtimes/registry.ts, lib/channels, docs, openspec
- Shared resources: executor:yasmim-sintetico
- Composição: ligar só o adapter direto à porta de F8.11 no worker, sem importar a ponte. Consumir `versao-yasmim-conferida` por leitura do proprietário e aplicar suspensão e orçamento antes de oferecer o turno; comparar concessão, versão efetiva e evidência de instruções/referências na admissão e no retorno, preservando a reconciliação da obrigação original. Mesma seleção sem essa evidência não basta. Serializar o caminho de escrita compartilhado com F8.03 sem tornar um adapter pré-requisito do outro. Revalidar seleção, ausência de fallback e regressões dos dois vínculos quando reunidos.
- Acceptance: AC-RUNTIME-5 exige prova pela fronteira suportada na versão identificada, recibo durável recuperado após interrupção, um único turno na sessão certa, resultado correlacionado, seleção efetiva do perfil/provedor/modelo/variante aplicável e zero chamadas a Hermes/OpenBot. AC-RUNTIME-6 exige recusa de aptidão sem evidência atual e obrigação incerta preservada, sem nova execução. Comparar chave, geração, autorização, sessão e contadores; nenhum envio. Dublê só prova o contrato local, não a integração.
- Stop: Sem evidência de interface, escopo, instalação existente utilizável e ensaio autorizado, parar antes de implementar. Sem consulta durável ou isolamento demonstrado, não liberar a saída. Não instalar, usar dados reais, improvisar transporte, ler bancos do executor, redirecionar rotas nem repetir tentativa incerta.
- Resume: Revalidar capacidade suportada, recursos isolados e manifesto exato com preflight; repetir os dois contrastes no mesmo candidato e exigir análise independente. Ausência de suporte requer retorno à Lead, não decisão unilateral de arquitetura.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/yasmim-direct.test.ts` para perda do retorno e falta de prova; verificar falha comportamental antes do adapter mínimo e repetir após implementação. Vincular ensaio adicional da versão suportada ao candidato, registrando comando autorizado e recibos sanitizados. Não executado.

## Task 8.13: Configuração versionada da Yasmim

- Depends on: 8.02, 3.03, 1.05
- Needs: 8.02 => externo
- Needs: 3.03 => capacidades
- Needs: 1.05 => migrador
Rule scenario: BR-YASMIM-CONFIG => AC-YASMIM-CONFIG-1
Rule scenario: BR-YASMIM-CONFIG => AC-YASMIM-CONFIG-2
Rule readiness: ready

- Outcome: Preparar rascunho persistente, identificável e revisável da configuração da única Yasmim. Administração e publicação leem a revisão e as referências permitidas; salvar rascunho não afeta a versão vigente.
- Owner/resolver: CRM/Governança de IA; responsável do executor atesta seleção e parâmetros suportados; responsáveis de produto, operação e segurança definem valores e concessões de seus escopos.
- Inputs: [D4](design.md#gestão-da-única-yasmim), BR-YASMIM-CONFIG, RBAC, dois escopos sintéticos, fontes versionadas/autorizadas e política aplicável. Referências sintéticas exercitam os contratos de projeção F7.10 e conhecimento curado F10.10 sem exigir operação dessas fontes. Nenhum orçamento, horário ou perfil é inferido.
- Produces: config-yasmim
- Write paths: lib/ai/agents/yasmim-config.ts, lib/persistence/migrations/yasmim-config.sql, lib/persistence/migrations/yasmim-config.ts, lib/persistence/migrations/yasmim-catalog.ts, lib/persistence/service/yasmim-admin.ts, tests/unit/agrelli/yasmim-config.test.ts
- Exclusions: supabase, lib/database.types.ts, lib/channels, docs, openspec
- Shared resources: persistencia:ddl, pglite:fixture, data:service, yasmim:config
- Operações e estado: `yasmim.config.save` e `yasmim.config.read` via catálogo/bind do proprietário de F8.02, consumidas pela Administração e F8.14. Persistir, por vínculo/organização/escopo e revisão, instruções e referências versionadas, digest do CRM, autoria, diff e recibo. Salvar compara a revisão esperada e confirma estado/auditoria/recibo em unidade atômica. A sucessora do catálogo declara também os registros de simulação, aprovação/publicação e vigência por escopo e transições com recibos consumidos por F8.14/15; não lhes concede autoridade nem inventa vigência inicial. O catálogo conserva o prefixo aceito de F8.02; a manutenção e admissão reusam a composição, sem novo volume ou writer.
- Acceptance: AC-YASMIM-CONFIG-1/2 em operação autenticada sob organização resolvida no servidor. Exercitar diff, segredo só por referência, fonte inativa, variante sem suporte, referência de outro escopo, concessão insuficiente e falta de política obrigatória. Provar instalação, atualização, repetição após fechar e reabrir o mesmo volume e isolamento entre organizações: mesma revisão e recibo na porta do proprietário, sem mudar a vigência. Distinguir recusa de indisponibilidade sem vazamento.
- Stop: Sem referência, dono, isolamento ou valores aprovados necessários ao teste, suspender o recorte atingido. A sucessora é registrada em `yasmim-catalog.ts` para manutenção explícita por `migratePglite`; ligar o consumidor real sem ampliar as reservas. SQL solto ou fixture de repositório não prova instalação.
- Resume: Revalidar vínculo, origem, referências, preflight e reserva do schema. Provar contrastes e regressão da configuração vigente nos mesmos bytes.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/yasmim-config.test.ts`; registrar falha comportamental, prova de persistência e regressão. Não executado.

## Task 8.14: Teste e publicação verificável da configuração

- Depends on: 8.13, 8.07
- Needs: 8.13 => config-yasmim
- Needs: 8.07 => concessao
Rule scenario: BR-YASMIM-PUBLICACAO => AC-YASMIM-PUBLICACAO-1
Rule scenario: BR-YASMIM-PUBLICACAO => AC-YASMIM-PUBLICACAO-2
Rule readiness: ready

- Outcome: Aprovar e publicar no CRM uma revisão exata para escopo delimitado após simulação e conferência efetiva do perfil provisionado. Fornecer à F8.12 identidade, versão, seleção, escopo e evidência de readback; qualificar o turno continua com F8.12.
- Owner/resolver: CRM/Governança de IA responde pela decisão, auditoria e estado efetivo; responsável do executor atesta a interface suportada e o readback; operador autorizado aprova a publicação no escopo.
- Inputs: BR-YASMIM-PUBLICACAO, candidato por revisão/digest, comparação sintética, decisão humana e prova suportada de leitura do perfil e da seleção na versão efetiva do executor. Esta qualificação da configuração não depende de produzir um turno integrado de F8.12; dublê e catálogo não bastam. Valores e envelope do ensaio vêm de autorização própria.
- Produces: versao-yasmim-conferida
- Write paths: lib/ai/agents/yasmim-publication.ts, lib/persistence/service/yasmim-admin.ts, tests/unit/agrelli/yasmim-publication.test.ts
- Exclusions: supabase, lib/channels, lib/agent-engine/runtimes/yasmim-direct.ts, docs, openspec
- Shared resources: yasmim:config, data:service, pglite:fixture, executor:yasmim-sintetico
- Operações e estado: `yasmim.publication.simulate`, `.approve`, `.publish` e `.read` no catálogo/bind do proprietário. Operações de escrita persistem, respectivamente, comparação sintética, decisão humana da revisão exata e vigência condicionada à releitura suportada, com fato, auditoria e recibo por commit. Releitura externa ocorre fora da transação; no commit validar a identidade, a revisão, a concessão e o escopo ainda atuais antes de aplicar a evidência. F8.10 consulta estado/recibo e F8.12/F8.15 consomem somente a publicação conferida. Recibo local comprova o que foi decidido e gravado; não confirma efeito no executor.
- Acceptance: AC-YASMIM-PUBLICACAO-1/2. Comparar revisões, editar após aprovação e repetir o comando autorizado após fechar e reabrir o mesmo volume: mesmos recibos, histórico e vigência, sem nova publicação. Contrastar versão exata com perfil/modelo/variante iguais e instruções ou referências efetivas diferentes ou sem evidência verificável: indisponível, sem admissão. Digest local vincula bytes e referências autorizadas do CRM; somente evidência suportada da versão/escopo do executor atesta os identificadores imutáveis das instruções e referências que ele aplica. Distinguir atestação da configuração de observação do turno; preservar histórico e zero trabalho de entrega, sem editar instalação.
- Stop: Sem aprovação, isolamento ou fonte suportada, não publicar como efetiva. Se a prova só for possível executando o turno que esta própria saída condiciona, devolver à Lead, sem API inventada ou ciclo.
- Resume: Obter evidência suportada e atual do perfil, versão, seleção, instruções e referências aplicadas no escopo; conferir decisão, recibo e vigência no mesmo candidato após reabertura.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/yasmim-publication.test.ts`; guardar simulação separada do readback da configuração. Não executado.

## Task 8.15: Suspensão, reativação e reversão da Yasmim

- Depends on: 8.14, 8.06
- Needs: 8.14 => versao-yasmim-conferida
- Needs: 8.06 => admissao
Rule scenario: BR-ADMIN-AGENTE => AC-ADMIN-AGENTE-3
Rule scenario: BR-ADMIN-AGENTE => AC-ADMIN-AGENTE-4
Rule readiness: ready

- Outcome: Expor transições autorizadas, auditáveis e idempotentes com contenção efetiva no CRM. Preservar obrigação, geração, sessão, versão, titular e correlação originais. Reversão é nova decisão de configuração.
- Owner/resolver: CRM/Atendimento e administrador autorizado; responsável do executor confere a compatibilidade atual. O titular humano conserva o próximo passo do caso.
- Inputs: D4, BR-ADMIN-AGENTE, versões e escopos sintéticos, obrigação em curso e outro escopo elegível como controle. Reusar decisão, readback e concessões da publicação e de F8.07; não acessar armazenamento do executor.
- Produces: transicoes-yasmim
- Write paths: lib/ai/agents/yasmim-lifecycle.ts, lib/persistence/service/yasmim-admin.ts, tests/unit/agrelli/yasmim-lifecycle.test.ts
- Exclusions: supabase, lib/channels, lib/agent-engine/runtimes/admission.ts, docs, openspec
- Shared resources: yasmim:config, data:service, pglite:fixture, executor:yasmim-sintetico
- Operações e estado: `yasmim.lifecycle.suspend`, `.reactivate`, `.rollback` e `.read` no proprietário, consumidas por F8.10 e pela contenção de F8.12. Persistir decisão, razão, autor, vínculo e versão, vigência anterior/resultante, referência à obrigação original e próximo responsável, com auditoria e recibo no mesmo commit. Reativação/reversão repetem o contraste de publicação conferida de F8.14 e reconciliam pela correlação original; não há efeito no executor dentro da transação.
- Acceptance: AC-ADMIN-AGENTE-3/4. Suspender com sessão ativa, obrigação incerta ou retorno tardio; conter antes de admissão/revelação/efeito, mantendo trilha e responsável sem afetar o controle. Reativar/reverter só com decisão, releitura e concessões válidas. Repetir após fechar e reabrir o mesmo volume e recuperar o mesmo estado e recibo sob autorização vigente; verificar falta de acesso após revogação. Provar que não reexecuta turno incerto, resgata concessão revogada ou libera versão meramente cadastrada.
- Stop: Não reativar com resultado externo incerto ou versão divergente. Se a fronteira comum exigir mudança na admissão ou outro escritor, devolver à Lead sem migrar sessão ou repetir efeito.
- Resume: Reconciliar a obrigação pela chave e geração originais e revalidar versão, escopo e autorização; provar contraste e trilha nos mesmos bytes.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/yasmim-lifecycle.test.ts`; comparar contadores de ofertas e efeitos, inclusive escopo controle. Não executado.

## Task 8.16: Consumo e diagnóstico versionado da Yasmim

- Depends on: 8.08, 8.14
- Needs: 8.08 => diagnostico
- Needs: 8.14 => versao-yasmim-conferida
Rule scenario: BR-DIAGNOSTICO => AC-DIAGNOSTICO-3
Rule readiness: ready

- Outcome: Fornecer à Administração a visão de consumo e disponibilidade por versão e etapa, e a decisão testável de admissão por orçamento obrigatório no escopo.
- Owner/resolver: CRM/Governança de IA; executor atesta unidade, fonte e cobertura; responsável pelo orçamento decide janela, limite e notificação. Atendimento recebe motivo sanitizado e próximo passo.
- Inputs: inventário F8.08, versão conferida, orçamento sintético e retornos controlados para medida completa, estimativa identificada e dado ausente. Autoridade de F8.07; nenhum preço ou teto herdado por inferência.
- Produces: consumo-yasmim
- Write paths: lib/agent-engine/runtimes/yasmim-usage.ts, app/api/v1/ai/diagnostics/route.ts, tests/unit/agrelli/yasmim-usage.test.ts
- Exclusions: supabase, lib/channels, lib/agent-engine/runtimes/yasmim-direct.ts, docs, openspec
- Shared resources: none
- Acceptance: AC-DIAGNOSTICO-3. Exibir cobertura, fonte, data, moeda quando aplicável, conta e modelo/versão vinculados; distinguir admissão, espera, resultado e erro. Auxiliares só quando mensuráveis. Com limite obrigatório excedido ou inverificável, provar zero novas ofertas afetadas e diagnóstico autorizado, sem vazar segredo ou conteúdo.
- Stop: Sem como aplicar limite obrigatório na admissão, manter o recorte inoperante e responsável visível. Não derivar dado de métricas do legado.
- Resume: Conciliar fonte e autoridade e repetir o contraste entre orçamento permissivo e veto; serializar a escrita na rota com F8.08; dado observado exige comprovar origem na execução efetiva.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/yasmim-usage.test.ts`. Não executado.

## Task 8.17: Perfis e provisionamento de especialistas

- Depends on: 8.02, 2.05, 3.08, 1.05, 2.12
- Needs: 2.12 => entrada-dev-autenticada
- Needs: 8.02 => externo
- Needs: 2.05 => tenant
- Needs: 3.08 => recibo
- Needs: 1.05 => migrador
Rule scenario: BR-PERFIL-OC => AC-PERFIL-OC-1
Rule scenario: BR-PERFIL-OC => AC-PERFIL-OC-2
Rule readiness: ready

- Outcome: Persistir e reler a revisão desejada de cada especialista e o estado do pedido de provisionamento.
- Owner/resolver: Plataforma CRM recebe de F2.12 o registro normal da DataPort e grava o cadastro; responsável pelo executor confirma aplicação e identidade do perfil.
- Inputs: dois administradores sintéticos em organizações distintas, modelos sem segredos, revisões concorrentes e confirmação simulada.
- Produces: perfis-oc
- Write paths: lib/agent-engine/opencode/profiles.ts, lib/persistence/migrations/agent-profiles.sql, lib/persistence/module-bindings.ts, tests/unit/agrelli/perfis-oc.test.ts
- Exclusions: supabase, lib/channels, docs, openspec
- Shared resources: persistencia:ddl, data:service, pglite:fixture
- Acceptance: AC-PERFIL-OC-1/2. Criar e copiar perfis, comparar revisões, recusar edição obsoleta e recuperar um único pedido após reinício, sem concessão herdada nem alteração do cadastro da Yasmim. Em F8.17, F8.20 e F8.21, cada produtor prova primeiro o catálogo descartável e entrega à Plataforma CRM as operações, migração, versão e digest de seu recorte. A Plataforma registra cada grupo em `module-bindings.ts` na tarefa respectiva, com um escritor por vez e devolução à Lead. F8.22 recebe os três registros.
- Stop: Sem escopo autorizado, revisão esperada ou confirmação compatível, vedar a transição afetada.
- Resume: Reler a revisão pela mesma chave na organização correta e conferir cópia, repetição e divergência.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/perfis-oc.test.ts`.

## Task 8.18: Skills e ferramentas por operação

- Depends on: 8.17, 8.04, 8.07, 10.10
- Needs: 8.17 => perfis-oc
- Needs: 8.04 => conector
- Needs: 8.07 => concessao
- Needs: 10.10 => obsidian
Rule scenario: BR-CATALOGO-OC => AC-CATALOGO-OC-1
Rule scenario: BR-CATALOGO-OC => AC-CATALOGO-OC-2
Rule readiness: ready

- Outcome: Resolver o catálogo efetivo e validar cada chamada contra a mesma autoridade, independentemente do transporte.
- Owner/resolver: CRM e curadoria aprovam operações e referências; dono do executor demonstra o vínculo da chamada.
- Inputs: nove contratos de [BR-CATALOGO-OC](specs/agentes-governados/spec.md#requirement-skills-e-ferramentas-por-operação), fontes com ACL e perfis com permissões distintas.
- Produces: catalogo-oc
- Write paths: lib/agent-engine/opencode/catalog.ts, lib/agent-engine/opencode/customer-tools.ts, tests/unit/agrelli/catalogo-oc.test.ts
- Exclusions: supabase, lib/channels, docs, openspec
- Shared resources: none
- Acceptance: AC-CATALOGO-OC-1/2. Para cada operação testar entrada, saída mínima e recusa. Revalidar antes da consulta e da projeção; provar zero consulta indevida, efeito externo ou ampliação via skill.
- Stop: Sem vínculo de sessão e turno, contrato ou fonte vigente, retirar a capacidade afetada.
- Resume: Validar de novo a versão e confrontar proposta interna, leitura permitida e negação após revogação.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/catalogo-oc.test.ts`.

## Task 8.19: Triagem Jev e reclassificação

- Depends on: 8.17, 8.06, 8.07, 4.07
- Needs: 8.17 => perfis-oc
- Needs: 8.06 => admissao
- Needs: 8.07 => concessao
- Needs: 4.07 => rajada
Rule scenario: BR-TRIAGEM-JEV => AC-TRIAGEM-JEV-1
Rule scenario: BR-TRIAGEM-JEV => AC-TRIAGEM-JEV-2
Rule scenario: BR-TRIAGEM-JEV => AC-TRIAGEM-JEV-3
Rule readiness: ready

- Outcome: Transformar o retorno de decisões em intenções, pendências e recomendação de rota ou abstenção, sem despachar o turno.
- Owner/resolver: Atendimento define precedência; CRM valida o contrato experimental e aplica a política.
- Inputs: entrada minimizada, catálogo de decisão e respostas simulados conforme D5, política de teste explícita e contadores de chamadas. Preservar `classifyIntent` nas rotas anteriores.
- Produces: triagem-jev
- Write paths: lib/agent-engine/opencode/decisions.ts, lib/agent-engine/opencode/triage.ts, tests/unit/agrelli/triagem-jev.test.ts
- Exclusions: lib/agent-engine/agent/intent-classifier.ts, lib/channels, docs, openspec
- Shared resources: pglite:fixture
- Acceptance: AC-TRIAGEM-JEV-1/2/3. Verificar múltiplas intenções, replay concorrente, dados inválidos, empate e pedido de humano. Vincular a reclassificação ao fato novo e limitar tentativas inclusive após reinício.
- Stop: Se o retorno ou a autorização forem incertos, não gerar nem repetir a decisão por conta própria.
- Resume: Conciliar o recibo, a política e o custo; repetir com a mesma entrada e com nova evidência.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/triagem-jev.test.ts`.

## Task 8.20: Memória persistente por especialista

- Depends on: 7.10, 8.05, 8.06, 8.17
- Needs: 7.10 => projecao
- Needs: 8.05 => sessao-agente
- Needs: 8.06 => admissao
- Needs: 8.17 => perfis-oc
Rule scenario: BR-MEMORIA-OC => AC-MEMORIA-OC-1
Rule scenario: BR-MEMORIA-OC => AC-MEMORIA-OC-2
Rule readiness: ready

- Outcome: Reabrir o vínculo e recompor a projeção permitida sem transportar memória entre audiências.
- Owner/resolver: Atendimento responde pelos fatos; Plataforma mantém o vínculo e o cursor; executor atesta a sessão.
- Inputs: [memória por finalidade](specs/contexto-relacionamento/spec.md#requirement-memória-persistente-por-especialista-e-finalidade), duas organizações, dois casos, digest corrigido, sessão simulada e turno pendente.
- Produces: memoria-oc
- Write paths: lib/atendimento/context/specialist-memory.ts, lib/agent-engine/opencode/sessions.ts, lib/persistence/migrations/agent-session-links.sql, lib/persistence/module-bindings.ts, tests/unit/agrelli/memoria-oc.test.ts
- Exclusions: supabase, lib/channels, docs, openspec
- Shared resources: data:service, persistencia:ddl, pglite:fixture
- Acceptance: AC-MEMORIA-OC-1/2. Testar A/B/A, reabertura, compactação, troca de operador e revogação. Conferir o conteúdo projetado, sessão, origem e cursor, inclusive após alteração de uma fonte histórica.
- Stop: Vínculo ambíguo, contexto revogado ainda acessível ou pendência incerta impedem continuação automática.
- Resume: Revalidar identidade e fontes, reconciliar o turno e provar isolamento antes da próxima entrada.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/memoria-oc.test.ts`.

## Task 8.21: Observabilidade por revisão e turno

- Depends on: 8.08, 8.19, 8.18
- Needs: 8.08 => diagnostico
- Needs: 8.19 => triagem-jev
- Needs: 8.18 => catalogo-oc
Rule scenario: BR-RASTRO-OC => AC-RASTRO-OC-1
Rule scenario: BR-RASTRO-OC => AC-RASTRO-OC-2
Rule readiness: ready

- Outcome: Produzir trilha correlacionada, indicadores de qualidade e veto de orçamento por escopo.
- Owner/resolver: Governança de IA valida unidade, cobertura e teto; CRM controla o acesso à trilha.
- Inputs: eventos sintéticos duplicados, fora de ordem e sem custo; janela e orçamento de teste; administrador e operador revogado.
- Produces: rastro-oc
- Write paths: lib/agent-engine/opencode/usage.ts, lib/persistence/migrations/agent-usage.sql, lib/persistence/module-bindings.ts, tests/unit/agrelli/rastro-oc.test.ts
- Exclusions: supabase, lib/channels, docs, openspec
- Shared resources: data:service, persistencia:ddl, pglite:fixture
- Acceptance: AC-RASTRO-OC-1/2. Reabrir os registros, comparar contagens por etapa e estimativas com o esperado, testar reserva concorrente de cota e negar acesso cruzado a detalhe ou total. Nenhuma transcrição no diagnóstico.
- Stop: Cobertura ou unidade insuficiente para aferir limite obrigatório bloqueia nova admissão afetada.
- Resume: Reconciliar eventos pela chave e repetir a conferência de consumo e autorização.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rastro-oc.test.ts`.

## Task 8.22: Avaliação e publicação de especialistas

- Depends on: 8.17, 8.18, 8.19, 8.20, 8.21
- Needs: 8.17 => perfis-oc
- Needs: 8.18 => catalogo-oc
- Needs: 8.19 => triagem-jev
- Needs: 8.20 => memoria-oc
- Needs: 8.21 => rastro-oc
Rule scenario: BR-AVALIACAO-OC => AC-AVALIACAO-OC-1
Rule scenario: BR-AVALIACAO-OC => AC-AVALIACAO-OC-2
Rule readiness: ready

- Outcome: Vincular a publicação interna e as transições de versão ao relatório reproduzível, à aprovação e ao perfil efetivo.
- Owner/resolver: Atendimento rotula os casos antes do ensaio, Governança aprova os limites e o executor confirma a versão.
- Inputs: [matriz de ensaio](../../../docs/agrelli/plataforma/TESTES.md#especialistas-privados-no-opencode), revisões fixadas, relógio e orçamento sintéticos, confirmação simulada.
- Produces: avaliacao-oc
- Write paths: lib/agent-engine/opencode/evaluation.ts, lib/agent-engine/opencode/publication.ts, lib/persistence/migrations/agent-publication.sql, lib/persistence/module-bindings.ts, tests/unit/agrelli/fixtures/especialistas.json, tests/unit/agrelli/avaliacao-oc.test.ts
- Exclusions: supabase, lib/channels, docs, openspec
- Shared resources: persistencia:ddl, data:service, pglite:fixture
- Acceptance: AC-AVALIACAO-OC-1/2. Contrastar primeira versão, regressão crítica e divergência após teste. Plataforma CRM registra publicação, adesão e recibos na mesma composição sob a reserva exclusiva de F2.12 já devolvida. Pela entrada normal autenticada e DataPort por socket, reabrir o volume após reinício e conferir perfis, vínculos de memória, consumo, adesão, recibo e versão ativa após suspensão, reativação e reversão. Entregar o registro e a prova a F8.23/24. Um catálogo injetado é insuficiente. Uma aprovação simulada vale apenas na fixture.
- Stop: Sem critérios prévios, decisão humana ou correspondência da revisão, vetar publicação e indicar o motivo.
- Resume: Fixar novo candidato e repetir o conjunto rotulado antes de outra decisão.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/avaliacao-oc.test.ts`.

## Task 8.23: Seleção de especialista privado

- Depends on: 8.22, 8.11, 8.12, 9.12, 9.13, 9.08
- Needs: 9.08 => rascunho
- Needs: 8.22 => avaliacao-oc
- Needs: 8.11 => despacho
- Needs: 8.12 => rota-direta-yasmim
- Needs: 9.12 => prova-copiloto-privado
- Needs: 9.13 => veto-entrega-piloto
Rule scenario: BR-ESPECIALISTA => AC-ESPECIALISTA-1
Rule scenario: BR-ESPECIALISTA => AC-ESPECIALISTA-2
Rule scenario: BR-ESPECIALISTA => AC-ESPECIALISTA-5
Rule readiness: blocked

- Outcome: Admitir e reconciliar o turno D5 pela porta comum, com um especialista fixado por geração e sem contingência por outro motor.
- Owner/resolver: Atendimento, dono do executor e Marcelo resolvem G7. Plataforma implementa a seleção e a recuperação.
- Inputs: decisões G7 documentadas, D4 qualificado, duas revisões efetivas, transportes controlados e contadores de admissão e entrega.
- Produces: rota-especialista
- Write paths: lib/agent-engine/runtimes/registry.ts, lib/agent-engine/opencode/dispatch.ts, workers/agent-worker/main.ts, lib/atendimento/collaboration/specialist.ts, lib/atendimento/collaboration/review.ts, lib/persistence/service/specialist-private-draft.ts, lib/persistence/module-bindings.ts, lib/persistence/migrations/specialist-private-draft.sql, app/api/v1/ai/replies, components/inbox/composer/ReplyReviewPanel.tsx, components/inbox/StaffChat.tsx, app/api/v1/ai/collaboration/route.ts, tests/unit/agrelli/rota-especialista.test.ts
- Exclusions: supabase, lib/channels, docs, openspec
- Shared resources: persistencia:ddl, data:service, ui:piloto, executor:yasmim-sintetico, pglite:fixture
- Acceptance: AC-ESPECIALISTA-1/2/5. Iniciar desativado. Antes de Jev, da geração e do uso do retorno, exigir no servidor adesão explícita vigente da organização e escopo autorizado. Sem adesão ou após revogação, provar zero classificação e geração para novo pedido e invalidar retornos pendentes. Até qualificar, só admitir o ensaio autorizado em F8.25. Na Inbox, oferecer pedido privado explícito, motivo do encaminhamento, pendências, pausa e retomada sob concessão. Fixar escopo antes do prompt, tratar interrupção e perda de resposta após admissão; provar uma única execução e zero entrega. Estender a revisão de F9.08 para D5: gerar por pedido explícito em projeção e sessão distintas do conselho. Plataforma CRM registra a operação privada própria de D5 na DataPort sob reserva exclusiva. Pelo painel e pela API, recusar entrega da referência D5 vigente e obsoleta antes de criar trabalho. Preservar a operação exclusiva de Yasmim. Repetir AC-RUNTIME-1–4 e o veto do piloto no candidato.
- Stop: G7 em aberto, ausência de prova do piloto ou impossibilidade de distinguir sessão, versão e geração impedem ativar a seleção.
- Resume: Registrar a resolução de G7 no desenho e na regra, revalidar as dependências e ensaiar o retorno tardio sem redespacho.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/{rota-especialista,runtime,revisao-piloto}.test.ts`.

## Task 8.24: Administração de especialistas no dashboard

- Depends on: 8.22, 2.12, 8.10
- Needs: 8.22 => avaliacao-oc
- Needs: 2.12 => entrada-dev-autenticada
- Needs: 8.10 => admin-agente
Rule scenario: BR-PAINEL-OC => AC-PAINEL-OC-1
Rule scenario: BR-PAINEL-OC => AC-PAINEL-OC-2
Rule readiness: ready

- Outcome: Oferecer o ciclo de revisão de D5 em Agentes e Execuções mantendo separados o legado e a única Yasmim.
- Owner/resolver: CRM responde pela API e pelo painel; Atendimento confere os motivos, permissões e próximos passos.
- Inputs: administrador, usuário sem concessão, dois tenants sintéticos, relatórios e recibos simulados. Reutilizar os componentes compatíveis descritos em D5.
- Produces: painel-oc
- Write paths: app/app/ai/agents, app/app/ai/runs, app/api/v1/ai/agents, app/api/v1/ai/runs, tests/unit/agrelli/painel-oc.test.ts, tests/e2e/agrelli/painel-oc.spec.ts
- Exclusions: supabase, lib/channels, docs, openspec
- Shared resources: ui:piloto, data:service, pglite:fixture
- Acceptance: AC-PAINEL-OC-1/2. Conferir no navegador adesão explícita e revogação por organização, cadastro, diferenças, teste, decisão, suspensão, reversão, indisponibilidade e recarga. Contrastar URL, API e tela aberta após revogação. Nenhuma admissão real.
- Stop: Se a UI permitir contornar a autorização ou confundir simulação e publicação, bloquear a operação.
- Resume: Revalidar por recurso no servidor e repetir as duas identidades no mesmo candidato.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/painel-oc.test.ts` e, em DEV isolado, `pnpm exec playwright test tests/e2e/agrelli/painel-oc.spec.ts`.

## Task 8.25: Prova integrada de especialistas em DEV

- Depends on: 8.23, 8.24, 9.08, 9.12, 9.13
- Needs: 8.23 => rota-especialista
- Needs: 8.24 => painel-oc
- Needs: 9.08 => rascunho
- Needs: 9.12 => prova-copiloto-privado
- Needs: 9.13 => veto-entrega-piloto
Rule scenario: BR-ESPECIALISTA => AC-ESPECIALISTA-3
Rule scenario: BR-ESPECIALISTA => AC-ESPECIALISTA-4
Rule readiness: blocked

- Outcome: Qualificar no DEV autorizado o percurso Agentes → Inbox → Execuções em duas organizações, sem entrega externa.
- Owner/resolver: QA do CRM registra a prova; responsáveis de G7 identificam instalação e orçamento; Atendimento e revisor independente conferem o candidato.
- Inputs: mesmos bytes e versões efetivas de F8.23/24, autorização específica para a interface e o modelo, cenários sintéticos rotulados, receptor de controle e trilhas de correlação.
- Produces: prova-especialistas
- Write paths: tests/e2e/agrelli/especialistas-privados.spec.ts
- Exclusions: lib, app, components, workers, docs, openspec
- Shared resources: ui:piloto, pglite:fixture, executor:yasmim-sintetico
- Acceptance: AC-ESPECIALISTA-3/4. Limitar a admissão ao ensaio autorizado em DEV, sem ativação regular. Conferir o veto sobre a peça D5 vigente e obsoleta até o receptor controlado. Do painel à Inbox, comprovar duas intenções, mudança de perfil só no turno seguinte, A/B/A, pausa, reinício, resposta tardia, isolamento e zero trabalho de entrega, despacho e envio. Repetir o piloto D4 no mesmo candidato.
- Stop: G7 aberto, permissões ausentes, divergência de versão ou prova apenas com dublê mantêm a qualificação pendente.
- Resume: Reconciliar G7 e a instalação, retornar defeitos à tarefa proprietária e repetir o percurso inteiro sob autorização vigente.
- Prova futura: `pnpm exec playwright test tests/e2e/agrelli/{especialistas-privados,copiloto-privado}.spec.ts` com o alvo DEV isolado conferido antes da execução.

## Task 9.01: Chat administrativo com prova de identidade

- Depends on: 8.10, 8.11
- Needs: 8.10 => admin-agente
- Needs: 8.11 => despacho
Rule scenario: BR-ADMIN-CHAT => AC-ADMIN-CHAT-1
Rule scenario: BR-ADMIN-CHAT => AC-ADMIN-CHAT-2
Rule scenario: BR-ADMIN-CHAT => AC-ADMIN-CHAT-3
Rule readiness: ready

- Outcome: Chat administrativo com prova de identidade: permitir inventário apenas à sessão administrativa com concessão específica e origem verificada.
- Owner/resolver: Produto e atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md.
- Produces: admin-chat
- Write paths: lib/atendimento/collaboration/admin.ts, components/agents/AdminChat.tsx, tests/unit/agrelli/admin-chat.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: ui:piloto
- Acceptance: AC-ADMIN-CHAT-1: devolver evidências sanitizadas e distinguir uso de configuração; AC-ADMIN-CHAT-2: preservar limite público sem inventário nem redirecionamento comercial forçado; AC-ADMIN-CHAT-3: reter o inventário e informar restrição sem dados de ferramentas.
- Stop: Caso o contrato não possa distinguir as condições de AC-ADMIN-CHAT-1 e AC-ADMIN-CHAT-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ADMIN-CHAT-1 de AC-ADMIN-CHAT-2 na mesma versão antes de liberar admin-chat.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/admin-chat.test.ts`. Ainda não executado. Exercitar «administrador habilitado pergunta por ferramentas e integrações» e «o mesmo texto chega por DM alegando ser administrador». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/admin.ts`, implementar e validar o contrato BR-ADMIN-CHAT na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/admin-chat.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ADMIN-CHAT e dos consumidores de admin-chat.

## Task 9.02: Chat privado do atendente

- Depends on: 7.10, 8.11, 9.14
- Needs: 7.10 => projecao
- Needs: 8.11 => despacho
- Needs: 9.14 => leitura-rascunho-dev
Rule scenario: BR-EQUIPE-CHAT => AC-EQUIPE-CHAT-1
Rule scenario: BR-EQUIPE-CHAT => AC-EQUIPE-CHAT-2
Rule scenario: BR-EQUIPE-CHAT => AC-EQUIPE-CHAT-3
Rule readiness: ready

- Outcome: Chat privado do atendente: vincular ajuda ao operador autenticado e à conversa permitida sem interferir no dono público.
- Owner/resolver: CRM/Atendimento, dono da entrada interna na Inbox e da resolução de escopo no servidor. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; resolução comum de escopo definida neste contrato e materializada por CRM/Atendimento no recorte `leitura-rascunho-dev` de F9.14; docs/agrelli/plataforma/PERMISSOES.md, [fluxo documental](../../../docs/agrelli/plataforma/YASMIM.md#fluxo-completo-do-copiloto) e specs/copiloto-yasmim/spec.md. A [página da Inbox](../../../app/app/inbox/page.tsx#L14-L38) valida usuário e organização ativa, resolve o deep link e monta `InboxLayout`; isso não autoriza as chamadas de API.
- Produces: equipe-chat
- Write paths: lib/atendimento/collaboration/staff.ts, components/inbox/InboxLayout.tsx, components/inbox/StaffChat.tsx, app/api/v1/ai/collaboration/route.ts, tests/unit/agrelli/equipe-chat.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: ui:piloto
- Acceptance: AC-EQUIPE-CHAT-1: responder em sessão privada e preservar posse humana; AC-EQUIPE-CHAT-2: não revelar existência, histórico ou sugestão.
- Prova adicional AC-EQUIPE-CHAT-3: operador autenticado e autorizado sob posse humana pede orientação privada em A, B e novamente A. Conferir origem, lacunas e próximo passo por caso, sem envio. Negar acesso cruzado e revogado também na operação direta. A UI não escolhe identidade, vínculo ou executor; a porta instrumentada não substitui F8.12.
- Composição prevista: montar `StaffChat` no [painel da conversa selecionada](../../../components/inbox/InboxLayout.tsx#L339-L365), ao lado do fluxo de resposta e fora do `Composer` e da lista de mensagens/notas. Separar estado por conversa. O pedido “Perguntar à Yasmim” chama `POST /api/v1/ai/collaboration`; a leitura privada usa `GET` na mesma rota, nunca publicação de nota externa ou thread pública. A seleção visual ou a mera menção não dispara turno. Sem dependência de G4 ou de F9.04.
- Porta de colaboração: `staff.ts` reutiliza o resolvedor de servidor `staff-scope.ts`, de autoria do mesmo CRM/Atendimento na reserva F9.14. A decisão de F9.02 continua partindo da sessão e do identificador de conversa validado, resolvendo organização, recurso, vínculo, audiência, finalidade, posse humana e concessão. Com `requireRole`/MFA e veto a mutações em acompanhamento somente leitura, recusar escopo cruzado, posse incompatível ou revogação antes de consultar contexto, no retorno e na leitura direta. O POST consome `projecao` e `despacho` sob D4; o GET só lê o resultado privado autorizado. F9.08/09 usam a mesma revalidação sem compartilhar histórico privado. F9.14 prova essa fronteira de leitura sem esperar a montagem do chat, seu GET de orientação ou o seu POST.
- Stop: Caso o contrato não possa distinguir as condições de AC-EQUIPE-CHAT-1 e AC-EQUIPE-CHAT-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-EQUIPE-CHAT-1 de AC-EQUIPE-CHAT-2 na mesma versão antes de liberar equipe-chat.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/equipe-chat.test.ts`. Ainda não executado. Exercitar «atendente habilitado pede apoio durante handoff» e «outro atendente fora da carteira conhece o ID». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/staff.ts`, implementar e validar o contrato BR-EQUIPE-CHAT na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/equipe-chat.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-EQUIPE-CHAT e dos consumidores de equipe-chat.

## Task 9.03: Menção dirigida à Yasmim

- Depends on: 9.02
- Needs: 9.02 => equipe-chat
Rule scenario: BR-MENCAO => AC-MENCAO-1
Rule scenario: BR-MENCAO => AC-MENCAO-2
Rule readiness: ready

- Outcome: Menção dirigida à Yasmim: entregar na Inbox do CRM o pedido interno explícito, distinto de menção textual, com identidade própria e processamento durável por nota interna.
- Owner/resolver: Produto e atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo autenticado pelo CRM, sessão revogável, organização e conversa autorizadas, episódio sintético e porta privada F9.02; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md. O CRM é fonte da autoria e audiência internas; nenhum evento ou leitura de provedor é insumo.
- Produces: mencao
- Write paths: lib/atendimento/collaboration/mentions.ts, hooks/inbox/useConversationNotes.ts, lib/atendimento/collaboration/request.ts, tests/unit/agrelli/mencao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-MENCAO-1: nota interna com intenção explícita do operador autenticado e autorizado abre uma solicitação correlacionada, sem criar usuário humano fictício; repetição do mesmo pedido não duplica. AC-MENCAO-2: menção comum, citação, retorno da própria agente ou texto de origem externa não autorizada ficam inertes, com zero solicitações e admissões. Provar na Inbox sintética com G4 aberto e sem publicação externa.
- Stop: Caso o contrato não possa distinguir as condições de AC-MENCAO-1 e AC-MENCAO-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-MENCAO-1 de AC-MENCAO-2 na mesma versão antes de liberar mencao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mencao.test.ts`. Ainda não executado. Exercitar «nota privada autorizada solicita explicitamente ajuda à Yasmim» e «a nota é comum, citação ou mensagem da própria agente». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/mentions.ts`, implementar e validar BR-MENCAO pela UI interna e operação autorizada do CRM. Medir a admissão pela porta privada de F9.02; não acionar receptor nem implementar autoria externa.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mencao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MENCAO e dos consumidores de mencao.

## Task 9.04: Entrega privada na conversa correta

- Depends on: 9.03, 5.09, 6.06, 5.06, 6.07
- Needs: 9.03 => mencao
- Needs: 5.09 => saida-dc
- Needs: 6.06 => privado-cw
- Needs: 5.06 => nota-dc
- Needs: 6.07 => equipe-cw
Rule scenario: BR-RESPOSTA-PRIVADA => AC-RESPOSTA-PRIVADA-1
Rule scenario: BR-RESPOSTA-PRIVADA => AC-RESPOSTA-PRIVADA-2
Rule readiness: blocked

- Outcome: Entrega privada na conversa correta: publicar somente no ambiente privado demonstrado e autorizado para todos os leitores.
- Owner/resolver: Produto e atendimento. Operação de mensageria: provar autoria, audiência e leitura da resposta privada por recurso
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md.
- Fronteira G4: `mencao` é apenas prova interna. Para a entrada e resposta externas, preservar a prova de autoria por registro e de equipe vinculada (`nota-dc`, `equipe-cw`), recurso exato, concessão, audiência permitida e leitura de retorno (`saida-dc`, `privado-cw`). Sem essas provas, colaboração somente no CRM; nenhuma destinação externa deriva da identidade interna.
- Produces: resposta-privada
- Write paths: lib/atendimento/collaboration/reply.ts, components/inbox/ChatThread.tsx, tests/unit/agrelli/resposta-privada.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: ui:piloto
- Acceptance: AC-RESPOSTA-PRIVADA-1: registrar resposta privada vinculada à pergunta e confirmar visibilidade; AC-RESPOSTA-PRIVADA-2: não publicar externamente e negar leitura a quem perdeu o direito.
- Stop: Bloqueio G4 no desenho. Caso o contrato não possa distinguir as condições de AC-RESPOSTA-PRIVADA-1 e AC-RESPOSTA-PRIVADA-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Operação de mensageria: provar autoria, audiência e leitura da resposta privada por recurso. Revalidar insumos e distinguir por prova AC-RESPOSTA-PRIVADA-1 de AC-RESPOSTA-PRIVADA-2 na mesma versão antes de liberar resposta-privada.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/resposta-privada.test.ts`. Ainda não executado. Exercitar «solicitante e audiência permanecem elegíveis e há prova do recurso» e «autor foi revogado ou a inbox expõe a terceiros». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/reply.ts`, implementar e validar o contrato BR-RESPOSTA-PRIVADA na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/resposta-privada.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RESPOSTA-PRIVADA e dos consumidores de resposta-privada.

## Task 9.05: Resumo verificável da ficha

- Depends on: 9.02
- Needs: 9.02 => equipe-chat
Rule scenario: BR-RESUMO => AC-RESUMO-1
Rule scenario: BR-RESUMO => AC-RESUMO-2
Rule readiness: ready

- Outcome: Resumo verificável da ficha: identificar assunto, fatos, última decisão, pendências, responsável e evidências minimizadas.
- Owner/resolver: Produto e atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md.
- Produces: resumo
- Write paths: lib/atendimento/collaboration/summary.ts, tests/unit/agrelli/resumo.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-RESUMO-1: separar questões e exibir somente os campos permitidos; AC-RESUMO-2: omitir detalhes sem sugerir inexistência de toda a relação.
- Stop: Caso o contrato não possa distinguir as condições de AC-RESUMO-1 e AC-RESUMO-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-RESUMO-1 de AC-RESUMO-2 na mesma versão antes de liberar resumo.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/resumo.test.ts`. Ainda não executado. Exercitar «o operador acessa contato com demandas comercial e educacional» e «uma das demandas está fora da finalidade». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/summary.ts`, implementar e validar o contrato BR-RESUMO na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/resumo.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RESUMO e dos consumidores de resumo.

## Task 9.06: Análise cronológica do histórico

- Depends on: 9.05
- Needs: 9.05 => resumo
Rule scenario: BR-ANALISE => AC-ANALISE-1
Rule scenario: BR-ANALISE => AC-ANALISE-2
Rule readiness: ready

- Outcome: Análise cronológica do histórico: distinguir declaração do cliente, inferência e decisão humana com referência permitida.
- Owner/resolver: Produto e atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md.
- Produces: analise
- Write paths: lib/atendimento/collaboration/history.ts, tests/unit/agrelli/analise.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-ANALISE-1: usar a correção e indicar que a primeira versão foi superada; AC-ANALISE-2: indicar cobertura parcial sem afirmar que nunca ocorreu.
- Stop: Caso o contrato não possa distinguir as condições de AC-ANALISE-1 e AC-ANALISE-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ANALISE-1 de AC-ANALISE-2 na mesma versão antes de liberar analise.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/analise.test.ts`. Ainda não executado. Exercitar «o cliente corrigiu a informação anterior» e «o histórico foi truncado». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/history.ts`, implementar e validar o contrato BR-ANALISE na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/analise.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ANALISE e dos consumidores de analise.

## Task 9.07: Sugestão de abordagem

- Depends on: 9.06
- Needs: 9.06 => analise
Rule scenario: BR-ABORDAGEM => AC-ABORDAGEM-1
Rule scenario: BR-ABORDAGEM => AC-ABORDAGEM-2
Rule readiness: ready

- Outcome: Sugestão de abordagem: considerar objeção atual, idioma e perguntas respondidas antes do próximo passo.
- Owner/resolver: Produto e atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md.
- Produces: abordagem
- Write paths: lib/atendimento/collaboration/coaching.ts, tests/unit/agrelli/abordagem.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-ABORDAGEM-1: propor esclarecer a objeção restante sem repetir o montante; AC-ABORDAGEM-2: priorizar encaminhamento correto, sem inserir chamada de venda.
- Stop: Caso o contrato não possa distinguir as condições de AC-ABORDAGEM-1 e AC-ABORDAGEM-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ABORDAGEM-1 de AC-ABORDAGEM-2 na mesma versão antes de liberar abordagem.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/abordagem.test.ts`. Ainda não executado. Exercitar «o cliente já respondeu quanto dispõe» e «há pendência de suporte no turno». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/coaching.ts`, implementar e validar o contrato BR-ABORDAGEM na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/abordagem.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ABORDAGEM e dos consumidores de abordagem.

## Task 9.08: Composição pública separada do conselho

- Depends on: 9.07, 8.13, 9.14
- Needs: 9.07 => abordagem
- Needs: 8.13 => config-yasmim
- Needs: 9.14 => leitura-rascunho-dev
Rule scenario: BR-RASCUNHO => AC-RASCUNHO-1
Rule scenario: BR-RASCUNHO => AC-RASCUNHO-2
Rule scenario: BR-RASCUNHO => AC-RASCUNHO-3
Rule scenario: BR-RASCUNHO => AC-RASCUNHO-4
Rule readiness: ready

- Outcome: Composição pública separada do conselho: gerar peça revisável a partir de contexto publicável, não copiar a nota privada.
- Owner/resolver: CRM/Atendimento, dono da leitura, geração e projeção de rascunho no servidor e da respectiva composição na Inbox. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável, episódio sintético e escopo de F9.02 via F9.07; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md. A orientação de F9.07 contextualiza o passo do operador; seu texto privado não é insumo do modelo de rascunho. `config-yasmim` fornece vínculo/prefixo; `leitura-rascunho-dev` entrega o catálogo da peça, resolvedor compartilhado e GET qualificado. Nenhum deles libera vigência por si ou concede geração/aprovação/entrega.
- Produces: rascunho
- Write paths: app/api/v1/conversations, lib/agent-engine/agent/reply-drafts.ts, lib/persistence/service/yasmim-private-draft.ts, workers/data-service.ts, components/inbox/composer/ReplyReviewPanel.tsx, tests/unit/agrelli/rascunho.test.ts
- Exclusions: AGENTS.md, supabase, lib/database.types.ts, lib/agent-engine/agent/approved-reply.ts, lib/channels
- Shared resources: ui:piloto, atendimento:rascunho, persistencia:ddl, pglite:fixture, data:service
- Limite literal da reserva: sob `app/api/v1/conversations`, escrever apenas o ramo `POST` de `app/api/v1/conversations/[id]/draft-reply/route.ts` e seu contexto exclusivo, preservando o GET/resolvedor de F9.14 e os caminhos de F2.08/F2.13. No bind/worker, somente os registros da geração (`.begin` e `.complete`); preservar catálogo e `.read` recebidos. Em `ReplyReviewPanel.tsx`, manter a consulta automática e seus guards. A Lead confere limites e manifesto e serializa a escrita com F9.14 e as frentes de decisão.
- Acceptance: AC-RASCUNHO-1: exibir rascunho independente sem score ou marcador privado e sem envio; AC-RASCUNHO-2: classificar vencido e impedir aprovação; AC-RASCUNHO-3: rejeitar composição ambígua e manter a sugestão fora do canal.
- Prova adicional AC-RASCUNHO-4: gerar a partir de projeção publicável separada, sem nota ou score. Injetar mensagem nova durante a geração e após a composição; devolver a conclusão anterior por último. Conferir revisão invalidada, evidência antiga isolada, peça atual intacta e zero envios.
- Repositório privado: no catálogo `agrelli_persistence.yasmim_private_drafts` de F9.14, o proprietário acrescenta `yasmim.privateDraft.begin` e `.complete` no bind de `yasmim-private-draft.ts`, mantendo `.read` e os mesmos vínculos de organização, conversa/episódio, audiência, finalidade, revisão e geração. Revalidar autoridade por peça e vigência atomicamente; provar estado em reabertura antes de entregar `rascunho` e a base de decisão de F9.13. Se faltar estrutura para geração no catálogo congelado, devolver o delta à Lead antes de reservar outra sucessora; não modificar a versão aceita de F9.14.
- Inelegibilidade estrutural: nenhuma peça privada, vigente ou obsoleta, escreve, replica ou referencia um registro resolvível em `ai_reply_drafts` nem pode originar `approved_reply`. A referência externa do objeto ao painel e à rota de decisão usa formato privado disjunto do ID legado, sem alias, conversão ou reaproveitamento, mesmo na coexistência das rotas. O catálogo privado não tem operação de entrega; decisão, trilha e recibo permanecem privados. F9.13 consome este limite e comprova o veto também na entrada de revisão; a segurança não depende do painel ou da rota mediarem o legado.
- Entrada e destino efetivos: [ReplyReviewPanel](../../../components/inbox/composer/ReplyReviewPanel.tsx#L26-L69) conserva o GET de F9.14 e o [POST](../../../app/api/v1/conversations/%5Bid%5D/draft-reply/route.ts#L42-L80) disparado só por ação separada do operador. Ambos usam a autoridade de F9.02 sob D4; o POST gera peça publicável pela porta de despacho e marca a geração antes da chamada. A UI reconsulta a fonte por conversa após geração e mudança de estado; resultado antigo não ocupa o lugar do vigente. `StaffChat` permanece para conselho. A leitura focal e o positivo do painel em F2.13 não precisam desta geração.
- Limite da origem: o GET hoje usa a sessão/consulta de conversa e o pool; o POST chama [generateReplyDraft](../../../lib/agent-engine/agent/reply-drafts.ts#L40-L119), que lê notas e feedback e tem outros consumidores em `inbound-turn.ts`. Na composição confiável, manter esse caminho nas rotas existentes; só a rota de atendimento direto usa projeção publicável F7.10 antes do modelo e controles no retorno. Preservar `requireRole`/MFA, `requireSupportWrite`, escopo explícito e os contrastes de vínculo, bloqueio/anonimização, revisão, token de geração e saída sanitizada. Ausência de autoridade/projeção não permite voltar ao gerador legado. Expor a mesma peça e revisão de contexto à decisão F9.09; o contrato é do CRM, independente de recibo de envio.
- Se a montagem exigir mudar o contrato da porta, qualquer schema além da sucessora declarada, a fronteira legada ou outro caminho de escrita, parar e devolver à Lead. Reservar catálogo, proprietário e fixture exclusivamente antes de escrever; usar prefixo aceito e confirmar ausência de colisão com outras sucessoras.
- Stop: Caso o contrato não possa distinguir as condições de AC-RASCUNHO-1 e AC-RASCUNHO-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-RASCUNHO-1 de AC-RASCUNHO-2 na mesma versão antes de liberar rascunho.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rascunho.test.ts`. Ainda não executado. Exercitar «operador pede uma resposta após receber análise interna» e «a geração termina em outra revisão de contexto». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/agent/reply-drafts.ts`, implementar e validar o contrato BR-RASCUNHO na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/rascunho.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RASCUNHO e dos consumidores de rascunho.

## Task 9.09: Revisão humana da versão exata

- Depends on: 9.08, 4.10, 9.13
- Needs: 9.08 => rascunho
- Needs: 4.10 => entrega
- Needs: 9.13 => veto-entrega-piloto
Rule scenario: BR-REVISAO => AC-REVISAO-1
Rule scenario: BR-REVISAO => AC-REVISAO-2
Rule readiness: ready

- Outcome: Revisão humana da versão exata: vincular edição, aprovação e rejeição ao texto, aprovador e revisão do atendimento.
- Owner/resolver: CRM/Atendimento, dono da decisão anterior ao trabalho de entrega. F4.10 continua dono do veto posterior no executor. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md, specs/copiloto-yasmim/spec.md, escopo da porta F9.02 e leitura/revisão declaradas por F9.08.
- Produces: revisao
- Write paths: app/api/v1/ai/replies, lib/atendimento/collaboration/review.ts, components/inbox/composer/ReplyReviewPanel.tsx, tests/unit/agrelli/revisao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, supabase/migrations, lib/database.types.ts, lib/agent-engine/agent/approved-reply.ts
- Shared resources: ui:piloto, atendimento:rascunho
- Limite literal da reserva: `app/api/v1/ai/replies` é apenas a reserva conservadora por ancestral que o Bridge v2 projeta; sob ela o único arquivo de escrita é `app/api/v1/ai/replies/[id]/route.ts`, conferido como arquivo no manifesto. Não autoriza outros descendentes. Confirmar esse limite no despacho futuro.
- Acceptance: AC-REVISAO-1: somente o texto editado vai ao executor após nova validação; AC-REVISAO-2: recusar aprovação obsoleta, manter trilha e oferecer regeneração.
- Entrada e veto efetivos: [ReplyReviewPanel](../../../components/inbox/composer/ReplyReviewPanel.tsx#L60-L92) envia ação, texto, revisão e referência da peça ao [POST `ai/replies/[id]`](../../../app/api/v1/ai/replies/%5Bid%5D/route.ts#L15-L55). Hoje essa rota valida sessão, suporte, papel/MFA, entrada e chama `fn_reply_action` no cliente da sessão. Para o recorte direto, resolver a peça por organização e conversa autorizadas e decidir por `review.ts` antes do RPC legado ou de qualquer criação de trabalho de entrega. Revalidar posse, audiência, concessão e revisão na fronteira do servidor; verificar e registrar a decisão atomicamente no mesmo recurso lógico do rascunho, sem janela entre validação e gravação. Sem vínculo confirmado, não escolher a rota pelo corpo nem despachar para outro executor.
- Preservação da origem: para as demais rotas, manter o POST e RPC de sessão com autorização e MFA, acesso à conversa, revisão/contexto, serialização, idempotência existente, retorno e auditoria. No recorte direto, não expor a peça ao RPC legado que enfileira `approved_reply`; manter o ponto de veto no servidor e a trilha privada da peça. [approved-reply.ts](../../../lib/agent-engine/agent/approved-reply.ts#L32-L80) só atua a jusante, para efeito já autorizado em F4.10; a prova de veto não depende dele ser chamado. Não editar SQL, o worker ou o fluxo público neste ID; se a porta/dados do recorte não permitirem atomicidade ou segregação com os caminhos declarados, devolver à Lead antes de ampliar.
- Recorte do piloto: [F9.13](#task-913-veto-de-entrega-no-piloto-privado) produz o contraste AC-REVISAO-2 e o veto de peça vigente como saída parcial. Preservar o veto no candidato de F9.09 e repetir o contraste no aceite integral. O positivo AC-REVISAO-1 exige escopo distinto, apto à entrega, e prova com receptor sintético e nova validação; manter zero envio externo no ensaio. Esse positivo não se aplica ao piloto privado, mesmo que haja aprovação humana. Sem os dois AC originais, não liberar `revisao`.
- Stop: Caso o contrato não possa distinguir as condições de AC-REVISAO-1 e AC-REVISAO-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-REVISAO-1 de AC-REVISAO-2 na mesma versão antes de liberar revisao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/revisao.test.ts`. Ainda não executado. Exercitar «o atendente edita e aprova a versão vigente» e «outro operador rejeita primeiro ou chega mensagem posterior». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: ligar `review.ts` à rota de decisão e refletir estado e regeneração no painel que já está montado. Serializar F9.08 e F9.09 pelo painel e por `atendimento:rascunho`; verificar o veto antes de qualquer trabalho F4.10, com contadores do despacho e do receptor sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/revisao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-REVISAO e dos consumidores de revisao.

## Task 9.10: Histórico da colaboração

- Depends on: 9.04, 9.09
- Needs: 9.04 => resposta-privada
- Needs: 9.09 => revisao
Rule scenario: BR-TRILHA => AC-TRILHA-1
Rule scenario: BR-TRILHA => AC-TRILHA-2
Rule readiness: ready

- Outcome: Histórico da colaboração: versionar pergunta, resposta, revisão e desfecho com acesso privado e expurgo de derivados.
- Owner/resolver: Produto e atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md.
- Produces: trilha
- Write paths: lib/atendimento/collaboration/timeline.ts, components/inbox/StaffHistory.tsx, tests/unit/agrelli/trilha.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: ui:piloto
- Acceptance: AC-TRILHA-1: exibir autoria e motivo autorizado sem marcá-la enviada; AC-TRILHA-2: não incluir a colaboração em busca, notificação ou resumo.
- Stop: Caso o contrato não possa distinguir as condições de AC-TRILHA-1 e AC-TRILHA-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-TRILHA-1 de AC-TRILHA-2 na mesma versão antes de liberar trilha.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/trilha.test.ts`. Ainda não executado. Exercitar «supervisor permitido revisa uma interação rejeitada» e «a conversa é aberta pela superfície pública». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/atendimento/collaboration/timeline.ts`, implementar e validar o contrato BR-TRILHA na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/trilha.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-TRILHA e dos consumidores de trilha.

## Task 9.11: Rastro de administração

- Depends on: 9.01, 9.10
- Needs: 9.01 => admin-chat
- Needs: 9.10 => trilha
Rule scenario: BR-AUDITORIA-ADMIN => AC-AUDITORIA-ADMIN-1
Rule scenario: BR-AUDITORIA-ADMIN => AC-AUDITORIA-ADMIN-2
Rule readiness: ready

- Outcome: Rastro de administração: registrar decisões administrativas, ator e conta sem expor conteúdo sensível.
- Owner/resolver: Produto e atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: operador ativo, sessão revogável e episódio sintético; docs/agrelli/plataforma/PERMISSOES.md e specs/copiloto-yasmim/spec.md.
- Produces: auditoria-admin
- Write paths: lib/audit/agent-actions.ts, tests/unit/agrelli/auditoria-admin.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-AUDITORIA-ADMIN-1: mostrar escopo anterior e novo, motivo e correlação; AC-AUDITORIA-ADMIN-2: registrar o veto sem evento de sucesso ou cópia da credencial.
- Stop: Caso o contrato não possa distinguir as condições de AC-AUDITORIA-ADMIN-1 e AC-AUDITORIA-ADMIN-2, ou falte operador ativo, sessão revogável e episódio sintético, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-AUDITORIA-ADMIN-1 de AC-AUDITORIA-ADMIN-2 na mesma versão antes de liberar auditoria-admin.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/auditoria-admin.test.ts`. Ainda não executado. Exercitar «uma concessão muda» e «a tentativa é negada». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/audit/agent-actions.ts`, implementar e validar o contrato BR-AUDITORIA-ADMIN na fronteira indicada; conferir revisão, permissões e conteúdo na UI e no receptor público sintético.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/auditoria-admin.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-AUDITORIA-ADMIN e dos consumidores de auditoria-admin.

## Task 9.12: Prova integrada do copiloto privado

- Depends on: 8.10, 8.12, 9.02, 9.03, 9.08, 4.10, 9.13
- Needs: 8.10 => admin-agente
- Needs: 8.12 => rota-direta-yasmim
- Needs: 9.02 => equipe-chat
- Needs: 9.03 => mencao
- Needs: 9.08 => rascunho
- Needs: 4.10 => entrega
- Needs: 9.13 => veto-entrega-piloto
Rule scenario: BR-EQUIPE-CHAT => AC-EQUIPE-CHAT-4
Rule readiness: ready

- Outcome: Prova integrada da orientação e composição privadas com dois contatos sintéticos na rota direta qualificada, sem nova implementação do fluxo.
- Owner/resolver: CRM e Atendimento conferem juntos o cenário; um único autor de QA do CRM. A Lead decide o aceite após revisão independente nova.
- Inputs: [caso privado de D4](design.md#d4--colaboração-não-é-autonomia), fluxo F0.11 reconciliado, `admin-agente` e versão efetiva sob autorização local, administrador e operador sintéticos autenticados, controles sem concessão e duas conversas sob posse humana, receptor de controle sem envio e contadores de admissão por executor. F9.03 traz autoria e audiência somente do CRM; F9.13 traz AC-REVISAO-2/3. G4 fica aberto e F5.06/09, F6.06/07 e F9.04 não são ancestrais; manter `entrega` de F4.10 como contrato para a fronteira do veto, sem execução da entrega. Não consome F9.01, `revisao`, AC-REVISAO-1, F9.10 ou envio. Sem composição real da administração e do veto, não atestar por QA.
- Produces: prova-copiloto-privado
- Write paths: tests/e2e/agrelli/copiloto-privado.spec.ts
- Exclusions: lib, app, components, hooks, workers, docs, openspec
- Shared resources: ui:piloto, executor:yasmim-sintetico, atendimento:rascunho, data:service, pglite:fixture
- Acceptance: AC-EQUIPE-CHAT-4 no navegador e na operação autenticada: alternar A/B/A, negar sessão cruzada ou revogada e ignorar menção comum. Conferir pedido explícito, fontes, lacunas e próximo passo, depois objeto separado apenas com conteúdo publicável, sem nota ou score. Intercalar mensagem nova e retorno tardio; provar invalidação em curso, geração atual preservada, posse humana contínua, um executor por turno e zero envios. Captura e rastros sintéticos sanitizados, com versão e contadores.
- Sequência de prova: repetir AC-ADMIN-AGENTE-5 de F8.10 no painel e por acesso direto, com concessão e sem ela, relacionando os recibos e a versão efetiva ao vínculo que a Inbox usará; cadastro legado, rascunho ou simulação isolados não passam. Com G4 aberto, abrir `/app/inbox` com sessão e caso sintéticos, usar `StaffChat` nos casos selecionados e provar separadamente pedido explícito e menção inerte de F9.03. Pedir `draft-reply`, intercalar as duas causas de obsolescência em casos distintos e verificar `ai/replies/[id]`, veto, trilha e regeneração explícita. Revalidar F8.12 e repetir AC-REVISAO-2/3 de F9.13 nos mesmos bytes, vínculo, versão e escopo: peça vigente e obsoleta, zero trabalho, despacho de entrega e chamada ao receptor, com controle legado simulado separado. QA não implementa nem baixa F9.09 ou prova AC-REVISAO-1.
- Stop: Sem pré-requisitos aceitos ou sem controle de isolamento, efeito, admissão e ordem dos retornos, não iniciar. Um executor simulado não qualifica a rota. Se houver defeito, devolver ao ID proprietário, sem alterar produto nesta tarefa.
- Resume: Conferir candidato, autorização e exclusividade dos recursos, refazer provas afetadas e exigir revisão integrada. A Lead cruza a administração e a Inbox desta saída com F8.12 e AC-REVISAO-2/3 de F9.13 no mesmo candidato, antes de considerar expansão. G3, G4 externo, G5 e G6 mantêm suas condições; não há baixa integral de F9.09 ou autorização de canal.
- Prova futura: `TEST_LOAD_LOCAL_ENV=false pnpm exec playwright test tests/e2e/agrelli/copiloto-privado.spec.ts` apenas em configuração isolada autorizada. Planejar a asserção integrada antes da composição correspondente; vincular RED comportamental e GREEN observado ao candidato. Se já verde, registrar caracterização e a lacuna Bridge, sem fabricar RED. Não executado.

## Task 9.13: Veto de entrega no piloto privado

- Depends on: 9.08, 4.10
- Needs: 9.08 => rascunho
- Needs: 4.10 => entrega
Rule scenario: BR-REVISAO => AC-REVISAO-2
Rule scenario: BR-REVISAO => AC-REVISAO-3
Rule readiness: ready

- Outcome: Implementar e provar só a fatia negativa de F9.09 que o piloto consome. Na decisão autenticada sobre a peça privada, recusar obsolescência ou ação de entrega antes do RPC legado e de qualquer fila, despacho ou transporte; manter trilha e possuir as informações necessárias para regeneração explícita. Não produz `revisao` integral nem AC-REVISAO-1.
- Owner/resolver: CRM/Atendimento, dono da fronteira autenticada de revisão, com revisão independente. F4.10 continua dono do veto final à entrega; seu contrato delimita a fronteira sem chamar o executor de entrega no piloto.
- Inputs: D4, BR-REVISAO, operador sintético autenticado e autorizado, duas conversas sob posse humana, estado versionado do rascunho F9.08 e fronteira de `entrega` F4.10. Classificar o recorte no servidor pela peça e vínculo confiáveis, sem usar flags do cliente. A trilha da decisão é da peça e independe de F9.04/F9.10.
- Produces: veto-entrega-piloto
- Write paths: app/api/v1/ai/replies, lib/atendimento/collaboration/review.ts, lib/persistence/service/yasmim-private-draft.ts, components/inbox/composer/ReplyReviewPanel.tsx, tests/unit/agrelli/revisao-piloto.test.ts
- Exclusions: supabase, lib/database.types.ts, lib/agent-engine/agent/approved-reply.ts, lib/channels, lib/persistence/migrations, workers, docs, openspec
- Shared resources: ui:piloto, atendimento:rascunho, data:service, pglite:fixture
- Limite literal da reserva: sob `app/api/v1/ai/replies`, escrever somente `app/api/v1/ai/replies/[id]/route.ts`; validar o manifesto futuro. Serializar as escritas do painel/servidor com F9.08 e F9.09; no bind compartilhado, reservar só a decisão, preservando `.read` de F9.14 e as operações de geração de F9.08.
- Autoridade de revisão: em `yasmim-private-draft.ts`, estender o bind aceito de F9.08 com `yasmim.privateDraft.review`; guardar decisão e recibo da peça no mesmo commit que confere revisão, posse e escopo. O servidor seleciona o caminho pelo espaço de referência e pela autoridade do recurso, nunca por flag; referência privada inexistente, revogada ou cruzada não cai no legado. `fn_reply_action` só conhece rascunhos do repositório legado, sem resolução para a peça privada. O catálogo de revisão privada não tem operação para criar trabalho de entrega.
- Acceptance: AC-REVISAO-2: provar separadamente rejeição concorrente anterior e mensagem nova durante ou após geração, retorno antigo por último, conflito no escopo autorizado, trilha preservada e regeneração explícita. AC-REVISAO-3: contrastar peças privada vigente e obsoleta pelo painel e pela operação autenticada direta, ambas com zero chamada ao RPC legado, trabalho, despacho de entrega e chamada ao receptor. Na coexistência sintética, provar que nenhuma referência privada pertence ao conjunto elegível na fronteira que cria trabalho; uma fixture legada separada e elegível confirma que o monitor detecta trabalho de entrega no controle, com efeitos simulados. Não sondar nem modificar o legado; ator revogado ou cruzado não recebe existência ou dados.
- Stop: Se o destino não permitir decisão atômica sobre revisão, posse e escopo antes do RPC ou medição de ausência de efeitos, devolver à Lead; não transferir o veto para o worker, editar SQL legado ou implementar o positivo neste ID.
- Resume: Revalidar a autoridade, a revisão do rascunho e a reserva; produzir recibo parcial com candidato e versão, reaplicável à prova integrada em F9.12. Não liberar F9.09 inteira por esse recibo.
- RED/GREEN futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/revisao-piloto.test.ts`; asserções no servidor e painel para os dois contrastes e regressões sem rede externa. Não executado.

## Task 9.14: Leitura privada do rascunho no DEV

- Depends on: 2.08, 2.12, 4.07, 8.07, 8.13
- Needs: 2.08 => postgrest
- Needs: 2.12 => entrada-dev-autenticada
- Needs: 4.07 => rajada
- Needs: 8.07 => concessao
- Needs: 8.13 => config-yasmim
Rule scenario: BR-EQUIPE-CHAT => AC-EQUIPE-CHAT-2
Rule scenario: BR-RASCUNHO => AC-RASCUNHO-1
Rule scenario: BR-RASCUNHO => AC-RASCUNHO-2
Rule readiness: ready

- Outcome: `leitura-rascunho-dev` comprova a leitura privada pelo GET real e pela DataPort nativa, entrega o catálogo da peça e a resolução de escopo compartilhada. Cobre somente a leitura autorizada, a revisão e suas recusas; F9.08 mantém o aceite da geração, F9.09/F9.13 as decisões e vetos, F2.13 a montagem positiva do consumidor.
- Owner/resolver: CRM/Atendimento, mesmo dono de F9.08 e F9.02, detém o GET, a resolução de escopo e o registro focal da leitura, com revisão independente de Segurança. Plataforma CRM entrega a base autenticada. A Lead serializa as janelas de `workers/data-service.ts`, catálogo e bind, sem autorizar novo dono ou escritor simultâneo.
- Inputs: `postgrest` para o contrato e a leitura autorizada de conversa do proprietário, `entrada-dev-autenticada` para sessão/tenant e composição nativa, `rajada` para o contrato de episódio, `concessao` para as decisões vigentes de D4 e `config-yasmim` para vínculo e prefixo do catálogo. A operação focal de F9.14 resolve conversa e peça no proprietário com a autoridade e a estrutura admitidas; não chama lista/detalhe via HTTP nem depende de seus registros no bootstrap de F2.13. O contrato de escopo de F9.02 (sessão, org, recurso, vínculo, audiência, finalidade, posse e concessão) rege o resolvedor; sua implementação nesta fatia antecede o aceite do chat, sem consumir `equipe-chat`, orientação, despacho ou a geração de F9.08.
- Produces: leitura-rascunho-dev
- Write paths: app/api/v1/conversations, lib/atendimento/collaboration/staff-scope.ts, lib/persistence/migrations/yasmim-private-draft.sql, lib/persistence/migrations/yasmim-private-draft.ts, lib/persistence/migrations/yasmim-catalog.ts, lib/persistence/service/yasmim-private-draft.ts, workers/data-service.ts, tests/unit/agrelli/leitura-rascunho-dev.test.ts
- Exclusions: AGENTS.md, supabase, lib/database.types.ts, lib/channels, lib/agent-engine/agent/approved-reply.ts, lib/agent-engine/agent/reply-drafts.ts, components/inbox, app/api/v1/ai/replies
- Shared resources: data:service, data:transport, persistencia:ddl, pglite:fixture, ipc:fixture, atendimento:rascunho
- Limite literal da reserva: sob `app/api/v1/conversations`, só o ramo GET de `app/api/v1/conversations/[id]/draft-reply/route.ts` e o contexto exclusivo de leitura. Separar a consulta do contexto legado sem tocar o ramo POST. No módulo proposto `staff-scope.ts`, implementar somente a resolução de F9.02 reutilizada por F9.02/F9.08. Reservar o DDL `yasmim-private-draft.sql`, seu carregador `yasmim-private-draft.ts`, somente o registro dessa sucessora em `yasmim-catalog.ts` e somente a ligação da leitura no worker. Manutenção explícita, prefixo/digest conferidos e sem número escolhido neste plano. Em `yasmim-private-draft.ts`, somente a operação proposta `yasmim.privateDraft.read` sobre `agrelli_persistence.yasmim_private_drafts`, com identidade própria da peça, organização, conversa/episódio, vínculo, audiência, finalidade, revisão, geração e estado. Handoff antes de F9.08 acrescentar geração e F9.13 acrescentar decisão; nenhuma escrita de produto nesta rodada documental.
- Fonte da vigência: o proprietário relê vínculo, concessão e estado atual no CRM nativo, no escopo exato, pela autoridade de F8.07; relê também a revisão do contexto e o estado persistido da peça para distinguir vigente de obsoleta. Fixar fixture sintética admitida pelo dono, com oráculo independente e proveniência de cada vínculo, concessão e revisão. Se a leitura exigir versão publicada/vigente da configuração, comprovar esse estado pelos recibos do escopo exato e pela releitura suportada (`yasmim.publication.read`/`yasmim.lifecycle.read`, conforme F8.14/15 e [D4](design.md#gestão-da-única-yasmim)). `config-yasmim` qualifica prefixo e vínculo; não atesta publicação, vigência ou concessão. Usar somente evidência prévia admitida para a fixture, sem publicar para poder ler. Se faltar a prova ou se o único produtor estiver pendente, parar e devolver à Lead o insumo e a precedência exatos; não importar, inventar dado, aumentar concessão ou presumir vigência.
- Acceptance: operar o [GET real](../../../app/api/v1/conversations/%5Bid%5D/draft-reply/route.ts#L14-L40) com sessão nativa e a DataPort, sem depender da montagem da Inbox. Manter o piso `agent` e o recurso `conversations`, MFA e a decisão de F9.02/D4 no recurso: posse, concessão, audiência, finalidade, episódio e revisão vigentes. No catálogo admitido, ler pela fonte proprietária uma peça sintética previamente persistida na preparação autorizada, repetir após reabertura, distinguir outra revisão/estado obsoleto e vazio autorizado confirmado pela fonte. Recusar falta de concessão no mesmo tenant, tenant cruzado, sessão revogada e revogação entre consulta e retorno, sem divulgar existência, texto, ações ou cache de outro escopo. A leitura não chama gerador, pool legado, Supabase, executor, fila, aprovação ou transporte; nenhuma peça privada se torna resolvível no repositório legado ou elegível para entrega. Registrar em `leitura-rascunho-dev` candidato, catálogo/digest, identidade/revisão do caso sintético, entrada, guard, fonte da vigência, resposta sanitizada HTTP/DataPort e ausência de efeitos. O recibo é da fronteira; a chamada automática com painel montado é prova separada de F2.13.
- Stop: sem fonte vigente, schema/catálogo conferido, sessão real ou contraste autorizado, recusar a liberação. Parar também se a rota exigir geração para ler, `ai_reply_drafts`, pool legado, fallback, nova concessão ou a montagem de F2.13/F9.02 para provar o GET. Entregar a lacuna à Lead e ao dono, sem aceitar vazio fabricado.
- Resume: conferir insumos, reserva e versão; repetir GET, DataPort, reabertura e recusas no candidato com o mesmo oráculo. Após revisão independente, devolver reserva e recibo focal para F2.13, F9.02 e F9.08. A baixa da leitura não é baixa de geração, aprovação ou envio.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/leitura-rascunho-dev.test.ts`, em D1 admitido. Não executado. Exigir falha de asserção por retorno indevido, vigência sem prova, vazio falso, dependência legada ou efeito disparado por GET.
- GREEN command and observed result: repetir alvo RED, revisão de autorização, tipos/lint, prova HTTP/DataPort e reabertura no mesmo candidato, com zero geração, aprovação e entrega. Não executado.
- Review candidate identity and reviewer: pendentes da implementação; revisão independente de Segurança, DDL, passagem de bastão e composição do GET.

## Task 10.01: Submissão verificável e reaplicação

- Depends on: 3.06, 4.03
- Needs: 3.06 => webhook
- Needs: 4.03 => identidades
Rule scenario: BR-TYPEFORM => AC-TYPEFORM-1
Rule scenario: BR-TYPEFORM => AC-TYPEFORM-2
Rule scenario: BR-TYPEFORM => AC-TYPEFORM-3
Rule scenario: BR-TYPEFORM => AC-TYPEFORM-4
Rule readiness: ready

- Outcome: `typeform` representa uma Application imutável por submissão admitida, com mapeamento de produto/formulário e referência de versão; distingue token de resposta, entrega e vínculo nominal, sem emitir avaliação.
- Owner/resolver: Responsável da integração — aplicacoes-typeform. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: `webhook`, contrato de `identidades` para vínculos confirmados ou pendentes, assinatura, mapeamento e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/aplicacoes-typeform/spec.md. Ativação e mapeamento real exigem decisão G5; nenhum importador histórico.
- Produces: typeform
- Write paths: lib/integrations/providers/typeform/adapter.ts, tests/unit/agrelli/typeform.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-TYPEFORM-1: registrar outra aplicação sem sobrescrever a anterior ou promover SQL; AC-TYPEFORM-2: reusar o fato sem duplicar lead, SMS ou mudança de etapa; AC-TYPEFORM-3: recusar antes da ingestão, sem armazenar respostas ou iniciar a jornada comercial; AC-TYPEFORM-4: assinatura válida sem mapeamento admitido não cria Application; submissão autorizada e mapeada com vínculo pendente registra só o fato, sem fusão, histórico, qualificação, SMS ou agenda.
- Stop: suspender a liberação de `typeform` se faltar contrato do provedor, `webhook`, contrato de `identidades`, fixtures sem PII ou prova de qualquer AC-TYPEFORM-1–4. O caso assinado sem mapeamento admitido deve ser recusado sem criar Application; a pendência nominal não é motivo de recusa para o fato autorizado e mapeado.
- Resume: revalidar insumos e demonstrar AC-TYPEFORM-1–4 no mesmo candidato: token novo, replay, assinatura inválida e o par assinatura válida sem mapeamento versus submissão autorizada e mapeada sem vínculo. Confirmar ausência de efeitos indevidos nos contrastes antes de liberar `typeform`. Mapeamento real e ativação permanecem sob G5.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/typeform.test.ts`. Ainda não executado. Exercitar os quatro AC e o par de mapeamento/vínculo descrito em Resume; conferir que somente o vínculo demonstrado pode ser associado e que o grão do fato não muda. Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/typeform/adapter.ts`, implementar e validar o contrato BR-TYPEFORM na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/typeform.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-TYPEFORM e dos consumidores de typeform.

## Task 10.02: Disponibilidade e reserva Google

- Depends on: 3.08, 2.09
- Needs: 3.08 => recibo
- Needs: 2.09 => rpc
Rule scenario: BR-CALENDAR => AC-CALENDAR-1
Rule scenario: BR-CALENDAR => AC-CALENDAR-2
Rule scenario: BR-CALENDAR => AC-CALENDAR-3
Rule readiness: ready

- Outcome: Disponibilidade e reserva Google: aproveitar o executor TypeScript, revalidar disponibilidade, fuso e autorização no calendário correto.
- Owner/resolver: Responsável da integração — agenda-google. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/agenda-google/spec.md.
- Produces: calendar
- Write paths: lib/agenda/google/calendar-executor.ts, lib/agenda/google/sync-executor.ts, tests/unit/agrelli/calendar.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: google:agenda
- Acceptance: AC-CALENDAR-1: vincular a versão e horário local ao compromisso da oportunidade; AC-CALENDAR-2: recusar a reserva antiga sem inventar outro horário; AC-CALENDAR-3: exigir instante e deslocamento inequívocos antes de criar o evento.
- Stop: Caso o contrato não possa distinguir as condições de AC-CALENDAR-1 e AC-CALENDAR-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CALENDAR-1 de AC-CALENDAR-2 na mesma versão antes de liberar calendar.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/calendar.test.ts`. Ainda não executado. Exercitar «a reserva aprovada retorna ID de evento confirmado» e «o horário exibido já foi ocupado». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agenda/google/calendar-executor.ts`, implementar e validar o contrato BR-CALENDAR na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/calendar.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CALENDAR e dos consumidores de calendar.

## Task 10.03: Reunião ligada ao evento correto

- Depends on: 10.02
- Needs: 10.02 => calendar
Rule scenario: BR-MEET => AC-MEET-1
Rule scenario: BR-MEET => AC-MEET-2
Rule scenario: BR-MEET => AC-MEET-3
Rule readiness: ready

- Outcome: Reunião ligada ao evento correto: vincular conferência ao calendário e evento confirmados com controle de versão.
- Owner/resolver: Responsável da integração — reunioes-meet. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/reunioes-meet/spec.md.
- Produces: meet
- Write paths: lib/agenda/google/meet.ts, tests/unit/agrelli/meet.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: google:agenda
- Acceptance: AC-MEET-1: associar uma única reunião à versão autorizada; AC-MEET-2: não distribuir o link nem reabrir a reunião; AC-MEET-3: mostrar link pendente sem enviar URL provisória ou criar outra conferência.
- Stop: Caso o contrato não possa distinguir as condições de AC-MEET-1 e AC-MEET-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-MEET-1 de AC-MEET-2 na mesma versão antes de liberar meet.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/meet.test.ts`. Ainda não executado. Exercitar «o mesmo retorno de criação é entregue duas vezes» e «o compromisso foi cancelado antes do retorno». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agenda/google/meet.ts`, implementar e validar o contrato BR-MEET na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/meet.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MEET e dos consumidores de meet.

## Task 10.04: Mensagens, áudio e chamadas Telnyx

- Depends on: 4.10, 3.09
- Needs: 4.10 => entrega
- Needs: 3.09 => reconciliar
Rule scenario: BR-TELNYX => AC-TELNYX-1
Rule scenario: BR-TELNYX => AC-TELNYX-2
Rule scenario: BR-TELNYX => AC-TELNYX-3
Rule readiness: ready

- Outcome: Mensagens, áudio e chamadas Telnyx: distinguir SMS, MMS e pernas de voz, validar origem e ordenar efeitos por identificador.
- Owner/resolver: Responsável da integração — comunicacao-telnyx. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/comunicacao-telnyx/spec.md.
- Produces: telnyx
- Write paths: lib/integrations/providers/telnyx/adapter.ts, tests/unit/agrelli/telnyx.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-TELNYX-1: solicitar reprodução uma vez, aguardar conclusão e registrar encerramento; AC-TELNYX-2: não reproduzir áudio nem iniciar outra chamada; AC-TELNYX-3: aplicar supressão antes de enviar e manter o cancelamento auditável.
- Stop: Caso o contrato não possa distinguir as condições de AC-TELNYX-1 e AC-TELNYX-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-TELNYX-1 de AC-TELNYX-2 na mesma versão antes de liberar telnyx.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/telnyx.test.ts`. Ainda não executado. Exercitar «ligação autorizada confirma atendimento e áudio HTTPS elegível» e «a perna já encerrou quando chega evento de atendimento tardio». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/telnyx/adapter.ts`, implementar e validar o contrato BR-TELNYX na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/telnyx.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-TELNYX e dos consumidores de telnyx.

## Task 10.05: Rascunho de e-mail em thread verificada

- Depends on: 3.08, 4.06
- Needs: 3.08 => recibo
- Needs: 4.06 => audiencia
Rule scenario: BR-GMAIL => AC-GMAIL-1
Rule scenario: BR-GMAIL => AC-GMAIL-2
Rule scenario: BR-GMAIL => AC-GMAIL-3
Rule readiness: ready

- Outcome: Rascunho de e-mail em thread verificada: preparar por padrão rascunho limitado à caixa e thread da solicitação.
- Owner/resolver: Responsável da integração — correio-gmail. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/correio-gmail/spec.md.
- Produces: gmail
- Write paths: lib/integrations/providers/google/gmail.ts, tests/unit/agrelli/gmail.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-GMAIL-1: produzir rascunho revisável e correlacionado sem enviar; AC-GMAIL-2: não ampliar destinatários automaticamente nem revelar outra thread; AC-GMAIL-3: reconciliar no mesmo mailbox e thread antes de gerar duplicata.
- Stop: Caso o contrato não possa distinguir as condições de AC-GMAIL-1 e AC-GMAIL-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-GMAIL-1 de AC-GMAIL-2 na mesma versão antes de liberar gmail.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/gmail.test.ts`. Ainda não executado. Exercitar «operador autorizado pede resposta a parceria» e «encaminhamento inclui terceiros não confirmados». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/google/gmail.ts`, implementar e validar o contrato BR-GMAIL na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/gmail.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-GMAIL e dos consumidores de gmail.

## Task 10.06: Matrícula, produto e módulo

- Depends on: 3.03, 7.10
- Needs: 3.03 => capacidades
- Needs: 7.10 => projecao
Rule scenario: BR-CURSEDUCA => AC-CURSEDUCA-1
Rule scenario: BR-CURSEDUCA => AC-CURSEDUCA-2
Rule scenario: BR-CURSEDUCA => AC-CURSEDUCA-3
Rule readiness: ready

- Outcome: Matrícula, produto e módulo: consultar vínculo e conteúdo permitido somente em superfície de aluno autorizada.
- Owner/resolver: Responsável da integração — alunos-curseduca. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/alunos-curseduca/spec.md.
- Produces: curseduca
- Write paths: lib/integrations/providers/curseduca/adapter.ts, tests/unit/agrelli/curseduca.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-CURSEDUCA-1: fornecer orientação aprovada inicialmente em rascunho; AC-CURSEDUCA-2: encaminhar a contato-omitido@example.invalid sem revelar matrícula ou abrir consulta; AC-CURSEDUCA-3: não liberar o módulo pedido nem inferir acesso por semelhança do título.
- Stop: Caso o contrato não possa distinguir as condições de AC-CURSEDUCA-1 e AC-CURSEDUCA-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-CURSEDUCA-1 de AC-CURSEDUCA-2 na mesma versão antes de liberar curseduca.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/curseduca.test.ts`. Ainda não executado. Exercitar «titular verificado pede orientação sobre módulo matriculado» e «o mesmo pedido chega no Instagram público». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/curseduca/adapter.ts`, implementar e validar o contrato BR-CURSEDUCA na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/curseduca.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CURSEDUCA e dos consumidores de curseduca.

## Task 10.07: Recebimento e assinatura em leitura

- Depends on: 3.06, 7.10
- Needs: 3.06 => webhook
- Needs: 7.10 => projecao
Rule scenario: BR-STRIPE => AC-STRIPE-1
Rule scenario: BR-STRIPE => AC-STRIPE-2
Rule scenario: BR-STRIPE => AC-STRIPE-3
Rule readiness: ready

- Outcome: Recebimento e assinatura em leitura: separar valor contratado, recebido, estornado e status da assinatura por moeda e vínculo verificado.
- Owner/resolver: Responsável da integração — financeiro-stripe. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/financeiro-stripe/spec.md.
- Produces: stripe
- Write paths: lib/integrations/providers/stripe/adapter.ts, tests/unit/agrelli/stripe.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-STRIPE-1: contar uma vez no caixa do período do recebimento sem alterar o contrato; AC-STRIPE-2: não contabilizar pagamento nem oferecer estorno pela Yasmim; AC-STRIPE-3: registrar reversão ligada ao pagamento na mesma moeda, sem apagar a entrada nem executar estorno pela IA.
- Stop: Caso o contrato não possa distinguir as condições de AC-STRIPE-1 e AC-STRIPE-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-STRIPE-1 de AC-STRIPE-2 na mesma versão antes de liberar stripe.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/stripe.test.ts`. Ainda não executado. Exercitar «a mesma liquidação parcial reaparece com outro ID de entrega» e «só existe fatura aberta ou tentativa recusada». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/stripe/adapter.ts`, implementar e validar o contrato BR-STRIPE na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/stripe.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-STRIPE e dos consumidores de stripe.

## Task 10.08: Origem, mídia e limites de conversão

- Depends on: 3.07, 0.05
- Needs: 3.07 => cursor
- Needs: 0.05 => fontes
Rule scenario: BR-META => AC-META-1
Rule scenario: BR-META => AC-META-2
Rule scenario: BR-META => AC-META-3
Rule readiness: ready

- Outcome: Origem, mídia e limites de conversão: conservar gasto no grão da conta, anúncio, data e moeda e correlacionar jornada sem promoção indevida.
- Owner/resolver: Responsável da integração — atribuicao-meta. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/atribuicao-meta/spec.md.
- Produces: meta
- Write paths: lib/plataformas-de-anuncio/meta/insights.ts, lib/agrelli/fingerprint/360/postgres.ts, tests/unit/agrelli/meta.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-META-1: relacionar ambos sem multiplicar o gasto; AC-META-2: não publicar CAPI nem criar contato a partir do fingerprint; AC-META-3: recalcular o agregado por grão e preservar a versão substituída para auditoria.
- Stop: Caso o contrato não possa distinguir as condições de AC-META-1 e AC-META-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-META-1 de AC-META-2 na mesma versão antes de liberar meta.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/meta.test.ts`. Ainda não executado. Exercitar «dois visitantes derivam do mesmo anúncio no dia» e «existe somente evento pré-formulário ou falta autorização específica». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/plataformas-de-anuncio/meta/insights.ts`, implementar e validar o contrato BR-META na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/meta.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-META e dos consumidores de meta.

## Task 10.09: Campanha e atribuição Google Ads

- Depends on: 3.07, 0.05
- Needs: 3.07 => cursor
- Needs: 0.05 => fontes
Rule scenario: BR-GOOGLE-ADS => AC-GOOGLE-ADS-1
Rule scenario: BR-GOOGLE-ADS => AC-GOOGLE-ADS-2
Rule scenario: BR-GOOGLE-ADS => AC-GOOGLE-ADS-3
Rule readiness: ready

- Outcome: Campanha e atribuição Google Ads: preservar grão, moeda, fuso, janela e origem da métrica sem forçar atribuição.
- Owner/resolver: Responsável da integração — atribuicao-google. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/atribuicao-google/spec.md.
- Produces: google-ads
- Write paths: lib/integrations/providers/google/ads.ts, tests/unit/agrelli/google-ads.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-GOOGLE-ADS-1: manter um valor efetivo com a revisão identificável; AC-GOOGLE-ADS-2: manter não atribuído, sem escolher a última campanha; AC-GOOGLE-ADS-3: separar séries e declarar diferença ao invés de somar atribuições.
- Stop: Caso o contrato não possa distinguir as condições de AC-GOOGLE-ADS-1 e AC-GOOGLE-ADS-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-GOOGLE-ADS-1 de AC-GOOGLE-ADS-2 na mesma versão antes de liberar google-ads.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/google-ads.test.ts`. Ainda não executado. Exercitar «o mesmo gasto diário é sincronizado novamente» e «não há evidência de correspondência com uma visita». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/google/ads.ts`, implementar e validar o contrato BR-GOOGLE-ADS na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/google-ads.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-GOOGLE-ADS e dos consumidores de google-ads.

## Task 10.10: Publicação de conhecimento curado

- Depends on: 3.03, 2.06
- Needs: 3.03 => capacidades
- Needs: 2.06 => objetos
Rule scenario: BR-OBSIDIAN => AC-OBSIDIAN-1
Rule scenario: BR-OBSIDIAN => AC-OBSIDIAN-2
Rule scenario: BR-OBSIDIAN => AC-OBSIDIAN-3
Rule readiness: ready

- Outcome: Publicação de conhecimento curado: indexar apenas fontes e versões aprovadas por domínio, com ACL reproduzida na recuperação.
- Owner/resolver: Responsável da integração — conhecimento-curado. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/conhecimento-curado/spec.md.
- Produces: obsidian
- Write paths: lib/integrations/providers/obsidian/knowledge.ts, tests/unit/agrelli/obsidian.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-OBSIDIAN-1: recuperar trecho mínimo com referência e versão; AC-OBSIDIAN-2: impedir uso e invalidar o derivado, sem buscar o acervo bruto; AC-OBSIDIAN-3: encaminhar para curadoria sem editar ou publicar a fonte aprovada.
- Stop: Caso o contrato não possa distinguir as condições de AC-OBSIDIAN-1 e AC-OBSIDIAN-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-OBSIDIAN-1 de AC-OBSIDIAN-2 na mesma versão antes de liberar obsidian.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/obsidian.test.ts`. Ainda não executado. Exercitar «documento vigente autorizado responde à dúvida» e «fonte revogada ainda existe no índice». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/obsidian/knowledge.ts`, implementar e validar o contrato BR-OBSIDIAN na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/obsidian.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-OBSIDIAN e dos consumidores de obsidian.

## Task 10.11: Transferência de automação ManyChat

- Depends on: 3.08, 4.09
- Needs: 3.08 => recibo
- Needs: 4.09 => handoff
Rule scenario: BR-MANYCHAT => AC-MANYCHAT-1
Rule scenario: BR-MANYCHAT => AC-MANYCHAT-2
Rule scenario: BR-MANYCHAT => AC-MANYCHAT-3
Rule readiness: ready

- Outcome: Transferência de automação ManyChat: atribuir um único emissor à automação e ao atendimento por conta e episódio.
- Owner/resolver: Responsável da integração — fluxos-manychat. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/fluxos-manychat/spec.md.
- Produces: manychat
- Write paths: lib/integrations/providers/manychat/adapter.ts, tests/unit/agrelli/manychat.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-MANYCHAT-1: permitir admissão uma vez e registrar a última etapa; AC-MANYCHAT-2: somente observar, sem disparar mensagem concorrente; AC-MANYCHAT-3: reconhecer o eco e não abrir nova jornada de atendimento.
- Stop: Caso o contrato não possa distinguir as condições de AC-MANYCHAT-1 e AC-MANYCHAT-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-MANYCHAT-1 de AC-MANYCHAT-2 na mesma versão antes de liberar manychat.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/manychat.test.ts`. Ainda não executado. Exercitar «o fluxo comprova cessão do turno à plataforma» e «o fluxo anterior ainda pode responder». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/manychat/adapter.ts`, implementar e validar o contrato BR-MANYCHAT na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/manychat.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MANYCHAT e dos consumidores de manychat.

## Task 10.12: Nutrição com supressão

- Depends on: 3.08, 4.10
- Needs: 3.08 => recibo
- Needs: 4.10 => entrega
Rule scenario: BR-MAUTIC => AC-MAUTIC-1
Rule scenario: BR-MAUTIC => AC-MAUTIC-2
Rule scenario: BR-MAUTIC => AC-MAUTIC-3
Rule readiness: ready

- Outcome: Nutrição com supressão: confirmar finalidade, elegibilidade e supressão imediatamente antes da inscrição autorizada.
- Owner/resolver: Responsável da integração — nutricao-mautic. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/nutricao-mautic/spec.md.
- Produces: mautic
- Write paths: lib/integrations/providers/mautic/adapter.ts, tests/unit/agrelli/mautic.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-MAUTIC-1: registrar um pedido de inscrição e reconciliar o aceite; AC-MAUTIC-2: vetar inscrição e impedir novo disparo pelo mesmo fluxo; AC-MAUTIC-3: reusar recibo sem repetir inscrição nem inferir que um e-mail foi entregue.
- Stop: Caso o contrato não possa distinguir as condições de AC-MAUTIC-1 e AC-MAUTIC-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-MAUTIC-1 de AC-MAUTIC-2 na mesma versão antes de liberar mautic.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mautic.test.ts`. Ainda não executado. Exercitar «a audiência elegível foi aprovada para campanha e finalidade específicas» e «o contato revogou consentimento após a seleção». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/mautic/adapter.ts`, implementar e validar o contrato BR-MAUTIC na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/mautic.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-MAUTIC e dos consumidores de mautic.

## Task 10.13: Compatibilidade e substituição n8n

- Depends on: 0.04, 3.09
- Needs: 0.04 => fluxos
- Needs: 3.09 => reconciliar
Rule scenario: BR-N8N => AC-N8N-1
Rule scenario: BR-N8N => AC-N8N-2
Rule scenario: BR-N8N => AC-N8N-3
Rule readiness: ready

- Outcome: Compatibilidade e substituição n8n: correlacionar cada execução ao efeito de negócio e à versão do fluxo designado.
- Owner/resolver: Responsável da integração — orquestracao-n8n. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/orquestracao-n8n/spec.md.
- Produces: n8n
- Write paths: lib/integrations/providers/n8n/flows.ts, tests/unit/agrelli/n8n.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-N8N-1: concluir uma intenção no CRM e manter origem da evidência; AC-N8N-2: não mostrar entrega nem repetir em outro adapter; AC-N8N-3: manter o estado, sem usá-la como prova de tráfego real.
- Stop: Caso o contrato não possa distinguir as condições de AC-N8N-1 e AC-N8N-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-N8N-1 de AC-N8N-2 na mesma versão antes de liberar n8n.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/n8n.test.ts`. Ainda não executado. Exercitar «o fluxo autorizado produz confirmação correlacionada» e «a execução do n8n terminou mas o destino continua incerto». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/n8n/flows.ts`, implementar e validar o contrato BR-N8N na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/n8n.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-N8N e dos consumidores de n8n.

## Task 10.14: Triagem de oportunidades imobiliárias

- Depends on: 3.03, 7.10
- Needs: 3.03 => capacidades
- Needs: 7.10 => projecao
Rule scenario: BR-IMOVEIS => AC-IMOVEIS-1
Rule scenario: BR-IMOVEIS => AC-IMOVEIS-2
Rule scenario: BR-IMOVEIS => AC-IMOVEIS-3
Rule readiness: ready

- Outcome: Triagem de oportunidades imobiliárias: separar oportunidade, imóvel, interessado e autorização sem uso cruzado de recursos de outro projeto.
- Owner/resolver: Responsável da integração — operacoes-imobiliarias. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contrato do provedor e fixtures sem PII validadas pela equipe do domínio; docs/agrelli/plataforma/INTEGRACOES.md e specs/operacoes-imobiliarias/spec.md.
- Produces: imoveis
- Write paths: lib/integrations/providers/properties/intake.ts, tests/unit/agrelli/imoveis.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-IMOVEIS-1: vincular o imóvel existente e preparar nota de triagem interna; AC-IMOVEIS-2: isolar para revisão sem duplicar, fazer avaliação ou iniciar marketing; AC-IMOVEIS-3: abrir triagem separada sem promessa de avaliação, valor ou vínculo automático com o imóvel.
- Stop: Caso o contrato não possa distinguir as condições de AC-IMOVEIS-1 e AC-IMOVEIS-2, ou falte contrato do provedor e fixtures sem PII validadas pela equipe do domínio, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-IMOVEIS-1 de AC-IMOVEIS-2 na mesma versão antes de liberar imoveis.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/imoveis.test.ts`. Ainda não executado. Exercitar «endereço, unidade e parcela coincidem com registro único autorizado» e «há conflito de unidade ou parcela». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/integrations/providers/properties/intake.ts`, implementar e validar o contrato BR-IMOVEIS na fronteira indicada; exercitar o mapper e o serviço de negócio contra o mesmo retorno e uma variação de autoridade.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/imoveis.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-IMOVEIS e dos consumidores de imoveis.

## Task 11.01: Observação sem intervenção

- Depends on: 9.11, 6.12
- Needs: 9.11 => auditoria-admin
- Needs: 6.12 => corte-cw
Rule scenario: BR-OBSERVACAO => AC-OBSERVACAO-1
Rule scenario: BR-OBSERVACAO => AC-OBSERVACAO-2
Rule readiness: ready

- Outcome: Observação sem intervenção: avaliar a política publicada em conjunto sintético sem colocar efeito no transporte.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: observacao
- Write paths: lib/ai/rollout/observation.ts, tests/unit/agrelli/observacao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-OBSERVACAO-1: registrar candidato isolado e zero envios ou mudanças comerciais; AC-OBSERVACAO-2: não criar tarefa pública nem duplicar métrica do turno.
- Stop: Caso o contrato não possa distinguir as condições de AC-OBSERVACAO-1 e AC-OBSERVACAO-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-OBSERVACAO-1 de AC-OBSERVACAO-2 na mesma versão antes de liberar observacao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/observacao.test.ts`. Ainda não executado. Exercitar «o agente propõe uma mensagem durante a observação» e «a mesma mensagem histórica é reprocessada». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/observation.ts`, implementar e validar o contrato BR-OBSERVACAO na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/observacao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-OBSERVACAO e dos consumidores de observacao.

## Task 11.02: Comparação com atendimento humano

- Depends on: 11.01
- Needs: 11.01 => observacao
Rule scenario: BR-AVALIACAO => AC-AVALIACAO-1
Rule scenario: BR-AVALIACAO => AC-AVALIACAO-2
Rule readiness: ready

- Outcome: Comparação com atendimento humano: comparar contexto idêntico e amostras por domínio e idioma incluindo falhas e abstenções.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: avaliacao
- Write paths: lib/ai/rollout/evaluation.ts, tests/unit/agrelli/avaliacao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-AVALIACAO-1: medir correção, repetição e adequação sem confundir edição com envio; AC-AVALIACAO-2: reportar lacuna e não estender o resultado de outro canal.
- Stop: Caso o contrato não possa distinguir as condições de AC-AVALIACAO-1 e AC-AVALIACAO-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-AVALIACAO-1 de AC-AVALIACAO-2 na mesma versão antes de liberar avaliacao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/avaliacao.test.ts`. Ainda não executado. Exercitar «há referência humana autorizada e caso elegível» e «falta cobertura de um canal». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/evaluation.ts`, implementar e validar o contrato BR-AVALIACAO na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/avaliacao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-AVALIACAO e dos consumidores de avaliacao.

## Task 11.03: Atendimento assistido

- Depends on: 11.02, 9.09
- Needs: 11.02 => avaliacao
- Needs: 9.09 => revisao
Rule scenario: BR-ASSISTIDA => AC-ASSISTIDA-1
Rule scenario: BR-ASSISTIDA => AC-ASSISTIDA-2
Rule readiness: ready

- Outcome: Atendimento assistido: limitar o modo assistido a sugestão para revisão explícita.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: assistida
- Write paths: lib/ai/rollout/assisted.ts, tests/unit/agrelli/assistida.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-ASSISTIDA-1: exibir rascunho sem chamada externa; AC-ASSISTIDA-2: não iniciar turno automático.
- Stop: Caso o contrato não possa distinguir as condições de AC-ASSISTIDA-1 e AC-ASSISTIDA-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-ASSISTIDA-1 de AC-ASSISTIDA-2 na mesma versão antes de liberar assistida.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/assistida.test.ts`. Ainda não executado. Exercitar «chega pergunta elegível durante atendimento assistido» e «a conversa está sob responsabilidade humana sem solicitação de ajuda». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/assisted.ts`, implementar e validar o contrato BR-ASSISTIDA na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/assistida.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ASSISTIDA e dos consumidores de assistida.

## Task 11.04: Autorização humana da entrega

- Depends on: 11.03
- Needs: 11.03 => assistida
Rule scenario: BR-APROVACAO => AC-APROVACAO-1
Rule scenario: BR-APROVACAO => AC-APROVACAO-2
Rule readiness: ready

- Outcome: Autorização humana da entrega: exigir decisão para a versão exata e reavaliar a rota na saída.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: aprovacao
- Write paths: lib/ai/rollout/approval.ts, tests/unit/agrelli/aprovacao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-APROVACAO-1: simular entrega somente na conta e canal daquele episódio; AC-APROVACAO-2: negar extensão a outros clientes.
- Stop: Caso o contrato não possa distinguir as condições de AC-APROVACAO-1 e AC-APROVACAO-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-APROVACAO-1 de AC-APROVACAO-2 na mesma versão antes de liberar aprovacao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/aprovacao.test.ts`. Ainda não executado. Exercitar «a versão atual é aprovada por operador habilitado» e «o operador tenta aprovar em massa por aprovação anterior». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/approval.ts`, implementar e validar o contrato BR-APROVACAO na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/aprovacao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-APROVACAO e dos consumidores de aprovacao.

## Task 11.05: Piloto delimitado

- Depends on: 11.04, 1.10, 9.12
- Needs: 11.04 => aprovacao
- Needs: 1.10 => sizing
- Needs: 9.12 => prova-copiloto-privado
Rule scenario: BR-PILOTO => AC-PILOTO-1
Rule scenario: BR-PILOTO => AC-PILOTO-2
Rule readiness: blocked

- Outcome: Piloto delimitado: exigir escopo explícito de teste por ambiente, conta, canal, destinatário, agente e prazo.
- Owner/resolver: Supervisor de atendimento. Marcelo e operação: delimitar conta, autoridade, janela e reversão
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md. Para Yasmim, prova integrada privada aceita; não inferir autorização de conta, canal, autonomia ou escopo a partir dela.
- Produces: piloto
- Write paths: lib/ai/rollout/pilot.ts, tests/unit/agrelli/piloto.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-PILOTO-1: permitir o ensaio com receptor controlado e registrar evidência; AC-PILOTO-2: não chamar transporte nem usar uma rota alternativa.
- Stop: Bloqueio G6 no desenho. Caso o contrato não possa distinguir as condições de AC-PILOTO-1 e AC-PILOTO-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Marcelo e operação: delimitar conta, autoridade, janela e reversão. Revalidar insumos e distinguir por prova AC-PILOTO-1 de AC-PILOTO-2 na mesma versão antes de liberar piloto.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/piloto.test.ts`. Ainda não executado. Exercitar «a fixture cumpre todas as dimensões definidas» e «só o nome de exibição corresponde». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/pilot.ts`, implementar e validar o contrato BR-PILOTO na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/piloto.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-PILOTO e dos consumidores de piloto.

## Task 11.06: Concessão restrita por capacidade

- Depends on: 11.05
- Needs: 11.05 => piloto
Rule scenario: BR-NIVEL => AC-NIVEL-1
Rule scenario: BR-NIVEL => AC-NIVEL-2
Rule readiness: ready

- Outcome: Concessão restrita por capacidade: promover uma única classe de atendimento por decisão versionada e revogável.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: nivel
- Write paths: lib/ai/rollout/levels.ts, tests/unit/agrelli/nivel.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-NIVEL-1: não ampliar para SMS, envio de cobrança ou alteração cadastral; AC-NIVEL-2: interromper a classe elevada sem renovar pelo uso.
- Stop: Caso o contrato não possa distinguir as condições de AC-NIVEL-1 e AC-NIVEL-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-NIVEL-1 de AC-NIVEL-2 na mesma versão antes de liberar nivel.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/nivel.test.ts`. Ainda não executado. Exercitar «aprovação específica libera perguntas gerais no direct» e «o prazo da decisão expira». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/levels.ts`, implementar e validar o contrato BR-NIVEL na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/nivel.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-NIVEL e dos consumidores de nivel.

## Task 11.07: Resposta pública contextual

- Depends on: 11.06, 7.10
- Needs: 11.06 => nivel
- Needs: 7.10 => projecao
Rule scenario: BR-AUTOMATICO => AC-AUTOMATICO-1
Rule scenario: BR-AUTOMATICO => AC-AUTOMATICO-2
Rule scenario: BR-AUTOMATICO => AC-AUTOMATICO-3
Rule readiness: ready

- Outcome: Resposta pública contextual: responder no idioma do contato, com uma micropergunta quando necessária e sem prometer fatos não verificados.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: automatico
- Write paths: lib/agent-engine/agent/inbound-turn.ts, lib/ai/rollout/public-policy.ts, tests/unit/agrelli/automatico.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-AUTOMATICO-1: orientar sobre Captador e bio quando pertinente, sem exigir cadastro ou enviar formulário bruto; AC-AUTOMATICO-2: orientar apenas ao canal autorizado sem consultar cadastro financeiro; AC-AUTOMATICO-3: preservar pendência antes da etapa de agenda, sem improvisar disparo.
- Stop: Caso o contrato não possa distinguir as condições de AC-AUTOMATICO-1 e AC-AUTOMATICO-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-AUTOMATICO-1 de AC-AUTOMATICO-2 na mesma versão antes de liberar automatico.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/automatico.test.ts`. Ainda não executado. Exercitar «há dúvida geral no Instagram» e «é pedido de aluno por cobrança em SMS». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/agent-engine/agent/inbound-turn.ts`, implementar e validar o contrato BR-AUTOMATICO na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/automatico.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-AUTOMATICO e dos consumidores de automatico.

## Task 11.08: Intervenção e retomada pública

- Depends on: 11.07, 4.09
- Needs: 11.07 => automatico
- Needs: 4.09 => handoff
Rule scenario: BR-HUMANO => AC-HUMANO-1
Rule scenario: BR-HUMANO => AC-HUMANO-2
Rule readiness: ready

- Outcome: Intervenção e retomada pública: interromper automação em pedido de humano, bloqueio ou nova posse incompatível.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: humano
- Write paths: lib/ai/rollout/handoff.ts, tests/unit/agrelli/humano.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-HUMANO-1: emitir uma transferência com resumo privado e cancelar retorno automático conflitante; AC-HUMANO-2: revalidar escopo antes de admitir nova fala, sem repetir a anterior.
- Stop: Caso o contrato não possa distinguir as condições de AC-HUMANO-1 e AC-HUMANO-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-HUMANO-1 de AC-HUMANO-2 na mesma versão antes de liberar humano.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/humano.test.ts`. Ainda não executado. Exercitar «uma pessoa pede atendimento humano» e «o responsável devolve o caso por ação vigente». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/handoff.ts`, implementar e validar o contrato BR-HUMANO na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/humano.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-HUMANO e dos consumidores de humano.

## Task 11.09: Qualidade e incidentes

- Depends on: 11.08
- Needs: 11.08 => humano
Rule scenario: BR-QUALIDADE => AC-QUALIDADE-1
Rule scenario: BR-QUALIDADE => AC-QUALIDADE-2
Rule readiness: ready

- Outcome: Qualidade e incidentes: medir integridade, atraso, edição, demandas vencidas e custo com cobertura e versão explícitas.
- Owner/resolver: Supervisor de atendimento. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: roteiro comercial aprovado, receptor de teste e política de versão conhecida; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md.
- Produces: qualidade
- Write paths: lib/ai/rollout/quality.ts, tests/unit/agrelli/qualidade.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-QUALIDADE-1: bloquear expansão, preservar evidência e acionar responsável; AC-QUALIDADE-2: contar edição separadamente e não registrar vazamento.
- Stop: Caso o contrato não possa distinguir as condições de AC-QUALIDADE-1 e AC-QUALIDADE-2, ou falte roteiro comercial aprovado, receptor de teste e política de versão conhecida, suspender.
- Resume: Revalidar insumos e distinguir por prova AC-QUALIDADE-1 de AC-QUALIDADE-2 na mesma versão antes de liberar qualidade.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/qualidade.test.ts`. Ainda não executado. Exercitar «revisão detecta publicação privada indevida mesmo com alta taxa de aceitação» e «uma resposta foi apenas editada sem incidente». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/quality.ts`, implementar e validar o contrato BR-QUALIDADE na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/qualidade.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-QUALIDADE e dos consumidores de qualidade.

## Task 11.10: Expansão por domínio e canal

- Depends on: 11.09, 8.12, 9.12, 9.13
- Needs: 11.09 => qualidade
- Needs: 8.12 => rota-direta-yasmim
- Needs: 9.12 => prova-copiloto-privado
- Needs: 9.13 => veto-entrega-piloto
Rule scenario: BR-EXPANSAO => AC-EXPANSAO-1
Rule scenario: BR-EXPANSAO => AC-EXPANSAO-2
Rule scenario: BR-EXPANSAO => AC-EXPANSAO-3
Rule scenario: BR-EXPANSAO => AC-EXPANSAO-4
Rule readiness: blocked

- Outcome: Expansão por domínio e canal: exigir critérios aceitos, ensaio de reversão e autorização para cada novo recorte.
- Owner/resolver: Supervisor de atendimento. Marcelo e operação: delimitar conta, autoridade, janela e reversão
- Inputs: roteiro comercial aprovado, receptor de teste, política de versão conhecida, autorização e ensaio de reversão para o escopo candidato; docs/agrelli/plataforma/TESTES.md e specs/atendimento-publico/spec.md. Para Yasmim, consumir F8.12, F9.12 (incluindo `admin-agente`) e os dois contrastes AC-REVISAO-2/3 de F9.13 nos mesmos bytes, vínculo, versão efetiva e escopo do piloto. A etapa privada não exige AC-REVISAO-1.
- Insumo condicional de F11.10: se a rota foi transferida, exigir `duplicados` de F12.09 na mesma organização, instalação, conta, inbox, canal e geração, incluindo leitura posterior e paridade humana. Se a rota não foi transferida, exigir a qualificação do caminho vigente, com autoridade exclusiva, recibos, paridade humana e reversão próprios. Conferir o vínculo da prova antes de admitir a combinação; não adicionar dependência incondicional de F12.09. A base autoritativa não muda.
- Produces: expansao
- Write paths: lib/ai/rollout/expansion.ts, tests/unit/agrelli/expansao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: none
- Acceptance: AC-EXPANSAO-1: liberar somente a combinação identificada; AC-EXPANSAO-2: manter o nível anterior sem promoção automática. Controle negativo: recibos privados faltantes ou de bytes/versão divergentes vetam expansão mesmo com qualidade aprovada. Exigir zero fila de entrega, despacho ou envio na prova privada; não tomar isso como prova do novo canal. AC-EXPANSAO-3: distinguir prova da mesma rota e geração de prova ausente, expirada ou de vizinha; revogar a autonomia invalida efeitos e retornos pendentes sem tirar posse humana. AC-EXPANSAO-4: com qualificação própria, avaliar rota não transferida sem depender da virada; sem a prova, conservar o nível anterior.
- Stop: Bloqueio G6 no desenho. Suspender quando faltar prova aplicável, insumo comercial, receptor de teste, política de versão conhecida ou gate de D4/G5 do recorte. Bloquear resultado de aprovação sem vínculo vigente, sem fallback de rota.
- Resume: Marcelo e operação: delimitar conta, autoridade, janela e reversão. Revalidar insumos e demonstrar os quatro ACs na mesma versão antes de liberar `expansao`.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/expansao.test.ts`. Ainda não executado. Exercitar recorte aprovado, canal similar sem autorização, transferência com prova certa versus ausente/estranha e caminho não transferido qualificado versus sem prova. Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/ai/rollout/expansion.ts`, implementar e validar o contrato BR-EXPANSAO na fronteira indicada; simular a janela de decisão e o veto imediatamente antes do transporte.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/expansao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-EXPANSAO e dos consumidores de expansao.

## Task 12.03: Integridade de fatos e objetos

- Depends on: 2.06, 12.16
- Needs: 2.06 => objetos
- Needs: 12.16 => base-dev
Rule scenario: BR-INTEGRIDADE => AC-INTEGRIDADE-1
Rule scenario: BR-INTEGRIDADE => AC-INTEGRIDADE-2
Rule readiness: ready

- Outcome: Provar integridade de fatos e objetos sintéticos antes e depois de fechar e reabrir o mesmo PGlite, sem consumir restauro de referência nem G2.
- Owner/resolver: Responsável da transição. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: fixtures nativas de duas organizações, chaves e valores esperados, mídia privada, revisões, vínculos, ACL e recibos; base descartável preparada pela mesma composição de `base-dev`. Exercer `objetos` pela fronteira efetiva, com canal e efeitos externos desligados.
- Produces: integridade
- Write paths: tests/unit/agrelli/integridade.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pglite:fixture, ipc:fixture
- Acceptance: AC-INTEGRIDADE-1: reler pelo consumidor chaves, fatos, revisões, digest, vínculo e ACL após reabrir o mesmo volume. AC-INTEGRIDADE-2: reprovar ACL ampliada com bytes iguais, chaves trocadas com total igual ou replay com novo efeito. Distinguir zero, vazio e nulo. Onde houver exclusão ou anonimização no contrato do consumidor, a reapresentação de uma revisão anterior não pode repor o conteúdo ou direito removido.
- Stop: Volume ou versão divergente, ACL não comprovável ou fixture sem oráculo independente. Não consultar outra base nem criar cópia operacional para completar a prova.
- Resume: Revalidar o mesmo catálogo, clientes e objetos sintéticos, demonstrar os contrastes e liberar `integridade` para F12.17; restauro isolado e falha abrupta continuam nas frentes F1.08/09 e F12.06.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/integridade.test.ts`. Ainda não executado. Contrastar vínculo correto com ACL ampliada, chave substituída e replay duplicado. Se o comportamento já for conforme, registrar caracterização sem fabricar RED.
- Fronteira da prova: reutilizar o proprietário e a composição DEV para fechar e reabrir o mesmo volume; usar a interface existente de objetos. Divergência que exija alteração em F2.06 retorna ao dono desse contrato.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/integridade.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-INTEGRIDADE e dos consumidores de integridade.

## Task 12.04: Paridade comercial e analítica

- Depends on: 2.08, 2.09, 12.16
- Needs: 2.08 => postgrest
- Needs: 2.09 => rpc
- Needs: 12.16 => base-dev
Rule scenario: BR-METRICAS => AC-METRICAS-1
Rule scenario: BR-METRICAS => AC-METRICAS-2
Rule readiness: ready

- Outcome: Paridade comercial e analítica: comparar com a mesma coorte, período, regra, moeda, janela e cobertura.
- Owner/resolver: Responsável da transição. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: contratos do dashboard, incluindo [métricas da Jornada](../../../docs/agrelli/jornada-aquisicao/SDD.md#4-contrato-semântico-das-métricas), expectativas independentes por fixture e composição PGlite local. Nenhuma consulta a Typeform, Stripe ou Meta; casos fora do escopo vigente ficam sintéticos e sem promoção.
- Produces: metricas
- Write paths: tests/unit/agrelli/metricas.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pglite:fixture, ipc:fixture
- Acceptance: AC-METRICAS-1: comparar por grão estável e manter resultado equivalente; AC-METRICAS-2: impedir aceite por total global.
- Stop: Sem regra vigente, grão, cobertura ou oráculo para uma métrica, devolver a lacuna ao dono; não consultar um provedor como substituto.
- Resume: Revalidar insumos e distinguir por prova AC-METRICAS-1 de AC-METRICAS-2 na mesma versão antes de liberar metricas.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/metricas.test.ts`. Ainda não executado. Variar ordem, duplicar replay e contrastar total igual com moeda ou período divergente. Usar caracterização se o comportamento já for conforme.
- Fronteira da prova: exercitar os contratos existentes de API e tela sobre a fixture e sua expectativa, distinguindo vazio legítimo, indisponibilidade e acesso negado. Se o consumidor violar o contrato, devolver ao seu dono; não criar um segundo read model para a prova.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/metricas.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-METRICAS e dos consumidores de metricas.

## Task 12.05: Equivalência de permissões

- Depends on: 2.05, 12.16
- Needs: 2.05 => tenant
- Needs: 12.16 => base-dev
Rule scenario: BR-ACESSOS => AC-ACESSOS-1
Rule scenario: BR-ACESSOS => AC-ACESSOS-2
Rule readiness: ready

- Outcome: Comprovar acesso permitido e negação em recursos adjacentes para atores sintéticos, preservando revogação e isolamento entre organizações.
- Owner/resolver: Responsável da transição. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: composição DEV, dois atores sintéticos vinculados, matriz de papéis e recursos, sessão revogável e fronteira autenticada entregue pelo responsável de G3. Não criar login paralelo nem tratar socket como credencial.
- Produces: acessos
- Write paths: tests/unit/agrelli/acessos.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pglite:fixture, ipc:fixture
- Acceptance: AC-ACESSOS-1: exibir exclusivamente o recorte autorizado e negar o recurso vizinho; AC-ACESSOS-2: revogar o vínculo e impedir reaparecimento do direito por replay. Provar em acesso direto e na superfície consumidora afetada.
- Stop: Sem fronteira autenticada, política efetiva, matriz de autorização ou segregação das fixtures, manter pendente e devolver ao dono aplicável.
- Resume: Revalidar insumos e distinguir por prova AC-ACESSOS-1 de AC-ACESSOS-2 na mesma versão antes de liberar acessos.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/acessos.test.ts`. Ainda não executado. Contrastar ator autorizado, vizinho negado e reapresentação após revogação. Usar caracterização se o comportamento já for conforme.
- Fronteira da prova: usar os guards e a porta tipada da composição. Divergência de identidade, sessão ou autorização retorna ao responsável por F2.01–09; não trocar o contrato para obter resultado verde.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/acessos.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-ACESSOS e dos consumidores de acessos.

## Task 12.06: Ensaio de restauração operacional

- Depends on: 1.08, 1.09, 12.03, 12.04, 12.05
- Needs: 1.08 => restauro
- Needs: 1.09 => falha
- Needs: 12.03 => integridade
- Needs: 12.04 => metricas
- Needs: 12.05 => acessos
Rule scenario: BR-RECUPERACAO => AC-RECUPERACAO-1
Rule scenario: BR-RECUPERACAO => AC-RECUPERACAO-2
Rule readiness: ready

- Outcome: Ensaio de restauração operacional: restaurar em ambiente isolado e medir perda, tempo e retomada contra critérios acordados.
- Owner/resolver: Responsável da transição. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: corte lógico sintético nativo PGlite, posições, recibos, catálogo, fronteira de recuperação e critérios de referência acordados sob G2; [provas existentes](../../../docs/agrelli/plataforma/TESTES.md#contratos-e-recuperação-no-pglite). Esta saída não condiciona F12.16/17.
- Produces: recuperacao
- Write paths: lib/migration/restore-drill.ts, tests/unit/agrelli/recuperacao.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pglite:fixture
- Acceptance: AC-RECUPERACAO-1: emitir resultado do ensaio separado do aceite de produção; AC-RECUPERACAO-2: bloquear a retomada e reconciliar antes de promover.
- Stop: Sem corte lógico sintético consistente, recursos autorizados ou critérios de referência acordados, suspender a prova de recuperação; não bloquear a reabertura funcional de DEV por esse motivo.
- Resume: Revalidar insumos e distinguir por prova AC-RECUPERACAO-1 de AC-RECUPERACAO-2 na mesma versão antes de liberar recuperacao.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/recuperacao.test.ts`. Ainda não executado. Exercitar «todas as posições, evidências e invariantes são recuperadas» e «um envio anterior aparece pronto para novo disparo». Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/migration/restore-drill.ts`, compor o restauro PGlite existente em volume descartável isolado e reler fatos, ACL, posições e recibos, medindo perda e tempo sem reenvio.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/recuperacao.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RECUPERACAO e dos consumidores de recuperacao.

## Task 12.08: Virada seletiva de consumidores

- Depends on: 0.09, 6.12, 12.15
- Needs: 0.09 => autoridade
- Needs: 6.12 => corte-cw
- Needs: 12.15 => exclusividade-pre-canal
Rule scenario: BR-CONSUMIDORES => AC-CONSUMIDORES-1
Rule scenario: BR-CONSUMIDORES => AC-CONSUMIDORES-2
Rule scenario: BR-VIRADA => AC-VIRADA-1
Rule scenario: BR-VIRADA => AC-VIRADA-2
Rule readiness: blocked

- Outcome: Integrar a barreira de F12.15 no consumidor da rota qualificada, com atendimento humano e autonomia pública desligada. `consumidores` reúne o atestado preparatório, os dois contrastes repetidos no consumidor, a revalidação na janela, o recibo da virada autorizada e a releitura de posição, geração e operação humana. A base da instalação permanece a mesma.
- Owner/resolver: Responsável da transição. Marcelo e operação: delimitar conta, autoridade, janela e reversão
- Inputs: `autoridade`, `corte-cw` e `exclusividade-pre-canal` da rota aplicável; comprovação de rota externa ativa, autorização e janela G6, composição de persistência vigente qualificada, posições e inventário. Exercitar os dois contrastes pela fronteira do consumidor com receptor sintético antes da ativação. Na janela efetiva, revalidar escopo, congelamento, drenagem, conciliação, posição, exclusividade e geração antes de habilitar. `virada` de F0.08 não é entrada.
- Produces: consumidores
- Write paths: lib/migration/cutover.ts, tests/unit/agrelli/consumidores.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/migration/route-fence.ts
- Shared resources: cutover:canal, cutover:autoridade
- Acceptance: AC-CONSUMIDORES-1: após revalidar os controles na janela, trocar somente a rota autorizada mantendo a base vigente; reler entrada e resposta humanas únicas, autoria, audiência, posição, posse, próximo passo e recibo. Eco só reconcilia, nota não cruza audiência e replay não cria turno de IA, envio autônomo ou follow-up. A outra rota conserva dono e posição. Antes da ativação, repetir os contrastes pela integração com a operação de F12.15: AC-VIRADA-1, posição confirmada em nova geração autorizada quando não há escrita nem efeito em trânsito; AC-CONSUMIDORES-2/AC-VIRADA-2, veto ao retorno simples e volta somente após congelar e verificar o delta inverso, incluindo posições, históricos, mídia, consentimento, audiência e recibos; se incerto, reter sem reenvio. Entregar as provas do consumidor a F0.08, vinculadas à rota e ao candidato.
- Stop: Rota externa não comprovada ou G6/G1 aplicáveis não satisfeitos; falta de paridade, ensaio de retorno, posição, exclusividade prévia vigente ou conciliação; automação pública, fuga de audiência ou perda de isolamento. Reter apenas a rota afetada.
- Resume: Marcelo e operação delimitam conta, base efetiva, janela e reversão. Reconciliar efeitos na rota original, repetir os contrastes no mesmo candidato e comprovar a exclusividade atual antes da habilitação.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/consumidores.test.ts`. Ainda não executado. Exercitar rota autorizada e IA desligada, falta de exclusividade, reversão sem nova escrita e veto após escrita sem delta verificado. Isolar a asserção de comportamento, não aceitar falha de importação.
- Mudança mínima: em `lib/migration/cutover.ts`, aplicar a barreira revalidada de F12.15 antes da habilitação; pelo receptor isolado, aplicar a mesma fronteira aos dois contrastes de reversão e às releituras, sem segundo escritor.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/consumidores.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Prova específica: uma troca de canal não escolhe o motor. A prova posterior da exclusividade pertence a F12.09; a entrega DEV é independente da transferência.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-CONSUMIDORES e dos consumidores de consumidores.

## Task 12.09: Desativação de caminhos concorrentes

- Depends on: 12.08, 12.15, 10.13
- Needs: 12.08 => consumidores
- Needs: 12.15 => exclusividade-pre-canal
- Needs: 10.13 => n8n
Rule scenario: BR-DUPLICADOS => AC-DUPLICADOS-1
Rule scenario: BR-DUPLICADOS => AC-DUPLICADOS-2
Rule readiness: ready

- Outcome: Confirmar depois da ativação que nenhuma automação, agendador ou plugin antigo ainda escreve na rota transferida. `duplicados` correlaciona prova prévia, geração vigente, tentativa tardia vetada, paridade humana relida e posição/recibos do recorte exato.
- Owner/resolver: Responsável da transição. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: prova de exclusividade prévia e recibo de virada da mesma organização, instalação, conta, inbox, canal e geração; inventário de automações e releitura de posições, obrigações e recibos. O escopo vizinho e a base autoritativa são controles.
- Produces: duplicados
- Write paths: tests/unit/agrelli/duplicados.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: cutover:canal
- Acceptance: AC-DUPLICADOS-1: verificar veto e auditoria de tentativa tardia da geração antiga e uma única passagem humana na geração nova, com recibo, posições, posse, audiência, ausência de IA autônoma e rota vizinha preservada. AC-DUPLICADOS-2: verificar no mesmo controle que escritor impossível de conter reteve a habilitação antes da virada e acionou o responsável; reler a evidência prévia de F12.15 e repetir o contraste sintético. A confirmação posterior não substitui o veto prévio.
- Stop: Geração, escopo ou recibos divergentes, duplicação, público indevido, escritor concorrente ou prova prévia ausente: não homologar a troca, conter a rota e reconciliar sem reenvio.
- Resume: Conciliar recibos e gerações e demonstrar os dois ACs antes de liberar `duplicados`. Em F11.10 esse resultado só é insumo da combinação cuja rota foi transferida.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/duplicados.test.ts`. Ainda não executado. Exercitar «uma tentativa tardia da geração anterior é observada» e «o escritor legado segue ativo sem possibilidade de contenção». Isolar a asserção de comportamento, não aceitar falha de importação.
- Fronteira da prova: executar o controle de `lib/migration/route-fence.ts` de F12.15 pelo consumidor de F12.08, nos contrastes de contenção prévia e de releitura posterior. A eventual correção de `route-fence.ts` pertence ao dono de F12.15.
- GREEN command and observed result: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/duplicados.test.ts`. Ainda não executado. Exigir todos os AC vinculados e regressão após refatorar.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-DUPLICADOS e dos consumidores de duplicados.

## Task 12.11: Retirada dos plugins substituídos

- Depends on: 12.09, 5.12, 6.12
- Needs: 12.09 => duplicados
- Needs: 5.12 => corte-dc
- Needs: 6.12 => corte-cw
Rule scenario: BR-RETIRAR-PLUGINS => AC-RETIRAR-PLUGINS-1
Rule scenario: BR-RETIRAR-PLUGINS => AC-RETIRAR-PLUGINS-2
Rule readiness: blocked

- Outcome: Retirada dos plugins substituídos: separar retirada dos plugins de plataforma antigos da manutenção do conector Agrelli e sessões Hermes.
- Owner/resolver: Responsável da transição. Marcelo e operação: delimitar conta, autoridade, janela e reversão
- Inputs: lote sintético consistente, posições e inventário de consumidores; docs/agrelli/plataforma/TRANSICAO.md e specs/transicao-operacional/spec.md.
- Produces: retirar-plugins
- Write paths: docs/agrelli/plataforma/HERMES.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: cutover:canal, cutover:autoridade
- Acceptance: AC-RETIRAR-PLUGINS-1: emitir dossiê para desativação seletiva pelo dono do Hermes; AC-RETIRAR-PLUGINS-2: não remover o pacote compartilhado nem alterar seu perfil.
- Stop: Bloqueio G6 no desenho. Caso o contrato não possa distinguir as condições de AC-RETIRAR-PLUGINS-1 e AC-RETIRAR-PLUGINS-2, ou falte lote sintético consistente, posições e inventário de consumidores, suspender.
- Resume: Marcelo e operação: delimitar conta, autoridade, janela e reversão. Revalidar insumos e distinguir por prova AC-RETIRAR-PLUGINS-1 de AC-RETIRAR-PLUGINS-2 na mesma versão antes de liberar retirar-plugins.
- Conferência documental: partir de `docs/agrelli/plataforma/HERMES.md` e do [delta](specs/transicao-operacional/spec.md), reconstruir a decisão nos casos AC-RETIRAR-PLUGINS-1, AC-RETIRAR-PLUGINS-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Fechamento Bridge — F12.11: examinar com o dono do Hermes a decisão de retirada contra inventário por perfil, contraste sem assinante versus plugin compartilhado, usando resultados dos ensaios F5.12/F6.12/F12.09. O dossiê é evidência de decisão e não executa o consumidor Hermes; sem fronteira de ensaio autorizada para AC-RETIRAR-PLUGINS-1/2 e RED/GREEN por ID, manter fechamento bloqueado além de G6.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RETIRAR-PLUGINS e dos consumidores de retirar-plugins.

## Task 12.12: Encerramento seletivo do atendimento DataCrazy

- Depends on: 12.11, 12.09
- Needs: 12.11 => retirar-plugins
- Needs: 12.09 => duplicados
Rule scenario: BR-RETIRAR-DC => AC-RETIRAR-DC-1
Rule scenario: BR-RETIRAR-DC => AC-RETIRAR-DC-2
Rule readiness: blocked

- Outcome: Encerramento seletivo do atendimento DataCrazy: condicionar retirada de cada canal ao histórico, atendimento e reversibilidade confirmados no destino.
- Owner/resolver: Responsável da transição. Marcelo e operação: delimitar conta, autoridade, janela e reversão
- Inputs: `retirar-plugins`; registro do ensaio de corte e veto de rotas de F12.08/09, duas contas sintéticas com rotas e histórico distinguíveis, posições e inventário de consumidores; docs/agrelli/plataforma/TRANSICAO.md e specs/transicao-operacional/spec.md. G6 e mandato de ensaio delimitam o início da execução.
- Produces: retirar-dc
- Write paths: docs/agrelli/plataforma/DATACRAZY.md, tests/unit/agrelli/retirar-dc.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: cutover:canal, cutover:autoridade
- Acceptance: AC-RETIRAR-DC-1: no ensaio pelo controle de rota F12.08/09, desativar o atendimento apenas da conta sintética homologada. Reler as duas rotas, histórico e marco de recuperação: a outra conta mantém sua configuração, o histórico permanece consultável e nenhuma entrega externa ocorre. AC-RETIRAR-DC-2: com nota ou mídia sem correspondência e sem decisão de tratamento, negar o corte de seu escopo, preservar rota e origem necessárias à recuperação e verificar a ausência de escrita destrutiva ou descarte.
- Stop: Bloqueio G6 no desenho. Caso o contrato não possa distinguir as condições de AC-RETIRAR-DC-1 e AC-RETIRAR-DC-2, ou falte lote sintético consistente, posições e inventário de consumidores, suspender.
- Resume: Marcelo e operação: delimitar conta, autoridade, janela e reversão. Revalidar insumos e distinguir por prova AC-RETIRAR-DC-1 de AC-RETIRAR-DC-2 na mesma versão antes de liberar retirar-dc.
- Ensaio e evidência futuros: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/retirar-dc.test.ts` pelo controle de rota do ensaio, com conexões e dados sintéticos isolados de qualquer provedor. No RED, contrastar a ação sem recorte de conta e a decisão sem veto à perda; se algum comportamento já passar, registrar caracterização sem declarar RED para esse caso. No GREEN, provar os dois cenários no mesmo candidato, com readback comparável das rotas, histórico e origem. Registrar por ID os resultados efetivamente observados e os `policy_test` de AC-RETIRAR-DC-1/2. Vincular o dossiê DataCrazy a essa prova; sem evidências válidas no contrato do Bridge, manter fechamento bloqueado além de G6.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-RETIRAR-DC e dos consumidores de retirar-dc.

## Task 12.13: Handoff operacional e documentação

- Depends on: 0.08, 12.12, 10.03, 10.04, 10.05, 10.06, 10.09, 10.10, 10.11, 10.12, 10.14
- Needs: 0.08 => virada
- Needs: 12.12 => retirar-dc
- Needs: 10.03 => meet
- Needs: 10.04 => telnyx
- Needs: 10.05 => gmail
- Needs: 10.06 => curseduca
- Needs: 10.09 => google-ads
- Needs: 10.10 => obsidian
- Needs: 10.11 => manychat
- Needs: 10.12 => mautic
- Needs: 10.14 => imoveis
Rule scenario: BR-OPERACAO => AC-OPERACAO-1
Rule scenario: BR-OPERACAO => AC-OPERACAO-2
Rule readiness: ready

- Outcome: Handoff operacional das capacidades externas: entregar procedimentos praticados, evidência e limites de recuperação por capacidade. O handoff DEV está em F12.17.
- Owner/resolver: Responsável da transição. Divergência de produto retorna ao responsável da decisão em design.md.
- Inputs: inventário e posição por capacidade; evidências e autorizações do escopo externo aplicável; [runbooks](../../../docs/agrelli/plataforma/RUNBOOKS.md) e [contrato](specs/transicao-operacional/spec.md#requirement-handoff-operacional-e-documentação). Não presumir que as integrações estejam ativas.
- Produces: operacao
- Write paths: docs/agrelli/plataforma/RUNBOOKS.md, docs/index.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: cutover:canal
- Acceptance: AC-OPERACAO-1: registrar recuperação praticada por versão, capacidade e escopo, com `virada`, releitura posterior e retiradas da rota transferida aplicável. AC-OPERACAO-2: sem prova de consumidor, manter aceite pendente. Autonomia autorizada tem evidências e limites próprios.
- Stop: Sem atividade e autorização comprovadas para o escopo externo ou sem prova pertinente, manter pendente a afirmação de disponibilidade.
- Resume: Revalidar insumos e distinguir por prova AC-OPERACAO-1 de AC-OPERACAO-2 na mesma versão antes de liberar operacao.
- Conferência documental: partir de `docs/agrelli/plataforma/RUNBOOKS.md` e do [delta](specs/transicao-operacional/spec.md), reconstruir a decisão nos casos AC-OPERACAO-1, AC-OPERACAO-2 e comparar com o consumidor. Sem RED artificial. Validação de estrutura: `openspec validate consolidar-plataforma-agrelli --strict --no-interactive` seguida de revisão dos links e das evidências pertinentes.
- Fechamento Bridge — F12.13: operador independente reproduz a recuperação da capacidade aplicável, com versão e recibo; em rota transferida, relê F0.08 e F12.08/09. Só fechar com provas admitidas dos dois ACs e RED/GREEN observáveis na fronteira aplicável; não exigir restauro de banco para a rota de canal nem usar runbook como evidência de efeito. Nenhuma transferência aguarda este handoff para ensaiar ou ativar sob seus próprios gates.
- Review candidate identity and reviewer: pendentes da implementação; exigir revisão independente de BR-OPERACAO e dos consumidores de operacao.

## Task 12.15: Exclusividade prévia e reversão do canal

- Depends on: 0.13, 6.12, 10.13
- Needs: 0.13 => mapa-reversao
- Needs: 6.12 => corte-cw
- Needs: 10.13 => n8n
Rule scenario: BR-EXCLUSIVIDADE-PRE => AC-EXCLUSIVIDADE-PRE-1
Rule scenario: BR-EXCLUSIVIDADE-PRE => AC-EXCLUSIVIDADE-PRE-2
Rule scenario: BR-DUPLICADOS => AC-DUPLICADOS-2
Rule scenario: BR-VIRADA => AC-VIRADA-1
Rule scenario: BR-VIRADA => AC-VIRADA-2
Rule readiness: ready

- Outcome: Provar a barreira de exclusividade prévia e os dois contrastes da reversão pela operação própria de `lib/migration/route-fence.ts`, em composição sintética e com a IA pública desligada. `exclusividade-pre-canal` vincula organização, instalação, conta, inbox, canal, geração, posições, contenção, recibos e os dois resultados à versão ensaiada. F12.08 consome a operação e o atestado para a integração e a revalidação na janela autorizada.
- Owner/resolver: Responsável da transição e dono do canal, com os donos de cada escritor. G6 e autorização específica para qualquer contenção ou ativação operacional.
- Inputs: `mapa-reversao`, `corte-cw` para paridade humana, `n8n` e inventário comprovável de API, trabalhador, scheduler, plugin, gateway, script e emissor autorizado pertinente; histórico, posse, consentimento, mídia e versões, com A/B e receptor sintéticos. Identificar ausência de automação ativa por evidência de escopo, nunca pelo nome ou por health. A composição de prova chama a operação de F12.15 sem depender de F12.08, de `lib/migration/cutover.ts` ou de ativação.
- Produces: exclusividade-pre-canal
- Write paths: lib/migration/route-fence.ts, tests/unit/agrelli/exclusividade-pre-canal.test.ts
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts, lib/migration/cutover.ts
- Shared resources: cutover:canal
- Acceptance: AC-EXCLUSIVIDADE-PRE-1: congelar novas saídas da origem no ensaio, drenar reservas, reconciliar efeitos e posição e comprovar veto ao escritor antigo. AC-VIRADA-1: sem escrita nova ou efeito em trânsito, ensaiar a retomada pela posição confirmada, em nova geração autorizada no ensaio. AC-VIRADA-2: após escrita confirmada, vetar a volta simples; no ensaio, só admitir retorno após congelar e verificar delta inverso, integridade de posições, histórico, mídia, consentimento, audiência e recibos, sem reenvio. Registrar os resultados por escopo, versão e geração, sem ativação real e conservando B com o dono anterior. AC-EXCLUSIVIDADE-PRE-2/AC-DUPLICADOS-2: negar habilitação se o legado não puder ser contido, se houver posição ou recibo incerto ou se faltar prova da mesma rota; reter o recorte e acionar o responsável sem recorrer a outra rota.
- Stop: Inventário, autoria ou escopo insuficiente, caminho antigo que ainda pode produzir efeito, lacuna de posição, incerteza de entrega ou ausência de reversão comprovada. Não fazer operação real com a autorização deste ensaio.
- Resume: Obter a evidência faltante, conciliar na rota original e repetir os contrastes no receptor isolado; na janela efetiva F12.08 exige revalidação antes de habilitar o novo escritor.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run tests/unit/agrelli/exclusividade-pre-canal.test.ts`. Ainda não executado. Exercitar contenção, veto de geração antiga, retorno sem escrita e veto após escrita até verificar o delta inverso. Controle negativo: escritor incontível, recibo inconclusivo, revisão ou escopo divergente e prova ausente não liberam habilitação nem retorno.
- GREEN command and observed result: mesmo comando, ainda não executado. Chamar a operação própria de `route-fence.ts` com escritores e receptor sintéticos, sem importar ou aguardar a integração de F12.08. Exigir os cinco cenários vinculados, B preservada e regressões de paridade F6.12; não usar provedor ativo.
- Review candidate identity and reviewer: pendentes; revisão independente dos cinco cenários, da execução autônoma do ensaio e do limite entre atestado preparatório e ativação.

## Task 12.16: Inicialização e reabertura PGlite em DEV

- Depends on: 1.05, 1.07, 1.13, 4.01
- Needs: 1.05 => migrador
- Needs: 1.07 => reserva
- Needs: 1.13 => transporte-dados
- Needs: 4.01 => canais
Rule scenario: BR-BASE-DEV => AC-BASE-DEV-1
Rule scenario: BR-BASE-DEV => AC-BASE-DEV-2
Rule readiness: ready

- Outcome: `base-dev` comprova a preparação explícita e a reabertura do mesmo PGlite pela entrada `pnpm dev:data serve`, com configuração efetiva, um proprietário e DataPort autenticada via socket Unix privado. `pnpm dev` continua sendo a entrada Next do dashboard; integração dos consumidores e pacote ficam em F2.10/11. Nenhuma prova G2/G3 é insumo deste recorte.
- Owner/resolver: Um executor de Plataforma/Infra CRM detém os caminhos e recursos da aplicação depois de admitida; a Lead confirma a exclusividade, resolve divergências e recebe a prova para revisão independente. A escolha da composição foi aprovada pela Lead sob a decisão de Marcelo sobre DEV nativo, conforme a minuta `msg_2866b1b1a001MW9KZHGDA8UmAk`.
- Inputs: [ADR PGlite](../../../docs/agrelli/plataforma/ADR-PGLITE.md#caminho-do-produto), [contrato da composição DEV](../../../docs/agrelli/plataforma/SDD.md#composição-de-dados-dev-f1216), [`migratePglite`](../../../lib/persistence/migrate.ts), [`listenDataService`](../../../workers/data-service.ts), aquisição de posse de F1.03, PGlite 0.6.3 e insumos aceitos acima. Usar a v1 de `initial.sql`, a v2 de `loadLeaseMigration` e a v3 de `loadChannelMigration`, explicitamente nessa ordem. O oráculo do histórico são os três digests fixados no código versionado sobre `[SQL, pré-condição, pós-condição]` em JSON UTF-8; não derivar a expectativa do histórico do próprio volume ou de um exemplo do SDD.
- Produces: base-dev
- Write paths: package.json, workers/data-service.ts, tests/unit/agrelli/base-dev.test.ts, .gitignore, lib/persistence/migrate.ts, lib/persistence/adapters/pglite.ts
- Exclusions: AGENTS.md, lib/env.ts, pnpm-lock.yaml, supabase/baseline.sql, lib/database.types.ts, lib/persistence/migrations, lib/persistence/client, lib/persistence/service
- Shared resources: data:service, data:transport, persistencia:ddl, pglite:fixture, ipc:fixture
- Acceptance: AC-BASE-DEV-1: instalação explícita vazia de dados de negócio, evolução do catálogo de produto com dados nativos, reabertura do mesmo volume e operação tipada autenticada pelo socket da composição normal. AC-BASE-DEV-2: recusar antes de admitir operações se faltar identidade confiável ou autoridade válida, se volume, histórico ou socket forem incompatíveis, ou se o volume estiver ocupado. Verificar ausência de criação, troca ou alteração do volume numa abertura recusada, de exposição SQL e de falso sucesso na manutenção.
- Stop: Divergência de catálogo, configuração ou escopo; autoridade efetiva indeterminada; reserva da Lead, cobertura dos ensaios concorrentes, exclusividade de `agrelli-crm-d1.service`, ciclo da invocação ou limites efetivos não comprovados; colisão ou admissão/encerramento incerto; dependência de rede externa; necessidade de protocolo, SQL, credencial real, G3 ou outro serviço. Não substituir unidade, mudar de nome ou gerenciador, executar por fallback, criar segundo proprietário ou abrir exceção de sandbox.
- Resume: A Lead reconcilia a causa pela mesma unidade no runner. Se a tentativa foi admitida, confirmar o desfecho e a coleta pelo `InvocationID`; se a admissão for incerta, manter a reserva até esclarecer se houve execução. Sob mandato próprio de aplicação, reconfirmar candidato, reservas, cobertura e janela, a [prova de admissão do runner](../../../docs/agrelli/plataforma/TESTES.md#prova-planejada-da-composição-dev-f1216) e o isolamento efetivo. Fazer a prova dos dois AC e obter revisão independente dos mesmos bytes antes de liberar `base-dev`.
- Admissão da aplicação: o manifesto fica intacto no refinamento documental. Sob autorização própria da aplicação, antes de `preflight` e de RED, incluir `.gitignore` e `tests/unit/agrelli/base-dev.test.ts` como `present` no `candidate-manifest.json` e conferir as entradas existentes de `package.json`, `workers/data-service.ts`, `lib/persistence/migrate.ts`, `lib/persistence/adapters/pglite.ts` e dos insumos congelados. O Bridge aceita no `preflight` a adição planejada ainda ausente; rodar `candidate` após criar o teste real e implementar. Não criar placeholder nem incluir volume, socket, registro local da instalação ou arquivos efêmeros da fixture.
- Mudança mínima: ligar `pnpm dev:data install`, `pnpm dev:data update` e `pnpm dev:data serve` ao serviço existente em `workers/data-service.ts`. Derivar `.pglite/data`, `.pglite/ipc/db.sock` e `.pglite/installation.json` da raiz canônica do projeto; aplicar `/.pglite/` em `.gitignore` e comprovar sua cobertura. A instalação explícita prepara volume novo e confirma identidade independente de PGDATA após conferir o catálogo. `install` e `update` não publicam listener; `update` atesta o prefixo conhecido antes de montar para escrita e reaplica a validação transacional no migrador. `serve` atesta o catálogo exato, incluindo histórico e capacidades, antes da montagem gravável, sem criar, atualizar ou reparar volume. Compartilhar a validação entre migrador e adaptador, sem alterar SQL, protocolo ou contrato de operações. O socket canônico deve caber em 107 bytes UTF-8 no Linux; validar diretório/UID/permissões e recusar endpoint existente ou impróprio sem removê-lo. `serve` não anuncia disponibilidade sem autoridade válida, catálogo de operações e vinculação efetiva do listener. Autoridade sintética só pelo ponto de composição confiável do ensaio, nunca pela configuração ou requisição do consumidor.
- Oráculo positivo: em um diretório novo, conferir v3, três versões/digests e zero linhas de negócio. Em outro, preparar o predecessor v2 de produto e criar obrigação e recibo sintéticos por `lease.enqueue`; fechar o proprietário, atualizar explicitamente para v3 e reabrir o mesmo dispositivo/inode. Conferir a obrigação pela leitura interna do titular e reler o mesmo recibo com `lookupReceipt` pelo cliente real autenticado via socket. Repetir `update` e conferir histórico e efeitos sem duplicação. O teste passa pela mesma entrada, carregador de catálogo e adaptação usada pelo serviço DEV; a fixture fornece os insumos sintéticos e a autoridade de teste, não substitui a composição.
- Oráculo negativo: `serve` com volume/registro ausente ou parcial, identidade incorreta, digest divergente mesmo com a versão esperada, segundo processo disputando a posse, socket fora da fronteira privada ou acima do limite, e autoridade ausente; exigir recusa, nenhuma disponibilidade anunciada e nenhum novo listener. A credencial sintética inválida também é recusada pelo listener válido do controle positivo. Comparar dispositivo/inode, entradas e bytes do volume quando existente e não houver escrita deliberada do titular; provar que caminho ausente não foi criado. Na falha transacional de manutenção, reler histórico, versão e dados confirmados anteriores, sem sucesso parcial. Se commit ou fechamento forem incertos, não confirmar atualização, não presumir rollback e não repetir sem conciliar a mesma base.
- Contraste pré-montagem de AC-BASE-DEV-2: chamar `pnpm dev:data update` com identidade e marcador válidos, schema v2 e apenas um digest registrado do prefixo divergente. Na abertura gravável do adaptador, usar um observador interno, sem substituir o PGlite: registrar o início da abertura e a montagem efetiva no hook real de `LockedNodeFilesystem`, após `mount(mod)`. Pela mesma entrada e com o mesmo observador, o controle íntegro v2→v3 deve registrar a montagem real e confirmar v3. O caso divergente deve recusar por histórico incompatível antes da abertura para escrita, com zero inícios, zero montagens graváveis e sem listener; comparar dispositivo/inode e bytes do volume e de `.pglite/installation.json` antes e depois. Este contraste é de `update`, distinto da recusa de `serve` e do rollback após abertura; manter a validação transacional do migrador.
- Isolamento D1 — cobertura: antes de admitir a rodada, a Lead registra a janela e confere, pelas reservas, despachos e demais pontos de partida autorizados do CRM, quem pode iniciar ensaios que disputem a capacidade reservada no runner, inclusive por comando direto ou agendamento. Para cada entrada pertinente, comprovar que as execuções em curso ou que possam iniciar na janela usam a mesma unidade, no mesmo host, UID e gerenciador de usuário, ou que estão excluídas de toda a janela por coordenação autorizada com seu responsável. A ausência momentânea de sessão, processo ou unidade não comprova cobertura. A Lead decide pelos ensaios sob seu controle; para uma entrada concorrente fora desse alcance, exigir confirmação específica do responsável pela execução ou pelo runner de que ela ficará fora da janela. Sem evidência suficiente, manter o Stop. Esta regra não impõe participação a outros projetos nem altera política do host.
- Isolamento D1 — exclusividade do runner: criar a unidade transitória de nome fixo `agrelli-crm-d1.service` com `systemd-run --user` no gerenciador do runner autorizado, sem `--replace`, sem reinício automático e sem fallback. A criação recusa atomicamente a segunda tentativa pelo mesmo nome naquele gerenciador. Iniciar toda a árvore da rodada dentro da unidade, com `Type=exec`, `ExitType=cgroup` e `KillMode=control-group`. Usar `--wait` e `--collect`, com prazo de execução, prazo de parada e escalada a `SIGKILL` definidos na unidade. Verificar os limites efetivos de cgroup e do sandbox (CPU, memória sem swap, tarefas, disco/arquivo e tempo). Registrar host, UID, gerenciador, unidade, `InvocationID`, cgroup, limites e resultado. A saída do cliente de controle ou `MainPID=0` não libera a reserva: confirmar o desfecho da mesma invocação, o cgroup vazio ou removido e a coleta antes da liberação. A exclusão alcança os participantes pelo mesmo nome e gerenciador; os recibos `openchamber-heavy wait/claim` ficam como histórico, sem equivalência de fila, ordem de espera ou prova da rodada atual.
- Isolamento D1 — sandbox e posse do volume: manter o controle da unidade fora do sandbox. Cada rodada usa namespaces privados, sem egress, ambiente inicialmente vazio com allowlist e `envDir: false`, fontes e toolchain somente em leitura, scratch exclusivo como único destino gravável e sem HOME, `.env*`, credenciais, sockets ou volume DEV do host. Usar uma raiz sintética curta sob o scratch atribuído, um worker de teste e um titular por volume; registrar caminho real, mount, dispositivo/inode, PID titular, modo do diretório IPC e tamanho do socket. Na mesma rodada isolada, o processo concorrente deve falhar no `flock` do mesmo diretório antes de abrir o motor; o veto de uma segunda unidade não prova esse contraste. Encerrar cliente, listener e PGlite nessa ordem; a posse do volume só é liberada ao confirmar fechamento ou término do titular.
- RED command and observed failure: `TEST_LOAD_LOCAL_ENV=false pnpm exec vitest run --configLoader bundle --maxWorkers=1 --no-cache tests/unit/agrelli/base-dev.test.ts`, sob D1. Inicial `e6073d98a0a240cba469bf6cd54425a6`: seis falhas esperadas; R1 `888652b6b6e94ac58e4c478e53e45071` e `67dfb7433a3648fdbc9a3b4c76e04ddf`: quatro mais uma falhas de atestado; R2 `ce35ad38af1b4db7b55d3feb778fc406`: nove admissões indevidas; R3 `0f1cbc3c0381407b8e09fff6e5742b5d`: três admissões indevidas e três controles verdes. A seleção inicial R3 `3bb1c9e0b8d0438d8d8b6f62104f797e` incluiu apenas dois controles positivos e não é o RED.
- GREEN command and observed result: mesmo ensaio focal e regressões em D1, conforme recibos do autor. Inicial `baa55c35c3154dbe9ff7dd4455816b74`: 160/160 em 12 arquivos; focal final `eee28b9ab6dc4e78916c9ef374be264a`: 15/15, tipos e lint focais. R1 `61d211f30a254308be1cf911e9668e8e`: 20 focais + 145 regressões; R2 `fefd43c720144bb7a20d68845d772d63` e `0c5a280674ce4f13a697f4bdb67bbafb`: 29 focais + 145 regressões. R3 `0bd4cbbc86cc41f4b43a678060b669ea`, `b4a9ef3b88a543648be04ece04b3a8ff` e `86a4eb89725e4fa69a2af71efc39d0f3`: 33 focais + 145 regressões em 12 arquivos, CLI literal, tipos e lint focais. O update v2 íntegro preservou obrigação, recibo e inode; digest divergente recusou antes de abertura e montagem graváveis, com snapshot intacto. Instalação e reabertura foram sintéticas; não atestam volume do host, recuperação abrupta ou paridade do dashboard.
- Review candidate identity and reviewer: candidato executado R3 `3a1ee26a4336c6bcfcdb2d95c0af5e1fe62e807b990a3987abd9b15976071839`; PASS conformidade e qualidade `ses_d78d0c988ffeHOn6jPBMLINXT8/msg_28732007d001Tfg6KdAIkuV5ET`. A Lead aceitou o recorte após conciliar cobertura, encerramento e coleta. Este registro modifica o candidato documental, não os bytes executados; revisão independente do sucessor documental permanece pendente.

## Task 12.17: Handoff integrado de DEV

- Depends on: 2.11, 12.03, 12.04, 12.05
- Needs: 2.11 => independencia
- Needs: 12.03 => integridade
- Needs: 12.04 => metricas
- Needs: 12.05 => acessos
Rule scenario: BR-HANDOFF-DEV => AC-HANDOFF-DEV-1
Rule scenario: BR-HANDOFF-DEV => AC-HANDOFF-DEV-2
Rule readiness: ready

- Outcome: Entregar um handoff reproduzível do dashboard DEV, com evidências integradas do mesmo candidato e limites claros por capacidade. Não consome recuperação de referência, canal ou expansão pública.
- Owner/resolver: Plataforma/Infra CRM com o responsável pelo dashboard; a Lead reconcilia o pacote e o revisor independente verifica o candidato.
- Inputs: provas por consumidor, pacote `independencia` com versão da `base-dev`, catálogo e configuração efetiva sem segredos, documentação de preparo e reabertura, e registro de permissões e lacunas. G3 continua com seu responsável e o handoff depende das provas de acesso e objetos aplicáveis.
- Produces: handoff-dev
- Write paths: docs/agrelli/plataforma/RUNBOOKS.md, docs/index.md
- Exclusions: AGENTS.md, supabase/baseline.sql, lib/database.types.ts
- Shared resources: pglite:fixture, ipc:fixture
- Acceptance: AC-HANDOFF-DEV-1: outro responsável consegue reproduzir o procedimento DEV em ambiente sintético autorizado e localizar evidências do dashboard e dos demais consumidores, incluindo os limites da reabertura e das provas de recuperação. AC-HANDOFF-DEV-2: divergência de versão/configuração ou capacidade sem prova fica pendente, com causa, dono e próximo passo. G2, F1.08/09 e F12.06 não são gates deste handoff funcional.
- Stop: Sem evidências de identidade/ACL aplicáveis, independência ou configuração reproduzível, manter o handoff integrado pendente. Instrução documental não supre prova funcional.
- Resume: Reconciliar os quatro insumos no mesmo candidato, repetir provas afetadas e registrar o resultado da revisão independente.
- Conferência documental: validar links e o percurso de quem prepara schema/volume e de quem consome o dashboard. Reutilizar os resultados funcionais F12.16, F2.11 e F12.03–05 no mesmo candidato e contrastar uma alegação fora da cobertura; não fabricar RED sobre o dossiê.
- Review candidate identity and reviewer: pendentes; exigir revisão independente integrada antes de liberar `handoff-dev`.
