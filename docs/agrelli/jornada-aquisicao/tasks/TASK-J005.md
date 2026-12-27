---
id: "J005"
package: "T01/T02"
kind: "documentation"
dependsOn: ["J004"]
read: ["docs/agrelli/fingerprint/modelagem-360-dag-2026-10-02.md", "docs/agrelli/fingerprint/entrega-360-2026-10-02.md", "docs/agrelli/jornada-aquisicao/T02-FONTES.md"]
write: ["docs/agrelli/jornada-aquisicao/MATRIZ-ENTRADA-FPJS.md"]
---

# J005 — Mapear cada caminho FPJS para seu destino

## Problema único

Não há mapa operacional reconciliado de origem até persistência.

## Entrega e aceite

Cada caminho do corpus tem tipo, transformação, tabela/coluna ou preservação restrita, versão e motivo; lacunas explícitas.

## Fronteira

Owner CRM/Jornada. Execução nesta sessão, sequencial, sem agentes, mensagens entre sessões ou paralelismo. Revisão explícita de escopo documental em 2026-10-03: a matriz de 226 caminhos fica no único arquivo `write` acima para não transformar o índice em catálogo de campos. Entradas adicionais de leitura: `lib/agrelli/fingerprint/360/catalog.ts`, `extract.ts`, `postgres.ts`, `docs/agrelli/fingerprint/catalogo-campos-360-2026-10-02.json` e `supabase/migrations/20261002120000_0245_agrelli_fingerprint_360.sql`, todos na raiz CRM. Sem editar implementação ou dados. O resultado e o vínculo à matriz ficam na linha J005 do TASKS.md. Para corrigir defeito comprovado, preparar um contrato adicional com problema reproduzido, paths exatos e prova; nunca ampliar este contrato silenciosamente.

## Operação e autorização

Sem importar dados nem criar colunas nesta tarefa.

## Prova finita

Primeiro confrontar as provas citadas com o estado atual dos arquivos/ambiente. Reaproveitar prova válida; executar somente a verificação necessária para a afirmação do aceite, com entradas, comando/procedimento, exit code quando aplicável, resultado e limite anotados no índice. Teste de componente não prova browser; mock não prova provider; arquivo SQL não prova implantação. Verificação documental não exige subir app ou banco.

## Exclusões e encerramento

Não implementar outra capacidade, não alterar contrato de negócio, não criar infraestrutura, não modificar CP/Typeform/Contacts/Applications/leads/conversas comerciais, não reiniciar serviços, não ler ambiente protegido por conveniência, não repetir suites globais ou rodadas de performance. Capturas e dados devem seguir minimização do AGENTS.

Fechar quando o resultado acima estiver provado. Se a dependência faltar, registrar bloqueado e seguir a próxima tarefa independente; se o resultado for negativo, registrar a lacuna exata, sem fingir entrega nem iniciar correção fora da fronteira. Um diagnóstico encerrado não fecha a capacidade correspondente. Não repetir revisão sem delta ou nova evidência. Estado só existe no TASKS.md; este contrato não tem progresso próprio.
