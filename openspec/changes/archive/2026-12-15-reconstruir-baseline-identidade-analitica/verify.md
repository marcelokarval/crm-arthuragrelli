# Verificação documental — baseline da Identidade Analítica

## Candidate

d8b02dfd15af7abe51ef3bf8acb752148bedf32dd8863bb291c8b54b32f8f354

## Mandatory checks

- [x] structural
- [x] tests
- [x] review

## Overall Decision

- [x] PASS

## Evidence and outstanding gaps

- **Identidade:** branch `feat/agrelli-persistencia`; base e HEAD `b1de2084e21543a96a458cdefae30a4cbb7846ca`. O digest deste relatório vincula os bytes do candidato pré-relatórios; o agregado desse pacote, incluindo ocultos, é `c989cb66be4667e79bb2e792d87a30dfef68bd0478d443eedbe193e0437eb3df`. Foram conferidas as 119 entradas declaradas do manifesto e os sete hashes de evidência fixados no [plano](plan.md). O sucessor da R3 altera apenas a marca de `2.1` em `tasks.md`, linha 10, já conferida no aceite independente.
- **Estrutura:** o CLI oficial retornou `all_done`, 5/5. `validate --strict --no-interactive` e `bridge_guard.py planning --repo` passaram; a leitura com `candidate` devolveu o digest acima, sem bloqueios de regra. Instruções de `verify` e `retrospective` lidas do `superpowers-bridge` v2 efetivo.
- **Prova reexecutada no candidato:** da raiz do CRM, definir `D=openspec/changes/reconstruir-baseline-identidade-analitica` e rodar `node "$D/prova-documental.cjs"` e `node "$D/replay-revisao.cjs"`. Ambos retornaram 0. SHA-256 de stdout da prova: `ebd30a4d92f93128316f84cc80bdf6cde411c9aa8ba1a8df65261f205d75b63f`; do replay: `82f628d37752bf2eaa759302e76a0f528babebc4acbdf0a68b6e7d9436c23d5b`. São 21 pares documentais, 42 contrastes de WHEN/THEN e 29 recusas no replay. A lista por tarefa/BR/AC está em [evidence.json](evidence.json); o mesmo procedimento imprime o ID, a observação íntegra e o motivo da recusa. [Recibo da correção R3](prova-correcao-3.md) explica o cotejo final e a reprodução em profundidade de archive simulada.
- **Classificação:** `red.expected_failure` registra a asserção documental que recusou a contraprova em memória; `green.passed` registra o resultado positivo e a conclusão do procedimento completo. Isso não afirma TDD de produto nem exit não zero do wrapper bem-sucedido. `policy_test` vale para a decisão documental e seu contraste, com AST, funções puras isoladas, entradas sintéticas e asserções inspecionadas; sem browser, API viva, operação de dados, release ou nova execução histórica. Em `2.1` não há par BR/AC próprio: foram confirmadas 87 origens (43 F, 11 V, 33 caixas), destinos/âncoras, nove resíduos e navegação documental.
- **Revisão independente integrada:** `ses_d885639d4ffe3ihRF9kT2F2OM1`, incorporando o parecer independente da R3 `ses_d885b5639ffej7wB7tqa64CBQo`. O parecer integrado e o aceite da Lead referem-se ao digest exato acima, após a marca única de `2.1`. Não há lacunas obrigatórias abertas dentro desta mudança documental.
- **Condição de promoção:** há uma remissão fora do candidato Visual, no design da Jornada operacional reservado à frente A. O reaceite dessa remissão e o mandato posterior são necessários antes de sincronizar ou arquivar. Isso não é obrigação ou evidência assumida dentro do pacote Visual; o documento externo não foi inspecionado nem alterado. Não há promoção implícita pelo aceite documental.
