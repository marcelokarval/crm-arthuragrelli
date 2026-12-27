---
id: "J047"
package: "T12"
kind: "verification"
dependsOn: ["J031", "J033", "J036", "J038", "J041", "J045"]
read: ["docs/agrelli/jornada-aquisicao/PRD.md", "docs/agrelli/jornada-aquisicao/RECUPERACAO-2026-10-03.md", "docs/agrelli/jornada-aquisicao/T12-T13-PROVA.md"]
write: []
---

# J047 — Reconciliar a entrega com o que o usuário vê

## Problema único

Aceites locais podem ser apresentados como produto disponível.

## Entrega e aceite

Um ledger final separa dado/modelo/API/tela/IA/template por tenant e prova; bloqueios permanecem abertos sem chamar marco completo.

## Fronteira

Owner CRM/Jornada. Execução nesta sessão, sequencial, sem agentes, mensagens entre sessões ou paralelismo. Os caminhos `read` são entradas de inspeção, não autorização de edição. `write: []` proíbe alterar implementação nesta tarefa; o resultado é registrado somente na linha J047 do TASKS.md. Para corrigir defeito comprovado, preparar um contrato adicional com problema reproduzido, paths exatos e prova; nunca ampliar este contrato silenciosamente.

## Operação e autorização

Não rodar todas as suítes novamente nem exigir fechar evolução Typeform/vídeo/comercial.

## Prova finita

Primeiro confrontar as provas citadas com o estado atual dos arquivos/ambiente. Reaproveitar prova válida; executar somente a verificação necessária para a afirmação do aceite, com entradas, comando/procedimento, exit code quando aplicável, resultado e limite anotados no índice. Teste de componente não prova browser; mock não prova provider; arquivo SQL não prova implantação. Verificação documental não exige subir app ou banco.

## Exclusões e encerramento

Não implementar outra capacidade, não alterar contrato de negócio, não criar infraestrutura, não modificar CP/Typeform/Contacts/Applications/leads/conversas comerciais, não reiniciar serviços, não ler ambiente protegido por conveniência, não repetir suites globais ou rodadas de performance. Capturas e dados devem seguir minimização do AGENTS.

Fechar quando o resultado acima estiver provado. Se a dependência faltar, registrar bloqueado e seguir a próxima tarefa independente; se o resultado for negativo, registrar a lacuna exata, sem fingir entrega nem iniciar correção fora da fronteira. Um diagnóstico encerrado não fecha a capacidade correspondente. Não repetir revisão sem delta ou nova evidência. Estado só existe no TASKS.md; este contrato não tem progresso próprio.
