# Cotejo documental pré-revisão — Jornada

Esta revisão não executa o produto. A [matriz de cotejo](confrontos.md) registra, por AC, as duas cláusulas lidas no delta e excertos independentes das fontes que sustentam a interpretação. A rubrica em `plan.md` identifica classe, alcance e casos. A cláusula integral é um **controle conservador de redação revisada**: mesmo paráfrase legítima exige novo cotejo, sem implicar regressão funcional. Os excertos precisos e derivações são o fundamento semântico, não o SHA. Onde faltam logs de navegador, a fonte é a ata; não é possível validar uma nova geometria. Onde a prova é de contrato/código, não se atribui a ela execução histórica do caso combinado.

Da raiz do CRM, aponte para o diretório da mudança que o operador resolveu, ativo ou arquivado. Não se altera o pacote para executá-lo em outra profundidade:

```bash
repo=$(git rev-parse --show-toplevel)
change=/caminho/resolvido/da/mudança
python3 -B "$change/cotejo.py" --repo "$repo" --change "$change"
```

O comando lê a matriz, os deltas e as fontes no checkout, recusa controles em memória e só depois confere as entradas congeladas. A transcrição abaixo é do candidato deste trabalho; a base, o arquivo de fontes e os hashes dos complementos estão vinculados no plano. Antes de recapturar um insumo alterado, confrontá-lo com a matriz. Locais de origem que mudem depois do archive podem precisar ser resolvidos no checkout correspondente ao recibo pré-archive; o movimento não revalida aquele recibo.

## Reprodução pré-correção

A versão anterior de `prova-documental.md` foi avaliada em memória, com **apenas** a guarda de frescor neutralizada para isolar a semântica. Em cada AC, troquei a cláusula inteira por uma afirmação incompatível, preservando o ID. O verificador anterior aceitou `20/20` em 1.2, `16/16` em 1.3 e `12/12` em 1.4. Também aceitou a alteração da taxa na asserção fonte (`matured_rate:.16` → `.99`). Chamando diretamente a função anterior de proveniência, ela aceitou J004 redirecionado de FM para AP, contagem/RLS adulterada de J021 com o mesmo pacote SQL, J042 novamente sem wiring e J046 como aprovado apesar dos tempos acima do limite. Estes são resultados do comparador anterior, não falhas do runtime.

## Reaceite documental

O novo cotejo testa a redação candidata e suas âncoras independentes em ambos os sentidos. Cada AC tem contraprova de condição, resultado e de **cada excerto discriminante**: a mudança ocorre no texto da spec ou no arquivo fonte em memória, antes de qualquer checagem de frescor. Controles adicionais variam a semântica nos resultados de métrica, UI, conversa e M3. As provas não suprem a futura revisão independente nem concedem PASS do bridge.

Entradas recapturadas: `1021ed80161f69b6adbbd8e3b5fd8cbce2c56d03f319259d2bcdbb9420e23c76`.

A captura R2 usa as 151 entradas do manifesto ordenadas como `path<TAB>sha256(bytes)<LF>`. Preserva README `0517c8f148297c2d41c556b4cff322ea697cb36b7848e2e8abdd7b6422afc7d4` e VISUAL `432a5204a2c25127989fd5d5dbcbdddf1f23f0103ce252d07bdbaab77ec1d5f3`, e recebe `CONTRATO-ANALITICO.md` `908a5311c61fea84178ebb53482ede7b4e04a7feed6b7824a0a537d38d5538d9` e `T05-FILTROS.md` `c8f47b83e9ed69d129232b9a80809a12bb8a75d6839a7998b17c3372fb48780a`. Acrescenta contrato tipado, SQL 0254 e caminho de replay do turno aos insumos declarados. Nenhuma posição histórica virou novo aceite operacional.

A execução R1, sem mover arquivos, passou fora do checkout com caminhos absolutos; R2 usa os mesmos parâmetros. Seu relatório lista os 24 pares `BR/AC` na ordem da matriz, 48 cláusulas e 126 excertos. Uma asserção intacta em outro teste não substitui o caso adulterado. Os dez contrastes de proveniência incluem os oito controles R1 e as linhas 38 e 39 da retomada. A prova não é uma versão automatizada dos testes de produto, nem identifica uma fonte nova para afirmar operação.

