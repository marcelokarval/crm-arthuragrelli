---
id: "J002"
package: "T13"
kind: "verification"
dependsOn: ["J001"]
read: ["supabase/migrations/MANIFEST.md", "docs/agrelli/jornada-aquisicao/T00-INVENTARIO.md", "docs/agrelli/jornada-aquisicao/T07-VALIDACAO-INTEGRAL-A.md"]
write: ["docs/agrelli/jornada-aquisicao/DELTA-SCHEMA-LOCAL.md"]
---

# J002 — Inventariar o delta físico do schema

## Problema único

Arquivos de migration não comprovam objetos instalados.

## Entrega e aceite

Listar por objeto exigido existência, definição e migration de origem, no banco confirmado; nenhuma escrita.

## Fronteira

Escopo documental ajustado antes da escrita em 2026-10-03: registrar o inventário de objetos/versões no único arquivo write acima. SQL de leitura via conexão autorizada SUPABASE_DB_URL; nenhuma edição de implementação, migration ou banco. Demais arquivos de implementação e dados permanecem fora da fronteira.

Owner CRM/Jornada. Execução nesta sessão, sequencial, sem agentes, mensagens entre sessões ou paralelismo. Os caminhos `read` são entradas de inspeção, não autorização de edição. A allowlist write autoriza somente o documento saneado indicado, sem alterar implementação; o resultado e sua prova são registrados na linha J002 do TASKS.md. Para corrigir defeito comprovado, preparar um contrato adicional com problema reproduzido, paths exatos e prova; nunca ampliar este contrato silenciosamente.

## Operação e autorização

Somente metadados; sem aplicar SQL de alteração.

## Prova finita

Primeiro confrontar as provas citadas com o estado atual dos arquivos/ambiente. Reaproveitar prova válida; executar somente a verificação necessária para a afirmação do aceite, com entradas, comando/procedimento, exit code quando aplicável, resultado e limite anotados no índice. Teste de componente não prova browser; mock não prova provider; arquivo SQL não prova implantação. Verificação documental não exige subir app ou banco.

## Exclusões e encerramento

Não implementar outra capacidade, não alterar contrato de negócio, não criar infraestrutura, não modificar CP/Typeform/Contacts/Applications/leads/conversas comerciais, não reiniciar serviços, não ler ambiente protegido por conveniência, não repetir suites globais ou rodadas de performance. Capturas e dados devem seguir minimização do AGENTS.

Fechar quando o resultado acima estiver provado. Se a dependência faltar, registrar bloqueado e seguir a próxima tarefa independente; se o resultado for negativo, registrar a lacuna exata, sem fingir entrega nem iniciar correção fora da fronteira. Um diagnóstico encerrado não fecha a capacidade correspondente. Não repetir revisão sem delta ou nova evidência. Estado só existe no TASKS.md; este contrato não tem progresso próprio.
