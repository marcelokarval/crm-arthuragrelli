---
id: "J046"
package: "T07"
kind: "verification"
dependsOn: []
read: ["docs/agrelli/jornada-aquisicao/T07-PERFORMANCE.md", "docs/agrelli/jornada-aquisicao/T07-COMPONENTES-EXPERIMENTO.md", "docs/agrelli/jornada-aquisicao/T07-VALIDACAO-INTEGRAL-A.md"]
write: []
---

# J046 — Encerrar avaliação da escala existente

## Problema único

Experimentos D1–D9/C1/C2 viraram uma trilha sem término.

## Entrega e aceite

Reaproveitar resultados existentes, registrar candidato rejeitado e capacidade não demonstrada; nenhuma nova medição nesta tarefa. Não adoção continua explícita.

## Fronteira

Owner CRM/Jornada. Execução nesta sessão, sequencial, sem agentes, mensagens entre sessões ou paralelismo. Os caminhos `read` são entradas de inspeção, não autorização de edição. `write: []` proíbe alterar implementação nesta tarefa; o resultado é registrado somente na linha J046 do TASKS.md. Para corrigir defeito comprovado, preparar um contrato adicional com problema reproduzido, paths exatos e prova; nunca ampliar este contrato silenciosamente.

## Operação e autorização

Nova otimização/benchmark somente como problema específico e orçamento separado; não executar matriz 250 mil automaticamente.

## Prova finita

Primeiro confrontar as provas citadas com o estado atual dos arquivos/ambiente. Reaproveitar prova válida; executar somente a verificação necessária para a afirmação do aceite, com entradas, comando/procedimento, exit code quando aplicável, resultado e limite anotados no índice. Teste de componente não prova browser; mock não prova provider; arquivo SQL não prova implantação. Verificação documental não exige subir app ou banco.

## Exclusões e encerramento

Não implementar outra capacidade, não alterar contrato de negócio, não criar infraestrutura, não modificar CP/Typeform/Contacts/Applications/leads/conversas comerciais, não reiniciar serviços, não ler ambiente protegido por conveniência, não repetir suites globais ou rodadas de performance. Capturas e dados devem seguir minimização do AGENTS.

Fechar quando o resultado acima estiver provado. Se a dependência faltar, registrar bloqueado e seguir a próxima tarefa independente; se o resultado for negativo, registrar a lacuna exata, sem fingir entrega nem iniciar correção fora da fronteira. Um diagnóstico encerrado não fecha a capacidade correspondente. Não repetir revisão sem delta ou nova evidência. Estado só existe no TASKS.md; este contrato não tem progresso próprio.