Saída final observada:

```text
AC-J-METRICA-COBERTURA: asserção fonte .16 → .99 recusada antes do hash
24/24 AC; 48 cláusulas; 126 excertos; taxa adulterada recusada por derivação; escopo e ordenação conferidos
Frescor posterior: 151 entradas 1021ed80161f69b6adbbd8e3b5fd8cbce2c56d03f319259d2bcdbb9420e23c76
```

## Cotejo humano dos residuais R2

Antes da correção, rodei diretamente as funções R1 com overlays em memória e sem guarda de frescor: aceitaram as linhas da retomada 38/39 invertidas, `gte/lte` também para VPN, RED de J055 com nós fora, manifesto canônico descrito como ativo e `evidence` de A no lugar de B. Para os demais, a leitura direta encontrou a fusão dos relógios e das respostas de UI e a promessa de `unavailable` por grant ausente. Para reaceitar, comparar os limites abaixo e as asserções de `confrontos.md` com o candidato; concordância de frases isoladas não basta.

| Achado | Condição e consequência a confrontar | Fronteira da evidência |
| --- | --- | --- |
| 1.1, retomada 38/39 | `TASKS.md`, continuação “O diagnóstico acima era um retrato”: claim/wiring local já existe, manifestação nula, sem efeito demonstrado; histórico `committed` por ação explícita, sem pending nem sessão autenticada com efeito. O mesmo contraste precisa falhar na linha 38/39, não só em J042/J045. | Relato sucessor; não executar ou datar de novo. |
| Corte e maturação | `outcomes-query.ts`, `target_candidates` compara `occurred_at`, `evaluated` compara `as_of`. Chegada = prazo: antes, `(aberto, sem alcance)`; no prazo, `(maturado, sem alcance)`. O par não certifica ausência observada. | Derivação documental da desigualdade, não novo teste PG. |
| Filtros e denominador | `contract.ts`, união de predicados: `state` para os cinco campos, `eq` para VPN booleano; `gte/lte` somente confidence [0,1]. `entry/episode_any` só reduzem coorte se excluem. `target` preserva âncora/coorte; `outcomes-query.ts` à falta de testemunha separa cobertura sem anomalias de indeterminação. `aggregation-query.ts` não conta maturado indeterminado no avaliável. | Os dois guias já estão qualificados; não inferir run nem efeito comercial. |
| Histórico e B negado | `JourneyAnalytics.test.tsx`: remover callback esconde “Histórico protegido” e mostra conversa indisponível. `forbidden` de B, mesmo com nova capability, bloqueia canvas e retorno. Não confundir ocultação da conversa com bloqueio global. | Assertions isoladas de componente. |
| J055 RED | `TASK-J055.md`: os quatro nós **já cabiam** quando o minimapa cobria o resultado; os dois valores de interseção vêm desse RED. GREEN registrado não converte largura de recipiente em viewport móvel. | Contrato e ata; log primário não disponível. |
| Evidência de B | Asserção no caso “evidência B usa read_run B”: `readRun(B)`, `evidence(..., B.run)`, `readRun(A)` e histórico A. Trocar somente o binding de evidência para A reprova, mesmo preservando a citação de B no core. | Prova isolada da integração visual com callbacks, não chamada real. |
| M3 | Em `registry.ts` o manifesto canônico permanece nulo. No SQL 0254, depois de validar revisão, definição idêntica retorna `no_change` antes da busca por grants, sem quota. Para alteração efetiva, sem manifesto: `unavailable`; com manifesto SQL válido, 0 grants: `forbidden`, >1: `grant_ambiguous`. Em `analytics-turn.ts`, replay M3 finalizado sem seleção recuperável conflita antes de inicializar novamente; T11 separa histórico `committed` de pending. | SQL isolado, código do canal/core e relato T11 são fontes distintas. Não afirmar aplicação, autorização ou disponibilidade do caminho vivo. |
