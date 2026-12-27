# Retrospectiva — reconstrução da baseline da Identidade Analítica

## Evidence

- **Candidato e base:** `d8b02dfd15af7abe51ef3bf8acb752148bedf32dd8863bb291c8b54b32f8f354`; base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`. O pacote pré-relatórios tem agregado `c989cb66be4667e79bb2e792d87a30dfef68bd0478d443eedbe193e0437eb3df`.
- **Comandos e resultados observados:** os dois procedimentos em [verify.md](verify.md) reproduziram os hashes de stdout esperados, com 21 pares, 42 contrastes e 29 recusas do replay. Strict e planning passaram; o primeiro `bridge_guard.py verify` retornou `status: ok` no digest exato antes desta retrospectiva. O guard exige a repetição após este registro.
- **Revisão:** a Lead comunicou o aceite e o parecer independente integrado `ses_d885639d4ffe3ihRF9kT2F2OM1`, no candidato acima, incorporando a R3 `ses_d885b5639ffej7wB7tqa64CBQo`. O parecer distinguiu prova documental de execução de produto. O CLI releu 5/5 tarefas.
- **Limites:** 87 origens e nove resíduos preservados; presença dos assets da vitrine não comprova equivalência de conteúdo com originais externos. Não houve verificação de browser, produto, serviços ou dados. A remissão externa da Jornada continua com a frente A e condiciona promoção, sem alterar o aceite deste candidato.

## Wins, misses and plan deviations

- A revisão independente encontrou controles verdes diante de inversões reais. O verificador foi reforçado para confrontar condição/resultado e os consumidores: escopo de tema e foco, projeção da navegação, conteúdo da vitrine, geometria e texto normativo do Inbox, vazio/loading e autoridade. A última rodada separou vínculo do tenant de papel efetivo em suporte. Os recibos de correção preservam os falsos positivos anteriores sem reescrever a história.
- A composição resolver/Meta Ads avaliou apenas recortes isolados com entradas sintéticas. `full` e `support_readonly` não foram testados com sessão real; a fronteira de `/admin` permaneceu separada. O fechamento é de reconstrução documental, sem converter os resíduos em entregas ou afirmar efeitos de produção.
- O candidato já revisado foi preservado: estes três relatórios ficam fora do cálculo do Bridge. Seu conteúdo passa a integrar a identidade do pacote fechado, calculada depois da repetição do guard.

## Capability and execution mode

| Capacidade | Nome nativo observado | Modo | Disposição | Evidência ou razão |
|---|---|---|---|---|
| Planejamento e aplicação | `writing-plans`, `openspec-apply-change`, `executing-plans` | Checkout atual | Usados na preparação/aplicação documental | Plano, manifesto, recibos e CLI 5/5. |
| TDD de produto | Nenhum nesta entrega | Não aplicável | Não executado | A prova usa controle documental positivo e contraprova em memória, não suíte do produto. |
| Revisão documental | Sessões independentes informadas acima | Independente | Aceita no digest identificado | A Lead vinculou o parecer integrado ao candidato sucessor exato. |
| Encerramento local | `bridge_guard.py verify` | Checkout atual | Primeira passagem observada antes desta retrospectiva | Segunda passagem obrigatória; não implica sync, archive ou release. |

## Surprises and follow-up

O digest do Bridge incorpora nomes de caminho; realocar o pacote muda esse identificador, mesmo se o conteúdo não mudar. Antes de promover, conservar no registro de integração a lista de SHA-256 por caminho **relativo ao diretório do pacote** e o agregado da listagem. Repetir o mesmo comando no destino e comparar a listagem completa, inclusive arquivos ocultos, para confirmar presença, ausência de extras e igualdade de bytes:

```sh
(cd "$D" && LC_ALL=C find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum)
```

`D` é a pasta pré-promoção ou o destino após a operação autorizada. Passar a listagem por `sha256sum` reproduz a identidade do pacote fechado. O mesmo algoritmo, excluindo somente `./evidence.json`, `./verify.md` e `./retrospective.md` da lista, reproduz o pacote pré-relatórios. Comparar separadamente as quatro specs principais com os deltas aceitos, por requisitos e cenários, e resolver as entradas de navegação nos novos caminhos. O aceite e os recibos ficam ligados ao digest pré-promoção; não atribuir o parecer a outro hash sem essa reconciliação. A Lead aguarda o reaceite da remissão externa e o mandato posterior antes de qualquer sync ou archive.
