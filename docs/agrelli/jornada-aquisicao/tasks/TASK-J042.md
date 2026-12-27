---
id: "J042"
package: "T11"
kind: "verification"
dependsOn: ["J036", "J041"]
read: ["lib/agent-engine/agent/analytics-m3-runtime.ts", "lib/agent-engine/agent/analytics-turn.ts", "lib/agrelli/journey/saved-views/m3-store.ts", "docs/agrelli/jornada-aquisicao/T09-CANAL.md", "docs/agrelli/jornada-aquisicao/T09-PERSISTENCIA.md", "docs/agrelli/jornada-aquisicao/T11-VISOES-SALVAS.md"]
write: []
---

# J042 — Reconciliar o wiring M3 atual

## Problema único

O diagnóstico inicial e a continuação posterior se contradizem.

## Entrega e aceite

Traçar seleção → claim → tools → envelope → readback no código atual; listar ligação faltante sem reimplementar o que já existe.

## Fronteira

Owner CRM/Jornada. Execução nesta sessão, sequencial, sem agentes, mensagens entre sessões ou paralelismo. Os caminhos `read` são entradas de inspeção, não autorização de edição. `write: []` proíbe alterar implementação nesta tarefa; o resultado é registrado somente na linha J042 do TASKS.md. Para corrigir defeito comprovado, preparar um contrato adicional com problema reproduzido, paths exatos e prova; nunca ampliar este contrato silenciosamente.

## Operação e autorização

Só inspeção e provas focais existentes; sem provider ou alteração por IA.

## Prova finita

Primeiro confrontar as provas citadas com o estado atual dos arquivos/ambiente. Reaproveitar prova válida; executar somente a verificação necessária para a afirmação do aceite, com entradas, comando/procedimento, exit code quando aplicável, resultado e limite anotados no índice. Teste de componente não prova browser; mock não prova provider; arquivo SQL não prova implantação. Verificação documental não exige subir app ou banco.

## Exclusões e encerramento

Não implementar outra capacidade, não alterar contrato de negócio, não criar infraestrutura, não modificar CP/Typeform/Contacts/Applications/leads/conversas comerciais, não reiniciar serviços, não ler ambiente protegido por conveniência, não repetir suites globais ou rodadas de performance. Capturas e dados devem seguir minimização do AGENTS.

Fechar quando o resultado acima estiver provado. Se a dependência faltar, registrar bloqueado e seguir a próxima tarefa independente; se o resultado for negativo, registrar a lacuna exata, sem fingir entrega nem iniciar correção fora da fronteira. Um diagnóstico encerrado não fecha a capacidade correspondente. Não repetir revisão sem delta ou nova evidência. Estado só existe no TASKS.md; este contrato não tem progresso próprio.
